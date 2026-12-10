-- つくり手いちば：最初の作り
-- 作り手（お店）が出品し、買う人は Stripe で払い、お店ごとに発送する市場。
-- お金の流れ：買う人 → 市場（HAKI pro）の Stripe → 手数料を引いてお店へ送金（separate charges and transfers）。


-- ───────── 会員 ─────────
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  role text not null default 'member' check (role in ('member','admin')),
  created_at timestamptz not null default now()
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;

-- 操作している人の種類。PostgREST は request.jwt.claims（JSON）に入れる。管理画面の SQL は空
create or replace function public.jwt_role() returns text
language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claim.role', true), ''),
                  nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', '');
$$;

-- 管理者・決済の窓口（service_role）・管理画面の SQL は、審査の状態などを変えてよい
create or replace function public.is_privileged() returns boolean
language sql stable security definer set search_path = public as $$
  select is_admin() or jwt_role() in ('service_role', '');
$$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, display_name) values (new.id, '') on conflict do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- role は管理者しか変えられない
create or replace function public.guard_profile_role() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role and not is_privileged() then
    raise exception '権限を変えることはできません';
  end if;
  return new;
end $$;
create trigger guard_profile_role before update on public.profiles
  for each row execute function public.guard_profile_role();

-- ───────── 市場の設定 ─────────
create table public.platform_settings (
  id boolean primary key default true check (id),
  fee_rate numeric(5,4) not null default 0.10,          -- 商品代金にかける手数料
  updated_at timestamptz not null default now()
);
insert into public.platform_settings default values;

-- ───────── 地域（送料の区分） ─────────
create table public.prefectures (
  name text primary key,
  zone text not null check (zone in ('hokkaido','tohoku','kanto','chubu','kinki','chugoku','shikoku','kyushu','okinawa')),
  sort smallint not null
);
insert into public.prefectures (name, zone, sort) values
 ('北海道','hokkaido',1),('青森県','tohoku',2),('岩手県','tohoku',3),('宮城県','tohoku',4),('秋田県','tohoku',5),('山形県','tohoku',6),('福島県','tohoku',7),
 ('茨城県','kanto',8),('栃木県','kanto',9),('群馬県','kanto',10),('埼玉県','kanto',11),('千葉県','kanto',12),('東京都','kanto',13),('神奈川県','kanto',14),('山梨県','kanto',19),
 ('新潟県','chubu',15),('富山県','chubu',16),('石川県','chubu',17),('福井県','chubu',18),('長野県','chubu',20),('岐阜県','chubu',21),('静岡県','chubu',22),('愛知県','chubu',23),
 ('三重県','kinki',24),('滋賀県','kinki',25),('京都府','kinki',26),('大阪府','kinki',27),('兵庫県','kinki',28),('奈良県','kinki',29),('和歌山県','kinki',30),
 ('鳥取県','chugoku',31),('島根県','chugoku',32),('岡山県','chugoku',33),('広島県','chugoku',34),('山口県','chugoku',35),
 ('徳島県','shikoku',36),('香川県','shikoku',37),('愛媛県','shikoku',38),('高知県','shikoku',39),
 ('福岡県','kyushu',40),('佐賀県','kyushu',41),('長崎県','kyushu',42),('熊本県','kyushu',43),('大分県','kyushu',44),('宮崎県','kyushu',45),('鹿児島県','kyushu',46),
 ('沖縄県','okinawa',47);

-- ───────── お店 ─────────
create table public.shops (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete restrict,
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,40}$'),
  name text not null check (char_length(name) between 1 and 60),
  intro text not null default '',
  prefecture text not null references public.prefectures(name),
  -- 食品の営業許可・届出（保健所）
  license_kind text not null check (license_kind in ('許可','届出')),
  license_number text not null,
  license_office text not null,                       -- 保健所の名前
  -- 特定商取引法の表示（お店が売り手）
  legal_name text not null,                           -- 販売業者
  legal_person text not null,                         -- 運営の責任者
  legal_address text not null,
  legal_phone text not null,
  legal_email text not null,
  ship_days text not null default '注文から3営業日以内に発送',
  return_policy text not null default '食品のため、お客様の都合による返品はお受けできません。商品に傷みや誤りがあった場合は、届いてから7日以内にご連絡ください。送料はお店の負担で交換か返金をします。',
  -- 送料
  free_shipping_threshold integer check (free_shipping_threshold is null or free_shipping_threshold > 0),
  cool_fee integer not null default 0 check (cool_fee >= 0),
  status text not null default 'pending' check (status in ('pending','approved','suspended')),
  created_at timestamptz not null default now()
);
create unique index shops_one_per_owner on public.shops(owner_id);

