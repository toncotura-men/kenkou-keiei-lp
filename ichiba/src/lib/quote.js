// 送料と合計の計算。DB の quote_cart と同じ決まり（tests/quote.test.mjs で同じ答えか確かめる）
// ・お店ごとに、お届け先の地域の送料
// ・お店の「○円以上で送料無料」を満たせば、送料（基本）は0円
// ・冷蔵・冷凍の商品が1つでもあれば、クール便代を足す（送料無料でも足す）
// ・手数料は商品代金 × 手数料率（四捨五入）
import { zoneOf } from './constants.js'

export function quoteCart({ items, prefecture, products, shops, rates, payouts, feeRate }) {
  const zone = prefecture ? zoneOf(prefecture) : null
  if (prefecture && !zone) throw new Error('お届け先の都道府県が正しくありません')
  const errors = []
  const byShop = new Map()
  const qty = new Map()
  for (const it of items) {
    if (!Number.isInteger(it.qty) || it.qty < 1 || it.qty > 99) throw new Error('数量が正しくありません')
    qty.set(it.product_id, (qty.get(it.product_id) ?? 0) + it.qty)
  }
  for (const [pid, q] of qty) {
    const p = products.find((x) => x.id === pid)
    if (!p || !p.shop_id) continue
    const shop = shops.find((s) => s.id === p.shop_id)
    const ready = payouts.find((x) => x.shop_id === p.shop_id)?.charges_ready
    if (p.status !== 'published' || shop?.status !== 'approved' || !ready) { errors.push({ product_id: pid, message: `${p.name}は、今は買えません` }); continue }
    if (q > p.stock) { errors.push({ product_id: pid, message: `${p.name}の在庫は残り${p.stock}個です` }); continue }
    if (!byShop.has(shop.id)) byShop.set(shop.id, { shop, lines: [] })
    byShop.get(shop.id).lines.push({ product_id: pid, name: p.name, price: p.price, qty: q, storage: p.storage })
  }
  const out = []
  let itemsTotal = 0, shipTotal = 0
  for (const { shop, lines } of byShop.values()) {
    const sub = lines.reduce((a, l) => a + l.price * l.qty, 0)
    const cool = lines.some((l) => l.storage === 'cool' || l.storage === 'frozen')
    let shipping = null
    if (zone) {
      const rate = rates.find((r) => r.shop_id === shop.id && r.zone === zone)
      if (!rate) { errors.push({ shop_id: shop.id, message: `${shop.name}は、このお届け先に発送していません` }); continue }
      const base = shop.free_shipping_threshold != null && sub >= shop.free_shipping_threshold ? 0 : rate.fee
      shipping = base + (cool ? shop.cool_fee : 0)
      shipTotal += shipping
    }
    itemsTotal += sub
    const t = shop.free_shipping_threshold
    out.push({
      shop_id: shop.id, shop_name: shop.name, items: lines, items_total: sub, shipping, cool,
      free_shipping_threshold: t, fee: Math.round(sub * feeRate),
      until_free: t == null || sub >= t ? 0 : t - sub,
    })
  }
  return {
    shops: out, items_total: itemsTotal,
    shipping_total: zone ? shipTotal : null,
    grand_total: zone ? itemsTotal + shipTotal : null,
    errors,
  }
}
