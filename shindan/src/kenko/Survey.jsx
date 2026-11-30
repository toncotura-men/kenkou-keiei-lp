import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { SECTIONS, visible, optionsOf } from './questions.js'
import { personal, LEVEL_LABEL } from './analyze.js'
import { personalReport } from './personal.js'

const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)) } catch { return null } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* 保存できない端末でも答えられる */ } },
  del(k) { try { localStorage.removeItem(k) } catch { /* なし */ } },
}

export default function Survey() {
  const code = useMemo(() => (new URLSearchParams(location.search).get('c') || '').trim().toLowerCase(), [])
  const [info, setInfo] = useState(undefined)
  const [step, setStep] = useState(-1) // -1：はじめに
  const [a, setA] = useState(() => store.get('kenko_draft_' + code) || {})
  const [miss, setMiss] = useState([])
  const [sending, setSending] = useState(false)
  const [err, setErr] = useState('')
  const [done, setDone] = useState(() => {
    // 試しに答え直すとき（?again=1）は、この端末に覚えた結果を消す
    if (new URLSearchParams(location.search).has('again')) { store.del('kenko_done_' + code); store.del('kenko_draft_' + code); return null }
    return store.get('kenko_done_' + code)
  })

  useEffect(() => {
    if (!code) { setInfo(null); return }
    supabase.rpc('kenko_campaign_info', { p_code: code }).then(({ data, error }) => setInfo(error ? null : data))
  }, [code])
  useEffect(() => { if (code && !done) store.set('kenko_draft_' + code, a) }, [a, code, done])
  useEffect(() => { window.scrollTo(0, 0) }, [step])

  const sections = useMemo(() => SECTIONS.map(s => s.id === 'basic' && !(info?.departments?.length)
    ? { ...s, items: s.items.filter(i => i.key !== 'dept') } : s), [info])

  if (info === undefined) return <Shell><p className="lead">読み込んでいます…</p></Shell>
  if (!info) return <Shell><h1>アンケートが見つかりません</h1><p className="lead">QR コードをもう一度読み取ってください。</p></Shell>
  if (done) return <Done company={info.company} r={done} />
  if (!info.open) {
    return <Shell company={info.company}><h1>今は受付期間ではありません</h1>
      <p className="lead">受付期間：{fmt(info.start)}〜{fmt(info.end)}</p></Shell>
  }

  const total = sections.length
  if (step < 0) {
    return (
      <Shell company={info.company}>
        <h1 className="fade-in">健康と働き方の<br />アンケート</h1>
        <p className="lead fade-in">約15分です。締め切りは <b>{fmt(info.end)}</b> です。</p>
        <ul className="card-note fade-in">
          <li>名前は聞きません。会社には、みんなの答えをまとめた数字だけが届きます。</li>
          <li>5人より少ない集まり（部署など）の結果は、会社に見せません。</li>
          <li>答え終わると、その場で「あなたの結果」が見られます。</li>
          <li>途中でやめても、この端末で開き直せば続きから答えられます。</li>
        </ul>
        <Nav><button className="btn btn-main" onClick={() => setStep(0)}>はじめる</button></Nav>
      </Shell>
    )
  }

  const sec = sections[step]
  const items = sec.items.filter(i => visible(i, a))
  const set = (k, v) => { setA(p => clean({ ...p, [k]: v })); setMiss(m => m.filter(x => x !== k)) }

  function next() {
    const lack = items.filter(i => !i.optional && !answered(a[i.key])).map(i => i.key)
    if (lack.length) { setMiss(lack); document.getElementById('q-' + lack[0])?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return }
    if (step < total - 1) { setStep(step + 1); return }
    submit()
  }
  async function submit() {
    setSending(true); setErr('')
    const out = {}
    for (const s of sections) for (const i of s.items) if (visible(i, a) && answered(a[i.key])) out[i.key] = i.type === 'text' ? String(a[i.key]).trim().slice(0, i.max) : a[i.key]
    const { error } = await supabase.rpc('kenko_submit', { p_code: code, p_answers: out })
    setSending(false)
    if (error) { setErr(/closed/.test(error.message) ? '受付期間が終わっています。' : '送れませんでした。電波の良い所でもう一度押してください。'); return }
    // 本人の結果は、この端末にだけ答えごと覚える（会社には届かない）
    const r = { ...personal(out), answers: out }
    store.set('kenko_done_' + code, r); store.del('kenko_draft_' + code); setDone(r); window.scrollTo(0, 0)
  }

  return (
    <Shell company={info.company} progress={(step + 1) / total}>
      <h2 className="fade-in" key={sec.id}>{sec.title}</h2>
      {sec.lead && <p className="lead">{sec.lead}</p>}
      {items.map(i => (
        <div className={'q' + (miss.includes(i.key) ? ' miss' : '')} id={'q-' + i.key} key={i.key}>
          <div className="q-label">{i.label}{i.type === 'many' && i.max < 10 && <span className="q-note">（{i.max}つまで）</span>}</div>
          {i.type === 'text'
            ? <textarea className="txt" maxLength={i.max} value={a[i.key] || ''} onChange={e => set(i.key, e.target.value)} placeholder="任意" />
            : i.type === 'num'
            ? <NumField item={i} value={a[i.key]} onChange={v => set(i.key, v)} />
            : <Options item={i} a={a} value={a[i.key]} onChange={v => set(i.key, v)} depts={info.departments} />}
        </div>
      ))}
      {miss.length > 0 && <p className="sv-msg">まだ答えていない質問があります</p>}
      {err && <p className="sv-msg">{err}</p>}
      <Nav>
        <button className="btn btn-sub" onClick={() => setStep(step - 1)}>もどる</button>
        <button className="btn btn-main" disabled={sending} onClick={next}>{step < total - 1 ? 'つぎへ' : sending ? '送っています…' : '送る'}</button>
      </Nav>
    </Shell>
  )
}

