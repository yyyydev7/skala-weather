<script setup>
// WeatherStatsView: 요구사항 6번(본인 추가 view) — 등록된 도시의 기온 통계를 보여준다.
import { computed, onMounted } from 'vue'
import BaseDashboardCard from '@/components/exercise/BaseDashboardCard.vue'
import { useConfigStore } from '@/stores/configStore'
import { useFavoritesStore } from '@/stores/favoritesStore'
import { useWeatherStore } from '@/stores/weatherStore'

const configStore = useConfigStore()
const favoritesStore = useFavoritesStore()
const weatherStore = useWeatherStore()

const decoratedCities = computed(() => weatherStore.cityList)

// 홈 화면을 거치지 않고 통계 화면으로 바로 들어온 경우를 대비해 여기서도 로딩을 보장한다.
onMounted(() => {
  if (!weatherStore.hasFetched) weatherStore.fetchAll()
})

// 도시 목록에 저장된 temperature는 항상 섭씨 원본이며, 화면 표시 시점에만 단위를 변환한다.
function toDisplayTemp(rawTemp) {
  if (configStore.unit === 'fahrenheit') {
    return Math.round((rawTemp * 9) / 5 + 32)
  }
  return rawTemp
}

const averageTemperature = computed(() => {
  const sum = decoratedCities.value.reduce((acc, city) => acc + city.temperature, 0)
  return toDisplayTemp(sum / decoratedCities.value.length).toFixed(1)
})

const hottestCity = computed(() =>
  decoratedCities.value.reduce((max, city) => (city.temperature > max.temperature ? city : max)),
)

const coolestCity = computed(() =>
  decoratedCities.value.reduce((min, city) => (city.temperature < min.temperature ? city : min)),
)
</script>

<template>
  <div class="weather-stats">
    <BaseDashboardCard v-if="decoratedCities.length === 0" icon="📊" title="날씨 통계 요약">
      <p class="weather-stats__empty">
        {{
          weatherStore.isLoading
            ? '실시간 날씨를 불러오는 중...'
            : (weatherStore.error ?? '표시할 데이터가 없습니다.')
        }}
      </p>
    </BaseDashboardCard>

    <template v-else>
      <BaseDashboardCard icon="📊" title="날씨 통계 요약">
        <dl class="weather-stats__grid">
          <dt>등록 도시 수</dt>
          <dd>{{ decoratedCities.length }}개</dd>
          <dt>즐겨찾기 도시 수</dt>
          <dd>{{ favoritesStore.favoriteCount }}개</dd>
          <dt>평균 기온</dt>
          <dd>{{ averageTemperature }}{{ configStore.unitSymbol }}</dd>
          <dt>최고 기온</dt>
          <dd>
            {{ hottestCity.name }} ({{ toDisplayTemp(hottestCity.temperature) }}{{ configStore.unitSymbol }})
          </dd>
          <dt>최저 기온</dt>
          <dd>
            {{ coolestCity.name }} ({{ toDisplayTemp(coolestCity.temperature) }}{{ configStore.unitSymbol }})
          </dd>
        </dl>
      </BaseDashboardCard>

      <BaseDashboardCard icon="🗂️" title="도시별 요약">
        <RouterLink
          v-for="city in decoratedCities"
          :key="city.cityId"
          class="weather-stats__row"
          :to="`/weather/${city.cityId}`"
        >
          <span>{{ city.statusIcon }} {{ city.name }}</span>
          <span>{{ toDisplayTemp(city.temperature) }}{{ configStore.unitSymbol }}</span>
        </RouterLink>
      </BaseDashboardCard>
    </template>
  </div>
</template>

<style scoped>
.weather-stats {
  display: grid;
  grid-template-columns: 340px 1fr;
  align-items: start;
  gap: 24px;
}

@media (max-width: 760px) {
  .weather-stats {
    grid-template-columns: 1fr;
  }
}

.weather-stats__grid {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 8px 16px;
  margin: 0;
}

.weather-stats__grid dt {
  color: var(--color-text-muted);
  font-size: 0.9rem;
}

.weather-stats__grid dd {
  margin: 0;
  font-weight: 600;
  color: var(--color-text-strong);
}

.weather-stats__empty {
  margin: 0;
  color: var(--color-text-muted);
  font-size: 0.9rem;
}

.weather-stats__row {
  display: flex;
  justify-content: space-between;
  padding: 10px 12px;
  color: var(--color-text-strong);
  text-decoration: none;
  border: 1px solid var(--color-card-border);
  border-radius: 8px;
}

.weather-stats__row:hover {
  border-color: var(--color-accent);
}
</style>
