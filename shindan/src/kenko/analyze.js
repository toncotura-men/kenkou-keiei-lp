// 回答の集計。報告書（Report.jsx）・回答後の「あなたの結果」・見本のデータで共通に使う。
// 計算のしかたは報告書の最後のページに書く（推計だと分かるように）。

import { STAGE, PAINS } from './questions.js'

export const MIN_GROUP = 5 // 部署・性別・年代の集まりがこれより少ないときは会社に見せない

// 国の調査の数字（出典は報告書に書く）。HAKI pro のお客様が3社以上になったら、その平均も並べる
export const NATIONAL = {
  smoke: { rate: 0.167, src: '国民健康・栄養調査（令和元年）' },
  heavyDrink: { rate: 0.118, src: '健康日本21（第三次）現状値（令和元年）' },
  noExercise: { rate: 0.713, src: '国民健康・栄養調査（令和元年・20歳以上）' },
  poorSleep: { rate: 0.217, src: '国民健康・栄養調査（平成30年）' },
  symptom: { rate: 0.277, src: '国民生活基礎調査（令和4年）' },
  poorHealth: { rate: 0.126, src: '国民生活基礎調査（令和元年）' },
}

// 性別ごとの国の数字（20歳以上・国民健康・栄養調査 令和元年）
export const NATIONAL_SEX = {
  obese: { m: 0.33, f: 0.223, label: '肥満（BMI25以上）' },
  sleepShort: { m: 0.375, f: 0.406, label: '睡眠6時間未満' },
  src: '国民健康・栄養調査（令和元年・20歳以上）',
}

export function bmi(a) {
  if (!(a.height > 0) || !(a.weight > 0)) return null
  const m = a.height / 100
  return a.weight / (m * m)
}

export const RISKS = [
  { key: 'smoke', label: 'たばこを吸う', group: '習慣' },
  { key: 'heavyDrink', label: 'お酒の量が多い', group: '習慣' },
  { key: 'noExercise', label: '運動の習慣がない', group: '習慣' },
  { key: 'poorSleep', label: '睡眠で休めていない', group: '習慣' },
  { key: 'symptom', label: '体の具合が悪いところがある', group: '心と体' },
  { key: 'poorHealth', label: '自分の健康が「よくない」', group: '心と体' },
  { key: 'highStress', label: '強いストレスがよくある', group: '心と体' },
  { key: 'lowJob', label: '仕事に満足していない', group: '心と体' },
  { key: 'lowLife', label: '生活に満足していない', group: '心と体' },
]

export const HABITS = [
  { key: 'hb_move', label: '運動' }, { key: 'hb_food', label: '食事' }, { key: 'hb_drink', label: '飲み物' },
  { key: 'hb_sleep', label: '睡眠' }, { key: 'hb_mind', label: '心' }, { key: 'smoke', label: 'たばこ' }, { key: 'hb_alc', label: 'お酒' },
]

export const WORK = [
  { key: 'w_share', label: '情報が共有されている', area: '働きやすさ' },
  { key: 'w_respect', label: 'お互いを認め合っている', area: '働きやすさ' },
  { key: 'w_safe', label: '安心して発言できる', area: '働きやすさ' },
  { key: 'w_control', label: '自分で判断できる仕事がある', area: '働きやすさ' },
  { key: 'w_doable', label: '少しがんばれば達成できる', area: '働きやすさ' },
  { key: 'e_satis', label: '仕事に満足している', area: 'やりがい' },
  { key: 'e_pride', label: '仕事に誇りを感じる', area: 'やりがい' },
  { key: 'e_vigor', label: '仕事で元気がわく', area: 'やりがい' },
  { key: 'e_need', label: '必要とされていると感じる', area: 'やりがい' },
  { key: 'e_idea', label: '自分で工夫している', area: 'やりがい' },
  { key: 'e_fun', label: '仲間と働くのが楽しい', area: 'やりがい' },
]
export const LIFE = [
  { key: 'l_goal', label: '将来の目標がある' }, { key: 'l_talk', label: '相談できる人がいる' },
  { key: 'l_money', label: 'お金の面で安心している' }, { key: 'l_learn', label: '新しいことを学んでいる' },
]

