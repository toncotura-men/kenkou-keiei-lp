// 注文の中身：お店ごとの発送の状態・問い合わせ番号
import { useEffect } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { api } from '../lib/api.js'
import { STORAGE, trackingUrl, yen } from '../lib/constants.js'
import { useLoad, useStore } from '../lib/store.jsx'
import { ErrorMsg, fmtDate, Loading, NeedLogin, ORDER_STATE } from '../components/ui.jsx'
import { addressLine } from './Me.jsx'

export default function Order() {
  const { id } = useParams()
  const [sp] = useSearchParams()
  const justPaid = sp.get('paid') === '1'
  const { user, clearCart } = useStore()
  const { data: o, error, loading, reload } = useLoad(() => (user ? api.order(id) : null), [id, user?.id])

  useEffect(() => { if (justPaid) clearCart() }, [justPaid, clearCart])
  // 支払いの直後は、Stripe からの知らせが届くまで数秒「支払い待ち」のことがある
  useEffect(() => {
    if (!o || o.status !== 'pending') return
    const t = setTimeout(reload, 2500)
    return () => clearTimeout(t)
  }, [o, reload])

  if (user === undefined || loading) return <div className="wrap"><Loading /></div>
  if (!user) return <div className="wrap page"><NeedLogin next={`/order/${id}`} /></div>
  if (error) return <div className="wrap"><ErrorMsg error={error} /></div>
  if (!o) return <div className="wrap empty"><p>この注文は見つかりませんでした。</p></div>

  return (
    <div className="wrap page" style={{ maxWidth: 820 }}>
      {justPaid && o.status === 'paid' && <div className="msg ok rise">ご注文ありがとうございます。お店ごとに発送します。発送されると、ここに問い合わせ番号が出ます。</div>}
      {o.status === 'pending' && <div className="msg">支払いを確かめています。少しお待ちください。</div>}
      <div style={{ display: 'grid', gap: 6 }}>
        <h1 style={{ fontSize: 'clamp(24px,5vw,30px)' }}>注文 {o.number}</h1>
        <p className="note">{fmtDate(o.paid_at ?? o.created_at)}</p>
      </div>

      {o.order_shops.map((s) => {
        const url = trackingUrl(s.carrier, s.tracking_number)
        return (
          <section key={s.id} className="shop-block">
            <h2 style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <Link to={`/s/${s.shops?.slug}`} style={{ textDecoration: 'none' }}>{s.shops?.name}</Link>
              <span className={`state ${s.status}`}>{ORDER_STATE[s.status]}</span>
            </h2>
            {s.order_items.map((i) => (
              <div key={i.id} className="row-head" style={{ padding: '10px 0', borderBottom: '1px solid var(--line)' }}>
                <span>{i.name}{i.storage !== 'normal' ? `（${STORAGE[i.storage]}）` : ''} × <span className="num">{i.qty}</span></span>
                <span className="num">{yen(i.price * i.qty)}</span>
              </div>
            ))}
            <div className="shop-foot">
              <span>送料 <span className="num">{yen(s.shipping)}</span></span>
              {s.status === 'shipped' && (
                <span>{fmtDate(s.shipped_at)}に発送　{s.carrier ?? ''} {s.tracking_number && (url ? <a href={url} target="_blank" rel="noreferrer">問い合わせ番号 {s.tracking_number}</a> : <>問い合わせ番号 {s.tracking_number}</>)}</span>
              )}
              {s.status === 'cancelled' && <span>この分は取り消して、カードへ返金しました。{s.cancel_reason ? `理由：${s.cancel_reason}` : ''}</span>}
              {s.shops?.legal_email && <span className="note">このお店への問い合わせ：{s.shops.legal_email}</span>}
            </div>
          </section>
        )
      })}

      <div className="sum-rows">
        <div><span>商品</span><span className="num">{yen(o.items_total)}</span></div>
        <div><span>送料</span><span className="num">{yen(o.shipping_total)}</span></div>
        <div className="sum-total"><span>合計（税込）</span><span className="num">{yen(o.grand_total)}</span></div>
      </div>
      <section className="sec"><h2>お届け先</h2><p>{addressLine(o.ship_to)}</p></section>
      <Link className="btn" to="/me/orders" style={{ justifySelf: 'start' }}>注文の一覧へ</Link>
    </div>
  )
}
