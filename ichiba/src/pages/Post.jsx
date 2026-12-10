// 会員が、良かった国産の食品を紹介する
import { Link, useNavigate } from 'react-router-dom'
import { useStore } from '../lib/store.jsx'
import { Loading, NeedLogin, Ph } from '../components/ui.jsx'
import { WalkScene } from '../components/Brand.jsx'
import ProductForm from '../components/ProductForm.jsx'

export default function Post() {
  const { user, say } = useStore()
  const nav = useNavigate()
  if (user === undefined) return <div className="wrap"><Loading /></div>
  return (
    <div className="wrap page" style={{ maxWidth: 820 }}>
      <div className="intro">
        <WalkScene />
        <h1><Ph>良かった食品を、／みんなに紹介する。</Ph></h1>
        <p>スーパーやお店で買った国産の食品を、表示ラベルの写真と一緒に投稿できます。中身を確かめてから公開します。紹介した商品は、ここでは買えない「紹介のみ」として並びます。</p>
        <p className="note">作り手の方は、投稿ではなく<Link to="/sell">出店</Link>から出品してください。</p>
      </div>
      {!user ? <NeedLogin next="/post" text="投稿はログインすると使えます。" /> : (
        <div className="panel">
          <ProductForm mode="post" onSaved={() => { say('投稿しました。審査のあと公開します'); nav('/me/posts') }} />
        </div>
      )}
    </div>
  )
}
