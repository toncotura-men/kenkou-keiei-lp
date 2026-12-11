// 出店：申し込み → 審査 → 売上の受け取り口座（Stripe）→ 送料 → 商品 → 注文の発送
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { api, IS_DEMO } from '../lib/api.js'
import { CARRIERS, PREF_NAMES, STORAGE, ZONES, pct, yen } from '../lib/constants.js'
import { useLoad, useStore } from '../lib/store.jsx'
import { ErrorMsg, Field, fmtDate, Loading, NeedLogin, ORDER_STATE, Ph, PRODUCT_STATE } from '../components/ui.jsx'
import { StallScene } from '../components/Brand.jsx'
import ProductForm, { Photos } from '../components/ProductForm.jsx'
import { addressLine } from './Me.jsx'

const SHOP_EMPTY = {
  name: '', slug: '', intro: '', prefecture: '', license_kind: '許可', license_number: '', license_office: '',
  legal_name: '', legal_person: '', legal_address: '', legal_phone: '', legal_email: '',
  ship_days: '注文から3営業日以内に発送',
  return_policy: '食品のため、お客様の都合による返品はお受けできません。商品に傷みや誤りがあった場合は、届いてから7日以内にご連絡ください。送料はお店の負担で交換か返金をします。',
  free_shipping_threshold: '', cool_fee: 330, photo_url: null, photo_name: '',
}

function ShopForm({ shop, onSaved }) {
  const [s, setS] = useState({ ...SHOP_EMPTY, ...shop, free_shipping_threshold: shop?.free_shipping_threshold ?? '' })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [agree, setAgree] = useState(!!shop)
  const set = (k) => (e) => setS({ ...s, [k]: e.target.value })
  const save = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true)
    try {
      const row = { ...s, photo_name: s.photo_name?.trim() || null, slug: s.slug.trim().toLowerCase(), cool_fee: Number(s.cool_fee || 0), free_shipping_threshold: s.free_shipping_threshold === '' ? null : Number(s.free_shipping_threshold) }
      delete row.status; delete row.owner_id; delete row.created_at
      onSaved(await api.saveShop(row))
    } catch (x) { setErr(x.message) } finally { setBusy(false) }
  }
  return (
    <form className="stack" onSubmit={save}>
      <h2>お店のこと</h2>
      <div className="grid2">
        <Field label="お店の名前" req><input className="input" required maxLength={60} value={s.name} onChange={set('name')} /></Field>
        <Field label="お店のアドレス名" req hint="半角の英小文字・数字・ハイフン。例：kamo-miso">
          <input className="input" required pattern="[a-z0-9\-]{3,40}" value={s.slug} onChange={set('slug')} autoCapitalize="off" />
        </Field>
        <Field label="お店のある都道府県" req>
          <select className="select" required value={s.prefecture} onChange={set('prefecture')}><option value="">選ぶ</option>{PREF_NAMES.map((n) => <option key={n}>{n}</option>)}</select>
        </Field>
      </div>
      <Field label="お店の紹介" hint="何を、どこで、どう作っているか"><textarea className="textarea" value={s.intro} onChange={set('intro')} /></Field>
      <div className="grid2">
        <Photos label="作り手の顔写真" hint="任意。お店のページと商品のページに出ます。顔がはっきり写った1枚を。" list={s.photo_url ? [s.photo_url] : []} max={1} size={800}
          onChange={(v) => setS({ ...s, photo_url: v[0] ?? null })} />
        <Field label="写っている方のお名前" hint="任意。例：山田 花子"><input className="input" maxLength={30} value={s.photo_name ?? ''} onChange={set('photo_name')} /></Field>
      </div>

      <h2>食品の営業許可・届出</h2>
      <p className="hint">食品を作って売るには、保健所の営業許可か営業届出が要ります。審査で確かめます。</p>
      <div className="grid2">
        <Field label="種類" req>
          <select className="select" value={s.license_kind} onChange={set('license_kind')}><option>許可</option><option>届出</option></select>
        </Field>
        <Field label="番号" req><input className="input" required value={s.license_number} onChange={set('license_number')} /></Field>
        <Field label="保健所" req><input className="input" required value={s.license_office} onChange={set('license_office')} placeholder="例：西部保健所" /></Field>
      </div>

      <h2>特定商取引法にもとづく表示</h2>
      <p className="hint">ネットで物を売る人は、この表示が法律で必要です。お店のページに出ます。</p>
      <div className="grid2">
        <Field label="販売業者（会社名・屋号）" req><input className="input" required value={s.legal_name} onChange={set('legal_name')} /></Field>
        <Field label="運営の責任者" req><input className="input" required value={s.legal_person} onChange={set('legal_person')} /></Field>
        <Field label="所在地" req><input className="input" required value={s.legal_address} onChange={set('legal_address')} /></Field>
        <Field label="電話番号" req><input className="input" type="tel" required value={s.legal_phone} onChange={set('legal_phone')} /></Field>
        <Field label="問い合わせのメール" req><input className="input" type="email" required value={s.legal_email} onChange={set('legal_email')} /></Field>
        <Field label="発送までの日数" req><input className="input" required value={s.ship_days} onChange={set('ship_days')} /></Field>
      </div>
      <Field label="返品・交換の決まり" req><textarea className="textarea" required value={s.return_policy} onChange={set('return_policy')} /></Field>

      <h2>送料の決まり</h2>
      <div className="grid2">
        <Field label="この金額以上で送料無料（円）" hint="空なら、送料無料はなし"><input className="input num" type="number" min={1} value={s.free_shipping_threshold} onChange={set('free_shipping_threshold')} /></Field>
        <Field label="クール便代（円）" hint="冷蔵・冷凍の商品があるときに足します"><input className="input num" type="number" min={0} value={s.cool_fee} onChange={set('cool_fee')} /></Field>
      </div>

      {!shop && (
        <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', cursor: 'pointer' }}>
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} style={{ width: 20, height: 20, marginTop: 4, accentColor: '#1e201a' }} />
          <span><Link to="/docs/seller">出店の決まり</Link>（手数料・送金の時期・禁止の商品）を読みました</span>
        </label>
      )}
      <ErrorMsg error={err} />
      <button className="btn ink" style={{ justifySelf: 'start' }} disabled={busy || !agree}>{busy ? '送っています' : shop ? 'お店の情報を保存' : '出店を申し込む'}</button>
    </form>
  )
}

