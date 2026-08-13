import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'weather-home',
      // 지연 로딩(lazy loading): 방문 시점에만 청크를 내려받는다.
      component: () => import('../views/WeatherHomeView.vue'),
    },
    {
      path: '/about',
      name: 'weather-about',
      component: () => import('../views/WeatherAboutView.vue'),
    },
    {
      path: '/weather/:cityId',
      name: 'weather-detail',
      component: () => import('../views/WeatherDetailView.vue'),
      props: true, // route.params.cityId를 컴포넌트 props로 그대로 주입
    },
    {
      path: '/stats',
      name: 'weather-stats',
      component: () => import('../views/WeatherStatsView.vue'),
    },
    {
      path: '/car-wash',
      name: 'car-wash',
      component: () => import('../views/CarWashView.vue'),
    },
    {
      // Catch-all Route: 정의되지 않은 모든 경로 처리 (반드시 마지막에 위치)
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('../views/NotFoundView.vue'),
    },
  ],
})

export default router
