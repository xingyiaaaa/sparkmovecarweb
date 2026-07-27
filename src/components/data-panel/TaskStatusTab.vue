<template>
  <div class="data-grid">
    <div class="data-cell full">
      <span class="data-label">当前任务</span>
      <span class="data-value">{{ currentTask }}</span>
    </div>
    <div class="data-cell full">
      <span class="data-label">状态</span>
      <span class="data-value">{{ taskStatus }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{
  currentTask: string
  taskStatus: string
}>()
</script>

<style lang="scss" scoped>
.data-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 8px;
}

.data-cell {
  padding: 8px 12px;
  background: var(--bg-card-2);
  border: 1px solid var(--border-color);
  border-radius: 4px;
}

.data-cell.full {
  grid-column: 1 / -1;
}

.data-label {
  display: block;
  font-size: 11px;
  color: var(--text-muted);
  margin-bottom: 2px;
}

.data-value {
  font-size: 13px;
  color: var(--text-primary);
  font-weight: 500;
}
</style>
