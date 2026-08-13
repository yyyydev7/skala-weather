import { ref, computed, watch } from 'vue'
import { defineStore } from 'pinia'
import { readPersisted, writePersisted } from '@/utils/persist'

const STORAGE_KEY = 'skala-weather:favorites'

// 즐겨찾기 도시 목록을 관리하는 스토어. cityId만 저장하고,
// 실제 도시 데이터는 소비하는 쪽에서 weatherStore(savedCities/cityList)와 조합해서 사용한다.
export const useFavoritesStore = defineStore('favorites', () => {
  // localStorage에 저장된 즐겨찾기가 있으면 그걸로 초기화한다.
  const favoriteCityIds = ref(readPersisted(STORAGE_KEY, []))

  // 목록이 바뀔 때마다 localStorage에 반영해 새로고침 후에도 즐겨찾기가 유지되게 한다.
  watch(favoriteCityIds, (value) => writePersisted(STORAGE_KEY, value))

  const favoriteCount = computed(() => favoriteCityIds.value.length)

  function isFavorite(cityId) {
    return favoriteCityIds.value.includes(cityId)
  }

  function toggleFavorite(cityId) {
    favoriteCityIds.value = isFavorite(cityId)
      ? favoriteCityIds.value.filter((id) => id !== cityId)
      : [...favoriteCityIds.value, cityId]
  }

  return { favoriteCityIds, favoriteCount, isFavorite, toggleFavorite }
})
