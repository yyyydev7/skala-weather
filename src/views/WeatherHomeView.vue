<script setup>
// WeatherHomeView: '/' 경로에 배치되는 메인 대시보드.
// 모든 반응형 데이터는 여기서 소유하고, components/exercise의 부품들은 props/emits로만 통신한다.
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BaseDashboardCard from '@/components/exercise/BaseDashboardCard.vue'
import CitySearchBox from '@/components/exercise/CitySearchBox.vue'
import WeatherCard from '@/components/exercise/WeatherCard.vue'
import WeatherCardSkeleton from '@/components/exercise/WeatherCardSkeleton.vue'
import WeatherHero from '@/components/exercise/WeatherHero.vue'
import { reverseGeocode, searchCities } from '@/services/weatherApi'
import { useFavoritesStore } from '@/stores/favoritesStore'
import { useWeatherStore } from '@/stores/weatherStore'

const route = useRoute()
const router = useRouter()
const favoritesStore = useFavoritesStore()
const weatherStore = useWeatherStore()

// URL 쿼리 스트링(?q=)에서 검색어를 초기화한다. (새로고침/뒤로가기 시에도 검색창이 유지됨)
const searchQuery = ref(typeof route.query.q === 'string' ? route.query.q : '')
const selectedCityId = ref(null)
const lastAction = ref('')

const searchResults = ref([])
const isSearching = ref(false)
const searchError = ref('')
let searchTimer = null
let searchToken = 0

const isLocating = ref(false)
const locateError = ref('')

const decoratedCities = computed(() => weatherStore.cityList)

// "내가 추가한 도시" 목록의 맨 앞 도시를 대표 도시로 크게 보여준다. 드래그로 순서를 바꾸면 함께 바뀐다.
const heroCity = computed(() => decoratedCities.value[0] ?? null)

// 이 화면에 처음 진입할 때만 OpenWeatherMap API로 실시간 날씨를 불러온다.
onMounted(() => {
  if (!weatherStore.hasFetched) weatherStore.fetchAll()
})

const selectedCity = computed(
  () => decoratedCities.value.find((city) => city.cityId === selectedCityId.value) ?? null,
)

const favoriteCities = computed(() =>
  decoratedCities.value.filter((city) => favoritesStore.isFavorite(city.cityId)),
)

// 아직 날씨를 못 불러온(로딩 중인) 저장 도시 수. 스켈레톤 카드를 그 개수만큼 채워서 레이아웃이 덜 튀게 한다.
const skeletonCount = computed(() => {
  if (!weatherStore.isLoading) return 0
  return Math.max(weatherStore.savedCities.length - decoratedCities.value.length, 0)
})

// 즐겨찾기 중 아직 날씨를 못 불러온 도시 수(즐겨찾기 여부는 weatherStore 로딩과 무관하게 이미 알 수 있다).
const favoriteSkeletonCount = computed(() => {
  if (!weatherStore.isLoading) return 0
  const loadedIds = new Set(favoriteCities.value.map((city) => city.cityId))
  return favoritesStore.favoriteCityIds.filter(
    (cityId) => weatherStore.isSaved(cityId) && !loadedIds.has(cityId),
  ).length
})

const statusMessage = computed(() => {
  if (lastAction.value) return lastAction.value
  return '도시를 검색해서 추가하거나, 카드를 클릭해 보세요.'
})

function handleRefresh() {
  weatherStore.fetchAll()
}

// 검색어가 바뀔 때마다 URL 쿼리(?q=검색어)와 실시간으로 동기화한다.
watch(searchQuery, (value) => {
  const nextQuery = { ...route.query }
  if (value) {
    nextQuery.q = value
  } else {
    delete nextQuery.q
  }
  router.replace({ query: nextQuery })
})

// 뒤로/앞으로 가기 등 외부에서 URL이 바뀐 경우에도 검색창에 반영한다.
watch(
  () => route.query.q,
  (value) => {
    const next = typeof value === 'string' ? value : ''
    if (next !== searchQuery.value) searchQuery.value = next
  },
)

// 입력을 멈춘 뒤 400ms 후에만 Geocoding API를 호출한다(디바운스). 과도한 API 호출을 막는다.
watch(searchQuery, (value) => {
  clearTimeout(searchTimer)
  const keyword = value.trim()
  if (!keyword) {
    searchResults.value = []
    searchError.value = ''
    isSearching.value = false
    return
  }
  isSearching.value = true
  searchTimer = setTimeout(() => runSearch(keyword), 400)
})

