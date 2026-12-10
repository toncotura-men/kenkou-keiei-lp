// 管理者：出店と商品の審査、手数料の設定
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api.js'
import { STORAGE, yen } from '../lib/constants.js'
import { useLoad, useStore } from '../lib/store.jsx'
import { ErrorMsg, Loading, NeedLogin } from '../components/ui.jsx'
import { contradictions } from '../components/ProductForm.jsx'
import { LegalTable } from './Shop.jsx'

export default function Admin() {
  const { user, profile, say } = useStore()
  const { data, error, loading, reload } = useLoad(() => (profile?.role === 'admin' ? api.adminQueue() : null), [profile?.role])
  const [rate, setRate] = useState('')

  if (user === undefined || (user && !profile)) return <div className="wrap"><Loading /></div>
  if (!user) return <div className="wrap page"><NeedLogin next="/admin" /></div>
  if (profile.role !== 'admin') return <div className="wrap empty"><p>この画面は管理者だけが使えます。</p></div>
  if (loading || (!data && !error)) return <div className="wrap"><Loading /></div>
  if (error) return <div className="wrap"><ErrorMsg error={error} onRetry={reload} /></div>

  const act = async (fn, text) => { try { await fn(); say(text); reload() } catch (x) { say(x.message) } }
  const reject = (p) => { const r = prompt('差し戻しの理由（出した人に見えます）'); if (r) act(() => api.decideProduct(p.id, 'rejected', r), '差し戻しました') }

  return (
    <div className="wrap page">
      <h1 style={{ fontSize: 'clamp(24px,5vw,32px)' }}>審査と設定</h1>

      <section className="sec">
        <h2>出店の申し込み <span className="num">{data.shops.length}</span>件</h2>
        {data.shops.length === 0 ? <p>待っている申し込みはありません。</p> : data.shops.map((s) => (
          <div key={s.id} className="panel">
            <h2>{s.name}（{s.prefecture}）</h2>
            {s.intro && <p>{s.intro}</p>}
            <LegalTable s={s} />
            <p className="hint">営業許可・届出の番号は、保健所や自治体の公開している一覧で確かめてから承認してください。</p>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn ink" onClick={() => act(() => api.decideShop(s.id, 'approved'), '承認しました')}>承認する</button>
              <button className="btn danger" onClick={() => act(() => api.decideShop(s.id, 'suspended'), '止めました')}>断る</button>
            </div>
          </div>
        ))}
      </section>

      <section className="sec">
        <h2>商品の審査 <span className="num">{data.products.length}</span>件</h2>
        {data.products.length === 0 ? <p>待っている商品はありません。</p> : data.products.map((p) => {
          const clash = contradictions(p.free_of, p.additives)
          return (
            <div key={p.id} className="panel">
              <div className="row-head"><h2>{p.name}</h2><span className="note">{p.shop_id ? `出品：${p.shops?.name}` : '会員の紹介投稿'}</span></div>
              <div className="grid2" style={{ alignItems: 'start' }}>
                <table className="spec">
                  <tbody>
                    <tr><th>原材料名</th><td>{p.ingredients}</td></tr>
                    <tr><th>添加物</th><td>{p.additives || '表示なし'}</td></tr>
                    <tr><th>不使用</th><td>{p.free_of.join('・') || 'なし'}</td></tr>
                    <tr><th>アレルギー</th><td>{p.allergens.join('・') || '表示なし'}</td></tr>
                    <tr><th>製造者</th><td>{p.maker}（{p.made_in}）</td></tr>
                    <tr><th>内容量・保存</th><td>{p.content_amount}・{STORAGE[p.storage]}</td></tr>
                    {p.shop_id && <tr><th>値段・在庫</th><td>{yen(p.price)}・{p.stock}個</td></tr>}
                  </tbody>
                </table>
                <div style={{ display: 'grid', gap: 8 }}>
                  {p.label_image && p.label_image !== 'demo' ? <a href={p.label_image} target="_blank" rel="noreferrer"><img src={p.label_image} alt="表示ラベル" style={{ borderRadius: 8, maxHeight: 360, objectFit: 'contain', background: '#eee' }} /></a>
                    : <p className="hint">表示ラベルの写真はありません。</p>}
                </div>
              </div>
              {clash.length > 0 && <div className="msg err">「不使用」の {clash.join('・')} が、添加物の欄に書かれています。</div>}
              <p className="hint">写真のラベルと入力が同じか、「不使用」がラベルや作り手の説明で確かめられるかを見てください。</p>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button className="btn ink" onClick={() => act(() => api.decideProduct(p.id, 'published'), '公開しました')}>公開する</button>
                <button className="btn danger" onClick={() => reject(p)}>差し戻す</button>
                <Link className="btn quiet" to={`/p/${p.id}`}>ページを見る</Link>
              </div>
            </div>
          )
        })}
      </section>

      <section className="panel" style={{ maxWidth: 560 }}>
        <h2>手数料</h2>
        <p>いま：売れた商品代金の <b className="num">{Math.round(data.settings.fee_rate * 1000) / 10}%</b></p>
        <form style={{ display: 'flex', gap: 8, alignItems: 'center' }} onSubmit={(e) => {
          e.preventDefault()
          const v = Number(rate)
          if (!(v >= 0 && v <= 50)) { say('0〜50の数字で入れてください'); return }
          act(() => api.saveFeeRate(v / 100), '手数料を変えました')
          setRate('')
        }}>
          <input className="input num" style={{ width: 120 }} type="number" step="0.1" value={rate} onChange={(e) => setRate(e.target.value)} placeholder="10" aria-label="手数料（%）" />
          <span>%</span>
          <button className="btn small">変える</button>
        </form>
        <p className="note">変えると、それ以降の注文から使われます。決済の会社 Stripe の手数料（カード 3.6%）は、この中から市場が払います。</p>
      </section>
    </div>
  )
}
