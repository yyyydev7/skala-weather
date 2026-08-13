<script setup>
// WeatherHero: 홈 화면 맨 위에 "대표 도시"(내가 추가한 도시 목록의 첫 번째)를 큼직하게 보여준다.
// 드래그로 순서를 바꾸면 히어로에 뜨는 도시도 함께 바뀐다.
import { computed } from 'vue'
import { useConfigStore } from '@/stores/configStore'

const props = defineProps({
  city: {
    type: Object,
    required: true,
  },
})

const emit = defineEmits(['click-detail'])

const configStore = useConfigStore()

function toDisplayUnit(rawTemp) {
  if (configStore.unit === 'fahrenheit') return Math.round((rawTemp * 9) / 5 + 32)
  return rawTemp
}

const displayTemp = computed(() => toDisplayUnit(props.city.temperature))
const displayFeelsLike = computed(() => toDisplayUnit(props.city.feelsLike))
</script>

<template>
  <section
    class="weather-hero"
    :class="`weather-theme--${city.conditionTheme ?? 'clouds'}`"
    @click="emit('click-detail', city)"
  >
    <div class="weather-hero__main">
      <span class="weather-hero__icon-badge">
        <span class="weather-hero__icon">{{ city.conditionIcon }}</span>
      </span>
      <div class="weather-hero__text">
        <p class="weather-hero__eyebrow">📍 {{ city.region || '내 대표 도시' }}</p>
        <h2 class="weather-hero__name">{{ city.name }}</h2>
        <p class="weather-hero__condition">{{ city.condition }}</p>
      </div>
      <p class="weather-hero__temp">
        {{ displayTemp }}<span>{{ configStore.unitSymbol }}</span>
      </p>
    </div>

    <div class="weather-hero__stats">
      <div class="weather-hero__stat">
        <span class="weather-hero__stat-label">체감</span>
        <span class="weather-hero__stat-value">{{ displayFeelsLike }}{{ configStore.unitSymbol }}</span>
      </div>
      <div class="weather-hero__stat">
        <span class="weather-hero__stat-label">습도</span>
        <span class="weather-hero__stat-value">{{ city.humidity }}%</span>
      </div>
      <div class="weather-hero__stat">
        <span class="weather-hero__stat-label">바람</span>
        <span class="weather-hero__stat-value">{{ city.windSpeed }}m/s</span>
      </div>
      <button type="button" class="weather-hero__detail-btn" @click.stop="emit('click-detail', city)">
        상세보기 →
      </button>
    </div>
  </section>
</template>

<style scoped>
.weather-hero {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 28px 32px;
  margin-bottom: 24px;
  background: var(--theme-wash), var(--color-surface);
  background-repeat: no-repeat;
  border: 1px solid var(--color-card-border);
  border-radius: 20px;
  box-shadow: var(--shadow-card);
  cursor: pointer;
  overflow: hidden;
  transition:
    transform 0.18s ease,
    box-shadow 0.18s ease;
}

.weather-hero:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-card-hover);
}

.weather-hero__main {
  display: flex;
  align-items: center;
  gap: 20px;
}

.weather-hero__icon-badge {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 92px;
  height: 92px;
  background: var(--theme-icon-bg);
  border-radius: 50%;
  box-shadow: 0 8px 20px color-mix(in srgb, var(--theme-accent) 40%, transparent);
}

.weather-hero__icon {
  font-size: 2.9rem;
  line-height: 1;
  filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.12));
}

.weather-hero__text {
  flex: 1;
  min-width: 0;
}

.weather-hero__eyebrow {
  margin: 0;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--color-text-muted);
}

.weather-hero__name {
  margin: 2px 0 0;
  font-size: 1.8rem;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--color-text-strong);
}

.weather-hero__condition {
  margin: 2px 0 0;
  font-size: 0.95rem;
  color: var(--color-text-secondary);
}

.weather-hero__temp {
  flex-shrink: 0;
  margin: 0;
  font-size: 3.2rem;
  font-weight: 800;
  letter-spacing: -0.03em;
  color: var(--color-text-strong);
}

.weather-hero__temp span {
  margin-left: 2px;
  font-size: 1.4rem;
  font-weight: 600;
  color: var(--color-text-muted);
}

.weather-hero__stats {
  display: flex;
  align-items: center;
  gap: 24px;
  padding-top: 16px;
  border-top: 1px solid var(--color-card-border);
}

.weather-hero__stat {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.weather-hero__stat-label {
  font-size: 0.75rem;
  color: var(--color-text-muted);
}

.weather-hero__stat-value {
  font-size: 1rem;
  font-weight: 700;
  color: var(--color-text-strong);
}

.weather-hero__detail-btn {
  margin-left: auto;
  padding: 10px 18px;
  font-size: 0.85rem;
  font-weight: 700;
  color: #ffffff;
  background-color: var(--theme-accent);
  border: none;
  border-radius: 999px;
  cursor: pointer;
}

@media (max-width: 620px) {
  .weather-hero {
    padding: 22px 20px;
  }

  .weather-hero__main {
    flex-wrap: wrap;
  }

  .weather-hero__temp {
    margin-left: auto;
  }

  .weather-hero__stats {
    flex-wrap: wrap;
    gap: 16px;
  }

  .weather-hero__detail-btn {
    margin-left: 0;
    width: 100%;
  }
}
</style>
