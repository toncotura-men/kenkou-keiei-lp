// WANOBA について：ミッション・ビジョン・バリュー（2026-12-10 安部さん決定）
import { Link } from 'react-router-dom'
import { Ph } from '../components/ui.jsx'
import { Market } from '../components/Brand.jsx'

// WANOBA をつくった理由（2026-12-10 安部さん指示「便利になったが故に失われていくもの。訴えかけるように」）
// 数字・「安全」の言い切り・不安をあおる言い方は使わない
const STORY = [
  'いつでも、どこでも、／手ごろな値段で／食べ物が手に入る。／日本の食卓は、／この数十年で／とても便利になりました。',
  'その一方で、／手に取った食べ物が／誰の手で、どこで、／どうやって作られたのかは、／見えにくくなりました。／袋の裏の小さな文字を／読まないまま、／買い物を済ませる日も／増えています。',
  '長く日持ちさせるため、／安く大量に作るために／重ねられてきた工夫を、／悪いと言うつもりは／ありません。／ただ、何が入っているかを／知らないまま／選び続けることには、／どこか不安が残ります。',
  '見えなくなったのは、／食べ物の中身だけでは／ありません。／昔ながらの作り方を守る／作り手は、／値段の競争の中で／続けることが／難しくなっています。／食べる人との距離が遠いほど、／手間をかける理由が／伝わらないからです。',
  '今日食べたものが、／10年後の体をつくります。／だからこそ、／選ぶ人が自分の目で／確かめられる場所が／必要だと考えました。',
  'WANOBA では、／作り手が自分の名前で、／原材料と、／使っていない添加物を／示して販売します。／食べる人は、／その表示を見比べて、／納得して選べます。',
]

const VALUES = [
  ['正直であること。', '表示を偽らず、都合の悪いことも伏せない。'],
  ['作り手に敬意を。', '名前と仕事を前に出し、正当な対価で取引する。'],
  ['食べる人の目線で。', '自分で比べて、納得して選べる場をつくる。'],
  ['10年先を基準に。', '目先の売上より、続いていく関係を選ぶ。'],
]

export default function About() {
  return (
    <div className="wrap page about">
      <header className="about-head">
        <h1><Ph>10年後の自分に、／胸を張れるものを。</Ph></h1>
        <p><Ph>WANOBA は、国産の食品を／作り手から直接買える通販です。</Ph></p>
      </header>
      <Market />

      <section className="story" aria-labelledby="story-h">
        <h2 id="story-h"><Ph>便利になった食卓で、／見えなくなったもの。</Ph></h2>
        {STORY.map((t, i) => <p key={i}><Ph>{t}</Ph></p>)}
        <p className="story-end"><Ph>便利さを／手放す必要は／ありません。／少しだけ立ち止まって、／袋の裏を読み、／作った人を知る。／その小さな手間が、／作り手を支え、／10年後の自分を／支えると信じています。</Ph></p>
      </section>

      <section className="mvv">
        <h2>ミッション</h2>
        <p className="mvv-say"><Ph>「食べる」を通して、／作る人と食べる人が／信じ合える社会を作る。</Ph></p>
      </section>
      <section className="mvv">
        <h2>ビジョン</h2>
        <p className="mvv-say"><Ph>食卓の向こうに、／作り手が見える未来。</Ph></p>
      </section>
      <section className="mvv">
        <h2>バリュー</h2>
        <dl className="values">
          {VALUES.map(([t, d]) => (
            <div key={t}><dt>{t}</dt><dd><Ph>{d.replace('、', '、／')}</Ph></dd></div>
          ))}
        </dl>
      </section>

      <div className="about-foot">
        <Link className="btn main" to="/">商品をさがす</Link>
        <Link className="btn" to="/sell">出店する</Link>
      </div>
    </div>
  )
}
