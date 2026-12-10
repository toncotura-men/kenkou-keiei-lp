// 発送前の注文を取り消す（お店か管理者）
// お店へ送ったお金を戻し（送金の取り消し）→ 買った人に返金 → 在庫を戻す
import { admin, caller, cors, fail, json, stripe } from '../_shared/util.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const user = await caller(req)
  if (!user) return fail('ログインしてください', 401)
  const { order_shop_id, reason } = await req.json().catch(() => ({}))
  if (!order_shop_id || !String(reason ?? '').trim()) return fail('取り消す理由を書いてください')

  const db = admin()
  const { data: os } = await db.from('order_shops').select('*, shops(owner_id), orders(id, stripe_payment_intent)').eq('id', order_shop_id).maybeSingle()
  if (!os) return fail('注文が見つかりません', 404)
  const { data: me } = await db.from('profiles').select('role').eq('id', user.id).single()
  if (os.shops.owner_id !== user.id && me?.role !== 'admin') return fail('この注文は取り消せません', 403)
  if (os.status !== 'paid') return fail('発送前の支払い済みの注文だけ取り消せます', 409)

  // 先に「取り消し中」にして、2回押されても二重に返金しない
  const { data: locked } = await db.from('order_shops')
    .update({ status: 'cancelled', cancelled_at: new Date().toISOString(), cancel_reason: String(reason).slice(0, 300) })
    .eq('id', os.id).eq('status', 'paid').select().maybeSingle()
  if (!locked) return fail('すでに処理されています', 409)

  try {
    if (os.stripe_transfer) {
      await stripe(`transfers/${os.stripe_transfer}/reversals`, { amount: os.payout }, { idempotencyKey: `reversal-${os.id}` })
    }
    await stripe('refunds', {
      payment_intent: os.orders.stripe_payment_intent,
      amount: os.items_total + os.shipping,
      metadata: { order_shop_id: os.id },
    }, { idempotencyKey: `refund-${os.id}` })
    await db.rpc('release_stock', { p_order_shop: os.id })

    // お店ごとの注文が全部取り消しなら、注文そのものも取り消し
    const { data: rest } = await db.from('order_shops').select('status').eq('order_id', os.order_id)
    if ((rest ?? []).every((r) => r.status === 'cancelled')) {
      await db.from('orders').update({ status: 'cancelled' }).eq('id', os.order_id)
    }
    return json({ ok: true })
  } catch (e) {
    // Stripe で失敗したら元に戻す（同じ鍵で送り直せば二重にはならない）
    await db.from('order_shops').update({ status: 'paid', cancelled_at: null, cancel_reason: null }).eq('id', os.id)
    return fail(`返金できませんでした：${(e as Error).message}`, 502)
  }
})
