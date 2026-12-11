// DB の試験：Supabase の auth / storage を最小限まねて、移行ファイルを本物の Postgres（PGlite）で流す
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'

const STUB = `
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth;
create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create schema storage;
create table storage.buckets (id text primary key, name text, public boolean);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
create function storage.foldername(name text) returns text[] language sql as $$ select string_to_array(name, '/') $$;
grant usage on schema public, auth, storage to anon, authenticated, service_role;
`
const GRANTS = `
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
grant select on all tables in schema public to anon;
grant execute on all functions in schema auth to anon, authenticated, service_role;
`

const U = {
  admin: '00000000-0000-0000-0000-00000000000a',
  seller: '00000000-0000-0000-0000-00000000000b',
  buyer: '00000000-0000-0000-0000-00000000000c',
  other: '00000000-0000-0000-0000-00000000000d',
}

async function setup() {
  const db = new PGlite()
  await db.exec(STUB)
  await db.exec(readFileSync(new URL('../supabase/migrations/0001_init.sql', import.meta.url), 'utf8'))
  await db.exec(readFileSync(new URL('../supabase/migrations/0002_shop_photo.sql', import.meta.url), 'utf8'))
  await db.exec(readFileSync(new URL('../supabase/migrations/0003_settings_private.sql', import.meta.url), 'utf8'))
  await db.exec(readFileSync(new URL('../supabase/migrations/0004_product_photo_required.sql', import.meta.url), 'utf8'))
  await db.exec(readFileSync(new URL('../supabase/migrations/0005_requests.sql', import.meta.url), 'utf8'))
  await db.exec(GRANTS)
  for (const [k, id] of Object.entries(U)) await db.query('insert into auth.users values ($1,$2)', [id, k + '@example.jp'])
  await db.query("update profiles set role='admin' where id=$1", [U.admin])
  return db
}

// 誰としてSQLを流すか
async function as(db, who, sql, params = []) {
  await db.exec('reset role')
  if (who === 'service') {
    await db.exec("set role service_role; select set_config('request.jwt.claim.role','service_role',false); select set_config('request.jwt.claim.sub','',false);")
  } else if (who === 'anon') {
    await db.exec("set role anon; select set_config('request.jwt.claim.role','anon',false); select set_config('request.jwt.claim.sub','',false);")
  } else {
    await db.exec(`select set_config('request.jwt.claim.role','authenticated',false); select set_config('request.jwt.claim.sub','${U[who]}',false); set role authenticated;`)
  }
  try { return await db.query(sql, params) } finally { await db.exec('reset role') }
}

const SHOP = `insert into shops (owner_id, slug, name, prefecture, license_kind, license_number, license_office, legal_name, legal_person, legal_address, legal_phone, legal_email, free_shipping_threshold, cool_fee)
  values ($1,'kamo-miso','加茂のみそ蔵','広島県','許可','第123号','西部保健所','加茂みそ株式会社','加茂 太郎','広島県東広島市1-1','082-000-0000','shop@example.jp', 5000, 300) returning id`
const PRODUCT = (shop) => `insert into products (shop_id, submitted_by, name, maker, category, ingredients, made_in, content_amount, price, stock, free_of, storage, status, images)
  values ('${shop}', '${U.seller}', '米みそ', '加茂みそ株式会社', '調味料', '大豆（広島県産）、米（広島県産）、食塩', '広島県', '1kg', 1200, 10, '{保存料,調味料（アミノ酸等）}', '__S__', 'published', '{https://x.supabase.co/a.jpg}') returning id`

