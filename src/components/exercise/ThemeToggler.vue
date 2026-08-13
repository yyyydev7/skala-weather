<script setup>
// ThemeToggler: 대시보드 상단(Navigation Bar 옆)에 배치되어 라이트/다크 모드를 전환한다.
import { computed } from 'vue'
import { useThemeStore } from '@/stores/themeStore'

const themeStore = useThemeStore()

// 'system'일 때도 버튼 아이콘/라벨은 실제로 화면에 적용된 테마를 보여준다.
const isDark = computed(() => {
  if (themeStore.theme === 'dark') return true
  if (themeStore.theme === 'light') return false
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches
})
</script>

<template>
  <button
    type="button"
    class="theme-toggler"
    :aria-label="isDark ? '라이트 모드로 전환' : '다크 모드로 전환'"
    @click="themeStore.toggleTheme()"
  >
    {{ isDark ? '🌙 다크' : '☀️ 라이트' }}
  </button>
</template>

<style scoped>
.theme-toggler {
  padding: 6px 12px;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--color-text);
  background-color: var(--color-surface);
  border: 1px solid var(--color-card-border);
  border-radius: 8px;
  cursor: pointer;
  white-space: nowrap;
}

.theme-toggler:hover {
  border-color: var(--color-accent);
}
</style>
