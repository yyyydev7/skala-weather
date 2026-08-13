<script setup>
// NotFoundView: 정의되지 않은 경로 접근 시 catch-all 라우트로 노출되는 404 페이지
import { useRouter } from 'vue-router'

const router = useRouter()

function goHome() {
  router.push('/')
}
</script>

<template>
  <div class="not-found">
    <p class="not-found__emoji">🌞❓</p>
    <h2 class="not-found__title">페이지를 찾을 수 없습니다.</h2>
    <p class="not-found__desc">요청하신 주소가 존재하지 않거나,<br />아직 개발되지 않았습니다.</p>
    <button type="button" class="not-found__home-btn" @click="goHome">날씨 메인으로 이동</button>
  </div>
</template>

<style scoped>
.not-found {
  max-width: 360px;
  margin: 40px auto 0;
  padding: 32px 24px;
  text-align: center;
  background-color: var(--color-surface);
  border: 1px solid var(--color-card-border);
  border-radius: 12px;
  box-shadow: var(--shadow-card);
}

.not-found__emoji {
  margin: 0 0 12px;
  font-size: 2rem;
}

.not-found__title {
  margin: 0 0 8px;
  color: var(--color-text-strong);
}

.not-found__desc {
  margin: 0 0 20px;
  color: var(--color-text-muted);
  font-size: 0.9rem;
  line-height: 1.6;
}

.not-found__home-btn {
  width: 100%;
  padding: 12px;
  font-size: 0.95rem;
  font-weight: 600;
  color: #ffffff;
  background-color: var(--color-accent);
  border: none;
  border-radius: 10px;
  cursor: pointer;
}

.not-found__home-btn:hover {
  background-color: var(--color-accent-hover);
}
</style>
