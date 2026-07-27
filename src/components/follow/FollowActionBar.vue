<template>
  <div class="action-bar">
    <div class="action-group">
      <button
        class="action-btn scan-btn"
        :class="{ active: scanEnabled }"
        @click="$emit('toggleScan')"
        :title="scanEnabled ? '关闭目标扫描' : '开启目标扫描'"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
          <circle cx="12" cy="12" r="10"/>
          <line x1="12" y1="2" x2="12" y2="6"/>
          <line x1="12" y1="18" x2="12" y2="22"/>
          <line x1="2" y1="12" x2="6" y2="12"/>
          <line x1="18" y1="12" x2="22" y2="12"/>
        </svg>
        <span>扫描</span>
      </button>
    </div>

    <div class="action-group mode-group">
      <button
        v-for="m in modeOptions"
        :key="m.value"
        class="action-btn mode-btn"
        :class="{ active: followMode === m.value }"
        @click="$emit('setMode', m.value)"
        :title="m.label"
      >
        <component :is="m.icon" />
        <span>{{ m.shortLabel }}</span>
      </button>
    </div>

    <div class="action-group">
      <button
        v-if="isLocked"
        class="action-btn unlock-btn"
        @click="$emit('unlockTarget')"
        title="解除锁定"
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="3" y="11" width="18" height="11" rx="2"/>
          <path d="M7 11V7a5 5 0 0110 0"/>
        </svg>
        <span>解锁</span>
      </button>
      <span v-else-if="detections.length > 0" class="detection-count">
        {{ detections.length }} 个目标
      </span>
    </div>

    <button class="action-btn stop-btn" @click="$emit('stop')">
      <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
        <rect x="1" y="1" width="10" height="10" rx="1.5"/>
      </svg>
      <span>停止</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { h, type VNode } from 'vue'
import type { FollowModeType, DetectionTarget } from '@/types'

defineProps<{
  scanEnabled: boolean
  isLocked: boolean
  detections: DetectionTarget[]
  followMode: FollowModeType
}>()

defineEmits<{
  'toggleScan': []
  'setMode': [mode: FollowModeType]
  'unlockTarget': []
  'stop': []
}>()

function createSvgIcon(pathD: string): () => VNode {
  return () => h('svg', { width: 13, height: 13, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8 }, [
    h('path', { d: pathD }),
  ])
}

const modeOptions: { value: FollowModeType; label: string; shortLabel: string; icon: () => VNode }[] = [
  {
    value: 'parallel',
    label: '平行跟随模式',
    shortLabel: '平行',
    icon: createSvgIcon('M4 4v16M20 4v16'),
  },
  {
    value: 'trace',
    label: '尾随追踪模式',
    shortLabel: '尾随',
    icon: createSvgIcon('M5 12h14M13 5l7 7-7 7'),
  },
  {
    value: 'orbit',
    label: '环绕/定点监视模式',
    shortLabel: '环绕',
    icon: createSvgIcon('M12 2a10 10 0 100 20 10 10 0 000-20z'),
  },
]
</script>

<style lang="scss" scoped>
.action-bar {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  background: var(--bg-card-2);
  border-top: 1px solid var(--border-color);
  border-bottom: 1px solid var(--border-color);
}

.action-group {
  display: flex;
  align-items: center;
  gap: 4px;
}

.mode-group {
  flex: 1;
  justify-content: center;
}

.action-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  border: 1px solid var(--border-color);
  border-radius: 5px;
  background: transparent;
  color: var(--text-muted);
  font-size: 11px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s;
  white-space: nowrap;

  svg { flex-shrink: 0; }

  &:hover {
    border-color: var(--text-secondary);
    color: var(--text-secondary);
  }

  &.active {
    background: rgba(82, 196, 26, 0.12);
    border-color: var(--accent-green);
    color: var(--accent-green);
  }
}

.scan-btn.active {
  background: rgba(82, 196, 26, 0.12);
  border-color: var(--accent-green);
  color: var(--accent-green);
}

.mode-btn.active {
  background: rgba(24, 144, 255, 0.1);
  border-color: var(--accent-blue);
  color: var(--accent-blue);
}

html.dark .mode-btn.active {
  background: rgba(211, 47, 47, 0.1);
  border-color: var(--theme-primary);
  color: var(--theme-primary);
}

.unlock-btn {
  border-color: rgba(82, 196, 26, 0.4);
  color: var(--accent-green);

  &:hover {
    background: rgba(82, 196, 26, 0.08);
    border-color: var(--accent-green);
  }
}

.detection-count {
  font-size: 11px;
  color: var(--text-muted);
  padding: 0 4px;
}

.stop-btn {
  border-color: rgba(245, 34, 45, 0.3);
  color: var(--accent-red);

  &:hover {
    background: rgba(245, 34, 45, 0.08);
    border-color: var(--accent-red);
  }
}
</style>