function Options({ item, a, value, onChange, depts }) {
  const opts = item.type === 'dept'
    ? [...depts.map(d => ({ v: d, t: d })), { v: '答えない', t: '答えない' }]
    : optionsOf(item, a)
  const many = item.type === 'many'
  const cur = many ? (Array.isArray(value) ? value : []) : value
  function tap(o) {
    if (!many) { onChange(o.v); return }
    if (o.only) { onChange(cur.includes(o.v) ? [] : [o.v]); return }
    let nx = cur.filter(x => !opts.find(p => p.v === x)?.only)
    nx = nx.includes(o.v) ? nx.filter(x => x !== o.v) : nx.length >= item.max ? nx : [...nx, o.v]
    onChange(nx)
  }
  return (
    <div className="opts">
      {opts.map(o => {
        const on = many ? cur.includes(o.v) : cur === o.v
        return <button type="button" key={String(o.v)} className={'opt' + (many ? ' multi' : '') + (on ? ' on' : '')} aria-pressed={on} onClick={() => tap(o)}>
          <span className="dot" /><span>{o.t}</span></button>
      })}
    </div>
  )
}

function NumField({ item, value, onChange }) {
  const [t, setT] = useState(value != null ? String(value) : '')
  function change(e) {
    const raw = e.target.value.replace(/[０-９．]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).replace(/[^0-9.]/g, '')
    setT(raw)
    const n = Number(raw)
    onChange(raw && n >= item.min && n <= item.max ? Math.round(n * 10) / 10 : null)
  }
  const bad = t && value == null
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <input className="txt" style={{ minHeight: 52, maxWidth: 160, fontSize: 20 }} inputMode="decimal" value={t} onChange={change} aria-label={item.label} />
      <span style={{ fontWeight: 700 }}>{item.unit}</span>
      {bad && <span className="sv-msg" style={{ margin: 0 }}>{item.min}〜{item.max} の数字で</span>}
    </div>
  )
}

const GRADE = { 3: ['◎', 'よい', 'var(--good)'], 2: ['○', 'もう少し', '#b5650f'], 1: ['△', '気をつけたい', 'var(--bad)'] }

