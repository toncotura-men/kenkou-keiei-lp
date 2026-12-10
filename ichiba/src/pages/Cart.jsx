// カート：お店ごとに分けて、お届け先の送料を出し、支払いへ
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api.js'
import { yen } from '../lib/constants.js'
import { useLoad, useStore } from '../lib/store.jsx'
import { ErrorMsg, Loading, Pic, Qty } from '../components/ui.jsx'
import { AddressForm, addressLine } from './Me.jsx'

export default function Cart() {
  const { cart, setQty, user, say } = useStore()
  const ids = cart.map((c) => c.product_id).join(',')
  const products = useLoad(() => Promise.all(cart.map((c) => api.product(c.product_id))), [ids], { keep: true })
  const addrs = useLoad(() => (user ? api.addresses() : []), [user?.id])
  const [addrId, setAddrId] = useState('')
  const [adding, setAdding] = useState(false)
  const [quote, setQuote] = useState(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [agree, setAgree] = useState(false)

  const list = addrs.data ?? []
  const addr = list.find((a) => a.id === addrId)
  useEffect(() => { if (!addrId && list.length) setAddrId((list.find((a) => a.is_default) ?? list[0]).id) }, [list, addrId])

  const items = useMemo(() => cart.map((c) => ({ product_id: c.product_id, qty: c.qty })), [cart])
  useEffect(() => {
    if (!items.length) { setQuote(null); return }
    let alive = true
    api.quote(items, addr?.prefecture ?? null).then((q) => alive && setQuote(q)).catch((e) => alive && setErr(e.message))
    return () => { alive = false }
  }, [items, addr?.prefecture])

  const byId = new Map((products.data ?? []).filter(Boolean).map((p) => [p.id, p]))
  // お店ごとにまとめる（買えない物も表示する）
  const groups = []
  for (const c of cart) {
    const p = byId.get(c.product_id); if (!p) continue
    const key = p.shop_id ?? 'none'
    let g = groups.find((x) => x.key === key)
    if (!g) { g = { key, name: p.shops?.name ?? '', lines: [] }; groups.push(g) }
    g.lines.push({ c, p })
  }

  const pay = async () => {
    setErr(''); setBusy(true)
    try { await api.checkout(items, addrId) } catch (e) { setErr(e.message); setBusy(false) }
  }

  if (!cart.length) return (
    <div className="wrap page"><h1>カート</h1><div className="empty"><p>カートは空です。</p><Link className="btn ink" to="/?b=1">買える商品をさがす</Link></div></div>
  )
  if (products.loading && !products.data) return <div className="wrap"><Loading /></div>

  const errFor = (id) => quote?.errors?.find((e) => e.product_id === id)?.message
  const shopQ = (shopId) => quote?.shops?.find((s) => s.shop_id === shopId)
  const ready = user && addr && quote && quote.errors.length === 0 && quote.shops.length > 0 && agree

  return (
    <div className="wrap page">
      <h1>カート</h1>
      <div className="cart">
        <div style={{ display: 'grid', gap: 28 }}>
          {groups.map((g) => {
            const sq = shopQ(g.key)
            return (
              <section key={g.key} className="shop-block">
                <h2>{g.name}</h2>
                {g.lines.map(({ c, p }) => (
                  <div className="line" key={p.id}>
                    <Link to={`/p/${p.id}`} className="line-pic"><Pic p={p} /></Link>
                    <div style={{ display: 'grid', gap: 6 }}>
                      <Link to={`/p/${p.id}`} className="line-name">{p.name}</Link>
                      <span className="line-sub">{p.content_amount}{p.storage !== 'normal' ? `・${p.storage === 'cool' ? '冷蔵' : '冷凍'}` : ''}</span>
                      {errFor(p.id) && <span className="allergy" style={{ fontSize: 13 }}>{errFor(p.id)}</span>}
                      <Qty value={c.qty} onChange={(v) => setQty(p.id, v)} max={Math.max(1, Math.min(99, p.stock))} />
                    </div>
                    <div className="line-right">
                      <span className="num">{yen((p.price ?? 0) * c.qty)}</span>
                      <button className="btn quiet small" onClick={() => { setQty(p.id, 0); say('カートから外しました') }}>外す</button>
                    </div>
                  </div>
                ))}
                {sq && (
                  <div className="shop-foot">
                    <span>送料 {sq.shipping == null ? 'お届け先を選ぶと出ます' : <b className="num">{yen(sq.shipping)}</b>}{sq.cool && sq.shipping != null ? '（クール便代を含む）' : ''}</span>
                    {sq.until_free > 0 && <span>このお店の商品をあと<b className="num">{yen(sq.until_free)}</b>買うと、送料が無料になります</span>}
                  </div>
                )}
              </section>
            )
          })}
        </div>

        <aside className="cart-sum">
          <div className="sec">
            <h2 style={{ fontSize: 16 }}>お届け先</h2>
            {!user ? (
              <>
                <p className="hint">注文にはログインが要ります。カートの中身はそのまま残ります。</p>
                <Link className="btn ink" to="/login?next=/cart">ログインする</Link>
              </>
            ) : adding || list.length === 0 ? (
              <AddressForm onSaved={(a) => { addrs.reload(); setAddrId(a.id); setAdding(false) }} onCancel={list.length ? () => setAdding(false) : null} compact />
            ) : (
              <>
                <select className="select" value={addrId} onChange={(e) => setAddrId(e.target.value)} aria-label="お届け先">
                  {list.map((a) => <option key={a.id} value={a.id}>{a.full_name}（{a.prefecture}{a.city}）</option>)}
                </select>
                {addr && <p className="hint">{addressLine(addr)}</p>}
                <button className="btn quiet small" style={{ justifySelf: 'start' }} onClick={() => setAdding(true)}>別のお届け先を足す</button>
              </>
            )}
          </div>
          <div className="sum-rows">
            <div><span>商品</span><span className="num">{yen(quote?.items_total)}</span></div>
            <div><span>送料</span><span className="num">{quote?.shipping_total == null ? '—' : yen(quote.shipping_total)}</span></div>
            <div className="sum-total"><span>合計（税込）</span><span className="num">{quote?.grand_total == null ? '—' : yen(quote.grand_total)}</span></div>
          </div>
          {quote?.errors?.length > 0 && <div className="msg err">{quote.errors.map((e) => e.message).join('\n')}</div>}
          {user && addr && (
            <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 14, lineHeight: 1.6, cursor: 'pointer' }}>
              <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} style={{ width: 20, height: 20, marginTop: 2, accentColor: '#1e201a' }} />
              <span><Link to="/docs/terms">利用規約</Link>と、各お店の<Link to="/docs/tokusho">特定商取引法にもとづく表示</Link>（返品の決まり）を確かめました</span>
            </label>
          )}
          <ErrorMsg error={err} />
          <button className="btn main wide" disabled={!ready || busy} onClick={pay}>{busy ? '支払いの画面を開いています' : '支払いへ進む'}</button>
          <p className="note">支払いは Stripe（カードの情報はこのいちばに残りません）。お店ごとに発送されます。</p>
        </aside>
      </div>
    </div>
  )
}
