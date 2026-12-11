import React, { lazy, Suspense, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Link, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import './styles.css'
import { StoreProvider, useStore } from './lib/store.jsx'
import { api, IS_DEMO } from './lib/api.js'
import { APP_NAME } from './lib/constants.js'
import { Logo } from './components/Brand.jsx'
import { Loading, Toast } from './components/ui.jsx'
import Home from './pages/Home.jsx'
import Product from './pages/Product.jsx'

const Shop = lazy(() => import('./pages/Shop.jsx'))
const Cart = lazy(() => import('./pages/Cart.jsx'))
const Login = lazy(() => import('./pages/Login.jsx'))
const Me = lazy(() => import('./pages/Me.jsx'))
const Order = lazy(() => import('./pages/Order.jsx'))
const Post = lazy(() => import('./pages/Post.jsx'))
const Sell = lazy(() => import('./pages/Sell.jsx'))
const Admin = lazy(() => import('./pages/Admin.jsx'))
const Docs = lazy(() => import('./pages/Docs.jsx'))
const About = lazy(() => import('./pages/About.jsx'))
const Requests = lazy(() => import('./pages/Requests.jsx'))
const RequestDetail = lazy(() => import('./pages/RequestDetail.jsx'))

function Header() {
  const { count, bump } = useStore()
  const nav = useNavigate()
  return (
    <header className="head">
      <div className="wrap head-in">
        <Link to="/" className="logo" aria-label={APP_NAME}><Logo /></Link>
        <form className="head-search" role="search" onSubmit={(e) => { e.preventDefault(); const q = new FormData(e.currentTarget).get('q'); nav(`/?q=${encodeURIComponent(q)}`) }}>
          <input className="input" name="q" type="search" placeholder="商品名・原材料でさがす" aria-label="さがす" style={{ minHeight: 42 }} />
        </form>
        <nav className="head-nav" aria-label="メニュー">
          <NavLink to="/" end>さがす</NavLink>
          <NavLink to="/requests">リクエスト</NavLink>
          <NavLink to="/post">投稿する</NavLink>
          <NavLink to="/sell">出店する</NavLink>
          <NavLink to="/me">マイページ</NavLink>
          <NavLink to="/cart" className="head-cart">カート<span key={bump} className={`num ${bump ? 'bump' : ''}`}>{count}</span></NavLink>
        </nav>
      </div>
    </header>
  )
}

function TabBar() {
  const { count, bump } = useStore()
  return (
    <nav className="tabbar" aria-label="メニュー">
      <NavLink to="/" end>さがす</NavLink>
      <NavLink to="/requests">リクエスト</NavLink>
      <NavLink to="/me/favorites">お気に入り</NavLink>
      <NavLink to="/cart">カート<span key={bump} className={`count ${bump ? 'bump' : ''}`}>{count}</span></NavLink>
      <NavLink to="/me" end>マイページ</NavLink>
    </nav>
  )
}

function Footer() {
  return (
    <footer className="foot">
      <div className="wrap foot-in">
        <nav aria-label="案内">
          <Link to="/about">WANOBA について</Link>
          <Link to="/requests">みんなのリクエスト</Link>
          <Link to="/docs/guide">表示の見方</Link>
          <Link to="/post">商品を投稿する</Link>
          <Link to="/sell">出店する</Link>
          <Link to="/docs/terms">利用規約</Link>
          <Link to="/docs/privacy">個人情報の扱い</Link>
          <Link to="/docs/tokusho">特定商取引法にもとづく表示</Link>
        </nav>
        <p>運営：株式会社HAKI pro</p>
      </div>
    </footer>
  )
}

function DemoBar() {
  if (!IS_DEMO) return null
  return (
    <div className="demo-bar">
      表示例のデータで動いています。お店・商品は本物ではなく、お金は動きません。
      <button onClick={() => { if (confirm('表示例のデータを最初の状態に戻しますか？')) { api.resetDemo(); localStorage.removeItem('ichiba_cart_v1'); location.hash = '#/'; location.reload() } }}>最初に戻す</button>
    </div>
  )
}

function ScrollTop() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return null
}

function App() {
  return (
    <>
      <DemoBar />
      <Header />
      <ScrollTop />
      <main>
        <Suspense fallback={<div className="wrap"><Loading /></div>}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/p/:id" element={<Product />} />
            <Route path="/s/:slug" element={<Shop />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/login" element={<Login />} />
            <Route path="/me" element={<Me />} />
            <Route path="/me/:tab" element={<Me />} />
            <Route path="/order/:id" element={<Order />} />
            <Route path="/post" element={<Post />} />
            <Route path="/sell" element={<Sell />} />
            <Route path="/sell/:tab" element={<Sell />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/docs/:name" element={<Docs />} />
            <Route path="/about" element={<About />} />
            <Route path="/requests" element={<Requests />} />
            <Route path="/r/:id" element={<RequestDetail />} />
            <Route path="*" element={<div className="wrap empty"><p>このページは見つかりませんでした。</p><Link className="btn" to="/">さがす画面へ</Link></div>} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
      <TabBar />
      <Toast />
    </>
  )
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <HashRouter>
      <StoreProvider>
        <App />
      </StoreProvider>
    </HashRouter>
  </React.StrictMode>,
)
