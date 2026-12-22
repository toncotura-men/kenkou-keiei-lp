// 会社のご担当者が自分で進めるページ（ログイン不要）。2026-11-27 安部さん指示「なんで俺が押さないといけないの」
// ・申し込み（/kenkou-keiei/apply）→ その会社専用のご担当者ページ（/kenkou-keiei/manage?t=合言葉）ができる
// ・2026-12-01 から、申し込みは「承認待ち」。担当者が伺い、HAKI pro が管理画面で承認すると QR が出る
// ・ご担当者ページ：QR とお知らせの紙・回答数・締め切ったら報告書（5人以上）・半年後の測り直しの回
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import Report from './Report.jsx'
import { Poster } from './Admin.jsx'
import { LOGO, PUBLIC } from './site.js'

const today = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)
const jp = d => { if (!d) return ''; const [, m, dd] = String(d).slice(0, 10).split('-'); return `${+m}月${+dd}日` }
const ERR = {
  company: '会社名を入れてください', name: 'お名前を入れてください', email: 'メールアドレスを確かめてください',
  target: '社員の人数は5人以上で入れてください', phone: '電話番号を確かめてください（市外局番から）', note: 'ご希望は1000文字までにしてください',
  consent: '個人情報の取り扱いに同意してください', departments: '部署の名前は1つ30文字までにしてください', limit: '申し込みが多すぎます。明日もう一度お試しください',
}

function Head({ title, children }) {
  return (
    <div className="sv" style={{ maxWidth: 680 }}>
      <div className="sv-top"><div className="sv-brand"><span>{title}</span><img src={LOGO} alt="HAKI pro" style={{ height: 18 }} /></div></div>
      {children}
    </div>
  )
}

export function Apply() {
  const [f, setF] = useState({ company: '', name: '', email: '', phone: '', target: '', note: '', consent: false })
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [done, setDone] = useState(false)
  const set = (k, v) => setF(p => ({ ...p, [k]: v }))
  async function send(e) {
    e.preventDefault()
    if (busy) return
    setBusy(true); setMsg('')
    const { data, error } = await supabase.rpc('kenko_apply', { p: {
      company: f.company, name: f.name, email: f.email, phone: f.phone, target: String(f.target).replace(/[^0-9]/g, ''),
      note: f.note, consent: f.consent,
    } })
    setBusy(false)
    if (error) { setMsg(Object.entries(ERR).find(([k]) => error.message.includes(k))?.[1] || '送れませんでした。もう一度お試しください'); return }
    setDone(true); window.scrollTo(0, 0)
  }
  const F = (label, k, props = {}, note) => (
    <div className="q"><div className="q-label">{label}</div>
      <input className="txt" style={{ minHeight: 48 }} value={f[k]} onChange={e => set(k, e.target.value)} {...props} />
      {note && <p className="lead" style={{ fontSize: 13, margin: '6px 0 0' }}>{note}</p>}</div>
  )
  // 2026-12-01 安部さん指示：申し込みは受付だけ。担当者（協力会社の担当者も）が伺い、協力会社のアンケートを受けていただく。
  // HAKI pro オリジナルのアンケートの説明（QR・約15分・報告書・測り直し）は書かない
  const FLOW = (
    <ol style={{ margin: '6px 0 0', paddingLeft: 20 }}>
      <li>担当者から、お電話かメールでご連絡し、伺う日を決めます</li>
      <li>担当者が御社に伺い、アンケートの進め方をご説明します</li>
      <li>社員の皆さんに、アンケートに答えていただきます</li>
      <li>結果から、御社の健康の課題と、課題に合う施策をご提案します</li>
    </ol>
  )
  if (done) return (
    <Head title="健康経営のアンケート　お申し込み">
      <h1>お申し込みを<br />受け付けました</h1>
      <p className="lead">{f.company} {f.name} 様、ありがとうございます。</p>
      <div className="card-note" style={{ paddingLeft: 16 }}><b>このあとの流れ</b>{FLOW}</div>
      <p className="lead" style={{ fontSize: 13 }}>ご不明な点は info@haki-pro.com までご連絡ください。</p>
    </Head>
  )
  return (
    <Head title="健康経営のアンケート　お申し込み">
      <h1>社員の健康の課題を<br />無料のアンケートで見つけます</h1>
      <p className="lead">担当者が伺い、社員の皆さんに健康のアンケートに答えていただきます。費用はかかりません。</p>
      <div className="card-note" style={{ paddingLeft: 16 }}><b>申し込んだあとの流れ</b>{FLOW}</div>
      <form onSubmit={send}>
        {F('会社名', 'company', { autoComplete: 'organization' })}
        {F('ご担当者のお名前', 'name', { autoComplete: 'name' })}
        {F('ご担当者のメールアドレス', 'email', { type: 'email', autoComplete: 'email' })}
        {F('ご担当者の電話番号', 'phone', { type: 'tel', autoComplete: 'tel', inputMode: 'tel' }, '伺う日を決めるご連絡に使います')}
        {F('社員の人数', 'target', { inputMode: 'numeric' }, '5人以上の会社さまが対象です')}
        <div className="q"><div className="q-label">ご希望・ご質問（なくても大丈夫です）</div>
          <textarea className="txt" maxLength={1000} value={f.note} onChange={e => set('note', e.target.value)} placeholder="例：来月中に伺ってほしい、ストレスが気になっている" /></div>
        <label className="q" style={{ display: 'flex', gap: 12, alignItems: 'flex-start', cursor: 'pointer' }}>
          <input type="checkbox" checked={f.consent} onChange={e => set('consent', e.target.checked)} style={{ width: 22, height: 22, marginTop: 3 }} />
          <span style={{ fontSize: 14 }}>個人情報の取り扱いに同意します。ご担当者の会社名・お名前・メールアドレス・電話番号は、このアンケートのご連絡と訪問の調整のためだけに HAKI pro が使います。</span>
        </label>
        {msg && <p className="sv-msg">{msg}</p>}
        <div className="sv-nav"><div className="sv-nav-in">
          <button className="btn btn-main" type="submit" disabled={busy}>{busy ? '送っています…' : '無料で申し込む'}</button>
        </div></div>
      </form>
    </Head>
  )
}
function addDays(d, n) { return new Date(new Date(d + 'T00:00:00Z').getTime() + n * 864e5).toISOString().slice(0, 10) }

