# 🌤️ SKALA Weather

Vue 3의 반응형 상태, Component 통신, Pinia, Vue Router, Axios, Vite 빌드까지 — 강의에서 배운 프론트엔드 프레임워크 개념을 정리하기 위해 만든 실시간 날씨 대시보드입니다.

OpenWeatherMap API를 이용해 전 세계 어느 도시든 검색해서 내 대시보드에 담아두고, 실시간 기온·습도·풍속과 시간별·5일 예보를 확인할 수 있습니다. 여기에 5일 예보의 강수확률과 대기질(미세먼지) 예보를 조합해 "세차하기 좋은 날"을 추천하는 기능을 직접 설계해 추가했습니다.

## 주요 기능

- 🔍 도시 이름 검색(Geocoding API)으로 대시보드에 추가, 카드의 ✕ 버튼으로 삭제
- 📍 브라우저 Geolocation API로 내 현재 위치의 날씨를 바로 추가
- 🖱️ 드래그 앤 드롭으로 카드 순서 변경 — 맨 앞 도시는 대표 도시로 크게 표시
- 🌡️ 실시간 기온·체감온도·습도·기압·풍속·일출일몰 확인, 섭씨/화씨 단위 전환
- 🕐 상세 페이지에서 3시간 간격 시간별 날씨(48시간)와 5일 요약 예보 확인
- ⭐ 즐겨찾기 등록/해제 — 홈 화면 상단에 즐겨찾기 도시만 모아서 표시
- 📊 등록 도시 기준 평균/최고/최저 기온 통계 페이지
- 🚿 강수확률 + 미세먼지 예보를 분석한 세차 타이밍 추천, 마지막 세차일 기록
- 🌙 라이트/다크 모드 전환 (OS 설정 자동 감지 + 수동 전환)
- 💾 저장 목록·즐겨찾기·단위·테마·세차 기록을 Local Storage에 저장해 새로고침해도 유지
- 🧭 정의되지 않은 경로 접근 시 404 페이지로 안내
- 📱 PWA 지원 — 홈 화면에 추가해서 앱처럼 실행 가능

## 기능 구현 상세

### 도시 검색 및 추가

`WeatherHomeView.vue`가 검색어(`searchQuery`)를 소유하고, 입력창 UI는 `CitySearchBox.vue`가 `props`/`emit`으로만 통신합니다.

- 검색어를 `watch()`로 감시하다가 입력이 멈춘 뒤 400ms가 지나야 Geocoding API를 호출합니다(디바운스). 타이핑할 때마다 API를 부르지 않기 위한 처리입니다.

```js
watch(searchQuery, (value) => {
  clearTimeout(searchTimer)
  const keyword = value.trim()
  if (!keyword) return
  isSearching.value = true
  searchTimer = setTimeout(() => runSearch(keyword), 400)
})
```

- 검색어가 빠르게 여러 번 바뀌면 먼저 보낸 요청의 응답이 나중에 도착할 수 있습니다. `searchToken` 카운터로 "가장 최근 요청인지"를 확인해, 낡은 응답은 화면에 반영하지 않고 버립니다.
- 검색어는 `watch()`로 URL 쿼리스트링(`?q=`)과 동기화해, 새로고침이나 뒤로가기를 해도 검색창 상태가 유지되도록 했습니다.
- 검색 결과 목록에서 `+ 추가` 버튼을 누르면 `emit('add-city', result)`가 부모로 전달되고, `weatherStore.addCity()`가 해당 좌표의 실시간 날씨를 바로 불러와 목록에 편입시킵니다.

### 내 위치 날씨 추가

브라우저의 `navigator.geolocation.getCurrentPosition()`으로 현재 좌표를 얻은 뒤, OpenWeatherMap의 Reverse Geocoding API로 좌표를 지명으로 복원해 대시보드에 추가합니다. 위치 권한 거부, 미지원 브라우저 등 실패 케이스는 각각 다른 안내 메시지로 처리했습니다.

