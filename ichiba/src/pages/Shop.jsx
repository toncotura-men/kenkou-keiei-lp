// お店のページ：紹介・商品・送料・特定商取引法の表示
import { Link, useParams } from 'react-router-dom'
import { api } from '../lib/api.js'
import { ZONES, yen } from '../lib/constants.js'
import { useLoad } from '../lib/store.jsx'
import { ErrorMsg, Face, Loading, ProductCard } from '../components/ui.jsx'

export function LegalTable({ s }) {
  return (
    <table className="spec">
      <tbody>
        <tr><th>販売業者</th><td>{s.legal_name}</td></tr>
        <tr><th>運営の責任者</th><td>{s.legal_person}</td></tr>
        <tr><th>所在地</th><td>{s.legal_address}</td></tr>
        <tr><th>電話番号</th><td>{s.legal_phone}</td></tr>
        <tr><th>メール</th><td>{s.legal_email}</td></tr>
        <tr><th>営業の{s.license_kind}</th><td>{s.license_office} {s.license_number}</td></tr>
        <tr><th>販売価格</th><td>各商品のページに表示（税込）</td></tr>
        <tr><th>商品代金以外の費用</th><td>送料（下の表）。冷蔵・冷凍の商品はクール便代 {yen(s.cool_fee)}</td></tr>
        <tr><th>支払いの方法と時期</th><td>クレジットカード（Apple Pay・Google Pay を含む）。注文の時に支払い</td></tr>
        <tr><th>引き渡しの時期</th><td>{s.ship_days}</td></tr>
        <tr><th>返品・交換</th><td>{s.return_policy}</td></tr>
      </tbody>
    </table>
  )
}

export function RatesTable({ s, rates }) {
  return (
    <>
      <table className="spec">
        <tbody>
          {ZONES.map(([z, label]) => {
            const r = rates.find((x) => x.zone === z)
            return <tr key={z}><th>{label}</th><td className="num">{r ? yen(r.fee) : '発送していません'}</td></tr>
          })}
        </tbody>
      </table>
      <p className="note">
        {s.free_shipping_threshold ? <>このお店の商品を{yen(s.free_shipping_threshold)}以上買うと、送料が無料になります。</> : null}
        {s.cool_fee > 0 && <>冷蔵・冷凍の商品があるときは、クール便代{yen(s.cool_fee)}がかかります（送料が無料のときもかかります）。</>}
      </p>
    </>
  )
}

export default function Shop() {
  const { slug } = useParams()
  const { data: s, error, loading } = useLoad(() => api.shop(slug), [slug])
  if (loading) return <div className="wrap"><Loading /></div>
  if (error) return <div className="wrap"><ErrorMsg error={error} /></div>
  if (!s) return <div className="wrap empty"><p>このお店は見つかりませんでした。</p><Link className="btn" to="/">さがす画面へ</Link></div>
  return (
    <div className="wrap page">
      <div className={`shop-head${s.photo_url ? ' has-face' : ''}`}>
        <Face shop={s} size="l" />
        <div style={{ display: 'grid', gap: 10, alignContent: 'start' }}>
          <h1 style={{ fontSize: 'clamp(26px,5vw,36px)' }}>{s.name}</h1>
          <p className="pd-shop">{s.prefecture}{s.photo_name && <>　作り手　<span className="ph">{s.photo_name}</span></>}</p>
          {s.intro && <p>{s.intro}</p>}
        </div>
      </div>
      <section className="sec">
        <h2>商品</h2>
        {s.products.length ? <div className="items">{s.products.map((p) => <ProductCard key={p.id} p={p} />)}</div> : <p>いま出している商品はありません。</p>}
      </section>
      <div className="grid2" style={{ alignItems: 'start', gap: 32 }}>
        <section className="sec"><h2>送料</h2><RatesTable s={s} rates={s.rates} /></section>
        <section className="sec" id="tokusho"><h2>特定商取引法にもとづく表示</h2><LegalTable s={s} /></section>
      </div>
    </div>
  )
}
