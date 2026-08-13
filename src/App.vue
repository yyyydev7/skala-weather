<script setup>
import { RouterLink, RouterView } from 'vue-router'
import ThemeToggler from '@/components/exercise/ThemeToggler.vue'
import UnitToggler from '@/components/exercise/UnitToggler.vue'
</script>

<template>
  <div class="app-shell">
    <header class="app-header">
      <div class="app-header__bar">
        <RouterLink to="/" class="app-header__brand">
          <img src="/icon.svg" alt="" class="app-header__logo" width="32" height="32" />
          <h1 class="app-header__title">SKALA Weather</h1>
        </RouterLink>

        <nav class="app-nav">
          <RouterLink class="app-nav__link" to="/">🌈 날씨 대시보드</RouterLink>
          <RouterLink class="app-nav__link" to="/stats">📊 날씨 통계</RouterLink>
          <RouterLink class="app-nav__link" to="/car-wash">🚿 세차 추천</RouterLink>
          <RouterLink class="app-nav__link" to="/about">ℹ️ 서비스 소개</RouterLink>
        </nav>

        <div class="app-header__actions">
          <UnitToggler />
          <ThemeToggler />
        </div>
      </div>
    </header>

    <main class="app-main">
      <RouterView v-slot="{ Component, route }">
        <Transition name="page" mode="out-in">
          <!-- route.path만 키로 쓴다 — fullPath(쿼리스트링 포함)를 쓰면 검색어(?q=...)처럼
               같은 페이지 안에서 바뀌는 쿼리마다 컴포넌트가 통째로 재생성돼 입력 포커스가 끊긴다. -->
          <component :is="Component" :key="route.path" />
        </Transition>
      </RouterView>
    </main>
  </div>
</template>

<style scoped>
.app-shell {
  min-height: 100vh;
}

.app-header {
  position: sticky;
  top: 0;
  z-index: 20;
  background: linear-gradient(135deg, var(--color-accent-soft) 0%, var(--color-surface) 60%);
  border-bottom: 1px solid var(--color-border);
  backdrop-filter: blur(10px);
}

.app-header__bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  max-width: 1200px;
  margin: 0 auto;
  padding: 14px 32px;
  flex-wrap: wrap;
}

.app-header__brand {
  display: flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
  transition: opacity 0.15s ease;
}

.app-header__brand:hover {
  opacity: 0.85;
}

.app-header__logo {
  display: block;
  border-radius: 8px;
  box-shadow: var(--shadow-card);
}

.app-header__title {
  margin: 0;
  font-size: 1.2rem;
  font-weight: 800;
  letter-spacing: -0.01em;
  color: var(--color-heading);
  white-space: nowrap;
}

.app-nav {
  display: flex;
  gap: 28px;
  flex-wrap: wrap;
}

.app-nav__link {
  padding-bottom: 4px;
  font-size: 0.95rem;
  font-weight: 600;
  color: var(--color-text);
  text-decoration: none;
  border-bottom: 2px solid transparent;
  white-space: nowrap;
  transition:
    color 0.15s ease,
    border-color 0.15s ease;
}

.app-nav__link:hover {
  color: var(--color-accent);
}

.app-nav__link.router-link-active {
  color: var(--color-accent);
  border-bottom-color: var(--color-accent);
}

.app-header__actions {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-left: auto;
}

.app-main {
  max-width: 1200px;
  margin: 0 auto;
  padding: 32px 32px 56px;
}

@media (max-width: 720px) {
  .app-header__bar {
    justify-content: center;
    text-align: center;
    padding: 14px 20px;
  }

  .app-header__actions {
    margin-left: 0;
  }

  .app-main {
    padding: 24px 16px 40px;
  }
}
</style>
