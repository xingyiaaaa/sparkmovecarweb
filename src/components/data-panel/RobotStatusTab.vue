<template>
  <div class="data-grid">
    <div class="data-cell">
      <span class="data-label">状态</span>
      <span class="data-value" :class="{ online: status.connected }">
        {{ status.connected ? '在线' : '离线' }}
      </span>
    </div>
    <div class="data-cell">
      <span class="data-label">电池</span>
      <span class="data-value">{{ status.battery }}%</span>
    </div>
    <div class="data-cell">
      <span class="data-label">电压</span>
      <span class="data-value">{{ status.voltage }}V</span>
    </div>
    <div class="data-cell">
      <span class="data-label">速度</span>
      <span class="data-value">{{ status.speed.toFixed(2) }}m/s</span>
    </div>
    <div class="data-cell">
      <span class="data-label">模式</span>
      <span class="data-value">{{ status.mode === 'AUTO' ? '自动' : status.mode === 'MANUAL' ? '手动' : status.mode }}</span>
    </div>
    <div class="data-cell">
      <span class="data-label">位置</span>
      <span class="data-value">({{ status.x.toFixed(1) }}, {{ status.y.toFixed(1) }})</span>
    </div>
  </div>
</template>

<script setup lang="ts">
type RobotStatus = {
  connected: boolean
  battery: number
  voltage: number
  speed: number
  mode: string
  x: number
  y: number
}

const props = defineProps<{ status: RobotStatus }>()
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

.data-value.online {
  color: var(--accent-green);
}
</style>