### 카드 목록 — 드래그 앤 드롭 순서 변경

`WeatherCard.vue`에 HTML5 Drag and Drop 이벤트(`dragstart`, `dragover`, `dragenter`, `dragleave`, `drop`)를 연결해, 드래그를 시작한 카드의 `cityId`를 `dataTransfer`에 담아 보내고, 드롭된 카드가 이를 받아 `emit('reorder-drop', ...)`으로 부모에 전달합니다. 부모는 `weatherStore.reorderCities()`로 배열 순서를 바꾸고, 맨 앞 도시가 곧바로 상단의 대표 도시(`WeatherHero.vue`)로 반영됩니다.

### 즐겨찾기

각 날씨 카드의 ☆ 버튼을 누르면 `favoritesStore.toggleFavorite(cityId)`가 실행됩니다. 즐겨찾기 목록은 도시의 전체 정보가 아니라 `cityId`만 저장하고, 실제로 화면에 뿌릴 때는 `weatherStore.cityList`와 조합해서 사용합니다. 홈 화면 상단 "즐겨찾기한 도시" 섹션에서 별도로 확인할 수 있습니다.

### 상세 페이지 — 시간별 · 5일 예보

`/weather/:cityId` 경로로 진입하면 `WeatherDetailView.vue`가 라우트 파라미터(`props: true`로 컴포넌트 props에 그대로 주입)를 기준으로 날씨를 보여줍니다.

- 홈 화면에서 이미 불러온 도시라면 `weatherStore`의 캐시를 그대로 쓰고, 공유 링크 등으로 목록에 없는 도시에 직접 진입한 경우에만 API를 새로 호출합니다.
- 5일/3시간 간격 예보(`fetchForecast`) 응답 하나를 재사용해서, 앞부분 16개(48시간)는 시간별 날씨로, 날짜별로 묶은 결과는 5일 요약 예보로 가공합니다.
- 일출·일몰은 UTC 타임스탬프이므로, 응답에 함께 오는 그 도시의 UTC 오프셋(`timezoneOffset`)을 더해 "그 도시 현지 시각"으로 변환해서 보여줍니다.

### 날씨 통계 페이지

`/stats` 경로의 `WeatherStatsView.vue`는 등록된 모든 도시의 기온을 `reduce()`로 집계해 평균/최고/최저 기온과 즐겨찾기 개수를 요약해서 보여주고, 도시별 요약 목록에서 각 도시 상세 페이지로 바로 이동할 수 있습니다.

### 세차 타이밍 추천

`/car-wash` 경로에서 등록된 도시 중 하나를 골라, 5일 예보의 강수확률과 대기질 예보의 미세먼지(PM2.5)를 함께 분석해 날짜별 세차 추천 등급을 계산합니다. 계산 로직은 컴포넌트가 아니라 `utils/carWashAdvisor.js`에 순수 함수로 분리했습니다. 마지막 세차일은 `carWashLogStore`에 기록해, 일정 기간이 지나면 리마인드 메시지를 보여줍니다. "오늘 세차함" 버튼으로 기록한 뒤 잘못 눌렀을 때는 옆의 "기록 취소" 버튼(`carWashLogStore.clearLog()`)으로 되돌릴 수 있습니다.

### 다크 모드 · 온도 단위 토글

헤더의 `ThemeToggler.vue`, `UnitToggler.vue`는 각각 `themeStore`, `configStore`의 상태를 그대로 읽고 액션을 호출하는 얇은 컴포넌트입니다. 테마는 `'system' | 'light' | 'dark'` 세 값을 가지며, `'system'`일 때는 `window.matchMedia('(prefers-color-scheme: dark)')`로 OS 설정을 따릅니다. 실제 적용은 `document.documentElement.dataset.theme`를 갱신해, CSS에서 `[data-theme="dark"]` 선택자로 색상 변수를 스위칭하는 방식입니다.

### 404 처리

