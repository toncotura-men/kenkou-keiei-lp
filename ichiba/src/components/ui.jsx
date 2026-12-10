// 何度も使う小さな部品
import { Link } from 'react-router-dom'
import { STORAGE, yen } from '../lib/constants.js'
import { useStore } from '../lib/store.jsx'

// 見出しなどを「／」で区切って、まとまりの途中で折れないようにする
export function Ph({ children }) {
  return String(children).split('／').map((t, i) => <span className="ph" key={i}>{t}</span>)
}

// 写真がない時は、原材料を大きく見せる
export function LabelPic({ p }) {
  const words = (p.ingredients ?? '').replace(/（[^）]*）/g, '').split(/[、,]/).map((s) => s.trim()).filter(Boolean)
  return (
    <div className="label-pic" aria-hidden="true">
      <span className="lp-k">原材料</span>
      <span className="lp-v">
        {words.slice(0, 4).map((w, i) => <span className="ph" key={i}>{w}{i < Math.min(words.length, 4) - 1 ? '・' : ''}</span>)}
        {words.length > 4 && <span className="ph">ほか</span>}
      </span>
      <span className="lp-n">{p.content_amount}</span>
    </div>
  )
}

export function Pic({ p, big }) {
  const src = p.images?.[0]
  return src ? <img src={src} alt={p.name} loading="lazy" /> : <div className={big ? 'big' : ''}><LabelPic p={p} /></div>
}

export function freeOfText(list) {
  if (!list?.length) return ''
  return list.length > 3 ? `${list.slice(0, 3).join('・')} ほか${list.length - 3}種 不使用` : `${list.join('・')} 不使用`
}

export function ProductCard({ p }) {
  const sellable = !!p.shop_id
  return (
    <Link to={`/p/${p.id}`} className="card">
      <div className="card-pic"><Pic p={p} /></div>
      <div className="card-body">
        <span className="card-name">{p.name}</span>
        <span className="card-meta">{p.shops?.name ?? p.maker}・{p.made_in}{p.storage !== 'normal' ? `・${STORAGE[p.storage]}` : ''}</span>
        {p.free_of?.length > 0 && <span className="card-free">{freeOfText(p.free_of)}</span>}
        <span className="card-price">
          {sellable ? <span className="num">{yen(p.price)}</span> : <span className="tag-post">紹介のみ</span>}
          {sellable && p.stock === 0 && <span className="tag-out">売り切れ</span>}
          {sellable && p.stock > 0 && p.stock <= 5 && <span className="tag-out">残り{p.stock}個</span>}
        </span>
      </div>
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

export function NeedLogin({ next, text = 'この画面はログインすると使えます。' }) {
  return (
    <div className="empty">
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
