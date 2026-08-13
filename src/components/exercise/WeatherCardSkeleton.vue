<script setup>
// WeatherCard와 같은 자리/크기를 차지하는 로딩 스켈레톤. 실시간 날씨를 기다리는 동안 그리드에 채운다.
import SkeletonBlock from '@/components/exercise/SkeletonBlock.vue'
</script>

<template>
  <div class="weather-card-skeleton" aria-hidden="true">
    <SkeletonBlock width="52px" height="52px" radius="50%" />
    <SkeletonBlock width="70%" height="18px" radius="6px" />
    <SkeletonBlock width="45%" height="13px" radius="6px" />
    <SkeletonBlock width="55%" height="30px" radius="6px" />
    <SkeletonBlock width="100%" height="36px" radius="8px" />
  </div>
</template>

<style scoped>
.weather-card-skeleton {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 28px 20px 20px;
  background-color: var(--color-surface);
  border: 1px solid var(--color-card-border);
  border-radius: 14px;
}

.weather-card-skeleton > :nth-child(4) {
  margin-top: 8px;
  margin-bottom: 8px;
}
</style>
