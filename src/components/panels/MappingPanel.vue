<template>
  <!-- 二级【地图设置】 -->
  <div v-if="mapStore.currentMappingTab === 'settings'" class="panel-section">
    <h4>地图控制</h4>
    <div class="btn-group">
      <el-button size="small" :disabled="mapStore.mapping" @click="handleStartMapping">开始建图</el-button>
      <el-button size="small" :disabled="!mapStore.mapping" @click="mapStore.stopMapping()">停止建图</el-button>
    </div>
    <div class="btn-group" style="margin-top: 8px">
      <el-button size="small" @click="handleSaveMap">保存地图</el-button>
      <el-button size="small" type="primary" @click="handleSaveGridMap">保存为2D栅格地图</el-button>
    </div>
  </div>

  <!-- 二级【地图管理】 -->
  <div v-if="mapStore.currentMappingTab === 'manage'" class="panel-section">
    <h4>地图管理</h4>
    <el-select v-model="selectedMap" size="small" placeholder="选择地图" class="full-width">
      <el-option v-for="m in mapStore.savedMaps" :key="m" :label="m" :value="m" />
    </el-select>
    <div class="btn-group" style="margin-top: 8px">
      <el-button size="small" @click="handleLoadMap">加载</el-button>
      <el-button size="small" @click="handleDeleteMap">删除</el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useMapStore } from '@/stores/map'
import { useRobotStore } from '@/stores/robot'
import { ElMessage } from 'element-plus'
import { rosApi } from '@/api/ros'

const mapStore = useMapStore()
const robotStore = useRobotStore()

const selectedMap = ref('')

function handleStartMapping() {
  mapStore.startMapping()
  ElMessage.success('建图已开始')
}

function handleSaveMap() {
  const name = mapStore.currentMap.name + '_new'
  mapStore.saveMap(name)
  ElMessage.success('地图已保存: ' + name)
}

function handleSaveGridMap() {
  if (!robotStore.status.connected) {
    ElMessage.warning('请先连接 ROS Bridge 后再保存栅格地图')
    return
  }
  rosApi.publishTopic('/map_convert_cmd', 'std_msgs/msg/String', {
    data: JSON.stringify({ cmd: 'save_map' }),
  })
  ElMessage.info('已发送建图指令，后端正在执行 pcd2pgm -> map_saver ...')
}

function handleLoadMap() {
  if (selectedMap.value) {
    mapStore.loadMap(selectedMap.value)
    ElMessage.success('地图已加载: ' + selectedMap.value)
  }
}

function handleDeleteMap() {
  if (selectedMap.value) {
    mapStore.deleteMap(selectedMap.value)
    selectedMap.value = ''
    ElMessage.success('地图已删除')
  }
}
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

.full-width {
  width: 100%;
}
</style>
