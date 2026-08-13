<script setup>
// WeatherAboutView: 서비스 소개용 정적 페이지
import { useRouter } from 'vue-router'
import BaseDashboardCard from '@/components/exercise/BaseDashboardCard.vue'

const router = useRouter()

function goHome() {
  router.push('/')
}
</script>

<template>
  <div class="weather-about">
    <BaseDashboardCard icon="ℹ️" title="서비스 소개">
      <p class="weather-about__lead">
        SKALA Weather는 Vue 3 기반으로 제작된 실시간 날씨 대시보드입니다. OpenWeatherMap API로 전 세계
        어느 도시든 검색해서 내 목록에 담아두고, 실시간 기온·습도·풍속을 확인할 수 있어요.
      </p>
      <ul class="weather-about__list">
        <li>🔍 도시 이름 검색 또는 📍 내 위치로 대시보드에 추가/삭제, 드래그로 순서 변경</li>
        <li>⭐ 즐겨찾기, 📊 통계, 🌡️ 섭씨/화씨 단위 전환, 🌙 다크 모드 — 새로고침해도 그대로 유지</li>
        <li>🕐 시간별 날씨(48시간)와 일출·일몰·체감온도·기압까지 확인</li>
        <li>🚿 강수확률·미세먼지 예보를 분석한 세차 타이밍 추천</li>
      </ul>
    </BaseDashboardCard>

    <button type="button" class="weather-about__home-btn" @click="goHome">
      대시보드 홈으로 이동
    </button>
  </div>
</template>

<style scoped>
.weather-about {
  max-width: 720px;
  margin: 0 auto;
  text-align: center;
}

.weather-about :deep(.dashboard-card) {
  text-align: left;
}

.weather-about__lead {
  margin: 0 0 12px;
  color: var(--color-text-strong);
  line-height: 1.6;
}

.weather-about__list {
  margin: 0;
  padding-left: 20px;
  color: var(--color-text-secondary);
  font-size: 0.9rem;
  line-height: 1.8;
}

.weather-about__list code {
  padding: 2px 6px;
  background-color: var(--color-highlight-bg);
  border-radius: 4px;
  font-size: 0.85em;
}

.weather-about__home-btn {
  margin-top: 20px;
  padding: 12px 28px;
  font-size: 0.95rem;
  font-weight: 600;
  color: #ffffff;
  background-color: var(--color-accent);
  border: none;
  border-radius: 10px;
  cursor: pointer;
}

.weather-about__home-btn:hover {
  background-color: var(--color-accent-hover);
}
</style>
