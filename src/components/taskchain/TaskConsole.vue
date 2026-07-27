<template>
  <aside class="tc-console">
    <div class="con-status" :class="'con-' + store.status">
      <div class="con-status-label">任务链状态</div>
      <div class="con-status-value">{{ store.statusText }}</div>
      <div class="con-progress">
        <div
          v-for="(n, i) in store.nodes"
          :key="n.id"
          class="con-dot"
          :class="{
            active: store.currentStep === i + 1 && store.isRunning,
            passed: store.currentStep > i + 1,
          }"
        />
      </div>
    </div>

    <div class="con-section">
      <div class="con-title">任务链操作</div>
      <div class="con-btns">
        <el-button type="primary" class="con-start" :disabled="store.isRunning || store.nodes.length === 0" @click="store.startChain()">
          <el-icon><VideoPlay /></el-icon> 一键启动执行
        </el-button>
        <el-button
          v-if="store.canPause"
          type="warning"
          :disabled="store.nodes.length === 0"
          @click="store.pauseChain()"
        >
          <el-icon><VideoPause /></el-icon> 暂停
        </el-button>
        <el-button
          v-else-if="store.canResume"
          type="success"
          :disabled="store.nodes.length === 0"
          @click="store.resumeChain()"
        >
          <el-icon><VideoPlay /></el-icon> 恢复
        </el-button>
        <el-button type="danger" :disabled="!store.isRunning && !store.isPaused" @click="store.stopChain()">
          <el-icon><CircleClose /></el-icon> 紧急终止
        </el-button>
      </div>
      <div class="con-save">
        <el-input v-model="chainName" size="small" placeholder="任务链名称" class="con-name" />
        <el-button size="small" @click="handleSave">保存任务链</el-button>
      </div>
      <el-button size="small" text type="info" class="con-clear" @click="store.clearChain()">
        <el-icon><Delete /></el-icon> 清空画布
      </el-button>
    </div>

    <div v-if="store.savedChains.length" class="con-section">
      <div class="con-title">已保存任务链</div>
      <div class="con-chain-list">
        <div v-for="c in store.savedChains" :key="c.id" class="con-chain-item">
          <span class="con-chain-name">{{ c.name }} <em>({{ c.nodes.length }}步)</em></span>
          <span class="con-chain-actions">
            <el-button size="small" text type="primary" @click="store.loadChain(c.id)">加载</el-button>
            <el-button size="small" text type="danger" @click="store.deleteChain(c.id)">删除</el-button>
          </span>
        </div>
      </div>
    </div>

    <div class="con-section con-log-section">
      <div class="con-title">执行日志</div>
      <div class="con-log">
        <div v-for="(l, i) in store.logs" :key="i" class="con-log-item">{{ l }}</div>
      </div>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import {
  VideoPlay, CircleClose, VideoPause, Delete,
} from '@element-plus/icons-vue'
import { useTaskChainStore } from '@/stores/taskChain'

const store = useTaskChainStore()
const chainName = ref('')

function handleSave() {
  store.saveChain(chainName.value)
  chainName.value = ''
}
</script>

<style lang="scss" scoped>
.tc-console {
  width: 320px;
  flex-shrink: 0;
  background: $bg-secondary;
  border-left: 1px solid $border-color;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
}

.con-status {
  padding: 16px;
  border-bottom: 1px solid $border-color;

  .con-status-label {
    font-size: 12px;
    color: $text-muted;
  }

  .con-status-value {
    font-size: 18px;
    font-weight: 700;
    margin-top: 4px;
    color: $text-primary;
  }

  .con-progress {
    display: flex;
    gap: 4px;
    margin-top: 12px;
    flex-wrap: wrap;

    .con-dot {
      width: 14px;
      height: 6px;
      border-radius: 3px;
      background: #e0e3e9;
      transition: all $transition;

      &.active {
        background: $theme-primary;
      }

      &.passed {
        background: #67c23a;
      }
    }
  }

  &.con-running { .con-status-value { color: $theme-primary; } }
  &.con-completed { .con-status-value { color: #3a8a5c; } }
  &.con-error { .con-status-value { color: #c0392b; } }
  &.con-paused { .con-status-value { color: #b09220; } }
}

.con-section {
  padding: 14px 16px;
  border-bottom: 1px solid $border-color;

  .con-title {
    font-size: 13px;
    font-weight: 600;
    color: $text-primary;
    margin-bottom: 10px;
    padding-left: 9px;
    border-left: 3px solid $theme-primary;
  }
}

.con-btns {
  display: flex;
  flex-direction: column;
  gap: 8px;

  .el-button {
    width: 100%;
    margin: 0;
    height: 38px;
  }

  .con-start {
    font-weight: 600;
  }
}

.con-save {
  display: flex;
  gap: 8px;
  margin-top: 10px;

  .con-name {
    flex: 1;
  }
}

.con-clear {
  margin-top: 8px;
  padding-left: 0;
}

.con-chain-list {
  display: flex;
  flex-direction: column;
  gap: 6px;

  .con-chain-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 6px 10px;
    background: $bg-card-2;
    border: 1px solid $border-color;
    border-radius: $radius;

    .con-chain-name {
      font-size: 12px;
      color: $text-primary;

      em {
        color: $text-muted;
        font-style: normal;
      }
    }

    .con-chain-actions .el-button {
      margin: 0;
      padding: 2px 6px;
    }
  }
}

.con-log-section {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 160px;
}

.con-log {
  flex: 1;
  overflow-y: auto;
  font-family: monospace;
  font-size: 11px;
  color: $text-secondary;
  background: $bg-card-2;
  border: 1px solid $border-color;
  border-radius: $radius;
  padding: 8px;
  max-height: 240px;

  .con-log-item {
    padding: 2px 0;
    border-bottom: 1px solid var(--border-subtle);
    line-height: 1.5;
  }
}
</style>
