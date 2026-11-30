// 営業用の見本（/kenko-sample）のための、架空の会社の回答。毎回同じ結果になるよう、決まった乱数で作る。
// 実在の会社・人のデータではない。

import { PAINS } from './questions.js'

function rng(seed) {
  let s = seed >>> 0
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

export const SAMPLE_CAMPAIGN = {
  id: 'sample', company_name: 'サンプル株式会社', round: 1, target_count: 48,
  departments: ['総務部', '製造部', '営業部', '開発部'],
  start_date: '2026-11-04', end_date: '2026-11-18', daily_wage: 18800, annual_salary: 4600000,
  commentary: null,
}

export function sampleResponses() {
  const r = rng(20261127)
  const pick = arr => arr[Math.floor(r() * arr.length)]
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
  const scale = (w, lo, hi) => clamp(Math.round(lo + (hi - lo) * (w + (r() - 0.5) * 0.8)), lo, hi)
  const depts = [['総務部', 7], ['製造部', 16], ['営業部', 11], ['開発部', 9]]
  const out = []
  for (const [dept, k] of depts) {
    for (let i = 0; i < k; i++) {
      // w：その人の元気さ（0＝悪い 1＝良い）。営業部と製造部は少し低め
      const base = dept === '営業部' ? 0.5 : dept === '製造部' ? 0.58 : 0.72
      const w = clamp(base + (r() - 0.5) * 0.6, 0, 1)
      const gender = r() < 0.72 ? 'm' : 'f'
      const stage = () => scale(w, 1, 5)
      const four = () => scale(w, 1, 4)
      const pain = PAINS.filter(p => {
        const base2 = { '肩こり・首のこり': dept === '開発部' || dept === '総務部' ? 0.6 : 0.4, '腰の痛み': dept === '製造部' ? 0.55 : 0.3, '目の疲れ': dept === '開発部' ? 0.6 : 0.3 }[p] ?? 0.08
        return r() < base2 * (1.3 - w)
      }).filter(p => gender === 'f' || p !== '女性特有の不調')
      const smoker = r() < (dept === '営業部' ? 0.45 : dept === '製造部' ? 0.32 : 0.12)
      const alc = pick([7, 6, 4, 2, 2, 1, 1, 0, -1])
      const perf = [100, 95, 85, 75, 65, 55, 45][clamp(Math.round((1 - w) * 6 + (r() - 0.5) * 2), 0, 6)]
      const a = {
        dept, gender, age: clamp(2 + Math.floor(r() * 5), 2, 6),
        c_care: scale(w, 1, 5), c_mgmt: scale(w * 0.9, 1, 5), c_satis: r() < 0.3 ? 0 : scale(w, 1, 4),
        h_self: scale(w, 1, 5), h_symptom: r() < 0.55 - w * 0.4 ? 1 : 0,
        pain: pain.length ? pain : ['none'], sit: dept === '製造部' ? pick([1, 1, 2]) : pick([2, 3, 3, 4]),
        move_days: w > 0.8 ? pick([2, 3, 5]) : pick([0, 0, 1, 1, 1, 2]),
        hb_move: stage(), hb_food: stage(), hb_drink: stage(), sleep_rest: four(), hb_sleep: stage(), hb_mind: stage(),
        smoke: smoker ? pick(['s1', 's1', 's2', 's3']) : pick(['never', 'never', 'never', 'quit_long', 'quit_new']),
        alc_freq: alc,
        stress: clamp(5 - scale(w, 1, 4), 1, 4),
        stress_src: [pick(['仕事の量', '仕事の中身・責任', '職場の人間関係']), pick(['お金・生活費', '将来・キャリア', '家事・育児', '自分の健康'])],
        w_share: four(), w_respect: four(), w_safe: dept === '営業部' ? scale(w * 0.7, 1, 4) : four(), w_control: four(), w_doable: four(),
        e_satis: four(), e_pride: four(), e_vigor: four(), e_need: four(), e_idea: four(), e_fun: four(),
        vision: scale(w, 1, 4), l_satis: four(), l_goal: four(), l_talk: four(), l_money: scale(w * 0.85, 1, 4), l_learn: four(),
        absent: pick(w > 0.5 ? [0, 0, 0, 1, 2] : [0, 1, 2, 3, 5, 8, 15.5]), perf,
        trigger: [pick(['将来の目標・家族のため', '測定で数字が見える', '同僚と一緒にできる']), pick(['医師や看護師に言われる', '会社のプログラムやイベント', 'ごほうびや特典がある'])],
        bad: r() < 0.62 ? 1 : 0,
        want: [pick(['職場でできる運動・ストレッチ', '肩こり・腰痛のケア', '体力・姿勢の測定']), pick(['睡眠の講座', '休みの取りやすさ・働き方の見直し', '会社に知られずに相談できる窓口'])],
      }
      // 体格・体力・健康診断・睡眠・食べ方・働き方・参加の意向
      const h = gender === 'f' ? 158 + (r() - 0.5) * 12 : 171 + (r() - 0.5) * 12
      const bmiV = 21 + (1 - w) * 5 + (r() - 0.5) * 5 + (dept === '営業部' ? 1 : 0)
      a.height = Math.round(h); a.weight = Math.round(bmiV * (h / 100) ** 2)
      a.fit_self = scale(w, 1, 4); a.stairs = r() < 0.6 - w * 0.5 ? 1 : 0; a.walk = dept === '製造部' ? pick([2, 3, 4]) : pick([1, 1, 2, 2, 3])
      a.chk_done = r() < 0.92 ? 1 : 0
      if (a.chk_done) {
        const fl = ['血圧', '血糖', '脂質（コレステロールなど）', '肝臓', '体重・おなか回り'].filter(() => r() < 0.28 * (1.4 - w))
        a.chk_flag = fl.length ? fl : [r() < 0.15 ? 'unknown' : 'none']
        if (fl.length) a.chk_follow = pick([2, 0, 0, 1, 2])
      }
      a.dental = r() < 0.5 ? 1 : 0
      a.sleep_h = dept === '営業部' ? pick([1, 2, 2, 3, 3]) : pick([2, 3, 3, 4, 4, 5]); a.tired = clamp(4 - scale(w, 1, 3), 1, 3)
      a.breakfast = pick(w > 0.5 ? [4, 4, 4, 3] : [4, 3, 2, 1]); a.fast_eat = pick([3, 3, 2, 2, 1]); a.late_meal = r() < (dept === '営業部' ? 0.55 : 0.25) ? 1 : 0; a.sweets = r() < 0.35 ? 1 : 0
      a.smoke_air = pick([1, 1, 1, 2, 3]); a.mood = clamp(4 - scale(w, 1, 3), 1, 3); a.consult = r() < 0.3 ? 1 : 0
      a.overtime = dept === '営業部' ? pick([2, 3, 3, 4, 4, 5]) : dept === '開発部' ? pick([1, 2, 3, 3, 4]) : pick([0, 1, 1, 2, 3])
      a.commute = pick([1, 2, 2, 3, 3, 4]); a.w_leave = scale(w * 0.9, 1, 4); a.w_break = dept === '製造部' ? scale(w, 2, 4) : four()
      if (gender === 'f') a.fem = pick([3, 2, 2, 1, 0])
      a.join = r() < 0.7 ? pick([4, 3, 3]) : pick([2, 1])
      if (a.join >= 3) { a.join_when = [pick(['昼休み', '昼休み', '仕事の時間の中', '始業前', '終業後'])]; a.join_len = pick([10, 30, 30, 60]); a.join_how = [pick(['職場に先生が来る', '職場に先生が来る', '動画を見ながら自分で', 'みんなで競う（歩数など）'])] }
      else a.join_no = [pick(['忙しくて時間がない', '忙しくて時間がない', '運動が苦手・きつそう', '会社でやる必要を感じない'])]
      if (a.stress_src[0] === a.stress_src[1]) a.stress_src.pop()
      if (a.trigger[0] === a.trigger[1]) a.trigger.pop()
      if (a.want[0] === a.want[1]) a.want.pop()
      if (alc > 0) { a.alc_amount = pick([0, 1, 1, 2, 2, 3]); a.hb_alc = stage() }
      if (a.bad) a.bad_why = [pick(['ストレス解消になる', 'ストレス解消になる', 'くせになっている', '忙しくて余裕がない'])]
      if (pain.length) a.pain_main = pick(pain)
      out.push({ answers: a })
    }
  }
  return out
}
