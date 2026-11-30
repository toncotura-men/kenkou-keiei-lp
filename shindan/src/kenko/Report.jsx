import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { analyze, RISKS, HABITS, WORK, LIFE, NATIONAL, NATIONAL_SEX, LEVEL_LABEL, STAGE, MIN_GROUP } from './analyze.js'
import { PAINS } from './questions.js'
import './report.css'
import { LOGO, LOGO_WHITE } from './site.js'

const STAGE_COLORS = { 5: '#2d4a7a', 4: '#8aa3c9', 3: '#ecd9c4', 2: '#eea476', 1: '#d9480f' }
const LEVEL_COLORS = { low: '#2d4a7a', mid: '#eea476', high: '#d9480f' }
const pc = x => (x == null ? '—' : `${Math.round(x * 100)}%`)
const man = yen => (yen == null ? '—' : yen >= 1e8 ? `${(yen / 1e8).toFixed(1)}億` : `${Math.round(yen / 1e4).toLocaleString()}万`)
const f1 = x => (x == null ? '—' : x.toFixed(1))
const fmtD = d => { if (!d) return ''; const [y, m, dd] = String(d).slice(0, 10).split('-'); return `${y}年${+m}月${+dd}日` }

export default function Report({ camp, responses, prev, onBack, extra }) {
  const R = analyze(responses, camp)
  const P = prev ? analyze(prev.responses, prev.camp) : null
  const pages = buildPages(camp, R, P, prev?.camp)
  const total = pages.length
  return (
    <>
      <div className="rp-bar">
        {onBack && <button className="btn btn-sub" onClick={onBack}>もどる</button>}
        <span className="t">{camp.company_name} 御中　報告書（{R.n}人の回答）</span>
        <span style={{ display: 'flex', gap: 8 }}>{extra}<button className="btn btn-main" onClick={() => window.print()}>PDF で保存・印刷</button></span>
      </div>
      <Fit>
        {pages.map((p, i) => (
          <section className={'page' + (i === 0 ? ' cover' : '')} key={i}>
            {i > 0 && p.title && <h2>{p.title}</h2>}
            {p.sub && <p className="sub">{p.sub}</p>}
            <div className="body">{p.body}</div>
            {i > 0 && <img className="pg-logo" src={LOGO} alt="HAKI pro" />}
            {i > 0 && <div className="foot"><span>{camp.company_name}　健康と働き方の診断　第{camp.round || 1}回</span><span>{i + 1} / {total}</span></div>}
          </section>
        ))}
      </Fit>
    </>
  )
}

// 画面の幅に合わせて A4 のページを縮める
function Fit({ children }) {
  const ref = useRef(null)
  const [s, setS] = useState(1)
  const [h, setH] = useState(0)
  useLayoutEffect(() => {
    const f = () => { const w = 297 * 96 / 25.4; setS(Math.min(1, (window.innerWidth - 24) / w)); setH(ref.current?.scrollHeight || 0) }
    f(); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f)
  }, [])
  useEffect(() => { setH(ref.current?.scrollHeight || 0) }, [children])
  const w = 297 * 96 / 25.4
  return (
    <div className="rp-wrap">
      <div className="rp-fit" style={{ width: w * s, height: h ? h * s : undefined, margin: '0 auto' }}>
        <div className="rp-pages" ref={ref} style={{ transform: `scale(${s})` }}>{children}</div>
      </div>
    </div>
  )
}

