// 画面からデータを読む・書く入口
// VITE_SUPABASE_URL があれば本物（Supabase ＋ Stripe）、なければ表示例のデータ（この端末の中だけ）で動く
import { createClient } from '@supabase/supabase-js'
import { quoteCart } from './quote.js'
import { seed } from './demoSeed.js'

const URL_ = import.meta.env.VITE_SUPABASE_URL
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY
export const sb = URL_ && KEY ? createClient(URL_, KEY, { auth: { persistSession: true, autoRefreshToken: true } }) : null
export const IS_DEMO = !sb

const PRODUCT_LIST = 'id, name, maker, category, price, stock, free_of, made_in, storage, images, shop_id, content_amount, created_at, shops(name, slug)'

function must({ data, error }) {
  if (error) throw new Error(toJa(error.message))
  return data
}
function toJa(m = '') {
  if (/Invalid login|otp|token has expired|Token has expired/i.test(m)) return 'コードが違うか、期限が切れています。最新のメールのコードを入れてください'
  if (/rate limit|security purposes/i.test(m)) return '短い間に何度も送られました。1分ほど待ってからもう一度お試しください'
  if (/duplicate key.*slug/i.test(m)) return 'このお店のアドレス名は使われています。別の名前にしてください'
  if (/violates check constraint/i.test(m)) return '入力の形が正しくない所があります'
  if (/row-level security|permission denied/i.test(m)) return 'この操作はできません'
  return m
}

// 写真は送る前に長い辺 1600px までに縮める（通信量と保存量を減らす）
async function shrink(file, max = 1600) {
  const img = await createImageBitmap(file)
  const s = Math.min(1, max / Math.max(img.width, img.height))
  const c = document.createElement('canvas')
  c.width = Math.round(img.width * s); c.height = Math.round(img.height * s)
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
  return new Promise((res) => c.toBlob(res, 'image/jpeg', 0.86))
}
const readAsDataUrl = (blob) => new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(blob) })

