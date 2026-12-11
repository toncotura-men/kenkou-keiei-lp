// さがす画面の下：みんなのリクエストの上位3件
import { Link } from 'react-router-dom'
import { api } from '../lib/api.js'
import { useLoad } from '../lib/store.jsx'
import { Ph, Phr } from './ui.jsx'

export function HomeRequests() {
  const { data } = useLoad(() => api.requests({ sort: 'wants', limit: 3 }), [])
  return (
    <section className="home-req" aria-labelledby="home-req-h">
      <h2 id="home-req-h"><Ph>見つからない食品は、／リクエストに。</Ph></h2>
      <p><Ph>欲しい食品を書くと、／同じ物を探している人と、／作り手の目にとまります。</Ph></p>
      {data?.length > 0 && (
        <ol className="home-req-list">
          {data.slice(0, 3).map((r) => (
            <li key={r.id}><Link to={`/r/${r.id}`}><Phr text={r.title} /></Link><span><span className="num">{r.wants}</span>人が欲しい</span></li>
          ))}
        </ol>
      )}
      <Link className="btn ink" to="/requests">リクエストを見る・書く</Link>
    </section>
  )
}
