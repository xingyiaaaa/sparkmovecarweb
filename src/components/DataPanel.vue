<template>
  <div class="data-panel" v-show="expanded">
    <div class="panel-header">
      <span class="panel-title">数据面板</span>
      <el-icon class="panel-close" @click="expanded = false"><Close /></el-icon>
    </div>

    <div class="panel-body">
      <el-tabs v-model="activeTab" size="small">
        <el-tab-pane label="机器人" name="robot">
          <RobotStatusTab :status="robotStore.status" />
        </el-tab-pane>

        <el-tab-pane label="地图" name="map">
          <MapStatusTab :map="{ currentMap: mapStore.currentMap, mapping: mapStore.mapping }" />
        </el-tab-pane>

        <el-tab-pane label="导航" name="navigation">
          <NavigationStatusTab
            :nav-status="navStore.navStatus"
            :waypoint-count="navStore.waypoints.length"
            :path-count="navStore.paths.length"
          />
        </el-tab-pane>

        <el-tab-pane label="任务" name="task">
          <TaskStatusTab :current-task="currentTask" :task-status="taskStatus" />
        </el-tab-pane>

        <el-tab-pane label="ROS话题" name="ros">
          <RosTopicTab />
        </el-tab-pane>

        <el-tab-pane label="控制台" name="console">
          <ConsoleLogPanel :logs="logs" />
        </el-tab-pane>
      </el-tabs>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, defineAsyncComponent, h } from 'vue'
import { Close } from '@element-plus/icons-vue'
import { useRobotStore } from '@/stores/robot'
import { useMapStore } from '@/stores/map'
import { useNavigationStore } from '@/stores/navigation'
import { mockLogs } from '@/mock/data'

const RobotStatusTab = defineAsyncComponent({
  loader: () => import('@/components/data-panel/RobotStatusTab.vue'),
  delay: 80,
})
const MapStatusTab = defineAsyncComponent({
  loader: () => import('@/components/data-panel/MapStatusTab.vue'),
  delay: 80,
})
const NavigationStatusTab = defineAsyncComponent({
  loader: () => import('@/components/data-panel/NavigationStatusTab.vue'),
  delay: 100,
})
const TaskStatusTab = defineAsyncComponent({
  loader: () => import('@/components/data-panel/TaskStatusTab.vue'),
  delay: 100,
})
const ConsoleLogPanel = defineAsyncComponent({
  loader: () => import('@/components/data-panel/ConsoleLogPanel.vue'),
  delay: 120,
})
const RosTopicTab = defineAsyncComponent({
  loader: () => import('@/components/data-panel/RosTopicTab.vue'),
  loadingComponent: {
    render() {
      return h('div', { style: 'padding: 18px 0; color: #999; text-align: center;' }, '加载 ROS 话题...')
    },
  },
  delay: 150,
})

const robotStore = useRobotStore()
const mapStore = useMapStore()
const navStore = useNavigationStore()

const expanded = ref(false)
const activeTab = ref('robot')
const logs = ref(mockLogs)

const currentTask = computed(() => {
  if (navStore.navStatus.active) return '自动巡检 - ' + (navStore.currentPath?.name || '未知路线')
  if (mapStore.mapping) return 'SLAM建图'
  return '待命'
})

const taskStatus = computed(() => {
  if (navStore.navStatus.active) return navStore.navStatus.paused ? '已暂停' : '执行中'
  if (mapStore.mapping) return '建图中'
  return '空闲'
})

function handleToggleDataPanel() {
  expanded.value = !expanded.value
}

onMounted(() => {
  window.addEventListener('toggle-data-panel', handleToggleDataPanel)
})

onUnmounted(() => {
  window.removeEventListener('toggle-data-panel', handleToggleDataPanel)
})
</script>

<style lang="scss" scoped>
.data-panel {
  position: absolute;
  left: $left-toolbar-width + 8px;
  bottom: $bottom-height + 8px;
  width: 420px;
  max-height: 60vh;
  display: flex;
  flex-direction: column;
  background: $bg-secondary;
  border: 1px solid $border-color;
  border-radius: 8px;
  box-shadow: var(--shadow);
  z-index: 50;
  overflow: hidden;
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 14px;
  border-bottom: 1px solid $border-color;
  background: var(--bg-card-2);
}

.panel-title {
  font-size: 13px;
  font-weight: 600;
  color: $text-primary;
}

.panel-close {
  cursor: pointer;
  color: $text-muted;
  font-size: 16px;
  transition: color $transition;

  &:hover {
    color: $accent-red;
  }
}

.panel-body {
  padding: 12px 16px;
  max-height: calc(60vh - 44px);
  overflow-y: auto;

  :deep(.el-tabs__header) {
    margin-bottom: 10px;
  }

  :deep(.el-tabs__item) {
    color: $text-muted;
    font-size: 12px;
    height: 30px;
    line-height: 30px;

    &.is-active {
      color: $theme-primary;
    }
  }

  :deep(.el-tabs__active-bar) {
    background-color: $theme-primary;
  }
}

</style>