// ───────────────── 本物（Supabase） ─────────────────
const real = {
  async session() { return (await sb.auth.getSession()).data.session?.user ?? null },
  onAuth(cb) { return sb.auth.onAuthStateChange((_e, s) => cb(s?.user ?? null)).data.subscription.unsubscribe },
  async sendCode(email) { must(await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: true } })) },
  async verifyCode(email, token) { must(await sb.auth.verifyOtp({ email, token, type: 'email' })) },
  async signOut() { await sb.auth.signOut({ scope: 'local' }) },
  async profile() {
    const u = await this.session(); if (!u) return null
    return must(await sb.from('profiles').select('*').eq('id', u.id).single())
  },

  async products({ q, category, freeOf = [], buyable, sort = 'new' } = {}) {
    let x = sb.from('products').select(PRODUCT_LIST).eq('status', 'published')
    if (q) {
      const s = q.replace(/[%,()]/g, ' ').trim()
      if (s) x = x.or(`name.ilike.%${s}%,maker.ilike.%${s}%,ingredients.ilike.%${s}%`)
    }
    if (category) x = x.eq('category', category)
    if (freeOf.length) x = x.contains('free_of', freeOf)
    if (buyable) x = x.not('shop_id', 'is', null).gt('stock', 0)
    x = sort === 'price' ? x.order('price', { ascending: true, nullsFirst: false }) : x.order('created_at', { ascending: false })
    return must(await x.limit(60))
  },
  async product(id) { return must(await sb.from('products').select('*, shops(*)').eq('id', id).maybeSingle()) },
  async shop(slug) {
    const shop = must(await sb.from('shops').select('*').eq('slug', slug).maybeSingle())
    if (!shop) return null
    const [products, rates] = await Promise.all([
      sb.from('products').select(PRODUCT_LIST).eq('shop_id', shop.id).eq('status', 'published').order('created_at', { ascending: false }),
      sb.from('shop_shipping_rates').select('*').eq('shop_id', shop.id),
    ])
    return { ...shop, products: must(products), rates: must(rates) }
  },
  async quote(items, prefecture) { return must(await sb.rpc('quote_cart', { p_items: items, p_prefecture: prefecture || null })) },
  async checkout(items, addressId) {
    const { data, error } = await sb.functions.invoke('checkout', { body: { items, address_id: addressId } })
    if (error) {
      const body = await error.context?.json?.().catch(() => null)
      throw new Error(body?.error ?? '支払いの画面を開けませんでした')
    }
    window.location.href = data.url
  },

  async favorites() {
    const u = await this.session(); if (!u) return []
    return must(await sb.from('favorites').select(`product_id, products(${PRODUCT_LIST})`).eq('user_id', u.id).order('created_at', { ascending: false }))
      .map((f) => f.products).filter(Boolean)
  },
  async favoriteIds() {
    const u = await this.session(); if (!u) return []
    return must(await sb.from('favorites').select('product_id').eq('user_id', u.id)).map((f) => f.product_id)
  },
  async toggleFavorite(productId, on) {
    const u = await this.session(); if (!u) throw new Error('ログインしてください')
    if (on) must(await sb.from('favorites').upsert({ user_id: u.id, product_id: productId }))
    else must(await sb.from('favorites').delete().eq('user_id', u.id).eq('product_id', productId))
  },

  async addresses() { return must(await sb.from('addresses').select('*').order('created_at')) },
  async saveAddress(a) {
    const u = await this.session()
    const row = { ...a, user_id: u.id }
    if (a.id) return must(await sb.from('addresses').update(row).eq('id', a.id).select().single())
    return must(await sb.from('addresses').insert(row).select().single())
  },
  async deleteAddress(id) { must(await sb.from('addresses').delete().eq('id', id)) },

  async myOrders() {
    const u = await this.session()
    return must(await sb.from('orders').select('*, order_shops(*, shops(name, slug), order_items(*))')
      .eq('buyer_id', u.id).in('status', ['paid', 'cancelled']).order('created_at', { ascending: false }))
  },
  async order(id) { return must(await sb.from('orders').select('*, order_shops(*, shops(name, slug, legal_email, legal_phone), order_items(*))').eq('id', id).maybeSingle()) },

  // 出店
  async myShop() {
    const u = await this.session(); if (!u) return null
    const shop = must(await sb.from('shops').select('*').eq('owner_id', u.id).maybeSingle())
    if (!shop) return null
    const [rates, pay] = await Promise.all([
      sb.from('shop_shipping_rates').select('*').eq('shop_id', shop.id),
      sb.from('shop_payouts').select('charges_ready, stripe_account_id').eq('shop_id', shop.id).maybeSingle(),
    ])
    return { ...shop, rates: must(rates), payout: must(pay) }
  },
  async saveShop(s) {
    const u = await this.session()
    const { id, rates, payout, ...row } = s
    if (id) return must(await sb.from('shops').update(row).eq('id', id).select().single())
    return must(await sb.from('shops').insert({ ...row, owner_id: u.id }).select().single())
  },
  async saveRates(shopId, rates) {
    must(await sb.from('shop_shipping_rates').delete().eq('shop_id', shopId))
    const rows = rates.filter((r) => r.fee !== '' && r.fee != null).map((r) => ({ shop_id: shopId, zone: r.zone, fee: Number(r.fee) }))
    if (rows.length) must(await sb.from('shop_shipping_rates').insert(rows))
  },
  async onboard(action = 'onboard') {
    const { data, error } = await sb.functions.invoke('seller-onboard', { body: { action } })
    if (error) { const b = await error.context?.json?.().catch(() => null); throw new Error(b?.error ?? 'Stripe につなげませんでした') }
    if (data.url) window.location.href = data.url
    return data
  },
  async shopProducts(shopId) { return must(await sb.from('products').select('*').eq('shop_id', shopId).order('created_at', { ascending: false })) },
  async saveProduct(p) {
    const { id, shops, ...row } = p
    if (id) return must(await sb.from('products').update(row).eq('id', id).select().single())
    const u = await this.session()
    return must(await sb.from('products').insert({ ...row, submitted_by: u.id }).select().single())
  },
  async deleteProduct(id) { must(await sb.from('products').delete().eq('id', id)) },
  async shopOrders(shopId) {
    return must(await sb.from('order_shops').select('*, orders(number, ship_to, buyer_email, paid_at), order_items(*)')
      .eq('shop_id', shopId).in('status', ['paid', 'shipped', 'cancelled']).order('id', { ascending: false }))
      .sort((a, b) => (b.orders?.paid_at ?? '').localeCompare(a.orders?.paid_at ?? ''))
  },
  async markShipped(id, carrier, tracking) { must(await sb.rpc('mark_shipped', { p_order_shop: id, p_carrier: carrier, p_tracking: tracking })) },
  async cancelOrderShop(id, reason) {
    const { error } = await sb.functions.invoke('order-cancel', { body: { order_shop_id: id, reason } })
    if (error) { const b = await error.context?.json?.().catch(() => null); throw new Error(b?.error ?? '取り消せませんでした') }
  },
  async uploadImage(file, max = 1600) {
    const u = await this.session()
    const blob = await shrink(file, max)
    const path = `${u.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`
    must(await sb.storage.from('product-images').upload(path, blob, { contentType: 'image/jpeg' }))
    return sb.storage.from('product-images').getPublicUrl(path).data.publicUrl
  },
  async myPosts() {
    const u = await this.session()
    return must(await sb.from('products').select('*').is('shop_id', null).eq('submitted_by', u.id).order('created_at', { ascending: false }))
  },

  // みんなのリクエスト（書いた人の名前は出さない）
  async requests({ sort = 'wants', category = '', limit = 60 } = {}) {
    let x = sb.from('requests').select('id, title, body, category, status, wants, created_at, request_answers(count)').in('status', ['open', 'answered'])
    if (category) x = x.eq('category', category)
    x = sort === 'new' ? x.order('created_at', { ascending: false }) : x.order('wants', { ascending: false }).order('created_at', { ascending: false })
    return must(await x.limit(limit)).map((r) => ({ ...r, answers: r.request_answers?.[0]?.count ?? 0 }))
  },
  async request(id) {
    return must(await sb.from('requests').select('id, title, body, category, status, wants, created_at, request_answers(id, body, created_at, shop_id, shops(name, slug), products(id, name, images, price))').eq('id', id).maybeSingle())
  },
  async createRequest({ title, body, category }) {
    return must(await sb.from('requests').insert({ title: title.trim(), body: body?.trim() || null, category: category || null }).select('id').single())
  },
  async myWantIds() {
    const u = await this.session(); if (!u) return []
    return must(await sb.from('request_wants').select('request_id').eq('user_id', u.id)).map((r) => r.request_id)
  },
  async toggleWant(id, on) {
    const u = await this.session(); if (!u) throw new Error('ログインしてください')
    if (on) must(await sb.from('request_wants').insert({ request_id: id }))
    else must(await sb.from('request_wants').delete().eq('request_id', id).eq('user_id', u.id))
  },
  async answerRequest(requestId, { shop_id, product_id, body }) {
    must(await sb.from('request_answers').insert({ request_id: requestId, shop_id, product_id: product_id || null, body: body.trim() }))
  },
  async myRequests() {
    const u = await this.session()
    return must(await sb.from('requests').select('id, title, status, wants, created_at, request_answers(count)').eq('user_id', u.id).order('created_at', { ascending: false }))
      .map((r) => ({ ...r, answers: r.request_answers?.[0]?.count ?? 0 }))
  },
  async hideRequest(id) { must(await sb.from('requests').update({ status: 'hidden' }).eq('id', id)) },

  // 管理
  async adminQueue() {
    const [shops, products, settings] = await Promise.all([
      sb.from('shops').select('*').eq('status', 'pending').order('created_at'),
      sb.from('products').select('*, shops(name)').eq('status', 'pending').order('created_at'),
      sb.from('platform_settings').select('*').single(),
    ])
    return { shops: must(shops), products: must(products), settings: must(settings) }
  },
  async decideShop(id, status) { must(await sb.from('shops').update({ status }).eq('id', id)) },
  async decideProduct(id, status, reason = null) { must(await sb.from('products').update({ status, reject_reason: reason }).eq('id', id)) },
  async feeRate() { return Number(must(await sb.from('platform_settings').select('fee_rate').single()).fee_rate) },
  async saveFeeRate(rate) { must(await sb.from('platform_settings').update({ fee_rate: rate, updated_at: new Date().toISOString() }).eq('id', true)) },
}

