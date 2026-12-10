// 注文を作り、Stripe の支払い画面（Checkout）へ送る
// 金額はすべてサーバーで計算し直す（画面から送られた金額は使わない）
import { admin, caller, cors, fail, json, SITE_URL, stripe } from '../_shared/util.ts'

const STORAGE_LABEL: Record<string, string> = { normal: '', cool: '（冷蔵）', frozen: '（冷凍）' }

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return fail('POST で呼んでください', 405)

  const user = await caller(req)
  if (!user) return fail('ログインしてください', 401)

  let body: { items?: { product_id: string; qty: number }[]; address_id?: string }
  try { body = await req.json() } catch { return fail('送られた内容が読めません') }
  const items = (body.items ?? []).filter((i) => i && typeof i.product_id === 'string')
  if (!items.length || items.length > 50) return fail('カートが空です')

  const db = admin()
  const { data: addr } = await db.from('addresses').select('*').eq('id', body.address_id ?? '').eq('user_id', user.id).maybeSingle()
  if (!addr) return fail('お届け先を選んでください')

  const { data: quote, error: qErr } = await db.rpc('quote_cart', { p_items: items, p_prefecture: addr.prefecture })
  if (qErr) return fail(qErr.message)
  if (quote.errors.length) return json({ error: quote.errors.map((e: { message: string }) => e.message).join('\n'), errors: quote.errors }, 409)
  if (!quote.shops.length) return fail('買える商品がありません')

  // 注文を作る（支払い前）
  const shipTo = {
    full_name: addr.full_name, postal_code: addr.postal_code, prefecture: addr.prefecture,
    city: addr.city, line1: addr.line1, line2: addr.line2, phone: addr.phone,
  }
  const { data: order, error: oErr } = await db.from('orders').insert({
    buyer_id: user.id, items_total: quote.items_total, shipping_total: quote.shipping_total,
    grand_total: quote.grand_total, ship_to: shipTo, buyer_email: user.email,
  }).select().single()
  if (oErr) return fail('注文を作れませんでした', 500)

  for (const s of quote.shops) {
    const { data: os, error } = await db.from('order_shops').insert({
      order_id: order.id, shop_id: s.shop_id, items_total: s.items_total, shipping: s.shipping,
      fee: s.fee, payout: s.items_total + s.shipping - s.fee,
    }).select().single()
    if (error) { await db.from('orders').delete().eq('id', order.id); return fail('注文を作れませんでした', 500) }
    const { error: iErr } = await db.from('order_items').insert(s.items.map((i: Record<string, unknown>) => ({
      order_shop_id: os.id, product_id: i.product_id, name: i.name, price: i.price, qty: i.qty, storage: i.storage,
    })))
    if (iErr) { await db.from('orders').delete().eq('id', order.id); return fail('注文を作れませんでした', 500) }
  }

  // 在庫を押さえる（支払いの間に売り切れないように）。30分で支払いがなければ戻す
  const { error: rErr } = await db.rpc('reserve_stock', { p_order: order.id })
  if (rErr) { await db.from('orders').delete().eq('id', order.id); return fail(rErr.message, 409) }

  const lineItems: Record<string, unknown>[] = []
  for (const s of quote.shops) {
    for (const i of s.items) {
      lineItems.push({
        quantity: i.qty,
        price_data: { currency: 'jpy', unit_amount: i.price, product_data: { name: `${i.name}${STORAGE_LABEL[i.storage]}`, description: s.shop_name } },
      })
    }
    if (s.shipping > 0) {
      lineItems.push({
        quantity: 1,
        price_data: { currency: 'jpy', unit_amount: s.shipping, product_data: { name: `送料（${s.shop_name}）${s.cool ? '・クール便代を含む' : ''}` } },
      })
    }
  }

  try {
    const session = await stripe('checkout/sessions', {
      mode: 'payment',
      locale: 'ja',
      customer_email: user.email,
      client_reference_id: order.id,
      line_items: Object.fromEntries(lineItems.map((li, i) => [i, li])),
      payment_method_types: { 0: 'card' },          // カード・Apple Pay・Google Pay
      expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
      success_url: `${SITE_URL}/#/order/${order.id}?paid=1`,
      cancel_url: `${SITE_URL}/#/cart`,
      metadata: { order_id: order.id },
      payment_intent_data: { transfer_group: order.id, metadata: { order_id: order.id }, description: `注文 ${order.number}` },
    }, { idempotencyKey: `checkout-${order.id}` })
    await db.from('orders').update({ stripe_session_id: session.id }).eq('id', order.id)
    return json({ url: session.url, order_id: order.id })
  } catch (e) {
    // 支払い画面を作れなかった時は、押さえた在庫を戻して注文を消す
    const { data: oss } = await db.from('order_shops').select('id').eq('order_id', order.id)
    for (const os of oss ?? []) await db.rpc('release_stock', { p_order_shop: os.id })
    await db.from('orders').delete().eq('id', order.id)
    return fail(`支払いの画面を開けませんでした：${(e as Error).message}`, 502)
  }
})
