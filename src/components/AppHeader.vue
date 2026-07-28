<template>
  <header class="app-header">
    <div class="header-left">
      <div class="logo">
        <img src="@/assets/logo.png" alt="AutoDrive-Station" class="system-logo" />
        <span class="logo-text">
          <span class="logo-text-main">AutoDrive</span><span class="logo-text-accent">-Station</span>
        </span>
      </div>

      <HeaderRobotInfo
        :robot-status="robotStore.status"
        :nav-label="navLabel"
        :nav-class="navClass"
        :mode-class="modeClass"
        :latency-class="latencyClass"
      />
    </div>

    <div class="header-right">
      <div class="inspect-actions">
        <button
          v-if="navStore.isSaved || navStore.isPausedState"
          class="inspect-btn start"
          @click="navStore.onStartInspection()"
        >开始巡检</button>
        <button
          v-if="navStore.isRunning"
          class="inspect-btn pause"
          @click="navStore.onPauseInspection()"
        >暂停巡检</button>
      </div>

      <button
        class="follow-btn"
        :class="{ active: followActive, loading: followLoading }"
        :disabled="followLoading"
        :title="followActive ? '停止智能跟随' : '智能跟随'"
        @click="handleFollow"
      >
        <el-icon v-if="followLoading" class="spin"><Loading /></el-icon>
        <el-icon v-else><VideoPlay /></el-icon>
        <span>{{ followLoading ? '启动中...' : followActive ? '停止跟随' : '智能跟随' }}</span>
      </button>

      <button
        class="theme-toggle"
        :title="isDark ? '切换为亮色主题' : '切换为暗色主题'"
        @click="toggleTheme"
      >
        <el-icon v-if="isDark"><Sunny /></el-icon>
        <el-icon v-else><Moon /></el-icon>
      </button>

      <div class="connection-group">
        <el-button
          v-if="!robotStore.status.connected"
          type="primary"
          size="small"
          :loading="robotStore.connecting"
          @click="openConnectDialog"
        >
          连接
        </el-button>
        <el-button
          v-else
          type="danger"
          size="small"
          @click="robotStore.disconnect()"
        >
          断开连接
        </el-button>
        <el-button size="small" @click="handleReconnect">重连</el-button>
        <span class="badge" :class="{ online: robotStore.status.connected }">
          <span class="dot" />
          {{ robotStore.status.connected ? '在线' : '离线' }}
        </span>
      </div>
    </div>

    <!-- 机器人连接配置弹窗 -->
    <el-dialog
      v-model="connectDialogVisible"
      title="机器人连接配置"
      width="420px"
      align-center
      append-to-body
      class="connect-dialog"
    >
      <div class="connect-form">
        <div class="connect-field">
          <label>IP 地址</label>
          <el-input
            v-model="dialogIp"
            placeholder="localhost"
            size="default"
            :class="{ 'input-error': !!ipError }"
            @keyup.enter="confirmConnect"
          />
          <span v-if="ipError" class="field-error">{{ ipError }}</span>
        </div>
        <div class="connect-field">
          <label>端口</label>
          <el-input
            v-model="dialogPort"
            placeholder="9090"
            size="default"
            :class="{ 'input-error': !!portError }"
            @keyup.enter="confirmConnect"
          />
          <span v-if="portError" class="field-error">{{ portError }}</span>
        </div>
      </div>
      <template #footer>
        <el-button size="default" @click="connectDialogVisible = false">取消</el-button>
        <el-button
          type="primary"
          size="default"
          :loading="robotStore.connecting"
          @click="confirmConnect"
        >
          开始连接
        </el-button>
      </template>
    </el-dialog>
  </header>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { Sunny, Moon, VideoPlay, Loading } from '@element-plus/icons-vue'
import { ElMessageBox, ElMessage } from 'element-plus'
import { useRobotStore } from '@/stores/robot'
import { useNavigationStore } from '@/stores/navigation'
import { useTheme } from '@/composables/useTheme'
import { useFollowMode } from '@/composables/useFollowMode'
import HeaderRobotInfo from '@/components/header/HeaderRobotInfo.vue'

const robotStore = useRobotStore()
const navStore = useNavigationStore()
const { isDark, toggleTheme } = useTheme()
const { followActive, followLoading, startFollow, stopFollow, setFollowLoading } = useFollowMode()

// ===== 连接配置弹窗（隐藏顶部平铺表单，改为弹窗交互） =====
const connectDialogVisible = ref(false)
const dialogIp = ref('localhost')
const dialogPort = ref('9090')

// ===== 实时校验状态（可选增强） =====
const ipError = ref('')
const portError = ref('')