// ───────────────── 表示例（この端末の中だけ） ─────────────────
const KEY_DB = 'ichiba_demo_v2'
const load = () => { try { return JSON.parse(localStorage.getItem(KEY_DB)) ?? seed() } catch { return seed() } }
let D = typeof localStorage === 'undefined' ? seed() : load()
// 前の版の表示例データには、リクエストの表がない
if (!D.requests) { const f = seed(); Object.assign(D, { requests: f.requests, wants: f.wants, answers: f.answers }) }
const reqOut = (r) => ({ id: r.id, title: r.title, body: r.body, category: r.category, status: r.status, wants: r.wants, created_at: r.created_at, answers: D.answers.filter((a) => a.request_id === r.id).length })
const save = () => { try { localStorage.setItem(KEY_DB, JSON.stringify(D)) } catch { /* 容量いっぱい */ } }
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2))
const listeners = new Set()
const me = () => D.users.find((u) => u.id === D.sessionUser) ?? null
const wait = (ms = 120) => new Promise((r) => setTimeout(r, ms))
const withShop = (p) => { const s = D.shops.find((x) => x.id === p.shop_id); return { ...p, shops: s ? { ...s } : null } }
const need = () => { const u = me(); if (!u) throw new Error('ログインしてください'); return u }
const isAdmin = () => me()?.role === 'admin'

