<template>
  <main class="map-canvas-container" ref="containerRef">
    <canvas
      ref="canvasRef"
      class="map-canvas"
      @mousedown="interaction.onPointerDown"
      @mousemove="interaction.onPointerMove"
      @mouseup="interaction.onPointerUp"
      @mouseleave="interaction.onPointerLeave"
      @dblclick="interaction.onDoubleClick"
      @wheel="interaction.onWheel"
      @contextmenu.prevent
    />
    <DisconnectOverlay :connected="robotStore.status.connected" />
    <div class="map-overlay">
      <span class="map-name">{{ mapStore.currentMap.name }}</span>
      <span class="map-info" v-if="mapStore.mapBuffer.width > 0">
        {{ mapStore.mapBuffer.width }}x{{ mapStore.mapBuffer.height }}
        | {{ mapStore.currentMap.resolution.toFixed(2) }}m/cell
      </span>
    </div>

    <EditorToolbar
      v-if="robotStore.status.connected"
      :editor-mode="mapStore.editorMode"
      @set-mode="interaction.setMode"
      @finish-draft="interaction.finishDraft"
      @clear-all="interaction.clearAll"
      @upload-editor="interaction.uploadEditor"
    />
  </main>
</template>

<script setup lang="ts">
import { ref, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { useMapStore } from '@/stores/map'
import { useRobotStore } from '@/stores/robot'
import { useNavigationStore } from '@/stores/navigation'
import { useMapRenderer } from '@/composables/useMapRenderer'
import { useMapInteraction } from '@/composables/useMapInteraction'
import { useMapOverlay } from '@/composables/useMapOverlay'
import EditorToolbar from '@/components/map-toolbar/EditorToolbar.vue'
import DisconnectOverlay from '@/components/map-toolbar/DisconnectOverlay.vue'

const mapStore = useMapStore()
const robotStore = useRobotStore()
const navStore = useNavigationStore()

const containerRef = ref<HTMLDivElement>()
const canvasRef = ref<HTMLCanvasElement>()

const renderer = useMapRenderer(canvasRef, containerRef, mapStore, robotStore, navStore)
const interaction = useMapInteraction(canvasRef, renderer, mapStore, robotStore, navStore)
const overlay = useMapOverlay(renderer, mapStore, navStore, robotStore, interaction)

// ================================================================
// 统一重绘调度（合并 rAF，避免重复绘制）
// ================================================================
let renderScheduled = false
function requestRender() {
  if (renderScheduled) return
  renderScheduled = true
  requestAnimationFrame(() => {
    renderScheduled = false
    drawAll()
  })
}

interaction.setRequestRender(requestRender)

// ================================================================
// 统一渲染管线 drawAll()：严格顺序
// ================================================================
function drawAll() {
  const canvas = canvasRef.value
  const container = containerRef.value
  if (!canvas || !container) return

  const ctx = canvas.getContext('2d')
  if (!ctx || typeof ctx.drawImage !== 'function') return

  if (canvas.width !== container.clientWidth || canvas.height !== container.clientHeight) {
    const oldW = canvas.width || 1
    const oldH = canvas.height || 1
    canvas.width = container.clientWidth
    canvas.height = container.clientHeight
    if (oldW > 0 && oldH > 0) {
      mapStore.offset.x *= canvas.width / oldW
      mapStore.offset.y *= canvas.height / oldH
    }
    renderer.cellSize.value = renderer.calcCellSize(canvas.width, canvas.height)
  }

  const cs = renderer.cellSize.value

  ctx.clearRect(0, 0, canvas.width, canvas.height)

  ctx.save()
  ctx.translate(mapStore.offset.x, mapStore.offset.y)
  ctx.scale(mapStore.zoom, mapStore.zoom)

  renderer.drawMapGrid(ctx, cs)
  overlay.drawEditorLayer(ctx, cs)
  renderer.drawPointCloud(ctx, cs)
  overlay.drawPlans(ctx, cs)
  overlay.drawWaypoints(ctx, cs)
  overlay.drawEditPreviews(ctx, cs)
  overlay.drawRobot(ctx, cs)

  ctx.restore()
}

// ================================================================
// 生命周期 & 监听
// ================================================================
watch(() => mapStore.currentMap, () => {
  renderer.mapImageDirty.value = true
  nextTick(() => {
    renderer.fitMapInView()
    requestRender()
  })
}, { deep: true })

watch(() => mapStore.mapBufferDirty, (v) => {
  if (v) {
    renderer.mapImageDirty.value = true
    requestRender()
  }
})

watch(() => mapStore.pointCloudDirty, (v) => {
  if (v) requestRender()
})

watch(() => mapStore.planDirty, (v) => {
  if (v) { mapStore.planDirty = false; requestRender() }
})

watch(() => mapStore.editorDirty, (v) => {
  if (v) { mapStore.editorDirty = false; requestRender() }
})

watch(() => navStore.waypointList, () => {
  requestRender()
}, { deep: true })

watch(() => [robotStore.status.x, robotStore.status.y, robotStore.status.theta], () => {
  requestRender()
})

watch(() => robotStore.status.connected, (c) => {
  if (c) requestRender()
})

watch(() => navStore.isInitialPoseMode, () => {
  interaction.resetEditState()
  requestRender()
})

watch(() => navStore.currentStatus, () => {
  interaction.resetEditState()
  requestRender()
})

const onResize = () => renderer.handleResize(requestRender)

onMounted(() => {
  const container = containerRef.value
  const canvas = canvasRef.value
  if (canvas && container) {
    canvas.width = container.clientWidth
    canvas.height = container.clientHeight
  }
  renderer.fitMapInView()

  nextTick(() => {
    requestRender()
  })

  window.addEventListener('resize', onResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', onResize)
})
</script>

<style lang="scss" scoped>
.map-canvas-container {
  flex: 1;
  position: relative;
  overflow: hidden;
  background: $canvas-bg;
  background: linear-gradient(135deg, $canvas-bg-2, $canvas-bg);
}

.map-canvas {
  width: 100%;
  height: 100%;
  cursor: crosshair;
}

.map-overlay {
  position: absolute;
  top: 12px;
  left: 12px;
  display: flex;
  gap: 12px;
  font-size: 12px;
  color: $canvas-text;
  pointer-events: none;
  z-index: 10;
}
</style>
