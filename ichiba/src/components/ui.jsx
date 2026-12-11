// 何度も使う小さな部品
import { Link } from 'react-router-dom'
import { STORAGE, yen } from '../lib/constants.js'
import { useStore } from '../lib/store.jsx'
import { ToteScene } from './Brand.jsx'

// 見出しなどを「／」で区切って、まとまりの途中で折れないようにする
export function Ph({ children }) {
  return String(children).split('／').map((t, i) => <span className="ph" key={i}>{t}</span>)
}

// 会員が書いた文（リクエストなど）を、言葉の切れ目でだけ折る。助詞・句読点は前の言葉にくっつける
const SEG = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('ja', { granularity: 'word' }) : null
export function Phr({ text }) {
  if (!text) return null
  if (!SEG) return text
  const out = []
  let pre = ''
  for (const { segment: t, isWordLike } of SEG.segment(String(text))) {
    if (/^[おご]$/.test(t)) { pre += t; continue } // 「お店」「ご飯」のお・ごは後ろにつける
    const w = pre + t; pre = ''
    if (out.length && (!isWordLike || /^[ぁ-んー]{1,3}$/.test(w)) && !/^\s+$/.test(w)) out[out.length - 1] += w
    else out.push(w)
  }
  if (pre) out.push(pre)
  return out.map((t, i) => <span className="ph" key={i}>{t}</span>)
}

// 写真（ある時だけ出す。写真のない商品に、代わりの絵は置かない）
// 出店者の顔写真（あるときだけ出す）
export function Face({ shop, size = 'm' }) {
  if (!shop?.photo_url) return null
  return <img className={`face ${size}`} src={shop.photo_url} alt={shop.photo_name ? `${shop.photo_name}さん` : `${shop.name}の作り手`} loading="lazy" />
}

export function Pic({ p }) {
  const src = p.images?.[0]
  return src ? <img src={src} alt={p.name} loading="lazy" /> : null
}

// 原材料を「、」ごとのまとまりにして、「食／塩」「広島／県産」のように折れないようにする
export function Ingr({ text }) {
  const parts = String(text ?? '').split('、')
  return parts.map((t, i) => <span className="ph" key={i}>{t}{i < parts.length - 1 ? '、' : ''}</span>)
}

// 「保存料・着色料・甘味料 ほか3種」を、言葉の途中で折れないように並べる
export function FreeOf({ list, max = 3 }) {
  if (!list?.length) return null
  const shown = list.slice(0, max)
  return (
    <>
      {shown.map((f, i) => <span className="ph" key={f}>{f}{i < shown.length - 1 ? '・' : ''}</span>)}
      {list.length > max && <span className="ph">&nbsp;ほか{list.length - max}種</span>}
    </>
  )
}

// 一覧の1行：食品表示の「名称・原材料名」をそのまま読ませる
export function ProductCard({ p }) {
  const sellable = !!p.shop_id
  const src = p.images?.[0]
  return (
    <Link to={`/p/${p.id}`} className={`item${src ? ' has-pic' : ''}`}>
      {src && <span className="item-pic"><img src={src} alt="" loading="lazy" /></span>}
      <span className="item-head">
        <span className="item-name">{p.name}</span>
        <span className="item-price">
          {sellable ? <span className="num">{yen(p.price)}</span> : <span className="tag-post">紹介のみ</span>}
          {sellable && p.stock === 0 && <span className="tag-out">売り切れ</span>}
          {sellable && p.stock > 0 && p.stock <= 5 && <span className="tag-out">残り{p.stock}個</span>}
        </span>
      </span>
      <span className="item-meta">
        <span><span className="ph">{p.shops?.name ?? p.maker}</span><span className="ph">（{p.made_in}）</span></span>
        <span className="ph">{p.content_amount}</span>
        {p.storage !== 'normal' && <span className="ph">{STORAGE[p.storage]}</span>}
      </span>
      <span className="item-label">
        <span className="k">原材料名</span><span className="v"><Ingr text={p.ingredients} /></span>
        {p.free_of?.length > 0 && <><span className="k">不使用</span><span className="v"><FreeOf list={p.free_of} /></span></>}
      </span>
    </Link>
  )
}

export function Qty({ value, onChange, max = 99 }) {
  return (
    <div className="qty" role="group" aria-label="数量">
      <button type="button" onClick={() => onChange(Math.max(1, value - 1))} aria-label="1つ減らす" disabled={value <= 1}>−</button>
      <output aria-live="polite">{value}</output>
      <button type="button" onClick={() => onChange(Math.min(max, value + 1))} aria-label="1つ増やす" disabled={value >= max}>＋</button>
    </div>
  )
}

export function Field({ label, req, hint, children }) {
  return (
    <label className="field">
      <span>{label}{req && <span className="req">必須</span>}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  )
}

export function Loading() { return <p className="loading">読み込んでいます</p> }
export function ErrorMsg({ error, onRetry }) {
  if (!error) return null
  return <div className="msg err" role="alert">{error}{onRetry && <> <button className="btn quiet small" onClick={onRetry}>もう一度</button></>}</div>
}

export function NeedLogin({ next, text = 'この画面はログインすると使えます。', scene = true }) {
  return (
    <div className="empty">
      {scene && <ToteScene />}
      <p>{text}</p>
      <Link className="btn ink" to={`/login?next=${encodeURIComponent(next)}`}>ログインする</Link>
    </div>
  )
}

export function Toast() {
  const { toast } = useStore()
  if (!toast) return null
  return <div className="toast" role="status" key={toast.id}>{toast.text}{toast.link && <Link to={toast.link.to}>{toast.link.text}</Link>}</div>
}

export const ORDER_STATE = { pending: '支払い待ち', paid: '発送の準備中', shipped: '発送済み', cancelled: '取り消し', expired: '期限切れ' }
export const PRODUCT_STATE = { draft: '下書き', pending: '審査待ち', published: '公開中', rejected: '差し戻し', hidden: '非公開' }
export const fmtDate = (s) => (s ? new Date(s).toLocaleDateString('ja-JP', { year: 'numeric', month: 'long', day: 'numeric' }) : '')
