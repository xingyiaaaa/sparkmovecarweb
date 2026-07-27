<template>
  <div class="data-grid">
    <div class="data-cell">
      <span class="data-label">是否导航</span>
      <span class="data-value">{{ navStatus.active ? '是' : '否' }}</span>
    </div>
    <div class="data-cell">
      <span class="data-label">是否暂停</span>
      <span class="data-value">{{ navStatus.paused ? '是' : '否' }}</span>
    </div>
    <div class="data-cell">
      <span class="data-label">当前航点</span>
      <span class="data-value">{{ navStatus.currentWaypointIndex + 1 }}/{{ waypointCount }}</span>
    </div>
    <div class="data-cell">
      <span class="data-label">进度</span>
      <span class="data-value">{{ navStatus.progress }}%</span>
    </div>
    <div class="data-cell">
      <span class="data-label">航点数</span>
      <span class="data-value">{{ waypointCount }}</span>
    </div>
    <div class="data-cell">
      <span class="data-label">路线数</span>
      <span class="data-value">{{ pathCount }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
type NavStatus = {
  active: boolean
  paused: boolean
  currentWaypointIndex: number
  progress: number
}

const props = defineProps<{
  navStatus: NavStatus
  waypointCount: number
  pathCount: number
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
