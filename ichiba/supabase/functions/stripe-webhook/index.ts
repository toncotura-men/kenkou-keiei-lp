// Stripe からの通知を受ける
// ・支払い完了 → 注文を「支払い済み」にし、手数料を引いた額を各お店へ送金
// ・支払いの期限切れ → 押さえた在庫を戻す
// ・お店の口座の状態が変わった → 売れる状態かを記録
// 同じ通知が何度来ても結果が変わらないように作る
import { admin, fail, json, stripe, verifyStripeSignature } from '../_shared/util.ts'

const SECRET = Deno.env.get('STRIPE_WEBHOOK_SECRET') ?? ''

Deno.serve(async (req) => {
  const payload = await req.text()
  if (!SECRET || !(await verifyStripeSignature(payload, req.headers.get('Stripe-Signature'), SECRET))) {
    return fail('署名が合いません', 400)
  }
  const event = JSON.parse(payload)
  const db = admin()
  const obj = event.data.object

  try {
    if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
      if (obj.payment_status !== 'paid') return json({ ok: true })
      const orderId = obj.metadata?.order_id
      const pi = await stripe(`payment_intents/${obj.payment_intent}`, {}, { method: 'GET' })
      // pending の時だけ paid にする（同じ通知が2回来ても1回分）
      await db.from('orders')
        .update({ status: 'paid', paid_at: new Date().toISOString(), stripe_payment_intent: pi.id, stripe_charge: pi.latest_charge })
        .eq('id', orderId).eq('status', 'pending')
      const { data: order } = await db.from('orders').select('status').eq('id', orderId).single()
      if (order?.status !== 'paid') return json({ ok: true, note: `注文は ${order?.status}` })
      await db.from('order_shops').update({ status: 'paid' }).eq('order_id', orderId).eq('status', 'pending')

      // まだ送金していないお店にだけ送る。途中で失敗しても、送り直しの通知で続きから送る
      // 支払いのお金（source_transaction）から送るので、入金を待たずに送金できる
      const { data: rows } = await db.from('order_shops').select('id, shop_id, payout')
        .eq('order_id', orderId).eq('status', 'paid').is('stripe_transfer', null)
      for (const os of rows ?? []) {
        const { data: acct } = await db.from('shop_payouts').select('stripe_account_id').eq('shop_id', os.shop_id).single()
        if (!acct?.stripe_account_id || os.payout <= 0) continue
        const tr = await stripe('transfers', {
          amount: os.payout, currency: 'jpy', destination: acct.stripe_account_id,
          source_transaction: pi.latest_charge, transfer_group: orderId,
          metadata: { order_id: orderId, order_shop_id: os.id },
        }, { idempotencyKey: `transfer-${os.id}` })
        await db.from('order_shops').update({ stripe_transfer: tr.id }).eq('id', os.id)
      }
      return json({ ok: true })
    }

    if (event.type === 'checkout.session.expired' || event.type === 'checkout.session.async_payment_failed') {
      const orderId = obj.metadata?.order_id
      const { data: order } = await db.from('orders').update({ status: 'expired' })
        .eq('id', orderId).eq('status', 'pending').select().maybeSingle()
      if (!order) return json({ ok: true })
      const { data: rows } = await db.from('order_shops').select('id').eq('order_id', orderId)
      for (const os of rows ?? []) {
        await db.rpc('release_stock', { p_order_shop: os.id })
        await db.from('order_shops').update({ status: 'expired' }).eq('id', os.id)
      }
      return json({ ok: true })
    }

    if (event.type === 'account.updated') {
      const ready = obj.payouts_enabled === true && obj.capabilities?.transfers === 'active'
      await db.from('shop_payouts').update({ charges_ready: ready, updated_at: new Date().toISOString() })
        .eq('stripe_account_id', obj.id)
      return json({ ok: true })
    }

    return json({ ok: true, ignored: event.type })
  } catch (e) {
    // 500 を返すと Stripe が時間をおいて送り直してくれる
    console.error(event.type, e)
    return fail((e as Error).message, 500)
  }
})
