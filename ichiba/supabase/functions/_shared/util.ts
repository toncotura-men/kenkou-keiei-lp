// 窓口どうしで使う部品：Stripe への問い合わせ・Supabase の接続・返事の形
import { createClient, SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4'

export const SITE_URL = Deno.env.get('SITE_URL') ?? 'http://localhost:5173'
const STRIPE_KEY = Deno.env.get('STRIPE_SECRET_KEY') ?? ''

export const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

export function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
}
export function fail(message: string, status = 400) {
  return json({ error: message }, status)
}

// 権限を通さない接続（決済の窓口だけが使う）
export function admin(): SupabaseClient {
  return createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  })
}

// 呼んだ人を確かめる
export async function caller(req: Request) {
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer /, '')
  if (!token) return null
  const { data, error } = await admin().auth.getUser(token)
  if (error || !data.user) return null
  return data.user
}

// Stripe の API はフォームの形で送る（a[b][0]=c のような入れ子）
function form(obj: Record<string, unknown>, prefix = '', out = new URLSearchParams()) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue
    const key = prefix ? `${prefix}[${k}]` : k
    if (typeof v === 'object') form(v as Record<string, unknown>, key, out)
    else out.append(key, String(v))
  }
  return out
}

export async function stripe(path: string, params: Record<string, unknown> = {}, opts: { method?: string; idempotencyKey?: string } = {}) {
  if (!STRIPE_KEY) throw new Error('STRIPE_SECRET_KEY が設定されていません')
  const method = opts.method ?? 'POST'
  const body = method === 'GET' ? undefined : form(params)
  const url = `https://api.stripe.com/v1/${path}` + (method === 'GET' && Object.keys(params).length ? `?${form(params)}` : '')
  const headers: Record<string, string> = {
    Authorization: `Bearer ${STRIPE_KEY}`,
    'Content-Type': 'application/x-www-form-urlencoded',
    'Stripe-Version': '2024-06-20',
  }
  if (opts.idempotencyKey) headers['Idempotency-Key'] = opts.idempotencyKey
  const res = await fetch(url, { method, headers, body })
  const data = await res.json()
  if (!res.ok) throw new Error(data?.error?.message ?? `Stripe の返事がエラーです（${res.status}）`)
  return data
}

// Stripe からの通知が本物か確かめる（Stripe-Signature の t= と v1= を HMAC-SHA256 で照合）
export async function verifyStripeSignature(payload: string, header: string | null, secret: string, toleranceSec = 300) {
  if (!header) return false
  const parts = Object.fromEntries(header.split(',').map((p) => p.split('=') as [string, string]))
  const sigs = header.split(',').filter((p) => p.startsWith('v1=')).map((p) => p.slice(3))
  const t = Number(parts.t)
  if (!t || Math.abs(Date.now() / 1000 - t) > toleranceSec) return false
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const mac = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${t}.${payload}`))
  const hex = [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, '0')).join('')
  return sigs.some((s) => timingSafeEqual(s, hex))
}
function timingSafeEqual(a: string, b: string) {
  if (a.length !== b.length) return false
  let r = 0
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return r === 0
}
