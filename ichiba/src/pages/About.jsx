// WANOBA について：ミッション・ビジョン・バリュー（2026-12-10 安部さん決定）
import { Link } from 'react-router-dom'
import { Ph } from '../components/ui.jsx'
import { Market } from '../components/Brand.jsx'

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
