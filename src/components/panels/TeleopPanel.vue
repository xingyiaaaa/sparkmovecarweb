<template>
  <div class="panel-section teleop-section">
    <h4>手动控制</h4>

    <!-- 十字方向键 -->
    <div class="dpad">
      <el-button
        class="dpad-btn dpad-up"
        :class="{ 'dpad-active': currentLinear === 'up' }"
        @mousedown.prevent="pressLinear('up')"
        @mouseup.prevent="releaseLinear"
        @mouseleave="releaseLinear"
        @touchstart.prevent="pressLinear('up')"
        @touchend.prevent="releaseLinear"
      >▲ 前</el-button>
      <el-button
        class="dpad-btn dpad-left"
        :class="{ 'dpad-active': currentAngular === 'left' }"
        @mousedown.prevent="pressAngular('left')"
        @mouseup.prevent="releaseAngular"
        @mouseleave="releaseAngular"
        @touchstart.prevent="pressAngular('left')"
        @touchend.prevent="releaseAngular"
      >◀ 左</el-button>
      <el-button
        class="dpad-btn dpad-stop"
        type="danger"
        @mousedown.prevent="stopTeleop"
        @touchstart.prevent="stopTeleop"
      >■ 停止</el-button>
      <el-button
        class="dpad-btn dpad-right"
        :class="{ 'dpad-active': currentAngular === 'right' }"
        @mousedown.prevent="pressAngular('right')"
        @mouseup.prevent="releaseAngular"
        @mouseleave="releaseAngular"
        @touchstart.prevent="pressAngular('right')"
        @touchend.prevent="releaseAngular"
      >右 ▶</el-button>
      <el-button
        class="dpad-btn dpad-down"
        :class="{ 'dpad-active': currentLinear === 'down' }"
        @mousedown.prevent="pressLinear('down')"
        @mouseup.prevent="releaseLinear"
        @mouseleave="releaseLinear"
        @touchstart.prevent="pressLinear('down')"
        @touchend.prevent="releaseLinear"
      >▼ 后</el-button>
    </div>

    <!-- 速度调节滑块 -->
    <div class="slider-group">
      <div class="slider-row">
        <span class="slider-label">线速度上限</span>
        <el-slider
          v-model="linearSpeed"
          :min="0"
          :max="2"
          :step="0.05"
          :format-tooltip="(v: number) => v.toFixed(2) + ' m/s'"
          size="small"
          show-input
        />
      </div>
      <div class="slider-row">
        <span class="slider-label">角速度上限</span>
        <el-slider
          v-model="angularSpeed"
          :min="0"
          :max="3"
          :step="0.05"
          :format-tooltip="(v: number) => v.toFixed(2) + ' rad/s'"
          size="small"
          show-input
        />
      </div>
    </div>

    <div class="info-row" style="margin-top: 6px">
      <span>速度话题</span>
      <el-select
        v-model="velTopicName"
        size="small"
        filterable
        allow-create
        default-first-option
        class="vel-topic-select"
        @change="onVelTopicChange"
      >
        <el-option v-for="t in velTopicCandidates" :key="t" :label="t" :value="t" />
      </el-select>
    </div>

    <div class="info-row">
      <span>话题状态</span>
      <span class="info-value" :style="{ color: robotStore.status.connected ? '#67c23a' : '#f56c6c' }">
        {{ robotStore.status.connected ? '已连接（可下发）' : '未连接' }}
      </span>
    </div>

    <div class="info-row">
      <span>键盘</span>
      <span class="info-value">W/A/S/D 或 方向键，空格停止</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRobotStore } from '@/stores/robot'
import { useMapStore } from '@/stores/map'
import { ElMessage } from 'element-plus'
import { rosApi, VEL_TOPIC_NAME } from '@/api/ros'

const robotStore = useRobotStore()
const mapStore = useMapStore()

const linearSpeed = ref(0.5)
const angularSpeed = ref(1.0)

type LinearDir = 'up' | 'down' | null
type AngularDir = 'left' | 'right' | null
const currentLinear = ref<LinearDir>(null)
const currentAngular = ref<AngularDir>(null)

const MIN_TURN_LINEAR = 0.05

const velTopicName = ref(VEL_TOPIC_NAME)
const velTopicCandidates = ref<string[]>([VEL_TOPIC_NAME, '/cmd_vel_teleop', '/twist_mux/input/teleop', '/cmd_vel_joy'])

let teleopTimer: number | null = null
const TELEOP_HZ = 15

const isMappingPage = computed(() => mapStore.activeTool === 'mapping')

function buildTwist(linear: number, angular: number) {
  const lx = Number(linear)
  const az = Number(angular)
  console.log(`[Teleop] buildTwist - 线速度 linear.x: ${lx}, 角速度 angular.z: ${az}`)
  return {
    linear: { x: isNaN(lx) ? 0 : lx, y: 0.0, z: 0.0 },
    angular: { x: 0.0, y: 0.0, z: isNaN(az) ? 0 : az },
  }
}

function publishCmdVel(linear: number, angular: number) {
  if (!robotStore.status.connected) {
    console.error('[Teleop] 拒绝发布：ROS Bridge 未连接')
    return
  }
  const twist = buildTwist(linear, angular)
  console.log(`[Teleop] 发布速度 -> ${velTopicName.value} (geometry_msgs/msg/Twist):`, {
    linear: twist.linear,
    angular: twist.angular,
  })
  rosApi.publishTopic(velTopicName.value, 'geometry_msgs/msg/Twist', twist)
}

