<template>
  <div ref="wrapperRef" class="stream-wrapper" @mousedown="onCanvasMouseDown" @mousemove="onCanvasMouseMove" @mouseup="onCanvasMouseUp">
    <img
      v-if="streamUrl"
      ref="imgRef"
      :src="streamUrl"
      alt="Robot Camera Stream"
      class="stream-img"
      @load="onStreamLoad"
      @error="$emit('update:streamOk', false)"
      draggable="false"
    />
    <div v-else class="stream-placeholder">
      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2">
        <rect x="2" y="4" width="20" height="16" rx="2"/>
        <circle cx="12" cy="12" r="4"/>
      </svg>
      <span>视频流不可用</span>
    </div>

    <canvas
      ref="canvasRef"
      class="stream-canvas"
      :width="canvasWidth"
      :height="canvasHeight"
    />

    <div v-if="streamOk && !isLocked && !roiBox" class="canvas-hint">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
        <rect x="3" y="3" width="18" height="18" rx="2" stroke-dasharray="4 2"/>
        <line x1="12" y1="8" x2="12" y2="16"/>
        <line x1="8" y1="12" x2="16" y2="12"/>
      </svg>
      <span>拖拽框选目标区域</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onBeforeUnmount, onMounted } from 'vue'
import type { DetectionTarget } from '@/types'

const props = defineProps<{
  streamUrl: string
  streamOk: boolean
  isLocked: boolean
  roiBox: { xMin: number; yMin: number; xMax: number; yMax: number } | null
  detections: DetectionTarget[]
  scanEnabled: boolean
  lockedTargetId: number | null
  streamNaturalWidth: number
  streamNaturalHeight: number
}>()

const emit = defineEmits<{
  'update:streamOk': [value: boolean]
  'lockTarget': [target: DetectionTarget]
  'sendRoi': [roi: { xMin: number; yMin: number; xMax: number; yMax: number }]
}>()

const imgRef = ref<HTMLImageElement>()
const wrapperRef = ref<HTMLDivElement>()
const canvasRef = ref<HTMLCanvasElement>()

const canvasWidth = ref(0)
const canvasHeight = ref(0)

function getDisplayRect() {
  const cw = canvasWidth.value
  const ch = canvasHeight.value
  const nw = props.streamNaturalWidth
  const nh = props.streamNaturalHeight
  if (!nw || !nh || !cw || !ch) {
    return { left: 0, top: 0, w: cw, h: ch }
  }
  const canvasRatio = cw / ch
  const imgRatio = nw / nh
  let w: number, h: number, left: number, top: number
  if (imgRatio > canvasRatio) {
    w = cw
    h = cw / imgRatio
    left = 0
    top = (ch - h) / 2
  } else {
    h = ch
    w = ch * imgRatio
    left = (cw - w) / 2
    top = 0
  }
  return { left, top, w, h }
}

function canvasToImage(cx: number, cy: number) {
  const { left, top, w, h } = getDisplayRect()
  return {
    nx: Math.max(0, Math.min(1, (cx - left) / w)),
    ny: Math.max(0, Math.min(1, (cy - top) / h)),
  }
}

function imageToCanvas(nx: number, ny: number) {
  const { left, top, w, h } = getDisplayRect()
  return { cx: left + nx * w, cy: top + ny * h }
}

function onStreamLoad() {
  const img = imgRef.value
  if (!img) return
  emit('update:streamOk', true)
}

let resizeObs: ResizeObserver | null = null
onMounted(() => {
  if (wrapperRef.value) {
    resizeObs = new ResizeObserver(() => updateCanvasSize())
    resizeObs.observe(wrapperRef.value)
  }
})

onBeforeUnmount(() => {
  resizeObs?.disconnect()
})

function updateCanvasSize() {
  const wrapper = wrapperRef.value
  if (!wrapper) return
  const rect = wrapper.getBoundingClientRect()
  canvasWidth.value = Math.round(rect.width)
  canvasHeight.value = Math.round(rect.height)
  drawCanvas()
}

let animFrameId = 0

function requestDraw() {
  if (animFrameId) return
  animFrameId = requestAnimationFrame(() => {
    animFrameId = 0
    drawCanvas()
  })
}

function drawCanvas() {
  const cvs = canvasRef.value
  if (!cvs) return
  const ctx = cvs.getContext('2d')
  if (!ctx) return

  const cw = canvasWidth.value
  const ch = canvasHeight.value
  ctx.clearRect(0, 0, cw, ch)

  if (props.roiBox) {
    drawRoiBox(ctx, props.roiBox)
  }

  if (props.scanEnabled && props.detections.length > 0) {
    drawYoloMarkers(ctx)
  }
}

