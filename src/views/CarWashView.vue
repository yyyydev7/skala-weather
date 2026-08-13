<script setup>
// CarWashView: '/car-wash' — 5일 예보(강수확률) + 대기질 예보(미세먼지)를 조합해
// 등록된 도시 중 하나를 골라 "세차하기 좋은 날"을 추천한다.
import { ref, computed, watch, onMounted } from 'vue'
import BaseDashboardCard from '@/components/exercise/BaseDashboardCard.vue'
import { fetchForecast, fetchAirPollutionForecast } from '@/services/weatherApi'
import { buildCarWashPlan, findBestWindowToday, getNextRainInfo } from '@/utils/carWashAdvisor'
import { useConfigStore } from '@/stores/configStore'
import { useWeatherStore } from '@/stores/weatherStore'
import { useCarWashLogStore } from '@/stores/carWashLogStore'

const configStore = useConfigStore()
const weatherStore = useWeatherStore()
const carWashLogStore = useCarWashLogStore()

// day.avgTemp는 항상 섭씨 원본이며, 화면 표시 시점에만 단위를 변환한다.
function toDisplayTemp(rawTemp) {
  if (rawTemp === undefined || rawTemp === null) return null
  if (configStore.unit === 'fahrenheit') {
    return Math.round((rawTemp * 9) / 5 + 32)
  }
  return rawTemp
}

const DAY_MS = 24 * 60 * 60 * 1000
const WASH_REMINDER_DAYS = 7 // 이 정도 지나면 "슬슬 세차할 때"로 안내한다(경험적 기준 — 주 1회 세차 통념)

// 마지막 세차 이후 며칠이 지났는지. 기록이 없으면 null.
const daysSinceWash = computed(() => {
  if (!carWashLogStore.lastWashedAt) return null
  return Math.floor((Date.now() - carWashLogStore.lastWashedAt) / DAY_MS)
})

const lastWashedLabel = computed(() => {
  if (!carWashLogStore.lastWashedAt) return ''
  const date = new Date(carWashLogStore.lastWashedAt)
  return `${date.getMonth() + 1}/${date.getDate()}`
})

const selectedCityId = ref(weatherStore.savedCities[0]?.cityId ?? '')
const plan = ref([])
const bestWindow = ref(null)
const nextRain = ref(null)
const isLoading = ref(false)
const error = ref('')

const selectedCity = computed(
  () => weatherStore.savedCities.find((city) => city.cityId === selectedCityId.value) ?? null,
)

// 오래 지났고 + 오늘 날씨도 괜찮으면 적극적으로, 아니면 담담하게 리마인드한다.
const washReminderMessage = computed(() => {
  if (daysSinceWash.value === null || daysSinceWash.value < WASH_REMINDER_DAYS) return null
  const isGoodToday = bestWindow.value && bestWindow.value.level <= 1
  return isGoodToday
    ? `세차한 지 ${daysSinceWash.value}일 지났고, 마침 오늘 날씨도 좋아요! 지금이 딱이에요 🚗✨`
    : `세차한 지 ${daysSinceWash.value}일 지났어요. 아래에서 세차하기 좋은 날을 확인해보세요.`
})

const LEVEL_CLASS = ['car-wash-day--good', 'car-wash-day--fair', 'car-wash-day--caution', 'car-wash-day--bad']

async function loadPlan() {
  const city = selectedCity.value
  if (!city) {
    plan.value = []
    bestWindow.value = null
    nextRain.value = null
    return
  }

  isLoading.value = true
  error.value = ''
  try {
    const [forecast, pollution] = await Promise.all([
      fetchForecast({ lat: city.lat, lon: city.lon }),
      fetchAirPollutionForecast({ lat: city.lat, lon: city.lon }),
    ])
    plan.value = buildCarWashPlan(forecast, pollution)
    bestWindow.value = findBestWindowToday(forecast, pollution)
    nextRain.value = getNextRainInfo(forecast)
  } catch (err) {
    console.error('세차 추천 정보를 불러오지 못했습니다:', err)
    error.value = '세차 추천 정보를 불러오지 못했습니다. 잠시 후 다시 시도해주세요.'
    plan.value = []
    bestWindow.value = null
    nextRain.value = null
  } finally {
    isLoading.value = false
  }
}

onMounted(loadPlan)
watch(selectedCityId, loadPlan)

// 홈에서 도시를 추가/삭제한 뒤 이 화면으로 넘어온 경우에도 선택값을 최신 목록에 맞게 보정한다.
watch(
  () => weatherStore.savedCities,
  (cities) => {
    if (!cities.some((city) => city.cityId === selectedCityId.value)) {
      selectedCityId.value = cities[0]?.cityId ?? ''
    }
  },
)
</script>

