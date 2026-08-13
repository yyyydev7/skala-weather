import { ref, computed, watch } from 'vue'
import { defineStore } from 'pinia'
import { readPersisted, writePersisted } from '@/utils/persist'

const STORAGE_KEY = 'skala-weather:unit'

export const useConfigStore = defineStore('config', () => {
  // state: 단위를 저장하는 변수 (초기값: celsius, localStorage에 저장된 값이 있으면 그걸 우선 사용)
  const unit = ref(readPersisted(STORAGE_KEY, 'celsius')) // 'celsius' | 'fahrenheit'

  // 값이 바뀔 때마다 localStorage에 반영해 새로고침 후에도 단위 설정이 유지되게 한다.
  watch(unit, (value) => writePersisted(STORAGE_KEY, value))

  // getters: 현재 단위 상태에 맞는 기호 (°C / °F)
  const unitSymbol = computed(() => (unit.value === 'fahrenheit' ? '°F' : '°C'))

  // getters(추가): Navigation Bar에 표시할 한글 라벨 ("섭씨(°C)" / "화씨(°F)")
  const unitLabel = computed(() =>
    unit.value === 'fahrenheit' ? `화씨(${unitSymbol.value})` : `섭씨(${unitSymbol.value})`,
  )

  // actions: 'celsius'와 'fahrenheit'를 토글(스위칭)하는 함수
  function toggleUnit() {
    unit.value = unit.value === 'celsius' ? 'fahrenheit' : 'celsius'
  }

  // actions(추가): 특정 단위로 직접 지정
  function setUnit(nextUnit) {
    if (nextUnit === 'celsius' || nextUnit === 'fahrenheit') {
      unit.value = nextUnit
    }
  }

  return { unit, unitSymbol, unitLabel, toggleUnit, setUnit }
})
