// アドレスとロゴの置き場所。本番は haki-pro.com/kenkou-keiei/ で開く（haki-pro-website の vercel.json が中身を取り込む）。
// 画像・プログラムは /kenkou-keiei/k/ の下から読む（haki-pro.com でも この診断の公開先（Vercel） でも同じアドレスで届く）
const LOCAL = typeof location !== 'undefined' && /^(localhost|127\.)/.test(location.hostname)
export const K = LOCAL ? '' : '/kenkou-keiei/k'
export const LOGO = K + '/kenko/logo-haki.png'
export const LOGO_WHITE = K + '/kenko/logo-haki-white.png'
export const PUBLIC = 'https://haki-pro.com/kenkou-keiei'
export const surveyUrl = code => `${PUBLIC}/?c=${code}`
