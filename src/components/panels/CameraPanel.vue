<template>
  <div class="panel-section">
    <h4>实时摄像头</h4>
    <el-select
      v-model="cameraTopic"
      size="small"
      placeholder="选择/输入图像话题"
      class="full-width"
      filterable
      allow-create
      default-first-option
      @change="onImageTopicChange"
    >
      <el-option
        v-for="t in cameraTopicOptions"
        :key="t"
        :label="t"
        :value="t"
      />
    </el-select>
    <div class="btn-group" style="margin-top: 8px">
      <el-button size="small" @click="refreshImageTopics">刷新话题列表</el-button>
    </div>
    <div class="camera-view" style="margin-top: 8px">
      <img
        v-if="cameraImage"
        :src="cameraImage"
        alt="Camera Feed"
        class="camera-img"
      />
      <div v-else class="camera-placeholder">
        <el-icon :size="48"><VideoCamera /></el-icon>
        <span>{{ cameraTopic ? '等待画面...' : '请选择图像话题' }}</span>
      </div>
    </div>
    <div v-if="cameraConnected" class="info-row" style="margin-top: 8px">
      <span>状态</span>
      <span class="info-value" style="color: #67c23a">接收中 ({{ cameraTopic }})</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, shallowRef, computed, onBeforeUnmount } from 'vue'
import { rosApi } from '@/api/ros'
import { VideoCamera } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'

const presetImageTopics = ['/image_raw', '/camera/color/image_raw', '/compressed_image']
const availableImageTopics = ref<{ name: string; type: string }[]>([])
const cameraTopic = ref('')
const cameraImage = shallowRef<string | null>(null)
const cameraConnected = ref(false)
const currentCameraTopic = ref('')

const cameraTopicOptions = computed(() => {
  const set = new Set<string>(presetImageTopics)
  availableImageTopics.value.forEach((t) => set.add(t.name))
  return Array.from(set)
})

let cameraWorker: Worker | null = null

function initCameraWorker() {
  if (cameraWorker) return
  cameraWorker = new Worker(new URL('@/workers/camera.worker.ts', import.meta.url), { type: 'module' })
  cameraWorker.onmessage = (e: MessageEvent) => {
    const { type, data } = e.data
    if (type === 'frame-ready') {
      cameraImage.value = data
      if (!cameraConnected.value) cameraConnected.value = true
    }
  }
}

function getImageMessageType(topic: string): string {
  return /compressed/i.test(topic)
    ? 'sensor_msgs/msg/CompressedImage'
    : 'sensor_msgs/msg/Image'
}

function buildRawImageUrl(msg: any): string | null {
  try {
    const width = msg.width
    const height = msg.height
    const encoding: string = (msg.encoding || 'rgb8').toLowerCase()
    const raw = msg.data && Array.isArray(msg.data.data) ? msg.data.data : (Array.isArray(msg.data) ? msg.data : null)
    if (!width || !height || !raw) return null

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')!
    const imgData = ctx.createImageData(width, height)
    const step = encoding.includes('rgba') || encoding.includes('bgra') ? 4 : 3

    for (let i = 0, j = 0; i + 2 < raw.length; i += step, j += 4) {
      let r: number, g: number, b: number
      if (encoding.includes('bgr')) {
        b = raw[i]; g = raw[i + 1]; r = raw[i + 2]
      } else {
        r = raw[i]; g = raw[i + 1]; b = raw[i + 2]
      }
      imgData.data[j] = r
      imgData.data[j + 1] = g
      imgData.data[j + 2] = b
      imgData.data[j + 3] = 255
    }
    ctx.putImageData(imgData, 0, 0)
    return canvas.toDataURL('image/jpeg')
  } catch (e) {
    console.error('[Camera] 原始图像转换失败:', e)
    return null
  }
}

function refreshImageTopics() {
  rosApi.getTopics((topics) => {
    availableImageTopics.value = topics.filter(t =>
      /compressedimage/i.test(t.type) ||
      /image/i.test(t.type) ||
      /\/image_raw/i.test(t.name) ||
      /\/compressed/i.test(t.name)
    )
  })
  ElMessage.info('话题列表已刷新')
}

function onImageTopicChange(topicName: string) {
  if (currentCameraTopic.value) {
    rosApi.unsubscribeTopic(currentCameraTopic.value)
  }
  cameraImage.value = null
  cameraConnected.value = false
  currentCameraTopic.value = ''
  if (!topicName) return

  const messageType = getImageMessageType(topicName)
  initCameraWorker()

  rosApi.subscribeTopic(topicName, messageType, (msg: any) => {
    if (!msg) return
    if (messageType === 'sensor_msgs/msg/CompressedImage') {
      if (msg.data && cameraWorker) {
        cameraWorker.postMessage({ type: 'frame', data: msg.data })
      }
    } else {
      const url = buildRawImageUrl(msg)
      if (url) cameraImage.value = url
    }
    if (!cameraConnected.value) cameraConnected.value = true
  })

  currentCameraTopic.value = topicName
  cameraConnected.value = true
}

onBeforeUnmount(() => {
  if (currentCameraTopic.value) rosApi.unsubscribeTopic(currentCameraTopic.value)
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

.camera-view {
  width: 100%;
  aspect-ratio: 4/3;
  background: #000;
  border-radius: 6px;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

.camera-img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.camera-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  color: #999;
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