function Done({ company, r }) {
  if (!r.answers) return <DoneOld company={company} r={r} />
  const p = personalReport(r.answers)
  const cls = { low: 'lv-low', mid: 'lv-mid', high: 'lv-high' }[p.level]
  const sec = { margin: '28px 0 6px', fontSize: 20 }
  return (
    <Shell company={company} progress={1}>
      <h1 className="fade-in">ご協力ありがとうございました</h1>
      <p className="lead">あなたの答えは名前なしで届きました。ここからは、あなただけに見える結果です（会社には届きません）。この画面は、同じ端末でアンケートのアドレスを開くといつでも見られます。</p>

      <div className="q fade-in">
        <div className="q-label">あなたの健康リスク（9つのうち）</div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
          <div className={'big-n ' + cls}>{p.n}<span style={{ fontSize: 20, marginLeft: 6 }}>個</span></div>
          <b className={cls}>{LEVEL_LABEL[p.level]}</b>
        </div>
        <div className="pr-checks">
          {p.checks.map(c => <div key={c.label} className={c.bad ? 'bad' : ''}><span>{c.bad ? '当てはまる' : 'なし'}</span>{c.label}</div>)}
        </div>
        <p className="lead" style={{ fontSize: 13, margin: '10px 0 0' }}>働く人の調子と仕事の出来に強く関わる9つです。0〜2個が低リスク、3〜4個が中リスク、5個以上が高リスク。</p>
      </div>

      <h2 style={sec}>分野ごとの通信簿</h2>
      <div className="q fade-in" style={{ padding: '6px 16px' }}>
        {p.grades.map(g => (
          <div className="pr-grade" key={g.area}>
            <span className="mk" style={{ color: GRADE[g.g][2] }}>{GRADE[g.g][0]}</span>
            <div><b>{g.area}</b><span className="gl" style={{ color: GRADE[g.g][2] }}>{GRADE[g.g][1]}</span><p>{g.why}</p></div>
          </div>
        ))}
      </div>

      {p.work && (
        <>
          <h2 style={sec}>体調と仕事</h2>
          <div className="q fade-in">
            {p.work.loss > 0 ? <>
              <p style={{ margin: 0 }}>この4週間、体調のせいで仕事の力を <b style={{ fontSize: 26, color: 'var(--accent)' }}>{p.work.loss}%</b> ほど出し切れていません。</p>
              <p style={{ margin: '6px 0 0' }}>1日8時間働くとすると、<b>約{p.work.minutes}分ぶん</b>です。体調が戻れば、この分の力が戻ってきます。</p>
            </> : <p style={{ margin: 0 }}>この4週間、体調万全のときと同じ力で働けています。</p>}
            {p.work.absent != null && <p className="lead" style={{ margin: '8px 0 0', fontSize: 14 }}>この1年に病気やけがで休んだ日：{p.work.absent === 0 ? 'なし' : `約${Math.round(p.work.absent)}日`}</p>}
          </div>
        </>
      )}

      {p.habits.length > 0 && (
        <>
          <h2 style={sec}>健康のための習慣</h2>
          <div className="q fade-in" style={{ padding: '10px 16px' }}>
            {p.habits.map(h => (
              <div className="pr-habit" key={h.label}>
                <span>{h.label}</span>
                <i>{[1, 2, 3, 4, 5].map(v => <em key={v} className={v <= h.v ? 'on' : ''} />)}</i>
                <b style={{ color: h.v >= 4 ? 'var(--good)' : 'var(--bad)' }}>{h.stage}</b>
              </div>
            ))}
          </div>
        </>
      )}

      <h2 style={sec}>今日からできること</h2>
      {p.tips.map(([t, d], i) => (
        <div className="q fade-in pr-tip" key={t}>
          <span className="no">{i + 1}</span>
          <div><b>{t}</b><p>{d}</p></div>
        </div>
      ))}
      <p className="lead" style={{ fontSize: 13 }}>この結果は答えから自動で出した目安です。体の不調が続くときは医師に相談してください。このアンケートは HAKI pro が行っています。</p>
    </Shell>
  )
}

function DoneOld({ company, r }) {
  const cls = { low: 'lv-low', mid: 'lv-mid', high: 'lv-high' }[r.level]
  return (
    <Shell company={company} progress={1}>
      <h1 className="fade-in">ご協力ありがとうございました</h1>
      <p className="lead">あなたの答えは名前なしで届きました。ここからは、あなただけに見える結果です（会社には届きません）。</p>
      <div className="q fade-in">
        <div className="q-label">あなたの健康リスク（9つのうち）</div>
        <div className={'big-n ' + cls}>{r.n}<span style={{ fontSize: 20, marginLeft: 6 }}>個</span></div>
        <p className={cls} style={{ fontWeight: 700, margin: '8px 0 0' }}>{LEVEL_LABEL[r.level]}</p>
        {r.list.length > 0 && <ul style={{ margin: '10px 0 0', paddingLeft: 20, color: 'var(--sub)' }}>{r.list.map(x => <li key={x}>{x}</li>)}</ul>}
      </div>
      <div className="q fade-in">
        <div className="q-label">今日からできること</div>
        {r.tips.map(t => <p key={t} style={{ margin: '0 0 8px' }}>{t}</p>)}
      </div>
    </Shell>
  )
}

function Shell({ company, progress, children }) {
  return (
    <div className="sv">
      <div className="sv-top">
        <div className="sv-brand"><span>{company ? company + ' のみなさまへ' : ''}</span><span>HAKI pro</span></div>
        {progress != null && <div className="sv-bar"><i style={{ width: `${Math.round(progress * 100)}%` }} /></div>}
      </div>
      {children}
    </div>
  )
}
function Nav({ children }) { return <div className="sv-nav"><div className="sv-nav-in">{children}</div></div> }

function answered(v) { return v != null && v !== '' && !(Array.isArray(v) && v.length === 0) }
// 前の答えで出なくなった質問の答えは消す（例：お酒を飲まない → 量は聞かない）
function clean(a) {
  const out = { ...a }
  for (const s of SECTIONS) for (const i of s.items) if (!visible(i, out)) delete out[i.key]
  if (out.pain_main && !(out.pain || []).includes(out.pain_main)) delete out.pain_main
  return out
}
function fmt(d) { if (!d) return ''; const [, m, dd] = d.split('-'); return `${+m}月${+dd}日` }
