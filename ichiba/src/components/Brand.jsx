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
    <svg className="market" viewBox="0 0 900 372" aria-hidden="true">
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
      {[[60, 330], [170, 352], [260, 322], [420, 344], [540, 360], [600, 326], [760, 346], [110, 310], [470, 312], [850, 322], [230, 364], [700, 364]].map(([x, y], i) => (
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

      {/* 市場を歩く人たち */}
      <Pot x={40} y={350} s={1} />
      <Person x={150} y={356} skin={0} hair="dark" style="bun" top="#f4ead2" bottom="#f8f2e2" bag={C.teal} flip />
      <Person x={318} y={360} skin={1} hair="brown" style="bun" top={C.red} skirt={C.red} bag={C.must} walk />
      <path d="M300 300 Q350 340 392 342" stroke={C.ink} strokeWidth="1.2" fill="none" opacity=".6" />
      <Dog x={402} y={362} />
      <Person x={520} y={352} skin={0} hair="blond" style="long" top="#fbf7ee" skirt={C.teal} bag={C.red} />
      <Person x={668} y={358} skin={2} hair="dark" top={C.teal} bottom="#f8f2e2" bag={C.must} walk flip />
      <Person x={842} y={354} skin={0} hair="dark" style="long" top={C.red} bottom={C.teal} cap={C.must} bag={C.red} flip />
      {/* 旗 */}
      <path d={`M0 14 Q450 102 900 14`} fill="none" stroke={C.ink} strokeWidth="1.5" opacity=".5" />
      {bunting.slice(0, -1).map(([x, y], i) => {
        const [x2, y2] = bunting[i + 1]
        return <path key={i} d={`M${x + 4} ${y + 1} L${x2 - 4} ${y2 + 1} L${(x + x2) / 2} ${(y + y2) / 2 + 20} Z`} fill={flagColors[i % 4]} />
      })}

    </svg>
  )
}

// ───── 人・犬・バッグ・鉢（安部さんの市場の絵のように、顔は描かない平らな絵） ─────
const SKIN = ['#f0c39e', '#d9a27c', '#b77b55']
const HAIR = { dark: '#3a2a20', brown: '#7a4a2a', blond: '#e2b24e' }

export function Person({ x = 0, y = 0, s = 1, flip, skin = 0, hair = 'dark', style = 'short', top = C.teal, bottom = '#f8f2e2', skirt, apron, bag, walk, cap }) {
  const sk = SKIN[skin]
  const hc = HAIR[hair] ?? hair
  const leg = (side) => {
    const hx = side * 7
    const rot = walk ? side * -15 : 0
    return (
      <g transform={`rotate(${rot} ${hx} -62)`}>
        <rect x={hx - 5.5} y="-64" width="11" height="62" rx="5" fill={skirt ? sk : bottom} />
        <ellipse cx={hx + 3} cy="-2" rx="8.5" ry="4" fill={C.ink} />
      </g>
    )
  }
  const arm = (side) => {
    const ax = side * 20.5
    const rot = walk ? side * 12 : 0
    return (
      <g transform={`rotate(${rot} ${ax} -106)`}>
        <rect x={ax - 4.5} y="-108" width="9" height="46" rx="4.5" fill={top} />
        <circle cx={ax} cy="-60" r="5" fill={sk} />
      </g>
    )
  }
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      {style === 'long' && <rect x="-16" y="-142" width="32" height="34" rx="10" fill={hc} />}
      {leg(-1)}{leg(1)}
      {skirt && <path d="M-18 -66 L18 -66 L25 -26 L-25 -26 Z" fill={skirt} />}
      {arm(-1)}
      <rect x="-17" y="-112" width="34" height="54" rx="10" fill={top} />
      {apron && <path d="M-11 -100 h22 v40 q-11 4 -22 0 z" fill="#fbf7ee" />}
      {arm(1)}
      <rect x="-4" y="-121" width="8" height="10" fill={sk} />
      <circle cx="0" cy="-133" r="14" fill={sk} />
      <path d="M-14.5 -134 Q-15 -151 0 -151 Q15 -151 14.5 -134 Q8 -143 0 -142 Q-8 -143 -14.5 -134 Z" fill={hc} />
      {style === 'bun' && <circle cx="-2" cy="-152" r="7" fill={hc} />}
      {cap && <><path d="M-15 -138 Q0 -158 15 -138 Z" fill={cap} /><rect x="0" y="-140" width="22" height="4" rx="2" fill={cap} /></>}
      {bag && (
        <g transform="translate(14 -84)">
          <path d="M3 2 Q11 -30 19 2" fill="none" stroke={bag} strokeWidth="2.5" />
          <rect x="0" y="0" width="24" height="30" rx="2" fill={bag} />
          <path d="M12 24 v-14 M12 16 q-6 -2 -6 -8 q6 0 6 8 M12 14 q6 -2 6 -8 q-6 0 -6 8" stroke="#fbf7ee" strokeWidth="1.6" fill="#fbf7ee" />
        </g>
      )}
    </g>
  )
}

