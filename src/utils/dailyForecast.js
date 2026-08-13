// 3시간 간격 예보(fetchForecast 결과)를 하루 단위로 묶어 최고/최저 기온과 대표 날씨 상태를 요약한다.
import { groupByDate, formatDateLabel } from './dateGrouping'

// 하루 중 대표로 보여줄 날씨 상태는 "정오에 가장 가까운 슬롯"을 쓴다 — 아침/밤보다 낮 날씨가
// 그 날을 더 잘 대표하고, 5일 뒤로 갈수록 슬롯이 적어져도(2~3개) 안정적으로 하나를 고를 수 있다.
function pickRepresentative(entries) {
  const distanceFromNoon = (dt) => Math.abs(new Date(dt).getHours() - 12)
  return entries.reduce((closest, entry) =>
    distanceFromNoon(entry.dt) < distanceFromNoon(closest.dt) ? entry : closest,
  )
}

// forecastList: fetchForecast() 결과. 최대 5일치를 반환한다.
export function buildDailyForecast(forecastList) {
  const byDate = groupByDate(forecastList, (entry) => entry.dt)

  return Array.from(byDate.entries())
    .slice(0, 5)
    .map(([dateKey, entries], index) => {
      const representative = pickRepresentative(entries)

      return {
        dateKey,
        label: formatDateLabel(dateKey, index),
        minTemp: Math.round(Math.min(...entries.map((entry) => entry.temp))),
        maxTemp: Math.round(Math.max(...entries.map((entry) => entry.temp))),
        maxPop: Math.max(...entries.map((entry) => entry.pop)),
        condition: representative.condition,
        conditionIcon: representative.conditionIcon,
      }
    })
}
