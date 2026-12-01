import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { supabase } from '../lib/supabase'
import Report from './Report.jsx'
import { labelsSnapshot } from './questions.js'
import { SAMPLE_CAMPAIGN, sampleResponses } from './sample.js'
import { LOGO, PUBLIC, surveyUrl } from './site.js'
import { Apply, Manage } from './SelfServe.jsx'

const today = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)
const addDays = (d, n) => new Date(new Date(d + 'T00:00:00Z').getTime() + n * 864e5).toISOString().slice(0, 10)
const fmt = d => { if (!d) return ''; const [, m, dd] = d.split('-'); return `${+m}/${+dd}` }
const jp = d => { if (!d) return ''; const [y, m, dd] = d.split('-'); return `${y}年${+m}月${+dd}日` }
const STATUS = { pending: '申し込み・承認待ち', draft: '予定', open: '受付中', closed: '締め切り' }

export default function Admin() {
  // 会社のご担当者が自分で使うページ（ログイン不要）
  if (/kenkou-keiei\/apply|[?&]apply/.test(location.pathname + location.search)) return <Apply />
  if (/kenkou-keiei\/manage/.test(location.pathname) || new URLSearchParams(location.search).has('t')) return <Manage />
  if (/^\/(kenko-sample|kenkou-keiei\/sample)/.test(location.pathname) || new URLSearchParams(location.search).has('sample')) return <Report camp={SAMPLE_CAMPAIGN} responses={sampleResponses()} />
  return <Gate />
}

function Gate() {
  const [state, setState] = useState('loading')
  useEffect(() => {
    // ログインの変化を受け取る処理の中で DB を待つと止まることがあるため、少し後で確かめる
    const check = async session => {
      if (!session) return setState('login')
      const { data } = await supabase.rpc('kenko_is_admin')
      setState(data ? 'ok' : 'denied')
    }
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => { setTimeout(() => check(session), 0) })
    return () => sub.subscription.unsubscribe()
  }, [])
  if (state === 'loading') return <div className="sv"><p className="lead" style={{ marginTop: 40 }}>読み込んでいます…</p></div>
  if (state === 'login') return <Login />
  if (state === 'denied') return <div className="sv"><h1>この画面は管理者だけが使えます</h1>
    <button className="btn btn-sub" onClick={() => supabase.auth.signOut({ scope: 'local' })}>ログアウト</button></div>
  return <Console />
}

// メールのリンクの行き先。データの保存先（Supabase）は無料プランのため PUMPS と共用で、行き先として認めるのはそのサイトのアドレスだけ。
// そこに着くと、すぐ haki-pro.com の管理画面へ、ログインの合言葉ごと移る（pumps-tracker-v2 の vercel.json の転送。画面は何も出ない）
const LINK_TO = 'https://pumps-tracker-v2.vercel.app/kenkou-keiei/admin'

