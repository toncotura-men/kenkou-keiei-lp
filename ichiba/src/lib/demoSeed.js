// 表示例のデータ。実在のお店・商品ではない（画面の上に「表示例」と出す）
const zones = ['hokkaido', 'tohoku', 'kanto', 'chubu', 'kinki', 'chugoku', 'shikoku', 'kyushu', 'okinawa']

function shop(id, slug, name, prefecture, intro, extra = {}) {
  return {
    id, slug, name, prefecture, intro, owner_id: `owner-${id}`, status: 'approved',
    license_kind: '許可', license_number: '表示例 第0000号', license_office: '表示例 保健所',
    legal_name: `${name}（表示例）`, legal_person: '表示例 太郎', legal_address: `${prefecture}表示例市1-2-3`,
    legal_phone: '000-0000-0000', legal_email: 'example@example.jp',
    ship_days: '注文から3営業日以内に発送',
    return_policy: '食品のため、お客様の都合による返品はお受けできません。商品に傷みや誤りがあった場合は、届いてから7日以内にご連絡ください。送料はお店の負担で交換か返金をします。',
    free_shipping_threshold: 6000, cool_fee: 330, created_at: '2026-11-01T00:00:00Z', ...extra,
  }
}

let n = 0
function product(shop_id, o) {
  n += 1
  return {
    id: `p${n}`, shop_id, submitted_by: shop_id ? `owner-${shop_id}` : 'demo-poster', description: '', additives: '', origin: '',
    best_before: '', storage: 'normal', allergens: [], images: [], label_image: null, status: 'published', reject_reason: null, stock: 20,
    created_at: `2026-12-${String(10 - (n % 9)).padStart(2, '0')}T0${n % 9}:00:00Z`, updated_at: '2026-12-01T00:00:00Z', ...o,
  }
}

function req(id, title, body, category, wants, created_at, status = 'open') {
  return { id, user_id: 'demo-member', title, body, category, status, wants, created_at }
}