-- Stripe の口座はお店の持ち主と管理者だけが見る
create table public.shop_payouts (
  shop_id uuid primary key references public.shops(id) on delete cascade,
  stripe_account_id text unique,
  charges_ready boolean not null default false,       -- 送金を受け取れる状態か
  updated_at timestamptz not null default now()
);

create table public.shop_shipping_rates (
  shop_id uuid not null references public.shops(id) on delete cascade,
  zone text not null,
  fee integer not null check (fee >= 0 and fee <= 20000),
  primary key (shop_id, zone)
);

-- お店の持ち主が変えてよいのは中身だけ。審査の状態は管理者だけ
create or replace function public.guard_shop_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not is_privileged() then
    if new.status is distinct from old.status or new.owner_id is distinct from old.owner_id then
      raise exception '審査の状態は変えられません';
    end if;
  end if;
  return new;
end $$;
create trigger guard_shop_update before update on public.shops
  for each row execute function public.guard_shop_update();

-- ───────── 商品 ─────────
-- shop_id がある物は「買える商品」、ない物は会員が投稿した「紹介だけの商品」
create table public.products (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid references public.shops(id) on delete cascade,
  submitted_by uuid not null references auth.users(id) on delete set null,
  name text not null check (char_length(name) between 1 and 80),
  maker text not null,                                 -- 製造者
  category text not null check (category in ('調味料','米・穀物','麺・乾物','パン・菓子','飲み物','乳・卵','肉・魚の加工品','漬物・発酵食品','ジャム・はちみつ','子どものおやつ','その他')),
  description text not null default '',
  ingredients text not null,                           -- 原材料名（表示どおり）
  additives text not null default '',                  -- 添加物（表示どおり。ない時は空）
  free_of text[] not null default '{}',                -- 使っていない添加物の種類
  origin text not null default '',                     -- 主な原料の産地
  made_in text not null references public.prefectures(name), -- 製造所の都道府県
  content_amount text not null,                        -- 内容量
  best_before text not null default '',                -- 賞味期限の目安
  storage text not null default 'normal' check (storage in ('normal','cool','frozen')),
  allergens text[] not null default '{}',
  price integer check (price is null or (price >= 50 and price <= 1000000)),
  stock integer not null default 0 check (stock >= 0),
  images text[] not null default '{}',
  label_image text,                                    -- 表示ラベルの写真（投稿は必須）
  status text not null default 'pending' check (status in ('draft','pending','published','rejected','hidden')),
  reject_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sellable_has_price check (shop_id is null or price is not null),
  constraint post_has_label check (shop_id is not null or label_image is not null),
  constraint free_of_known check (free_of <@ array['保存料','着色料','甘味料','調味料（アミノ酸等）','香料','発色剤','漂白剤','増粘剤・安定剤','乳化剤','pH調整剤','酸化防止剤','防かび剤']::text[]),
  constraint allergens_known check (allergens <@ array['えび','かに','くるみ','小麦','そば','卵','乳','落花生','アーモンド','あわび','いか','いくら','オレンジ','カシューナッツ','キウイフルーツ','牛肉','ごま','さけ','さば','大豆','鶏肉','バナナ','豚肉','マカダミアナッツ','もも','やまいも','りんご','ゼラチン']::text[])
);
create index products_published on public.products(status, created_at desc);
create index products_shop on public.products(shop_id);

