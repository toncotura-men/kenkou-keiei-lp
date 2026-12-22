// HAKI pro「健康と働き方の診断」の質問（第1版）。
// 質問文は HAKI pro が自分で書いたもの。考え方（行動の段階・休んだ日数と仕事の出来から損失を出す・リスクの数で分ける）は
// 国の調査や公開されている研究の方法にならっている。他社の質問文・図・数字は使わない。
// 質問を変えるときは VERSION を上げる（前回との比較は同じ key 同士でしか行わない）。

export const VERSION = 2 // 2026-11-27 健康診断・体格と体力・働き方と睡眠・食べ方・心・女性の健康・参加の意向を追加

const AGREE5 = [
  { v: 5, t: 'とてもそう思う' }, { v: 4, t: 'そう思う' }, { v: 3, t: 'どちらとも言えない' },
  { v: 2, t: 'そう思わない' }, { v: 1, t: 'まったくそう思わない' },
]
const FREQ3 = [{ v: 3, t: 'よくある' }, { v: 2, t: 'ときどきある' }, { v: 1, t: 'ほとんどない' }]
const YESNO = [{ v: 1, t: 'はい' }, { v: 0, t: 'いいえ' }]
const FOUR = [{ v: 4, t: 'そうだ' }, { v: 3, t: 'まあそうだ' }, { v: 2, t: 'ややちがう' }, { v: 1, t: 'ちがう' }]

// 行動の段階（5＝続いている … 1＝始めるつもりはない）
export const STAGE = [
  { v: 5, t: 'もう半年以上、続けている', s: '続けている' },
  { v: 4, t: '始めて、まだ半年たっていない', s: '始めたばかり' },
  { v: 3, t: '1か月以内に始めたい', s: 'すぐ始めたい' },
  { v: 2, t: '半年以内に始めたい', s: 'いつか始めたい' },
  { v: 1, t: '今のところ、始めるつもりはない', s: 'つもりはない' },
]

export const PAINS = ['肩こり・首のこり', '腰の痛み', '目の疲れ', '頭痛', 'ひざ・足の痛み', 'だるさ・疲れが抜けない', '日中のねむけ', '気分の落ち込み', 'おなかの不調', '女性特有の不調']

