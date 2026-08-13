// 5일 예보(강수확률)와 대기질 예보(미세먼지)를 조합해 "세차하기 좋은 날"을 추천한다.
// 데이터를 하루 단위로 묶고, 강수 위험과 미세먼지 등급 중 더 나쁜 쪽을 기준으로 추천 등급을 매긴다.
import { toDateKey, groupByDate, formatDateLabel } from './dateGrouping'

const RAIN_LEVEL_THRESHOLDS = [0.2, 0.4, 0.6] // 강수확률(0~1) 구간 경계 → level 0~3
const PM25_LEVEL_THRESHOLDS = [16, 36, 76] // 한국 통합대기환경지수 PM2.5 등급 경계(㎍/㎥) → level 0~3
const AIR_LABELS = ['좋음', '보통', '나쁨', '매우나쁨']
const RECOMMENDATION_META = [
  { label: '적극 추천', icon: '✅' },
  { label: '괜찮음', icon: '🙂' },
  { label: '비추천', icon: '⚠️' },
  { label: '비추천', icon: '🚫' },
]
const HOUR_MS = 60 * 60 * 1000
const DEFAULT_RAIN_THRESHOLD = 0.3 // "다음 비" 판단 기준 강수확률(30%)
const MIN_CLEAN_HOURS = 72 // 세차 효과가 "의미있다"고 볼 최소 유지 시간(3일) — 이보다 일찍 다시 비가 오면 등급을 낮춘다
const MAX_LEVEL = RECOMMENDATION_META.length - 1

function levelFromThresholds(value, thresholds) {
  return thresholds.filter((threshold) => value >= threshold).length
}

function gradeAirQuality(pm25) {
  const level = levelFromThresholds(pm25, PM25_LEVEL_THRESHOLDS)
  return { level, label: AIR_LABELS[level] }
}

function formatTimeLabel(ms) {
  return `${new Date(ms).getHours()}시`
}

// pollutionList(시간 단위)에서 forecast 슬롯(3시간 단위)과 가장 시각이 가까운 항목을 찾는다.
function findNearestPollution(pollutionList, dt) {
  if (pollutionList.length === 0) return null
  return pollutionList.reduce((closest, entry) =>
    Math.abs(entry.dt - dt) < Math.abs(closest.dt - dt) ? entry : closest,
  )
}

// fromDt 이후 다시 비가 올 때까지 남은 시간이 MIN_CLEAN_HOURS 이상인지 확인한다.
// (예보 범위를 벗어나 더 이상 비 데이터가 없으면 일단 "지속된다"고 본다 — 알 수 없는 미래를 나쁘게 볼 수는 없으니까.)
function isWashDurable(forecastList, fromDt) {
  const nextRain = getNextRainInfo(forecastList, DEFAULT_RAIN_THRESHOLD, fromDt)
  return !nextRain.hasRain || nextRain.hoursUntil >= MIN_CLEAN_HOURS
}

function scoreEntry(entry, pollutionList, forecastList) {
  const rainLevel = levelFromThresholds(entry.pop, RAIN_LEVEL_THRESHOLDS)
  const nearestPollution = findNearestPollution(pollutionList, entry.dt)
  const air = nearestPollution ? gradeAirQuality(nearestPollution.pm2_5) : null
  const conditionLevel = Math.max(rainLevel, air?.level ?? 0)

  // 이 시간에 세차했다고 가정하고, 그 직후부터 효과가 오래가는지도 등급에 반영한다.
  const durable = isWashDurable(forecastList, entry.dt + 3 * HOUR_MS)
  const level = durable ? conditionLevel : Math.min(conditionLevel + 1, MAX_LEVEL)
  return { entry, level }
}

function buildReason({ rainLevel, maxPop, air, durable, conditionLevel }) {
  const reasons = []
  if (rainLevel >= 2) {
    reasons.push(`강수확률이 최대 ${Math.round(maxPop * 100)}%로 높아요.`)
  } else if (rainLevel === 1) {
    reasons.push(`강수확률이 다소 있어요(최대 ${Math.round(maxPop * 100)}%).`)
  }

  if (air && air.level >= 2) {
    reasons.push(`미세먼지가 '${air.label}' 수준이에요.`)
  } else if (air && air.level === 1) {
    reasons.push(`미세먼지가 '보통' 수준이에요.`)
  }

  // 그 날 자체는 괜찮았는데(조건 등급 0~1), 하루이틀 안에 다시 비가 와서 등급이 깎인 경우를 설명해준다.
  if (!durable && conditionLevel <= 1) {
    reasons.push('다만 하루이틀 안에 다시 비가 와서 세차 효과가 오래가지 않을 수 있어요.')
  }

  if (reasons.length === 0) {
    reasons.push('강수·미세먼지 걱정 없이 세차하기 좋은 날이에요.')
  }
  return reasons.join(' ')
}

