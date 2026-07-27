<template>
  <div class="robot-info">
      <span class="info-item">
        <el-icon><Monitor /></el-icon>
        <span class="info-text">电池 {{ robotStatus.battery }}%</span>
      </span>
      <span class="info-item">
        <el-icon><Lightning /></el-icon>
        <span class="info-text">{{ robotStatus.voltage }}V</span>
      </span>
      <span class="info-item">
        <el-icon><Odometer /></el-icon>
        <span class="info-text">{{ robotStatus.speed.toFixed(1) }}m/s</span>
      </span>
      <span class="info-item latency" :class="latencyClass">
        <el-icon><Timer /></el-icon>
        <span class="info-text">{{ robotStatus.latency >= 0 ? robotStatus.latency + 'ms' : '超时' }}</span>
      </span>
      <span class="info-item nav" :class="navClass">
        <el-icon><Position /></el-icon>
        <span class="info-text">{{ navLabel }}</span>
      </span>
      <span class="info-item mode" :class="modeClass">{{ robotStatus.mode }}</span>
  </div>
</template>

<script setup lang="ts">
import { Monitor, Lightning, Odometer, Timer, Position } from '@element-plus/icons-vue'

type RobotStatus = {
  connected: boolean
  battery: number
  voltage: number
  speed: number
  latency: number
  mode: string
}

const props = defineProps<{ robotStatus: RobotStatus; navLabel: string; navClass: Record<string, boolean>; modeClass: Record<string, boolean>; latencyClass: string }>()
</script>

<style lang="scss" scoped>
.robot-info {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 14px;
  background: var(--bg-card-2);
  border: 1px solid var(--border-color);
  border-radius: 12px;
}

.info-item {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 2px 10px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 500;
  color: var(--text-secondary);
}

.info-text {
  color: var(--text-secondary);
}

.mode {
  margin-left: 4px;
  padding: 3px 12px;
  border-radius: 10px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.5px;
  border: 1px solid transparent;
}

.mode-auto {
  background: rgba(var(--accent-green-rgb), 0.1);
  color: var(--accent-green);
  border-color: rgba(var(--accent-green-rgb), 0.4);
}

.mode-manual {
  background: rgba(var(--accent-yellow-rgb), 0.15);
  color: var(--accent-yellow);
  border-color: rgba(var(--accent-yellow-rgb), 0.4);
}

.latency {
  .el-icon {
    color: var(--accent-green);
  }
}

.latency-good .el-icon { color: var(--accent-green); }
.latency-warn .el-icon { color: var(--accent-yellow); }
.latency-bad .el-icon { color: #e06c75; }
.latency-timeout .el-icon { color: #e06c75; }

.nav .el-icon { color: var(--theme-primary); }
.nav-navigating .el-icon,
.nav-navigating .info-text { color: var(--accent-green); }
.nav-paused .el-icon,
.nav-paused .info-text { color: var(--accent-yellow); }
.nav-error .el-icon,
.nav-error .info-text { color: #e06c75; }
.nav-idle .info-text { color: var(--text-muted); }
</style>
