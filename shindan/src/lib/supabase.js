import { createClient } from '@supabase/supabase-js'

// データの保存先（Supabase）。無料プランは2つまでしか動かせないため、
// 保存先だけは PUMPS と同じプロジェクトを借りている（表・関数の名前はすべて kenko_ で始まり、PUMPS の表とは別）。
// 有料にして専用の保存先を作ったら、ここ（または Vercel の環境変数）を差し替える
const url = import.meta.env.VITE_SUPABASE_URL || 'https://vazmvcuxmfbhbiakdfoc.supabase.co'
const key = import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZhem12Y3V4bWZiaGJpYWtkZm9jIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc1MzQ0OTgsImV4cCI6MjA5MzExMDQ5OH0.W7Un2MLjgnZn-PXk-Rb02-NwviVxXgtACk5Wu24AkrQ'

export const supabase = createClient(url, key, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'haki-kenko-auth' },
})
