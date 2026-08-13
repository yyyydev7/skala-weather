// OpenWeatherMap API 연동 모듈.
// 현재 날씨 / 도시 검색(Geocoding) / 5일 예보 / 대기질 예보를 한 곳에서 관리한다.
import axios from 'axios'

const API_KEY = import.meta.env.VITE_OPENWEATHER_API_KEY

const GEO_URL = 'https://api.openweathermap.org/geo/1.0/direct'
const REVERSE_GEO_URL = 'https://api.openweathermap.org/geo/1.0/reverse'
const WEATHER_URL = 'https://api.openweathermap.org/data/2.5/weather'
const FORECAST_URL = 'https://api.openweathermap.org/data/2.5/forecast'
const AIR_POLLUTION_FORECAST_URL = 'https://api.openweathermap.org/data/2.5/air_pollution/forecast'

// OpenWeatherMap이 주는 날씨 상태(main)를 프로젝트에서 쓰는 이모지 아이콘으로 변환한다.
const CONDITION_ICONS = {
  Clear: '☀️',
  Clouds: '☁️',
  Rain: '🌧️',
  Drizzle: '🌦️',
  Thunderstorm: '⛈️',
  Snow: '❄️',
  Mist: '🌫️',
  Fog: '🌫️',
  Haze: '🌫️',
}

function iconFor(main) {
  return CONDITION_ICONS[main] ?? '🌡️'
}

// 카드/상세 페이지의 배경 테마에 쓰는 축약된 날씨 계열. 세부 상태(Rain/Drizzle 등)를 큰 그룹으로 묶는다.
const CONDITION_THEMES = {
  Clear: 'clear',
  Clouds: 'clouds',
  Rain: 'rain',
  Drizzle: 'rain',
  Thunderstorm: 'storm',
  Snow: 'snow',
  Mist: 'mist',
  Fog: 'mist',
  Haze: 'mist',
}

function themeFor(main) {
  return CONDITION_THEMES[main] ?? 'clouds'
}

function assertApiKey() {
  if (!API_KEY) {
    throw new Error(
      'OpenWeatherMap API 키가 설정되지 않았습니다. .env 파일의 VITE_OPENWEATHER_API_KEY를 확인하세요.',
    )
  }
}

// 도시 이름으로 위/경도를 검색한다. (Geocoding API) — 세계 어느 도시든 검색 가능하다.
export async function searchCities(query) {
  assertApiKey()
  const keyword = query.trim()
  if (!keyword) return []

  const response = await axios.get(GEO_URL, {
    params: { q: keyword, limit: 5, appid: API_KEY },
  })

  return response.data.map((item) => ({
    // 한국어 지명이 있으면 우선 사용하고, 없으면 원문 지명을 그대로 쓴다.
    name: item.local_names?.ko ?? item.name,
    country: item.country,
    state: item.state ?? '',
    lat: item.lat,
    lon: item.lon,
  }))
}

// 위도/경도로 지명을 역으로 조회한다. 저장 목록에 없는 좌표(공유 링크 등)로 상세 페이지에
// 직접 진입했을 때 도시 이름을 복원하는 용도로 쓴다.
export async function reverseGeocode({ lat, lon }) {
  assertApiKey()
  const response = await axios.get(REVERSE_GEO_URL, {
    params: { lat, lon, limit: 1, appid: API_KEY },
  })
  const item = response.data?.[0]
  if (!item) return null

  return {
    name: item.local_names?.ko ?? item.name,
    country: item.country,
    state: item.state ?? '',
  }
}

// 위도/경도로 실시간 날씨를 조회하고, 화면에서 바로 쓸 수 있는 형태로 가공해서 돌려준다.
export async function fetchCurrentWeather({ lat, lon }) {
  assertApiKey()
  const response = await axios.get(WEATHER_URL, {
    params: { lat, lon, appid: API_KEY, units: 'metric', lang: 'kr' },
  })
  const data = response.data
  const primary = data.weather?.[0]

  return {
    condition: primary?.description ?? '알 수 없음',
    conditionIcon: iconFor(primary?.main),
    conditionTheme: themeFor(primary?.main),
    temperature: Math.round(data.main.temp),
    feelsLike: Math.round(data.main.feels_like),
    pressure: data.main.pressure,
    humidity: data.main.humidity,
    windSpeed: data.wind?.speed ?? 0,
    sunrise: data.sys?.sunrise ? data.sys.sunrise * 1000 : null,
    sunset: data.sys?.sunset ? data.sys.sunset * 1000 : null,
    // 도시 현지 시간대 UTC 오프셋(초). sunrise/sunset을 "그 도시의 현지 시각"으로 표시할 때 필요하다.
    timezoneOffset: data.timezone ?? 0,
  }
}

// 5일치 · 3시간 간격 예보. 세차 추천의 강수확률(pop) 계산과, 상세 페이지의 시간별 날씨 표시에 쓴다.
export async function fetchForecast({ lat, lon }) {
  assertApiKey()
  const response = await axios.get(FORECAST_URL, {
    params: { lat, lon, appid: API_KEY, units: 'metric', lang: 'kr' },
  })

  return response.data.list.map((entry) => ({
    dt: entry.dt * 1000,
    dtText: entry.dt_txt,
    temp: Math.round(entry.main.temp),
    pop: entry.pop ?? 0, // 강수확률 0~1
    condition: entry.weather?.[0]?.description ?? '',
    conditionIcon: iconFor(entry.weather?.[0]?.main),
  }))
}

// 향후 며칠간 시간대별 대기질(미세먼지) 예보. aqi는 1(좋음) ~ 5(매우 나쁨).
export async function fetchAirPollutionForecast({ lat, lon }) {
  assertApiKey()
  const response = await axios.get(AIR_POLLUTION_FORECAST_URL, {
    params: { lat, lon, appid: API_KEY },
  })

  return response.data.list.map((entry) => ({
    dt: entry.dt * 1000,
    aqi: entry.main.aqi,
    pm2_5: entry.components.pm2_5,
    pm10: entry.components.pm10,
  }))
}
