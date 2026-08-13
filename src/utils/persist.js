// 스토어 상태를 localStorage에 저장/복원하기 위한 아주 얇은 헬퍼.
// 프라이빗 모드 등 localStorage를 쓸 수 없는 환경에서도 앱이 죽지 않도록 조용히 무시한다.
export function readPersisted(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw !== null ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

export function writePersisted(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // 저장 실패는 무시 — 앱 동작에는 영향 없음
  }
}
