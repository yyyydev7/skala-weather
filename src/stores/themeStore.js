import { ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { readPersisted, writePersisted } from '@/utils/persist'

const STORAGE_KEY = 'skala-weather:theme'

// theme: 'system'(기본, OS 설정을 따름) | 'light' | 'dark'
// 사용자가 헤더에서 명시적으로 고른 값만 localStorage에 저장하고, 없으면 시스템 설정을 그대로 따른다.
export const useThemeStore = defineStore('theme', () => {
  const theme = ref(readPersisted(STORAGE_KEY, 'system'))

  function applyTheme(value) {
    if (typeof document === 'undefined') return
    if (value === 'system') {
      delete document.documentElement.dataset.theme
    } else {
      document.documentElement.dataset.theme = value
    }
  }

  watch(
    theme,
    (value) => {
      writePersisted(STORAGE_KEY, value)
      applyTheme(value)
    },
    { immediate: true },
  )

  function systemPrefersDark() {
    return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches
  }

  // 현재 화면에 실제로 적용되고 있는 테마('system'일 때는 OS 설정을 반영)를 기준으로 라이트/다크를 오간다.
  function toggleTheme() {
    const effective = theme.value === 'system' ? (systemPrefersDark() ? 'dark' : 'light') : theme.value
    theme.value = effective === 'dark' ? 'light' : 'dark'
  }

  return { theme, toggleTheme }
})
