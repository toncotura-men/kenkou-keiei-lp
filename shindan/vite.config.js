import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// 健康と働き方の診断（HAKI pro）。本番は haki-pro.com/kenkou-keiei/。
// 公開は `npm run publish`：組み立てた物を haki-pro-website の kenkou-keiei/k/ に入れ、haki-pro-website の main に入れると公開される
// （PUMPS のアプリ・公開先は一切通らない）。読み込む物は /kenkou-keiei/k/ の下から取る
export default defineConfig({
  plugins: [react()],
  // 親フォルダ（健康経営の LP）の見た目の設定（Tailwind）を読み込まない
  css: { postcss: { plugins: [] } },
  experimental: {
    renderBuiltUrl(filename, { hostType }) {
      if (hostType === 'html') return '/kenkou-keiei/k/' + filename
      return undefined
    },
  },
  build: { rollupOptions: { input: { kenko: 'kenko.html', kenkoAdmin: 'kenko-admin.html' } } },
})
