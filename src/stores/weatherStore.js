import { ref, computed, watch } from 'vue'
import { defineStore } from 'pinia'
import { fetchCurrentWeather, reverseGeocode } from '@/services/weatherApi'
import { makeCityId, parseCityId } from '@/utils/cityId'
import { readPersisted, writePersisted } from '@/utils/persist'

const STORAGE_KEY = 'skala-weather:saved-cities'
const HOT_THRESHOLD = 26

// 처음 방문한 사용자를 위한 기본 도시. localStorage에 저장된 목록이 없을 때만 사용된다.
const DEFAULT_CITIES = [
  { lat: 37.5665, lon: 126.978, name: '서울', country: 'KR', state: '서울특별시' },
  { lat: 37.2636, lon: 127.0286, name: '수원', country: 'KR', state: '경기도' },
  { lat: 35.1796, lon: 129.0756, name: '부산', country: 'KR', state: '부산광역시' },
].map((city) => ({ ...city, cityId: makeCityId(city) }))

// 기온에 따라 상태 배지(더움/선선함)를 계산해 도시 객체에 덧붙인다.
function decorateStatus(city) {
  const isHot = city.temperature >= HOT_THRESHOLD
  return {
    ...city,
    statusType: isHot ? 'hot' : 'cool',
    statusIcon: isHot ? '🔥' : '❄️',
    statusLabel: isHot ? '더움' : '선선함',
  }
}

function formatRegion({ state, country }) {
  return [state, country].filter(Boolean).join(' · ')
}

// 실시간 날씨(OpenWeatherMap)를 도시별로 불러와 보관하는 스토어.
// 더 이상 고정된 도시 3개가 아니라, 사용자가 검색해서 추가한 도시 목록(savedCities)을 기준으로 동작한다.
export const useWeatherStore = defineStore('weather', () => {
  // 사용자가 대시보드에 추가한 도시 메타 정보(이름/좌표). localStorage에 영구 저장된다.
  const savedCities = ref(readPersisted(STORAGE_KEY, DEFAULT_CITIES))
  watch(savedCities, (value) => writePersisted(STORAGE_KEY, value), { deep: true })

  // cityId -> 실시간 날씨. 세션 동안만 유지되는 캐시(새로고침 시 다시 조회).
  const weatherByCityId = ref({})
  const isLoading = ref(false)
  const error = ref(null)
  const hasFetched = ref(false)

  // savedCities 순서를 유지하면서, 날씨를 아직 못 불러온 도시는 목록에서 제외한다.
  const cityList = computed(() =>
    savedCities.value.map((meta) => weatherByCityId.value[meta.cityId]).filter(Boolean),
  )

  function isSaved(cityId) {
    return savedCities.value.some((city) => city.cityId === cityId)
  }

  async function loadCityWeather(meta) {
    const weather = await fetchCurrentWeather({ lat: meta.lat, lon: meta.lon })
    weatherByCityId.value[meta.cityId] = decorateStatus({
      cityId: meta.cityId,
      name: meta.name,
      region: formatRegion(meta),
      lat: meta.lat,
      lon: meta.lon,
      country: meta.country ?? '',
      state: meta.state ?? '',
      ...weather,
    })
  }

  // 검색 결과(geocoding)를 대시보드에 추가하고 바로 날씨를 불러온다. 이미 추가된 도시면 조회만 갱신한다.
  async function addCity(meta) {
    const cityId = makeCityId(meta)
    const cityMeta = { ...meta, cityId }
    if (!isSaved(cityId)) {
      savedCities.value = [...savedCities.value, cityMeta]
    }
    await loadCityWeather(cityMeta)
    return cityId
  }

  // 대시보드 목록에서 도시를 제거한다.
  function removeCity(cityId) {
    savedCities.value = savedCities.value.filter((city) => city.cityId !== cityId)
    delete weatherByCityId.value[cityId]
  }

  // 드래그 앤 드롭으로 대시보드 카드 순서를 바꾼다. draggedCityId를 targetCityId 위치로 옮긴다.
  function reorderCities(draggedCityId, targetCityId) {
    const cities = [...savedCities.value]
    const fromIndex = cities.findIndex((city) => city.cityId === draggedCityId)
    const toIndex = cities.findIndex((city) => city.cityId === targetCityId)
    if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex) return

    const [moved] = cities.splice(fromIndex, 1)
    cities.splice(toIndex, 0, moved)
    savedCities.value = cities
  }

  // 등록된 모든 도시의 실시간 날씨를 한 번에 불러온다. (WeatherHomeView, WeatherStatsView에서 사용)
  // allSettled를 써서 일부 도시 요청이 실패해도 나머지는 정상 표시되게 한다.
  async function fetchAll() {
    isLoading.value = true
    error.value = null
    try {
      const results = await Promise.allSettled(
        savedCities.value.map((meta) => loadCityWeather(meta)),
      )
      const failedCount = results.filter((result) => result.status === 'rejected').length
      if (failedCount > 0) {
        results
          .filter((result) => result.status === 'rejected')
          .forEach((result) => console.error('날씨 정보를 불러오지 못했습니다:', result.reason))
        error.value =
          failedCount === savedCities.value.length
            ? '실시간 날씨 정보를 불러오지 못했습니다. 잠시 후 다시 시도해주세요.'
            : `${failedCount}개 도시의 날씨 정보를 불러오지 못했습니다.`
      }
      hasFetched.value = true
    } finally {
      isLoading.value = false
    }
  }

  // 저장 목록에 없는 좌표라도(공유 링크로 상세 페이지에 바로 진입한 경우) cityId만으로 조회한다.
  // 이름 정보가 없으면 역지오코딩으로 지명을 복원한다.
  async function fetchOne(cityId) {
    const parsed = parseCityId(cityId)
    if (!parsed) return null

    isLoading.value = true
    error.value = null
    try {
      let meta = savedCities.value.find((city) => city.cityId === cityId)
      if (!meta) {
        const place = await reverseGeocode(parsed).catch(() => null)
        meta = {
          cityId,
          lat: parsed.lat,
          lon: parsed.lon,
          name: place?.name ?? '알 수 없는 위치',
          country: place?.country ?? '',
          state: place?.state ?? '',
        }
      }
      await loadCityWeather(meta)
      return weatherByCityId.value[cityId]
    } catch (err) {
      console.error('날씨 정보를 불러오지 못했습니다:', err)
      error.value = '실시간 날씨 정보를 불러오지 못했습니다. 잠시 후 다시 시도해주세요.'
      return null
    } finally {
      isLoading.value = false
    }
  }

  function getCityById(cityId) {
    return weatherByCityId.value[cityId] ?? null
  }

  return {
    savedCities,
    cityList,
    isLoading,
    error,
    hasFetched,
    isSaved,
    addCity,
    removeCity,
    reorderCities,
    fetchAll,
    fetchOne,
    getCityById,
  }
})
