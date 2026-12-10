// さがす画面：原材料と「使っていない添加物」で絞りこむ
import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api } from '../lib/api.js'
import { CATEGORIES, FREE_OF } from '../lib/constants.js'
import { useLoad } from '../lib/store.jsx'
import { ErrorMsg, Loading, Ph, ProductCard } from '../components/ui.jsx'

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
        <h1><Ph>原材料で、／食品を選ぶ。</Ph></h1>
        <p>国内の作り手がつくった食品を、原材料と「使っていない添加物」で探せます。表示ラベルの中身を、そのまま載せています。</p>
        <form className="hero-search" role="search" onSubmit={(e) => { e.preventDefault(); set('q', new FormData(e.currentTarget).get('q').trim()) }}>
          <input className="input" name="q" type="search" defaultValue={q} key={q} placeholder="商品名・原材料（例：大豆、てんさい糖）" aria-label="商品名・原材料でさがす" />
          <button className="btn ink" type="submit">さがす</button>
        </form>
      </section>

      <section className="filters" aria-label="絞りこみ">
        <div className="filter-row">
          <h2>使っていない添加物</h2>
          <div className="toggles">
            {FREE_OF.map((f) => (
              <button key={f} type="button" className="toggle" aria-pressed={freeOf.includes(f)} onClick={() => toggleFree(f)}>{f}</button>
            ))}
          </div>
        </div>
        <div className="filter-row">
          <h2>種類</h2>
          <div className="toggles">
            <button type="button" className="toggle" aria-pressed={!category} onClick={() => set('c', '')}>すべて</button>
            {CATEGORIES.map((c) => (
              <button key={c} type="button" className="toggle" aria-pressed={category === c} onClick={() => set('c', category === c ? '' : c)}>{c}</button>
            ))}
          </div>
        </div>
      </section>

      <div className="result-bar">
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', cursor: 'pointer' }}>
          <input type="checkbox" checked={buyable} onChange={(e) => set('b', e.target.checked ? '1' : '')} style={{ width: 20, height: 20, accentColor: '#1e201a' }} />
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
          <p>この条件に合う商品は、まだありません。</p>
          {filtered && <button className="btn" onClick={() => setSp({}, { replace: true })}>条件をはずす</button>}
        </div>
      ) : (
        <>
          {filtered && data && <p className="note" style={{ marginBottom: 16 }}><span className="num">{data.length}</span>件</p>}
          <div className="cards">{data?.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        </>
      )}
    </div>
  )
}