Vue Router의 Catch-all Route(`/:pathMatch(.*)*`)를 라우트 목록 맨 마지막에 배치해, 정의되지 않은 모든 경로를 `NotFoundView.vue`로 연결했습니다.

## 계산 로직

### 섭씨 → 화씨 변환

날씨 데이터는 항상 섭씨 원본으로 저장하고, 화면에 표시하는 시점에만 `configStore.unit`에 따라 변환합니다.

```js
function toDisplayUnit(rawTemp) {
  if (configStore.unit === 'fahrenheit') {
    return Math.round((rawTemp * 9) / 5 + 32)
  }
  return rawTemp
}
```

같은 계산이 `WeatherCard.vue`, `WeatherHero.vue`, `WeatherDetailView.vue`, `WeatherStatsView.vue`, `CarWashView.vue`에서 반복되는데, 각 컴포넌트가 독립적으로 표시 시점 변환을 책임지도록 의도적으로 남겨두었습니다. `WeatherDetailView.vue`의 시간별 날씨(48시간)와 `CarWashView.vue`의 날짜별 평균 기온은 초기 구현에서 이 변환이 누락돼 단위를 바꿔도 값이 그대로였던 버그가 있었고, 각각 `toDisplayUnit()`/`toDisplayTemp()` 호출을 추가해 수정했습니다.

### 더움 / 선선함 상태 배지

`weatherStore`가 API 응답을 저장하기 직전에 기온을 기준으로 상태를 판정해 도시 객체에 덧붙입니다.

| 기준        | 표시        |
| ----------- | ----------- |
| 26℃ 이상    | 🔥 더움     |
| 26℃ 미만    | ❄️ 선선함   |

### 세차 추천 등급

`utils/carWashAdvisor.js`에서 강수확률과 미세먼지(PM2.5) 각각을 4단계(0~3)로 나눈 뒤, 더 나쁜 쪽의 등급을 그 날의 최종 등급으로 채택합니다.

| 강수확률(pop) | 등급 |
| -------------- | ---- |
| 20% 미만       | 0    |
| 20~40%         | 1    |
| 40~60%         | 2    |
| 60% 이상       | 3    |

| PM2.5(㎍/㎥) | 등급 | 표시      |
| ------------- | ---- | --------- |
| 0~15          | 0    | 좋음      |
| 16~35         | 1    | 보통      |
| 36~75         | 2    | 나쁨      |
| 76 이상       | 3    | 매우나쁨  |

여기에 "세차 직후 하루이틀 안에 다시 비가 오면 효과가 오래가지 않는다"는 조건을 추가로 반영해, 조건 자체는 괜찮아 보여도(등급 0~1) 세차 지속성이 짧으면 등급을 한 단계 낮춥니다. 오늘 안에서 가장 좋은 등급이 이어지는 시간대는 3시간 슬롯 단위로 가장 긴 연속 구간을 찾아 "오늘의 베스트 타임"으로 안내합니다.

## 기술 스택

| 구분             | 기술                                | 사용 목적                                                       |
| ---------------- | ----------------------------------- | ---------------------------------------------------------------- |
| UI 프레임워크    | Vue 3                               | Composition API, `<script setup>` 기반 화면 구현                 |
| 빌드 도구        | Vite                                | 개발 서버, 환경변수, 프로덕션 번들링                              |
| 상태 관리        | Pinia                               | 날씨 목록, 즐겨찾기, 온도 단위, 테마, 세차 기록 전역 상태          |
| 라우팅           | Vue Router                          | 페이지 전환, 동적 Route, Catch-all Route, Lazy Loading            |
| HTTP 클라이언트  | Axios                               | OpenWeatherMap API(Geocoding·Weather·Forecast·Air Pollution) 요청 |
| 저장소           | Local Storage                       | 저장 도시, 즐겨찾기, 단위, 테마, 세차 기록 보존                    |
| PWA              | vite-plugin-pwa                     | 홈 화면 추가, 앱 셸(정적 자산) 오프라인 캐싱                       |
| 빌드/검사        | Vite, ESLint, Oxlint, Prettier      | 번들링, 정적 검사, 코드 포맷                                      |
| 테스트           | Vitest                              | 서비스/유틸 순수 로직 단위 테스트                                 |