async function runSearch(keyword) {
  // 입력 중 더 최신 검색이 시작됐다면, 늦게 도착한 응답은 버린다.
  const token = ++searchToken
  try {
    const results = await searchCities(keyword)
    if (token !== searchToken) return
    searchResults.value = results
    searchError.value = ''
  } catch (err) {
    if (token !== searchToken) return
    console.error('도시 검색에 실패했습니다:', err)
    searchError.value = '도시 검색에 실패했습니다. 잠시 후 다시 시도해주세요.'
    searchResults.value = []
  } finally {
    if (token === searchToken) isSearching.value = false
  }
}

function handleUpdateQuery(value) {
  searchQuery.value = value
}

async function handleAddCity(result) {
  const cityId = await weatherStore.addCity(result)
  selectedCityId.value = cityId
  lastAction.value = `${result.name}을(를) 목록에 추가했습니다.`
  searchQuery.value = ''
}

function handleRemoveCity(city) {
  weatherStore.removeCity(city.cityId)
  if (selectedCityId.value === city.cityId) selectedCityId.value = null
  lastAction.value = `${city.name}을(를) 목록에서 삭제했습니다.`
}

function handleSelectCard(city) {
  selectedCityId.value = city.cityId
  lastAction.value = `${city.name}(${city.condition}) 카드를 선택했습니다. 현재 기온 ${city.temperature}℃`
}

// 상세보기 클릭 시 window.alert() 대신 Programmatic Navigation으로 상세 페이지 이동
function handleClickDetail(city) {
  router.push(`/weather/${city.cityId}`)
}

function handleReorder({ draggedCityId, targetCity }) {
  weatherStore.reorderCities(draggedCityId, targetCity.cityId)
}

// 브라우저 Geolocation으로 현재 좌표를 얻은 뒤, 역지오코딩으로 지명을 복원해 대시보드에 바로 추가한다.
function handleUseMyLocation() {
  locateError.value = ''

  if (!navigator.geolocation) {
    locateError.value = '이 브라우저는 위치 정보 기능을 지원하지 않습니다.'
    return
  }

  isLocating.value = true
  navigator.geolocation.getCurrentPosition(
    async (position) => {
      try {
        const { latitude, longitude } = position.coords
        const place = await reverseGeocode({ lat: latitude, lon: longitude })
        const cityId = await weatherStore.addCity({
          lat: latitude,
          lon: longitude,
          name: place?.name ?? '내 위치',
          country: place?.country ?? '',
          state: place?.state ?? '',
        })
        selectedCityId.value = cityId
        lastAction.value = `${place?.name ?? '내 위치'}을(를) 목록에 추가했습니다.`
      } catch (err) {
        console.error('내 위치 날씨를 추가하지 못했습니다:', err)
        locateError.value = '내 위치 날씨를 불러오지 못했습니다. 잠시 후 다시 시도해주세요.'
      } finally {
        isLocating.value = false
      }
    },
    (err) => {
      console.error('위치 정보를 가져오지 못했습니다:', err)
      locateError.value =
        err.code === err.PERMISSION_DENIED
          ? '위치 정보 접근 권한이 거부되었습니다. 브라우저 설정에서 허용해 주세요.'
          : '위치 정보를 가져오지 못했습니다.'
      isLocating.value = false
    },
    { enableHighAccuracy: false, timeout: 10000 },
  )
}
</script>