-- お店の商品を出すのはお店が承認済みの時だけ。審査の状態は管理者だけが変える
create or replace function public.guard_product() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_admin boolean := is_privileged();
begin
  new.updated_at := now();
  if v_admin then return new; end if;
  if tg_op = 'INSERT' then
    new.submitted_by := auth.uid();
    if new.shop_id is null then
      new.status := 'pending'; new.price := null; new.stock := 0;
    elsif new.status not in ('draft','pending') then
      new.status := 'pending';
    end if;
    return new;
  end if;
  -- 更新
  if new.shop_id is distinct from old.shop_id then raise exception 'お店は変えられません'; end if;
  if new.shop_id is null then
    raise exception '投稿した商品は、審査のあとは直せません。お問い合わせください';
  end if;
  -- 公開中の商品の中身（原材料・添加物・不使用）を変えたら、もう一度審査
  if old.status = 'published' and (new.ingredients is distinct from old.ingredients
      or new.additives is distinct from old.additives or new.free_of is distinct from old.free_of
      or new.allergens is distinct from old.allergens or new.name is distinct from old.name) then
    new.status := 'pending';
  elsif new.status is distinct from old.status and not (
      (old.status in ('draft','rejected') and new.status = 'pending')
   or (old.status = 'published' and new.status = 'hidden')
   or (old.status = 'hidden' and new.status = 'published')
   or (old.status = 'pending' and new.status = 'draft')) then
    raise exception 'この状態には変えられません';
  end if;
  return new;
end $$;
create trigger guard_product before insert or update on public.products
  for each row execute function public.guard_product();

create table public.favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  full_name text not null,
  postal_code text not null check (postal_code ~ '^[0-9]{3}-?[0-9]{4}$'),
  prefecture text not null references public.prefectures(name),
  city text not null,
  line1 text not null,
  line2 text not null default '',
  phone text not null check (phone ~ '^[0-9-]{10,13}$'),
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