// forecastList: fetchForecast() 결과, pollutionList: fetchAirPollutionForecast() 결과
export function buildCarWashPlan(forecastList, pollutionList) {
  const forecastByDate = groupByDate(forecastList, (entry) => entry.dt)
  const pollutionByDate = groupByDate(pollutionList, (entry) => entry.dt)

  return Array.from(forecastByDate.entries())
    .slice(0, 5)
    .map(([dateKey, entries], index) => {
      const maxPop = Math.max(...entries.map((entry) => entry.pop))
      const avgTemp = entries.reduce((sum, entry) => sum + entry.temp, 0) / entries.length
      const representative = entries[Math.floor(entries.length / 2)]

      const pollutionEntries = pollutionByDate.get(dateKey) ?? []
      const avgPm25 = pollutionEntries.length
        ? pollutionEntries.reduce((sum, entry) => sum + entry.pm2_5, 0) / pollutionEntries.length
        : null

      const rainLevel = levelFromThresholds(maxPop, RAIN_LEVEL_THRESHOLDS)
      const air = avgPm25 !== null ? gradeAirQuality(avgPm25) : null
      const conditionLevel = Math.max(rainLevel, air?.level ?? 0)

      // 이 날 세차했다고 가정하고, 하루가 끝난 뒤에도 효과가 오래가는지(다음날 바로 비가 오진 않는지) 반영한다.
      const dayEndDt = entries[entries.length - 1].dt + 3 * HOUR_MS
      const durable = isWashDurable(forecastList, dayEndDt)
      const level = durable ? conditionLevel : Math.min(conditionLevel + 1, MAX_LEVEL)
      const meta = RECOMMENDATION_META[level]

      return {
        dateKey,
        label: formatDateLabel(dateKey, index),
        level,
        recommendation: meta.label,
        icon: meta.icon,
        reason: buildReason({ rainLevel, maxPop, air, durable, conditionLevel }),
        maxPop,
        avgTemp: Math.round(avgTemp),
        avgPm25: avgPm25 !== null ? Math.round(avgPm25) : null,
        airLabel: air?.label ?? '정보 없음',
        condition: representative?.condition ?? '',
      }
    })
}

// 오늘 남은 시간 중 세차하기 가장 좋은 연속 구간(3시간 슬롯 기준)을 찾는다.
// 여러 구간이 동점이면 더 가까운(빠른) 구간을 우선한다.
export function findBestWindowToday(forecastList, pollutionList, now = Date.now()) {
  const todayKey = toDateKey(now)
  const todayEntries = forecastList.filter((entry) => toDateKey(entry.dt) === todayKey)
  if (todayEntries.length === 0) return null

  const scored = todayEntries.map((item) => scoreEntry(item, pollutionList, forecastList))
  const minLevel = Math.min(...scored.map((item) => item.level))

  let bestRun = []
  let currentRun = []
  for (const item of scored) {
    if (item.level === minLevel) {
      currentRun.push(item)
      if (currentRun.length > bestRun.length) bestRun = currentRun
    } else {
      currentRun = []
    }
  }

  if (bestRun.length === 0) return null

  const meta = RECOMMENDATION_META[minLevel]
  return {
    level: minLevel,
    label: meta.label,
    icon: meta.icon,
    startLabel: formatTimeLabel(bestRun[0].entry.dt),
    endLabel: formatTimeLabel(bestRun[bestRun.length - 1].entry.dt + 3 * HOUR_MS),
  }
}

// 강수확률이 threshold(기본 30%) 이상으로 올라가는 가장 가까운 미래 시점까지 남은 시간을 계산한다.
// "지금 세차하면 얼마나 깨끗함이 유지되는지"를 알려주는 용도.
export function getNextRainInfo(forecastList, threshold = DEFAULT_RAIN_THRESHOLD, now = Date.now()) {
  const upcoming = forecastList.find((entry) => entry.dt >= now && entry.pop >= threshold)
  if (!upcoming) return { hasRain: false }

  return {
    hasRain: true,
    hoursUntil: Math.max(0, Math.round((upcoming.dt - now) / HOUR_MS)),
    timeLabel: formatTimeLabel(upcoming.dt),
    pop: upcoming.pop,
  }
}