<template>
  <div class="weather-home">
    <WeatherHero v-if="heroCity" :city="heroCity" @click-detail="handleClickDetail" />

    <div class="weather-home__search">
      <BaseDashboardCard icon="🔍" title="도시 검색해서 추가하기">
        <CitySearchBox
          :query="searchQuery"
          :results="searchResults"
          :is-searching="isSearching"
          :error-message="searchError"
          @update-query="handleUpdateQuery"
          @add-city="handleAddCity"
        />

        <div class="weather-home__locate">
          <button
            type="button"
            class="weather-home__locate-btn"
            :disabled="isLocating"
            @click="handleUseMyLocation"
          >
            {{ isLocating ? '위치 확인 중...' : '📍 내 위치 날씨 추가' }}
          </button>
          <p v-if="locateError" class="weather-home__locate-error">{{ locateError }}</p>
        </div>
      </BaseDashboardCard>
    </div>

    <p v-if="weatherStore.error" class="weather-home__error">⚠️ {{ weatherStore.error }}</p>

    <BaseDashboardCard icon="⭐" title="즐겨찾기한 도시" layout="grid">
      <p
        v-if="favoriteCities.length === 0 && favoriteSkeletonCount === 0"
        class="weather-home__empty"
      >
        카드 왼쪽 위 ☆ 버튼을 눌러 즐겨찾기에 추가해 보세요.
      </p>
      <WeatherCard
        v-for="city in favoriteCities"
        :key="city.cityId"
        :city="city"
        :selected="city.cityId === selectedCity?.cityId"
        @select-card="handleSelectCard"
        @click-detail="handleClickDetail"
      />
      <WeatherCardSkeleton v-for="n in favoriteSkeletonCount" :key="`fav-skeleton-${n}`" />
    </BaseDashboardCard>

    <BaseDashboardCard icon="🌍" title="내가 추가한 도시" layout="grid">
      <p
        v-if="decoratedCities.length === 0 && skeletonCount === 0"
        class="weather-home__empty"
      >
        위 검색창에서 도시를 찾아 추가해 보세요.
      </p>
      <WeatherCard
        v-for="city in decoratedCities"
        :key="city.cityId"
        :city="city"
        :selected="city.cityId === selectedCity?.cityId"
        removable
        reorderable
        @select-card="handleSelectCard"
        @click-detail="handleClickDetail"
        @remove-city="handleRemoveCity"
        @reorder-drop="handleReorder"
      />
      <WeatherCardSkeleton v-for="n in skeletonCount" :key="`skeleton-${n}`" />
    </BaseDashboardCard>

    <div class="weather-home__footer">
      <p class="weather-home__status">{{ statusMessage }}</p>
      <button
        type="button"
        class="weather-home__refresh-btn"
        :disabled="weatherStore.isLoading"
        @click="handleRefresh"
      >
        {{ weatherStore.isLoading ? '새로고침 중...' : '🔄 실시간 날씨 새로고침' }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.weather-home__search {
  margin-bottom: 8px;
}

.weather-home__locate {
  margin-top: 12px;
}

.weather-home__locate-btn {
  padding: 8px 14px;
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--color-text);
  background-color: var(--color-surface-muted);
  border: 1px solid var(--color-input-border);
  border-radius: 8px;
  cursor: pointer;
}

.weather-home__locate-btn:hover:not(:disabled) {
  background-color: var(--color-surface-hover);
}

.weather-home__locate-btn:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}

.weather-home__locate-error {
  margin: 6px 0 0;
  font-size: 0.8rem;
  color: var(--color-danger-text);
}

.weather-home__empty {
  grid-column: 1 / -1;
  margin: 0;
  color: var(--color-text-muted);
  font-size: 0.9rem;
}

.weather-home__status {
  flex: 1;
  margin: 0;
  padding: 14px;
  text-align: center;
  font-size: 0.9rem;
  color: var(--color-success-text);
  background-color: var(--color-success-bg);
  border-radius: 10px;
}

.weather-home__error {
  margin: 0 0 16px;
  padding: 12px 16px;
  color: var(--color-danger-text);
  background-color: var(--color-danger-bg);
  border: 1px solid var(--color-danger-border);
  border-radius: 10px;
  font-size: 0.9rem;
}

.weather-home__footer {
  display: flex;
  align-items: center;
  gap: 12px;
}

.weather-home__refresh-btn {
  flex-shrink: 0;
  padding: 12px 18px;
  font-size: 0.9rem;
  font-weight: 600;
  color: #ffffff;
  background-color: var(--color-accent);
  border: none;
  border-radius: 10px;
  cursor: pointer;
}

.weather-home__refresh-btn:hover:not(:disabled) {
  background-color: var(--color-accent-hover);
}

.weather-home__refresh-btn:disabled {
  background-color: var(--color-disabled-bg);
  cursor: not-allowed;
}

@media (max-width: 560px) {
  .weather-home__footer {
    flex-direction: column;
  }

  .weather-home__status {
    width: 100%;
  }

  .weather-home__refresh-btn {
    width: 100%;
  }
}
</style>
