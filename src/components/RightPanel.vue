<template>
  <aside class="right-panel">
    <div class="panel-title">{{ panelTitle }}</div>
    <div class="suspense-container">
      <div v-if="suspenseError || suspenseTimedOut" class="panel-body panel-error-state">
        <div class="error-icon">⚠️</div>
        <div class="error-message">
          {{ suspenseError || '面板加载超时，可能网络不稳定，请稍后重试。' }}
        </div>
        <button class="retry-btn" type="button" @click="handleRetryPanel">
          重试加载
        </button>
      </div>
      <Suspense v-else :key="mapStore.activeTool" timeout="0">
        <template #default>
          <div class="panel-body" ref="panelContentRef">

            <!-- ==================== 建图（二级菜单联动） ==================== -->
            <template v-if="mapStore.activeTool === 'mapping'">
              <MappingPanel />
              <!-- 二级【实时控制】：摄像头 + 手动控制合并展示 -->
              <template v-if="mapStore.currentMappingTab === 'control'">
                <CameraPanel />
                <TeleopPanel />
              </template>
            </template>

            <!-- ==================== 地图处理（画笔/橡皮擦 修补栅格地图）—— 建图页始终显示，地图页仅"编辑地图"二级 ==================== -->
            <MapEditPanel
              v-if="isMapEditPage && (mapStore.activeTool !== 'map' || mapStore.currentMapTab === 'edit')"
            />

            <!-- ==================== 导航（巡检任务 + 航点列表） ==================== -->
            <NavigationPanel v-if="mapStore.activeTool === 'navigation'" />

            <!-- ==================== 日志 ==================== -->
            <LogPanel v-if="mapStore.activeTool === 'log'" />

            <!-- ==================== 设置 ==================== -->
            <SettingsPanel v-if="mapStore.activeTool === 'settings'" />

            <!-- ==================== 地图（二级菜单联动） ==================== -->
            <template v-if="mapStore.activeTool === 'map'">
              <!-- 二级【地图信息】 -->
              <MapInfoPanel
                v-if="mapStore.currentMapTab === 'info'"
                :current-map="mapStore.currentMap"
                :mapping="mapStore.mapping"
              />

              <!-- 二级【连接状态】 -->
              <MapConnectionPanel
                v-if="mapStore.currentMapTab === 'connection'"
                :connected="robotStore.status.connected"
                :ip="robotStore.ip"
                :port="robotStore.port"
              />

              <!-- 二级【编辑地图】无额外内容时的占位提示 -->
              <MapEditHintPanel v-if="mapStore.currentMapTab === 'edit' && !mapStore.mapEditActive" />
            </template>

          </div>
        </template>

        <template #fallback>
          <div class="panel-body panel-loading-placeholder">
            <div class="placeholder-item" v-for="i in 5" :key="i" :style="{ animationDelay: (i * 60) + 'ms' }"></div>
          </div>
        </template>
      </Suspense>
    </div>

    <div class="panel-footer">
      <button class="start-task-btn" @click="navStore.onStartInspection()">
        <el-icon><VideoPlay /></el-icon>
        开始任务
      </button>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, h, ref, watch, watchEffect, onUnmounted, onErrorCaptured, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { useMapStore } from '@/stores/map'
import { useRobotStore } from '@/stores/robot'
import { useNavigationStore } from '@/stores/navigation'
import { VideoPlay } from '@element-plus/icons-vue'
import type { ActiveTool } from '@/types'

const MappingPanel = defineAsyncComponent({
  loader: () => import('@/components/panels/MappingPanel.vue'),
  loadingComponent: {
    render() {
      return h('div', { style: 'padding: 18px 0; color: #999; text-align: center;' }, '加载建图面板...')
    },
  },
  delay: 150,
})
const MapEditPanel = defineAsyncComponent({
  loader: () => import('@/components/panels/MapEditPanel.vue'),
  delay: 120,
})
const NavigationPanel = defineAsyncComponent({
  loader: () => import('@/components/panels/NavigationPanel.vue'),
  loadingComponent: {
    render() {
      return h('div', { style: 'padding: 18px 0; color: #999; text-align: center;' }, '加载导航面板...')
    },
  },
  delay: 150,
})
const LogPanel = defineAsyncComponent({
  loader: () => import('@/components/panels/LogPanel.vue'),
  delay: 100,
})
const SettingsPanel = defineAsyncComponent({
  loader: () => import('@/components/panels/SettingsPanel.vue'),
  delay: 100,
})
const TeleopPanel = defineAsyncComponent({
  loader: () => import('@/components/panels/TeleopPanel.vue'),
  delay: 150,
})
const CameraPanel = defineAsyncComponent({
  loader: () => import('@/components/panels/CameraPanel.vue'),
  loadingComponent: {
    render() {
      return h('div', { style: 'padding: 18px 0; color: #999; text-align: center;' }, '加载摄像头面板...')
    },
  },
  delay: 180,
})
const MapInfoPanel = defineAsyncComponent({
  loader: () => import('@/components/panels/MapInfoPanel.vue'),
  delay: 100,
})
const MapConnectionPanel = defineAsyncComponent({
  loader: () => import('@/components/panels/MapConnectionPanel.vue'),
  delay: 100,
})
const MapEditHintPanel = defineAsyncComponent({
  loader: () => import('@/components/panels/MapEditHintPanel.vue'),
  delay: 80,
})