// ===== 新增：IP / 端口格式校验 =====
function validateIpAddress(value: string): { valid: boolean; message: string } {
  const trimmed = (value || '').trim()
  if (!trimmed) return { valid: false, message: 'IP 地址不能为空' }

  // IPv4 简单校验：a.b.c.d 每段 0-255
  const ipv4Regex = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/
  const ipv4Match = trimmed.match(ipv4Regex)
  if (ipv4Match) {
    const a = Number(ipv4Match[1])
    const b = Number(ipv4Match[2])
    const c = Number(ipv4Match[3])
    const d = Number(ipv4Match[4])
    if ([a, b, c, d].every((n) => n >= 0 && n <= 255)) {
      if (trimmed === '0.0.0.0') return { valid: false, message: 'IP 地址 0.0.0.0 无效，请输入有效的 IPv4 地址' }
      return { valid: true, message: '' }
    }
    return { valid: false, message: 'IPv4 地址各段必须在 0-255 之间' }
  }

  // IPv6（常见压缩/非压缩形式，简化匹配）
  const ipv6Regex = /^([0-9a-fA-F]{0,4}:){2,7}[0-9a-fA-F]{0,4}$|^::$/
  if (ipv6Regex.test(trimmed)) return { valid: true, message: '' }

  // 主机名（宽松）：允许字母数字开头/结尾，可包含中间的 - 和 .，长度 <= 253
  const hostnameRegex = /^[a-zA-Z0-9]([a-zA-Z0-9\-]*[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9\-]*[a-zA-Z0-9])?)*$/
  if (hostnameRegex.test(trimmed) && trimmed.length <= 253) {
    if (/^\d+$/.test(trimmed)) return { valid: false, message: '无效的 IP 地址格式，请输入有效的 IPv4/IPv6 地址或主机名' }
    return { valid: true, message: '' }
  }

  return { valid: false, message: '无效的 IP 地址格式，请输入有效的 IPv4/IPv6 地址或主机名（如 192.168.1.100 或 localhost）' }
}

function validatePort(value: string): { valid: boolean; message: string } {
  const trimmed = (value || '').trim()
  if (!trimmed) return { valid: false, message: '端口号不能为空' }
  if (!/^\d+$/.test(trimmed)) return { valid: false, message: '端口号必须为数字' }
  if (trimmed.length > 1 && trimmed.startsWith('0')) return { valid: false, message: '端口号不应有前导零（如 "09090" 应写为 "9090"）' }
  const portNum = Number(trimmed)
  if (portNum < 1) return { valid: false, message: '端口号必须大于 0（有效范围：1-65535）' }
  if (portNum > 65535) return { valid: false, message: '端口号不能超过 65535' }
  return { valid: true, message: '' }
}

// 实时校验监听，用户修正后自动清除错误提示
watch(dialogIp, (nv) => {
  if (!nv || !nv.trim()) { ipError.value = '' ; return }
  const r = validateIpAddress(nv)
  ipError.value = r.valid ? '' : r.message
})
watch(dialogPort, (nv) => {
  if (!nv || !nv.trim()) { portError.value = '' ; return }
  const r = validatePort(nv)
  portError.value = r.valid ? '' : r.message
})

function openConnectDialog() {
  dialogIp.value = robotStore.ip || 'localhost'
  dialogPort.value = robotStore.port || '9090'
  connectDialogVisible.value = true
}

function confirmConnect() {
  // 前端同步校验 IP/端口
  const ipValidation = validateIpAddress(dialogIp.value || '')
  if (!ipValidation.valid) {
    ElMessage.error({ message: `IP 地址无效：${ipValidation.message}`, duration: 3000 })
    return
  }
  const portValidation = validatePort(dialogPort.value || '')
  if (!portValidation.valid) {
    ElMessage.error({ message: `端口无效：${portValidation.message}`, duration: 3000 })
    return
  }

  // 校验通过，继续原有连接逻辑（保持不变）
  robotStore.ip = dialogIp.value.trim()
  robotStore.port = dialogPort.value.trim()
  connectDialogVisible.value = false

  const startAt = Date.now()
  robotStore.connect()

  window.setTimeout(() => {
    if (!robotStore.status.connected && !robotStore.connecting) {
      const waited = Math.round((Date.now() - startAt) / 1000)
      ElMessageBox.alert(
        `连接失败，请检查网络或配置后重新连接。\n（已等待约 ${waited}s 仍未建立 ROS Bridge 连接）`,
        '连接失败',
        { type: 'error', confirmButtonText: '我知道了' }
      )
    }
  }, 6000)
}

const modeClass = computed(() => ({
  'mode-auto': robotStore.status.mode === 'AUTO',
  'mode-manual': robotStore.status.mode === 'MANUAL',
}))

const navLabel = computed(() => {
  switch (robotStore.status.navStatus) {
    case 'navigating': return '巡检中'
    case 'paused': return '已暂停'
    case 'error': return '异常'
    default: return '空闲'
  }
})

const navClass = computed(() => ({
  'nav-navigating': robotStore.status.navStatus === 'navigating',
  'nav-paused': robotStore.status.navStatus === 'paused',
  'nav-error': robotStore.status.navStatus === 'error',
  'nav-idle': robotStore.status.navStatus === 'idle',
}))

