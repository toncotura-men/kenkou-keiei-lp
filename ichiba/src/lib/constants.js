// 市場で使う決まった値（DB の決まりと同じ中身にする）
export const APP_NAME = 'WANOBA'

export const FREE_OF = ['保存料', '着色料', '甘味料', '調味料（アミノ酸等）', '香料', '発色剤', '漂白剤', '増粘剤・安定剤', '乳化剤', 'pH調整剤', '酸化防止剤', '防かび剤']

// 特定原材料（表示が義務の8品目）と、表示が勧められている20品目
export const ALLERGENS_REQUIRED = ['えび', 'かに', 'くるみ', '小麦', 'そば', '卵', '乳', '落花生']
export const ALLERGENS_RECOMMENDED = ['アーモンド', 'あわび', 'いか', 'いくら', 'オレンジ', 'カシューナッツ', 'キウイフルーツ', '牛肉', 'ごま', 'さけ', 'さば', '大豆', '鶏肉', 'バナナ', '豚肉', 'マカダミアナッツ', 'もも', 'やまいも', 'りんご', 'ゼラチン']

export const CATEGORIES = ['調味料', '米・穀物', '麺・乾物', 'パン・菓子', '飲み物', '乳・卵', '肉・魚の加工品', '漬物・発酵食品', 'ジャム・はちみつ', '子どものおやつ', 'その他']

export const STORAGE = { normal: '常温', cool: '冷蔵', frozen: '冷凍' }

export const ZONES = [
  ['hokkaido', '北海道'], ['tohoku', '東北'], ['kanto', '関東・山梨'], ['chubu', '中部・北陸'], ['kinki', '近畿'],
  ['chugoku', '中国'], ['shikoku', '四国'], ['kyushu', '九州'], ['okinawa', '沖縄'],
]

export const PREFECTURES = [
  ['北海道', 'hokkaido'], ['青森県', 'tohoku'], ['岩手県', 'tohoku'], ['宮城県', 'tohoku'], ['秋田県', 'tohoku'], ['山形県', 'tohoku'], ['福島県', 'tohoku'],
  ['茨城県', 'kanto'], ['栃木県', 'kanto'], ['群馬県', 'kanto'], ['埼玉県', 'kanto'], ['千葉県', 'kanto'], ['東京都', 'kanto'], ['神奈川県', 'kanto'],
  ['新潟県', 'chubu'], ['富山県', 'chubu'], ['石川県', 'chubu'], ['福井県', 'chubu'], ['山梨県', 'kanto'], ['長野県', 'chubu'], ['岐阜県', 'chubu'], ['静岡県', 'chubu'], ['愛知県', 'chubu'],
  ['三重県', 'kinki'], ['滋賀県', 'kinki'], ['京都府', 'kinki'], ['大阪府', 'kinki'], ['兵庫県', 'kinki'], ['奈良県', 'kinki'], ['和歌山県', 'kinki'],
  ['鳥取県', 'chugoku'], ['島根県', 'chugoku'], ['岡山県', 'chugoku'], ['広島県', 'chugoku'], ['山口県', 'chugoku'],
  ['徳島県', 'shikoku'], ['香川県', 'shikoku'], ['愛媛県', 'shikoku'], ['高知県', 'shikoku'],
  ['福岡県', 'kyushu'], ['佐賀県', 'kyushu'], ['長崎県', 'kyushu'], ['熊本県', 'kyushu'], ['大分県', 'kyushu'], ['宮崎県', 'kyushu'], ['鹿児島県', 'kyushu'],
  ['沖縄県', 'okinawa'],
]
export const PREF_NAMES = PREFECTURES.map(([n]) => n)
export const zoneOf = (pref) => PREFECTURES.find(([n]) => n === pref)?.[1] ?? null

export const CARRIERS = ['ヤマト運輸', '佐川急便', '日本郵便', 'その他']
export const trackingUrl = (carrier, no) => {
  const n = encodeURIComponent((no ?? '').replace(/[^0-9]/g, ''))
  if (!n) return null
  if (carrier === 'ヤマト運輸') return `https://toi.kuronekoyamato.co.jp/cgi-bin/tneko?number00=1&number01=${n}`
  if (carrier === '佐川急便') return `https://k2k.sagawa-exp.co.jp/p/web/okurijosearch.do?okurijoNo=${n}`
  if (carrier === '日本郵便') return `https://trackings.post.japanpost.jp/services/srv/search/?requestNo1=${n}&search.x=1`
  return null
}

export const yen = (n) => (n == null ? '—' : `${Number(n).toLocaleString('ja-JP')}円`)
export const pct = (r) => `${Math.round(r * 1000) / 10}%`
