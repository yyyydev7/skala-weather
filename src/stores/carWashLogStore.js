import { ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { readPersisted, writePersisted } from '@/utils/persist'

const STORAGE_KEY = 'skala-weather:last-wash'

// "마지막으로 세차한 날짜"를 기록하는 스토어. 도시가 아니라 차(사용자) 기준이라 도시별로 나누지 않고
// 전역으로 하나만 관리한다.
export const useCarWashLogStore = defineStore('carWashLog', () => {
  const lastWashedAt = ref(readPersisted(STORAGE_KEY, null)) // timestamp(ms) | null

  watch(lastWashedAt, (value) => writePersisted(STORAGE_KEY, value))

  function markWashedToday() {
    lastWashedAt.value = Date.now()
  }

  function clearLog() {
    lastWashedAt.value = null
  }

  return { lastWashedAt, markWashedToday, clearLog }
})
