import react from '@vitejs/plugin-react'
import { imagetools } from 'vite-imagetools'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // 預設 include 只認小寫副檔名；手機常給 .JPG，要不分大小寫
  plugins: [react(), imagetools({ include: /^[^?]+\.(avif|gif|heif|jpe?g|png|tiff|webp)(\?.*)?$/i })],
  test: { environment: 'jsdom', setupFiles: ['src/test/setup.ts'] },
})