export function Manage() {
  const qs = new URLSearchParams(location.search)
  const token = qs.get('t') || ''
  const [list, setList] = useState(null)
  const [view, setView] = useState(null)
  const [copied, setCopied] = useState(false)
  const isNew = qs.has('new')
  const pageUrl = `${PUBLIC}/manage?t=${token}`
  useEffect(() => {
    supabase.rpc('kenko_manage', { p_token: token }).then(({ data }) => setList(data || []))
  }, [token])

  if (view?.kind === 'poster') return <Poster camp={view.camp} forContact onBack={() => setView(null)} />
  if (view?.kind === 'report') return <ContactReport token={token} id={view.id} onBack={() => setView(null)} />
  if (list === null) return <Head title="ご担当者ページ"><p className="lead" style={{ marginTop: 30 }}>読み込んでいます…</p></Head>
  if (!list.length) return <Head title="ご担当者ページ"><h1>このページは見つかりません</h1><p className="lead">アドレスが途中で切れていないか確かめてください。分からないときは info@haki-pro.com までご連絡ください。</p></Head>

  const company = list[0].company
  async function copy() { try { await navigator.clipboard.writeText(pageUrl); setCopied(true) } catch { setCopied(false) } }
  const mail = `mailto:?subject=${encodeURIComponent(`【保存用】${company} 健康と働き方の診断 ご担当者ページ`)}&body=${encodeURIComponent(`報告書もこのページに出ます。\n${pageUrl}`)}`
  if (list.every(c => c.status === 'pending')) return (
    <Head title={`${company}　ご担当者ページ`}>
      <h1>{company} 様<br />お申し込みを受け付けました</h1>
      <div className="card-note" style={{ paddingLeft: 16 }}>
        <b>このあとの流れ</b>
        <ol style={{ margin: '6px 0 0', paddingLeft: 20 }}>
          <li>担当者から、お電話かメールでご連絡し、伺う日を決めます</li>
          <li>伺ったときに、アンケートの進め方と受付の期間を決めます</li>
          <li>受付が始まると、このページに QR コードとお知らせの紙が出ます</li>
        </ol>
      </div>
      <div className="card-note" style={{ paddingLeft: 16 }}>
        <b>このページのアドレスを保存しておいてください</b>
        <p style={{ margin: '4px 0 10px', fontSize: 14 }}>QR コードも報告書も、このページに出ます。</p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn btn-sub" onClick={copy}>{copied ? '写しました' : 'このページのアドレスを写す'}</button>
          <a className="btn btn-sub" href={mail} style={{ display: 'inline-grid', placeItems: 'center', textDecoration: 'none', color: 'var(--ink)' }}>自分のメールに送る</a>
        </div>
      </div>
      <p className="lead" style={{ fontSize: 13 }}>ご不明な点は info@haki-pro.com までご連絡ください。</p>
    </Head>
  )
  return (
    <Head title={`${company}　ご担当者ページ`}>
      <h1>{company} 様<br />ご担当者ページ</h1>
      <div className="card-note" style={{ paddingLeft: 16, borderColor: isNew ? 'var(--accent)' : undefined, borderWidth: isNew ? 2 : 1 }}>
        <b>{isNew ? 'お申し込みありがとうございます。このページのアドレスを必ず保存してください' : 'このページのアドレスを保存しておいてください'}</b>
        <p style={{ margin: '4px 0 10px', fontSize: 14 }}>報告書も、半年後の測り直しも、このページに出ます。</p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn btn-sub" onClick={copy}>{copied ? '写しました' : 'このページのアドレスを写す'}</button>
          <a className="btn btn-sub" href={mail} style={{ display: 'inline-grid', placeItems: 'center', textDecoration: 'none', color: 'var(--ink)' }}>自分のメールに送る</a>
        </div>
      </div>

      <h2 style={{ margin: '26px 0 6px' }}>ご担当者さまにお願いすること</h2>
      <ol className="card-note" style={{ paddingLeft: 36 }}>
        <li>下の「QR とお知らせ」を押し、紙を印刷して社内に貼るか、文面を社内のメール・チャットに貼り付けてください</li>
        <li>回答が少ないときは、同じ画面の「回答が少ないときの声かけ」の文面を流してください（回答数はこのページで見られます）</li>
        <li>締め切りの翌日、このページの「報告書を見る」から報告書を開き、「PDF で保存・印刷」で保存できます</li>
      </ol>

      {list.filter(c => c.status !== 'pending').map(c => {
        const rate = Math.min(1, c.n / c.target)
        const ready = c.status === 'closed' && c.n >= 5
        return (
          <div className="q" key={c.id}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
              <div className="q-label" style={{ margin: 0 }}>第{c.round}回{c.round > 1 ? '（測り直し）' : ''}</div>
              <b style={{ fontSize: 14, color: c.status === 'open' ? 'var(--accent)' : 'var(--sub)' }}>{{ draft: `${jp(c.start)}から受付`, open: '受付中', closed: '締め切り' }[c.status]}</b>
            </div>
            <p className="lead" style={{ margin: '4px 0 8px' }}>受付 {jp(c.start)}〜{jp(c.end)}</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div className="sv-bar" style={{ flex: 1, margin: 0, height: 8 }}><i style={{ width: `${rate * 100}%` }} /></div>
              <b>{c.n}人</b><span className="lead" style={{ margin: 0 }}>／{c.target}人</span>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
              {c.status !== 'closed' && <button className="btn btn-main" style={{ flex: 'none' }} onClick={() => setView({ kind: 'poster', camp: { code: c.code, company_name: c.company, end_date: c.end } })}>QR とお知らせ</button>}
              {ready && <button className="btn btn-main" style={{ flex: 'none' }} onClick={() => setView({ kind: 'report', id: c.id })}>報告書を見る</button>}
            </div>
            {c.status === 'closed' && c.n < 5 && <p className="lead" style={{ margin: '10px 0 0' }}>答えた人が5人より少なかったため、答えた人が分からないよう報告書は作っていません。</p>}
            {ready && !c.has_commentary && <p className="lead" style={{ margin: '10px 0 0', fontSize: 13 }}>締め切り後の月曜に「HAKI pro からの所見」が報告書の最後に入ります。</p>}
          </div>
        )
      })}
      <p className="lead" style={{ fontSize: 13 }}>ご不明な点は info@haki-pro.com までご連絡ください。</p>
    </Head>
  )
}

function ContactReport({ token, id, onBack }) {
  const [data, setData] = useState(null)
  const [err, setErr] = useState('')
  useEffect(() => {
    supabase.rpc('kenko_manage_report', { p_token: token, p_id: id }).then(({ data, error }) => {
      if (error) setErr('報告書を開けませんでした。もう一度お試しください'); else setData(data)
    })
  }, [token, id])
  if (err) return <Head title="報告書"><p className="sv-msg" style={{ marginTop: 30 }}>{err}</p><button className="btn btn-sub" onClick={onBack}>もどる</button></Head>
  if (!data) return <Head title="報告書"><p className="lead" style={{ marginTop: 30 }}>集計しています…</p></Head>
  return <Report camp={data.camp} responses={data.responses} prev={data.prev} onBack={onBack} />
}