function buildPages(camp, R, P, prevCamp) {
  const A = R.all
  const pages = []
  const rr = camp.target_count ? R.n / camp.target_count : null

  pages.push({ body: (
    <>
      <div className="co">{camp.company_name}　御中</div>
      <h1>健康と働き方の診断<br />報告書</h1>
      <div className="line" />
      <div className="meta">
        回答期間　{fmtD(camp.start_date)} 〜 {fmtD(camp.end_date)}<br />
        回答　{R.n}人（対象 {camp.target_count}人・回答率 {pc(rr)}）<br />
        第{camp.round || 1}回
      </div>
      <img className="brand" src={LOGO_WHITE} alt="HAKI pro" />
    </>
  ) })

  pages.push({ title: '御社は、社員の不調で年にいくら失っているか', sub: '体調不良で休んだ分と、出社していても調子が悪く仕事がはかどらない分を、回答から見積もりました。', body: (
    <div className="cols" style={{ gridTemplateColumns: '1.05fr 1fr' }}>
      <div>
        <div className="box ac"><div className="lbl">見積もった損失（1年）</div>
          <div className="kpi accent">{man(A.totalCost)}<small>円</small></div></div>
        <div className="cols" style={{ marginTop: '6mm', gap: '6mm' }}>
          <div className="box"><div className="lbl">出社しても、はかどらない分</div><div className="kpi" style={{ fontSize: '22pt' }}>{man(A.presCost)}<small>円</small></div></div>
          <div className="box"><div className="lbl">体調不良で休んだ分</div><div className="kpi" style={{ fontSize: '22pt' }}>{man(A.absentCost)}<small>円</small></div></div>
        </div>
        <div className="box" style={{ marginTop: '6mm' }}>
          <div className="lbl">中・高リスクの社員の3人に1人が低リスクに移れば</div>
          <div className="kpi good" style={{ fontSize: '24pt' }}>年 {man(A.saving)}<small>円 取り戻せる見込み</small></div>
        </div>
      </div>
      <div>
        <div className="lbl" style={{ marginBottom: '2mm' }}>健康リスクの数で分けた社員の割合</div>
        <LevelBar c={A.levelCount} n={R.n} />
        <div className="lbl" style={{ margin: '7mm 0 2mm' }}>最初にやるべき3つ</div>
        {R.actions.map((x, i) => (
          <div key={x.id} style={{ display: 'grid', gridTemplateColumns: '9mm 1fr', gap: '2mm', margin: '0 0 3mm', alignItems: 'baseline' }}>
            <span className="accent" style={{ fontWeight: 800, fontSize: '16pt' }}>{i + 1}</span>
            <span><b style={{ fontSize: '11.5pt' }}>{x.title}</b><br /><span className="note">{x.why}</span></span>
          </div>
        ))}
      </div>
    </div>
  ) })

  pages.push({ title: '社員は、会社に大切にされていると感じているか', sub: '会社の思いが社員に届いているかを最初に確かめます。届いていないと、どんな取り組みも「やらされている」と受け取られます。', body: (
    <>
      <Legend items={[['とてもそう思う', '#2d4a7a'], ['そう思う', '#8aa3c9'], ['どちらとも言えない', '#ecd9c4'], ['そう思わない', '#eea476'], ['まったくそう思わない', '#d9480f']]} />
      <Stack rows={[['会社は社員を大切にしている', 'c_care'], ['社長や上の人は、健康づくりに力を入れている', 'c_mgmt']].map(([t, k]) => ({ t, k }))} R={R} scale={[5, 4, 3, 2, 1]} colors={[ '#2d4a7a', '#8aa3c9', '#ecd9c4', '#eea476', '#d9480f']} />
      <div style={{ height: '6mm' }} />
      <Legend items={[['満足', '#2d4a7a'], ['まあ満足', '#8aa3c9'], ['やや不満', '#eea476'], ['不満', '#d9480f'], ['取り組みがあるか知らない', '#cfcac0']]} />
      <DistBar label="会社の健康の取り組みに満足している" d={R.dists.c_satis} order={[4, 3, 2, 1, 0]} colors={['#2d4a7a', '#8aa3c9', '#eea476', '#d9480f', '#cfcac0']} />
      <p className="note" style={{ marginTop: '6mm' }}>「取り組みがあるか知らない」が多いときは、中身より先に「伝え方」を直すと満足が上がります。</p>
    </>
  ) })

  pages.push({ title: '健康のために動いている社員は、どれくらいいるか', sub: '7つの習慣について「もう続けている」から「始めるつもりはない」までの段階で聞きました。オレンジが多い習慣ほど、手をつける余地があります。', body: (
    <>
      <Legend items={STAGE.map(s => [s.s, STAGE_COLORS[s.v]])} />
      {HABITS.map(h => {
        const d = A.habits[h.key]
        return <div className="sb-row" key={h.key}><span className="t">{h.label}</span>
          <Bar parts={[5, 4, 3, 2, 1].map(v => ({ v: d.n ? d.counts[v] / d.n : 0, c: STAGE_COLORS[v], light: v === 3 || v === 4 }))} />
          <span className="r" title="まだ始めていない人">{pc(d.notYet)}</span></div>
      })}
      <p className="note">右の数字は「まだ始めていない人」（すぐ始めたい・いつか・つもりはない）の割合。たばこは吸う人とやめた人、お酒は飲む人だけで数えています。</p>
    </>
  ) })

  pages.push({ title: '社員の健康リスクは、どこにあるか', sub: '働く人の調子に強く関わる9つのリスクです。点線は国の調査の数字。点線より右に伸びているものが、御社の弱いところです。', body: (
    <>
      {RISKS.map(r => {
        const v = A.riskRates[r.key], nat = NATIONAL[r.key]?.rate
        return <div className="hb-row" key={r.key}><span>{r.label}</span>
          <div className="hb"><b className={nat != null && v > nat ? 'warn' : ''} style={{ width: `${(v || 0) * 100}%` }} />{nat != null && <em style={{ left: `${nat * 100}%` }} />}</div>
          <span className="v">{pc(v)}</span><span className="n">{nat != null ? `全国 ${pc(nat)}` : ''}</span></div>
      })}
      <p className="note">出典：{[...new Set(Object.values(NATIONAL).map(x => x.src))].join('／')}。運動の習慣は「1回30分以上の運動を週2回以上」、お酒は「生活習慣病のリスクを高める量」（国民健康・栄養調査の決め方）で数えています。</p>
    </>
  ) })

  pages.push({ title: 'リスクの多い社員ほど、仕事ははかどっていないか', sub: '9つのリスクのうち当てはまる数で3つに分け、「体調が万全のときを100点として、この4週間の仕事は何点か」を比べました。', body: (
    <div className="cols">
      <div>
        <div className="lbl" style={{ marginBottom: '3mm' }}>社員の割合</div>
        <LevelBar c={A.levelCount} n={R.n} />
        <p className="note" style={{ marginTop: '4mm' }}>低リスクの社員が半分以上いるのが望ましい状態です。</p>
      </div>
      <div>
        <div className="lbl" style={{ marginBottom: '3mm' }}>仕事の出来が下がっている割合（平均）</div>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8mm', height: '70mm' }}>
          {['low', 'mid', 'high'].map(l => {
            const v = A.presBy[l]
            return <div key={l} style={{ flex: 1, textAlign: 'center' }}>
              <div style={{ fontWeight: 800, fontSize: '16pt' }}>{v == null ? '—' : `−${Math.round(v * 100)}%`}</div>
              <div style={{ height: `${Math.min(1, (v || 0) / 0.45) * 50}mm`, background: LEVEL_COLORS[l], borderRadius: '3px 3px 0 0', marginTop: '2mm' }} />
              <div style={{ fontSize: '9.5pt', marginTop: '2mm' }}>{LEVEL_LABEL[l].replace(/（.*/, '')}<br /><span className="note">{A.levelCount[l]}人</span></div>
            </div>
          })}
        </div>
        <p style={{ fontSize: '11pt', marginTop: '6mm' }}>リスクを減らせば、仕事の出来はもどります。中・高リスクの3人に1人が低リスク並みになると、<b className="good">年 {man(A.saving)}円</b> 分の働きが取り戻せる見込みです。</p>
      </div>
    </div>
  ) })

  pages.push({ title: '体調不良の損失は、どう計算したか', sub: '健康にかかるお金は、病院代より「出社しても力が出ない分」のほうがずっと大きいことが、これまでの研究で分かっています。', body: (
    <div className="cols">
      <div className="box">
        <div className="lbl">出社しても、はかどらない分</div>
        <div className="kpi accent">{man(A.presCost)}<small>円／年</small></div>
        <p style={{ fontSize: '11pt', lineHeight: 2 }}>
          仕事の出来が下がっている割合（平均） <b>{A.presAll == null ? '—' : `${(A.presAll * 100).toFixed(1)}%`}</b><br />
          × 1人あたりの年収 <b>{man(camp.annual_salary)}円</b><br />
          × 社員数 <b>{camp.target_count}人</b>
        </p>
      </div>
      <div className="box">
        <div className="lbl">体調不良で休んだ分</div>
        <div className="kpi">{man(A.absentCost)}<small>円／年</small></div>
        <p style={{ fontSize: '11pt', lineHeight: 2 }}>
          病気・けがで休んだ日（1年・平均） <b>{f1(A.absentDays)}日</b><br />
          × 1日あたりの給与 <b>{(camp.daily_wage || 0).toLocaleString()}円</b><br />
          × 社員数 <b>{camp.target_count}人</b>
        </p>
      </div>
      <p className="note" style={{ gridColumn: '1 / -1' }}>年収・1日あたりの給与は、御社の数字が分からないときは国の調査（民間給与実態統計調査 令和5年分の平均給与 460万円、1年の出勤日を245日として1日 18,800円）を使います。回答した人の平均を社員全員に当てはめた推計です。</p>
    </div>
  ) })

  const painList = PAINS.map(p => ({ p, v: A.painRate[p] })).filter(x => x.v > 0).sort((a, b) => b.v - a.v).slice(0, 8)
  pages.push({ title: '体の痛みが、仕事をじゃましていないか', sub: '肩こり・腰痛・目の疲れは、休むほどではなくても仕事の出来を下げます。HAKI pro が運動で一番力になれるところです。', body: (
    <div className="cols">
      <div>
        <div className="lbl" style={{ marginBottom: '3mm' }}>この1か月、仕事に差し支えた症状</div>
        {painList.map(x => <div className="hb-row" key={x.p} style={{ gridTemplateColumns: '42mm 1fr 14mm' }}><span>{x.p}</span>
          <div className="hb"><b className="warn" style={{ width: `${x.v * 100}%` }} /></div><span className="v">{pc(x.v)}</span></div>)}
      </div>
      <div>
        <div className="lbl" style={{ marginBottom: '3mm' }}>仕事の日に座っている時間</div>
        <DistBar label="" d={R.dists.sit} order={[1, 2, 3, 4]} colors={['#2d4a7a', '#8aa3c9', '#eea476', '#d9480f']} wide />
        <Legend items={[['3時間より短い', '#2d4a7a'], ['3〜6時間', '#8aa3c9'], ['6〜9時間', '#eea476'], ['9時間以上', '#d9480f']]} />
        <div className="lbl" style={{ margin: '6mm 0 2mm' }}>一番響いている症状ごとの、仕事の出来の下がり方</div>
        <table className="tb"><thead><tr><th>症状</th><th>人数</th><th>出来の下がり</th></tr></thead><tbody>
          {Object.entries(A.painMainPres).filter(([, v]) => v).sort((a, b) => b[1].pres - a[1].pres).map(([p, v]) =>
            <tr key={p}><td>{p}</td><td>{v.n}人</td><td className={v.pres > (A.presAll || 0) ? 'hot' : ''}>−{Math.round(v.pres * 100)}%</td></tr>)}
          <tr><td>回答者全体</td><td>{R.n}人</td><td>−{Math.round((A.presAll || 0) * 100)}%</td></tr>
        </tbody></table>
      </div>
    </div>
  ) })


  const natLine = k => `全国 男性 ${pc(NATIONAL_SEX[k].m)}・女性 ${pc(NATIONAL_SEX[k].f)}`
  pages.push({ title: '社員の体は、毎日の仕事に耐えられる状態か', sub: '肥満と体力の低さは、生活習慣病と仕事の出来の両方に関わります。HAKI pro の測定と運動プログラムで、数字を動かせるところです。', body: (
    <div className="cols">
      <div>
        <div className="cols" style={{ gap: '6mm' }}>
          <div className="box ac"><div className="lbl">肥満（BMI25以上）</div><div className="kpi accent">{pc(A.obese)}</div><div className="note">{natLine('obese')}</div></div>
          <div className="box"><div className="lbl">やせ（BMI18.5未満）</div><div className="kpi">{pc(A.thin)}</div><div className="note">身長・体重を答えた {A.bmiN}人</div></div>
        </div>
        <div className="lbl" style={{ margin: '8mm 0 3mm' }}>1日に歩く時間</div>
        <DistBar label="" d={R.dists.walk} order={[1, 2, 3, 4]} colors={['#d9480f', '#eea476', '#8aa3c9', '#2d4a7a']} wide />
        <Legend items={[['30分より短い', '#d9480f'], ['30分〜1時間', '#eea476'], ['1時間〜1時間半', '#8aa3c9'], ['1時間半以上', '#2d4a7a']]} />
      </div>
      <div>
        <div className="lbl" style={{ marginBottom: '3mm' }}>体力の自信と、日々の動き</div>
        <Rate label="同じ年代より体力に自信がない" v={A.fitLow} />
        <Rate label="階段で3階まで上ると息が切れる" v={A.stairs} />
        <Rate label="1日に歩く時間が30分より短い" v={A.walkShort} />
        <Rate label="運動の習慣がない" v={A.riskRates.noExercise} />
        <Rate label="仕事の日に6時間以上座っている" v={A.sitLong} />
        <p className="note" style={{ marginTop: '4mm' }}>全国の肥満の数字の出典：{NATIONAL_SEX.src}。</p>
      </div>
    </div>
  ) })

  pages.push({ title: '健康診断の結果は、治療につながっているか', sub: '健康診断は受けて終わりではありません。「再検査」と言われたまま放っておく人を減らすことが、大きな病気と長い休みを防ぐ一番の近道です。', body: (
    <div className="cols">
      <div>
        <div className="cols" style={{ gap: '6mm' }}>
          <div className="box"><div className="lbl">この1年で健康診断を受けていない</div><div className="kpi">{pc(A.chkNot)}</div></div>
          <div className="box ac"><div className="lbl">再検査・治療と言われて、病院に行っていない</div><div className="kpi accent">{pc(A.chkNoFollow)}</div><div className="note">再検査・治療と言われた {A.flaggedN}人のうち</div></div>
        </div>
        <div className="lbl" style={{ margin: '8mm 0 3mm' }}>そのあと、病院で検査や治療を受けたか</div>
        <DistBar label="" d={R.dists.chk_follow} order={[2, 1, 0]} colors={['#2d4a7a', '#eea476', '#d9480f']} wide />
        <Legend items={[['受けた', '#2d4a7a'], ['これから受ける', '#eea476'], ['受けていない', '#d9480f']]} />
        <Rate label="この1年で歯の検診を受けていない" v={A.dentalNo} />
      </div>
      <div>
        <div className="lbl" style={{ marginBottom: '3mm' }}>再検査・治療が必要と言われたもの（健康診断を受けた人のうち）</div>
        <Ranks d={R.dists.chk_flag} base={Math.max(1, Math.round(R.n * (1 - (A.chkNot || 0))))} max={6} skip={['none', 'unknown']} />
      </div>
    </div>
  ) })

  pages.push({ title: '働き方が、睡眠と体を削っていないか', sub: '長い残業は睡眠を削り、睡眠不足は翌日の仕事の出来を下げます。食べ方の乱れも、ここから始まります。', body: (
    <div className="cols">
      <div>
        <div className="lbl" style={{ marginBottom: '3mm' }}>先月の残業（休日の出勤を含む）</div>
        <DistBar label="" d={R.dists.overtime} order={[0, 1, 2, 3, 4, 5]} colors={['#2d4a7a', '#5f7aa8', '#8aa3c9', '#ecd9c4', '#eea476', '#d9480f']} wide />
        <Legend items={[['ほとんどない', '#2d4a7a'], ['10時間未満', '#5f7aa8'], ['10〜20', '#8aa3c9'], ['20〜45', '#ecd9c4'], ['45〜80', '#eea476'], ['80時間以上', '#d9480f']]} />
        <div className="lbl" style={{ margin: '5mm 0 3mm' }}>ふだんの睡眠時間</div>
        <DistBar label="" d={R.dists.sleep_h} order={[1, 2, 3, 4, 5]} colors={['#d9480f', '#eea476', '#ecd9c4', '#8aa3c9', '#2d4a7a']} wide />
        <Legend items={[['5時間未満', '#d9480f'], ['5〜6', '#eea476'], ['6〜7', '#ecd9c4'], ['7〜8', '#8aa3c9'], ['8時間以上', '#2d4a7a']]} />
        <p className="note">睡眠6時間未満：御社 {pc(A.sleepShort)}（{natLine('sleepShort')}）</p>
      </div>
      <div>
        <Rate label="残業が月45時間を超えた" v={A.ot45} />
        <Rate label="朝、前の日の疲れがよく残っている" v={A.tiredOften} />
        <Rate label="朝ごはんを食べない日が多い" v={A.breakfastSkip} />
        <Rate label="食べるのが速い" v={A.fastEat} />
        <Rate label="寝る前2時間以内の夕食が週3日以上" v={A.lateMeal} />
        <Rate label="甘いものをほぼ毎日とる" v={A.sweets} />
        <Rate label="職場で人のたばこの煙を吸うことがある" v={A.smokeAir} />
        <Rate label="通勤が片道1時間以上" v={A.longCommute} />
        <div style={{ height: '3mm' }} />
        <Score label="有給休暇を取りやすい" v={A.work.w_leave} />
        <Score label="休憩がきちんと取れている" v={A.work.w_break} />
      </div>
    </div>
  ) })

  pages.push({ title: '社員は、何にストレスを感じているか', sub: 'ストレスのもとが仕事にあるのか、暮らしにあるのかで、打つ手が変わります。', body: (
    <div className="cols">
      <div>
        <div className="lbl" style={{ marginBottom: '3mm' }}>この1か月、強いストレスを感じること</div>
        <DistBar label="" d={R.dists.stress} order={[4, 3, 2, 1]} colors={['#d9480f', '#eea476', '#8aa3c9', '#2d4a7a']} wide />
        <Legend items={[['いつも', '#d9480f'], ['よくある', '#eea476'], ['ときどき', '#8aa3c9'], ['ほとんどない', '#2d4a7a']]} />
        <div className="lbl" style={{ margin: '6mm 0 3mm' }}>体に悪いと分かっていても、やめられない理由</div>
        <Ranks d={R.dists.bad_why} base={R.n} max={4} />
      </div>
      <div>
        <div className="lbl" style={{ marginBottom: '3mm' }}>ストレスのもと（3つまで）</div>
        <Ranks d={R.dists.stress_src} base={R.n} max={6} skip={['none']} />
        <div style={{ height: '4mm' }} />
        <Rate label="この2週間、気分が沈む日が多かった" v={A.moodOften} />
        <Rate label="会社に知られずに相談できる所を知らない" v={A.consultKnow == null ? null : 1 - A.consultKnow} />
        {A.femTrouble != null && <Rate label={`女性のうち、月経・更年期の不調で仕事に差し支えることがある（${A.womenN}人中）`} v={A.femTrouble} />}
      </div>
    </div>
  ) })

  pages.push({ title: '働きやすく、やりがいのある職場か', sub: '「そうだ」4点〜「ちがう」1点の平均です。3点を下回るものは、社員の多くが引っかかりを感じています。', body: (
    <div className="cols">
      {['働きやすさ', 'やりがい'].map(area => (
        <div key={area}><div className="lbl" style={{ marginBottom: '3mm' }}>{area}</div>
          {WORK.filter(w => w.area === area).map(w => <Score key={w.key} label={w.label} v={A.work[w.key]} />)}
        </div>
      ))}
      <div style={{ gridColumn: '1 / -1' }}>
        <Legend items={[['よく知っていて共感', '#2d4a7a'], ['知っている', '#8aa3c9'], ['あまり知らない', '#eea476'], ['知らない', '#d9480f']]} />
        <DistBar label="会社の目指す姿（理念）" d={R.dists.vision} order={[4, 3, 2, 1]} colors={['#2d4a7a', '#8aa3c9', '#eea476', '#d9480f']} />
      </div>
    </div>
  ) })

  pages.push({ title: '社員の暮らしは、満ち足りているか', sub: '暮らしの満足は、仕事への意欲とつながっています。会社の外のことでも、知っておく価値があります。', body: (
    <div className="cols">
      <div>{LIFE.map(w => <Score key={w.key} label={w.label} v={A.work[w.key]} />)}</div>
      <div>
        <div className="lbl" style={{ marginBottom: '3mm' }}>生活に満足していない人</div>
        <div className="kpi">{pc(A.riskRates.lowLife)}</div>
        <p className="note">「やや不満」「不満」の合計です。</p>
      </div>
    </div>
  ) })

  pages.push({ title: '何があれば、社員は動き出すか', sub: '健康は「健康のため」では続きません。社員が動くきっかけと、会社に望むことを聞きました。', body: (
    <div className="cols">
      <div><div className="lbl" style={{ marginBottom: '3mm' }}>健康に気をつけるきっかけ（3つまで）</div><Ranks d={R.dists.trigger} base={R.n} max={7} skip={['none']} /></div>
      <div><div className="lbl" style={{ marginBottom: '3mm' }}>会社にあったらうれしい取り組み（3つまで）</div><Ranks d={R.dists.want} base={R.n} max={7} skip={['none']} /></div>
    </div>
  ) })


  pages.push({ title: '社員は、会社の健康の時間に参加するか', sub: '取り組みは、参加してもらえなければ効果が出ません。参加の気持ちと、参加しやすい時間・長さ・形を聞きました。これをもとにプログラムを組みます。', body: (
    <div className="cols">
      <div>
        <div className="box ac"><div className="lbl">参加したい（「ぜひ」「中身によっては」の合計）</div><div className="kpi accent">{pc(A.joinYes)}</div></div>
        <div style={{ height: '5mm' }} />
        <DistBar label="" d={R.dists.join} order={[4, 3, 2, 1]} colors={['#2d4a7a', '#8aa3c9', '#eea476', '#d9480f']} wide />
        <Legend items={[['ぜひ参加したい', '#2d4a7a'], ['中身によっては', '#8aa3c9'], ['あまり', '#eea476'], ['参加したくない', '#d9480f']]} />
        <div className="lbl" style={{ margin: '5mm 0 3mm' }}>参加したくない理由</div>
        <Ranks d={R.dists.join_no} base={Math.max(1, R.dists.join_no?.n || 1)} max={4} />
      </div>
      <div>
        <div className="lbl" style={{ marginBottom: '3mm' }}>参加しやすい時間（参加したい人のうち）</div>
        <Ranks d={R.dists.join_when} base={Math.max(1, R.dists.join_when?.n || 1)} max={5} />
        <div className="lbl" style={{ margin: '5mm 0 3mm' }}>参加しやすい形</div>
        <Ranks d={R.dists.join_how} base={Math.max(1, R.dists.join_how?.n || 1)} max={5} />
        <div className="lbl" style={{ margin: '5mm 0 3mm' }}>1回の長さ</div>
        <DistBar label="" d={R.dists.join_len} order={[10, 30, 60]} colors={['#8aa3c9', '#2d4a7a', '#eea476']} wide />
        <Legend items={[['10分くらい', '#8aa3c9'], ['30分くらい', '#2d4a7a'], ['1時間くらい', '#eea476']]} />
      </div>
    </div>
  ) })

  const shown = R.depts.filter(d => !d.hidden)
  if (shown.length >= 2) {
    const cols = [
      ['高リスク', d => d.levelCount.high / d.n, pc],
      ['運動の習慣がない', d => d.riskRates.noExercise, pc],
      ['睡眠で休めていない', d => d.riskRates.poorSleep, pc],
      ['強いストレス', d => d.riskRates.highStress, pc],
      ['たばこ', d => d.riskRates.smoke, pc],
      ['残業45時間超', d => d.ot45, pc],
      ['肥満', d => d.obese, pc],
      ['仕事の出来の下がり', d => d.presAll, v => (v == null ? '—' : `−${Math.round(v * 100)}%`)],
      ['安心して発言できる', d => d.work.w_safe, f1, true],
    ]
    pages.push({ title: '部署によって、差はないか', sub: `一番悪い部署の数字を赤くしています。${MIN_GROUP}人以上が答えた部署だけを載せています。`, body: (
      <>
        <table className="tb"><thead><tr><th>部署</th><th>人数</th>{cols.map(c => <th key={c[0]}>{c[0]}</th>)}</tr></thead><tbody>
          {shown.map(d => <tr key={d.name}><td>{d.name}</td><td>{d.n}人</td>
            {cols.map(([t, k, f, rev]) => { const v = k(d); const xs = shown.map(k).filter(x => x != null); const worst = rev ? Math.min(...xs) : Math.max(...xs)
              return <td key={t} className={v === worst && xs.length > 1 ? 'hot' : ''}>{f(v)}</td> })}</tr>)}
        </tbody></table>
        {(R.byAge.length >= 2 || R.byGender.length >= 2) && (
          <table className="tb" style={{ marginTop: '8mm' }}><thead><tr><th>性別・年代</th><th>人数</th><th>高リスク</th><th>運動の習慣がない</th><th>強いストレス</th><th>仕事の出来の下がり</th></tr></thead><tbody>
            {[...R.byGender, ...R.byAge].map(d => <tr key={d.name}><td>{d.name}</td><td>{d.n}人</td><td>{pc(d.levelCount.high / d.n)}</td><td>{pc(d.riskRates.noExercise)}</td><td>{pc(d.riskRates.highStress)}</td><td>−{Math.round((d.presAll || 0) * 100)}%</td></tr>)}
          </tbody></table>
        )}
      </>
    ) })
  }

  if (P) {
    const rows = [
      ['見積もった損失（1年）', a => a.all.totalCost, v => `${man(v)}円`, true],
      ['低リスクの社員', a => a.all.levelCount.low / a.n, pc],
      ['高リスクの社員', a => a.all.levelCount.high / a.n, pc, true],
      ['仕事の出来の下がり', a => a.all.presAll, v => `−${Math.round((v || 0) * 100)}%`, true],
      ...RISKS.map(r => [r.label, a => a.all.riskRates[r.key], pc, true]),
      ['会社は社員を大切にしている（5点満点）', a => a.all.care, f1],
    ]
    pages.push({ title: '前回から、どれだけ良くなったか', sub: `前回（${fmtD(prevCamp?.end_date)}締め切り・${P.n}人）と今回（${R.n}人）の比べです。`, body: (
      <table className="tb"><thead><tr><th>項目</th><th>前回</th><th>今回</th><th>変化</th></tr></thead><tbody>
        {rows.map(([t, k, f, lowerBetter]) => { const a = k(P), b = k(R); const better = a != null && b != null && (lowerBetter ? b < a : b > a); const worse = a != null && b != null && (lowerBetter ? b > a : b < a)
          return <tr key={t}><td>{t}</td><td>{f(a)}</td><td>{f(b)}</td><td className={better ? 'cool' : worse ? 'hot' : ''}>{better ? '良くなった' : worse ? '悪くなった' : '変わらず'}</td></tr> })}
      </tbody></table>
    ) })
  }

  pages.push({ title: '最初に、何から手をつけるか', sub: '数字が一番悪いところから順に、3つ選びました。3か月取り組み、半年後に同じアンケートで変化を測ります。', body: (
    <>
      <div className="cols-3">
        {R.actions.map((x, i) => (
          <div className="act" key={x.id}><div className="no">{i + 1}</div><h3>{x.title}</h3><span className="who">{x.who}</span>
            <p>{x.why}</p><p>{x.what}</p></div>
        ))}
      </div>
      {camp.commentary && (
        <div className="box" style={{ marginTop: '7mm' }}><div className="lbl">HAKI pro からの所見</div>
          <p style={{ fontSize: '10.5pt', lineHeight: 1.8, margin: '2mm 0 0', whiteSpace: 'pre-wrap' }}>{camp.commentary}</p></div>
      )}
    </>
  ) })

  pages.push({ title: 'この報告書の読み方', body: (
    <div className="cols note" style={{ fontSize: '9.5pt' }}>
      <div>
        <p><b>名前なしの回答です。</b>会社には、集計した数字だけをお渡しします。{MIN_GROUP}人より少ない集まり（部署・性別・年代）の数字は載せません。自由記述は、書いた人が分からないよう HAKI pro が確認してからお伝えします。</p>
        <p><b>9つのリスク</b>は、たばこ・多いお酒・運動の習慣なし・睡眠で休めていない・体の具合が悪いところがある・自分の健康がよくない・強いストレス・仕事に不満・生活に不満。当てはまる数が0〜2個を低リスク、3〜4個を中リスク、5個以上を高リスクとしています（企業で働く人の調子と損失を調べた研究の分け方にならいました）。</p>
      </div>
      <div>
        <p><b>損失の見積もり</b>は、「体調が万全のときを100点として、この4週間の仕事は何点か」から出来の下がり方を、「この1年で病気・けがで休んだ日」から休んだ日数を出し、給与と社員数をかけた推計です。実際の金額とは違います。前回との比べや、部署どうしの比べに使ってください。</p>
        <p><b>国の数字</b>：{Object.entries(NATIONAL).map(([k, v]) => `${RISKS.find(r => r.key === k)?.label} ${pc(v.rate)}（${v.src}）`).join('、')}。</p>
        <p><b>肥満</b>は身長・体重から出した BMI（体重kg ÷ 身長m ÷ 身長m）が25以上の人。身長・体重は会社全体の割合を出すためだけに使います。</p>
        <p>回答は HAKI pro が管理し、診断と改善のご提案だけに使います。</p>
      </div>
    </div>
  ) })
  return pages
}