<template>
  <div class="car-wash">
    <BaseDashboardCard icon="🚿" title="세차 타이밍 추천">
      <p class="car-wash__lead">
        앞으로 5일간의 강수확률과 미세먼지 예보를 분석해서, 세차하기 좋은 날을 추천해 드려요.
      </p>

      <p v-if="weatherStore.savedCities.length === 0" class="car-wash__empty">
        먼저 <RouterLink to="/">날씨 대시보드</RouterLink>에서 도시를 검색해 추가해 주세요.
      </p>

      <template v-else>
        <label class="car-wash__select-label">
          도시 선택
          <select v-model="selectedCityId" class="car-wash__select">
            <option v-for="city in weatherStore.savedCities" :key="city.cityId" :value="city.cityId">
              {{ city.name }}
            </option>
          </select>
        </label>

        <p v-if="isLoading" class="car-wash__status">예보를 불러오는 중...</p>
        <p v-else-if="error" class="car-wash__status car-wash__status--error">⚠️ {{ error }}</p>

        <template v-else>
          <p v-if="washReminderMessage" class="car-wash__reminder">🔔 {{ washReminderMessage }}</p>

          <div class="car-wash__insights">
            <div class="car-wash__insight">
              <p class="car-wash__insight-label">🕐 오늘의 베스트 타임</p>
              <p v-if="bestWindow" class="car-wash__insight-value">
                {{ bestWindow.startLabel }} ~ {{ bestWindow.endLabel }}
                <span class="car-wash__insight-tag">{{ bestWindow.icon }} {{ bestWindow.label }}</span>
              </p>
              <p v-else class="car-wash__insight-value car-wash__insight-value--muted">
                오늘 남은 예보가 없어요. 아래에서 다른 날을 확인해보세요.
              </p>
            </div>

            <div class="car-wash__insight">
              <p class="car-wash__insight-label">☔ 다음 비까지</p>
              <p v-if="nextRain?.hasRain" class="car-wash__insight-value">
                앞으로 {{ nextRain.hoursUntil }}시간
                <span class="car-wash__insight-tag">{{ nextRain.timeLabel }}쯤 비 예상</span>
              </p>
              <p v-else class="car-wash__insight-value">
                5일 내 비 소식 없음 <span class="car-wash__insight-tag">🎉 맘껏 세차하세요</span>
              </p>
            </div>

            <div class="car-wash__insight car-wash__insight--log">
              <p class="car-wash__insight-label">🧼 마지막 세차</p>
              <p v-if="daysSinceWash !== null" class="car-wash__insight-value">
                {{ daysSinceWash }}일 전
                <span class="car-wash__insight-tag">{{ lastWashedLabel }}</span>
              </p>
              <p v-else class="car-wash__insight-value car-wash__insight-value--muted">기록 없음</p>
              <div class="car-wash__wash-actions">
                <button type="button" class="car-wash__wash-btn" @click="carWashLogStore.markWashedToday()">
                  ✅ 오늘 세차함
                </button>
                <button
                  v-if="daysSinceWash !== null"
                  type="button"
                  class="car-wash__wash-undo-btn"
                  @click="carWashLogStore.clearLog()"
                >
                  ↩️ 기록 취소
                </button>
              </div>
            </div>
          </div>

          <div class="car-wash__grid">
            <article
              v-for="day in plan"
              :key="day.dateKey"
              class="car-wash-day"
              :class="LEVEL_CLASS[day.level]"
            >
              <p class="car-wash-day__date">{{ day.label }}</p>
              <p class="car-wash-day__icon">{{ day.icon }}</p>
              <p class="car-wash-day__recommend">{{ day.recommendation }}</p>
              <p class="car-wash-day__reason">{{ day.reason }}</p>
              <dl class="car-wash-day__stats">
                <dt>강수확률</dt>
                <dd>{{ Math.round(day.maxPop * 100) }}%</dd>
                <dt>미세먼지(PM2.5)</dt>
                <dd>{{ day.avgPm25 !== null ? `${day.avgPm25}㎍/㎥ (${day.airLabel})` : '정보 없음' }}</dd>
                <dt>평균 기온</dt>
                <dd>{{ toDisplayTemp(day.avgTemp) }}{{ configStore.unitSymbol }}</dd>
              </dl>
            </article>
          </div>
        </template>
      </template>
    </BaseDashboardCard>
  </div>