-- ───────── 注文 ─────────
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  number text not null unique default to_char(now() at time zone 'Asia/Tokyo','YYMMDD') || '-' || upper(substr(md5(random()::text),1,6)),
  buyer_id uuid not null references auth.users(id) on delete restrict,
  status text not null default 'pending' check (status in ('pending','paid','expired','cancelled')),
  items_total integer not null,
  shipping_total integer not null,
  grand_total integer not null,
  ship_to jsonb not null,                              -- お届け先（注文の時の写し）
  buyer_email text not null,
  stripe_session_id text unique,
  stripe_payment_intent text,
  stripe_charge text,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.order_shops (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  shop_id uuid not null references public.shops(id) on delete restrict,
  items_total integer not null,
  shipping integer not null,
  fee integer not null,                                -- 市場の手数料
  payout integer not null,                             -- お店への送金額
  status text not null default 'pending' check (status in ('pending','paid','shipped','cancelled','expired')),
  stripe_transfer text,
  carrier text,
  tracking_number text,
  shipped_at timestamptz,
  cancelled_at timestamptz,
  cancel_reason text,
  unique (order_id, shop_id)
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_shop_id uuid not null references public.order_shops(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  name text not null,
  price integer not null,
  qty integer not null check (qty between 1 and 99),
  storage text not null
);

-- ───────── 送料と合計の計算（画面の見積もりと決済で同じ式を使う） ─────────
create or replace function public.quote_cart(p_items jsonb, p_prefecture text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_zone text;
  v_fee_rate numeric;
  v_result jsonb := '[]'::jsonb;
  v_errors jsonb := '[]'::jsonb;
  v_items_total int := 0; v_ship_total int := 0;
  r record; s record;
  v_sub int; v_ship int; v_base int; v_cool boolean; v_lines jsonb;
begin
  select fee_rate into v_fee_rate from platform_settings;
  if p_prefecture is not null then
    select zone into v_zone from prefectures where name = p_prefecture;
    if v_zone is null then raise exception 'お届け先の都道府県が正しくありません'; end if;
  end if;

  -- 入力の確かめ
  for r in select (e->>'product_id')::uuid as pid, (e->>'qty')::int as qty from jsonb_array_elements(coalesce(p_items,'[]'::jsonb)) e loop
    if r.qty is null or r.qty < 1 or r.qty > 99 then raise exception '数量が正しくありません'; end if;
  end loop;

  for s in
    select distinct sh.id, sh.name, sh.free_shipping_threshold, sh.cool_fee
    from jsonb_array_elements(p_items) e
    join products p on p.id = (e->>'product_id')::uuid
    join shops sh on sh.id = p.shop_id
  loop
    v_sub := 0; v_cool := false; v_lines := '[]'::jsonb;
    for r in
      select p.id, p.name, p.price, p.stock, p.storage, p.status, sh.status as shop_status, pp.charges_ready,
             sum((e->>'qty')::int)::int as qty
      from jsonb_array_elements(p_items) e
      join products p on p.id = (e->>'product_id')::uuid
      join shops sh on sh.id = p.shop_id
      left join shop_payouts pp on pp.shop_id = sh.id
      where p.shop_id = s.id
      group by p.id, sh.status, pp.charges_ready
    loop
      if r.status <> 'published' or r.shop_status <> 'approved' or not coalesce(r.charges_ready,false) then
        v_errors := v_errors || jsonb_build_object('product_id', r.id, 'message', r.name || 'は、今は買えません');
        continue;
      end if;
      if r.qty > r.stock then
        v_errors := v_errors || jsonb_build_object('product_id', r.id, 'message', r.name || 'の在庫は残り' || r.stock || '個です');
        continue;
      end if;
      v_sub := v_sub + r.price * r.qty;
      if r.storage in ('cool','frozen') then v_cool := true; end if;
      v_lines := v_lines || jsonb_build_object('product_id', r.id, 'name', r.name, 'price', r.price, 'qty', r.qty, 'storage', r.storage);
    end loop;
    if jsonb_array_length(v_lines) = 0 then continue; end if;

    v_ship := null;
    if v_zone is not null then
      select fee into v_base from shop_shipping_rates where shop_id = s.id and zone = v_zone;
      if v_base is null then
        v_errors := v_errors || jsonb_build_object('shop_id', s.id, 'message', s.name || 'は、このお届け先に発送していません');
        continue;
      end if;
      if s.free_shipping_threshold is not null and v_sub >= s.free_shipping_threshold then v_base := 0; end if;
      v_ship := v_base + case when v_cool then s.cool_fee else 0 end;
      v_ship_total := v_ship_total + v_ship;
    end if;
    v_items_total := v_items_total + v_sub;
    v_result := v_result || jsonb_build_object(
      'shop_id', s.id, 'shop_name', s.name, 'items', v_lines, 'items_total', v_sub,
      'shipping', v_ship, 'cool', v_cool, 'free_shipping_threshold', s.free_shipping_threshold,
      'fee', round(v_sub * v_fee_rate)::int,
      'until_free', case when s.free_shipping_threshold is null or v_sub >= s.free_shipping_threshold then 0 else s.free_shipping_threshold - v_sub end);
  end loop;

  return jsonb_build_object('shops', v_result, 'items_total', v_items_total,
    'shipping_total', case when v_zone is null then null else v_ship_total end,
    'grand_total', case when v_zone is null then null else v_items_total + v_ship_total end,
    'errors', v_errors);
end $$;

-- 決済の前に在庫を押さえる／決済が切れたら戻す（Stripe の通知から呼ぶ。service_role だけ）
create or replace function public.reserve_stock(p_order uuid) returns void
language plpgsql security definer set search_path = public as $$
declare r record;
begin
  for r in select oi.product_id, oi.qty, oi.name from order_items oi join order_shops os on os.id = oi.order_shop_id where os.order_id = p_order loop
    update products set stock = stock - r.qty where id = r.product_id and stock >= r.qty;
    if not found then raise exception '%の在庫が足りません', r.name; end if;
  end loop;
end $$;

create or replace function public.release_stock(p_order_shop uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update products p set stock = p.stock + oi.qty
  from order_items oi where oi.order_shop_id = p_order_shop and oi.product_id = p.id;
end $$;
revoke execute on function public.reserve_stock(uuid) from public, anon, authenticated;
revoke execute on function public.release_stock(uuid) from public, anon, authenticated;
grant execute on function public.reserve_stock(uuid), public.release_stock(uuid) to service_role;

-- 発送の登録（お店の持ち主だけ）
create or replace function public.mark_shipped(p_order_shop uuid, p_carrier text, p_tracking text) returns void
language plpgsql security definer set search_path = public as $$
begin
  update order_shops os set status = 'shipped', carrier = nullif(trim(p_carrier),''), tracking_number = nullif(trim(p_tracking),''), shipped_at = now()
  where os.id = p_order_shop and os.status = 'paid'
    and exists (select 1 from shops s where s.id = os.shop_id and s.owner_id = auth.uid());
  if not found then raise exception 'この注文は発送の登録ができません'; end if;
end $$;

-- ───────── 権限（RLS） ─────────
alter table public.profiles enable row level security;
alter table public.platform_settings enable row level security;
alter table public.prefectures enable row level security;
alter table public.shops enable row level security;
alter table public.shop_payouts enable row level security;
alter table public.shop_shipping_rates enable row level security;
alter table public.products enable row level security;
alter table public.favorites enable row level security;
alter table public.addresses enable row level security;
alter table public.orders enable row level security;
alter table public.order_shops enable row level security;
alter table public.order_items enable row level security;

create policy profiles_self on public.profiles for select using (id = auth.uid() or is_admin());
create policy profiles_update on public.profiles for update using (id = auth.uid() or is_admin());

create policy settings_read on public.platform_settings for select using (true);
create policy settings_admin on public.platform_settings for update using (is_admin());
create policy prefectures_read on public.prefectures for select using (true);

-- 承認済みのお店は誰でも見られる（特定商取引法の表示のため）。審査中は本人と管理者だけ
create policy shops_read on public.shops for select using (status = 'approved' or owner_id = auth.uid() or is_admin());
create policy shops_insert on public.shops for insert with check (owner_id = auth.uid() and status = 'pending');
create policy shops_update on public.shops for update using (owner_id = auth.uid() or is_admin());

create policy payouts_read on public.shop_payouts for select
  using (is_admin() or exists (select 1 from shops s where s.id = shop_id and s.owner_id = auth.uid()));

create policy rates_read on public.shop_shipping_rates for select using (true);
create policy rates_write on public.shop_shipping_rates for all
  using (is_admin() or exists (select 1 from shops s where s.id = shop_id and s.owner_id = auth.uid()))
  with check (is_admin() or exists (select 1 from shops s where s.id = shop_id and s.owner_id = auth.uid()));

create policy products_read on public.products for select using (
  status = 'published' or submitted_by = auth.uid() or is_admin()
  or exists (select 1 from shops s where s.id = shop_id and s.owner_id = auth.uid()));
create policy products_insert on public.products for insert with check (
  auth.uid() is not null and (shop_id is null or exists (select 1 from shops s where s.id = shop_id and s.owner_id = auth.uid())));
create policy products_update on public.products for update using (
  is_admin() or exists (select 1 from shops s where s.id = shop_id and s.owner_id = auth.uid()));
create policy products_delete on public.products for delete using (
  is_admin() or (status in ('draft','pending','rejected') and (submitted_by = auth.uid()
  or exists (select 1 from shops s where s.id = shop_id and s.owner_id = auth.uid()))));

create policy fav_self on public.favorites for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy addr_self on public.addresses for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- 注文：買った人・その注文のお店・管理者。書き込みは決済の窓口（service_role）だけ
-- 表どうしの権限が互いを見に行くと止まるので、判定は関数（権限を通さずに見る）にまとめる
create or replace function public.owns_shop(p_shop uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from shops where id = p_shop and owner_id = auth.uid());
$$;
create or replace function public.is_order_buyer(p_order uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from orders where id = p_order and buyer_id = auth.uid());
$$;
create or replace function public.is_order_seller(p_order uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from order_shops os join shops s on s.id = os.shop_id
                 where os.order_id = p_order and s.owner_id = auth.uid() and os.status in ('paid','shipped','cancelled'));
$$;

create policy orders_read on public.orders for select using (
  buyer_id = auth.uid() or is_admin() or is_order_seller(id));
create policy order_shops_read on public.order_shops for select using (
  is_admin() or is_order_buyer(order_id) or owns_shop(shop_id));
create policy order_items_read on public.order_items for select using (
  exists (select 1 from order_shops os where os.id = order_shop_id));  -- order_shops の権限がそのまま効く

-- ───────── 写真の置き場 ─────────
insert into storage.buckets (id, name, public) values ('product-images','product-images', true)
  on conflict (id) do nothing;
create policy images_read on storage.objects for select using (bucket_id = 'product-images');
create policy images_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and (storage.foldername(name))[1] = auth.uid()::text);
create policy images_delete on storage.objects for delete to authenticated
  using (bucket_id = 'product-images' and (storage.foldername(name))[1] = auth.uid()::text);
