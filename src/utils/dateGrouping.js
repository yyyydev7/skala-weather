// 타임스탬프를 "그 날짜(현지 기준)"별로 묶기 위한 공용 헬퍼.
// carWashAdvisor.js(세차 추천)와 dailyForecast.js(5일 예보 요약)가 함께 쓴다.

export function toDateKey(ms) {
  const date = new Date(ms)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function groupByDate(list, dateOf) {
  const map = new Map()
  for (const entry of list) {
    const key = toDateKey(dateOf(entry))
    if (!map.has(key)) map.set(key, [])
    map.get(key).push(entry)
  }
  return map
}

// "오늘 · 8/13 (목)", "내일 · 8/14 (금)", "8/15 (토)"처럼 앞 두 날은 상대 표현을 붙여준다.
export function formatDateLabel(dateKey, index) {
  const [year, month, day] = dateKey.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  const weekday = date.toLocaleDateString('ko-KR', { weekday: 'short' })
  const prefix = index === 0 ? '오늘 · ' : index === 1 ? '내일 · ' : ''
  return `${prefix}${month}/${day} (${weekday})`
}
