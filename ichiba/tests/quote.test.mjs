// 画面の送料計算（quote.js）が、DB の quote_cart と同じ答えを出すか
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { quoteCart } from '../src/lib/quote.js'

const shop = { id: 's1', name: '加茂のみそ蔵', status: 'approved', free_shipping_threshold: 5000, cool_fee: 300 }
const zones = ['hokkaido', 'tohoku', 'kanto', 'chubu', 'kinki', 'chugoku', 'shikoku', 'kyushu']
const base = {
  shops: [shop],
  rates: zones.map((z) => ({ shop_id: 's1', zone: z, fee: z === 'hokkaido' ? 1500 : 800 })),
  payouts: [{ shop_id: 's1', charges_ready: true }],
  feeRate: 0.1,
  products: [
    { id: 'miso', shop_id: 's1', name: '米みそ', price: 1200, stock: 10, storage: 'normal', status: 'published' },
    { id: 'natto', shop_id: 's1', name: '納豆', price: 300, stock: 10, storage: 'cool', status: 'published' },
  ],
}
const q = (items, prefecture) => quoteCart({ ...base, items, prefecture })

test('DB の試験と同じ場面で同じ答え', () => {
  let r = q([{ product_id: 'miso', qty: 2 }], '東京都')
  assert.equal(r.items_total, 2400); assert.equal(r.shipping_total, 800); assert.equal(r.grand_total, 3200)
  assert.equal(r.shops[0].until_free, 2600)
  assert.equal(q([{ product_id: 'miso', qty: 2 }], '北海道').shipping_total, 1500)
  assert.equal(q([{ product_id: 'miso', qty: 5 }], '東京都').shipping_total, 0)
  r = q([{ product_id: 'miso', qty: 5 }, { product_id: 'natto', qty: 1 }], '東京都')
  assert.equal(r.shipping_total, 300); assert.equal(r.grand_total, 6600)
  r = q([{ product_id: 'miso', qty: 1 }], '沖縄県')
  assert.equal(r.errors.length, 1); assert.equal(r.shops.length, 0)
  assert.match(q([{ product_id: 'miso', qty: 11 }], '東京都').errors[0].message, /残り10個/)
  r = q([{ product_id: 'miso', qty: 1 }], null)
  assert.equal(r.shipping_total, null); assert.equal(r.shops[0].fee, 120)
})

test('同じ商品が2行あっても合わせて数える', () => {
  const r = q([{ product_id: 'miso', qty: 6 }, { product_id: 'miso', qty: 5 }], '東京都')
  assert.match(r.errors[0].message, /残り10個/)
})

test('おかしな数量は断る', () => {
  assert.throws(() => q([{ product_id: 'miso', qty: 0 }], '東京都'))
  assert.throws(() => q([{ product_id: 'miso', qty: 1.5 }], '東京都'))
})
