// ログインの状態・カート・お気に入り・小さな知らせを、画面全体で共有する
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api } from './api.js'

const Ctx = createContext(null)
const CART_KEY = 'ichiba_cart_v1'

export function StoreProvider({ children }) {
  const [user, setUser] = useState(undefined) // undefined = 確認中
  const [profile, setProfile] = useState(null)
  const [cart, setCart] = useState(() => { try { return JSON.parse(localStorage.getItem(CART_KEY)) ?? [] } catch { return [] } })
  const [favs, setFavs] = useState(new Set())
  const [toast, setToast] = useState(null)
  const [bump, setBump] = useState(0)

  useEffect(() => {
    let alive = true
    api.session().then((u) => alive && setUser(u))
    const off = api.onAuth((u) => setUser(u))
    return () => { alive = false; off?.() }
  }, [])
  useEffect(() => {
    if (!user) { setProfile(null); setFavs(new Set()); return }
    api.profile().then(setProfile).catch(() => {})
    api.favoriteIds().then((ids) => setFavs(new Set(ids))).catch(() => {})
  }, [user])
  useEffect(() => { try { localStorage.setItem(CART_KEY, JSON.stringify(cart)) } catch { /* 保存できない端末 */ } }, [cart])

  const say = useCallback((text, link) => {
    setToast({ text, link, id: Date.now() })
  }, [])
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 3200); return () => clearTimeout(t) }, [toast])

  const addToCart = useCallback((product, qty) => {
    setCart((c) => {
      const i = c.findIndex((x) => x.product_id === product.id)
      const max = product.stock
      if (i >= 0) { const n = [...c]; n[i] = { ...n[i], qty: Math.min(max, Math.min(99, n[i].qty + qty)) }; return n }
      return [...c, { product_id: product.id, qty: Math.min(max, qty) }]
    })
    setBump((b) => b + 1)
  }, [])
  const setQty = useCallback((id, qty) => setCart((c) => (qty <= 0 ? c.filter((x) => x.product_id !== id) : c.map((x) => (x.product_id === id ? { ...x, qty: Math.min(99, qty) } : x)))), [])
  const clearCart = useCallback(() => setCart([]), [])

  const toggleFav = useCallback(async (id) => {
    const on = !favs.has(id)
    setFavs((s) => { const n = new Set(s); on ? n.add(id) : n.delete(id); return n })
    try { await api.toggleFavorite(id, on) } catch (e) {
      setFavs((s) => { const n = new Set(s); on ? n.delete(id) : n.add(id); return n })
      throw e
    }
    return on
  }, [favs])

  const count = cart.reduce((a, x) => a + x.qty, 0)
  const value = useMemo(() => ({ user, profile, cart, count, bump, addToCart, setQty, clearCart, favs, toggleFav, toast, say }),
    [user, profile, cart, count, bump, addToCart, setQty, clearCart, favs, toggleFav, toast, say])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const useStore = () => useContext(Ctx)

// データを読むための小さな道具（読み込み中・失敗・読み直し）
// 条件（deps）が変わった瞬間から「読み込み中」と扱い、前の条件のデータで画面を描かない
// keep: 絞りこみのように、新しい結果が来るまで前の結果を見せておく画面で使う
export function useLoad(fn, deps, { keep = false } = {}) {
  const key = JSON.stringify(deps)
  const [state, setState] = useState({ data: null, error: null, loading: true, key: null })
  const run = useCallback(() => {
    let alive = true
    setState((s) => ({ ...s, loading: true, error: null }))
    Promise.resolve().then(fn).then(
      (data) => alive && setState({ data, error: null, loading: false, key }),
      (e) => alive && setState({ data: null, error: e.message ?? String(e), loading: false, key }),
    )
    return () => { alive = false }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  useEffect(run, [run])
  const stale = state.key !== key
  return { data: stale && !keep ? null : state.data, error: stale ? null : state.error, loading: state.loading || stale, reload: run }
}