function Login() {
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [wait, setWait] = useState(0)
  const [msg, setMsg] = useState(() => (/error/.test(location.hash) ? 'メールのリンクの期限が切れていました。もう一度「コードで入る」を押してください' : ''))
  useEffect(() => { if (wait <= 0) return; const t = setTimeout(() => setWait(w => w - 1), 1000); return () => clearTimeout(t) }, [wait])
  const addr = email.trim()

  async function withPw() {
    if (busy || !addr || !pw) return
    setBusy(true); setMsg('')
    const { error } = await supabase.auth.signInWithPassword({ email: addr, password: pw })
    setBusy(false)
    if (error) setMsg('メールアドレスかパスワードが違います。パスワードが分からなければ「コードで入る」を押してください')
  }
  // コードは1回だけ送る（送るたびに前のコードは使えなくなるため）。送り直しは60秒たってから
  async function sendCode() {
    if (busy || wait > 0 || !addr) return
    setBusy(true); setMsg('')
    const { error } = await supabase.auth.signInWithOtp({ email: addr, options: { shouldCreateUser: false, emailRedirectTo: LINK_TO } })
    setBusy(false)
    if (error) {
      setMsg(/signups not allowed|otp_disabled/i.test(error.message + error.code)
        ? 'このメールアドレスは管理者として登録されていません。登録したメールアドレスを入れてください'
        : /rate|seconds/i.test(error.message) ? '少し前に送ったばかりです。届いたメールのコードを入れてください' : '送れませんでした。少し待ってからもう一度押してください')
      return
    }
    setSent(true); setCode(''); setWait(60)
    setMsg('')
  }
  async function verify() {
    if (busy || code.length !== 6) return
    setBusy(true); setMsg('')
    const { error } = await supabase.auth.verifyOtp({ email: addr, token: code, type: 'email' })
    setBusy(false)
    if (error) setMsg('コードが違うか、期限が切れています。一番新しいメールのコードを入れてください')
  }
  const input = { className: 'txt', style: { minHeight: 48 } }
  return (
    <div className="sv">
      <h1>健康と働き方の診断<br />管理画面</h1>
      <p className="lead">管理者として登録したメールアドレスで入ります。パスワードが分からなければ「コードで入る」を押すと、そのアドレスに6桁の数字が届きます。</p>
      <form className="q" onSubmit={e => { e.preventDefault(); sent ? verify() : withPw() }}>
        <div className="q-label">メールアドレス</div>
        <input {...input} type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" disabled={sent} />
        {!sent ? <>
          <div className="q-label" style={{ marginTop: 14 }}>パスワード</div>
          <input {...input} type="password" value={pw} onChange={e => setPw(e.target.value)} autoComplete="current-password" />
          <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
            <button className="btn btn-main" type="submit" disabled={busy || !addr || !pw}>ログイン</button>
            <button className="btn btn-sub" type="button" onClick={sendCode} disabled={busy || !addr}>{busy ? '送っています…' : 'コードで入る'}</button>
          </div>
        </> : <>
          <p style={{ margin: '14px 0 0', fontSize: 15 }}>{addr} に6桁のコードを送りました。メールの数字を入れてください（迷惑メールに入ることがあります）。メールのリンクを押しても入れます。</p>
          <div className="q-label" style={{ marginTop: 14 }}>6桁のコード</div>
          <input {...input} inputMode="numeric" autoComplete="one-time-code" value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} />
          <button className="btn btn-main" type="submit" style={{ marginTop: 14, width: '100%' }} disabled={busy || code.length !== 6}>{busy ? '確かめています…' : 'ログイン'}</button>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12, fontSize: 14 }}>
            <button type="button" className="btn btn-sub" style={{ minHeight: 40 }} onClick={() => { setSent(false); setMsg('') }}>アドレスを直す</button>
            <button type="button" className="btn btn-sub" style={{ minHeight: 40 }} onClick={sendCode} disabled={busy || wait > 0}>{wait > 0 ? `送り直しは ${wait} 秒後` : 'コードを送り直す'}</button>
          </div>
        </>}
        {msg && <p className="sv-msg">{msg}</p>}
      </form>
    </div>
  )
}

