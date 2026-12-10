// 名前の文字（オリーブ色・かすれ）と、市場の絵。色は安部さんが渡した絵から拾った
// 赤 #d8361c・青緑 #00808c・からし #e6a40c・オリーブ #717a4a・生成り #f1ead8

let uid = 0

// 「TSUKURITE ICHIBA」。印刷がかすれたように、ところどころ地の色を抜く
export function Logo({ lines = 1, className = '' }) {
  const id = `rough${++uid}`
  const two = lines === 2
  const w = two ? 640 : 900
  const h = two ? 250 : 120
  return (
    <svg className={`logo-mark ${className}`} viewBox={`0 0 ${w} ${h}`} role="img" aria-label="つくり手いちば">
      <defs>
        <filter id={id} x="-5%" y="-5%" width="110%" height="110%" filterUnits="objectBoundingBox">
          <feTurbulence type="fractalNoise" baseFrequency=".055" numOctaves="3" seed="7" result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -34 0 0 0 25.2" result="m" />
          <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="1" seed="2" result="f" />
          <feColorMatrix in="f" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -22 0 0 0 17.6" result="fm" />
          <feComposite in="m" in2="fm" operator="in" result="mask" />
          <feComposite in="SourceGraphic" in2="mask" operator="in" />
        </filter>
      </defs>
      <g filter={`url(#${id})`} fill="#717a4a" fontFamily="Righteous, 'Figtree', sans-serif" textAnchor="middle" letterSpacing="6">
        {two ? (
          <>
            <text x={w / 2} y="112" fontSize="128" textLength={w - 24} lengthAdjust="spacingAndGlyphs">TSUKURITE</text>
            <text x={w / 2} y="236" fontSize="128" textLength={(w - 24) * 0.58} lengthAdjust="spacingAndGlyphs">ICHIBA</text>
          </>
        ) : (
          <text x={w / 2} y="96" fontSize="112" textLength={w - 16} lengthAdjust="spacingAndGlyphs">TSUKURITE ICHIBA</text>
        )}
      </g>
    </svg>
  )
}

// 市場の絵：しま模様のテント4つ、旗、並んだ食べ物（文字は入れない）
const C = { red: '#d8361c', teal: '#00808c', must: '#e6a40c', olive: '#717a4a', cream: '#f8f2e2', wood: '#7a5638', ink: '#2c2a24' }

const STALLS = [
  { a: C.red, b: C.cream, cloth: C.wood, goods: 'veg' },
  { a: C.teal, b: C.teal, cloth: C.cream, goods: 'jar' },
  { a: C.must, b: C.must, cloth: 'dots', goods: 'bread' },
  { a: C.teal, b: C.cream, cloth: C.must, goods: 'bottle' },
]

