<template>
  <div class="panel-section">
    <h4>地图信息</h4>
    <div class="info-row">
      <span>名称</span>
      <span class="info-value">{{ currentMap.name }}</span>
    </div>
    <div class="info-row">
      <span>分辨率</span>
      <span class="info-value">{{ currentMap.resolution.toFixed(2) }} m/cell</span>
    </div>
    <div class="info-row">
      <span>尺寸</span>
      <span class="info-value">{{ currentMap.width }}x{{ currentMap.height }}</span>
    </div>
    <div class="info-row">
      <span>建图状态</span>
      <span class="info-value" :style="{ color: mapping ? '#67c23a' : '#909399' }">
        {{ mapping ? '运行中' : '停止' }}
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { MapInfo } from '@/types'
const props = defineProps<{ currentMap: MapInfo; mapping: boolean }>()
</script>

<style lang="scss" scoped>
.panel-section {
  margin-bottom: 14px;
  padding: 14px 4px;

  h4 {
    font-size: 13px;
    font-weight: 600;
    color: $text-primary;
    margin-bottom: 12px;
    padding-left: 9px;
    border-left: 3px solid $theme-primary;
    line-height: 1.2;
  }
}

.info-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 4px 0;

  .info-value {
    color: $theme-primary;
    font-weight: 500;
  }
}
</style>