const mapStore = useMapStore()
const robotStore = useRobotStore()
const navStore = useNavigationStore()
const router = useRouter()

const suspenseError = ref<string | null>(null)
const suspenseTimedOut = ref(false)
const panelContentRef = ref<HTMLElement | null>(null)
let suspenseTimer: ReturnType<typeof setTimeout> | null = null
const SUSPENSE_TIMEOUT_MS = 8000

function resetSuspenseGuard() {
  suspenseError.value = null
  suspenseTimedOut.value = false
  if (suspenseTimer) {
    clearTimeout(suspenseTimer)
    suspenseTimer = null
  }
}

function startSuspenseTimer() {
  resetSuspenseGuard()
  suspenseTimer = setTimeout(() => {
    suspenseTimedOut.value = true
  }, SUSPENSE_TIMEOUT_MS)
}

function handleRetryPanel() {
  resetSuspenseGuard()
  router.go(0)
}

onErrorCaptured((err, _instance, info) => {
  const message = err instanceof Error ? err.message : String(err)
  if (message.includes('Failed to fetch dynamically imported module') || message.includes('Loading chunk') || message.includes('Loading CSS') || info.includes('setup') || info.includes('render')) {
    suspenseError.value = '面板组件加载失败，请刷新页面重试。'
    return false
  }
  return false
})

watchEffect(() => {
  if (mapStore.activeTool) {
    startSuspenseTimer()
  }
})

watch(panelContentRef, (el) => {
  if (el) {
    if (suspenseTimer) {
      clearTimeout(suspenseTimer)
      suspenseTimer = null
    }
    suspenseTimedOut.value = false
  }
})

onUnmounted(() => {
  resetSuspenseGuard()
})

const panelLabels: Record<ActiveTool, string> = {
  map: '地图',
  mapping: '建图',
  navigation: '导航',
  taskchain: '任务链',
  log: '日志',
  settings: '设置',
}

const mapTabLabels: Record<'edit' | 'info' | 'connection', string> = {
  edit: '编辑地图',
  info: '地图信息',
  connection: '连接状态',
}

const mappingTabLabels: Record<'settings' | 'manage' | 'control', string> = {
  settings: '地图设置',
  manage: '地图管理',
  control: '实时控制',
}

const panelTitle = computed(() => {
  if (mapStore.activeTool === 'map') return mapTabLabels[mapStore.currentMapTab]
  if (mapStore.activeTool === 'mapping') return mappingTabLabels[mapStore.currentMappingTab]
  return panelLabels[mapStore.activeTool] || '建图'
})

const isMapEditPage = computed(() => mapStore.activeTool === 'map')
</script>

<style lang="scss" scoped>
.right-panel {
  width: $right-panel-width;
  min-width: $right-panel-width;
  max-width: $right-panel-width;
  flex-shrink: 0;
  background: $bg-secondary;
  border-left: 1px solid $border-color;
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  box-sizing: border-box;
  padding-bottom: 8px;
  /* Isolate internal layout changes from affecting parent flex reflow */
  contain: strict;
  position: relative;
  z-index: 0;
}

.panel-title {
  font-size: 14px;
  font-weight: 700;
  color: $text-primary;
  padding: 12px 16px 10px;
  border-bottom: 1px solid $border-color;
}

.panel-body {
  flex: 1;
  overflow-y: auto;
  padding: 4px 12px 24px;
  min-height: 0;
}

/* Skeleton loading placeholder shown while Suspense fallback is active */
.panel-loading-placeholder {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px 12px;
}
.panel-loading-placeholder .placeholder-item {
  height: 32px;
  border-radius: 6px;
  background: linear-gradient(90deg, var(--bg-card) 0%, var(--bg-hover) 50%, var(--bg-card) 100%);
  background-size: 200% 100%;
  animation: panel-shimmer 1.2s ease-in-out infinite;
}
.panel-loading-placeholder .placeholder-item:nth-child(1) { width: 60%; }
.panel-loading-placeholder .placeholder-item:nth-child(2) { width: 90%; }
.panel-loading-placeholder .placeholder-item:nth-child(3) { width: 75%; }
.panel-loading-placeholder .placeholder-item:nth-child(4) { width: 85%; }
.panel-loading-placeholder .placeholder-item:nth-child(5) { width: 50%; }

@keyframes panel-shimmer {
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}

.suspense-container {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.panel-error-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  padding: 28px 16px;
  color: $text-secondary;
  text-align: center;
}

.panel-error-state .error-icon {
  font-size: 34px;
  line-height: 1;
}

.panel-error-state .error-message {
  font-size: 13px;
  line-height: 1.6;
  max-width: 260px;
}

.retry-btn {
  padding: 10px 20px;
  border: 1px solid $border-color;
  border-radius: 6px;
  background: $bg-card;
  color: $text-primary;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.retry-btn:hover {
  border-color: $theme-primary;
  color: $theme-primary;
  background: var(--theme-primary-soft);
}

.panel-footer {
  flex-shrink: 0;
  margin-top: 8px;
  padding: 12px 12px 14px;
  border-top: 1px solid $border-color;
  background: $bg-secondary;
}

.start-task-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  width: 100%;
  height: 40px;
  border: none;
  border-radius: $radius;
  background: $btn-primary-bg;
  color: #ffffff;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s;

  .el-icon {
    font-size: 16px;
  }

  &:hover {
    background: $theme-primary-hover;
  }

  &:active {
    background: $theme-primary-active;
  }
}
</style>