export function seed() {
  n = 0
  const shops = [
    shop('s1', 'kura-hyoujirei', '表示例のみそ蔵', '広島県', '大豆と米と塩だけで、蔵の中で一年ねかせたみそを作っています。'),
    shop('s2', 'hatake-hyoujirei', '表示例のはたけ工房', '長野県', '自分の畑の果物で、砂糖を控えたジャムと干し果物を作っています。', { free_shipping_threshold: 5000 }),
    shop('s3', 'umi-hyoujirei', '表示例の浜の加工場', '鹿児島県', '近くの港で揚がった魚を、その日のうちに干物とけずり節にしています。', { cool_fee: 400 }),
  ]
  const rates = []
  for (const s of shops) for (const z of zones) {
    const far = (s.prefecture === '鹿児島県' && z === 'hokkaido') || (s.prefecture !== '鹿児島県' && z === 'okinawa') || (s.prefecture === '広島県' && z === 'hokkaido')
    rates.push({ shop_id: s.id, zone: z, fee: far ? 1650 : ['kanto', 'kinki', 'chubu', 'chugoku'].includes(z) ? 880 : 1100 })
  }
  const products = [
    product('s1', { name: '一年ねかせた米みそ', images: ['demo/miso1.svg'], maker: '表示例のみそ蔵', category: '調味料', ingredients: '大豆（広島県産）、米（広島県産）、食塩', origin: '大豆・米：広島県', made_in: '広島県', content_amount: '1kg', best_before: '製造から1年', price: 1380, allergens: ['大豆'], free_of: ['保存料', '着色料', '甘味料', '調味料（アミノ酸等）', '香料', '酸化防止剤'], description: '寒い時期に仕込み、蔵の中で夏を越させました。色が濃く、香りが強めのみそです。' }),
    product('s1', { name: '麦みそ', images: ['demo/miso2.svg'], maker: '表示例のみそ蔵', category: '調味料', ingredients: '大麦（国産）、大豆（国産）、食塩', origin: '大麦・大豆：国産', made_in: '広島県', content_amount: '500g', best_before: '製造から1年', price: 820, allergens: ['大豆'], free_of: ['保存料', '着色料', '調味料（アミノ酸等）', '酸化防止剤'] }),
    product('s1', { name: '甘酒（米こうじ）', images: ['demo/amazake.svg'], maker: '表示例のみそ蔵', category: '飲み物', ingredients: '米（広島県産）、米こうじ（広島県産）', origin: '米：広島県', made_in: '広島県', content_amount: '500ml', best_before: '冷蔵で30日', storage: 'cool', price: 760, free_of: ['保存料', '着色料', '甘味料', '香料', 'pH調整剤'], stock: 4 }),
    product('s2', { name: 'りんごのジャム', images: ['demo/jam.svg'], maker: '表示例のはたけ工房', category: 'ジャム・はちみつ', ingredients: 'りんご（長野県産）、てんさい糖、レモン果汁', origin: 'りんご：長野県', made_in: '長野県', content_amount: '200g', best_before: '製造から1年', price: 980, allergens: ['りんご'], free_of: ['保存料', '着色料', '香料', '増粘剤・安定剤', '酸化防止剤'] }),
    product('s2', { name: 'ドライあんず', images: ['demo/anzu.svg'], maker: '表示例のはたけ工房', category: '子どものおやつ', ingredients: 'あんず（長野県産）', origin: 'あんず：長野県', made_in: '長野県', content_amount: '80g', best_before: '製造から6か月', price: 720, free_of: ['保存料', '着色料', '甘味料', '漂白剤', '酸化防止剤'] }),
    product('s2', { name: 'ぶどうのジュース', images: ['demo/grape.svg'], maker: '表示例のはたけ工房', category: '飲み物', ingredients: 'ぶどう（長野県産）', origin: 'ぶどう：長野県', made_in: '長野県', content_amount: '720ml', best_before: '製造から1年', price: 1650, free_of: ['保存料', '着色料', '甘味料', '香料', '酸化防止剤'], stock: 0 }),
    product('s3', { name: 'あじの干物', images: ['demo/aji.svg'], maker: '表示例の浜の加工場', category: '肉・魚の加工品', ingredients: 'あじ（鹿児島県産）、食塩', origin: 'あじ：鹿児島県', made_in: '鹿児島県', content_amount: '4枚', best_before: '冷凍で60日', storage: 'frozen', price: 1580, free_of: ['保存料', '着色料', '調味料（アミノ酸等）', '酸化防止剤'] }),
    product('s3', { name: 'かつおのけずり節', images: ['demo/katsuo.svg'], maker: '表示例の浜の加工場', category: '麺・乾物', ingredients: 'かつおのふし（鹿児島県産）', origin: 'かつお：鹿児島県', made_in: '鹿児島県', content_amount: '100g', best_before: '製造から8か月', price: 1080, free_of: ['保存料', '着色料', '調味料（アミノ酸等）', '香料', '酸化防止剤'] }),
    product('s3', { name: 'さば節の だしパック', images: ['demo/dashi.svg'], maker: '表示例の浜の加工場', category: '調味料', ingredients: 'さば節（国産）、かつお節（国産）、昆布（北海道産）', additives: '', origin: 'さば・かつお：国産', made_in: '鹿児島県', content_amount: '8g×20袋', best_before: '製造から1年', price: 1280, allergens: ['さば'], free_of: ['保存料', '調味料（アミノ酸等）', '香料'] }),
    product(null, { name: '国産大豆のしょうゆ（紹介）', images: ['demo/shoyu.svg'], maker: '表示例の醸造元', category: '調味料', ingredients: '大豆（国産）、小麦（国産）、食塩', made_in: '香川県', content_amount: '500ml', label_image: 'demo', price: null, stock: 0, allergens: ['小麦', '大豆'], free_of: ['保存料', '着色料', '甘味料', '調味料（アミノ酸等）'], description: 'スーパーで買えます。原材料が3つだけで、子どもの料理にも使っています。' }),
  ]
  return {
    users: [], sessionUser: null, shops, rates,
    payouts: shops.map((s) => ({ shop_id: s.id, stripe_account_id: 'acct_demo', charges_ready: true })),
    products, favorites: [], addresses: [], orders: [],
    settings: { fee_rate: 0.1 },
    // みんなのリクエスト（表示例）
    requests: [
      req('r1', '国産小麦だけで作った食パン', 'イーストフードや乳化剤を使っていない物を探しています。近所のお店では見つかりません。', 'パン・菓子', 48, '2026-12-02T09:00:00Z', 'answered'),
      req('r2', '子どもが食べられる国産のおせんべい', '原材料が米と塩だけのような、シンプルな物がほしいです。', '子どものおやつ', 31, '2026-12-05T12:00:00Z'),
      req('r3', '国産のごま油', 'ごまの産地まで分かる物があればうれしいです。', '調味料', 22, '2026-12-07T08:00:00Z'),
      req('r4', '砂糖を使っていない甘酒の小分け', '持ち歩きやすい小さいサイズがほしいです。', '飲み物', 17, '2026-12-08T18:00:00Z', 'answered'),
      req('r5', '国産の大豆で作った納豆', null, '漬物・発酵食品', 9, '2026-12-10T07:00:00Z'),
    ],
    wants: [],
    answers: [
      { id: 'a1', request_id: 'r4', shop_id: 's1', product_id: 'p3', body: '米と米こうじだけで作った甘酒があります。小分けのサイズも、いま準備しています。', created_at: '2026-12-09T10:00:00Z' },
      { id: 'a2', request_id: 'r1', shop_id: 's2', product_id: null, body: '冬のあいだ、国産小麦のパンを試しに焼いています。春に出す予定です。', created_at: '2026-12-06T10:00:00Z' },
    ],
  }
}
