import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'

// 현재는 axios를 모킹한 순수 로직(서비스/유틸) 단위 테스트만 다루므로 DOM 환경(jsdom) 없이
// 가벼운 node 환경으로 충분하다. 나중에 컴포넌트 테스트를 추가하려면 jsdom + @vue/test-utils가 필요하다.
export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.js'],
  },
})
