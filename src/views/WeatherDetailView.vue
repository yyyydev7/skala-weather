<script setup>
// WeatherDetailView: '/weather/:cityId' 동적 경로로 진입하는 상세 페이지.
// router props: true 설정 덕분에 cityId를 props로 그대로 전달받는다.
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import BaseDashboardCard from '@/components/exercise/BaseDashboardCard.vue'
import { fetchForecast } from '@/services/weatherApi'
import { useConfigStore } from '@/stores/configStore'
import { useFavoritesStore } from '@/stores/favoritesStore'
import { useWeatherStore } from '@/stores/weatherStore'
import { buildDailyForecast } from '@/utils/dailyForecast'

const props = defineProps({
  cityId: {
    type: String,
    required: true,
  },
})

const router = useRouter()
const configStore = useConfigStore()
const favoritesStore = useFavoritesStore()
const weatherStore = useWeatherStore()
const city = ref(null)
const isLoading = ref(false)

const hourlyForecast = ref([])
const dailyForecast = ref([])
const isForecastLoading = ref(false)
const forecastError = ref('')

// 마운트 시점에 cityId 기반으로 실시간 날씨를 확인한다.
// 홈 화면에서 이미 불러온 도시라면 스토어 캐시를 그대로 쓰고, 없다면(직접 URL 진입 등) API를 새로 호출한다.
onMounted(async () => {
  const cached = weatherStore.getCityById(props.cityId)
  if (cached) {
    city.value = cached
  } else {
    isLoading.value = true
    city.value = await weatherStore.fetchOne(props.cityId)
    isLoading.value = false
  }

  if (city.value) {
    loadHourlyForecast(city.value)
  }
})

// 시간별 날씨(3시간 간격, 앞으로 48시간)와 5일 요약을 같은 예보 데이터에서 함께 뽑아낸다.
// 현재 날씨 조회와는 독립적으로 실패해도 나머지 상세 정보는 그대로 보여준다.
async function loadHourlyForecast({ lat, lon }) {
  isForecastLoading.value = true
  forecastError.value = ''
  try {
    const list = await fetchForecast({ lat, lon })
    hourlyForecast.value = list.slice(0, 16)
    dailyForecast.value = buildDailyForecast(list)
  } catch (err) {
    console.error('시간별 예보를 불러오지 못했습니다:', err)
    forecastError.value = '시간별 예보를 불러오지 못했습니다.'
    hourlyForecast.value = []
    dailyForecast.value = []
  } finally {
    isForecastLoading.value = false
  }
}

// "지금"과 같은 날이면 "15시", 다음날은 "내일 03시", 그 이후는 "8/16 03시"처럼 날짜를 함께 보여준다.
function formatHourLabel(ms) {
  const date = new Date(ms)
  const now = new Date()
  const dayDiff = Math.round(
    (new Date(date.getFullYear(), date.getMonth(), date.getDate()) -
      new Date(now.getFullYear(), now.getMonth(), now.getDate())) /
      86400000,
  )
  const hour = date.getHours()
  if (dayDiff <= 0) return `${hour}시`
  if (dayDiff === 1) return `내일 ${hour}시`
  return `${date.getMonth() + 1}/${date.getDate()} ${hour}시`
}

// 공유 링크 등으로 아직 내 목록에 없는 도시를 보는 경우 "추가" 버튼을 노출한다.
const isCitySaved = computed(() => weatherStore.isSaved(props.cityId))

function addToMyList() {
  if (!city.value) return
  weatherStore.addCity({
    lat: city.value.lat,
    lon: city.value.lon,
    name: city.value.name,
    country: city.value.country,
    state: city.value.state,
  })
}

// city.temperature/feelsLike는 섭씨 원본 값이며, 화면 표시 시점에만 단위를 변환한다.
function toDisplayUnit(rawTemp) {
  if (rawTemp === undefined || rawTemp === null) return null
  if (configStore.unit === 'fahrenheit') {
    return Math.round((rawTemp * 9) / 5 + 32)
  }
  return rawTemp
}