async function world() {
  const db = await setup()
  const shop = (await as(db, 'seller', SHOP, [U.seller])).rows[0].id
  await as(db, 'admin', "update shops set status='approved' where id=$1", [shop])
  await as(db, 'service', "insert into shop_payouts (shop_id, stripe_account_id, charges_ready) values ($1,'acct_x',true)", [shop])
  await as(db, 'seller', `insert into shop_shipping_rates (shop_id, zone, fee) select $1, z, case when z in ('hokkaido','okinawa') then 1500 else 800 end from unnest(array['hokkaido','tohoku','kanto','chubu','kinki','chugoku','shikoku','kyushu']) z`, [shop])
  const miso = (await as(db, 'seller', PRODUCT(shop).replace('__S__', 'normal'))).rows[0].id
  await as(db, 'admin', "update products set status='published' where id=$1", [miso])
  const natto = (await as(db, 'seller', PRODUCT(shop).replace('__S__', 'cool').replace('米みそ', '納豆').replace('1200', '300'))).rows[0].id
  await as(db, 'admin', "update products set status='published' where id=$1", [natto])
  return { db, shop, miso, natto }
}

test('移行ファイルがそのまま流れる', async () => { await setup() })

test('出店者の商品は写真がないと審査に出せない（下書きはよい）', async () => {
  const db = await setup()
  const shop = (await as(db, 'seller', SHOP, [U.seller])).rows[0].id
  const noPic = PRODUCT(shop).replace('__S__', 'normal').replace(", '{https://x.supabase.co/a.jpg}')", ", '{}')")
  await assert.rejects(as(db, 'seller', noPic))
  await as(db, 'seller', noPic.replace("'published', '{}'", "'draft', '{}'"))
})

test('手数料の率は、ログインしていない人には見えない', async () => {
  const db = await setup()
  assert.equal((await as(db, 'anon', 'select fee_rate from platform_settings')).rows.length, 0)
  assert.equal((await as(db, 'buyer', 'select fee_rate from platform_settings')).rows.length, 1)
})

test('出店者の顔写真は、このアプリの保存場所の物だけ入れられる', async () => {
  const db = await setup()
  const shop = (await as(db, 'seller', SHOP, [U.seller])).rows[0].id
  await as(db, 'seller', "update shops set photo_url=$1, photo_name='加茂 太郎' where id=$2",
    [`https://x.supabase.co/storage/v1/object/public/product-images/${U.seller}/a.jpg`, shop])
  await assert.rejects(as(db, 'seller', "update shops set photo_url='https://example.com/a.jpg' where id=$1", [shop]))
})

test('お店の持ち主は自分で審査を通せない', async () => {
  const db = await setup()
  const shop = (await as(db, 'seller', SHOP, [U.seller])).rows[0].id
  await assert.rejects(as(db, 'seller', "update shops set status='approved' where id=$1", [shop]), /審査/)
  // 審査中のお店はほかの人に見えない
  assert.equal((await as(db, 'buyer', 'select * from shops')).rows.length, 0)
})

test('お店が出した商品は審査待ちになり、公開まで他人に見えない', async () => {
  const db = await setup()
  const shop = (await as(db, 'seller', SHOP, [U.seller])).rows[0].id
  const p = (await as(db, 'seller', PRODUCT(shop).replace('__S__', 'normal'))).rows[0].id
  assert.equal((await db.query('select status from products where id=$1', [p])).rows[0].status, 'pending')
  assert.equal((await as(db, 'anon', 'select * from products')).rows.length, 0)
  await as(db, 'admin', "update products set status='published' where id=$1", [p])
  assert.equal((await as(db, 'anon', 'select * from products')).rows.length, 1)
  // 原材料を変えたら審査に戻る
  await as(db, 'seller', "update products set ingredients='大豆、米、食塩、酒精' where id=$1", [p])
  assert.equal((await db.query('select status from products where id=$1', [p])).rows[0].status, 'pending')
})

test('紹介の投稿は値段・在庫を持てず、ラベル写真が要る', async () => {
  const db = await setup()
  const sql = `insert into products (submitted_by, name, maker, category, ingredients, made_in, content_amount, price, label_image, status)
    values ($1,'しょうゆ','A醸造','調味料','大豆、小麦、食塩','香川県','500ml', 999, $2, 'published') returning status, price`
  const r = (await as(db, 'buyer', sql, [U.buyer, 'x/label.jpg'])).rows[0]
  assert.deepEqual(r, { status: 'pending', price: null })
  await assert.rejects(as(db, 'buyer', sql, [U.buyer, null]))
})