function Rates({ shop, onSaved }) {
  const [rows, setRows] = useState(ZONES.map(([z]) => ({ zone: z, fee: shop.rates.find((r) => r.zone === z)?.fee ?? '' })))
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const save = async () => {
    setBusy(true); setMsg('')
    try { await api.saveRates(shop.id, rows); setMsg('保存しました'); onSaved() } catch (x) { setMsg(x.message) } finally { setBusy(false) }
  }
  return (
    <div className="panel">
      <h2>地域ごとの送料</h2>
      <p className="hint">1回の注文で、このお店の商品をまとめて送る時の送料です（税込）。空にした地域には発送しません。</p>
      <div className="rate-table">
        {ZONES.map(([z, label], i) => (
          <label key={z} style={{ display: 'contents' }}>
            <span>{label}</span>
            <input className="input num" type="number" min={0} max={20000} inputMode="numeric" value={rows[i].fee} placeholder="発送しない"
              onChange={(e) => setRows(rows.map((r, j) => (j === i ? { ...r, fee: e.target.value } : r)))} />
          </label>
        ))}
      </div>
      <p className="note">{shop.free_shipping_threshold ? `${yen(shop.free_shipping_threshold)}以上で送料無料` : '送料無料の設定なし'}・クール便代 {yen(shop.cool_fee)}（「お店の情報」で変えられます）</p>
      {msg && <div className={`msg ${msg === '保存しました' ? 'ok' : 'err'}`}>{msg}</div>}
      <button className="btn ink" style={{ justifySelf: 'start' }} disabled={busy} onClick={save}>送料を保存</button>
    </div>
  )
}