export function Dog({ x = 0, y = 0, s = 1, flip }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      {[-14, -6, 8, 15].map((lx, i) => <rect key={i} x={lx} y="-16" width="5" height="16" rx="2.5" fill="#fbf6ec" />)}
      <path d="M-22 -24 q-10 -6 -8 -16" stroke="#fbf6ec" strokeWidth="4" strokeLinecap="round" fill="none" />
      <ellipse cx="0" cy="-20" rx="22" ry="10" fill="#fbf6ec" />
      <ellipse cx="4" cy="-23" rx="8" ry="6" fill="#b8743a" />
      <circle cx="24" cy="-32" r="9" fill="#fbf6ec" />
      <ellipse cx="32" cy="-29" rx="6" ry="4" fill="#fbf6ec" />
      <circle cx="37" cy="-30" r="2" fill={C.ink} />
      <path d="M18 -38 q-6 4 -3 14 q5 -2 7 -10 z" fill="#b8743a" />
      <rect x="15" y="-26" width="4" height="7" rx="1.5" fill={C.red} />
    </g>
  )
}

export function Pot({ x = 0, y = 0, s = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-4 -28 q-10 -14 -4 -30 M4 -28 q8 -16 2 -32 M0 -28 v-34" stroke={C.olive} strokeWidth="3" fill="none" />
      {[[-8, -58, C.must], [6, -62, C.red], [0, -66, '#fbf6ec'], [-14, -46, C.red], [12, -48, C.must]].map(([cx, cy, f], i) => (
        <g key={i}><circle cx={cx} cy={cy} r="7" fill={f} /><circle cx={cx} cy={cy} r="2.5" fill={i === 2 ? C.must : '#7a4a2a'} /></g>
      ))}
      <path d="M-18 -30 h36 l-5 30 h-26 z" fill={C.teal} />
      <rect x="-20" y="-32" width="40" height="7" rx="2" fill="#0a6d78" />
    </g>
  )
}

// トートバッグに野菜とパン（空のカート・ログインの前など）
export function ToteScene() {
  return (
    <svg className="scene" viewBox="0 0 200 150" aria-hidden="true">
      <ellipse cx="100" cy="142" rx="70" ry="6" fill="#e2dbcb" />
      <rect x="112" y="18" width="12" height="66" rx="6" fill="#d39a5a" transform="rotate(14 118 50)" />
      {[0, 1, 2].map((i) => <path key={i} d={`M${62 + i * 9} 60 l4 -34 l4 34 z`} fill="#ec7a24" />)}
      {[0, 1, 2].map((i) => <path key={'g' + i} d={`M${66 + i * 9} 28 q-6 -12 -2 -18 q4 8 2 18 q4 -10 10 -12 q-3 9 -10 12`} fill={C.olive} />)}
      <circle cx="98" cy="54" r="11" fill={C.red} />
      <path d="M50 52 h100 l-8 86 h-84 z" fill={C.must} />
      <path d="M68 52 q32 -46 64 0" fill="none" stroke={C.must} strokeWidth="5" />
      <path d="M100 124 v-46 M100 108 q-14 -4 -14 -20 q14 0 14 20 M100 98 q14 -4 14 -20 q-14 0 -14 20" stroke="#fbf7ee" strokeWidth="3" fill="#fbf7ee" />
    </svg>
  )
}

// 犬と歩く人（注文がまだない・投稿の画面）
export function WalkScene() {
  return (
    <svg className="scene" viewBox="0 0 240 180" aria-hidden="true">
      <ellipse cx="120" cy="172" rx="100" ry="6" fill="#e2dbcb" />
      <Person x={90} y={170} skin={0} hair="brown" style="bun" top={C.red} skirt={C.red} bottom="#fff" bag={C.must} walk />
      <path d="M70 112 Q120 150 172 150" stroke={C.ink} strokeWidth="1.2" fill="none" opacity=".6" />
      <Dog x={182} y={170} s={1.1} />
      <Pot x={30} y={170} s={0.9} />
    </svg>
  )
}

// 店先に立つ作り手（出店の画面）
export function StallScene() {
  return (
    <svg className="scene stall" viewBox="0 0 280 240" aria-hidden="true">
      <defs>
        <pattern id="stS" width="36" height="10" patternUnits="userSpaceOnUse"><rect width="36" height="10" fill="#fbf7ee" /><rect width="18" height="10" fill={C.red} /></pattern>
      </defs>
      <ellipse cx="140" cy="232" rx="130" ry="7" fill="#e2dbcb" />
      <rect x="40" y="76" width="6" height="150" fill={C.wood} />
      <rect x="234" y="76" width="6" height="150" fill={C.wood} />
      <Person x={140} y={236} s={0.85} skin={1} hair="dark" style="bun" top={C.teal} apron />
      <path d="M26 62 L140 6 L254 62 Z" fill="url(#stS)" />
      <rect x="26" y="60" width="228" height="20" fill="url(#stS)" />
      {Array.from({ length: 13 }, (_, k) => <circle key={k} cx={35 + k * 18} cy="80" r="9" fill="url(#stS)" />)}
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i} transform={`translate(${66 + i * 33} ${i % 2 ? 128 : 132})`}>
          <rect width="26" height={i % 2 ? 42 : 38} rx="4" fill={i % 2 ? '#8a5a2b' : '#b57a3c'} />
          <rect x="-1" y="-6" width="28" height="8" rx="2" fill={C.ink} />
          <rect x="4" y="12" width="18" height="12" fill="#fbf7ee" />
        </g>
      ))}
      <rect x="48" y="170" width="184" height="56" fill="url(#dots)" />
      <defs><pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill={C.red} /><circle cx="8" cy="8" r="2.6" fill="#fff6df" /></pattern></defs>
      <rect x="48" y="170" width="184" height="6" fill="rgba(0,0,0,.12)" />
      <Pot x={262} y={232} s={0.8} />
    </svg>
  )
}
