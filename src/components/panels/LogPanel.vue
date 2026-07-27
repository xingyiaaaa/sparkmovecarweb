<template>
  <div class="panel-section">
    <h4>当前状态</h4>
    <div class="status-grid">
      <div class="status-item">
        <span class="status-label">连接状态</span>
        <el-tag :type="robotStore.status.connected ? 'success' : 'danger'" size="small" effect="dark">
          {{ robotStore.status.connected ? '在线' : '离线' }}
        </el-tag>
      </div>
      <div class="status-item">
        <span class="status-label">建图状态</span>
        <el-tag :type="mapStore.mapping ? 'warning' : 'info'" size="small" effect="plain">
          {{ mapStore.mapping ? '正在建图' : '未建图' }}
        </el-tag>
      </div>
      <div class="status-item">
        <span class="status-label">导航状态</span>
        <el-tag :type="navStore.navStatus.active ? 'primary' : 'info'" size="small" effect="plain">
          {{ navStore.navStatus.active ? '运行中' : '停止' }}
        </el-tag>
      </div>
      <div class="status-item">
        <span class="status-label">急停</span>
        <el-tag
          v-if="robotStore.safetyStopped"
          type="danger"
          size="small"
          effect="dark"
          class="e-stop-tag"
        >⚠ 已急停(危险)</el-tag>
        <el-tag v-else type="success" size="small" effect="plain">正常</el-tag>
      </div>
      <div class="status-item">
        <span class="status-label">巡检状态</span>
        <el-tag :type="statusTagType" size="small" effect="dark" class="inspection-tag">
          {{ navStore.inspectionStatusText }}
        </el-tag>
      </div>
      <div class="status-item">
        <span class="status-label">航点总数</span>
        <el-tag type="info" size="small" effect="plain">{{ navStore.waypointList.length }} 个</el-tag>
      </div>
    </div>
  </div>
  <div class="panel-section">
    <h4>系统日志</h4>
    <div class="log-list" ref="logListRef">
      <div v-for="(log, idx) in navStore.consoleLogs" :key="idx" class="log-item" :class="logLevelClass(log)">
        <span class="log-text">{{ log }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue'
import { useMapStore } from '@/stores/map'
import { useRobotStore } from '@/stores/robot'
import { useNavigationStore } from '@/stores/navigation'

const mapStore = useMapStore()
const robotStore = useRobotStore()
const navStore = useNavigationStore()

const logListRef = ref<HTMLDivElement>()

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

function logLevelClass(log: string): string {
  if (log.includes('[ERROR]') || log.includes('[FATAL]')) return 'log-error'
  if (log.includes('[WARN]')) return 'log-warn'
  return ''
}

watch(() => navStore.consoleLogs.length, () => {
  nextTick(() => {
    const el = logListRef.value
    if (el) el.scrollTop = el.scrollHeight
  })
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

.status-grid {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.status-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 2px 0;

  .status-label {
    color: $text-secondary;
    font-size: 13px;
  }
}

.e-stop-tag {
  animation: pulse-bg 1.2s ease-in-out infinite;
}

.inspection-tag {
  min-width: 60px;
  text-align: center;
}

@keyframes pulse-bg {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.7; }
}

.log-list {
  max-height: 350px;
  overflow-y: auto;
  font-family: monospace;
  font-size: 12px;
}

.log-item {
  padding: 2px 8px;
  border-radius: 2px;
  color: $text-secondary;

  &:hover {
    background: $bg-hover;
  }

  &.log-error {
    color: #f56c6c;
    background: rgba(245, 108, 108, 0.06);
  }

  &.log-warn {
    color: #e6a23c;
    background: rgba(230, 162, 60, 0.06);
  }
}
</style>