</template>

<style scoped>
.car-wash {
  max-width: 960px;
  margin: 0 auto;
}

.car-wash__lead {
  margin: 0 0 16px;
  color: var(--color-text-secondary);
  line-height: 1.6;
}

.car-wash__empty {
  margin: 0;
  color: var(--color-text-muted);
  font-size: 0.9rem;
}

.car-wash__empty a {
  color: var(--color-accent);
  font-weight: 600;
}

.car-wash__select-label {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--color-text-strong);
}

.car-wash__select {
  padding: 8px 12px;
  font-size: 0.9rem;
  color: var(--color-text);
  background-color: var(--color-surface);
  border: 1px solid var(--color-input-border);
  border-radius: 8px;
}

.car-wash__reminder {
  margin: 0 0 16px;
  padding: 12px 16px;
  color: var(--color-success-text);
  background-color: var(--color-success-bg);
  border: 1px solid var(--color-card-border);
  border-radius: 10px;
  font-size: 0.9rem;
  font-weight: 600;
}

.car-wash__insights {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 12px;
  margin-bottom: 20px;
}

.car-wash__insight {
  padding: 14px 16px;
  background: var(--color-accent-soft);
  border: 1px solid var(--color-card-border);
  border-radius: 12px;
}

.car-wash__insight--log {
  display: flex;
  flex-direction: column;
}

.car-wash__wash-actions {
  display: flex;
  align-self: flex-start;
  gap: 8px;
  margin-top: 10px;
}

.car-wash__wash-btn,
.car-wash__wash-undo-btn {
  padding: 6px 14px;
  font-size: 0.8rem;
  font-weight: 700;
  border: none;
  border-radius: 999px;
  cursor: pointer;
}

.car-wash__wash-btn {
  color: #ffffff;
  background-color: var(--color-success);
}

.car-wash__wash-btn:hover {
  background-color: var(--color-success-hover);
}

.car-wash__wash-undo-btn {
  color: var(--color-text-muted);
  background-color: var(--color-surface);
  border: 1px solid var(--color-input-border);
}

.car-wash__wash-undo-btn:hover {
  color: var(--color-danger-text);
  border-color: var(--color-danger-text);
}

.car-wash__insight-label {
  margin: 0 0 6px;
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--color-text-muted);
}

.car-wash__insight-value {
  margin: 0;
  font-size: 1.1rem;
  font-weight: 800;
  color: var(--color-text-strong);
}

.car-wash__insight-value--muted {
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--color-text-muted);
}

.car-wash__insight-tag {
  display: inline-block;
  margin-left: 6px;
  padding: 2px 8px;
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--color-accent);
  background-color: var(--color-surface);
  border-radius: 999px;
  vertical-align: middle;
}

.car-wash__status {
  margin: 0;
  color: var(--color-text-muted);
  font-size: 0.9rem;
}

.car-wash__status--error {
  color: var(--color-danger-text);
}

.car-wash__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
  gap: 16px;
}

.car-wash-day {
  padding: 18px 16px;
  background-color: var(--color-surface-muted);
  border: 1px solid var(--color-card-border);
  border-left: 4px solid var(--color-icon-muted);
  border-radius: 12px;
  text-align: center;
  transition:
    transform 0.18s ease,
    box-shadow 0.18s ease;
}

.car-wash-day:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-card-hover);
}

.car-wash-day--good {
  border-left-color: var(--color-success);
  background-color: var(--color-success-bg);
}

.car-wash-day--fair {
  border-left-color: var(--color-warning);
  background-color: var(--color-warning-bg);
}

.car-wash-day--caution,
.car-wash-day--bad {
  border-left-color: var(--color-danger);
  background-color: var(--color-danger-bg);
}

.car-wash-day__date {
  margin: 0 0 6px;
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--color-text-muted);
}

.car-wash-day__icon {
  margin: 0;
  font-size: 2rem;
  line-height: 1;
}

.car-wash-day__recommend {
  margin: 6px 0 4px;
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--color-text-strong);
}

.car-wash-day__reason {
  margin: 0 0 12px;
  min-height: 2.4em;
  font-size: 0.78rem;
  color: var(--color-text-secondary);
  line-height: 1.4;
}

.car-wash-day__stats {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 4px 8px;
  margin: 0;
  text-align: left;
  font-size: 0.78rem;
}

.car-wash-day__stats dt {
  color: var(--color-text-muted);
}

.car-wash-day__stats dd {
  margin: 0;
  font-weight: 600;
  color: var(--color-text-strong);
}
</style>
