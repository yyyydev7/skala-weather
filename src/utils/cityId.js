// 위도/경도를 사람이 읽을 수 있고 라우팅(/weather/:cityId)에도 안전한 문자열로 상호 변환한다.
// 예: { lat: 37.5665, lon: 126.978 } -> "37.5665_126.978"
// 고정된 도시 목록 대신 검색으로 임의의 좌표를 추가하는 구조이므로,
// cityId 자체에 위치 정보를 담아 저장 목록과 무관하게 상세 페이지를 재현할 수 있게 한다.
export function makeCityId({ lat, lon }) {
  return `${roundCoord(lat)}_${roundCoord(lon)}`
}

export function parseCityId(cityId) {
  const [latPart, lonPart] = String(cityId).split('_')
  const lat = Number(latPart)
  const lon = Number(lonPart)
  if (Number.isNaN(lat) || Number.isNaN(lon)) return null
  return { lat, lon }
}

function roundCoord(value) {
  return Math.round(value * 10000) / 10000
}