// 生活習慣病のリスクを高める量のお酒（国民健康・栄養調査の決め方。合＝日本酒1合）
function heavyDrink(a) {
  const f = a.alc_freq, q = a.alc_amount
  if (!(f > 0) || q == null) return false
  if (a.gender === 'f') return (f >= 6 && q >= 1) || (f === 4 && q >= 1) || (f === 2 && q >= 3) || (f === 1 && q >= 5)
  return (f >= 6 && q >= 2) || (f === 4 && q >= 3) || (f === 2 && q >= 5) || (f === 1 && q >= 5)
}

export function smokes(a) { return ['s1', 's2', 's3'].includes(a.smoke) }

// 1人分のリスク
export function riskFlags(a) {
  return {
    smoke: smokes(a),
    heavyDrink: heavyDrink(a),
    noExercise: a.move_days != null && a.move_days < 2,
    poorSleep: a.sleep_rest != null && a.sleep_rest <= 2,
    symptom: a.h_symptom === 1,
    poorHealth: a.h_self != null && a.h_self <= 2,
    highStress: a.stress != null && a.stress >= 3,
    lowJob: a.e_satis != null && a.e_satis <= 2,
    lowLife: a.l_satis != null && a.l_satis <= 2,
  }
}
export function riskCount(a) { return Object.values(riskFlags(a)).filter(Boolean).length }
export function riskLevel(n) { return n <= 2 ? 'low' : n <= 4 ? 'mid' : 'high' }
export const LEVEL_LABEL = { low: '低リスク（0〜2個）', mid: '中リスク（3〜4個）', high: '高リスク（5〜9個）' }

// たばこの答えを行動の段階（1〜5）にそろえる。吸わない人は数えない
export function smokeStage(v) {
  return { quit_long: 5, quit_new: 4, s3: 3, s2: 2, s1: 1 }[v] ?? null
}
function stageOf(a, key) { return key === 'smoke' ? smokeStage(a.smoke) : a[key] }

const mean = xs => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null)
const rate = (xs, f) => { const v = xs.filter(x => f(x) != null); return v.length ? v.filter(f).length / v.length : null }
const pres = a => (a.perf == null ? null : (100 - a.perf) / 100)

function dist(rows, key) {
  const out = {}; let n = 0
  for (const a of rows) {
    const v = a[key]
    if (v == null) continue
    if (Array.isArray(v)) { n++; for (const x of v) out[x] = (out[x] || 0) + 1 } else { n++; out[v] = (out[v] || 0) + 1 }
  }
  return { n, counts: out }
}
const avg4 = (rows, key) => mean(rows.map(a => a[key]).filter(v => v != null))

