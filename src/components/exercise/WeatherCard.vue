<script setup>
// 부모(WeatherHomeView)로부터 선택된 도시 객체를 props로 전달받아 표시한다.
// 카드 클릭/즐겨찾기/삭제/드래그 재정렬을 각각 이벤트로 부모에게 전달한다.
import { computed, ref } from 'vue'
import { useConfigStore } from '@/stores/configStore'
import { useFavoritesStore } from '@/stores/favoritesStore'

const props = defineProps({
  city: {
    type: Object,
    required: true,
  },
  selected: {
    type: Boolean,
    default: false,
  },
  removable: {
    type: Boolean,
    default: false,
  },
  // true면 카드를 드래그해서 목록 순서를 바꿀 수 있다. (홈 화면 "내가 추가한 도시" 그리드에서만 사용)
  reorderable: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['select-card', 'click-detail', 'remove-city', 'reorder-drop'])

const configStore = useConfigStore()
const favoritesStore = useFavoritesStore()
const isDragOver = ref(false)

// city.temperature는 항상 섭씨(원본) 값으로 보관하고, 화면 표시 시점에만 단위를 변환한다.
const displayTemp = computed(() => {
  const rawTemp = props.city.temperature
  if (configStore.unit === 'fahrenheit') {
    return Math.round((rawTemp * 9) / 5 + 32)
  }
  return rawTemp
})

function onSelectCard(city) {
  emit('select-card', city)
}

function onClickDetail(city) {
  // 버튼 클릭이 카드 선택으로 다시 버블링되지 않도록 별도 이벤트로만 전달한다.
  emit('click-detail', city)
}

function onRemoveCity(city) {
  emit('remove-city', city)
}

function onToggleFavorite(city) {
  favoritesStore.toggleFavorite(city.cityId)
}

// HTML5 Drag and Drop: 드래그를 시작한 카드의 cityId를 dataTransfer에 실어 보낸다.
function onDragStart(event) {
  if (!props.reorderable) return
  event.dataTransfer.effectAllowed = 'move'
  event.dataTransfer.setData('text/plain', props.city.cityId)
}

function onDragEnter() {
  if (props.reorderable) isDragOver.value = true
}

function onDragLeave() {
  isDragOver.value = false
}

function onDrop(event) {
  if (!props.reorderable) return
  isDragOver.value = false
  const draggedCityId = event.dataTransfer.getData('text/plain')
  if (draggedCityId && draggedCityId !== props.city.cityId) {
    emit('reorder-drop', { draggedCityId, targetCity: props.city })
  }
}
</script>

<template>
  <article
    class="weather-card"
    :class="[
      `weather-theme--${city.conditionTheme ?? 'clouds'}`,
      {
        'weather-card--selected': selected,
        'weather-card--reorderable': reorderable,
        'weather-card--drag-over': isDragOver,
      },
    ]"
    :draggable="reorderable"
    @click="onSelectCard(city)"
    @dragstart="onDragStart"
    @dragover.prevent
    @dragenter.prevent="onDragEnter"
    @dragleave="onDragLeave"
    @drop.prevent="onDrop"
  >
    <button
      type="button"
      class="weather-card__favorite-btn"
      :class="{ 'weather-card__favorite-btn--active': favoritesStore.isFavorite(city.cityId) }"
      :aria-label="favoritesStore.isFavorite(city.cityId) ? '즐겨찾기 해제' : '즐겨찾기 추가'"
      @click.stop="onToggleFavorite(city)"
    >
      {{ favoritesStore.isFavorite(city.cityId) ? '⭐' : '☆' }}
    </button>

    <button
      v-if="removable"
      type="button"
      class="weather-card__remove-btn"
      aria-label="도시 목록에서 삭제"
      @click.stop="onRemoveCity(city)"
    >
      ✕
    </button>

    <span class="weather-card__badge" :class="`weather-card__badge--${city.statusType}`">
      {{ city.statusIcon }} {{ city.statusLabel }}
    </span>

    <span class="weather-card__icon-badge">
      <span class="weather-card__icon">{{ city.conditionIcon }}</span>
    </span>
    <p class="weather-card__name">{{ city.name }}</p>
    <p class="weather-card__condition">{{ city.condition }}</p>
    <p class="weather-card__temp">{{ displayTemp }}<span>{{ configStore.unitSymbol }}</span></p>

    <button type="button" class="weather-card__detail-btn" @click.stop="onClickDetail(city)">
      상세보기 →
    </button>

    <p v-if="reorderable" class="weather-card__drag-hint">⠿ 드래그해서 순서 변경</p>
  </article>
