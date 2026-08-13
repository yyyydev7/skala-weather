import { describe, it, expect } from 'vitest'
import { buildCarWashPlan, findBestWindowToday, getNextRainInfo } from './carWashAdvisor'

// 테스트 실행 시점과 무관하게 동작하도록, 항상 "지금부터"를 기준으로 시간을 만든다.
const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR
const now = Date.now()

function forecastEntry(offsetMs, overrides = {}) {
  return {
    dt: now + offsetMs,
    dtText: '',
    temp: 25,
    pop: 0,
    condition: '맑음',
    conditionIcon: '☀️',
    ...overrides,
  }
}

function pollutionEntry(offsetMs, pm2_5) {
  return { dt: now + offsetMs, aqi: 1, pm2_5, pm10: pm2_5 * 1.5 }
}

describe('buildCarWashPlan', () => {
  it('맑고 미세먼지가 낮은 날은 "적극 추천"으로 분류한다', () => {
    const forecast = [forecastEntry(0, { pop: 0, temp: 26 })]
    const pollution = [pollutionEntry(0, 10)]

    const plan = buildCarWashPlan(forecast, pollution)

    expect(plan).toHaveLength(1)
    expect(plan[0].level).toBe(0)
    expect(plan[0].recommendation).toBe('적극 추천')
    expect(plan[0].airLabel).toBe('좋음')
  })

  it('강수확률이 높은 날은 "비추천"으로 분류하고 이유에 강수확률을 포함한다', () => {
    const forecast = [forecastEntry(0, { pop: 0.9 })]
    const pollution = [pollutionEntry(0, 10)]

    const plan = buildCarWashPlan(forecast, pollution)

    expect(plan[0].level).toBe(3)
    expect(plan[0].recommendation).toBe('비추천')
    expect(plan[0].reason).toContain('90%')
  })

  it('미세먼지가 나쁜 날은 강수확률이 낮아도 등급이 나빠진다', () => {
    const forecast = [forecastEntry(0, { pop: 0 })]
    const pollution = [pollutionEntry(0, 80)] // PM2.5 80 → 매우나쁨

    const plan = buildCarWashPlan(forecast, pollution)

    expect(plan[0].airLabel).toBe('매우나쁨')
    expect(plan[0].level).toBe(3)
  })

  it('같은 날짜의 여러 3시간 예보 중 최댓값(강수확률)과 평균(기온/미세먼지)을 사용한다', () => {
    const forecast = [
      forecastEntry(0, { pop: 0.1, temp: 20 }),
      forecastEntry(3 * HOUR, { pop: 0.5, temp: 30 }),
    ]
    const pollution = [pollutionEntry(0, 10), pollutionEntry(3 * HOUR, 20)]

    const plan = buildCarWashPlan(forecast, pollution)

    expect(plan[0].maxPop).toBe(0.5)
    expect(plan[0].avgTemp).toBe(25) // (20+30)/2
    expect(plan[0].avgPm25).toBe(15) // (10+20)/2
  })

  it('날짜별로 그룹핑해서 최대 5일치만 반환한다', () => {
    const forecast = Array.from({ length: 8 }, (_, day) => forecastEntry(day * DAY))
    const pollution = Array.from({ length: 8 }, (_, day) => pollutionEntry(day * DAY, 10))

    const plan = buildCarWashPlan(forecast, pollution)

    expect(plan).toHaveLength(5)
  })

  it('대기질 데이터가 없는 날은 강수확률만으로 등급을 매기고 "정보 없음"을 표시한다', () => {
    const forecast = [forecastEntry(0, { pop: 0 })]

    const plan = buildCarWashPlan(forecast, [])

    expect(plan[0].avgPm25).toBeNull()
    expect(plan[0].airLabel).toBe('정보 없음')
    expect(plan[0].level).toBe(0)
  })

  it('오늘 자체는 맑아도 하루 안에 다음날 비가 오면 등급을 한 단계 낮춘다', () => {
    const forecast = [
      forecastEntry(0, { pop: 0 }), // 오늘 - 맑음
      forecastEntry(20 * HOUR, { pop: 0.9 }), // 다음날 이른 시간 - 비 (20시간 뒤 = 하루 안)
    ]
    const pollution = [pollutionEntry(0, 10), pollutionEntry(20 * HOUR, 10)]

    const plan = buildCarWashPlan(forecast, pollution)

    // 오늘 하루만 보면 '적극 추천'(level 0)이지만, 다음날 금방 비가 와서 지속성이 없으므로
    // '괜찮음'(level 1)으로 강등되고 이유에도 관련 안내가 붙는다.
    expect(plan[0].level).toBe(1)
    expect(plan[0].recommendation).toBe('괜찮음')
    expect(plan[0].reason).toContain('세차 효과')
  })

  it('예보 범위 안에 더 이상 비 소식이 없으면 지속성 문제로 등급을 낮추지 않는다', () => {
    const forecast = [forecastEntry(0, { pop: 0 })] // 예보 데이터가 이 하루뿐 — 이후는 알 수 없음
    const pollution = [pollutionEntry(0, 10)]

    const plan = buildCarWashPlan(forecast, pollution)

    expect(plan[0].level).toBe(0)
    expect(plan[0].recommendation).toBe('적극 추천')
  })
})

