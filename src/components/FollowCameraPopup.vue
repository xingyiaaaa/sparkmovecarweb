<template>
  <Teleport to="body">
    <Transition name="popup-fade">
      <div
        v-if="followActive"
        ref="panelRef"
        class="follow-panel"
        :style="panelStyle"
      >
        <div class="panel-header" v-drag="onDragStart">
          <div class="header-left">
            <span class="header-dot" :class="{ live: streamOk }" />
            <span class="header-title">智能跟随</span>
            <span class="header-topic" v-if="isLocked">
              <span class="lock-badge">已锁定</span>
            </span>
            <span class="header-topic" v-else-if="scanEnabled">
              扫描中
            </span>
          </div>
          <button class="close-btn" @click="handleClose" title="停止跟随">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M1 1L13 13M13 1L1 13" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
            </svg>
          </button>
        </div>

        <CameraStream
          v-model:stream-ok="streamOk"
          :stream-url="streamUrl"
          :is-locked="isLocked"
          :roi-box="roiBox"
          :detections="detections"
          :scan-enabled="scanEnabled"
          :locked-target-id="lockedTargetId"
          :stream-natural-width="streamNaturalWidth"
          :stream-natural-height="streamNaturalHeight"
          @lock-target="(t) => lockTarget(t)"
          @send-roi="(r) => sendRoi(r)"
        />

        <FollowActionBar
          :scan-enabled="scanEnabled"
          :is-locked="isLocked"
          :detections="detections"
          :follow-mode="followMode"
          @toggle-scan="enableScan(!scanEnabled)"
          @set-mode="(m) => setMode(m)"
          @unlock-target="unlockTarget"
          @stop="stopFollow"
        />

        <div class="panel-footer">
          <span class="footer-status" :class="{ ok: streamOk }">
            {{ streamOk ? '图传正常' : '连接中...' }}
          </span>
          <span class="footer-mode" v-if="isLocked">
            {{ followModeLabel }}
          </span>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, watch, onBeforeUnmount, defineAsyncComponent, h, type Directive, type CSSProperties } from 'vue'
import { useFollowMode } from '@/composables/useFollowMode'
import { useRobotStore } from '@/stores/robot'

const CameraStream = defineAsyncComponent({
  loader: () => import('@/components/follow/CameraStream.vue'),
  loadingComponent: {
    render() {
      return h('div', { style: 'width:100%;height:200px;display:flex;align-items:center;justify-content:center;color:#999;background:#111;' }, '加载视频流...')
    },
  },
  delay: 200,
  timeout: 20000,
})
const FollowActionBar = defineAsyncComponent({
  loader: () => import('@/components/follow/FollowActionBar.vue'),
  delay: 120,
})

const robotStore = useRobotStore()
const {
  followActive, stopFollow,
  streamNaturalWidth, streamNaturalHeight,
  scanEnabled, detections,
  isLocked, lockedTargetId,
  followMode, followModeLabel,
  roiBox,
  enableScan, sendRoi, lockTarget, unlockTarget, setFollowMode: setMode,
} = useFollowMode()

const posX = ref<number | null>(null)
const posY = ref<number | null>(null)
const panelRef = ref<HTMLDivElement>()
const hasInitPos = ref(false)

const streamOk = ref(false)

watch(followActive, (v) => {
  if (v && !hasInitPos.value) {
    requestAnimationFrame(() => {
      const el = panelRef.value
      if (el) {
        posX.value = window.innerWidth - el.offsetWidth - 20
        posY.value = 68
        hasInitPos.value = true
      }
    })
  }
})

const panelStyle = computed<CSSProperties>(() => {
  const s: CSSProperties = { position: 'fixed', zIndex: 9999 }
  if (posX.value !== null) s.left = `${posX.value}px`
  if (posY.value !== null) s.top = `${posY.value}px`
  return s
})

const streamUrl = computed(() => {
  if (!robotStore.status.connected) return ''
  const ip = robotStore.ip || 'localhost'
  return `http://${ip}:8080/stream?topic=/camera/image_raw`
})