const latencyClass = computed(() => {
  const l = robotStore.status.latency
  if (l < 0) return 'latency-timeout'
  if (l <= 100) return 'latency-good'
  if (l <= 300) return 'latency-warn'
  return 'latency-bad'
})

function handleReconnect() {
  robotStore.disconnect()
  setTimeout(() => robotStore.connect(), 500)
}

async function handleFollow() {
  if (followActive.value) {
    await stopFollow()
    return
  }

  if (!robotStore.status.connected) {
    ElMessageBox.alert('请先连接到机器人再开启跟随模式', '未连接', {
      type: 'warning',
      confirmButtonText: '我知道了',
    })
    return
  }

  if (robotStore.status.navStatus === 'error') {
    ElMessageBox.alert('机器人定位异常，请先完成重定位再开启跟随模式', '定位异常', {
      type: 'warning',
      confirmButtonText: '我知道了',
    })
    return
  }

  await startFollow()
}
</script>

<style lang="scss" scoped>
.app-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  height: $header-height;
  padding: 0 20px;
  background: var(--bg-panel);
  border-bottom: 1px solid $border-color;
  box-shadow: var(--shadow-header);
  z-index: 100;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 20px;
  flex-shrink: 0;
}

.logo {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;

  .system-logo {
    height: 32px;
    width: auto;
    flex-shrink: 0;
    object-fit: contain;
    display: block;
    background: transparent;
  }
}

.logo-text {
  font-size: 17px;
  font-weight: 600;
  letter-spacing: 0.5px;
  font-family: 'Inter', 'Roboto', 'Segoe UI', system-ui, sans-serif;
  line-height: 1;
  white-space: nowrap;
  user-select: none;

  .logo-text-main {
    color: $text-primary;
  }

  .logo-text-accent {
    color: $theme-primary;
  }
}

html.dark .logo-text .logo-text-main { color: #ffffff; }
html.light .logo-text .logo-text-main { color: #1a1a1a; }

.header-right {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-left: auto;
  flex-shrink: 0;
}

.follow-btn {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 5px 12px;
  border: 1px solid $border-color;
  border-radius: 6px;
  background: var(--bg-card-2);
  color: $text-secondary;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: all $transition;
  white-space: nowrap;

  .el-icon { font-size: 13px; }
  .spin { animation: spin 1s linear infinite; }
  &:hover { border-color: $theme-primary; color: $theme-primary; background: var(--theme-primary-soft); }
  &.active { background: $theme-primary; border-color: $theme-primary; color: #fff; &:hover { background: $theme-primary-hover; } }
  &.loading { opacity: 0.7; cursor: wait; }
  &:disabled { opacity: 0.5; cursor: not-allowed; }
}

@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

.theme-toggle { display: flex; align-items: center; justify-content: center; width: 32px; height: 32px; padding: 0; border: none; border-radius: 50%; cursor: pointer; font-size: 16px; color: $text-secondary; background: transparent; transition: all $transition; .el-icon { font-size: 17px; transition: transform $transition, color $transition; } &:hover { background: var(--accent-blue-soft); color: $theme-primary; .el-icon { transform: rotate(20deg) scale(1.12); } } &:active { transform: scale(0.92); } }

.connection-group { display: flex; align-items: center; gap: 8px; padding: 4px 10px; background: var(--bg-card-2); border: 1px solid var(--border-color); border-radius: 6px; }

.badge { display: flex; align-items: center; gap: 6px; padding: 4px 12px; border: 1px solid $border-color; border-radius: 14px; font-size: 12px; background: var(--bg-card-2); color: $text-muted; transition: all $transition; white-space: nowrap; &.online { color: $accent-green; border-color: rgba($accent-green, 0.4); background: rgba($accent-green, 0.08); } }

.dot { width: 8px; height: 8px; border-radius: 50%; background: $text-muted; transition: all $transition; .online & { background: $accent-green; box-shadow: 0 0 6px $accent-green; } }

.inspect-actions { display: flex; align-items: center; gap: 10px; }

.inspect-btn { display: flex; align-items: center; gap: 4px; padding: 6px 14px; border: none; border-radius: 4px; cursor: pointer; font-size: 13px; font-weight: 600; color: #fff; transition: background 0.2s; white-space: nowrap; &.start { background: $btn-primary-bg; &:hover { background: $theme-primary-hover; } } &.pause { background: $accent-yellow; &:hover { background: #d4912f; } } }

.connect-form { display: flex; flex-direction: column; gap: 16px; padding: 4px 2px; }

.connect-field {
  display: flex;
  flex-direction: column;
  gap: 6px;

  label {
    font-size: 13px;
    font-weight: 500;
    color: var(--text-secondary);
  }
}

/* 输入错误样式（实时校验） */
.input-error :deep(.el-input__inner) {
  box-shadow: 0 0 0 1px var(--el-color-danger) inset;
}
.field-error {
  display: block;
  margin-top: 4px;
  font-size: 12px;
  color: var(--el-color-danger);
  line-height: 1.4;
}
</style>
