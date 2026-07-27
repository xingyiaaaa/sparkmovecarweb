<template>
  <aside class="tc-toolbox">
    <div class="tb-title">任务节点</div>
    <div class="tb-hint">拖拽卡片到中间画布</div>
    <div
      v-for="item in toolbox"
      :key="item.type"
      class="tb-card"
      :class="'tb-' + item.type"
      draggable="true"
      @dragstart="onToolDragStart($event, item.type)"
    >
      <el-icon :size="20"><component :is="item.icon" /></el-icon>
      <div class="tb-meta">
        <span class="tb-name">{{ item.label }}</span>
        <span class="tb-desc">{{ item.desc }}</span>
      </div>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { markRaw } from 'vue'
import { LocationFilled, Lightning, Timer, Cpu } from '@element-plus/icons-vue'
import type { TaskNodeType } from '@/types'

interface ToolboxItem {
  type: TaskNodeType
  label: string
  desc: string
  icon: any
}

const toolbox: ToolboxItem[] = [
  { type: 'nav', label: '📍 导航节点', desc: '移动到目标点 (X,Y,Yaw)', icon: markRaw(LocationFilled) },
  { type: 'charge', label: '🔋 自动充电', desc: '触发回充对接', icon: markRaw(Lightning) },
  { type: 'wait', label: '⏱️ 定时启动', desc: '等待 N 秒或定时启动', icon: markRaw(Timer) },
  { type: 'robot', label: '🤖 机器人巡检', desc: 'mode + 速度上限', icon: markRaw(Cpu) },
]

function onToolDragStart(e: DragEvent, type: TaskNodeType) {
  if (e.dataTransfer) {
    e.dataTransfer.setData('text/plain', 'new:' + type)
    e.dataTransfer.effectAllowed = 'copy'
  }
}
</script>

<style lang="scss" scoped>
.tc-toolbox {
  width: 200px;
  flex-shrink: 0;
  background: $bg-secondary;
  border-right: 1px solid $border-color;
  padding: 14px 12px;
  overflow-y: auto;

  .tb-title {
    font-size: 14px;
    font-weight: 700;
    color: $text-primary;
  }

  .tb-hint {
    font-size: 11px;
    color: $text-muted;
    margin: 4px 0 12px;
  }

  .tb-card {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px;
    margin-bottom: 10px;
    border: 1px solid $border-color;
    border-left: 3px solid #555;
    border-radius: $radius;
    background: $bg-card;
    cursor: grab;
    transition: all $transition;

    &:hover {
      background: $bg-hover;
      border-color: $border-active;
    }

    &:active {
      cursor: grabbing;
    }

    .el-icon {
      color: $text-secondary;
      flex-shrink: 0;
    }

    .tb-meta {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }

    .tb-name {
      font-size: 13px;
      font-weight: 600;
      color: $text-primary;
    }

    .tb-desc {
      font-size: 11px;
      color: $text-muted;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    &.tb-charge { border-left-color: #3a8a5c; .el-icon { color: #3a8a5c; } }
    &.tb-wait { border-left-color: #b09220; .el-icon { color: #b09220; } }
    &.tb-robot { border-left-color: #5b8abf; .el-icon { color: #5b8abf; } }
  }
}
</style>