function handleClose() {
  stopFollow()
}

function onDragStart(e: MouseEvent, el: HTMLElement) {
  const panel = el.closest('.follow-panel') as HTMLElement
  if (!panel) return
  const panelRect = panel.getBoundingClientRect()
  const offsetX = e.clientX - panelRect.left
  const offsetY = e.clientY - panelRect.top

  panel.style.right = 'auto'
  panel.style.left = `${panelRect.left}px`
  panel.style.top = `${panelRect.top}px`
  posX.value = panelRect.left
  posY.value = panelRect.top

  let rafId = 0
  let pendingX = 0
  let pendingY = 0

  function onMouseMove(ev: MouseEvent) {
    pendingX = ev.clientX - offsetX
    pendingY = ev.clientY - offsetY
    if (!rafId) {
      rafId = requestAnimationFrame(() => {
        rafId = 0
        const maxX = window.innerWidth - panel.offsetWidth
        const maxY = window.innerHeight - panel.offsetHeight
        posX.value = Math.max(0, Math.min(pendingX, maxX))
        posY.value = Math.max(0, Math.min(pendingY, maxY))
      })
    }
  }

  function onMouseUp() {
    document.removeEventListener('mousemove', onMouseMove)
    document.removeEventListener('mouseup', onMouseUp)
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0 }
    document.body.style.userSelect = ''
    document.body.style.cursor = ''
  }

  document.body.style.userSelect = 'none'
  document.body.style.cursor = 'grabbing'
  document.addEventListener('mousemove', onMouseMove)
  document.addEventListener('mouseup', onMouseUp)
}

const vDrag: Directive<HTMLElement, (e: MouseEvent, el: HTMLElement) => void> = {
  mounted(el, binding) {
    el.style.cursor = 'grab'
    el.addEventListener('mousedown', (e: MouseEvent) => {
      if (e.button !== 0) return
      e.preventDefault()
      binding.value(e, el)
    })
  },
}

onBeforeUnmount(() => {
  /* cleanup handled by sub-components and useFollowMode */
})
</script>

<style lang="scss" scoped>
.follow-panel {
  width: 420px;
  background: var(--bg-panel);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
  overflow: hidden;
  user-select: none;
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 7px 12px;
  background: var(--bg-card-2);
  border-bottom: 1px solid var(--border-color);
  cursor: grab;

  &:active { cursor: grabbing; }
}

.header-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.header-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #666;
  flex-shrink: 0;
  transition: background 0.3s;

  &.live {
    background: var(--accent-green);
    box-shadow: 0 0 6px var(--accent-green);
  }
}

.header-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
}

.header-topic {
  font-size: 10px;
  color: var(--text-muted);
  font-family: monospace;
  opacity: 0.7;
}

.lock-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 1px 7px;
  background: rgba(82, 196, 26, 0.15);
  color: var(--accent-green);
  border: 1px solid rgba(82, 196, 26, 0.3);
  border-radius: 10px;
  font-size: 10px;
  font-weight: 600;
  font-family: inherit;
  opacity: 1;
}

.close-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border: none;
  border-radius: 4px;
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
  transition: all 0.15s;
  flex-shrink: 0;

  &:hover {
    background: rgba(255, 255, 255, 0.08);
    color: var(--accent-red);
  }
}

.panel-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 5px 12px;
}

.footer-status {
  font-size: 11px;
  color: var(--text-muted);

  &.ok {
    color: var(--accent-green);
  }
}

.footer-mode {
  font-size: 10px;
  color: var(--accent-blue);
  font-weight: 500;
}

html.dark .footer-mode {
  color: var(--theme-primary);
}

.popup-fade-enter-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}
.popup-fade-leave-active {
  transition: opacity 0.15s ease, transform 0.15s ease;
}
.popup-fade-enter-from {
  opacity: 0;
  transform: translateY(-8px);
}
.popup-fade-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
</style>
