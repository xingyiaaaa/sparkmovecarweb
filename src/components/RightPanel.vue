<template>
  <aside class="right-panel">
    <div class="panel-title">{{ panelTitle }}</div>
    <div class="panel-body">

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

    <div class="panel-footer">
      <button class="start-task-btn" @click="navStore.onStartInspection()">
        <el-icon><VideoPlay /></el-icon>
        开始任务
      </button>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useMapStore } from '@/stores/map'
import { useRobotStore } from '@/stores/robot'
import { useNavigationStore } from '@/stores/navigation'
import { VideoPlay } from '@element-plus/icons-vue'
import type { ActiveTool } from '@/types'

import MappingPanel from '@/components/panels/MappingPanel.vue'
import MapEditPanel from '@/components/panels/MapEditPanel.vue'
import NavigationPanel from '@/components/panels/NavigationPanel.vue'
import LogPanel from '@/components/panels/LogPanel.vue'
import SettingsPanel from '@/components/panels/SettingsPanel.vue'
import TeleopPanel from '@/components/panels/TeleopPanel.vue'
import CameraPanel from '@/components/panels/CameraPanel.vue'
import MapInfoPanel from '@/components/panels/MapInfoPanel.vue'
import MapConnectionPanel from '@/components/panels/MapConnectionPanel.vue'
import MapEditHintPanel from '@/components/panels/MapEditHintPanel.vue'

const mapStore = useMapStore()
const robotStore = useRobotStore()
const navStore = useNavigationStore()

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
  background: $bg-secondary;
  border-left: 1px solid $border-color;
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  box-sizing: border-box;
  padding-bottom: 8px;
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
