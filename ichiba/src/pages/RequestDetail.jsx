// リクエスト1件：くわしい説明・作り手の答え・広める（LINE・X・アドレスをコピー）
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../lib/api.js'
import { useLoad, useStore } from '../lib/store.jsx'
import { ErrorMsg, Field, Loading, Ph, Phr, fmtDate } from '../components/ui.jsx'
import { WantButton, useWants } from './Requests.jsx'

import { yen } from '../lib/constants.js'

function Share({ r }) {
  const { say } = useStore()
  const url = `${location.origin}${location.pathname}#/r/${r.id}`
  const text = `「${r.title}」を欲しい人が${r.wants}人います。作っている方、知っている方はぜひ。WANOBA のみんなのリクエスト`
  const copy = async () => {
    try { await navigator.clipboard.writeText(`${text}\n${url}`); say('アドレスをコピーしました') } catch { say('コピーできませんでした') }
  }
  return (
    <section className="req-share">
      <h2>広めて、作り手に届ける</h2>
      <p>作っている方や、作れそうな方を知っていたら、送ってください。</p>
      <div className="req-share-btns">
        <a className="btn small" href={`https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer">LINE で送る</a>
        <a className="btn small" href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer">X に投稿する</a>
        <button type="button" className="btn small" onClick={copy}>アドレスをコピー</button>
      </div>
    </section>
  )
}

function AnswerForm({ r, shop, onDone }) {
  const { say } = useStore()
  const [f, setF] = useState({ product_id: '', body: '' })
  const [err, setErr] = useState(null)
  const [busy, setBusy] = useState(false)
  const { data: products } = useLoad(() => api.shop(shop.slug).then((s) => s?.products ?? []), [shop.slug])
  const send = async (e) => {
    e.preventDefault(); setErr(null); setBusy(true)
    try { await api.answerRequest(r.id, { shop_id: shop.id, ...f }); say('答えを出しました'); onDone() } catch (e2) { setErr(e2.message) } finally { setBusy(false) }
  }
  return (
    <form className="req-form" onSubmit={send}>
      <h2>{shop.name}として答える</h2>
      <Field label="合う商品" hint="公開中の商品から選べます。まだ無い物は「えらばない」にして、予定をひとことで書いてください。">
        <select className="select" value={f.product_id} onChange={(e) => setF({ ...f, product_id: e.target.value })}>
          <option value="">えらばない</option>
          {products?.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </Field>
      <Field label="ひとこと" req hint="200文字まで">
        <textarea className="textarea" value={f.body} maxLength={200} required onChange={(e) => setF({ ...f, body: e.target.value })} />
      </Field>
      <ErrorMsg error={err} />
      <button className="btn main" disabled={busy || !f.body.trim()}>{busy ? '出しています' : '答えを出す'}</button>
    </form>
  )
}

export default function RequestDetail() {
  const { id } = useParams()
  const { user, profile } = useStore()
  const { data: r, error, loading, reload } = useLoad(() => api.request(id), [id], { keep: true })
  const { data: shop } = useLoad(() => (user ? api.myShop() : null), [user?.id])
  const [wants, setWants] = useWants()

  if (loading && !r) return <div className="wrap"><Loading /></div>
  if (error) return <div className="wrap page"><ErrorMsg error={error} onRetry={reload} /></div>
  if (!r) return <div className="wrap empty"><p>このリクエストは見つかりませんでした。</p><Link className="btn" to="/requests">リクエストの一覧へ</Link></div>

  const answers = r.request_answers ?? []
  const answered = shop && answers.some((a) => a.shop_id === shop.id)
  const wanted = wants.includes(r.id)

  return (
    <div className="wrap page req-page">
      <Link className="back" to="/requests">リクエストの一覧</Link>
      <section className="req-one">
        <p className="req-meta">{r.category && <span>{r.category}</span>}<span>{fmtDate(r.created_at)}・会員の投稿</span></p>
        <h1><Phr text={r.title} /></h1>
        {r.body && <p className="req-body"><Phr text={r.body} /></p>}
        <div className="req-want-line">
          <p className="req-count"><span className="num">{r.wants}</span><span>人が欲しい</span></p>
          <WantButton r={r} wanted={wanted} onChange={(on) => { setWants((w) => (on ? [...w, r.id] : w.filter((x) => x !== r.id))); reload() }} />
        </div>
      </section>

      <section className="req-answers">
        <h2>作り手の答え</h2>
        {answers.length === 0 ? <p className="req-empty">まだ答えはありません。</p> : answers.map((a) => (
          <div className="req-answer" key={a.id}>
            <p className="req-answer-shop">{a.shops ? <Link to={`/s/${a.shops.slug}`}>{a.shops.name}</Link> : 'お店'}<span>{fmtDate(a.created_at)}</span></p>
            <p><Phr text={a.body} /></p>
            {a.products && (
              <Link className="req-product" to={`/p/${a.products.id}`}>
                {a.products.images?.[0] && <img src={a.products.images[0]} alt="" loading="lazy" />}
                <span><span className="req-product-name">{a.products.name}</span>{a.products.price != null && <span className="num">{yen(a.products.price)}</span>}</span>
              </Link>
            )}
          </div>
        ))}
      </section>

      <Share r={r} />

      {shop?.status === 'approved' && !answered && r.status !== 'hidden' && <section className="req-new"><AnswerForm r={r} shop={shop} onDone={reload} /></section>}
      {!shop && (
        <section className="req-maker">
          <h2>作り手の方へ</h2>
          <p><Ph>このリクエストに合う食品を作っていたら、／出店して答えられます。</Ph></p>
          <Link className="btn ink" to="/sell">出店について見る</Link>
        </section>
      )}
      {profile?.role === 'admin' && r.status !== 'hidden' && (
        <button className="btn quiet small" style={{ justifySelf: 'start' }} onClick={async () => { if (confirm('このリクエストを見えなくしますか？')) { await api.hideRequest(r.id); reload() } }}>このリクエストを見えなくする（管理者）</button>
      )}
    </div>
  )
}