function updateMovement() {
  let vx = 0
  let wz = 0

  if (currentLinear.value === 'up') vx = linearSpeed.value
  else if (currentLinear.value === 'down') vx = -linearSpeed.value

  if (currentAngular.value === 'left') wz = angularSpeed.value
  else if (currentAngular.value === 'right') wz = -angularSpeed.value

  if (vx === 0 && wz !== 0) {
    vx = MIN_TURN_LINEAR
  }

  console.log(
    `[运动复合发送] 状态: 前后=${currentLinear.value}, 左右=${currentAngular.value} -> 实发 linear.x=${vx}, angular.z=${wz}`
  )
  publishCmdVel(vx, wz)
}

function ensureTeleopTimer() {
  if (teleopTimer) return
  updateMovement()
  teleopTimer = window.setInterval(updateMovement, 1000 / TELEOP_HZ)
}

function pressLinear(dir: 'up' | 'down') {
  if (!robotStore.status.connected) {
    ElMessage.warning('请先连接到 ROS Bridge')
    return
  }
  currentLinear.value = dir
  ensureTeleopTimer()
}

function releaseLinear() {
  if (currentLinear.value === null) return
  currentLinear.value = null
  if (currentAngular.value === null) stopTeleop()
  else updateMovement()
}

function pressAngular(dir: 'left' | 'right') {
  if (!robotStore.status.connected) {
    ElMessage.warning('请先连接到 ROS Bridge')
    return
  }
  currentAngular.value = dir
  ensureTeleopTimer()
}

function releaseAngular() {
  if (currentAngular.value === null) return
  currentAngular.value = null
  if (currentLinear.value === null) stopTeleop()
  else updateMovement()
}

function sendZeroVelocity() {
  publishCmdVel(0, 0)
}

function stopTeleop() {
  console.log('[Teleop] stopTeleop -> 下发停止 (0,0) 到', velTopicName.value)
  currentLinear.value = null
  currentAngular.value = null
  if (teleopTimer) {
    clearInterval(teleopTimer)
    teleopTimer = null
  }
  sendZeroVelocity()
  window.setTimeout(sendZeroVelocity, 60)
  window.setTimeout(sendZeroVelocity, 120)
}

function onVelTopicChange(name: string) {
  velTopicName.value = name
  sendZeroVelocity()
}

function isTypingTarget(e: KeyboardEvent): boolean {
  const t = e.target as HTMLElement | null
  if (!t) return false
  const tag = t.tagName
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    t.isContentEditable
  )
}

function handleKeydown(e: KeyboardEvent) {
  if (isTypingTarget(e)) return
  if (!isMappingPage.value) return
  if (!robotStore.status.connected) return

  const k = e.key.toLowerCase()
  if (k === 'w' || k === 'arrowup') { e.preventDefault(); if (!e.repeat) pressLinear('up') }
  else if (k === 's' || k === 'arrowdown') { e.preventDefault(); if (!e.repeat) pressLinear('down') }
  else if (k === 'a' || k === 'arrowleft') { e.preventDefault(); if (!e.repeat) pressAngular('left') }
  else if (k === 'd' || k === 'arrowright') { e.preventDefault(); if (!e.repeat) pressAngular('right') }
  else if (k === ' ') { e.preventDefault(); stopTeleop() }
}

function handleKeyup(e: KeyboardEvent) {
  if (!isMappingPage.value) return
  if (isTypingTarget(e)) return
  const k = e.key.toLowerCase()
  if (k === 'w' || k === 'arrowup') releaseLinear()
  else if (k === 's' || k === 'arrowdown') releaseLinear()
  else if (k === 'a' || k === 'arrowleft') releaseAngular()
  else if (k === 'd' || k === 'arrowright') releaseAngular()
}

function registerTeleopKeys() {
  window.addEventListener('keydown', handleKeydown)
  window.addEventListener('keyup', handleKeyup)
  window.addEventListener('blur', stopTeleop)
}

function unregisterTeleopKeys() {
  window.removeEventListener('keydown', handleKeydown)
  window.removeEventListener('keyup', handleKeyup)
  window.removeEventListener('blur', stopTeleop)
  stopTeleop()
}

watch(() => mapStore.activeTool, (tool) => {
  if (tool !== 'mapping') {
    unregisterTeleopKeys()
  } else {
    registerTeleopKeys()
  }
})

onMounted(() => {
  if (isMappingPage.value) registerTeleopKeys()
})

onBeforeUnmount(() => {
  unregisterTeleopKeys()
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

.vel-topic-select {
  width: 160px;
}

.dpad {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  grid-template-areas:
    '.    up    .'
    'left stop  right'
    '.    down  .';
  gap: 6px;
  margin-top: 4px;

  .dpad-btn {
    margin: 0;
    height: 40px;
    font-weight: 600;
    background: var(--bg-card-2) !important;
    border-color: var(--border-color) !important;
    color: $text-secondary !important;

    &:hover {
      background: var(--bg-hover) !important;
      color: $text-primary !important;
    }
  }

  .dpad-up { grid-area: up; }
  .dpad-down { grid-area: down; }
  .dpad-left { grid-area: left; }
  .dpad-right { grid-area: right; }

  .dpad-stop {
    grid-area: stop;
    background: $accent-red !important;
    border-color: $accent-red !important;
    color: #ffffff !important;

    &:hover {
      background: #d95454 !important;
      color: #ffffff !important;
    }
  }

  .dpad-active {
    background: $theme-primary !important;
    border-color: $theme-primary !important;
    color: #ffffff !important;
  }
}

.slider-group {
  margin-top: 12px;

  .slider-row {
    display: flex;
    flex-direction: column;
    margin-bottom: 6px;

    .slider-label {
      font-size: 12px;
      color: $text-secondary;
      margin-bottom: 2px;
    }

    .el-slider {
      width: 100%;
    }
  }
}
</style>