export const SECTIONS = [
  {
    id: 'basic', title: 'あなたについて',
    lead: '名前は聞きません。部署・性別・年代は、5人より少ない集まりになるときは会社に見せません。',
    items: [
      { key: 'dept', type: 'dept', label: '部署' },
      { key: 'gender', type: 'one', label: '性別', options: [{ v: 'm', t: '男性' }, { v: 'f', t: '女性' }, { v: 'x', t: '答えない' }] },
      { key: 'age', type: 'one', label: '年代', options: ['10代', '20代', '30代', '40代', '50代', '60代', '70代以上'].map((t, i) => ({ v: i + 1, t })) },
    ],
  },
  {
    id: 'company', title: '会社について',
    items: [
      { key: 'c_care', type: 'one', label: '会社は、社員を大切にしていると感じる', options: AGREE5 },
      { key: 'c_mgmt', type: 'one', label: '社長や上の人は、社員の健康づくりに力を入れている', options: AGREE5 },
      { key: 'c_satis', type: 'one', label: '会社の健康の取り組みに満足している', options: [
        { v: 4, t: '満足' }, { v: 3, t: 'まあ満足' }, { v: 2, t: 'やや不満' }, { v: 1, t: '不満' }, { v: 0, t: '取り組みがあるか知らない' }] },
    ],
  },
  {
    id: 'body', title: 'からだの調子',
    items: [
      { key: 'h_self', type: 'one', label: '今の健康状態は？', options: [
        { v: 5, t: 'よい' }, { v: 4, t: 'まあよい' }, { v: 3, t: 'ふつう' }, { v: 2, t: 'あまりよくない' }, { v: 1, t: 'よくない' }] },
      { key: 'h_symptom', type: 'one', label: 'ここ数日、病気やけがなどで、体の具合が悪いところがある', options: [{ v: 1, t: 'ある' }, { v: 0, t: 'ない' }] },
      { key: 'pain', type: 'many', max: 10, label: 'この1か月、仕事に差し支えた症状は？（いくつでも）', options: [...PAINS.map(t => ({ v: t, t })), { v: 'none', t: '特にない', only: true }] },
      { key: 'pain_main', type: 'one', label: 'そのうち、一番仕事に響いているのは？', showIf: a => Array.isArray(a.pain) && a.pain.some(p => p !== 'none'),
        options: a => (a.pain || []).filter(p => p !== 'none').map(t => ({ v: t, t })) },
      { key: 'sit', type: 'one', label: '仕事の日に、座っている時間は？', options: [
        { v: 1, t: '3時間より短い' }, { v: 2, t: '3〜6時間' }, { v: 3, t: '6〜9時間' }, { v: 4, t: '9時間以上' }] },
      { key: 'fem', type: 'one', label: '月経や更年期などの不調で、仕事に差し支えることがある', showIf: a => a.gender === 'f', options: [...FREQ3, { v: 0, t: '当てはまらない' }] },
    ],
  },
  {
    id: 'fit', title: '体格と体力',
    lead: '身長・体重は、会社全体の「肥満の人の割合」を出すためだけに使います。',
    items: [
      { key: 'height', type: 'num', label: '身長', unit: 'cm', min: 120, max: 210 },
      { key: 'weight', type: 'num', label: '体重', unit: 'kg', min: 30, max: 200 },
      { key: 'fit_self', type: 'one', label: '同じ年代の人と比べて、体力に自信がある', options: [{ v: 4, t: '自信がある' }, { v: 3, t: 'まあある' }, { v: 2, t: 'あまりない' }, { v: 1, t: 'ない' }] },
      { key: 'stairs', type: 'one', label: '階段で3階まで上ると、息が切れる', options: YESNO },
      { key: 'walk', type: 'one', label: '1日に歩く時間は？（通勤・仕事中を含む）', options: [
        { v: 1, t: '30分より短い' }, { v: 2, t: '30分〜1時間' }, { v: 3, t: '1時間〜1時間半' }, { v: 4, t: '1時間半以上' }] },
    ],
  },
  {
    id: 'checkup', title: '健康診断',
    items: [
      { key: 'chk_done', type: 'one', label: 'この1年で、健康診断（人間ドックを含む）を受けた', options: [{ v: 1, t: '受けた' }, { v: 0, t: '受けていない' }] },
      { key: 'chk_flag', type: 'many', max: 6, label: '健康診断で「再検査」「治療が必要」と言われたものは？（いくつでも）', showIf: a => a.chk_done === 1, options: [
        ...['血圧', '血糖', '脂質（コレステロールなど）', '肝臓', '体重・おなか回り', 'その他'].map(t => ({ v: t, t })),
        { v: 'none', t: '言われていない', only: true }, { v: 'unknown', t: '覚えていない', only: true }] },
      { key: 'chk_follow', type: 'one', label: 'そのあと、病院で検査や治療を受けた？', showIf: a => Array.isArray(a.chk_flag) && a.chk_flag.some(x => x !== 'none' && x !== 'unknown'), options: [
        { v: 2, t: '受けた（受けている）' }, { v: 1, t: 'これから受ける' }, { v: 0, t: '受けていない' }] },
      { key: 'dental', type: 'one', label: 'この1年で、歯医者で歯の検診やクリーニングを受けた', options: [{ v: 1, t: '受けた' }, { v: 0, t: '受けていない' }] },
    ],
  },
  {
    id: 'habit', title: '毎日の習慣（1）',
    lead: '「健康のために気をつけていること」を、今の段階で選んでください。',
    items: [
      { key: 'move_days', type: 'one', label: '1回30分以上、少し汗をかく運動（早歩き・スポーツなど）を、週に何日？', options: [
        { v: 0, t: 'していない' }, { v: 1, t: '週1日' }, { v: 2, t: '週2日' }, { v: 3, t: '週3〜4日' }, { v: 5, t: '週5日以上' }] },
      { key: 'hb_move', type: 'one', label: '【運動】運動の習慣を', options: STAGE },
      { key: 'hb_food', type: 'one', label: '【食事】野菜を先に食べる・食べすぎないなど、食べ方の工夫を', options: STAGE },
      { key: 'hb_drink', type: 'one', label: '【飲み物】甘い飲み物を控えるなど、飲み物の選び方を', options: STAGE },
      { key: 'sleep_rest', type: 'one', label: 'ふだん、睡眠で十分に休めている', options: [
        { v: 4, t: '十分休めている' }, { v: 3, t: 'まあ休めている' }, { v: 2, t: 'あまり休めていない' }, { v: 1, t: 'まったく休めていない' }] },
      { key: 'sleep_h', type: 'one', label: 'ふだんの睡眠時間は？', options: [
        { v: 1, t: '5時間より短い' }, { v: 2, t: '5〜6時間' }, { v: 3, t: '6〜7時間' }, { v: 4, t: '7〜8時間' }, { v: 5, t: '8時間以上' }] },
      { key: 'tired', type: 'one', label: '朝起きたとき、前の日の疲れが残っている', options: FREQ3 },
      { key: 'hb_sleep', type: 'one', label: '【睡眠】寝る前のスマホを控えるなど、よく眠るための工夫を', options: STAGE },
      { key: 'hb_mind', type: 'one', label: '【心】ストレスをためないよう、気分転換や人に話すことを', options: STAGE },
    ],
  },
  {
    id: 'food', title: '食べ方',
    items: [
      { key: 'breakfast', type: 'one', label: '朝ごはんを食べる', options: [{ v: 4, t: 'ほぼ毎日' }, { v: 3, t: '週4〜5日' }, { v: 2, t: '週2〜3日' }, { v: 1, t: 'ほとんど食べない' }] },
      { key: 'fast_eat', type: 'one', label: '人と比べて、食べるのが', options: [{ v: 3, t: '速い' }, { v: 2, t: 'ふつう' }, { v: 1, t: '遅い' }] },
      { key: 'late_meal', type: 'one', label: '寝る前の2時間以内に夕ごはんを食べる日が、週3日以上ある', options: YESNO },
      { key: 'sweets', type: 'one', label: '甘いお菓子や甘い飲み物を、ほぼ毎日とる', options: YESNO },
    ],
  },
  {
    id: 'habit2', title: '毎日の習慣（2）たばこ・お酒',
    items: [
      { key: 'smoke', type: 'one', label: 'たばこ（加熱式・電子たばこを含む）は？', options: [
        { v: 'never', t: 'もともと吸わない' }, { v: 'quit_long', t: 'やめて半年以上たつ' }, { v: 'quit_new', t: 'やめて半年たっていない' },
        { v: 's3', t: '吸う：1か月以内にやめたい' }, { v: 's2', t: '吸う：半年以内にやめたい' }, { v: 's1', t: '吸う：やめるつもりはない' }] },
      { key: 'alc_freq', type: 'one', label: 'お酒を飲むのは？', options: [
        { v: 7, t: '毎日' }, { v: 6, t: '週5〜6日' }, { v: 4, t: '週3〜4日' }, { v: 2, t: '週1〜2日' }, { v: 1, t: '月1〜3日' },
        { v: 0, t: 'ほとんど飲まない・やめた' }, { v: -1, t: 'もともと飲まない（飲めない）' }] },
      { key: 'alc_amount', type: 'one', label: '飲む日の量は？（日本酒1合＝ビール中びん1本・缶チューハイ(5%)1.5本・ワイングラス2杯）', showIf: a => a.alc_freq > 0, options: [
        { v: 0, t: '1合より少ない' }, { v: 1, t: '1〜2合' }, { v: 2, t: '2〜3合' }, { v: 3, t: '3〜4合' }, { v: 4, t: '4〜5合' }, { v: 5, t: '5合以上' }] },
      { key: 'hb_alc', type: 'one', label: '【お酒】飲む量や日を決めるなど、お酒との付き合い方の工夫を', showIf: a => a.alc_freq > 0, options: STAGE },
      { key: 'smoke_air', type: 'one', label: '職場で、人のたばこの煙やにおいを吸ってしまうことがある', options: FREQ3 },
    ],
  },
  {
    id: 'mind', title: '心とストレス',
    items: [
      { key: 'stress', type: 'one', label: 'この1か月、強いストレスを感じることは？', options: [
        { v: 4, t: 'いつも' }, { v: 3, t: 'よくある' }, { v: 2, t: 'ときどき' }, { v: 1, t: 'ほとんどない' }] },
      { key: 'stress_src', type: 'many', max: 3, label: 'ストレスのもとは？（3つまで）', options: [
        '仕事の量', '仕事の中身・責任', '職場の人間関係', 'お客様・取引先', '家事・育児', '家族の病気・介護', 'お金・生活費', '自分の健康', '将来・キャリア',
      ].map(t => ({ v: t, t })).concat([{ v: 'none', t: '特にない', only: true }]) },
      { key: 'mood', type: 'one', label: 'この2週間、気分が沈んで、何をしても楽しめない日が多かった', options: FREQ3 },
      { key: 'consult', type: 'one', label: '心の不調を、会社に知られずに相談できる所を知っている', options: [{ v: 1, t: '知っている' }, { v: 0, t: '知らない' }] },
    ],
  },
  {
    id: 'work', title: '働き方と職場',
    items: [
      { key: 'overtime', type: 'one', label: '先月の残業（休日の出勤を含む）は？', options: [
        { v: 0, t: 'ほとんどない' }, { v: 1, t: '10時間より少ない' }, { v: 2, t: '10〜20時間' }, { v: 3, t: '20〜45時間' }, { v: 4, t: '45〜80時間' }, { v: 5, t: '80時間以上' }] },
      { key: 'commute', type: 'one', label: '通勤の時間（片道）は？', options: [{ v: 1, t: '15分より短い' }, { v: 2, t: '15〜30分' }, { v: 3, t: '30分〜1時間' }, { v: 4, t: '1時間以上' }] },
      { key: 'w_leave', type: 'one', label: '有給休暇を取りやすい', options: FOUR },
      { key: 'w_break', type: 'one', label: '昼休みなどの休憩が、きちんと取れている', options: FOUR },
      { key: 'w_share', type: 'one', label: '仕事に必要な情報が、職場で共有されている', options: FOUR },
      { key: 'w_respect', type: 'one', label: '職場では、お互いを認め合っている', options: FOUR },
      { key: 'w_safe', type: 'one', label: '職場では、思ったことを安心して言える', options: FOUR },
      { key: 'w_control', type: 'one', label: '自分で判断して進められる仕事がある', options: FOUR },
      { key: 'w_doable', type: 'one', label: '仕事は、少しがんばれば達成できる中身だ', options: FOUR },
    ],
  },
  {
    id: 'engage', title: '仕事のやりがい',
    items: [
      { key: 'e_satis', type: 'one', label: '今の仕事に満足している', options: FOUR },
      { key: 'e_pride', type: 'one', label: '自分の仕事に誇りを感じる', options: FOUR },
      { key: 'e_vigor', type: 'one', label: '仕事をしていると、元気がわいてくる', options: FOUR },
      { key: 'e_need', type: 'one', label: '職場で、自分は必要とされていると感じる', options: FOUR },
      { key: 'e_idea', type: 'one', label: '仕事のやり方を、自分で工夫している', options: FOUR },
      { key: 'e_fun', type: 'one', label: '職場の仲間と働くのは楽しい', options: FOUR },
      { key: 'vision', type: 'one', label: '会社の目指す姿（理念）について', options: [
        { v: 4, t: 'よく知っていて、共感している' }, { v: 3, t: '知っている' }, { v: 2, t: 'あまり知らない' }, { v: 1, t: '知らない' }] },
    ],
  },
  {
    id: 'life', title: '暮らし',
    items: [
      { key: 'l_satis', type: 'one', label: '今の生活に満足している', options: [{ v: 4, t: '満足' }, { v: 3, t: 'まあ満足' }, { v: 2, t: 'やや不満' }, { v: 1, t: '不満' }] },
      { key: 'l_goal', type: 'one', label: '将来の目標や、やりたいことがある', options: FOUR },
      { key: 'l_talk', type: 'one', label: '悩みを相談できる人がいる', options: FOUR },
      { key: 'l_money', type: 'one', label: 'お金の面で、安心して暮らせている', options: FOUR },
      { key: 'l_learn', type: 'one', label: '新しいことを学んだり、経験したりしている', options: FOUR },
    ],
  },
  {
    id: 'perf', title: '休んだ日と、仕事の出来',
    lead: '会社の損失を見積もるための質問です。だいたいで大丈夫です。',
    items: [
      { key: 'absent', type: 'one', label: 'この1年で、自分の病気やけがで仕事を休んだ日は？', options: [
        { v: 0, t: '0日' }, { v: 1, t: '1日' }, { v: 2, t: '2日' }, { v: 3, t: '3日' }, { v: 4, t: '4日' }, { v: 5, t: '5日' },
        { v: 8, t: '6〜10日' }, { v: 15.5, t: '11〜20日' }, { v: 25.5, t: '21〜30日' }, { v: 45, t: '31〜60日' }, { v: 75, t: '61日以上' }] },
      { key: 'perf', type: 'one', label: '体調が万全のときの仕事の出来を100点とすると、この4週間のあなたは何点くらい？', options: [
        { v: 100, t: '100点' }, { v: 95, t: '90点台' }, { v: 85, t: '80点台' }, { v: 75, t: '70点台' }, { v: 65, t: '60点台' },
        { v: 55, t: '50点台' }, { v: 45, t: '40点台' }, { v: 25, t: '30点以下' }] },
    ],
  },
  {
    id: 'join', title: '会社で健康の時間をつくるなら',
    items: [
      { key: 'join', type: 'one', label: '会社で、運動や体のケアの時間があったら参加したい', options: [
        { v: 4, t: 'ぜひ参加したい' }, { v: 3, t: '中身によっては参加したい' }, { v: 2, t: 'あまり参加したくない' }, { v: 1, t: '参加したくない' }] },
      { key: 'join_when', type: 'many', max: 2, label: '参加しやすい時間は？（2つまで）', showIf: a => a.join >= 3, options: ['始業前', '昼休み', '仕事の時間の中', '終業後', '休みの日'].map(t => ({ v: t, t })) },
      { key: 'join_len', type: 'one', label: '1回の長さは、どれくらいがいい？', showIf: a => a.join >= 3, options: [{ v: 10, t: '10分くらい' }, { v: 30, t: '30分くらい' }, { v: 60, t: '1時間くらい' }] },
      { key: 'join_how', type: 'many', max: 2, label: '参加しやすい形は？（2つまで）', showIf: a => a.join >= 3, options: [
        '職場に先生が来る', '動画を見ながら自分で', 'スマホのアプリで記録しながら', '近くの施設に通う', 'みんなで競う（歩数など）'].map(t => ({ v: t, t })) },
      { key: 'join_no', type: 'many', max: 2, label: '参加したくない理由は？（2つまで）', showIf: a => a.join != null && a.join <= 2, options: [
        '忙しくて時間がない', '運動が苦手・きつそう', '人前でやるのが恥ずかしい', '会社でやる必要を感じない', '体に不安がある'].map(t => ({ v: t, t })) },
    ],
  },
  {
    id: 'motive', title: '健康のきっかけ',
    items: [
      { key: 'trigger', type: 'many', max: 3, label: 'どんなきっかけがあれば、健康に気をつけますか？（3つまで）', options: [
        '医師や看護師に言われる', '家族に言われる', '将来の目標・家族のため', '身近な人が病気になる', '会社のプログラムやイベント',
        '同僚と一緒にできる', '測定で数字が見える', 'テレビ・ネットの情報', 'ごほうびや特典がある',
      ].map(t => ({ v: t, t })).concat([{ v: 'none', t: '特にない', only: true }]) },
      { key: 'bad', type: 'one', label: '体に悪いと分かっていても、やめられない習慣がある（夜ふかし・食べすぎ・たばこなど）', options: [{ v: 1, t: 'ある' }, { v: 0, t: 'ない' }] },
      { key: 'bad_why', type: 'many', max: 3, label: 'やめられない理由は？（3つまで）', showIf: a => a.bad === 1, options: [
        'ストレス解消になる', 'くせになっている', '自分は大丈夫だと思う', '忙しくて余裕がない', '健康より大事なことがある', 'めんどうくさい',
      ].map(t => ({ v: t, t })) },
      { key: 'want', type: 'many', max: 3, label: '会社にあったらうれしい健康の取り組みは？（3つまで）', options: [
        '職場でできる運動・ストレッチ', '肩こり・腰痛のケア', '体力・姿勢の測定', '睡眠の講座', '食事の講座・健康的な食事',
        '会社に知られずに相談できる窓口', '禁煙の応援', '休みの取りやすさ・働き方の見直し', 'ウォーキングなどの健康イベント',
      ].map(t => ({ v: t, t })).concat([{ v: 'none', t: '特にない', only: true }]) },
      { key: 'comment', type: 'text', max: 200, optional: true, label: '会社やこのアンケートへの一言（なくても大丈夫です）' },
    ],
  },
]

export const ITEMS = SECTIONS.flatMap(s => s.items)
export const itemByKey = Object.fromEntries(ITEMS.map(i => [i.key, i]))

export function visible(item, a) { return !item.showIf || item.showIf(a) }
export function optionsOf(item, a) { return typeof item.options === 'function' ? item.options(a) : (item.options || []) }

// 所見を書く Claude が読むための、質問と答えの名前の一覧（キャンペーンを作るときに保存する）
export function labelsSnapshot() {
  const out = { version: VERSION, items: {} }
  for (const it of ITEMS) {
    const opts = typeof it.options === 'function' ? null : it.options
    out.items[it.key] = { label: it.label, ...(opts ? { options: Object.fromEntries(opts.map(o => [String(o.v), o.t])) } : {}) }
  }
  return out
}