function Console() {
  const [list, setList] = useState(null)
  const [counts, setCounts] = useState({})
  const [view, setView] = useState({ kind: 'list' })
  const [notes, setNotes] = useState([])
  async function load() {
    const [{ data: cs }, { data: ns }, { data: nt }] = await Promise.all([
      supabase.from('kenko_campaigns').select('*').order('created_at', { ascending: false }),
      supabase.rpc('kenko_counts'),
      supabase.from('kenko_notices').select('*').order('created_at', { ascending: false }).limit(20),
    ])
    setList(cs || []); setCounts(Object.fromEntries((ns || []).map(x => [x.campaign_id, Number(x.n)])))
    setNotes(nt || [])
  }
  // お知らせ（申し込み・受付開始・締め切りなど）は、この画面だけに出す（PUMPS アプリには届かない）
  async function readAll() {
    const ids = notes.filter(n => !n.is_read).map(n => n.id)
    if (!ids.length) return
    await supabase.from('kenko_notices').update({ is_read: true }).in('id', ids)
    setNotes(ns => ns.map(n => ({ ...n, is_read: true })))
  }
  useEffect(() => { load() }, [])
  const back = () => { setView({ kind: 'list' }); load() }

  if (view.kind === 'edit') return <Edit camp={view.camp} from={view.from} onDone={back} />
  if (view.kind === 'poster') return <Poster camp={view.camp} onBack={back} />
  if (view.kind === 'report') return <ReportLoader camp={view.camp} onBack={back} />

  return (
    <div className="sv" style={{ maxWidth: 820 }}>
      <div className="sv-top"><div className="sv-brand"><span>HAKI pro　健康と働き方の診断</span>
        <a href="#" onClick={e => { e.preventDefault(); supabase.auth.signOut({ scope: 'local' }) }} style={{ color: 'var(--sub)' }}>ログアウト</a></div></div>
      {notes.length > 0 && <div className="q">
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'baseline' }}>
          <div className="q-label" style={{ margin: 0 }}>お知らせ{notes.some(n => !n.is_read) && <span className="q-note">新しいお知らせ {notes.filter(n => !n.is_read).length}件</span>}</div>
          {notes.some(n => !n.is_read) && <button className="btn btn-sub" style={{ minHeight: 36, flex: 'none' }} onClick={readAll}>読んだ</button>}
        </div>
        {notes.slice(0, 6).map(n => <div key={n.id} style={{ marginTop: 10, fontSize: 15, opacity: n.is_read ? 0.6 : 1 }}>
          <b>{n.title}</b><div style={{ color: 'var(--sub)' }}>{new Date(n.created_at).toLocaleDateString('ja-JP')}　{n.message}</div></div>)}
      </div>}
      <h1 style={{ marginTop: 10 }}>診断の一覧</h1>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button className="btn btn-main" style={{ flex: 'none' }} onClick={() => setView({ kind: 'edit' })}>新しい会社を登録する</button>
        <a className="btn btn-sub" style={{ display: 'inline-grid', placeItems: 'center', textDecoration: 'none', color: 'var(--ink)' }} href={`${PUBLIC}/sample`} target="_blank" rel="noreferrer">見本の報告書</a>
      </div>
      {list === null ? <p className="lead">読み込んでいます…</p> : list.length === 0 ? null : list.map(c => {
        const n = counts[c.id] || 0
        return (
          <div className="q" key={c.id}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'baseline' }}>
              <div className="q-label" style={{ margin: 0 }}>{c.company_name}<span className="q-note">第{c.round}回</span></div>
              <span style={{ fontSize: 13, fontWeight: 700, color: c.status === 'open' || c.status === 'pending' ? 'var(--accent)' : 'var(--sub)' }}>{STATUS[c.status]}</span>
            </div>
            {c.source === 'self' && <p className="lead" style={{ margin: '4px 0 0', fontSize: 13 }}>ご担当者が申し込み：{c.contact_name}（{c.contact_email}{c.contact_phone ? `・${c.contact_phone}` : ''}）・<a href={`${PUBLIC}/manage?t=${c.manage_token}`} target="_blank" rel="noreferrer">ご担当者ページ</a></p>}
            {c.request_note && <p className="lead" style={{ margin: '4px 0 0', fontSize: 13 }}>ご希望：{c.request_note}</p>}
            {c.status === 'pending' ? <p className="lead" style={{ margin: '4px 0 10px' }}>担当者から連絡して伺う日を決め、説明のあと「承認して受付を始める」を押してください。押すまで QR は出ず、回答も受け付けません。</p> :
            <p className="lead" style={{ margin: '4px 0 10px' }}>{fmt(c.start_date)}〜{fmt(c.end_date)}　回答 <b style={{ color: 'var(--ink)' }}>{n}人</b>／{c.target_count}人（{Math.round(n / c.target_count * 100)}%）{c.commentary ? '　所見あり' : ''}</p>}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {c.status === 'pending' ? <button className="btn btn-main" style={{ flex: 'none' }} onClick={() => setView({ kind: 'edit', camp: c })}>承認して受付を始める</button> : <>
              <button className="btn btn-sub" onClick={() => setView({ kind: 'poster', camp: c })}>QR とお知らせ</button>
              <button className="btn btn-sub" disabled={n === 0} onClick={() => setView({ kind: 'report', camp: c })}>報告書</button>
              <button className="btn btn-sub" onClick={() => setView({ kind: 'edit', camp: c })}>直す</button></>}
              {c.status === 'closed' && !list.some(x => x.previous_id === c.id) &&
                <button className="btn btn-sub" onClick={() => setView({ kind: 'edit', from: c })}>測り直しを作る</button>}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function Edit({ camp, from, onDone }) {
  const base = camp || (from ? {
    company_name: from.company_name, round: from.round + 1, previous_id: from.id, target_count: from.target_count,
    departments: from.departments, start_date: addDays(from.end_date, 180), end_date: addDays(from.end_date, 194),
    daily_wage: from.daily_wage, annual_salary: from.annual_salary,
  } : { company_name: '', round: 1, target_count: '', departments: [], start_date: today(), end_date: addDays(today(), 14), daily_wage: 18800, annual_salary: 4600000 })
  const [f, setF] = useState({ ...base, departments: (base.departments || []).join('、'), commentary: base.commentary || '' })
  const [msg, setMsg] = useState('')
  const set = (k, v) => setF(p => ({ ...p, [k]: v }))
  const pending = camp?.status === 'pending'
  async function save() {
    const row = {
      company_name: f.company_name.trim(), target_count: Number(f.target_count),
      departments: f.departments.split(/[、,，\n]/).map(s => s.trim()).filter(Boolean),
      start_date: f.start_date, end_date: f.end_date, daily_wage: Number(f.daily_wage), annual_salary: Number(f.annual_salary),
      commentary: f.commentary.trim() || null,
    }
    if (!row.company_name || !(row.target_count > 0) || row.end_date < row.start_date) { setMsg('会社名・社員数・期間を確かめてください'); return }
    let error
    if (camp) {
      const st = pending ? { status: row.start_date > today() ? 'draft' : 'open', approved_at: new Date().toISOString() }
        : camp.status === 'closed' && row.end_date >= today() ? { status: 'open', closed_at: null } : camp.status === 'draft' && row.start_date <= today() ? { status: 'open' } : {}
      ;({ error } = await supabase.from('kenko_campaigns').update({ ...row, ...st, ...(row.commentary !== camp.commentary ? { commentary_at: new Date().toISOString() } : {}) }).eq('id', camp.id))
    } else {
      ;({ error } = await supabase.from('kenko_campaigns').insert({ ...row, round: base.round, previous_id: base.previous_id || null,
        status: row.start_date > today() ? 'draft' : 'open', labels: labelsSnapshot() }))
    }
    if (error) { setMsg('保存できませんでした：' + error.message); return }
    onDone()
  }
  const F = (label, k, props = {}) => <div className="q"><div className="q-label">{label}</div>
    <input className="txt" style={{ minHeight: 48 }} value={f[k]} onChange={e => set(k, e.target.value)} {...props} /></div>
  return (
    <div className="sv">
      <h1>{pending ? '承認して受付を始める' : camp ? '直す' : from ? `測り直し（第${base.round}回）` : '新しい会社を登録'}</h1>
      {pending && <p className="lead">伺ったときに決めた受付の期間・部署を入れて「承認して受付を始める」を押すと、ご担当者ページに QR コードが出ます。</p>}
      {F('会社名', 'company_name')}
      {F('社員数（対象の人数）', 'target_count', { inputMode: 'numeric' })}
      <div className="q"><div className="q-label">部署（「、」で区切る。なければ空のまま）</div>
        <textarea className="txt" value={f.departments} onChange={e => set('departments', e.target.value)} placeholder="例：総務部、製造部、営業部" /></div>
      {F('受付の始まり', 'start_date', { type: 'date' })}
      {F('締め切り', 'end_date', { type: 'date' })}
      {F('1人あたりの年収（円・分からなければそのまま）', 'annual_salary', { inputMode: 'numeric' })}
      {F('1日あたりの給与（円・分からなければそのまま）', 'daily_wage', { inputMode: 'numeric' })}
      {camp && !pending && <div className="q"><div className="q-label">HAKI pro からの所見（報告書の最後に載ります。毎週月曜に空なら自動で書き込みます）</div>
        <textarea className="txt" style={{ minHeight: 180 }} maxLength={4000} value={f.commentary} onChange={e => set('commentary', e.target.value)} /></div>}
      {msg && <p className="sv-msg">{msg}</p>}
      <div className="sv-nav"><div className="sv-nav-in">
        <button className="btn btn-sub" onClick={onDone}>やめる</button>
        <button className="btn btn-main" onClick={save}>{pending ? '承認して受付を始める' : '保存'}</button>
      </div></div>
    </div>
  )
}

export function Poster({ camp, onBack, forContact }) {
  const [qr, setQr] = useState('')
  const [copied, setCopied] = useState('')
  const url = surveyUrl(camp.code)
  useEffect(() => { QRCode.toDataURL(url, { margin: 1, width: 720, errorCorrectionLevel: 'M' }).then(setQr) }, [url])
  const texts = {
    first: `${camp.company_name} のみなさま\n\n健康と働き方のアンケートへの\nご協力をお願いします。\n\n約15分・名前は聞きません。\n会社には、まとめた数字だけが届きます。\n答えると、その場で\n「あなたの結果」が見られます。\n\n締め切り：${jp(camp.end_date)}\n${url}`,
    remind: `【まだの方へ】\n健康と働き方のアンケートは\n${jp(camp.end_date)}までです。\n\n約15分・名前なしで答えられます。\n${url}`,
  }
  async function copy(k) { try { await navigator.clipboard.writeText(texts[k]); setCopied(k) } catch { setCopied('') } }
  return (
    <>
      <div className="rp-bar"><button className="btn btn-sub" onClick={onBack}>もどる</button><span className="t">QR とお知らせ</span>
        <button className="btn btn-main" onClick={() => window.print()}>お知らせの紙を印刷</button></div>
      <div className="sv no-print" style={{ maxWidth: 720 }}>
        <p className="lead" style={{ marginTop: 16 }}>{forContact
          ? '上の「お知らせの紙を印刷」で紙（PDF）にして社内に貼るか、下の文面を「文面を写す」でコピーして、社内のメールやチャットに貼り付けてください。'
          : 'この紙（PDF）か下の文面を、会社のご担当者に送ってください。社内の掲示・メール・チャットで配ってもらいます。'}</p>
        <div className="q"><div className="q-label">最初のお知らせ</div><pre style={{ whiteSpace: 'pre-wrap', margin: 0, fontFamily: 'inherit', fontSize: 14 }}>{texts.first}</pre>
          <button className="btn btn-sub" style={{ marginTop: 10 }} onClick={() => copy('first')}>{copied === 'first' ? '写しました' : '文面を写す'}</button></div>
        <div className="q"><div className="q-label">回答が少ないときの声かけ</div><pre style={{ whiteSpace: 'pre-wrap', margin: 0, fontFamily: 'inherit', fontSize: 14 }}>{texts.remind}</pre>
          <button className="btn btn-sub" style={{ marginTop: 10 }} onClick={() => copy('remind')}>{copied === 'remind' ? '写しました' : '文面を写す'}</button></div>
        <p className="lead">回答の入口：<a href={url} target="_blank" rel="noreferrer">{url}</a></p>
      </div>
      <div className="poster-wrap"><div className="poster">
        <div className="pc">{camp.company_name} のみなさまへ</div>
        <h1>健康と働き方の<br />アンケート</h1>
        <div className="pl" />
        <ul>
          <li>約15分・スマホで答えられます</li>
          <li>名前は聞きません。会社にはまとめた数字だけが届きます</li>
          <li>答えると、その場で「あなたの結果」が見られます</li>
        </ul>
        {qr && <img src={qr} alt="アンケートの QR コード" />}
        <div className="due">締め切り　{jp(camp.end_date)}</div>
        <div className="purl">{url}</div>
        <img className="pb" src={LOGO} alt="HAKI pro" />
      </div></div>
    </>
  )
}

function ReportLoader({ camp, onBack }) {
  const [data, setData] = useState(null)
  useEffect(() => {
    (async () => {
      const get = async id => { const { data } = await supabase.from('kenko_responses').select('answers').eq('campaign_id', id).limit(5000); return data || [] }
      const responses = await get(camp.id)
      let prev = null
      if (camp.previous_id) {
        const { data: pc } = await supabase.from('kenko_campaigns').select('*').eq('id', camp.previous_id).maybeSingle()
        if (pc) { const pr = await get(pc.id); if (pr.length) prev = { camp: pc, responses: pr } }
      }
      setData({ responses, prev })
    })()
  }, [camp])
  if (!data) return <div className="sv"><p className="lead" style={{ marginTop: 40 }}>集計しています…</p></div>
  const comments = data.responses.map(r => r.answers?.comment).filter(c => typeof c === 'string' && c.trim())
  return (
    <>
      <Report camp={camp} responses={data.responses} prev={data.prev} onBack={onBack} />
      {comments.length > 0 && (
        <div className="sv no-print" style={{ maxWidth: 820 }}>
          <h2>自由記述（{comments.length}件）</h2>
          <p className="lead">報告書には載りません。書いた人が分かる内容がないかを確かめてから、必要なものだけ会社に伝えてください。</p>
          {comments.map((c, i) => <div className="q" key={i} style={{ fontSize: 15 }}>{c}</div>)}
        </div>
      )}
    </>
  )
}
