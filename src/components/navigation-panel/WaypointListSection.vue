<template>
  <div class="panel-section">
    <h4>航点列表</h4>
    <div v-if="waypointList.length === 0" class="empty-state">
      <span>暂无航点</span>
    </div>
    <div v-else class="waypoint-list">
      <div v-for="(wp, idx) in waypointList" :key="idx" class="waypoint-item">
        <span class="wp-index">{{ idx + 1 }}</span>
        <span class="wp-coord">X {{ wp.x.toFixed(2) }}</span>
        <span class="wp-coord">Y {{ wp.y.toFixed(2) }}</span>
        <span class="wp-yaw">{{ (wp.yaw * 180 / Math.PI).toFixed(0) }}°</span>
        <el-button size="small" type="danger" @click="$emit('remove-waypoint', idx)"> 
          <el-icon><Delete /></el-icon>
        </el-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Delete } from '@element-plus/icons-vue'

type Waypoint = {
  x: number
  y: number
  yaw: number
}

const props = defineProps<{
  waypointList: Waypoint[]
}>()
</script>

<style lang="scss" scoped>
.panel-section {
  margin-bottom: 14px;
  padding: 14px 4px;
}

h4 {
  font-size: 13px;
  font-weight: 600;
  color: $text-primary;
  margin-bottom: 12px;
  padding-left: 9px;
  border-left: 3px solid $theme-primary;
  line-height: 1.2;
}

.waypoint-list,
.empty-state {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.waypoint-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px;
  background: $bg-card;
  border: 1px solid $border-color;
  border-radius: 8px;
}

.wp-index {
  width: 24px;
  text-align: center;
  font-weight: 700;
  color: $text-primary;
}

.wp-coord,
.wp-yaw {
  color: $text-secondary;
  font-size: 12px;
}
</style>