test('他人のお店には商品を出せない', async () => {
  const db = await setup()
  const shop = (await as(db, 'seller', SHOP, [U.seller])).rows[0].id
  await assert.rejects(as(db, 'other', PRODUCT(shop).replace('__S__', 'normal')))
})

test('送料：地域別・○円以上で無料・クールは足す', async () => {
  const { db, miso, natto } = await world()
  const q = async (items, pref) => (await as(db, 'anon', 'select quote_cart($1::jsonb, $2) q', [JSON.stringify(items), pref])).rows[0].q
  let r = await q([{ product_id: miso, qty: 2 }], '東京都')
  assert.equal(r.items_total, 2400); assert.equal(r.shipping_total, 800); assert.equal(r.grand_total, 3200)
  assert.equal(r.shops[0].until_free, 2600)
  r = await q([{ product_id: miso, qty: 2 }], '北海道')
  assert.equal(r.shipping_total, 1500)
  r = await q([{ product_id: miso, qty: 5 }], '東京都')       // 6000円で送料無料
  assert.equal(r.shipping_total, 0)
  r = await q([{ product_id: miso, qty: 5 }, { product_id: natto, qty: 1 }], '東京都') // 無料でもクール代は付く
  assert.equal(r.shipping_total, 300); assert.equal(r.grand_total, 6600)
  r = await q([{ product_id: miso, qty: 1 }], '沖縄県')     // 沖縄は発送していない
  assert.equal(r.errors.length, 1); assert.equal(r.shops.length, 0)
  r = await q([{ product_id: miso, qty: 11 }], '東京都')    // 在庫10
  assert.match(r.errors[0].message, /残り10個/)
  r = await q([{ product_id: miso, qty: 1 }], null)         // 都道府県なし＝送料は未定
  assert.equal(r.shipping_total, null); assert.equal(r.items_total, 1200)
  assert.equal(r.shops[0].fee, 120)
})

test('Stripe の口座が整うまで買えない', async () => {
  const { db, shop, miso } = await world()
  await as(db, 'service', 'update shop_payouts set charges_ready=false where shop_id=$1', [shop])
  const r = (await as(db, 'anon', 'select quote_cart($1::jsonb, $2) q', [JSON.stringify([{ product_id: miso, qty: 1 }]), '東京都'])).rows[0].q
  assert.equal(r.shops.length, 0); assert.match(r.errors[0].message, /今は買えません/)
})

test('注文：在庫を押さえる・戻す。見られるのは買った人と、支払い済みならお店だけ', async () => {
  const { db, shop, miso } = await world()
  const o = (await as(db, 'service', `insert into orders (buyer_id, items_total, shipping_total, grand_total, ship_to, buyer_email) values ($1, 2400, 800, 3200, '{}', 'b@example.jp') returning id`, [U.buyer])).rows[0].id
  const os = (await as(db, 'service', `insert into order_shops (order_id, shop_id, items_total, shipping, fee, payout) values ($1,$2,2400,800,240,2960) returning id`, [o, shop])).rows[0].id
  await as(db, 'service', `insert into order_items (order_shop_id, product_id, name, price, qty, storage) values ($1,$2,'米みそ',1200,2,'normal')`, [os, miso])
  await as(db, 'service', 'select reserve_stock($1)', [o])
  assert.equal((await db.query('select stock from products where id=$1', [miso])).rows[0].stock, 8)
  await assert.rejects(as(db, 'buyer', 'select reserve_stock($1)', [o]))   // 一般の人は呼べない

  assert.equal((await as(db, 'buyer', 'select * from orders')).rows.length, 1)
  assert.equal((await as(db, 'other', 'select * from orders')).rows.length, 0)
  assert.equal((await as(db, 'seller', 'select * from orders')).rows.length, 0) // まだ支払い前
  await assert.rejects(as(db, 'seller', 'select mark_shipped($1, $2, $3)', [os, 'ヤマト運輸', '1234']), /発送の登録/)

  await as(db, 'service', "update order_shops set status='paid' where id=$1", [os])
  assert.equal((await as(db, 'seller', 'select * from orders')).rows.length, 1)
  assert.equal((await as(db, 'seller', 'select * from order_items')).rows.length, 1)
  await assert.rejects(as(db, 'other', 'select mark_shipped($1, $2, $3)', [os, 'ヤマト運輸', '1234']))
  await as(db, 'seller', 'select mark_shipped($1, $2, $3)', [os, 'ヤマト運輸', '1234-5678-9012'])
  assert.equal((await db.query('select status from order_shops where id=$1', [os])).rows[0].status, 'shipped')
  // 買う人は注文を書きかえられない
  await as(db, 'buyer', "update orders set grand_total=1 where id=$1", [o])
  assert.equal((await db.query('select grand_total from orders where id=$1', [o])).rows[0].grand_total, 3200)

  await as(db, 'service', 'select release_stock($1)', [os])
  assert.equal((await db.query('select stock from products where id=$1', [miso])).rows[0].stock, 10)
})