const displayTemp = computed(() => toDisplayUnit(city.value?.temperature))
const displayFeelsLike = computed(() => toDisplayUnit(city.value?.feelsLike))

// sunrise/sunset은 UTC 기준 타임스탬프라, 그 도시의 UTC 오프셋(timezoneOffset)을 더해
// "그 도시 현지 시각"으로 변환해서 보여준다(사용자 브라우저 시간대와 무관하게 정확함).
function formatCityTime(unixMs, tzOffsetSeconds) {
  if (!unixMs) return '정보 없음'
  const shifted = new Date(unixMs + tzOffsetSeconds * 1000)
  const hours = String(shifted.getUTCHours()).padStart(2, '0')
  const minutes = String(shifted.getUTCMinutes()).padStart(2, '0')
  return `${hours}:${minutes}`
}

const sunriseLabel = computed(() =>
  city.value ? formatCityTime(city.value.sunrise, city.value.timezoneOffset) : '',
)
const sunsetLabel = computed(() =>
  city.value ? formatCityTime(city.value.sunset, city.value.timezoneOffset) : '',
)

function goHome() {
  router.push('/')
}
</script>

<template>
  <div class="weather-detail">
    <BaseDashboardCard v-if="city" icon="📊" title="지역별 상세 기상 관측 정보">
      <div class="weather-detail__content">
        <div class="weather-detail__hero" :class="`weather-theme--${city.conditionTheme ?? 'clouds'}`">
          <div class="weather-detail__hero-actions">
            <button
              type="button"
              class="weather-detail__favorite-btn"
              :class="{ 'weather-detail__favorite-btn--active': favoritesStore.isFavorite(cityId) }"
              :aria-label="favoritesStore.isFavorite(cityId) ? '즐겨찾기 해제' : '즐겨찾기 추가'"
              @click="favoritesStore.toggleFavorite(cityId)"
            >
              {{ favoritesStore.isFavorite(cityId) ? '⭐ 즐겨찾기됨' : '☆ 즐겨찾기 추가' }}
            </button>
            <button
              v-if="!isCitySaved"
              type="button"
              class="weather-detail__save-btn"
              @click="addToMyList"
            >
              🌍 내 목록에 추가
            </button>
          </div>
          <span class="weather-detail__hero-icon-badge">
            <span class="weather-detail__hero-icon">{{ city.conditionIcon }}</span>
          </span>
          <p class="weather-detail__hero-temp">
            {{ displayTemp }}<span>{{ configStore.unitSymbol }}</span>
          </p>
          <p class="weather-detail__hero-condition">{{ city.condition }}</p>
          <p class="weather-detail__hero-feels-like">체감 {{ displayFeelsLike }}{{ configStore.unitSymbol }}</p>
        </div>

        <dl class="weather-detail__info">
          <dt>📍 지정 지역</dt>
          <dd>{{ city.region }}</dd>
          <dt>대기 습도</dt>
          <dd>{{ city.humidity }}%</dd>
          <dt>현재 풍속</dt>
          <dd>{{ city.windSpeed }}m/s</dd>
          <dt>기압</dt>
          <dd>{{ city.pressure }}hPa</dd>
          <dt>🌅 일출</dt>
          <dd>{{ sunriseLabel }}</dd>
          <dt>🌇 일몰</dt>
          <dd>{{ sunsetLabel }}</dd>
        </dl>
      </div>
    </BaseDashboardCard>

    <BaseDashboardCard v-else-if="isLoading" icon="⏳" title="실시간 날씨 조회 중">
      <p class="weather-detail__empty">잠시만 기다려 주세요...</p>
    </BaseDashboardCard>

    <BaseDashboardCard v-else icon="⚠️" title="도시 정보를 찾을 수 없음">
      <p class="weather-detail__empty">
        '{{ cityId }}' 코드에 해당하는 도시가 없거나 날씨 정보를 불러오지 못했습니다.
      </p>
    </BaseDashboardCard>

    <BaseDashboardCard v-if="city" icon="🕐" title="시간별 날씨 (3시간 간격 · 48시간)">
      <p v-if="isForecastLoading" class="weather-detail__empty">시간별 예보를 불러오는 중...</p>
      <p v-else-if="forecastError" class="weather-detail__empty">⚠️ {{ forecastError }}</p>
      <p v-else-if="hourlyForecast.length === 0" class="weather-detail__empty">
        시간별 예보 정보가 없습니다.
      </p>
      <div v-else class="weather-detail__hourly">
        <div v-for="hour in hourlyForecast" :key="hour.dt" class="weather-detail__hour">
          <p class="weather-detail__hour-label">{{ formatHourLabel(hour.dt) }}</p>
          <p class="weather-detail__hour-icon">{{ hour.conditionIcon }}</p>
          <p class="weather-detail__hour-temp">{{ toDisplayUnit(hour.temp) }}°</p>
          <p class="weather-detail__hour-pop">💧{{ Math.round(hour.pop * 100) }}%</p>
        </div>
      </div>
    </BaseDashboardCard>

    <BaseDashboardCard v-if="city" icon="📅" title="5일 예보">
      <p v-if="isForecastLoading" class="weather-detail__empty">예보를 불러오는 중...</p>
      <p v-else-if="forecastError" class="weather-detail__empty">⚠️ {{ forecastError }}</p>
      <p v-else-if="dailyForecast.length === 0" class="weather-detail__empty">
        5일 예보 정보가 없습니다.
      </p>
      <div v-else class="weather-detail__daily">
        <div v-for="day in dailyForecast" :key="day.dateKey" class="weather-detail__day">
          <p class="weather-detail__day-label">{{ day.label }}</p>
          <p class="weather-detail__day-icon">{{ day.conditionIcon }}</p>
          <p class="weather-detail__day-temps">
            <span class="weather-detail__day-max">{{ toDisplayUnit(day.maxTemp) }}°</span>
            <span class="weather-detail__day-min">{{ toDisplayUnit(day.minTemp) }}°</span>
          </p>
          <p class="weather-detail__day-pop">💧{{ Math.round(day.maxPop * 100) }}%</p>
        </div>
      </div>
    </BaseDashboardCard>

    <button type="button" class="weather-detail__back-btn" @click="goHome">
      ← 메인 대시보드로 돌아가기
    </button>
  </div>