// 集まり（会社全体・部署など）の数字
function block(rows, camp) {
  const n = rows.length
  const flags = rows.map(riskFlags)
  const riskRates = Object.fromEntries(RISKS.map(r => [r.key, n ? flags.filter(f => f[r.key]).length / n : null]))
  const levels = rows.map(a => riskLevel(riskCount(a)))
  const levelCount = { low: 0, mid: 0, high: 0 }
  levels.forEach(l => levelCount[l]++)
  const presAll = mean(rows.map(pres).filter(v => v != null))
  const presBy = {}
  for (const l of ['low', 'mid', 'high']) {
    const xs = rows.filter((_, i) => levels[i] === l).map(pres).filter(v => v != null)
    presBy[l] = xs.length ? mean(xs) : null
  }
  const absentDays = mean(rows.map(a => a.absent).filter(v => v != null))
  const T = camp?.target_count || n
  const absentCost = absentDays == null ? null : absentDays * (camp?.daily_wage || 18800) * T
  const presCost = presAll == null ? null : presAll * (camp?.annual_salary || 4600000) * T
  // 中・高リスクの人の3人に1人が低リスク並みになったら、減らせる損失
  let saving = null
  if (presBy.low != null && n) {
    const gap = rows.reduce((s, a, i) => {
      const p = pres(a)
      return levels[i] === 'low' || p == null ? s : s + Math.max(0, p - presBy.low)
    }, 0)
    saving = (gap / 3) * (camp?.annual_salary || 4600000) * (T / n)
  }
  const habits = Object.fromEntries(HABITS.map(h => {
    const xs = rows.map(a => stageOf(a, h.key)).filter(v => v != null)
    const c = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
    xs.forEach(v => c[v]++)
    return [h.key, { n: xs.length, counts: c, notYet: xs.length ? xs.filter(v => v <= 3).length / xs.length : null }]
  }))
  const flagged = rows.filter(a => Array.isArray(a.chk_flag) && a.chk_flag.some(x => x !== 'none' && x !== 'unknown'))
  const women = rows.filter(a => a.gender === 'f')
  const bmis = rows.map(bmi).filter(v => v != null)
  const ex = {
    obese: bmis.length ? bmis.filter(v => v >= 25).length / bmis.length : null,
    thin: bmis.length ? bmis.filter(v => v < 18.5).length / bmis.length : null,
    bmiN: bmis.length,
    fitLow: rate(rows, a => (a.fit_self == null ? null : a.fit_self <= 2)),
    stairs: rate(rows, a => (a.stairs == null ? null : a.stairs === 1)),
    walkShort: rate(rows, a => (a.walk == null ? null : a.walk === 1)),
    chkNot: rate(rows, a => (a.chk_done == null ? null : a.chk_done === 0)),
    chkFlag: rate(rows.filter(a => a.chk_done === 1), a => Array.isArray(a.chk_flag) ? a.chk_flag.some(x => x !== 'none' && x !== 'unknown') : null),
    chkNoFollow: flagged.length ? flagged.filter(a => a.chk_follow === 0).length / flagged.length : null,
    flaggedN: flagged.length,
    dentalNo: rate(rows, a => (a.dental == null ? null : a.dental === 0)),
    sleepShort: rate(rows, a => (a.sleep_h == null ? null : a.sleep_h <= 2)),
    tiredOften: rate(rows, a => (a.tired == null ? null : a.tired === 3)),
    breakfastSkip: rate(rows, a => (a.breakfast == null ? null : a.breakfast <= 2)),
    fastEat: rate(rows, a => (a.fast_eat == null ? null : a.fast_eat === 3)),
    lateMeal: rate(rows, a => (a.late_meal == null ? null : a.late_meal === 1)),
    sweets: rate(rows, a => (a.sweets == null ? null : a.sweets === 1)),
    smokeAir: rate(rows, a => (a.smoke_air == null ? null : a.smoke_air >= 2)),
    moodOften: rate(rows, a => (a.mood == null ? null : a.mood === 3)),
    consultKnow: rate(rows, a => (a.consult == null ? null : a.consult === 1)),
    ot45: rate(rows, a => (a.overtime == null ? null : a.overtime >= 4)),
    ot20: rate(rows, a => (a.overtime == null ? null : a.overtime >= 3)),
    longCommute: rate(rows, a => (a.commute == null ? null : a.commute === 4)),
    joinYes: rate(rows, a => (a.join == null ? null : a.join >= 3)),
    womenN: women.length,
    femTrouble: women.length >= MIN_GROUP ? rate(women, a => (a.fem == null ? null : a.fem >= 2)) : null,
  }
  return {
    ...ex,
    n, riskRates, levelCount, presAll, presBy, absentDays, absentCost, presCost,
    totalCost: (absentCost || 0) + (presCost || 0), saving, habits,
    work: Object.fromEntries([...WORK, ...LIFE, { key: 'w_leave' }, { key: 'w_break' }].map(w => [w.key, avg4(rows, w.key)])),
    care: avg4(rows, 'c_care'), mgmt: avg4(rows, 'c_mgmt'),
    careTop: rate(rows, a => (a.c_care == null ? null : a.c_care >= 4)),
  }
}

