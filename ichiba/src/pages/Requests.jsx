// みんなのリクエスト：会員が「こういう食品がほしい」を書き、同じ物が欲しい人が「わたしも欲しい」を押す
import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../lib/api.js'
import { CATEGORIES } from '../lib/constants.js'
import { useLoad, useStore } from '../lib/store.jsx'
import { ErrorMsg, Field, Loading, Ph, Phr } from '../components/ui.jsx'

// 自分が「欲しい」を押した物（画面をまたいで使う）
export function useWants() {
  const { user } = useStore()
  const [ids, setIds] = useState([])
  useEffect(() => { let on = true; api.myWantIds().then((x) => on && setIds(x)).catch(() => {}); return () => { on = false } }, [user?.id])
  return [ids, setIds]
}

export function WantButton({ r, wanted, onChange }) {
  const { user, say } = useStore()
  const nav = useNavigate()
  const [busy, setBusy] = useState(false)
  const click = async () => {
    if (!user) { nav(`/login?next=${encodeURIComponent(`/r/${r.id}`)}`); return }
    setBusy(true)
    try { await api.toggleWant(r.id, !wanted); onChange(!wanted) } catch (e) { say(e.message) } finally { setBusy(false) }
  }
  return (
    <button type="button" className={`btn small want ${wanted ? 'ink' : ''}`} aria-pressed={wanted} disabled={busy} onClick={click}>
      {wanted ? '欲しいを押しました' : 'わたしも欲しい'}
    </button>
  )
}

export function RequestRow({ r, wanted, onWant }) {
  return (
    <div className="req-row">
      <p className="req-count"><span className="num">{r.wants}</span><span>人が欲しい</span></p>
      <div className="req-main">
        <Link className="req-title" to={`/r/${r.id}`}><Phr text={r.title} /></Link>
        <p className="req-meta">
          {r.category && <span>{r.category}</span>}
          {r.answers > 0 ? <span className="req-ans">作り手の答え {r.answers}件</span> : <span>答えを待っています</span>}
        </p>
      </div>
      {onWant && <WantButton r={r} wanted={wanted} onChange={(on) => onWant(r.id, on)} />}
    </div>
  )
}

function NewRequest({ onDone }) {
  const { user, say } = useStore()
  const [f, setF] = useState({ title: '', category: '', body: '' })
  const [err, setErr] = useState(null)
  const [busy, setBusy] = useState(false)
  if (!user) return (
    <div className="req-login">
      <p>リクエストを書くには、ログインしてください。メールアドレスだけで始められます。</p>
      <Link className="btn ink" to={`/login?next=${encodeURIComponent('/requests')}`}>ログインして書く</Link>
    </div>
  )
  const send = async (e) => {
    e.preventDefault(); setErr(null); setBusy(true)
    try { const r = await api.createRequest(f); say('リクエストを出しました'); setF({ title: '', category: '', body: '' }); onDone(r.id) } catch (e2) { setErr(e2.message) } finally { setBusy(false) }
  }
  return (
    <form className="req-form" onSubmit={send}>
      <Field label="欲しい食品" req hint="40文字まで。例：国産小麦だけで作った食パン">
        <input className="input" value={f.title} maxLength={40} required onChange={(e) => setF({ ...f, title: e.target.value })} />
      </Field>
      <Field label="種類">
        <select className="select" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
          <option value="">えらばない</option>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
      </Field>
      <Field label="くわしく" hint="400文字まで。どんな時に使いたいか、こだわりたい所などを書くと、作り手に伝わりやすくなります。">
        <textarea className="textarea" value={f.body} maxLength={400} onChange={(e) => setF({ ...f, body: e.target.value })} />
      </Field>
      <p className="note">書いた方の名前は出ません。お店や商品を名指しして悪く言う書き込み、宣伝の書き込みは、運営が消します。</p>
      <ErrorMsg error={err} />
      <button className="btn main" disabled={busy || f.title.trim().length < 2}>{busy ? '出しています' : 'リクエストを出す'}</button>
    </form>
  )
}

export default function Requests() {
  const [sp, setSp] = useSearchParams()
  const sort = sp.get('o') === 'new' ? 'new' : 'wants'
  const category = sp.get('c') ?? ''
  const nav = useNavigate()
  const { data, error, loading, reload } = useLoad(() => api.requests({ sort, category }), [sort, category], { keep: true })
  const [wants, setWants] = useWants()
  const set = (k, v) => { const n = new URLSearchParams(sp); if (v) n.set(k, v); else n.delete(k); setSp(n, { replace: true }) }
  const onWant = (id, on) => { setWants((w) => (on ? [...w, id] : w.filter((x) => x !== id))); reload() }

  return (
    <div className="wrap page req-page">
      <section className="req-head">
        <h1><Ph>探しても／見つからない食品を、／作り手に届ける。</Ph></h1>
        <p><Ph>欲しい食品を書いてください。／同じ物を欲しい人が多いほど、／作り手の目にとまります。／出店しているお店は、／自分の商品で答えられます。</Ph></p>
      </section>

      <section className="req-list" aria-label="リクエストの一覧">
        <div className="result-bar">
          <select className="select" value={category} onChange={(e) => set('c', e.target.value)} aria-label="種類">
            <option value="">すべての種類</option>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <select className="select" value={sort} onChange={(e) => set('o', e.target.value === 'new' ? 'new' : '')} aria-label="並べる順">
            <option value="wants">欲しい人が多い順</option>
            <option value="new">新しい順</option>
          </select>
        </div>
        <ErrorMsg error={error} onRetry={reload} />
        {loading && !data ? <Loading /> : data?.length === 0 ? <p className="req-empty">まだリクエストはありません。最初の1件を書いてください。</p> : (
          <div className="req-rows">{data?.map((r) => <RequestRow key={r.id} r={r} wanted={wants.includes(r.id)} onWant={onWant} />)}</div>
        )}
      </section>

      <section className="req-new" id="new">
        <h2>リクエストを書く</h2>
        <NewRequest onDone={(id) => nav(`/r/${id}`)} />
      </section>
    </div>
  )
}