function Goods({ kind, x }) {
  if (kind === 'veg') return (
    <g>
      <rect x={x + 18} y={206} width={74} height={26} rx="2" fill="#a8754a" />
      {[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={x + 27 + i * 14} cy={200} r="8.5" fill={C.red} />)}
      {[0, 1, 2, 3].map((i) => <circle key={'b' + i} cx={x + 34 + i * 14} cy={190} r="8.5" fill="#e8503a" />)}
      <rect x={x + 104} y={206} width={74} height={26} rx="2" fill="#a8754a" />
      {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${x + 110 + i * 11} 206 l5 -30 l5 30 z`} fill="#ec7a24" />)}
      {[0, 1, 2, 3, 4, 5].map((i) => <path key={'l' + i} d={`M${x + 115 + i * 11} 177 q-5 -10 -2 -14 q4 6 2 14 q5 -9 9 -10 q-2 7 -9 10`} fill={C.olive} />)}
    </g>
  )
  if (kind === 'jar') return (
    <g>
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i} transform={`translate(${x + 22 + i * 33} ${i % 2 ? 188 : 192})`}>
          <rect width="26" height={i % 2 ? 42 : 38} rx="4" fill={i % 2 ? '#8a5a2b' : '#b57a3c'} />
          <rect x="-1" y="-6" width="28" height="8" rx="2" fill={C.ink} />
          <rect x="4" y="12" width="18" height="12" fill={C.cream} />
        </g>
      ))}
    </g>
  )
  if (kind === 'bread') return (
    <g>
      <ellipse cx={x + 100} cy={214} rx="66" ry="16" fill="#b9854a" />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <ellipse cx={x + 62 + i * 38} cy={200} rx="20" ry="13" fill="#d39a5a" />
          <path d={`M${x + 52 + i * 38} 198 l8 -5 M${x + 60 + i * 38} 202 l8 -5 M${x + 68 + i * 38} 205 l6 -4`} stroke="#9c6a32" strokeWidth="2" strokeLinecap="round" />
        </g>
      ))}
      <rect x={x + 150} y={150} width="12" height="62" rx="6" fill="#c88c4c" transform={`rotate(12 ${x + 156} 180)`} />
      <rect x={x + 164} y={152} width="12" height="60" rx="6" fill="#d39a5a" transform={`rotate(-6 ${x + 170} 180)`} />
    </g>
  )
  return (
    <g>
      {[0, 1, 2, 3].map((i) => (
        <g key={i} transform={`translate(${x + 24 + i * 26} 172)`}>
          <rect y="14" width="18" height="46" rx="5" fill={i % 2 ? '#6b2a1a' : '#e6a40c'} />
          <rect x="5" width="8" height="18" rx="2" fill={i % 2 ? '#6b2a1a' : '#e6a40c'} />
          <rect x="3" y="30" width="12" height="14" fill={C.cream} />
        </g>
      ))}
      {[0, 1, 2].map((i) => <circle key={'a' + i} cx={x + 140 + (i % 2) * 18} cy={220 - Math.floor(i / 2) * 15} r="10" fill={C.red} />)}
      <circle cx={x + 158} cy={220} r="10" fill="#c22f17" />
      <circle cx={x + 176} cy={220} r="10" fill={C.red} />
    </g>
  )
}

export function Market() {
  const W = 900
  const bunting = []
  for (let i = 0; i <= 28; i++) {
    const t = i / 28
    const x = t * W
    const y = (1 - t) * (1 - t) * 14 + 2 * (1 - t) * t * 58 + t * t * 14
    bunting.push([x, y])
  }
  const flagColors = [C.red, C.must, C.teal, C.olive]
  return (
    <svg className="market" viewBox="0 0 900 330" aria-hidden="true">
      <defs>
        {STALLS.map((s, i) => (
          <pattern key={i} id={`st${i}`} width="36" height="10" patternUnits="userSpaceOnUse">
            <rect width="36" height="10" fill={s.b === s.a ? '#fff6df' : s.b} />
            <rect width="18" height="10" fill={s.a} />
          </pattern>
        ))}
        <pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse">
          <rect width="16" height="16" fill={C.red} />
          <circle cx="8" cy="8" r="2.6" fill="#fff6df" />
        </pattern>
      </defs>

      {/* 石畳 */}
      {[[60, 316], [170, 322], [300, 314], [420, 324], [540, 316], [660, 322], [790, 314], [110, 300], [480, 302], [850, 304]].map(([x, y], i) => (
        <ellipse key={i} cx={x} cy={y} rx="34" ry="7" fill="#e2dbcb" />
      ))}

      {STALLS.map((s, i) => {
        const x = 14 + i * 222
        return (
          <g key={i}>
            <rect x={x + 6} y="128" width="6" height="170" fill={C.wood} />
            <rect x={x + 188} y="128" width="6" height="170" fill={C.wood} />
            <path d={`M${x - 8} 112 L${x + 100} 52 L${x + 208} 112 Z`} fill={`url(#st${i})`} />
            <rect x={x - 8} y="110" width="216" height="20" fill={`url(#st${i})`} />
            {Array.from({ length: 12 }, (_, k) => <circle key={k} cx={x + 1 + k * 18} cy="130" r="9" fill={`url(#st${i})`} />)}
            <Goods kind={s.goods} x={x} />
            <rect x={x + 8} y="232" width="184" height="64" fill={s.cloth === 'dots' ? 'url(#dots)' : s.cloth} />
            <rect x={x + 8} y="232" width="184" height="6" fill="rgba(0,0,0,.12)" />
          </g>
        )
      })}

      {/* 旗 */}
      <path d={`M0 14 Q450 102 900 14`} fill="none" stroke={C.ink} strokeWidth="1.5" opacity=".5" />
      {bunting.slice(0, -1).map(([x, y], i) => {
        const [x2, y2] = bunting[i + 1]
        return <path key={i} d={`M${x + 4} ${y + 1} L${x2 - 4} ${y2 + 1} L${(x + x2) / 2} ${(y + y2) / 2 + 20} Z`} fill={flagColors[i % 4]} />
      })}

    </svg>
  )
}
