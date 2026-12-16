import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// base './' = jalan di folder mana pun (termasuk https://USERNAME.github.io/NAMA-REPO/)
// SINGLE=1 → satu file HTML mandiri (npm run build:single)
export default defineConfig({
  base: './',
  plugins: [react(), ...(process.env.SINGLE ? [viteSingleFile()] : [])],
})
