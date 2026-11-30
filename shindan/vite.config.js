import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// 健康と働き方の診断（HAKI pro）。本番は haki-pro.com/kenkou-keiei/ で開く（haki-pro-website の vercel.json が取り込む）。
// 読み込む物は /kenkou-keiei/k/ の下から取る（haki-pro.com でもこのプロジェクトのアドレスでも同じ場所に届く）
export default defineConfig({
  plugins: [react()],
  // 親フォルダ（健康経営の LP）の見た目の設定（Tailwind）を読み込まない
  css: { postcss: { plugins: [] } },
  experimental: {
    renderBuiltUrl(filename, { hostType }) {
      if (hostType === 'html' && process.env.VERCEL) return '/kenkou-keiei/k/' + filename
      return undefined
    },
  },
  build: { rollupOptions: { input: { kenko: 'kenko.html', kenkoAdmin: 'kenko-admin.html' } } },
})