function Products({ shop }) {
  const { data, error, loading, reload } = useLoad(() => api.shopProducts(shop.id), [shop.id])
  const [edit, setEdit] = useState(null)
  const { say } = useStore()
  if (loading) return <Loading />
  if (error) return <ErrorMsg error={error} />
  if (edit) return (
    <div className="panel">
      <h2>{edit.id ? '商品を直す' : '商品を出す'}</h2>
      {edit.status === 'published' && <p className="hint">原材料・添加物・アレルギー・名前を変えると、もう一度審査になり、その間は表示されません。</p>}
      <ProductForm mode="shop" initial={{ ...edit, shop_id: shop.id }} onSaved={() => { setEdit(null); reload(); say('保存しました') }} onCancel={() => setEdit(null)} />
    </div>
  )
  const setStatus = async (p, status) => { try { await api.saveProduct({ id: p.id, status }); reload() } catch (x) { say(x.message) } }
  return (
    <div className="stack">
      <button className="btn ink" style={{ justifySelf: 'start' }} onClick={() => setEdit({})}>商品を出す</button>
      {data.length === 0 ? <p>まだ商品はありません。</p> : (
        <div className="rows">
          {data.map((p) => (
            <div key={p.id} className="row">
              <div className="row-head">
                <span className="row-title">{p.name}</span>
                <span className={`state ${p.status}`}>{PRODUCT_STATE[p.status]}</span>
              </div>
              <span style={{ fontSize: 14 }}><span className="num">{yen(p.price)}</span>・在庫 <span className={`num ${p.stock <= 5 ? 'allergy' : ''}`}>{p.stock}</span>・{STORAGE[p.storage]}</span>
              {p.reject_reason && p.status === 'rejected' && <span className="allergy" style={{ fontSize: 13 }}>差し戻しの理由：{p.reject_reason}</span>}
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button className="btn small" onClick={() => setEdit(p)}>直す</button>
                {p.status === 'published' && <button className="btn small" onClick={() => setStatus(p, 'hidden')}>非公開にする</button>}
                {p.status === 'hidden' && <button className="btn small" onClick={() => setStatus(p, 'published')}>公開に戻す</button>}
                {['draft', 'rejected'].includes(p.status) && <button className="btn small" onClick={() => setStatus(p, 'pending')}>審査に出す</button>}
                {p.status === 'published' && <Link className="btn small quiet" to={`/p/${p.id}`}>ページを見る</Link>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function ShipForm({ os, onDone }) {
  const [carrier, setCarrier] = useState(CARRIERS[0])
  const [no, setNo] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  return (
    <form style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'end' }} onSubmit={async (e) => {
      e.preventDefault(); setBusy(true); setErr('')
      try { await api.markShipped(os.id, carrier, no); onDone() } catch (x) { setErr(x.message) } finally { setBusy(false) }
    }}>
      <select className="select" style={{ width: 'auto', minHeight: 42 }} value={carrier} onChange={(e) => setCarrier(e.target.value)} aria-label="配送の会社">{CARRIERS.map((c) => <option key={c}>{c}</option>)}</select>
      <input className="input" style={{ width: 200, minHeight: 42 }} inputMode="numeric" placeholder="問い合わせ番号" value={no} onChange={(e) => setNo(e.target.value)} aria-label="問い合わせ番号" />
      <button className="btn ink small" disabled={busy}>発送した</button>
      <ErrorMsg error={err} />
    </form>
  )
}

function Orders({ shop }) {
  const { data, error, loading, reload } = useLoad(() => api.shopOrders(shop.id), [shop.id])
  const { say } = useStore()
  const [filter, setFilter] = useState('paid')
  if (loading) return <Loading />
  if (error) return <ErrorMsg error={error} />
  const list = data.filter((o) => filter === 'all' || o.status === filter)
  const cancel = async (os) => {
    const reason = prompt('取り消す理由（お客様に表示されます）')
    if (!reason) return
    try { await api.cancelOrderShop(os.id, reason); say('取り消して返金しました'); reload() } catch (x) { say(x.message) }
  }
  const counts = { paid: data.filter((o) => o.status === 'paid').length }
  return (
    <div className="stack">
      <div className="toggles">
        <button className="toggle" aria-pressed={filter === 'paid'} onClick={() => setFilter('paid')}>発送待ち <span className="num">{counts.paid}</span></button>
        <button className="toggle" aria-pressed={filter === 'shipped'} onClick={() => setFilter('shipped')}>発送済み</button>
        <button className="toggle" aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>すべて</button>
      </div>
      {list.length === 0 ? <p>{filter === 'paid' ? '発送を待っている注文はありません。' : '注文はありません。'}</p> : (
        <div className="rows">
          {list.map((os) => (
            <div key={os.id} className="row" style={{ gap: 10 }}>
              <div className="row-head">
                <span className="row-title">注文 {os.orders?.number}　{fmtDate(os.orders?.paid_at)}</span>
                <span className={`state ${os.status}`}>{ORDER_STATE[os.status]}</span>
              </div>
              <div style={{ fontSize: 14, display: 'grid', gap: 2 }}>
                {os.order_items.map((i) => <span key={i.id}>{i.name}{i.storage !== 'normal' ? `（${STORAGE[i.storage]}）` : ''} × <span className="num">{i.qty}</span></span>)}
              </div>
              <span style={{ fontSize: 14 }}>商品 <span className="num">{yen(os.items_total)}</span>・送料 <span className="num">{yen(os.shipping)}</span>・手数料 <span className="num">−{yen(os.fee)}</span>・お店へ <b className="num">{yen(os.payout)}</b></span>
              {os.orders?.ship_to && <span className="note" style={{ color: 'var(--ink-2)' }}>送り先：{addressLine(os.orders.ship_to)}</span>}
              {os.status === 'paid' && (
                <>
                  <ShipForm os={os} onDone={() => { say('発送を登録しました。お客様の注文ページに出ます'); reload() }} />
                  <button className="btn small quiet danger" style={{ justifySelf: 'start' }} onClick={() => cancel(os)}>取り消して返金する</button>
                </>
              )}
              {os.status === 'shipped' && <span className="note">{os.carrier} {os.tracking_number}（{fmtDate(os.shipped_at)}）</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function Start({ shop, reload }) {
  const [sp] = useSearchParams()
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const ready = !!shop.payout?.charges_ready
  // Stripe から戻ってきたら、口座の状態を確かめ直す
  useEffect(() => {
    if (sp.get('stripe') === 'done' && !ready) api.onboard('refresh').then(reload).catch(() => {})
  }, [sp, ready, reload])
  const go = async (action) => { setBusy(true); setErr(''); try { await api.onboard(action); reload() } catch (x) { setErr(x.message) } finally { setBusy(false) } }
  const steps = [
    { done: true, title: '出店を申し込む', body: '申し込みを受けつけました。' },
    { done: shop.status === 'approved', title: '審査を待つ', body: shop.status === 'suspended' ? 'このお店は止まっています。運営にお問い合わせください。' : '営業許可・届出と、特定商取引法の表示を確かめます。ふつう3営業日以内です。' },
    { done: ready, title: '売上の受け取り口座を登録する', body: '決済の会社 Stripe の画面で、本人確認と銀行口座を登録します。登録が済むまで、商品は買えない状態で表示されます。',
      action: !ready && <button className="btn ink small" disabled={busy} onClick={() => go('onboard')}>{busy ? '開いています' : shop.payout?.stripe_account_id ? '登録の続きをする' : 'Stripe で登録する'}</button> },
    { done: shop.rates.length > 0, title: '送料を決める', body: '地域ごとの送料を入れます。', action: <Link className="btn small" to="/sell/rates">送料を入れる</Link> },
    { done: false, title: '商品を出す', body: '商品は審査のあと公開されます。', action: <Link className="btn small" to="/sell/products">商品を出す</Link> },
  ]
  return (
    <div className="panel">
      <h2>{shop.name}</h2>
      <div className="steps">
        {steps.map((s) => (
          <div key={s.title} className={`step ${s.done ? 'done' : ''}`}>
            <div style={{ display: 'grid', gap: 6 }}>
              <h3>{s.title}{s.done && <span className="state paid" style={{ marginLeft: 10 }}>済み</span>}</h3>
              {!s.done && <p className="hint">{s.body}</p>}
              {!s.done && s.action}
            </div>
          </div>
        ))}
      </div>
      <ErrorMsg error={err} />
      {ready && <button className="btn small" style={{ justifySelf: 'start' }} disabled={busy} onClick={() => go('dashboard')}>売上と入金を見る（Stripe）</button>}
      {shop.status === 'approved' && <Link to={`/s/${shop.slug}`}>お店のページを見る</Link>}
      {IS_DEMO && <p className="note">表示例では、審査と口座の登録はその場で済みます。</p>}
    </div>
  )
}

const TABS = [['start', 'はじめに'], ['orders', '注文'], ['products', '商品'], ['rates', '送料'], ['info', 'お店の情報']]

// いま求められている物（みんなのリクエストの上位）。答えると、欲しい人に届く
function Wanted() {
  const { data } = useLoad(() => api.requests({ sort: 'wants', limit: 5 }), [])
  if (!data?.length) return null
  return (
    <section className="panel">
      <h2>いま求められている食品</h2>
      <p className="hint">会員が「欲しい」と書いた食品です。作っている物があれば、リクエストを開いて答えてください。</p>
      <div className="rows">
        {data.slice(0, 5).map((r) => (
          <div key={r.id} className="row">
            <div className="row-head"><Link className="row-title" to={`/r/${r.id}`}>{r.title}</Link><span className="note">欲しい人 <span className="num">{r.wants}</span>人</span></div>
          </div>
        ))}
      </div>
      <Link to="/requests">リクエストをすべて見る</Link>
    </section>
  )
}

// 出店の条件（ログインした人だけに見せる。手数料は管理の画面の設定から出す）

function Terms() {
  const { data: rate } = useLoad(() => api.feeRate(), [])
  return (
    <section className="stack" style={{ gap: 12 }}>
      <h2>出店の条件</h2>
      <table className="spec">
        <tbody>
          <tr><th>出店の費用</th><td>無料（月の費用もなし）</td></tr>
          <tr><th>手数料</th><td>{rate == null ? '読みこんでいます' : <>売れた商品代金の<span className="num">{pct(rate)}</span>（送料にはかかりません。決済の手数料もこの中に含みます）</>}</td></tr>
          <tr><th>売上の受け取り</th><td>注文ごとに、決済の会社 Stripe のお店の口座へ送られ、Stripe から銀行口座へ入金されます</td></tr>
          <tr><th>出店できる方</th><td>保健所の営業許可か営業届出があり、国内で作っている方。お酒は出品できません</td></tr>
        </tbody>
      </table>
    </section>
  )
}

export default function Sell() {
  const { tab = 'start' } = useParams()
  const nav = useNavigate()
  const { user, say } = useStore()
  const { data: shop, error, loading, reload } = useLoad(() => (user ? api.myShop() : null), [user?.id])

  if (user === undefined || (user && loading && !shop)) return <div className="wrap"><Loading /></div>
  if (!user || !shop) return (
    <div className="wrap page" style={{ maxWidth: 860 }}>
      <div className="intro">
        <StallScene />
        <h1><Ph>作った食品を、／原材料ごと／届ける。</Ph></h1>
        <p>国内で食品を作っている方のための出店です。原材料と使っていない添加物を、そのまま伝えられます。</p>
      </div>
      {error && <ErrorMsg error={error} />}
      {!user ? <NeedLogin next="/sell" scene={false} text="出店の条件と申し込みは、ログインしてから見られます。" /> : (
        <div className="panel stack">
          <Terms />
          <ShopForm onSaved={() => { say('申し込みました'); reload() }} />
        </div>
      )}
    </div>
  )

  return (
    <div className="wrap page">
      <div className="row-head" style={{ alignItems: 'center' }}>
        <h1 style={{ fontSize: 'clamp(24px,5vw,32px)' }}>出店の管理</h1>
        <span className={`state ${shop.status === 'approved' ? 'paid' : shop.status}`}>{{ pending: '審査中', approved: '出店中', suspended: '停止中' }[shop.status]}</span>
      </div>
      <div className="tabs" role="tablist">
        {TABS.map(([k, label]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => nav(`/sell/${k}`, { replace: true })}>{label}</button>)}
      </div>
      {tab === 'start' && <Start shop={shop} reload={reload} />}
      {tab === 'start' && shop.status === 'approved' && <Wanted />}
      {tab === 'orders' && <Orders shop={shop} />}
      {tab === 'products' && <Products shop={shop} />}
      {tab === 'rates' && <Rates shop={shop} onSaved={reload} />}
      {tab === 'info' && <div className="panel"><ShopForm shop={shop} onSaved={() => { say('保存しました'); reload() }} /></div>}
    </div>
  )
}