// 打ち手の候補。数字が悪い順に3つ選ぶ（ぴったりの打ち手を持っているかで HAKI pro / 提携先を分ける）
const ACTIONS = [
  { id: 'exercise', who: 'HAKI pro', title: '職場でできる運動の時間（週1回・30分）',
    why: s => `運動の習慣がない人が ${pct(s.riskRates.noExercise)}。`, score: s => s.riskRates.noExercise - 0.6,
    what: '始業前や昼休みに、HAKI pro のトレーナーが職場で30分の運動を行います。着替え不要・その場でできる中身にします。' },
  { id: 'pain', who: 'HAKI pro', title: '肩こり・腰痛のケア講座と姿勢の測定',
    why: s => `仕事に差し支える肩こり・腰の痛みがある人が ${pct(s.painNeckBack)}。`, score: s => s.painNeckBack - 0.3,
    what: '姿勢と体の硬さを測り、1人ひとりに合うストレッチを渡します。3か月後に測り直して変化を見せます。' },
  { id: 'sitting', who: 'HAKI pro', title: '座りっぱなしを断つ「1時間に1回立つ」習慣',
    why: s => `仕事の日に6時間以上座っている人が ${pct(s.sitLong)}。`, score: s => s.sitLong - 0.4,
    what: '1時間ごとに1〜2分立って動く合図と、デスクでできる体操を職場に入れます。' },
  { id: 'sleep', who: 'HAKI pro', title: '睡眠の講座（よく眠るための体の整え方）',
    why: s => `睡眠で休めていない人が ${pct(s.riskRates.poorSleep)}。`, score: s => s.riskRates.poorSleep - 0.22,
    what: '寝る前の過ごし方・体を動かす時間帯など、今日から変えられることを30分で伝えます。' },
  { id: 'stress', who: '提携の専門家', title: '会社に知られずに相談できる窓口と、管理職向けの話の聞き方研修',
    why: s => `強いストレスがよくある人が ${pct(s.riskRates.highStress)}、安心して発言できる職場の点数が ${num(s.work.w_safe)}点（4点満点）。`,
    score: s => Math.max(s.riskRates.highStress - 0.3, (2.8 - (s.work.w_safe ?? 3)) / 2),
    what: '心の健康は提携の保健師・カウンセラーにつなぎます。HAKI pro が窓口を整え、使われ方を見守ります。' },
  { id: 'smoke', who: '提携の専門家', title: '禁煙の応援（禁煙外来の紹介と社内の決まりづくり）',
    why: s => `たばこを吸う人が ${pct(s.riskRates.smoke)}。`, score: s => s.riskRates.smoke - NATIONAL.smoke.rate,
    what: 'やめたい人には禁煙外来を紹介し、吸う場所・時間の決まりを会社と一緒に整えます。' },
  { id: 'alcohol', who: '提携の専門家', title: 'お酒との付き合い方の講座',
    why: s => `お酒の量が多い人が ${pct(s.riskRates.heavyDrink)}。`, score: s => s.riskRates.heavyDrink - NATIONAL.heavyDrink.rate,
    what: '飲む日・量を決めるコツを、保健師・医師と一緒に伝えます。' },
  { id: 'food', who: '提携の専門家', title: '食事の講座（管理栄養士）',
    why: s => `食事に気をつけていない・まだ始めていない人が ${pct(s.habits.hb_food.notYet)}。`, score: s => (s.habits.hb_food.notYet ?? 0) - 0.45,
    what: '提携の管理栄養士が、コンビニや外食での選び方を伝えます。' },
  { id: 'checkup', who: '会社＋提携の専門家', title: '再検査にきちんと行ってもらう仕組みづくり',
    why: s => `健康診断で再検査・治療が必要と言われた人のうち、病院に行っていない人が ${pct(s.chkNoFollow)}。`,
    score: s => (s.flaggedN >= 3 ? s.chkNoFollow - 0.2 : -1),
    what: '対象の人に会社から個別に案内し、受診の時間を勤務あつかいにするなど、行きやすい決まりをつくります。受診先の相談は提携の保健師が受けます。' },
  { id: 'weight', who: 'HAKI pro', title: '体重・おなか回りを減らす3か月の運動プログラム',
    why: s => `肥満（BMI25以上）の人が ${pct(s.obese)}。`, score: s => (s.obese == null ? -1 : s.obese - 0.3),
    what: '体組成と体力を測り、週1回の運動と食べ方の目標で3か月取り組みます。最後に測り直して、変化を数字で見せます。' },
  { id: 'overtime', who: '会社', title: '長い残業を減らす働き方の見直し',
    why: s => `先月の残業が45時間を超えた人が ${pct(s.ot45)}。睡眠6時間未満の人が ${pct(s.sleepShort)}。`,
    score: s => (s.ot45 == null ? -1 : s.ot45 * 2 - 0.15),
    what: '残業の多い部署と時期をはっきりさせ、仕事の割り振りを見直します。HAKI pro は疲れをためない体のケアで支えます。' },
  { id: 'women', who: '提携の専門家', title: '女性の健康の講座と相談の場',
    why: s => `女性のうち、月経・更年期の不調で仕事に差し支えることがある人が ${pct(s.femTrouble)}。`,
    score: s => (s.femTrouble == null ? -1 : s.femTrouble - 0.35),
    what: '提携の医師・保健師による講座と、会社に知られずに相談できる窓口を用意します。休みを取りやすい決まりも一緒に見直します。' },
  { id: 'engage', who: 'HAKI pro', title: '社長と社員の対話の場（理念・やりがい）',
    why: s => `仕事に満足していない人が ${pct(s.riskRates.lowJob)}、会社に大切にされていると感じる人が ${pct(s.careTop)}。`,
    score: s => Math.max(s.riskRates.lowJob - 0.25, 0.45 - (s.careTop ?? 0.45)),
    what: '結果を社員に返す説明会と、社長と社員が話す場を HAKI pro が進行します。' },
]

