// さがす画面：原材料と「使っていない添加物」で絞りこむ
import { useMemo } from 'react'
import { HomeRequests } from '../components/HomeRequests.jsx'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../lib/api.js'
import { CATEGORIES, FREE_OF } from '../lib/constants.js'
import { useLoad } from '../lib/store.jsx'
import { ErrorMsg, Loading, Ph, ProductCard } from '../components/ui.jsx'
import { Logo, Market, WalkScene } from '../components/Brand.jsx'

export default function Home() {
  const [sp, setSp] = useSearchParams()
  const q = sp.get('q') ?? ''
  const category = sp.get('c') ?? ''
  const freeOf = useMemo(() => (sp.get('f') ? sp.get('f').split('|') : []), [sp])
  const buyable = sp.get('b') === '1'
  const sort = sp.get('o') ?? 'new'

  const set = (k, v) => {
    const n = new URLSearchParams(sp)
    if (v === '' || v == null || v === false) n.delete(k); else n.set(k, v)
    setSp(n, { replace: true })
  }
  const toggleFree = (f) => {
    const next = freeOf.includes(f) ? freeOf.filter((x) => x !== f) : [...freeOf, f]
    set('f', next.join('|'))
  }

  const { data, error, loading, reload } = useLoad(() => api.products({ q, category, freeOf, buyable, sort }), [q, category, freeOf.join('|'), buyable, sort], { keep: true })
  const filtered = q || category || freeOf.length || buyable

  return (
    <div className="wrap">
      <section className="hero">
        <div className="hero-text">
          <Logo className="big" />
          <h1 className="mission"><Ph>10年後の自分に、／胸を張れるものを。</Ph></h1>
          <p className="sub"><Ph>国産の食品を、／作り手から直接買える通販です。／原材料と、使っていない添加物から／探せます。</Ph></p>
          <Link className="why-link" to="/about">WANOBA をつくった理由</Link>
        </div>
        <Market />
        <form className="hero-search" role="search" onSubmit={(e) => { e.preventDefault(); set('q', new FormData(e.currentTarget).get('q').trim()) }}>
          <input className="input" name="q" type="search" defaultValue={q} key={q} placeholder="商品名・原材料" aria-label="商品名・原材料でさがす" />
          <button className="btn ink" type="submit">さがす</button>
        </form>
      </section>

      <section className="filters" aria-label="絞りこみ">
        <div className="filter-row">
          <h2>使っていない添加物</h2>
          <div className="toggles">
            <button type="button" className="toggle" aria-pressed={freeOf.length === FREE_OF.length} onClick={() => set('f', freeOf.length === FREE_OF.length ? '' : FREE_OF.join('|'))}>すべて</button>
            {FREE_OF.map((f) => (
              <button key={f} type="button" className="toggle" aria-pressed={freeOf.includes(f)} onClick={() => toggleFree(f)}>{f}</button>
            ))}
          </div>
        </div>
        <div className="filter-row">
          <h2>種類</h2>
          <div className="toggles kinds">
            <button type="button" className="toggle" aria-pressed={!category} onClick={() => set('c', '')}>すべて</button>
            {CATEGORIES.map((c) => (
              <button key={c} type="button" className="toggle" aria-pressed={category === c} onClick={() => set('c', category === c ? '' : c)}>{c}</button>
            ))}
          </div>
        </div>
      </section>

      <div className="result-bar">
        <span className="count"><span className="num">{data?.length ?? ''}</span>件</span>
        <label className="check">
          <input type="checkbox" checked={buyable} onChange={(e) => set('b', e.target.checked ? '1' : '')} />
          ここで買える物だけ
        </label>
        <select className="select" value={sort} onChange={(e) => set('o', e.target.value === 'new' ? '' : e.target.value)} aria-label="並べる順">
          <option value="new">新しい順</option>
          <option value="price">安い順</option>
        </select>
      </div>

      <ErrorMsg error={error} onRetry={reload} />
      {loading && !data ? <Loading /> : data && data.length === 0 ? (
        <div className="empty">
          <WalkScene />
          <p>この条件に合う商品は、まだありません。</p>
          {filtered && <button className="btn" onClick={() => setSp({}, { replace: true })}>条件をはずす</button>}
        </div>
      ) : (
        <>
          
          <div className="items">{data?.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        </>
      )}
      {!filtered && <HomeRequests />}
    </div>
  )
}
