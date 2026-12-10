// お店の売上の受け取り口座（Stripe Express）を作る・登録の画面へ送る・売上の管理画面を開く
import { admin, caller, cors, fail, json, SITE_URL, stripe } from '../_shared/util.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const user = await caller(req)
  if (!user) return fail('ログインしてください', 401)
  const { action } = await req.json().catch(() => ({ action: 'onboard' }))

  const db = admin()
  const { data: shop } = await db.from('shops').select('*').eq('owner_id', user.id).maybeSingle()
  if (!shop) return fail('先に出店の申し込みをしてください', 404)
  let { data: pay } = await db.from('shop_payouts').select('*').eq('shop_id', shop.id).maybeSingle()

  try {
    if (!pay?.stripe_account_id) {
      const acct = await stripe('accounts', {
        type: 'express',
        country: 'JP',
        email: shop.legal_email,
        capabilities: { transfers: { requested: true }, card_payments: { requested: true } }, // 日本の口座は両方を求める
        business_profile: { name: shop.name, product_description: '国産の食品の販売', mcc: '5499' },
        metadata: { shop_id: shop.id },
      }, { idempotencyKey: `account-${shop.id}` })
      const { data } = await db.from('shop_payouts')
        .upsert({ shop_id: shop.id, stripe_account_id: acct.id, charges_ready: false }).select().single()
      pay = data
    }

    if (action === 'refresh') {
      const acct = await stripe(`accounts/${pay!.stripe_account_id}`, {}, { method: 'GET' })
      const ready = acct.payouts_enabled === true && acct.capabilities?.transfers === 'active'
      await db.from('shop_payouts').update({ charges_ready: ready, updated_at: new Date().toISOString() }).eq('shop_id', shop.id)
      return json({ ready })
    }

    if (action === 'dashboard') {
      const link = await stripe(`accounts/${pay!.stripe_account_id}/login_links`, {})
      return json({ url: link.url })
    }

    const link = await stripe('account_links', {
      account: pay!.stripe_account_id,
      type: 'account_onboarding',
      refresh_url: `${SITE_URL}/#/sell?stripe=retry`,
      return_url: `${SITE_URL}/#/sell?stripe=done`,
    })
    return json({ url: link.url })
  } catch (e) {
    return fail(`Stripe につなげませんでした：${(e as Error).message}`, 502)
  }
})
