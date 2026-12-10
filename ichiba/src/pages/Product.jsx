// 商品のページ：表示ラベルの中身を、食品表示と同じ並びで見せる
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../lib/api.js'
import { ALLERGENS_REQUIRED, PREF_NAMES, STORAGE, yen } from '../lib/constants.js'
import { useLoad, useStore } from '../lib/store.jsx'
import { ErrorMsg, Ingr, Loading, Qty, Face } from '../components/ui.jsx'

export default function Product() {
  const { id } = useParams()
  const { data: p, error, loading } = useLoad(() => api.product(id), [id])
  const { addToCart, say, favs, toggleFav, user } = useStore()
  const [qty, setQty] = useState(1)
  const [img, setImg] = useState(0)
  const [pref, setPref] = useState(() => localStorage.getItem('ichiba_pref') ?? '')
  const [est, setEst] = useState(null)
  // 別の商品へ移ったら、数量と写真を最初に戻す
  useEffect(() => { setQty(1); setImg(0) }, [id])

  useEffect(() => {
    if (!p?.shop_id || !pref) { setEst(null); return }
    localStorage.setItem('ichiba_pref', pref)
    api.quote([{ product_id: p.id, qty }], pref).then(setEst).catch(() => setEst(null))
  }, [p, pref, qty])

  if (loading) return <div className="wrap"><Loading /></div>
  if (error) return <div className="wrap"><ErrorMsg error={error} /></div>
  if (!p) return <div className="wrap empty"><p>この商品は見つかりませんでした。</p><Link className="btn" to="/">さがす画面へ</Link></div>

  const sellable = !!p.shop_id
  const soldOut = sellable && p.stock <= 0
  const fav = favs.has(p.id)
  const required = p.allergens.filter((a) => ALLERGENS_REQUIRED.includes(a))
  const recommended = p.allergens.filter((a) => !ALLERGENS_REQUIRED.includes(a))
  const shopEst = est?.shops?.[0]

  const onFav = async () => {
    if (!user) { say('お気に入りはログインすると使えます', { to: `/login?next=/p/${p.id}`, text: 'ログイン' }); return }
    try { const on = await toggleFav(p.id); say(on ? 'お気に入りに入れました' : 'お気に入りから外しました') } catch (e) { say(e.message) }
  }

  return (
    <div className="wrap">
      <article className={`pd${p.images?.length ? ' has-pic' : ''}`}>
        {p.images?.length > 0 && (
          <div className="pd-media">
            <div className="pd-pic"><img src={p.images[img]} alt={p.name} /></div>
            {p.images.length > 1 && (
              <div className="thumbs">
                {p.images.map((src, i) => (
                  <button key={src} aria-pressed={i === img} onClick={() => setImg(i)} aria-label={`写真${i + 1}`}><img src={src} alt="" /></button>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="pd-side">
          <div style={{ display: 'grid', gap: 8 }}>
            <h1>{p.name}</h1>
            <p className={`pd-shop${sellable && p.shops.photo_url ? ' with-face' : ''}`}>
              {sellable ? <>
                <Link to={`/s/${p.shops.slug}`} tabIndex={-1} aria-hidden="true"><Face shop={p.shops} size="s" /></Link>
                <span>販売　<Link to={`/s/${p.shops.slug}`}>{p.shops.name}</Link><span className="ph">（{p.shops.prefecture}）</span>{p.shops.photo_name && <><br />作り手　<span className="ph">{p.shops.photo_name}</span></>}</span>
              </> : <>製造　{p.maker}</>}
            </p>
          </div>

          {p.free_of?.length > 0 && (
            <div className="sec">
              <h2>使っていない添加物</h2>
              <p className="free-list">{p.free_of.map((f, i) => <span className="ph" key={f}>{f}{i < p.free_of.length - 1 ? '・' : ''}</span>)}</p>
              <p className="note">作り手が表示ラベルにもとづいて登録した内容です。</p>
            </div>
          )}

          {sellable ? (
            <div className="buy">
              <div className="pd-price"><span className="num">{yen(p.price)}</span><small>税込・送料は別</small></div>
              {soldOut ? <p className="allergy">売り切れです</p> : (
                <>
                  {p.stock <= 5 && <p className="allergy">残り{p.stock}個</p>}
                  <div className="buy-row">
                    <Qty value={qty} onChange={setQty} max={Math.min(99, p.stock)} />
                    <button className="btn main" onClick={() => { addToCart(p, qty); say('カートに入れました', { to: '/cart', text: 'カートを見る' }) }}>カートに入れる</button>
                  </div>
                </>
              )}
              <button className="btn quiet small" style={{ justifySelf: 'start' }} onClick={onFav}>{fav ? 'お気に入りから外す' : 'お気に入りに入れる'}</button>
              <div className="ship-est">
                <label style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                  <span>送料の目安</span>
                  <select className="select" value={pref} onChange={(e) => setPref(e.target.value)}>
                    <option value="">お届け先を選ぶ</option>
                    {PREF_NAMES.map((n) => <option key={n}>{n}</option>)}
                  </select>
                </label>
                {pref && shopEst && (
                  <span>{pref}まで <b className="num">{yen(shopEst.shipping)}</b>{shopEst.cool ? '（クール便代を含む）' : ''}
                    {shopEst.until_free > 0 && <>。このお店の商品をあと<b className="num">{yen(shopEst.until_free)}</b>買うと送料が無料</>}
                  </span>
                )}
                {pref && est?.errors?.length > 0 && <span className="allergy">{est.errors[0].message}</span>}
              </div>
            </div>
          ) : (
            <div className="buy">
              <p><b>紹介のみ</b>：この商品は、会員の方が「良かった」と投稿したものです。ここでは買えません。</p>
              <button className="btn" style={{ justifySelf: 'start' }} onClick={onFav}>{fav ? 'お気に入りから外す' : 'お気に入りに入れる'}</button>
            </div>
          )}

          {p.description && <p>{p.description}</p>}

        </div>

        <div className="sec label-sec">
          <h2>表示ラベル</h2>
          <table className="spec">
            <tbody>
              <tr><th>名称</th><td>{p.name}</td></tr>
              <tr><th>原材料名</th><td><Ingr text={p.ingredients} /></td></tr>
              <tr><th>添加物</th><td>{p.additives?.trim() ? <Ingr text={p.additives} /> : '表示なし'}</td></tr>
              {p.origin && <tr><th>原料の産地</th><td>{p.origin}</td></tr>}
              <tr><th>内容量</th><td>{p.content_amount}</td></tr>
              {p.best_before && <tr><th>賞味期限</th><td>{p.best_before}</td></tr>}
              <tr><th>保存方法</th><td>{STORAGE[p.storage]}</td></tr>
              <tr><th>製造者</th><td><span className="ph">{p.maker}</span><span className="ph">（{p.made_in}）</span></td></tr>
              <tr><th>アレルギー</th><td>
                {p.allergens.length === 0 ? '表示なし' : <>
                  {required.length > 0 && <span className="allergy">{required.join('・')}</span>}
                  {required.length > 0 && recommended.length > 0 && '・'}
                  {recommended.join('・')}
                </>}
              </td></tr>
            </tbody>
          </table>
          <p className="note">アレルギーのある方は、届いた商品の表示も必ず確かめてください。</p>
        </div>
      </article>
    </div>
  )
}