function drawRoiBox(ctx: CanvasRenderingContext2D, roi: { xMin: number; yMin: number; xMax: number; yMax: number }) {
  const { left, top, w, h } = getDisplayRect()
  const nw = props.streamNaturalWidth || w
  const nh = props.streamNaturalHeight || h

  const rx1 = left + (roi.xMin / nw) * w
  const ry1 = top + (roi.yMin / nh) * h
  const rx2 = left + (roi.xMax / nw) * w
  const ry2 = top + (roi.yMax / nh) * h
  const rw = rx2 - rx1
  const rh = ry2 - ry1

  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)'
  ctx.fillRect(left, top, w, ry1 - top)
  ctx.fillRect(left, ry1, rx1 - left, rh)
  ctx.fillRect(rx2, ry1, left + w - rx2, rh)
  ctx.fillRect(left, ry2, w, top + h - ry2)

  ctx.strokeStyle = 'rgba(82, 196, 26, 0.9)'
  ctx.lineWidth = 1.5
  ctx.setLineDash([6, 3])
  ctx.strokeRect(rx1, ry1, rw, rh)
  ctx.setLineDash([])

  const cornerLen = Math.min(16, rw / 4, rh / 4)
  ctx.strokeStyle = '#52c41a'
  ctx.lineWidth = 2.5
  ctx.beginPath(); ctx.moveTo(rx1, ry1 + cornerLen); ctx.lineTo(rx1, ry1); ctx.lineTo(rx1 + cornerLen, ry1); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(rx2 - cornerLen, ry1); ctx.lineTo(rx2, ry1); ctx.lineTo(rx2, ry1 + cornerLen); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(rx1, ry2 - cornerLen); ctx.lineTo(rx1, ry2); ctx.lineTo(rx1 + cornerLen, ry2); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(rx2 - cornerLen, ry2); ctx.lineTo(rx2, ry2); ctx.lineTo(rx2, ry2 - cornerLen); ctx.stroke()

  const rcx = (rx1 + rx2) / 2
  const rcy = (ry1 + ry2) / 2
  ctx.strokeStyle = 'rgba(82, 196, 26, 0.6)'
  ctx.lineWidth = 1
  ctx.beginPath(); ctx.moveTo(rcx - 6, rcy); ctx.lineTo(rcx + 6, rcy); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(rcx, rcy - 6); ctx.lineTo(rcx, rcy + 6); ctx.stroke()
}

function drawYoloMarkers(ctx: CanvasRenderingContext2D) {
  const nw = props.streamNaturalWidth || canvasWidth.value
  const nh = props.streamNaturalHeight || canvasHeight.value
  const time = Date.now()

  for (const det of props.detections) {
    const { cx: mCx, cy: mCy } = imageToCanvas(det.cx / nw, det.cy / nh)
    if (mCx < -20 || mCx > canvasWidth.value + 20 || mCy < -20 || mCy > canvasHeight.value + 20) continue

    const isThisLocked = props.lockedTargetId === det.id

    const pulse = ((time % 2000) / 2000)
    const pulseR = 10 + pulse * 12
    const pulseAlpha = 0.5 * (1 - pulse)

    ctx.strokeStyle = isThisLocked
      ? `rgba(82, 196, 26, ${pulseAlpha})`
      : `rgba(82, 196, 26, ${pulseAlpha * 0.7})`
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.arc(mCx, mCy, pulseR, 0, Math.PI * 2)
    ctx.stroke()

    const crossSize = isThisLocked ? 8 : 6
    ctx.strokeStyle = isThisLocked ? '#52c41a' : 'rgba(82, 196, 26, 0.85)'
    ctx.lineWidth = isThisLocked ? 2.5 : 2
    ctx.beginPath(); ctx.moveTo(mCx - crossSize, mCy); ctx.lineTo(mCx + crossSize, mCy); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(mCx, mCy - crossSize); ctx.lineTo(mCx, mCy + crossSize); ctx.stroke()

    const { cx: bx1, cy: by1 } = imageToCanvas(det.bbox.x_min / nw, det.bbox.y_min / nh)
    const { cx: bx2, cy: by2 } = imageToCanvas(det.bbox.x_max / nw, det.bbox.y_max / nh)
    ctx.strokeStyle = isThisLocked ? '#52c41a' : 'rgba(82, 196, 26, 0.4)'
    ctx.lineWidth = isThisLocked ? 2 : 1
    ctx.setLineDash(isThisLocked ? [] : [4, 2])
    ctx.strokeRect(bx1, by1, bx2 - bx1, by2 - by1)
    ctx.setLineDash([])

    const label = `${det.className} ${Math.round(det.confidence * 100)}%`
    ctx.font = '600 10px Inter, system-ui, sans-serif'
    const textW = ctx.measureText(label).width
    const labelX = bx1
    const labelY = by1 - 20 > 0 ? by1 - 20 : by2 + 4

    ctx.fillStyle = isThisLocked ? 'rgba(82, 196, 26, 0.9)' : 'rgba(0, 0, 0, 0.65)'
    const pad = 4
    ctx.beginPath()
    ctx.roundRect(labelX - pad, labelY - 10 - pad, textW + pad * 2, 14 + pad * 2, 3)
    ctx.fill()

    ctx.fillStyle = isThisLocked ? '#000' : '#fff'
    ctx.fillText(label, labelX, labelY)
  }

  if (props.scanEnabled && props.detections.length > 0) {
    requestAnimationFrame(drawCanvas)
  }
}