function Legend({ items }) { return <div className="legend">{items.map(([t, c]) => <span key={t}><i style={{ background: c }} />{t}</span>)}</div> }
function Bar({ parts }) {
  return <div className="sb">{parts.map((p, i) => p.v > 0 && <span key={i} className={p.light ? 'lt' : ''} style={{ width: `${p.v * 100}%`, background: p.c }}>{p.v >= 0.06 ? pc(p.v) : ''}</span>)}</div>
}
function Stack({ rows, R, scale, colors }) {
  return rows.map(({ t, k }) => {
    const d = R.dists[k] || { n: 0, counts: {} }
    return <div className="sb-row" key={k}><span className="t">{t}</span>
      <Bar parts={scale.map((v, i) => ({ v: d.n ? (d.counts[v] || 0) / d.n : 0, c: colors[i], light: i === 2 || i === 1 }))} />
      <span className="r">{d.n ? pc(((d.counts[scale[0]] || 0) + (d.counts[scale[1]] || 0)) / d.n) : '—'}</span></div>
  })
}
function DistBar({ label, d, order, colors, wide }) {
  if (!d) return null
  return <div className="sb-row" style={wide ? { gridTemplateColumns: '1fr' } : undefined}>{!wide && <span className="t">{label}</span>}
    <Bar parts={order.map((v, i) => ({ v: d.n ? (d.counts[v] || 0) / d.n : 0, c: colors[i], light: colors[i] === '#8aa3c9' || colors[i] === '#ecd9c4' || colors[i] === '#cfcac0' }))} />{!wide && <span />}</div>
}
function Ranks({ d, base, max, skip = [] }) {
  if (!d) return null
  const xs = Object.entries(d.counts).filter(([k]) => !skip.includes(k)).sort((a, b) => b[1] - a[1]).slice(0, max)
  const top = xs[0]?.[1] || 1
  return xs.map(([k, c], i) => <div className="hb-row" key={k} style={{ gridTemplateColumns: '52mm 1fr 13mm' }}><span>{k}</span>
    <div className="hb"><b className={i === 0 ? 'warn' : ''} style={{ width: `${(c / top) * 100}%` }} /></div><span className="v">{pc(c / base)}</span></div>)
}
function Score({ label, v }) {
  return <div className="hb-row" style={{ gridTemplateColumns: '50mm 1fr 14mm' }}><span>{label}</span>
    <div className="hb"><b className={v != null && v < 2.75 ? 'warn' : ''} style={{ width: `${((v || 1) - 1) / 3 * 100}%` }} /><em style={{ left: `${(2.75 - 1) / 3 * 100}%`, borderLeftStyle: 'dotted', opacity: .5 }} /></div>
    <span className="v">{f1(v)}</span></div>
}
function LevelBar({ c, n }) {
  return (
    <>
      <Bar parts={['low', 'mid', 'high'].map(l => ({ v: n ? c[l] / n : 0, c: LEVEL_COLORS[l] }))} />
      <div className="legend" style={{ marginTop: '2.5mm' }}>
        {['low', 'mid', 'high'].map(l => <span key={l}><i style={{ background: LEVEL_COLORS[l] }} />{LEVEL_LABEL[l]}　{c[l]}人</span>)}
      </div>
    </>
  )
}
function Rate({ label, v }) {
  return <div className="hb-row" style={{ gridTemplateColumns: '62mm 1fr 14mm' }}><span>{label}</span>
    <div className="hb"><b className="warn" style={{ width: `${(v || 0) * 100}%` }} /></div><span className="v">{pc(v)}</span></div>
}
