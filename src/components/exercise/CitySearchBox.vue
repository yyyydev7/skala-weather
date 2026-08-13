<script setup>
// 도시 이름을 검색(Geocoding API)해서 대시보드에 추가하는 입력창.
// 실제 검색 호출과 결과 상태는 부모(WeatherHomeView)가 소유하고, 이 컴포넌트는 props/emits로만 통신한다.
defineProps({
  query: {
    type: String,
    default: '',
  },
  results: {
    type: Array,
    default: () => [],
  },
  isSearching: {
    type: Boolean,
    default: false,
  },
  errorMessage: {
    type: String,
    default: '',
  },
})

const emit = defineEmits(['update-query', 'add-city'])

function onInput(event) {
  emit('update-query', event.target.value)
}
</script>

<template>
  <div class="city-search">
    <input
      class="city-search__input"
      type="text"
      placeholder="🔍 도시 이름으로 검색 (예: 제주, Tokyo, Paris)"
      :value="query"
      @input="onInput"
    />

    <p v-if="isSearching" class="city-search__status">검색 중...</p>
    <p v-else-if="errorMessage" class="city-search__status city-search__status--error">
      {{ errorMessage }}
    </p>
    <p v-else-if="query.trim() && results.length === 0" class="city-search__status">
      검색 결과가 없습니다.
    </p>

    <ul v-if="results.length > 0" class="city-search__results">
      <li v-for="result in results" :key="`${result.lat}_${result.lon}`" class="city-search__result">
        <span class="city-search__result-name">
          📍 {{ result.name }}
          <span class="city-search__result-region">
            {{ [result.state, result.country].filter(Boolean).join(' · ') }}
          </span>
        </span>
        <button type="button" class="city-search__add-btn" @click="emit('add-city', result)">
          + 추가
        </button>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.city-search__input {
  width: 100%;
  box-sizing: border-box;
  padding: 10px 14px;
  font-size: 0.95rem;
  color: var(--color-text);
  background-color: var(--color-surface);
  border: 1px solid var(--color-input-border);
  border-radius: 8px;
  outline: none;
  transition: border-color 0.15s ease;
}

.city-search__input:focus {
  border-color: var(--color-accent);
}

.city-search__status {
  margin: 8px 0 0;
  font-size: 0.85rem;
  color: var(--color-text-muted);
}

.city-search__status--error {
  color: var(--color-danger-text);
}

.city-search__results {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 10px 0 0;
  padding: 0;
  list-style: none;
}

.city-search__result {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 14px;
  background-color: var(--color-surface-muted);
  border: 1px solid var(--color-card-border);
  border-radius: 8px;
}

.city-search__result-name {
  font-size: 0.9rem;
  color: var(--color-text-strong);
}

.city-search__result-region {
  margin-left: 4px;
  font-size: 0.8rem;
  color: var(--color-text-muted);
}

.city-search__add-btn {
  flex-shrink: 0;
  padding: 6px 12px;
  font-size: 0.8rem;
  font-weight: 700;
  color: #ffffff;
  background-color: var(--color-success);
  border: none;
  border-radius: 8px;
  cursor: pointer;
}

.city-search__add-btn:hover {
  background-color: var(--color-success-hover);
}
</style>