const isDrawing = ref(false)
const drawStart = ref<{ x: number; y: number } | null>(null)
const drawCurrent = ref<{ x: number; y: number } | null>(null)

function getCanvasCoords(e: MouseEvent): { x: number; y: number } {
  const cvs = canvasRef.value
  if (!cvs) return { x: 0, y: 0 }
  const rect = cvs.getBoundingClientRect()
  return { x: e.clientX - rect.left, y: e.clientY - rect.top }
}

function findClickedDetection(cx: number, cy: number): DetectionTarget | null {
  if (!props.scanEnabled) return null
  const nw = props.streamNaturalWidth || canvasWidth.value
  const nh = props.streamNaturalHeight || canvasHeight.value
  const hitRadius = 24

  for (const det of props.detections) {
    const { cx: mCx, cy: mCy } = imageToCanvas(det.cx / nw, det.cy / nh)
    const dist = Math.hypot(cx - mCx, cy - mCy)
    if (dist < hitRadius) return det
  }
  return null
}

function onCanvasMouseDown(e: MouseEvent) {
  if (e.button !== 0) return
  const { x, y } = getCanvasCoords(e)

  const clickedDet = findClickedDetection(x, y)
  if (clickedDet) {
    emit('lockTarget', clickedDet)
    return
  }

  const { left, top, w, h } = getDisplayRect()
  if (x < left || x > left + w || y < top || y > top + h) return

  isDrawing.value = true
  drawStart.value = { x, y }
  drawCurrent.value = { x, y }
}

function onCanvasMouseMove(e: MouseEvent) {
  if (!isDrawing.value || !drawStart.value) return
  const { x, y } = getCanvasCoords(e)
  drawCurrent.value = { x, y }

  drawCanvas()
  const ctx = canvasRef.value?.getContext('2d')
  if (!ctx) return

  const sx = drawStart.value.x
  const sy = drawStart.value.y
  const ex = Math.max(canvasWidth.value * 0, Math.min(x, canvasWidth.value))
  const ey = Math.max(0, Math.min(y, canvasHeight.value))
  const rx = Math.min(sx, ex)
  const ry = Math.min(sy, ey)
  const rw = Math.abs(ex - sx)
  const rh = Math.abs(ey - sy)

  ctx.fillStyle = 'rgba(82, 196, 26, 0.08)'
  ctx.fillRect(rx, ry, rw, rh)
  ctx.strokeStyle = 'rgba(82, 196, 26, 0.7)'
  ctx.lineWidth = 1.5
  ctx.setLineDash([5, 3])
  ctx.strokeRect(rx, ry, rw, rh)
  ctx.setLineDash([])
  ctx.fillStyle = 'rgba(82, 196, 26, 0.8)'
  ctx.font = '600 10px monospace'
  ctx.fillText(`${Math.round(rw)}×${Math.round(rh)}`, rx + 4, ry - 4 > 10 ? ry - 4 : ry + 14)
}

function onCanvasMouseUp(_e: MouseEvent) {
  if (!isDrawing.value || !drawStart.value) return
  isDrawing.value = false

  const { x, y } = getCanvasCoords(_e)
  const sx = drawStart.value.x
  const sy = drawStart.value.y
  drawStart.value = null
  drawCurrent.value = null

  const minSize = 12
  if (Math.abs(x - sx) < minSize || Math.abs(y - sy) < minSize) {
    drawCanvas()
    return
  }

  const nw = props.streamNaturalWidth || canvasWidth.value
  const nh = props.streamNaturalHeight || canvasHeight.value
  const { nx: nxMin, ny: nyMin } = canvasToImage(Math.min(sx, x), Math.min(sy, y))
  const { nx: nxMax, ny: nyMax } = canvasToImage(Math.max(sx, x), Math.max(sy, y))

  emit('sendRoi', {
    xMin: nxMin * nw,
    yMin: nyMin * nh,
    xMax: nxMax * nw,
    yMax: nyMax * nh,
  })

  drawCanvas()
}

watch([() => props.scanEnabled, () => props.detections, () => props.roiBox, () => props.lockedTargetId], () => {
  requestDraw()
}, { deep: true })

onBeforeUnmount(() => {
  if (animFrameId) cancelAnimationFrame(animFrameId)
  resizeObs?.disconnect()
})
</script>

<style lang="scss" scoped>
.stream-wrapper {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  background: #0a0a0a;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.stream-img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
  pointer-events: none;
}

.stream-canvas {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  cursor: crosshair;
  z-index: 2;
}

.stream-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  color: #555;
  font-size: 12px;
  z-index: 1;

  svg { opacity: 0.3; }
}

.canvas-hint {
  position: absolute;
  bottom: 12px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(4px);
  border: 1px solid rgba(82, 196, 26, 0.25);
  border-radius: 14px;
  color: rgba(255, 255, 255, 0.8);
  font-size: 11px;
  pointer-events: none;
  z-index: 3;
  animation: hintPulse 3s ease-in-out infinite;

  svg { opacity: 0.7; }
}

@keyframes hintPulse {
  0%, 100% { opacity: 0.7; }
  50% { opacity: 1; }
}
</style>
