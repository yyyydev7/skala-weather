<script setup>
// 검색박스 / 리스트박스가 공통으로 사용하는 카드 UI
// <slot>을 통해 부모(WeatherParent)가 실제 내용(도시 검색, 날씨 현황)을 주입한다.
defineProps({
  icon: {
    type: String,
    default: '',
  },
  title: {
    type: String,
    required: true,
  },
  // 'stack': 세로로 쌓기(기본, 검색창 등) / 'grid': 반응형 타일 그리드(카드 목록 등)
  layout: {
    type: String,
    default: 'stack',
  },
})
</script>

<template>
  <section class="dashboard-card">
    <h2 class="dashboard-card__title">
      <span v-if="icon" class="dashboard-card__icon">{{ icon }}</span>
      {{ title }}
    </h2>
    <div class="dashboard-card__body" :class="`dashboard-card__body--${layout}`">
      <slot />
    </div>
  </section>
</template>

<style scoped>
.dashboard-card {
  background-color: var(--color-surface);
  border: 1px solid var(--color-card-border);
  border-radius: 18px;
  padding: 26px 28px;
  margin-bottom: 24px;
  box-shadow: var(--shadow-card);
  transition: box-shadow 0.2s ease;
}

.dashboard-card__title {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0 0 20px;
  font-size: 1.15rem;
  font-weight: 800;
  letter-spacing: -0.01em;
  color: var(--color-text-strong);
}

.dashboard-card__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  font-size: 1.05rem;
  background: var(--color-accent-soft);
  border-radius: 10px;
  flex-shrink: 0;
}

.dashboard-card__body--stack {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.dashboard-card__body--grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
  gap: 20px;
}
</style>
