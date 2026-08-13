import { describe, it, expect } from 'vitest'
import { buildDailyForecast } from './dailyForecast'

const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR
// 날짜 경계에 걸치지 않도록 이른 아침으로 고정한 기준 시각을 쓴다.
const baseNow = new Date(2024, 5, 10, 3, 0, 0).getTime()

function entry(offsetMs, overrides = {}) {
  return {
    dt: baseNow + offsetMs,
    dtText: '',
    temp: 25,
    pop: 0,
    condition: '맑음',
    conditionIcon: '☀️',
    ...overrides,
  }
}

describe('buildDailyForecast', () => {
  it('같은 날짜의 슬롯들을 묶어 최고/최저 기온과 최대 강수확률을 계산한다', () => {
    const forecast = [
      entry(0, { temp: 18, pop: 0.1 }),
      entry(3 * HOUR, { temp: 27, pop: 0.4 }),
      entry(6 * HOUR, { temp: 22, pop: 0.2 }),
    ]

    const [day] = buildDailyForecast(forecast)

    expect(day.minTemp).toBe(18)
    expect(day.maxTemp).toBe(27)
    expect(day.maxPop).toBe(0.4)
  })

  it('정오에 가장 가까운 슬롯을 대표 날씨 상태로 사용한다', () => {
    const forecast = [
      entry(0, { condition: '맑음', conditionIcon: '☀️' }), // 3시
      entry(9 * HOUR, { condition: '흐림', conditionIcon: '☁️' }), // 12시 - 정오와 가장 가까움
      entry(18 * HOUR, { condition: '비', conditionIcon: '🌧️' }), // 21시
    ]

    const [day] = buildDailyForecast(forecast)

    expect(day.condition).toBe('흐림')
    expect(day.conditionIcon).toBe('☁️')
  })

  it('날짜별로 그룹핑해서 최대 5일치만 반환하고, 오늘/내일 라벨을 붙인다', () => {
    const forecast = Array.from({ length: 8 }, (_, day) => entry(day * DAY))

    const result = buildDailyForecast(forecast)

    expect(result).toHaveLength(5)
    expect(result[0].label).toContain('오늘')
    expect(result[1].label).toContain('내일')
    expect(result[2].label).not.toContain('오늘')
    expect(result[2].label).not.toContain('내일')
  })
})
