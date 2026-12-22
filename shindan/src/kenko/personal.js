// 回答した本人にだけ見せる結果（会社には届かない）。答えた約70問をすべて使う。
// 2026-11-27 オーナー指摘「結果が少ない」→ 分野ごとの通信簿・体のデータ・仕事への影響・健康診断・今日からできることを出す

import { riskFlags, riskLevel, RISKS, bmi } from './analyze.js'
import { STAGE } from './questions.js'

const HABIT_KEYS = [['hb_move', '運動'], ['hb_food', '食事'], ['hb_drink', '飲み物'], ['hb_sleep', '睡眠'], ['hb_mind', '心'], ['hb_alc', 'お酒']]
const SLEEP_T = { 1: '5時間より短い', 2: '5〜6時間', 3: '6〜7時間', 4: '7〜8時間', 5: '8時間以上' }
const WALK_T = { 1: '30分より短い', 2: '30分〜1時間', 3: '1時間〜1時間半', 4: '1時間半以上' }
const MOVE_T = { 0: 'していない', 1: '週1日', 2: '週2日', 3: '週3〜4日', 5: '週5日以上' }
const avg = xs => { const v = xs.filter(x => x != null); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null }

// ◎ よい ○ もう少し △ 気をつけたい
export function personalReport(a) {
  const f = riskFlags(a)
  const n = Object.values(f).filter(Boolean).length
  const b = bmi(a)
  const flagged = Array.isArray(a.chk_flag) && a.chk_flag.some(x => x !== 'none' && x !== 'unknown')
  const pains = (a.pain || []).filter(p => p !== 'none')
  const foodBad = [a.breakfast != null && a.breakfast <= 2 && '朝ごはんを食べない日が多い', a.fast_eat === 3 && '食べるのが速い',
    a.late_meal === 1 && '寝る前2時間以内の夕食が多い', a.sweets === 1 && '甘いものをほぼ毎日とる'].filter(Boolean)
  const engage = avg(['e_satis', 'e_pride', 'e_vigor', 'e_need', 'e_idea', 'e_fun'].map(k => a[k]))

  const grades = [
    b == null ? null : {
      area: '体格', g: b >= 18.5 && b < 25 ? 3 : b >= 30 ? 1 : 2,
      why: `BMI ${b.toFixed(1)}（${b < 18.5 ? 'やせ' : b < 25 ? 'ふつう' : '肥満'}。18.5〜25 がふつう）`,
    },
    a.move_days == null ? null : {
      area: '運動', g: a.move_days >= 2 ? 3 : a.move_days === 1 ? 2 : 1,
      why: `30分以上の運動が${MOVE_T[a.move_days]}（目安は週2日以上）${a.walk ? `・歩くのは1日${WALK_T[a.walk]}` : ''}`,
    },
    a.sleep_rest == null ? null : {
      area: '睡眠', g: (a.sleep_rest >= 3 ? 1 : 0) + (a.sleep_h >= 3 ? 1 : 0) === 2 ? 3 : (a.sleep_rest >= 3 || a.sleep_h >= 3) ? 2 : 1,
      why: `睡眠時間は${SLEEP_T[a.sleep_h] || '—'}・${a.sleep_rest >= 3 ? '睡眠で休めている' : '睡眠で休めていない'}${a.tired === 3 ? '・朝に疲れがよく残る' : ''}`,
    },
    {
      area: '食事', g: foodBad.length === 0 ? 3 : foodBad.length <= 2 ? 2 : 1,
      why: foodBad.length ? foodBad.join('・') : '朝ごはん・食べる速さ・夕食の時間・甘いもの、どれも良い状態',
    },
    {
      area: 'たばこ・お酒', g: f.smoke || f.heavyDrink ? 1 : a.alc_freq >= 4 ? 2 : 3,
      why: [f.smoke ? 'たばこを吸う' : 'たばこは吸わない', f.heavyDrink ? 'お酒の量が多め' : a.alc_freq > 0 ? 'お酒はほどほど' : 'お酒はほとんど飲まない'].join('・'),
    },
    a.stress == null ? null : {
      area: '心', g: a.stress >= 3 || a.mood === 3 ? 1 : a.stress === 2 || a.mood === 2 ? 2 : 3,
      why: `${{ 4: '強いストレスをいつも感じる', 3: '強いストレスをよく感じる', 2: '強いストレスをときどき感じる', 1: '強いストレスはほとんどない' }[a.stress]}${(a.stress_src || []).filter(s => s !== 'none').length ? `（${a.stress_src.filter(s => s !== 'none').join('・')}）` : ''}`,
    },
    a.chk_done == null ? null : {
      area: '健康診断', g: a.chk_done === 0 || (flagged && a.chk_follow === 0) ? 1 : (flagged && a.chk_follow === 1) || a.dental === 0 ? 2 : 3,
      why: a.chk_done === 0 ? 'この1年、健康診断を受けていない'
        : flagged ? `再検査・治療と言われたもの：${a.chk_flag.filter(x => x !== 'none' && x !== 'unknown').join('・')}（${{ 2: '病院に行った', 1: 'これから行く', 0: '病院に行っていない' }[a.chk_follow] || ''}）`
        : `健康診断で再検査はなし${a.dental === 0 ? '・歯の検診は受けていない' : ''}`,
    },
    {
      area: '体の痛み', g: pains.length === 0 ? 3 : a.perf != null && a.perf <= 75 ? 1 : 2,
      why: pains.length ? `仕事に差し支えた症状：${pains.join('・')}` : '仕事に差し支える症状はなし',
    },
    a.overtime == null ? null : {
      area: '働き方', g: a.overtime >= 4 ? 1 : a.overtime === 3 || a.w_leave <= 2 || a.w_break <= 2 ? 2 : 3,
      why: [{ 0: '残業はほとんどない', 1: '残業は月10時間より少ない', 2: '残業は月10〜20時間', 3: '残業は月20〜45時間', 4: '残業が月45時間を超えた', 5: '残業が月80時間を超えた' }[a.overtime],
        a.w_leave <= 2 ? '有給が取りにくい' : null, a.w_break <= 2 ? '休憩が取れていない' : null].filter(Boolean).join('・'),
    },
    engage == null ? null : {
      area: '仕事のやりがい', g: engage >= 3 ? 3 : engage >= 2.5 ? 2 : 1,
      why: `満足・誇り・元気・必要とされている感じ・工夫・仲間の6つの平均 ${engage.toFixed(1)}点（4点満点）`,
    },
  ].filter(Boolean)

  // 仕事への影響：体調のせいで出し切れていない力
  const loss = a.perf == null ? null : 100 - a.perf
  const work = loss == null ? null : {
    loss, minutes: Math.round(8 * 60 * loss / 100),
    absent: a.absent,
  }

  const habits = HABIT_KEYS.filter(([k]) => a[k] != null).map(([k, label]) => ({ label, stage: STAGE.find(s => s.v === a[k])?.s, v: a[k] }))

  // 今日からできること（大事な順に4つまで）
  const tips = []
  if (a.chk_done === 0) tips.push(['健康診断を受けましょう', '1年に1回の健康診断で、自覚のないうちに進む血圧・血糖・脂質の変化が分かります。会社の健康診断か、市町村の健診を使えます。'])
  if (flagged && a.chk_follow === 0) tips.push(['再検査に行きましょう', '「再検査」と言われたものは、早く見つけるほど治すのも楽です。予約だけでも今週中に。'])
  if (a.stress >= 3 || a.mood === 3) tips.push(['ストレスを1人で抱えない', '信頼できる人に話すだけでも軽くなります。会社に知られずに相談したいときは、厚生労働省の「こころの耳」に電話・メール・SNS の相談窓口があります。'])
  if (f.poorSleep || (a.sleep_h != null && a.sleep_h <= 2)) tips.push(['眠りを深くする', '寝る1時間前にスマホを置き、部屋を暗くしましょう。睡眠が6時間より短い人は、今より15分早く布団に入るところから。'])
  if (pains.includes('腰の痛み')) tips.push(['腰の痛みを軽くする', '1時間に1回は立ち上がり、腰に手を当てて後ろへ5回そらしましょう。お尻と太ももの裏を伸ばすと腰が楽になります。'])
  if (pains.includes('肩こり・首のこり')) tips.push(['肩こりを軽くする', '1時間に1回、肩を大きく後ろへ10回回しましょう。画面の高さを目線に合わせるのも効きます。'])
  if (pains.includes('目の疲れ')) tips.push(['目を休める', '20分ごとに20秒、遠くを見ましょう。'])
  if (f.noExercise) tips.push(['週2回、30分動く', 'まずは早歩き30分を週2回。エレベーターを階段に変えるだけでも始まりです。'])
  if (b != null && b >= 25) tips.push(['体重を少しずつ落とす', `まずは今の体重の3%（${a.weight}kg なら約${(a.weight * 0.03).toFixed(1)}kg）を3〜6か月で。それだけでも血圧や血糖が良くなりやすいと言われています。`])
  if (a.fast_eat === 3 || a.sweets === 1) tips.push(['食べ方を少し変える', [a.fast_eat === 3 && '1口ごとに箸を置いて、20回かむ', a.sweets === 1 && '甘いものは「毎日」から「1日おき」に'].filter(Boolean).join('。') + '。'])
  if (f.smoke) tips.push(['禁煙を考える', 'やめたい気持ちが少しでもあれば、禁煙外来で薬の助けを借りると成功しやすくなります。'])
  if (f.heavyDrink) tips.push(['お酒を休む日をつくる', '週に2日、お酒を飲まない日を決めるところから始めましょう。'])
  if (a.overtime >= 4) tips.push(['働く時間を見直す', '残業が月45時間を超えると、睡眠と体調に響きやすくなります。仕事の量を上司に相談しましょう。'])
  if (a.dental === 0) tips.push(['歯の検診を受ける', '歯ぐきの病気は、糖尿病や心臓の病気とも関わります。1年に1回は歯医者で検診を。'])
  if (!tips.length) tips.push(['今の習慣を続ける', 'どの分野も良い状態です。この調子で続けましょう。'])

  return {
    n, level: riskLevel(n),
    checks: RISKS.map(r => ({ label: r.label, bad: f[r.key] })),
    grades, habits, work, tips: tips.slice(0, 4),
    body: { bmi: b, height: a.height, weight: a.weight },
  }
}
