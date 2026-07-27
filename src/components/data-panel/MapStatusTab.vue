<template>
  <div class="data-grid">
    <div class="data-cell">
      <span class="data-label">名称</span>
      <span class="data-value">{{ map.currentMap.name }}</span>
    </div>
    <div class="data-cell">
      <span class="data-label">尺寸</span>
      <span class="data-value">{{ map.currentMap.width }}x{{ map.currentMap.height }}</span>
    </div>
    <div class="data-cell">
      <span class="data-label">分辨率</span>
      <span class="data-value">{{ map.currentMap.resolution }}m/px</span>
    </div>
    <div class="data-cell">
      <span class="data-label">建图</span>
      <span class="data-value">{{ map.mapping ? '运行中' : '停止' }}</span>
    </div>
    <div class="data-cell">
      <span class="data-label">缩放</span>
      <span class="data-value">100%</span>
    </div>
  </div>
</template>

<script setup lang="ts">
type MapInfo = {
  currentMap: {
    name: string
    width: number
    height: number
    resolution: number
  }
  mapping: boolean
}

const props = defineProps<{ map: MapInfo }>()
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
