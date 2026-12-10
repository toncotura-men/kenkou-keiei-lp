// ログイン・会員登録（パスワードなし。メールに届く6桁のコード）
import { useState } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { api, IS_DEMO } from '../lib/api.js'
import { useStore } from '../lib/store.jsx'
import { ErrorMsg } from '../components/ui.jsx'
import { ToteScene } from '../components/Brand.jsx'

export default function Login() {
  const [sp] = useSearchParams()
  const next = sp.get('next') || '/me'
  const nav = useNavigate()
  const { user, say } = useStore()
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [step, setStep] = useState('email')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  if (user) return (
    <div className="wrap login"><h1>ログインしています</h1><p>{user.email}</p><Link className="btn ink" to={next}>続ける</Link></div>
  )

  const send = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true)
    try { await api.sendCode(email.trim()); setStep('code') } catch (x) { setErr(x.message) } finally { setBusy(false) }
  }
  const verify = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true)
    try { await api.verifyCode(email.trim(), code.trim()); say('ログインしました'); nav(next, { replace: true }) } catch (x) { setErr(x.message) } finally { setBusy(false) }
  }

  return (
    <div className="wrap login">
      <ToteScene />
      <h1 style={{ fontSize: 28 }}>ログイン・会員登録</h1>
      {step === 'email' ? (
        <form className="stack" onSubmit={send}>
          <p>メールアドレスに6桁のコードを送ります。はじめての方も、このまま登録できます。パスワードは要りません。</p>
          <label className="field"><span>メールアドレス</span>
            <input className="input" type="email" inputMode="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <ErrorMsg error={err} />
          <button className="btn ink wide" disabled={busy}>{busy ? '送っています' : 'コードを送る'}</button>
          <p className="note">続けると、<Link to="/docs/terms">利用規約</Link>と<Link to="/docs/privacy">個人情報の扱い</Link>に同意したことになります。</p>
        </form>
      ) : (
        <form className="stack" onSubmit={verify}>
          <p><b>{email}</b> にコードを送りました。メールに書かれた6桁の数字を入れてください。</p>
          {IS_DEMO && <div className="msg">表示例では、どの6桁の数字でも入れます。</div>}
          <label className="field"><span>6桁のコード</span>
            <input className="input code-input" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} autoFocus />
          </label>
          <ErrorMsg error={err} />
          <button className="btn ink wide" disabled={busy || code.length !== 6}>{busy ? '確かめています' : 'ログインする'}</button>
          <p className="hint">届かないときは、迷惑メールのフォルダを見てください。</p>
          <button type="button" className="btn quiet small" style={{ justifySelf: 'start' }} onClick={() => { setStep('email'); setCode('') }}>メールアドレスを入れ直す</button>
        </form>
      )}
    </div>
  )
}