function pct(x) { return x == null ? '—' : `${Math.round(x * 100)}%` }
function num(x) { return x == null ? '—' : x.toFixed(1) }

export function analyze(responses, camp = {}) {
  const rows = responses.map(r => r.answers || r)
  const all = block(rows, camp)
  const n = rows.length
  // 体の痛み
  const painRows = rows.filter(a => Array.isArray(a.pain))
  const painRate = Object.fromEntries(PAINS.map(p => [p, painRows.length ? painRows.filter(a => a.pain.includes(p)).length / painRows.length : 0]))
  const painMainPres = Object.fromEntries(PAINS.map(p => {
    const xs = rows.filter(a => a.pain_main === p).map(pres).filter(v => v != null)
    return [p, xs.length >= MIN_GROUP ? { n: xs.length, pres: mean(xs) } : null]
  }))
  all.painNeckBack = painRows.length ? painRows.filter(a => a.pain.includes('肩こり・首のこり') || a.pain.includes('腰の痛み')).length / painRows.length : 0
  all.sitLong = rate(rows, a => (a.sit == null ? null : a.sit >= 3)) ?? 0
  all.painRate = painRate
  all.painMainPres = painMainPres

  // 部署（5人未満は見せない）
  const depts = {}
  for (const a of rows) { const d = a.dept || '答えない'; (depts[d] ||= []).push(a) }
  const deptBlocks = Object.entries(depts)
    .map(([name, rs]) => ({ name, n: rs.length, hidden: rs.length < MIN_GROUP, ...(rs.length >= MIN_GROUP ? block(rs, { ...camp, target_count: rs.length }) : {}) }))
    .sort((x, y) => (x.hidden - y.hidden) || y.n - x.n)

  // 性別・年代（5人未満は見せない）
  const byGender = groupRates(rows, a => ({ m: '男性', f: '女性' })[a.gender])
  const byAge = groupRates(rows, a => (a.age == null ? null : a.age <= 2 ? '20代以下' : a.age === 3 ? '30代' : a.age === 4 ? '40代' : a.age === 5 ? '50代' : '60代以上'))

  // 参加しやすい時間・長さ（HAKI pro のプログラムをそのまま組めるように）
  const top = k => { const d = dist(rows, k).counts; return Object.entries(d).sort((a, b) => b[1] - a[1])[0]?.[0] }
  const lenT = { 10: '10分くらい', 30: '30分くらい', 60: '1時間くらい' }
  const joinHint = top('join_when') ? `参加しやすい時間は「${top('join_when')}」、長さは「${lenT[top('join_len')] || '30分くらい'}」という答えが一番多くありました。` : ''
  const actions = ACTIONS.map(x => ({ ...x, s: x.score(all) })).filter(x => Number.isFinite(x.s))
    .sort((a, b) => b.s - a.s).slice(0, 3).map(x => ({ id: x.id, who: x.who, title: x.title, why: x.why(all), what: x.what + (x.who === 'HAKI pro' && joinHint ? joinHint : '') }))

  return {
    n, all, depts: deptBlocks, byGender, byAge, actions,
    responseRate: camp.target_count ? n / camp.target_count : null,
    dists: Object.fromEntries(['fit_self', 'stairs', 'walk', 'chk_flag', 'chk_follow', 'sleep_h', 'tired', 'breakfast', 'fast_eat', 'overtime', 'commute', 'mood', 'join', 'join_when', 'join_len', 'join_how', 'join_no', 'fem', 'smoke_air',
      'c_care', 'c_mgmt', 'c_satis', 'h_self', 'stress', 'stress_src', 'trigger', 'bad', 'bad_why', 'want', 'vision', 'sit', 'absent', 'perf', 'pain_main']
      .map(k => [k, dist(rows, k)])),
    comments: rows.map(a => a.comment).filter(c => typeof c === 'string' && c.trim()),
  }
}

