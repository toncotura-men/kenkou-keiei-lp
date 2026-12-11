// マイページ：注文・お気に入り・お届け先・投稿
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../lib/api.js'
import { PREF_NAMES, yen } from '../lib/constants.js'
import { useLoad, useStore } from '../lib/store.jsx'
import { ErrorMsg, Field, fmtDate, Loading, NeedLogin, ORDER_STATE, PRODUCT_STATE, ProductCard } from '../components/ui.jsx'
import { ToteScene, WalkScene } from '../components/Brand.jsx'

export const addressLine = (a) => `〒${a.postal_code} ${a.prefecture}${a.city}${a.line1}${a.line2 ? ' ' + a.line2 : ''}　${a.full_name}　${a.phone}`

// 郵便番号から住所を入れる（zipcloud：日本郵便のデータを使った無料の検索）
async function lookupZip(zip) {
  const z = zip.replace(/\D/g, '')
  if (z.length !== 7) return null
  try {
    const r = await fetch(`https://zipcloud.ibsnet.co.jp/api/search?zipcode=${z}`)
    const j = await r.json()
    const a = j.results?.[0]
    return a ? { prefecture: a.address1, city: a.address2 + a.address3 } : null
  } catch { return null }
}

export function AddressForm({ value, onSaved, onCancel, compact }) {
  const [a, setA] = useState(value ?? { full_name: '', postal_code: '', prefecture: '', city: '', line1: '', line2: '', phone: '', is_default: false })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const set = (k) => (e) => setA({ ...a, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const save = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true)
    try { onSaved(await api.saveAddress({ ...a, phone: a.phone.replace(/[^\d-]/g, '') })) } catch (x) { setErr(x.message) } finally { setBusy(false) }
  }
  return (
    <form className="stack" onSubmit={save} style={{ gap: compact ? 12 : 18 }}>
      <Field label="お名前" req><input className="input" autoComplete="name" required value={a.full_name} onChange={set('full_name')} /></Field>
      <div className="grid2" style={{ gap: 12 }}>
        <Field label="郵便番号" req hint="入れると住所が出ます">
          <input className="input" inputMode="numeric" autoComplete="postal-code" required value={a.postal_code} placeholder="123-4567"
            onChange={async (e) => { const v = e.target.value; setA((x) => ({ ...x, postal_code: v })); const f = await lookupZip(v); if (f) setA((x) => ({ ...x, ...f })) }} />
        </Field>
        <Field label="都道府県" req>
          <select className="select" required value={a.prefecture} onChange={set('prefecture')}>
            <option value="">選ぶ</option>{PREF_NAMES.map((n) => <option key={n}>{n}</option>)}
          </select>
        </Field>
      </div>
      <Field label="市区町村" req><input className="input" autoComplete="address-level2" required value={a.city} onChange={set('city')} /></Field>
      <Field label="番地" req><input className="input" autoComplete="address-line1" required value={a.line1} onChange={set('line1')} /></Field>
      <Field label="建物名・部屋番号"><input className="input" autoComplete="address-line2" value={a.line2} onChange={set('line2')} /></Field>
      <Field label="電話番号" req hint="配達の連絡に使います"><input className="input" type="tel" autoComplete="tel" required value={a.phone} onChange={set('phone')} /></Field>
      <ErrorMsg error={err} />
      <div style={{ display: 'flex', gap: 10 }}>
        <button className="btn ink" disabled={busy}>{busy ? '保存しています' : 'お届け先を保存'}</button>
        {onCancel && <button type="button" className="btn" onClick={onCancel}>やめる</button>}
      </div>
    </form>
  )
}

function Orders() {
  const { data, error, loading } = useLoad(() => api.myOrders(), [])
  if (loading) return <Loading />
  if (error) return <ErrorMsg error={error} />
  if (!data.length) return <div className="empty"><WalkScene /><p>まだ注文はありません。</p><Link className="btn" to="/?b=1">買える商品をさがす</Link></div>
  return (
    <div className="rows">
      {data.map((o) => (
        <Link key={o.id} to={`/order/${o.id}`} className="row" style={{ textDecoration: 'none' }}>
          <div className="row-head"><span className="row-title">{fmtDate(o.paid_at ?? o.created_at)}　<span className="num">{yen(o.grand_total)}</span></span><span className="note">注文番号 {o.number}</span></div>
          {o.order_shops.map((s) => (
            <span key={s.id} style={{ fontSize: 14 }}>{s.shops?.name}：<span className={`state ${s.status}`}>{ORDER_STATE[s.status]}</span>　{s.order_items.map((i) => i.name).join('、')}</span>
          ))}
        </Link>
      ))}
    </div>
  )
}

function Favorites() {
  const { data, error, loading } = useLoad(() => api.favorites(), [])
  if (loading) return <Loading />
  if (error) return <ErrorMsg error={error} />
  if (!data.length) return <div className="empty"><ToteScene /><p>お気に入りはまだありません。商品のページで「お気に入りに入れる」を押すと、ここに並びます。</p></div>
  return <div className="items">{data.map((p) => <ProductCard key={p.id} p={p} />)}</div>
}