</template>

<style scoped>
.weather-detail {
  max-width: 760px;
  margin: 0 auto;
}

.weather-detail__content {
  display: grid;
  grid-template-columns: 200px 1fr;
  gap: 32px;
  align-items: center;
}

.weather-detail__hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 24px 20px;
  background: var(--theme-wash), var(--color-surface);
  background-repeat: no-repeat;
  border-radius: 16px;
  text-align: center;
}

.weather-detail__hero-actions {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 10px;
}

.weather-detail__favorite-btn {
  padding: 4px 12px;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--color-text-muted);
  background-color: var(--color-surface);
  border: 1px solid var(--color-input-border);
  border-radius: 999px;
  cursor: pointer;
  transition:
    color 0.15s ease,
    border-color 0.15s ease;
}

.weather-detail__favorite-btn--active {
  color: var(--color-favorite);
  border-color: var(--color-favorite);
}

.weather-detail__save-btn {
  padding: 4px 12px;
  font-size: 0.8rem;
  font-weight: 600;
  color: #ffffff;
  background-color: var(--color-accent);
  border: none;
  border-radius: 999px;
  cursor: pointer;
}

.weather-detail__save-btn:hover {
  background-color: var(--color-accent-hover);
}

.weather-detail__hero-icon-badge {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100px;
  height: 100px;
  margin-bottom: 4px;
  background: var(--theme-icon-bg);
  border-radius: 50%;
  box-shadow: 0 10px 24px color-mix(in srgb, var(--theme-accent) 40%, transparent);
}

