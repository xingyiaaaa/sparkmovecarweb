<template>
  <div v-if="robotConnected" class="panel-section">
    <h4>巡检任务</h4>
    <div class="status-tag-row">
      <el-tag :type="statusTagType" size="small" effect="dark">{{ inspectionStatusText }}</el-tag>
    </div>
    <div class="btn-group" style="margin-top: 8px">
      <el-button size="small" :type="isAddingMode ? 'warning' : 'default'" :disabled="isRunning || isPausedState" @click="$emit('add-waypoint')">📍 添加航点</el-button>
      <el-button size="small" type="danger" v-if="isRunning" @click="$emit('stop-inspection')">⏹ 终止</el-button>
      <el-button size="small" type="success" v-if="isAddingMode" @click="$emit('complete-waypoints')">✅ 完成添加</el-button>
    </div>
    <div class="btn-group" style="margin-top: 6px">
      <el-button size="small" type="danger" :disabled="waypointCount === 0" @click="$emit('clear-waypoints')">🗑 清空航点</el-button>
      <el-button size="small" :type="isInitialPoseMode ? 'success' : 'default'" @click="$emit('toggle-initial-pose')">🎯 初始定位</el-button>
      <el-button size="small" type="primary" :disabled="!canStartInspection" @click="$emit('start-inspection')" v-if="!isRunning">▶ 开始巡检</el-button>
      <el-button size="small" type="warning" v-if="isRunning" @click="$emit('pause-inspection')">⏸ 暂停</el-button>
    </div>
    <div class="info-row" style="margin-top: 8px">
      <span>航点总数</span>
      <span class="info-value">{{ waypointCount }}</span>
    </div>
    <div class="info-row">
      <span>状态</span>
      <span class="info-value" :style="{ color: statusColor }">{{ currentStatus }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{
  robotConnected: boolean
  inspectionStatusText: string
  isAddingMode: boolean
  isRunning: boolean
  isPausedState: boolean
  isInitialPoseMode: boolean
  waypointCount: number
  currentStatus: string
  statusColor: string
  statusTagType: string
  canStartInspection: boolean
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

.btn-group {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.el-button {
  flex: 1;
  min-width: 0;
  background: $bg-card;
  border-color: $border-color;
  color: $text-primary;
  font-weight: 500;
  border-radius: 6px;
  height: 32px;
  transition: all $transition;
}

.info-row {
  display: flex;
  justify-content: space-between;
  margin-top: 6px;
  font-size: 12px;
  color: $text-secondary;
}

.info-value {
  font-weight: 600;
  color: $text-primary;
}
</style>
