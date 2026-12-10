import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base を './' にして、どのアドレスの下に置いても動くようにする（画面の切りかえは # で行う）
export default defineConfig({ plugins: [react()], base: './' })
