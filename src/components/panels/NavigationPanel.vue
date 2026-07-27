<template>
  <!-- 巡检任务 -->
  <div v-if="robotStore.status.connected" class="panel-section">
    <h4>巡检任务</h4>
    <div class="status-tag-row">
      <el-tag
        :type="statusTagType"
        size="small"
        effect="dark"
      >{{ navStore.inspectionStatusText }}</el-tag>
    </div>
    <div class="btn-group" style="margin-top: 8px">
      <el-button
        size="small"
        :type="navStore.isAddingMode ? 'warning' : 'default'"
        :disabled="navStore.isRunning || navStore.isPausedState"
        @click="navStore.onAddWaypoints()"
      >📍 添加航点</el-button>
      <el-button
        size="small"
        type="danger"
        v-if="navStore.isRunning"
        @click="navStore.onStopInspection()"
      >⏹ 终止</el-button>
      <el-button
        size="small"
        type="success"
        v-if="navStore.isAddingMode"
        @click="navStore.onCompleteWaypoints()"
      >✅ 完成添加</el-button>
    </div>
    <div class="btn-group" style="margin-top: 6px">
      <el-button
        size="small"
        type="danger"
        :disabled="!navStore.waypointList.length"
        @click="handleClearInspectionWaypoints"
      >🗑 清空航点</el-button>
      <el-button
        size="small"
        :type="navStore.isInitialPoseMode ? 'success' : 'default'"
        @click="toggleInitialPoseMode"
      >🎯 初始定位</el-button>
      <el-button
        size="small"
        type="primary"
        :disabled="!navStore.isSaved && !navStore.isPausedState"
        @click="navStore.onStartInspection()"
        v-if="!navStore.isRunning"
      >▶ 开始巡检</el-button>
      <el-button
        size="small"
        type="warning"
        v-if="navStore.isRunning"
        @click="navStore.onPauseInspection()"
      >⏸ 暂停</el-button>
    </div>
    <div class="info-row" style="margin-top: 8px">
      <span>航点总数</span>
      <span class="info-value">{{ navStore.waypointList.length }}</span>
    </div>
    <div class="info-row">
      <span>状态</span>
      <span class="info-value" :style="{ color: statusColor }">{{ navStore.currentStatus }}</span>
    </div>
  </div>

  <!-- 航点列表 -->
  <div class="panel-section">
    <h4>航点列表</h4>
    <div v-if="navStore.waypointList.length === 0" class="empty-state">
      <span>暂无航点</span>
    </div>
    <div v-else class="waypoint-list">
      <div v-for="(wp, idx) in navStore.waypointList" :key="idx" class="waypoint-item">
        <span class="wp-index">{{ idx + 1 }}</span>
        <span class="wp-coord">X {{ wp.x.toFixed(2) }}</span>
        <span class="wp-coord">Y {{ wp.y.toFixed(2) }}</span>
        <span class="wp-yaw">{{ (wp.yaw * 180 / Math.PI).toFixed(0) }}°</span>
        <el-button size="small" type="danger" @click="removeWaypointFromList(idx)">
          <el-icon><Delete /></el-icon>
        </el-button>
      </div>
    </div>
  </div>

  <!-- 预设航线库 -->
  <div class="panel-section">
    <h4>预设航线库</h4>

    <!-- 保存当前航线 -->
    <div v-if="navStore.isSaved || navStore.waypointList.length > 0" class="save-route-row">
      <el-input
        v-model="newRouteName"
        size="small"
        placeholder="输入航线名称（如：一楼大厅巡检线）"
        class="route-name-input"
      />
      <el-button
        size="small"
        type="primary"
        :disabled="!newRouteName.trim()"
        @click="handleSaveRoute"
      >保存当前航线</el-button>
    </div>

    <!-- 航线列表 -->
    <div v-if="navStore.savedRoutes.length === 0" class="empty-state" style="margin-top: 8px">
      <span>暂无保存的航线</span>
    </div>
    <div v-else class="route-list">
      <div v-for="route in navStore.savedRoutes" :key="route.id" class="route-item">
        <div class="route-info">
          <span class="route-name">{{ route.name }}</span>
          <span class="route-meta">{{ route.waypoints.length }} 个航点 · {{ route.createdAt }}</span>
        </div>
        <div class="route-actions">
          <el-button size="small" type="success" @click="handleLoadRoute(route.id)">使用</el-button>
          <el-button size="small" type="danger" @click="handleDeleteRoute(route.id)">删除</el-button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useNavigationStore } from '@/stores/navigation'
import { useRobotStore } from '@/stores/robot'
import { ElMessage } from 'element-plus'
import { Delete } from '@element-plus/icons-vue'

const navStore = useNavigationStore()
const robotStore = useRobotStore()

const newRouteName = ref('')