이 프로젝트는 별도의 UI 컴포넌트 라이브러리(Element Plus 등)나 지도·애니메이션 라이브러리를 쓰지 않고, 직접 작성한 CSS 변수 기반 테마 시스템과 이모지 아이콘만으로 화면을 구성했습니다. 자세한 내용은 아래 "UI 구현 방식" 항목을 참고하세요.

## 시작하기

### 1. 패키지 설치

```sh
npm install
```

### 2. 환경변수 설정

[OpenWeatherMap](https://home.openweathermap.org/api_keys)에서 무료 API 키를 발급받은 뒤, `.env.example`을 복사해 `.env` 파일을 만들고 키를 채워 넣습니다.

```sh
cp .env.example .env
```

```env
VITE_OPENWEATHER_API_KEY=발급받은_API_키
```

> ⚠️ `.env`는 `.gitignore`에 포함되어 있어 git에 커밋되지 않습니다. 새로 발급한 키는 활성화까지 최대 2시간 정도 걸릴 수 있습니다.
>
> ⚠️ Vite 환경변수는 빌드 시 클라이언트 번들에 그대로 포함되므로, 브라우저 네트워크 탭에서 키가 노출되는 것을 완전히 막으려면 API 호출을 대신 처리하는 백엔드가 별도로 필요합니다. `.env` 분리는 어디까지나 "git 저장소에 키를 커밋하지 않기 위한" 조치입니다.

### 3. 개발 서버 실행

```sh
npm run dev
```

### 4. 프로덕션 빌드

```sh
npm run build
npm run preview   # 빌드 결과 로컬 확인
```

### 5. 코드 검사 및 테스트

```sh
npm run lint
npm run test:unit        # 1회 실행
npm run test:unit:watch  # 감시 모드
```

현재 유닛 테스트는 Axios를 모킹한 순수 로직(서비스/유틸: `weatherApi`, `carWashAdvisor`, `cityId`, `dailyForecast`)만 다룹니다. 컴포넌트 테스트를 추가하려면 `jsdom`과 `@vue/test-utils`를 설치해야 합니다.

## 배포

`npm run build`로 생성되는 `dist/` 폴더를 정적 호스팅(Vercel, Netlify, GitHub Pages 등)에 올리면 됩니다. 배포 플랫폼의 환경변수 설정에 `VITE_OPENWEATHER_API_KEY`를 등록해야 빌드 시 키가 주입됩니다.

Vue Router가 `createWebHistory()`를 사용하므로, `/weather/:cityId` 같은 경로에서 브라우저를 새로고침하면 배포 서버가 해당 URL에 맞는 정적 파일을 찾으려 합니다. SPA fallback(모든 요청을 `index.html`로 rewrite) 설정이 없으면 서버 404가 발생할 수 있으니, 배포 플랫폼에 맞는 rewrite 규칙을 등록해야 합니다.

## 사용 API (OpenWeatherMap, 모두 무료 플랜)

| API                                | 용도                                             |
| ----------------------------------- | ------------------------------------------------ |
| Geocoding / Reverse Geocoding API   | 도시 이름 검색, 내 위치 좌표 → 지명 변환          |
| Current Weather API                 | 실시간 기온·체감온도·습도·기압·풍속·일출일몰      |
| 5 Day / 3 Hour Forecast API         | 시간별 날씨, 5일 요약 예보, 세차 추천 강수확률 계산 |
| Air Pollution Forecast API          | 세차 추천의 미세먼지(PM2.5/PM10) 계산             |

## 프로젝트 구조

```text
src/
├── main.js                         # Vue 앱 생성, Pinia·Router 전역 등록
├── App.vue                         # 공통 레이아웃, Navigation, UnitToggler/ThemeToggler, RouterView
├── router/
│   └── index.js                    # Route 규칙, Lazy Loading, Catch-all Route
├── views/
│   ├── WeatherHomeView.vue         # 메인 대시보드 (검색, 내 위치, 즐겨찾기, 등록 도시 목록)
│   ├── WeatherDetailView.vue       # 도시 ID 기반 상세 날씨 + 시간별/5일 예보
│   ├── WeatherStatsView.vue        # 등록 도시 기온 통계 페이지
│   ├── CarWashView.vue             # 세차 타이밍 추천 페이지
│   ├── WeatherAboutView.vue        # 서비스 소개 페이지
│   └── NotFoundView.vue            # 정의되지 않은 경로 처리
├── components/exercise/
│   ├── BaseDashboardCard.vue       # slot 기반 공통 카드 레이아웃
│   ├── CitySearchBox.vue           # 도시 검색 입력·결과 목록, emit으로 부모와 통신
│   ├── WeatherCard.vue             # 날씨 카드 — 선택/즐겨찾기/삭제/드래그 재정렬 이벤트 emit
│   ├── WeatherCardSkeleton.vue     # 로딩 중 자리표시자 카드
│   ├── WeatherHero.vue             # 대표 도시를 크게 보여주는 히어로 섹션
│   ├── SkeletonBlock.vue           # shimmer 애니메이션 스켈레톤 블록
│   ├── ThemeToggler.vue            # Pinia 기반 라이트/다크 모드 전환
│   └── UnitToggler.vue             # Pinia 기반 섭씨/화씨 전환
├── stores/
│   ├── weatherStore.js             # 저장 도시 목록, 실시간 날씨 캐시, Local Storage 저장
│   ├── configStore.js              # 온도 단위 상태·심볼
│   ├── favoritesStore.js           # 즐겨찾기 도시 ID 목록
│   ├── themeStore.js               # 라이트/다크/시스템 테마 상태
│   └── carWashLogStore.js          # 마지막 세차일 기록·취소
├── services/
│   └── weatherApi.js               # OpenWeatherMap Axios 요청 함수 모음
├── utils/
│   ├── carWashAdvisor.js           # 세차 추천 등급·베스트 타임 계산
│   ├── dailyForecast.js            # 3시간 간격 예보를 5일 요약으로 가공
│   ├── dateGrouping.js             # 타임스탬프를 날짜별로 묶는 공용 헬퍼
│   ├── cityId.js                   # 좌표 ↔ cityId 문자열 상호 변환
│   └── persist.js                  # Local Storage 읽기/쓰기 공용 헬퍼
└── assets/
    ├── main.css                    # 전역 스타일 진입점
    ├── base.css                    # 기본 CSS 변수·리셋
    └── weatherThemes.css           # 날씨 상태별(맑음/흐림/비/눈 등) 테마 색상 변수
```

## Route 구성

| URL                 | Route name    | View                 | 설명                              |
| -------------------- | ------------- | -------------------- | --------------------------------- |
| `/`                   | `weather-home` | `WeatherHomeView`     | 메인 날씨 대시보드                |
| `/weather/:cityId`   | `weather-detail` | `WeatherDetailView` | 도시 ID 기반 상세 날씨            |
| `/stats`              | `weather-stats` | `WeatherStatsView`   | 등록 도시 기온 통계               |
| `/car-wash`           | `car-wash`     | `CarWashView`         | 세차 타이밍 추천                  |
| `/about`              | `weather-about` | `WeatherAboutView`   | 서비스 소개                       |
| `/:pathMatch(.*)*`   | `not-found`    | `NotFoundView`        | 존재하지 않는 경로 처리           |

모든 페이지 컴포넌트는 `import()`를 사용해 Lazy Loading 방식으로 불러옵니다. `/weather/:cityId`는 `props: true` 설정으로 라우트 파라미터를 컴포넌트 props로 그대로 주입받습니다.

## 전체 데이터 흐름

```text
사용자 입력 또는 페이지 진입
        ↓
View에서 ref, computed, watch로 화면 상태 관리
        ↓
필요한 경우 Pinia Store의 공유 상태 조회 또는 변경
        ↓
Service 계층에서 Axios로 외부 API 요청
        ↓
응답 데이터를 화면용 객체로 가공
        ↓
Component에 props로 전달
        ↓
Component는 사용자 행동을 emit으로 부모 View에 전달
```

역할을 나누면 다음과 같습니다.

- View: 페이지 단위 상태 조합, API 호출 흐름, Route 이동 처리
- Component: 재사용 가능한 UI 표현, `props`와 `emit` 기반 통신
- Pinia Store: 여러 화면에서 공유하는 도시 목록, 즐겨찾기, 단위, 테마, 세차 기록
- Service: OpenWeatherMap API 요청을 Axios로 분리
- Utility: 날씨 데이터를 기반으로 한 순수 계산 로직 분리

## Vue 개념 적용

### `<script setup>`과 Composition API

모든 컴포넌트는 `<script setup>` 문법으로 작성했습니다.

- `ref`: 검색어, 로딩 상태, 선택된 도시, 모달/드래그 여부 등 직접 변경되는 상태 관리
- `computed`: 화면에 뿌릴 도시 목록 필터링, 온도 단위 변환, 통계 요약, 즐겨찾기 여부 계산
- `watch`: 검색어 변경 시 디바운스 검색, URL 쿼리 동기화, 선택된 도시(`selectedCityId`) 변경 시 세차 예보 재조회, Local Storage 동기화
- `onMounted`: 초기 날씨 목록 조회, 상세 페이지 진입 시 시간별 예보 조회

### Vue Directive

| Directive          | 사용 위치 예시                                                             |
| ------------------- | --------------------------------------------------------------------------- |
| `v-if` / `v-else-if` / `v-else` | 로딩·에러·빈 목록 상태에 따른 조건부 렌더링 (`WeatherDetailView`, `CarWashView`) |
| `v-for`             | 날씨 카드 목록, 시간별/5일 예보 목록, 도시 선택 `<option>` 반복 렌더링          |
| `v-model`           | `CarWashView`의 도시 선택 `<select>`                                        |
| `v-bind`(`:class`, `:style`) | 날씨 상태별 테마 클래스(`weather-theme--rain` 등), 선택/드래그 상태 클래스 토글 |
| `v-on`(`@click`, `@input`, `@dragstart` 등) | 카드 클릭, 즐겨찾기 토글, 검색 입력, 드래그 앤 드롭 이벤트 처리    |

`v-for`로 렌더링하는 모든 목록에는 `:key`로 `cityId`, `dateKey` 등 고유값을 지정해 Vue가 각 항목을 정확히 추적하도록 했습니다.

### Component 통신

- `props` / `emit`: `CitySearchBox.vue`, `WeatherCard.vue`, `WeatherHero.vue`는 자체 상태를 거의 갖지 않고, 부모(View)로부터 데이터를 `props`로 받아 표시하고 사용자 행동은 `emit`으로 그대로 부모에 올려보냅니다.
- `slot`: `BaseDashboardCard.vue`는 아이콘/제목만 `props`로 받고, 카드 내부 실제 콘텐츠는 `<slot />`을 통해 각 View가 주입하는 공통 레이아웃 컴포넌트입니다.

### Pinia

Store는 `src/stores`에서 관리하며, `defineStore()`에 함수를 전달하는 방식으로 `ref`/`computed`가 각각 State/Getters 역할을, 일반 함수가 Actions 역할을 하도록 작성했습니다.

| Store              | 역할                                                             |
| ------------------- | ------------------------------------------------------------------ |
| `weatherStore.js`   | 저장 도시 목록, 실시간 날씨 캐시, 추가/삭제/재정렬, Local Storage 저장 |
| `configStore.js`    | 온도 단위(`unit`), 단위 심볼, 단위 전환                             |
| `favoritesStore.js` | 즐겨찾기 도시 ID 목록, Local Storage 저장                          |
| `themeStore.js`     | 라이트/다크/시스템 테마 상태, `document.documentElement`에 반영     |
| `carWashLogStore.js`| 마지막 세차일 기록·취소                                            |

모든 Store 상태는 `watch()`로 감시해 값이 바뀔 때마다 `utils/persist.js`를 통해 Local Storage에 저장하고, 앱이 처음 시작될 때 저장된 값을 읽어와 초기 상태로 사용합니다.

### Vue Router

- `RouterLink`: 헤더 내비게이션, 통계 페이지의 도시별 이동 링크
- `router.push()`: 카드 클릭 시 상세 페이지 이동, 세차 추천 화면 안내 링크 등 로직 처리 후 이동
- `router.replace()`: 검색어를 URL 쿼리(`?q=`)와 동기화할 때, 브라우저 히스토리를 불필요하게 쌓지 않기 위해 사용
- 동적 Route(`/weather/:cityId`)와 `props: true`로 라우트 파라미터를 컴포넌트에 전달
- Catch-all Route(`/:pathMatch(.*)*`)로 정의되지 않은 경로를 404 페이지로 연결

### Axios

외부 API 요청은 `src/services/weatherApi.js`에 모아두고, View/Store는 이 함수들만 호출합니다.

- `axios.get()`으로 Geocoding, Reverse Geocoding, Current Weather, 5 Day Forecast, Air Pollution Forecast 요청 처리
- `params` 옵션으로 위/경도, API 키, 언어(`lang: 'kr'`), 단위(`units: 'metric'`) 등 쿼리스트링 전달
- `async/await` + `try/catch`로 요청을 처리하고, 실패 시 화면에 안내 메시지를 표시
- 여러 도시의 날씨를 한 번에 불러올 때는 `Promise.allSettled()`로 병렬 요청하여, 일부 도시 요청이 실패해도 나머지는 정상적으로 표시되도록 처리
- 세차 추천 화면에서는 예보 API와 대기질 API를 `Promise.all()`로 동시에 요청

## UI 구현 방식

이 프로젝트는 Element Plus 같은 별도의 UI 컴포넌트 라이브러리나 Leaflet 같은 지도 라이브러리, Lottie 같은 애니메이션 라이브러리를 사용하지 않았습니다. 모든 화면은 순수 CSS와 이모지 아이콘만으로 구성했습니다.

- CSS 커스텀 프로퍼티(변수)로 색상 팔레트를 정의하고, `weatherThemes.css`에서 날씨 상태(맑음/흐림/비/뇌우/눈/안개)별 테마 색상을 `weather-theme--*` 클래스로 분리
- 다크 모드는 `document.documentElement`의 `data-theme` 속성을 토글하고, CSS에서 `[data-theme="dark"]` 선택자로 색상 변수를 재정의하는 방식으로 구현 (Element Plus 같은 라이브러리의 다크 모드 기능을 쓰지 않고 직접 구현)
- 로딩 상태는 `ElSkeleton` 같은 컴포넌트 대신, `SkeletonBlock.vue`에서 `@keyframes`로 shimmer 애니메이션을 직접 작성해 표현
- 에러·빈 상태 메시지도 별도 라이브러리 없이 `v-if` 조건부 렌더링과 스타일링된 `<p>` 태그로 처리

## Modern JavaScript 적용

- `async/await` 기반 비동기 API 처리
- `Promise.all()` / `Promise.allSettled()`로 여러 API 요청 병렬 처리
- Optional chaining(`?.`)과 nullish coalescing(`??`)으로 안전한 데이터 접근
- 배열 메서드 `map`, `filter`, `reduce`, `find`, `some`, `slice` 적극 활용
- `toLocaleDateString('ko-KR', { weekday: 'short' })`로 요일 포맷 처리
- ES Module `import`/`export` 구조 전체 적용