// 날짜 경계에 걸치지 않도록 오전 6시로 고정한 기준 시각을 쓴다.
const baseNow = new Date(2024, 5, 10, 6, 0, 0).getTime()

function entryAt(offsetMs, overrides = {}) {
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

describe('findBestWindowToday', () => {
  it('오늘 슬롯 중 등급이 가장 좋은 연속 구간을 찾아 시간 범위로 반환한다', () => {
    // 비는 하루 종일 전혀 없는 시나리오로 만들어서(지속성 로직과 무관하게) 순수하게
    // "연속 구간 탐색" 로직만 검증한다 — 나쁨 판정은 강수 대신 미세먼지로 만든다.
    const forecast = [
      entryAt(0, { pop: 0 }), // 6시 - 좋음
      entryAt(3 * HOUR, { pop: 0 }), // 9시 - 좋음 (6~9시 연속 2구간)
      entryAt(6 * HOUR, { pop: 0 }), // 12시 - 미세먼지 나쁨(끊김)
      entryAt(9 * HOUR, { pop: 0 }), // 15시 - 좋음 (단독 1구간)
    ]
    const pollution = [
      { dt: baseNow, pm2_5: 5, pm10: 8 },
      { dt: baseNow + 3 * HOUR, pm2_5: 5, pm10: 8 },
      { dt: baseNow + 6 * HOUR, pm2_5: 80, pm10: 120 }, // 매우나쁨
      { dt: baseNow + 9 * HOUR, pm2_5: 5, pm10: 8 },
    ]

    const result = findBestWindowToday(forecast, pollution, baseNow)

    expect(result.level).toBe(0)
    expect(result.label).toBe('적극 추천')
    expect(result.startLabel).toBe('6시')
    expect(result.endLabel).toBe('12시') // 9시 슬롯 + 3시간
  })

  it('오늘 데이터가 없으면 null을 반환한다', () => {
    const forecast = [entryAt(2 * DAY, { pop: 0 })] // 모레

    expect(findBestWindowToday(forecast, [], baseNow)).toBeNull()
  })

  it('겉보기엔 맑아도 같은 날 안에 다시 비가 오면 등급을 한 단계 낮춘다', () => {
    const forecast = [
      entryAt(0, { pop: 0 }), // 6시 - 맑음이지만
      entryAt(3 * HOUR, { pop: 0 }), // 9시 - 역시 맑음. 하지만
      entryAt(9 * HOUR, { pop: 0.9 }), // 15시 - 비가 와서 6·9시 세차 효과가 지속성 기준을 못 채움
    ]

    const result = findBestWindowToday(forecast, [], baseNow)

    // 조건만 보면 6~9시가 '적극 추천'(level 0)이어야 하지만, 9시간 뒤 비가 와서
    // 지속성 기준(72시간)을 못 채우므로 한 단계 낮은 '괜찮음'(level 1)으로 강등된다.
    expect(result.level).toBe(1)
    expect(result.label).toBe('괜찮음')
    expect(result.startLabel).toBe('6시')
    expect(result.endLabel).toBe('12시')
  })

  it('미세먼지가 나쁜 슬롯은 강수확률이 낮아도 제외한다', () => {
    const forecast = [
      entryAt(0, { pop: 0 }), // 6시 - 비는 없지만
      entryAt(3 * HOUR, { pop: 0 }), // 9시 - 미세먼지 좋음 → 이 슬롯이 최선
    ]
    const pollution = [
      { dt: baseNow, pm2_5: 80, pm10: 120 }, // 6시: 매우나쁨
      { dt: baseNow + 3 * HOUR, pm2_5: 5, pm10: 8 }, // 9시: 좋음
    ]

    const result = findBestWindowToday(forecast, pollution, baseNow)

    expect(result.level).toBe(0)
    expect(result.startLabel).toBe('9시')
    expect(result.endLabel).toBe('12시')
  })
})

describe('getNextRainInfo', () => {
  it('강수확률이 기준치를 넘는 가장 가까운 시점까지 남은 시간을 계산한다', () => {
    const forecast = [
      entryAt(0, { pop: 0 }),
      entryAt(3 * HOUR, { pop: 0.1 }),
      entryAt(5 * HOUR, { pop: 0.35 }), // 임계값(0.3) 초과 — 여기가 첫 비 예보
      entryAt(8 * HOUR, { pop: 0.8 }),
    ]

    const result = getNextRainInfo(forecast, 0.3, baseNow)

    expect(result.hasRain).toBe(true)
    expect(result.hoursUntil).toBe(5)
    expect(result.timeLabel).toBe('11시')
  })

  it('예보 기간 내내 비 소식이 없으면 hasRain: false를 반환한다', () => {
    const forecast = [entryAt(0, { pop: 0 }), entryAt(3 * HOUR, { pop: 0.1 })]

    expect(getNextRainInfo(forecast, 0.3, baseNow)).toEqual({ hasRain: false })
  })
})
