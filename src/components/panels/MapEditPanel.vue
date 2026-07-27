<template>
  <div class="panel-section">
    <h4>编辑地图</h4>

    <div class="btn-group map-tool-group">
      <el-button
        size="small"
        :type="mapStore.mapEditTool === 'pencil' ? 'primary' : 'default'"
        @click="mapStore.setMapEditTool('pencil')"
      ><el-icon><Edit /></el-icon> 画笔</el-button>
      <el-button
        size="small"
        :type="mapStore.mapEditTool === 'eraser' ? 'success' : 'default'"
        @click="mapStore.setMapEditTool('eraser')"
      ><el-icon><Delete /></el-icon> 橡皮擦</el-button>
      <el-button
        size="small"
        :type="mapStore.mapEditTool === 'none' ? 'danger' : 'default'"
        @click="mapStore.setMapEditTool('none')"
      ><el-icon><Close /></el-icon> 关闭</el-button>
    </div>

    <div class="map-edit-size">
      <div class="slider-row">
        <span class="slider-label">工具尺寸</span>
        <el-slider
          v-model="mapStore.brushSize"
          :min="1"
          :max="5"
          :step="2"
          :marks="{ 1: '1', 3: '3', 5: '5' }"
          size="small"
        />
      </div>

      <div class="map-edit-actions">
        <el-button
          class="undo-btn"
          size="small"
          :disabled="!mapStore.canUndoMap"
          @click="mapStore.undoMapEdit()"
        >↩ 撤销</el-button>
        <el-button
          class="save-btn"
          size="small"
          type="primary"
          :loading="savingMap"
          @click="saveMapEdit"
        >💾 保存修补地图</el-button>
      </div>

      <div class="map-edit-info">
        <div class="info-row">
          <span>地图尺寸</span>
          <span class="info-value">{{ mapStore.mapBuffer.width }}×{{ mapStore.mapBuffer.height }} · {{ mapStore.mapBuffer.resolution }}m</span>
        </div>
        <div class="info-row">
          <span>编辑状态</span>
          <span class="info-value" :style="{ color: mapStore.mapEditActive ? '#e6a23c' : '#909399' }">
            {{ mapStore.mapEditActive ? (mapStore.mapEditTool === 'pencil' ? '画笔涂抹中' : '橡皮擦除中') : '未编辑' }}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useMapStore } from '@/stores/map'
import { ElMessage } from 'element-plus'
import { Delete, Edit, Close } from '@element-plus/icons-vue'

const mapStore = useMapStore()

const savingMap = ref(false)

async function saveMapEdit() {
  savingMap.value = true
  try {
    await mapStore.saveEditedMap()
    ElMessage.success('修补地图已保存，正在重载地图…')
    await new Promise((resolve) => setTimeout(resolve, 2500))
    mapStore.finishMapReload()
  } catch (err) {
    mapStore.finishMapReload()
    ElMessage.error(`保存失败：${(err as Error).message}`)
  } finally {
    savingMap.value = false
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

.map-tool-group {
  .el-button {
    flex: 0 1 auto;
    min-width: auto;
    white-space: nowrap;

    .el-icon {
      margin-right: 4px;
      vertical-align: -2px;
    }
  }
}

.map-edit-size {
  display: flex;
  flex-direction: column;
  gap: 0;

  .slider-row {
    display: flex;
    flex-direction: column;
    margin-top: 24px;
    margin-bottom: 32px;
    padding: 0 8px;
    position: relative;

    .slider-label {
      font-size: 12px;
      color: $text-secondary;
      margin-bottom: 12px;
    }

    :deep(.el-slider) {
      height: auto !important;
      margin: 0;

      .el-slider__runway {
        margin-top: 16px;
        margin-bottom: 16px;
      }

      .el-slider__marks-text {
        margin-top: 8px;
        font-size: 11px;
        color: $text-muted;
      }
    }
  }

  .map-edit-actions {
    display: flex;
    gap: 12px;
    width: 100%;
    position: relative;
    clear: both;
    margin-top: 16px;

    .undo-btn {
      flex: 0 0 38%;
      background: var(--bg-card-2);
      border-color: var(--border-color);
      color: var(--text-secondary);

      &:hover:not(:disabled) {
        background: var(--theme-primary-soft);
        border-color: var(--theme-primary);
        color: var(--theme-primary);
      }

      &:disabled {
        background: var(--bg-card-2);
        border-color: var(--border-color);
        color: var(--text-muted);
        cursor: not-allowed;
      }
    }

    .save-btn {
      flex: 1 1 62%;
    }
  }

  .map-edit-info {
    margin-top: 20px;
    padding-top: 14px;
    border-top: 1px dashed $border-color;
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