</template>

<style scoped>
.weather-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 26px 20px 20px;
  background: var(--theme-wash), var(--color-surface);
  background-repeat: no-repeat;
  border: 1px solid var(--color-card-border);
  border-radius: 16px;
  text-align: center;
  cursor: pointer;
  transition:
    transform 0.18s ease,
    border-color 0.18s ease,
    box-shadow 0.18s ease;
}

.weather-card:hover {
  transform: translateY(-4px);
  border-color: var(--theme-accent);
  box-shadow:
    var(--shadow-card-hover),
    0 0 0 1px color-mix(in srgb, var(--theme-accent) 35%, transparent);
}

.weather-card--selected {
  border-color: var(--color-accent);
  box-shadow: var(--shadow-selected-ring);
}

.weather-card--reorderable {
  cursor: grab;
}

.weather-card--reorderable:active {
  cursor: grabbing;
}

.weather-card--drag-over {
  border-color: var(--color-accent);
  border-style: dashed;
}

.weather-card__favorite-btn {
  position: absolute;
  top: 10px;
  left: 10px;
  width: 30px;
  height: 30px;
  padding: 0;
  font-size: 1.1rem;
  line-height: 1;
  color: var(--color-icon-muted);
  background: none;
  border: none;
  border-radius: 50%;
  cursor: pointer;
  transition: transform 0.1s ease;
}

.weather-card__favorite-btn:hover {
  transform: scale(1.15);
}

.weather-card__favorite-btn--active {
  color: var(--color-favorite);
}

.weather-card__remove-btn {
  position: absolute;
  top: 10px;
  right: 10px;
  width: 26px;
  height: 26px;
  padding: 0;
  font-size: 0.85rem;
  line-height: 1;
  color: var(--color-icon-muted);
  background-color: var(--color-surface);
  border: 1px solid var(--color-card-border);
  border-radius: 50%;
  cursor: pointer;
  transition:
    color 0.15s ease,
    border-color 0.15s ease;
}

.weather-card__remove-btn:hover {
  color: var(--color-danger);
  border-color: var(--color-danger);
}

.weather-card__badge {
  position: absolute;
  top: 14px;
  right: 14px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 0.75rem;
  font-weight: 600;
  color: #ffffff;
}

.weather-card:has(.weather-card__remove-btn) .weather-card__badge {
  top: 44px;
}

.weather-card__badge--hot {
  background-color: #e0654f;
}

.weather-card__badge--cool {
  background-color: var(--color-accent);
}

.weather-card__icon-badge {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 76px;
  height: 76px;
  margin-bottom: 6px;
  background: var(--theme-icon-bg);
  border-radius: 50%;
  box-shadow: 0 6px 16px color-mix(in srgb, var(--theme-accent) 40%, transparent);
  transition: transform 0.18s ease;
}

.weather-card:hover .weather-card__icon-badge {
  transform: scale(1.06) rotate(-4deg);
}

.weather-card__icon {
  font-size: 2.35rem;
  line-height: 1;
  filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.12));
}

.weather-card__name {
  margin: 10px 0 0;
  font-size: 1.08rem;
  font-weight: 700;
  letter-spacing: -0.01em;
  color: var(--color-text-strong);
}

.weather-card__condition {
  margin: 2px 0 12px;
  font-size: 0.85rem;
  color: var(--color-text-muted);
}

.weather-card__temp {
  margin: 0 0 18px;
  font-size: 2.2rem;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--color-text-strong);
}

.weather-card__temp span {
  margin-left: 2px;
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--color-text-muted);
}

.weather-card__detail-btn {
  width: 100%;
  padding: 10px 14px;
  font-size: 0.85rem;
  font-weight: 700;
  color: var(--color-text);
  background-color: var(--color-surface-muted);
  border: 1px solid var(--color-input-border);
  border-radius: 8px;
  cursor: pointer;
}

.weather-card__detail-btn:hover {
  color: #ffffff;
  background-color: var(--theme-accent);
  border-color: var(--theme-accent);
}

.weather-card__drag-hint {
  margin: 6px 0 0;
  font-size: 0.7rem;
  color: var(--color-icon-muted);
}
</style>