function handleClearInspectionWaypoints() {
  navStore.waypointList.splice(0, navStore.waypointList.length)
  navStore.addLog('系统提示: 已清空所有航点')
  navStore.updateInspectionUI()
}

function toggleInitialPoseMode() {
  if (navStore.isInitialPoseMode) {
    navStore.exitInitialPoseMode()
  } else {
    navStore.enterInitialPoseMode()
  }
}

function removeWaypointFromList(index: number) {
  navStore.waypointList.splice(index, 1)
  navStore.addLog(`已删除航点 #${index + 1}`)
  navStore.updateInspectionUI()
}

function handleSaveRoute() {
  if (!newRouteName.value.trim()) {
    ElMessage.warning('请输入航线名称')
    return
  }
  const result = navStore.saveCurrentRoute(newRouteName.value.trim())
  if (result) {
    ElMessage.success(`航线 "${newRouteName.value.trim()}" 已保存`)
    newRouteName.value = ''
  }
}

function handleLoadRoute(id: string) {
  const success = navStore.loadRoute(id)
  if (success) {
    ElMessage.success('航线已加载')
  }
}

function handleDeleteRoute(id: string) {
  const success = navStore.deleteRoute(id)
  if (success) {
    ElMessage.success('航线已删除')
  }
}

const statusTagType = computed(() => {
  switch (navStore.currentStatus) {
    case 'IDLE': return 'info'
    case 'ADDING': return 'warning'
    case 'SAVED': return 'success'
    case 'RUNNING': return 'primary'
    case 'PAUSED': return 'warning'
    default: return 'info'
  }
})

const statusColor = computed(() => {
  switch (navStore.currentStatus) {
    case 'IDLE': return '#909399'
    case 'ADDING': return '#e6a23c'
    case 'SAVED': return '#67c23a'
    case 'RUNNING': return '#409eff'
    case 'PAUSED': return '#ef6c00'
    default: return '#909399'
  }
})

navStore.subscribeInspectionStatus()
watch(() => robotStore.status.connected, (connected) => {
  if (connected) {
    setTimeout(() => navStore.subscribeInspectionStatus(), 500)
  }
})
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

.btn-group {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;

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

    &.el-button--primary {
      background: $btn-primary-bg;
      border-color: $btn-primary-bg;
      color: #ffffff;

      &:hover {
        background: $theme-primary-hover;
        border-color: $theme-primary-hover;
      }
    }

    &.el-button--danger {
      background: var(--bg-card);
      border-color: #f56c6c;
      color: #f56c6c;

      &:hover {
        background: rgba(245, 108, 108, 0.1);
      }
    }

    &.el-button--success {
      background: var(--bg-card);
      border-color: #67c23a;
      color: #67c23a;

      &:hover {
        background: rgba(103, 194, 58, 0.1);
      }
    }

    &.el-button--warning {
      background: var(--bg-card);
      border-color: #e6a23c;
      color: #e6a23c;

      &:hover {
        background: rgba(230, 162, 60, 0.1);
      }
    }

    &:disabled {
      background: var(--bg-card-2);
      border-color: var(--border-color);
      color: var(--text-muted);
      cursor: not-allowed;
    }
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

.status-tag-row {
  margin-bottom: 4px;
}

.empty-state {
  text-align: center;
  padding: 16px;
  color: $text-muted;
  background: $bg-card;
  border-radius: 6px;
}

.waypoint-list {
  max-height: 200px;
  overflow-y: auto;
}

.waypoint-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 6px;
  background: $bg-card;
  border-radius: 4px;
  margin-bottom: 3px;
  font-size: 11px;

  .wp-index {
    font-weight: 700;
    color: $theme-primary;
    min-width: 18px;
    text-align: center;
  }

  .wp-coord {
    color: $text-secondary;
    font-family: monospace;
  }

  .wp-yaw {
    color: $accent-yellow;
    font-family: monospace;
    min-width: 32px;
    text-align: right;
  }

  .el-button {
    flex: none;
    margin-left: auto;
    width: 22px;
    height: 22px;
    padding: 0;
  }
}

.save-route-row {
  display: flex;
  gap: 8px;
  margin-bottom: 8px;

  .route-name-input {
    flex: 1;
  }
}

.route-list {
  max-height: 200px;
  overflow-y: auto;
}

.route-item {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 8px;
  background: $bg-card;
  border-radius: 4px;
  margin-bottom: 4px;

  .route-info {
    flex: 1;
    min-width: 0;

    .route-name {
      display: block;
      font-size: 13px;
      font-weight: 500;
      color: $text-primary;
      margin-bottom: 2px;
    }

    .route-meta {
      display: block;
      font-size: 11px;
      color: $text-muted;
    }
  }

  .route-actions {
    display: flex;
    gap: 4px;
    flex-shrink: 0;

    .el-button {
      padding: 0 8px;
      height: 24px;
      font-size: 11px;
    }
  }
}
</style>
