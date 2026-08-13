import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'icon.svg'],
      manifest: {
        name: 'SKALA Weather',
        short_name: 'SKALA Weather',
        description: '실시간 날씨 대시보드 — 도시 검색, 즐겨찾기, 세차 타이밍 추천',
        lang: 'ko',
        theme_color: '#4a90e2',
        background_color: '#ffffff',
        display: 'standalone',
        start_url: '/',
        icons: [
          {
            src: 'icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      // API 응답(실시간 날씨)은 캐시하지 않는다 — 오프라인에서 오래된 날씨를 보여주면 오히려 혼란을 준다.
      // 앱 셸(정적 자산)만 미리 캐시해서, 오프라인일 때도 화면 자체는 뜨고 에러 문구로 안내한다.
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,ico}'],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