function Addresses() {
  const { data, error, loading, reload } = useLoad(() => api.addresses(), [])
  const [edit, setEdit] = useState(null)
  if (loading) return <Loading />
  if (error) return <ErrorMsg error={error} />
  if (edit) return <div className="panel"><h2>{edit.id ? 'お届け先を直す' : 'お届け先を足す'}</h2><AddressForm value={edit.id ? edit : null} onSaved={() => { setEdit(null); reload() }} onCancel={() => setEdit(null)} /></div>
  return (
    <div className="stack">
      {data.length === 0 ? <p>お届け先はまだありません。</p> : (
        <div className="rows">
          {data.map((a) => (
            <div key={a.id} className="row">
              <span>{addressLine(a)}</span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn small" onClick={() => setEdit(a)}>直す</button>
                <button className="btn small danger" onClick={async () => { if (confirm('このお届け先を消しますか？')) { await api.deleteAddress(a.id); reload() } }}>消す</button>
              </div>
            </div>
          ))}
        </div>
      )}
      <button className="btn" style={{ justifySelf: 'start' }} onClick={() => setEdit({})}>お届け先を足す</button>
    </div>
  )
}

function Posts() {
  const { data, error, loading } = useLoad(() => api.myPosts(), [])
  if (loading) return <Loading />
  if (error) return <ErrorMsg error={error} />
  return (
    <div className="stack">
      {data.length === 0 ? <p>まだ投稿はありません。</p> : (
        <div className="rows">
          {data.map((p) => (
            <div key={p.id} className="row">
              <div className="row-head"><span className="row-title">{p.name}</span><span className={`state ${p.status}`}>{PRODUCT_STATE[p.status]}</span></div>
              {p.reject_reason && <span className="note">差し戻しの理由：{p.reject_reason}</span>}
              {p.status === 'published' && <Link to={`/p/${p.id}`}>公開中のページを見る</Link>}
            </div>
          ))}
        </div>
      )}
      <Link className="btn" style={{ justifySelf: 'start' }} to="/post">商品を投稿する</Link>
    </div>
  )
}

function MyRequests() {
  const { data, error, loading } = useLoad(() => api.myRequests(), [])
  if (loading) return <Loading />
  if (error) return <ErrorMsg error={error} />
  return (
    <div className="stack">
      {data.length === 0 ? <p>まだリクエストはありません。</p> : (
        <div className="rows">
          {data.map((r) => (
            <div key={r.id} className="row">
              <div className="row-head"><Link className="row-title" to={`/r/${r.id}`}>{r.title}</Link><span className={`state ${r.status === 'answered' ? 'paid' : r.status === 'hidden' ? 'rejected' : 'pending'}`}>{{ open: '答えを待っています', answered: `作り手の答え ${r.answers}件`, hidden: '運営が見えなくしました' }[r.status]}</span></div>
              <span className="note">欲しい人 <span className="num">{r.wants}</span>人</span>
            </div>
          ))}
        </div>
      )}
      <Link className="btn" style={{ justifySelf: 'start' }} to="/requests#new">リクエストを書く</Link>
    </div>
  )
}

const TABS = [['orders', '注文'], ['favorites', 'お気に入り'], ['addresses', 'お届け先'], ['posts', '投稿'], ['requests', 'リクエスト']]

export default function Me() {
  const { tab = 'orders' } = useParams()
  const { user, profile } = useStore()
  const nav = useNavigate()
  if (user === undefined) return <div className="wrap"><Loading /></div>
  if (!user) return <div className="wrap page"><h1>マイページ</h1><NeedLogin next={`/me/${tab}`} text="注文・お気に入り・お届け先は、ログインすると見られます。" /></div>
  return (
    <div className="wrap page">
      <div className="row-head" style={{ alignItems: 'center' }}>
        <h1 style={{ fontSize: 'clamp(24px,5vw,32px)' }}>マイページ</h1>
        <span className="note">{user.email}</span>
      </div>
      <div className="tabs" role="tablist">
        {TABS.map(([k, label]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => nav(`/me/${k}`, { replace: true })}>{label}</button>)}
      </div>
      <div role="tabpanel">
        {tab === 'orders' && <Orders />}
        {tab === 'favorites' && <Favorites />}
        {tab === 'addresses' && <Addresses />}
        {tab === 'posts' && <Posts />}
        {tab === 'requests' && <MyRequests />}
      </div>
      <hr className="rule" />
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <Link className="btn" to="/sell">出店の管理</Link>
        {profile?.role === 'admin' && <Link className="btn" to="/admin">審査と設定（管理者）</Link>}
        <button className="btn quiet" onClick={async () => { await api.signOut(); nav('/') }}>ログアウト</button>
      </div>
    </div>
  )
}