test('権限は管理者しか変えられない', async () => {
  const db = await setup()
  await assert.rejects(as(db, 'buyer', "update profiles set role='admin' where id=$1", [U.buyer]), /権限/)
})

test('リクエスト：会員が書き、「欲しい」は1人1回、数は自動', async () => {
  const { db, shop, miso } = await world()
  await assert.rejects(as(db, 'anon', "insert into requests (title) values ('国産の小麦のパン')"))
  const r = (await as(db, 'buyer', "insert into requests (title, status, wants) values ('国産の小麦のパン', 'answered', 99) returning id, status, wants")).rows[0]
  assert.equal(r.status, 'open'); assert.equal(r.wants, 0)
  await as(db, 'other', 'insert into request_wants (request_id) values ($1)', [r.id])
  await as(db, 'seller', 'insert into request_wants (request_id) values ($1)', [r.id])
  await assert.rejects(as(db, 'other', 'insert into request_wants (request_id) values ($1)', [r.id]))
  assert.equal((await as(db, 'anon', 'select wants from requests where id=$1', [r.id])).rows[0].wants, 2)
  await as(db, 'other', 'delete from request_wants where request_id=$1', [r.id])
  assert.equal((await as(db, 'anon', 'select wants from requests where id=$1', [r.id])).rows[0].wants, 1)
  // 本人でも数・状態は変えられない
  await assert.rejects(as(db, 'buyer', 'update requests set wants=500 where id=$1', [r.id]))
  // お店が応える → 応えあり。よそのお店にはなれない
  await assert.rejects(as(db, 'other', "insert into request_answers (request_id, shop_id, body) values ($1,$2,'うちにあります')", [r.id, shop]))
  await as(db, 'seller', "insert into request_answers (request_id, shop_id, product_id, body) values ($1,$2,$3,'近い物があります')", [r.id, shop, miso])
  assert.equal((await as(db, 'anon', 'select status from requests where id=$1', [r.id])).rows[0].status, 'answered')
  // 管理者が隠すと、ほかの人には見えない
  await as(db, 'admin', "update requests set status='hidden' where id=$1", [r.id])
  assert.equal((await as(db, 'anon', 'select * from requests')).rows.length, 0)
  assert.equal((await as(db, 'buyer', 'select * from requests')).rows.length, 1)
})

test('リクエストは1人1日10件まで', async () => {
  const db = await setup()
  for (let i = 0; i < 10; i++) await as(db, 'buyer', `insert into requests (title) values ('ほしい物${i}')`)
  await assert.rejects(as(db, 'buyer', "insert into requests (title) values ('ほしい物10')"), /10件/)
})

test('審査中のお店はリクエストに応えられない', async () => {
  const db = await setup()
  const shop = (await as(db, 'seller', SHOP, [U.seller])).rows[0].id
  const r = (await as(db, 'buyer', "insert into requests (title) values ('国産のごま油') returning id")).rows[0].id
  await assert.rejects(as(db, 'seller', "insert into request_answers (request_id, shop_id, body) values ($1,$2,'あります')", [r, shop]), /出店中/)
})
