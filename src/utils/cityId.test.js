import { describe, it, expect } from 'vitest'
import { makeCityId, parseCityId } from './cityId'

describe('makeCityId', () => {
  it('위도/경도를 밑줄로 이어붙인 문자열을 만든다', () => {
    expect(makeCityId({ lat: 37.5665, lon: 126.978 })).toBe('37.5665_126.978')
  })

  it('소수점 넷째 자리까지 반올림한다', () => {
    expect(makeCityId({ lat: 37.56654321, lon: 126.97801234 })).toBe('37.5665_126.978')
  })

  it('같은 좌표는 항상 같은 cityId를 만든다(멱등성)', () => {
    const coords = { lat: 35.1796, lon: 129.0756 }
    expect(makeCityId(coords)).toBe(makeCityId(coords))
  })
})

describe('parseCityId', () => {
  it('makeCityId로 만든 문자열을 다시 좌표로 복원한다', () => {
    const original = { lat: 37.5665, lon: 126.978 }
    const cityId = makeCityId(original)
    expect(parseCityId(cityId)).toEqual(original)
  })

  it('음수 좌표도 정상적으로 왕복 변환된다', () => {
    const original = { lat: -33.8688, lon: -70.6483 }
    const cityId = makeCityId(original)
    expect(parseCityId(cityId)).toEqual(original)
  })

  it('형식이 잘못된 문자열은 null을 반환한다', () => {
    expect(parseCityId('invalid')).toBeNull()
    expect(parseCityId('abc_def')).toBeNull()
    expect(parseCityId('')).toBeNull()
  })
})