.weather-detail__hero-icon {
  font-size: 3.1rem;
  line-height: 1;
  filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.12));
}

.weather-detail__hero-temp {
  margin: 10px 0 0;
  font-size: 2.75rem;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--color-text-strong);
}

.weather-detail__hero-temp span {
  margin-left: 2px;
  font-size: 1.2rem;
  font-weight: 600;
  color: var(--color-text-muted);
}

.weather-detail__hero-condition {
  margin: 2px 0 0;
  color: var(--color-text-secondary);
}

.weather-detail__hero-feels-like {
  margin: 2px 0 0;
  font-size: 0.85rem;
  color: var(--color-text-muted);
}

.weather-detail__info {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 12px 20px;
  margin: 0;
}

.weather-detail__info dt {
  color: var(--color-text-muted);
  font-size: 0.9rem;
}

.weather-detail__info dd {
  margin: 0;
  font-weight: 600;
  font-size: 1.05rem;
  color: var(--color-text-strong);
}

.weather-detail__empty {
  margin: 0;
  color: var(--color-text-muted);
  font-size: 0.9rem;
}

.weather-detail__hourly {
  display: flex;
  gap: 10px;
  padding-bottom: 4px;
  overflow-x: auto;
}

.weather-detail__hour {
  flex: 0 0 auto;
  padding: 14px 12px;
  min-width: 76px;
  background-color: var(--color-surface-muted);
  border: 1px solid var(--color-card-border);
  border-radius: 12px;
  text-align: center;
  transition:
    transform 0.15s ease,
    border-color 0.15s ease;
}

.weather-detail__hour:hover {
  transform: translateY(-2px);
  border-color: var(--color-accent);
}

.weather-detail__hour-label {
  margin: 0;
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--color-text-muted);
  white-space: nowrap;
}

.weather-detail__hour-icon {
  margin: 8px 0;
  font-size: 1.5rem;
  line-height: 1;
}

.weather-detail__hour-temp {
  margin: 0;
  font-weight: 700;
  color: var(--color-text-strong);
}

.weather-detail__hour-pop {
  margin: 4px 0 0;
  font-size: 0.75rem;
  color: var(--color-accent);
}

.weather-detail__daily {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(110px, 1fr));
  gap: 10px;
}

.weather-detail__day {
  padding: 14px 10px;
  background-color: var(--color-surface-muted);
  border: 1px solid var(--color-card-border);
  border-radius: 12px;
  text-align: center;
  transition:
    transform 0.15s ease,
    border-color 0.15s ease;
}

.weather-detail__day:hover {
  transform: translateY(-2px);
  border-color: var(--color-accent);
}

.weather-detail__day-label {
  margin: 0 0 6px;
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--color-text-muted);
  white-space: nowrap;
}

.weather-detail__day-icon {
  margin: 0 0 6px;
  font-size: 1.6rem;
  line-height: 1;
}

.weather-detail__day-temps {
  margin: 0;
  font-size: 0.95rem;
}

.weather-detail__day-max {
  font-weight: 700;
  color: var(--color-text-strong);
}

.weather-detail__day-min {
  margin-left: 6px;
  color: var(--color-text-muted);
}

.weather-detail__day-pop {
  margin: 4px 0 0;
  font-size: 0.72rem;
  color: var(--color-accent);
}

.weather-detail__back-btn {
  width: 100%;
  margin-top: 16px;
  padding: 12px;
  font-size: 0.95rem;
  font-weight: 600;
  color: #ffffff;
  background-color: var(--color-accent);
  border: none;
  border-radius: 10px;
  cursor: pointer;
}

.weather-detail__back-btn:hover {
  background-color: var(--color-accent-hover);
}

@media (max-width: 560px) {
  .weather-detail__content {
    grid-template-columns: 1fr;
  }
}
</style>
