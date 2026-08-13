import { describe, it, expect, vi, beforeEach } from 'vitest'
import axios from 'axios'
import {
  searchCities,
  reverseGeocode,
  fetchCurrentWeather,
  fetchForecast,
  fetchAirPollutionForecast,
} from './weatherApi'

// 실제 네트워크를 타지 않도록 axios.get을 모킹한다. .env의 VITE_OPENWEATHER_API_KEY는
// vitest도 vite와 동일한 방식으로 로드하므로 assertApiKey()는 통과한다.
vi.mock('axios')

beforeEach(() => {
  axios.get.mockReset()
})

describe('searchCities', () => {
  it('Geocoding API 응답을 {name, country, state, lat, lon} 형태로 가공한다', async () => {
    axios.get.mockResolvedValue({
      data: [
        { name: 'Seoul', local_names: { ko: '서울' }, country: 'KR', state: '', lat: 37.5665, lon: 126.978 },
      ],
    })

    const results = await searchCities('서울')

    expect(axios.get).toHaveBeenCalledWith(
      expect.stringContaining('/geo/1.0/direct'),
      expect.objectContaining({ params: expect.objectContaining({ q: '서울', limit: 5 }) }),
    )
    expect(results).toEqual([{ name: '서울', country: 'KR', state: '', lat: 37.5665, lon: 126.978 }])
  })

  it('한국어 지명이 없으면 원문 지명을 그대로 사용한다', async () => {
    axios.get.mockResolvedValue({
      data: [{ name: 'Paris', country: 'FR', state: '', lat: 48.8566, lon: 2.3522 }],
    })

    const results = await searchCities('Paris')

    expect(results[0].name).toBe('Paris')
  })

  it('빈 문자열로 검색하면 API를 호출하지 않고 빈 배열을 반환한다', async () => {
    const results = await searchCities('   ')

    expect(results).toEqual([])
    expect(axios.get).not.toHaveBeenCalled()
  })
})

describe('reverseGeocode', () => {
  it('좌표로 지명을 조회한다', async () => {
    axios.get.mockResolvedValue({
      data: [{ name: 'Busan', local_names: { ko: '부산' }, country: 'KR', state: '' }],
    })

    const place = await reverseGeocode({ lat: 35.1796, lon: 129.0756 })

    expect(place).toEqual({ name: '부산', country: 'KR', state: '' })
  })

  it('결과가 없으면 null을 반환한다', async () => {
    axios.get.mockResolvedValue({ data: [] })

    const place = await reverseGeocode({ lat: 0, lon: 0 })

    expect(place).toBeNull()
  })
})

describe('fetchCurrentWeather', () => {
  it('응답을 화면에서 쓰는 필드로 가공한다', async () => {
    axios.get.mockResolvedValue({
      data: {
        weather: [{ main: 'Clouds', description: '구름조금' }],
        main: { temp: 27.6, feels_like: 29.1, pressure: 1010, humidity: 55 },
        wind: { speed: 2.1 },
        sys: { sunrise: 1000, sunset: 2000 },
        timezone: 32400,
      },
    })

    const weather = await fetchCurrentWeather({ lat: 37.5665, lon: 126.978 })

    expect(weather).toEqual({
      condition: '구름조금',
      conditionIcon: '☁️',
      conditionTheme: 'clouds',
      temperature: 28,
      feelsLike: 29,
      pressure: 1010,
      humidity: 55,
      windSpeed: 2.1,
      sunrise: 1000 * 1000,
      sunset: 2000 * 1000,
      timezoneOffset: 32400,
    })
  })

  it('알 수 없는 날씨 상태는 기본 온도계 아이콘을 쓴다', async () => {
    axios.get.mockResolvedValue({
      data: {
        weather: [{ main: 'Tornado', description: '토네이도' }],
        main: { temp: 20, feels_like: 20, pressure: 1000, humidity: 50 },
        wind: {},
        sys: {},
        timezone: 0,
      },
    })

    const weather = await fetchCurrentWeather({ lat: 0, lon: 0 })

    expect(weather.conditionIcon).toBe('🌡️')
    expect(weather.conditionTheme).toBe('clouds')
    expect(weather.windSpeed).toBe(0)
  })
})

describe('fetchForecast', () => {
  it('3시간 간격 예보 목록을 가공한다', async () => {
    axios.get.mockResolvedValue({
      data: {
        list: [
          {
            dt: 5000,
            dt_txt: '2026-08-14 15:00:00',
            main: { temp: 25.6 },
            pop: 0.42,
            weather: [{ main: 'Rain', description: '비' }],
          },
        ],
      },
    })

    const forecast = await fetchForecast({ lat: 37.5665, lon: 126.978 })

    expect(forecast).toEqual([
      {
        dt: 5000 * 1000,
        dtText: '2026-08-14 15:00:00',
        temp: 26,
        pop: 0.42,
        condition: '비',
        conditionIcon: '🌧️',
      },
    ])
  })
})

describe('fetchAirPollutionForecast', () => {
  it('대기질 예보 목록을 가공한다', async () => {
    axios.get.mockResolvedValue({
      data: {
        list: [{ dt: 6000, main: { aqi: 2 }, components: { pm2_5: 12.3, pm10: 20.1 } }],
      },
    })

    const pollution = await fetchAirPollutionForecast({ lat: 37.5665, lon: 126.978 })

    expect(pollution).toEqual([{ dt: 6000 * 1000, aqi: 2, pm2_5: 12.3, pm10: 20.1 }])
  })
})
