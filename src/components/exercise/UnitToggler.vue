<script setup>
// UnitToggler: 대시보드 상단(Navigation Bar 옆)에 배치되어 온도 단위(섭씨/화씨)를 전환한다.
import { useConfigStore } from '@/stores/configStore'

const configStore = useConfigStore()
</script>

<template>
  <div class="unit-toggler">
    <span class="unit-toggler__label">날씨단위: {{ configStore.unitLabel }}</span>
    <button type="button" class="unit-toggler__btn" @click="configStore.toggleUnit()">
      단위변경
    </button>
  </div>
</template>

<style scoped>
.unit-toggler {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.85rem;
  color: var(--color-text);
  white-space: nowrap;
}

.unit-toggler__btn {
  padding: 6px 12px;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--color-text);
  background-color: var(--color-surface);
  border: 1px solid var(--color-card-border);
  border-radius: 8px;
  cursor: pointer;
}

.unit-toggler__btn:hover {
  border-color: var(--color-accent);
}
</style>