function groupRates(rows, keyOf) {
  const g = {}
  for (const a of rows) { const k = keyOf(a); if (k) (g[k] ||= []).push(a) }
  const order = ['男性', '女性', '20代以下', '30代', '40代', '50代', '60代以上']
  return Object.entries(g).filter(([, rs]) => rs.length >= MIN_GROUP).sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]))
    .map(([name, rs]) => ({ name, n: rs.length, ...block(rs, { target_count: rs.length }) }))
}

// 回答した本人に見せる、その場の結果
export function personal(a) {
  const f = riskFlags(a)
  const list = RISKS.filter(r => f[r.key]).map(r => r.label)
  const n = list.length
  const tips = []
  if (f.noExercise) tips.push('まずは週2回、30分の早歩きから。エレベーターを階段に変えるだけでも始まりです。')
  if (Array.isArray(a.pain) && (a.pain.includes('肩こり・首のこり') || a.pain.includes('腰の痛み'))) tips.push('1時間に1回立ち上がって、肩を大きく10回回しましょう。座りっぱなしが肩と腰の一番の敵です。')
  if (f.poorSleep) tips.push('寝る1時間前にスマホを置くと、眠りが深くなりやすくなります。')
  if (a.sleep_h != null && a.sleep_h <= 2) tips.push('睡眠が6時間より短めです。まずは今より15分早く布団に入ってみましょう。')
  if (Array.isArray(a.chk_flag) && a.chk_flag.some(x => x !== 'none' && x !== 'unknown') && a.chk_follow === 0) tips.push('健康診断で再検査と言われたものは、早めに病院へ。早く見つけるほど、治すのも楽になります。')
  if (f.highStress) tips.push('ストレスは1人で抱えないのが一番です。信頼できる人に話すだけでも軽くなります。')
  if (f.smoke) tips.push('やめたい気持ちが少しでもあれば、禁煙外来で薬の助けを借りると成功しやすくなります。')
  if (f.heavyDrink) tips.push('週に2日、お酒を飲まない日を決めるところから始めましょう。')
  if (!tips.length) tips.push('今の習慣は良い状態です。この調子で続けましょう。')
  return { n, list, level: riskLevel(n), tips: tips.slice(0, 2) }
}

export { STAGE, pct, num }