const demo = {
  async session() { return me() },
  onAuth(cb) { listeners.add(cb); return () => listeners.delete(cb) },
  async sendCode(email) { await wait(300); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('メールアドレスの形が正しくありません') },
  async verifyCode(email, token) {
    await wait(300)
    if (!/^\d{6}$/.test(token)) throw new Error('6桁の数字を入れてください')
    let u = D.users.find((x) => x.email === email)
    if (!u) { u = { id: uid(), email, role: D.users.length === 0 ? 'admin' : 'member', display_name: '' }; D.users.push(u) }
    D.sessionUser = u.id; save(); listeners.forEach((f) => f(u))
  },
  async signOut() { D.sessionUser = null; save(); listeners.forEach((f) => f(null)) },
  async profile() { return me() },

  async products({ q, category, freeOf = [], buyable, sort = 'new' } = {}) {
    await wait()
    let list = D.products.filter((p) => p.status === 'published')
    if (q) { const s = q.trim(); list = list.filter((p) => [p.name, p.maker, p.ingredients].some((t) => t.includes(s))) }
    if (category) list = list.filter((p) => p.category === category)
    if (freeOf.length) list = list.filter((p) => freeOf.every((f) => p.free_of.includes(f)))
    if (buyable) list = list.filter((p) => p.shop_id && p.stock > 0)
    list = [...list].sort(sort === 'price' ? (a, b) => (a.price ?? 1e9) - (b.price ?? 1e9) : (a, b) => b.created_at.localeCompare(a.created_at))
    return list.map(withShop)
  },
  async product(id) { await wait(); const p = D.products.find((x) => x.id === id); return p ? withShop(p) : null },
  async shop(slug) {
    await wait()
    const s = D.shops.find((x) => x.slug === slug && (x.status === 'approved' || x.owner_id === me()?.id)); if (!s) return null
    return { ...s, products: D.products.filter((p) => p.shop_id === s.id && p.status === 'published').map(withShop), rates: D.rates.filter((r) => r.shop_id === s.id) }
  },
  async quote(items, prefecture) {
    return quoteCart({ items, prefecture, products: D.products, shops: D.shops, rates: D.rates, payouts: D.payouts, feeRate: D.settings.fee_rate })
  },
  async checkout(items, addressId) {
    const u = need()
    const addr = D.addresses.find((a) => a.id === addressId && a.user_id === u.id)
    if (!addr) throw new Error('お届け先を選んでください')
    const q = await this.quote(items, addr.prefecture)
    if (q.errors.length) throw new Error(q.errors.map((e) => e.message).join('\n'))
    await wait(600)
    // 表示例では、支払い画面の代わりに、その場で支払い済みにする
    const id = uid()
    const now = new Date().toISOString()
    const order = {
      id, number: now.slice(2, 10).replace(/-/g, '') + '-' + id.slice(0, 6).toUpperCase(), buyer_id: u.id, status: 'paid',
      items_total: q.items_total, shipping_total: q.shipping_total, grand_total: q.grand_total, ship_to: { ...addr }, buyer_email: u.email,
      paid_at: now, created_at: now,
      order_shops: q.shops.map((s) => ({
        id: uid(), order_id: id, shop_id: s.shop_id, items_total: s.items_total, shipping: s.shipping, fee: s.fee,
        payout: s.items_total + s.shipping - s.fee, status: 'paid', carrier: null, tracking_number: null, shipped_at: null,
        order_items: s.items.map((i) => ({ id: uid(), ...i })),
      })),
    }
    for (const s of order.order_shops) for (const i of s.order_items) { const p = D.products.find((x) => x.id === i.product_id); p.stock -= i.qty }
    D.orders.push(order); save()
    window.location.hash = `#/order/${id}?paid=1`
  },

  async favorites() { const u = me(); if (!u) return []; return D.favorites.filter((f) => f.user_id === u.id).map((f) => D.products.find((p) => p.id === f.product_id)).filter(Boolean).map(withShop) },
  async favoriteIds() { const u = me(); return u ? D.favorites.filter((f) => f.user_id === u.id).map((f) => f.product_id) : [] },
  async toggleFavorite(productId, on) {
    const u = need()
    D.favorites = D.favorites.filter((f) => !(f.user_id === u.id && f.product_id === productId))
    if (on) D.favorites.unshift({ user_id: u.id, product_id: productId })
    save()
  },

  async addresses() { const u = need(); return D.addresses.filter((a) => a.user_id === u.id) },
  async saveAddress(a) {
    const u = need()
    if (!/^[0-9]{3}-?[0-9]{4}$/.test(a.postal_code)) throw new Error('郵便番号は7桁の数字で入れてください')
    if (!/^[0-9-]{10,13}$/.test(a.phone)) throw new Error('電話番号は数字で入れてください')
    if (a.id) { const i = D.addresses.findIndex((x) => x.id === a.id); D.addresses[i] = { ...D.addresses[i], ...a }; save(); return D.addresses[i] }
    const row = { ...a, id: uid(), user_id: u.id }; D.addresses.push(row); save(); return row
  },
  async deleteAddress(id) { D.addresses = D.addresses.filter((a) => a.id !== id); save() },

  async myOrders() { const u = need(); return D.orders.filter((o) => o.buyer_id === u.id).map(decorateOrder).reverse() },
  async order(id) { const o = D.orders.find((x) => x.id === id); return o ? decorateOrder(o) : null },

  async myShop() {
    const u = me(); if (!u) return null
    const s = D.shops.find((x) => x.owner_id === u.id); if (!s) return null
    return { ...s, rates: D.rates.filter((r) => r.shop_id === s.id), payout: D.payouts.find((p) => p.shop_id === s.id) ?? null }
  },
  async saveShop(s) {
    const u = need()
    const { rates, payout, ...row } = s
    if (!/^[a-z0-9-]{3,40}$/.test(row.slug)) throw new Error('お店のアドレス名は、半角の英小文字・数字・ハイフンで3〜40文字にしてください')
    if (D.shops.some((x) => x.slug === row.slug && x.id !== row.id)) throw new Error('このお店のアドレス名は使われています。別の名前にしてください')
    if (row.id) { const i = D.shops.findIndex((x) => x.id === row.id); D.shops[i] = { ...D.shops[i], ...row, status: D.shops[i].status }; save(); return D.shops[i] }
    // 表示例では、申し込みの審査はその場で通す
    const shop = { ...row, id: uid(), owner_id: u.id, status: 'approved', created_at: new Date().toISOString() }
    D.shops.push(shop); save(); return shop
  },
  async saveRates(shopId, rates) {
    D.rates = D.rates.filter((r) => r.shop_id !== shopId).concat(rates.filter((r) => r.fee !== '' && r.fee != null).map((r) => ({ shop_id: shopId, zone: r.zone, fee: Number(r.fee) })))
    save()
  },
  async onboard(action = 'onboard') {
    const s = await this.myShop(); if (!s) throw new Error('先に出店の申し込みをしてください')
    await wait(500)
    if (action === 'dashboard') throw new Error('表示例では、売上の管理画面（Stripe）は開けません')
    D.payouts = D.payouts.filter((p) => p.shop_id !== s.id).concat({ shop_id: s.id, stripe_account_id: 'acct_demo', charges_ready: true }); save()
    return { ready: true }
  },
  async shopProducts(shopId) { return D.products.filter((p) => p.shop_id === shopId).sort((a, b) => b.created_at.localeCompare(a.created_at)) },
  async saveProduct(p) {
    const u = need()
    const { shops, ...row } = p
    const now = new Date().toISOString()
    if (row.id) {
      const i = D.products.findIndex((x) => x.id === row.id)
      const old = D.products[i]
      let status = row.status ?? old.status
      if (old.status === 'published' && ['ingredients', 'additives', 'name'].some((k) => row[k] !== undefined && row[k] !== old[k])) status = 'published' // 表示例では審査を飛ばす
      D.products[i] = { ...old, ...row, status, updated_at: now }; save(); return D.products[i]
    }
    const created = { ...row, id: uid(), submitted_by: u.id, status: row.shop_id ? (row.status === 'draft' ? 'draft' : 'published') : 'pending', created_at: now, updated_at: now }
    if (!created.shop_id) { created.price = null; created.stock = 0 }
    D.products.push(created); save(); return created
  },
  async deleteProduct(id) { D.products = D.products.filter((p) => p.id !== id); save() },
  async shopOrders(shopId) {
    const rows = []
    for (const o of D.orders) for (const s of o.order_shops) if (s.shop_id === shopId) rows.push({ ...s, orders: { number: o.number, ship_to: o.ship_to, buyer_email: o.buyer_email, paid_at: o.paid_at } })
    return rows.reverse()
  },
  async markShipped(id, carrier, tracking) {
    for (const o of D.orders) for (const s of o.order_shops) if (s.id === id) {
      if (s.status !== 'paid') throw new Error('この注文は発送の登録ができません')
      Object.assign(s, { status: 'shipped', carrier, tracking_number: tracking, shipped_at: new Date().toISOString() })
    }
    save()
  },
  async cancelOrderShop(id, reason) {
    if (!reason?.trim()) throw new Error('取り消す理由を書いてください')
    for (const o of D.orders) for (const s of o.order_shops) if (s.id === id) {
      if (s.status !== 'paid') throw new Error('発送前の支払い済みの注文だけ取り消せます')
      Object.assign(s, { status: 'cancelled', cancel_reason: reason, cancelled_at: new Date().toISOString() })
      for (const i of s.order_items) { const p = D.products.find((x) => x.id === i.product_id); if (p) p.stock += i.qty }
      if (o.order_shops.every((x) => x.status === 'cancelled')) o.status = 'cancelled'
    }
    save()
  },
  async uploadImage(file, max = 900) { need(); return readAsDataUrl(await shrink(file, Math.min(max, 900))) },
  async myPosts() { const u = need(); return D.products.filter((p) => !p.shop_id && p.submitted_by === u.id) },

  async requests({ sort = 'wants', category = '' } = {}) {
    await wait()
    let list = D.requests.filter((r) => r.status !== 'hidden' && (!category || r.category === category))
    list = [...list].sort(sort === 'new' ? (a, b) => b.created_at.localeCompare(a.created_at) : (a, b) => b.wants - a.wants || b.created_at.localeCompare(a.created_at))
    return list.map(reqOut)
  },
  async request(id) {
    await wait()
    const r = D.requests.find((x) => x.id === id && (x.status !== 'hidden' || x.user_id === me()?.id || isAdmin())); if (!r) return null
    const answers = D.answers.filter((a) => a.request_id === id).map((a) => {
      const s = D.shops.find((x) => x.id === a.shop_id); const p = D.products.find((x) => x.id === a.product_id)
      return { ...a, shops: s ? { name: s.name, slug: s.slug } : null, products: p ? { id: p.id, name: p.name, images: p.images, price: p.price } : null }
    })
    return { ...reqOut(r), request_answers: answers }
  },
  async createRequest({ title, body, category }) {
    const u = need(); await wait()
    const t = title.trim()
    if (t.length < 2 || t.length > 40) throw new Error('欲しい物は2〜40文字で書いてください')
    if ((body ?? '').length > 400) throw new Error('くわしい説明は400文字までです')
    if (D.requests.filter((r) => r.user_id === u.id && Date.now() - Date.parse(r.created_at) < 864e5).length >= 10) throw new Error('リクエストは1日10件までです')
    const r = { id: uid(), user_id: u.id, title: t, body: body?.trim() || null, category: category || null, status: 'open', wants: 0, created_at: new Date().toISOString() }
    D.requests.push(r); save(); return { id: r.id }
  },
  async myWantIds() { const u = me(); return u ? D.wants.filter((w) => w.user_id === u.id).map((w) => w.request_id) : [] },
  async toggleWant(id, on) {
    const u = need()
    D.wants = D.wants.filter((w) => !(w.request_id === id && w.user_id === u.id))
    if (on) D.wants.push({ request_id: id, user_id: u.id })
    const r = D.requests.find((x) => x.id === id); r.wants = Math.max(0, r.wants + (on ? 1 : -1)); save()
  },
  async answerRequest(requestId, { shop_id, product_id, body }) {
    const u = need(); await wait()
    const s = D.shops.find((x) => x.id === shop_id && x.owner_id === u.id)
    if (!s || s.status !== 'approved') throw new Error('出店中のお店だけが応えられます')
    if (!body?.trim()) throw new Error('ひとことを書いてください')
    if (D.answers.some((a) => a.request_id === requestId && a.shop_id === shop_id)) throw new Error('このリクエストには、もう応えています')
    D.answers.push({ id: uid(), request_id: requestId, shop_id, product_id: product_id || null, body: body.trim(), created_at: new Date().toISOString() })
    const r = D.requests.find((x) => x.id === requestId); if (r.status === 'open') r.status = 'answered'
    save()
  },
  async myRequests() { const u = need(); return D.requests.filter((r) => r.user_id === u.id).sort((a, b) => b.created_at.localeCompare(a.created_at)).map(reqOut) },
  async hideRequest(id) { if (!isAdmin()) throw new Error('この操作はできません'); D.requests.find((r) => r.id === id).status = 'hidden'; save() },

  async adminQueue() {
    if (!isAdmin()) throw new Error('この操作はできません')
    return { shops: D.shops.filter((s) => s.status === 'pending'), products: D.products.filter((p) => p.status === 'pending').map(withShop), settings: D.settings }
  },
  async decideShop(id, status) { D.shops.find((s) => s.id === id).status = status; save() },
  async decideProduct(id, status, reason = null) { Object.assign(D.products.find((p) => p.id === id), { status, reject_reason: reason }); save() },
  async feeRate() { need(); return D.settings.fee_rate },
  async saveFeeRate(rate) { D.settings.fee_rate = rate; save() },
  resetDemo() { D = seed(); save(); listeners.forEach((f) => f(null)) },
}

function decorateOrder(o) {
  return { ...o, order_shops: o.order_shops.map((s) => ({ ...s, shops: D.shops.find((x) => x.id === s.shop_id) })) }
}

export const api = IS_DEMO ? demo : real
