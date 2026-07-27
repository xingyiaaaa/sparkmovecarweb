import { ref, nextTick } from 'vue'
import { rosToCanvas, canvasToRos } from '@/utils/coordinateConverter'
import type { MapInfo } from '@/types'

export function useMapRenderer(
  canvasRef: ReturnType<typeof ref<HTMLCanvasElement>>,
  containerRef: ReturnType<typeof ref<HTMLDivElement>>,
  mapStore: ReturnType<typeof import('@/stores/map').useMapStore>,
  robotStore: ReturnType<typeof import('@/stores/robot').useRobotStore>,
  navStore: ReturnType<typeof import('@/stores/navigation').useNavigationStore>,
) {
  const offscreenCanvas = document.createElement('canvas')
  const offscreenCtx = offscreenCanvas.getContext('2d')
  const pointCloudCanvas = document.createElement('canvas')
  const pointCloudCtx = pointCloudCanvas.getContext('2d')

  const cellSize = ref(3)
  const mapImageDirty = ref(true)

  function hexToRgba(color: string, alpha: number): string {
    const hex = color.replace('#', '').trim()
    if (hex.length === 6) {
      const r = parseInt(hex.slice(0, 2), 16)
      const g = parseInt(hex.slice(2, 4), 16)
      const b = parseInt(hex.slice(4, 6), 16)
      return `rgba(${r}, ${g}, ${b}, ${alpha})`
    }
    return color
  }

  function isEditMode(): boolean {
    return navStore.isInitialPoseMode || navStore.currentStatus === 'ADDING'
  }

  function getScreenCoords(e: MouseEvent): { sx: number; sy: number } {
    const c = canvasRef.value!
    const rect = c.getBoundingClientRect()
    return { sx: e.clientX - rect.left, sy: e.clientY - rect.top }
  }

  function getReadyMap(): MapInfo | null {
    const m = mapStore.currentMap
    if (!m || !m.width || !m.height || !m.resolution) return null
    if (m.origin.x === undefined || m.origin.y === undefined) return null
    return m
  }

  function rosToCell(rosX: number, rosY: number): { x: number; y: number } | null {
    const m = getReadyMap()
    if (!m) return null
    return rosToCanvas(rosX, rosY, m)
  }

  function screenToCell(sx: number, sy: number): { x: number; y: number } | null {
    if (!getReadyMap()) return null
    const z = mapStore.zoom
    const cs = cellSize.value
    if (!z || !cs) return null
    return {
      x: (sx - mapStore.offset.x) / (z * cs),
      y: (sy - mapStore.offset.y) / (z * cs),
    }
  }

  function screenToPhysical(sx: number, sy: number): { x: number; y: number } | null {
    const c = screenToCell(sx, sy)
    const m = getReadyMap()
    if (!c || !m) return null
    return canvasToRos(c.x, c.y, m)
  }

  function screenToPreScale(sx: number, sy: number): { cx: number; cy: number } {
    const z = mapStore.zoom || 1
    return {
      cx: (sx - mapStore.offset.x) / z,
      cy: (sy - mapStore.offset.y) / z,
    }
  }

  function paintAtEvent(e: MouseEvent) {
    const { sx, sy } = getScreenCoords(e)
    const cell = screenToCell(sx, sy)
    const buf = mapStore.mapBuffer
    const w = buf.width
    const h = buf.height
    if (!cell || !w || !h) return

    const col = Math.floor(cell.x)
    const canvasRowTop = Math.floor(cell.y)
    const r = Math.floor(mapStore.brushSize / 2)
    const value = mapStore.mapEditTool === 'pencil' ? 100 : 0

    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const tc = col + dx
        const tr = canvasRowTop + dy
        if (tc < 0 || tc >= w || tr < 0 || tr >= h) continue
        const rosRow = h - 1 - tr
        const idx = rosRow * w + tc
        mapStore.paintCell(idx, value)
      }
    }
  }

  function isFreeSpace(x: number, y: number): boolean {
    const m = mapStore.currentMap
    const buf = mapStore.mapBuffer
    if (!m.width || !buf.data.length) return true
    if (!m.resolution || m.origin.x === undefined || m.origin.y === undefined) return true
    const col = Math.floor((x - m.origin.x) / m.resolution)
    const rosRow = Math.floor((y - m.origin.y) / m.resolution)
    if (col < 0 || col >= m.width || rosRow < 0 || rosRow >= m.height) return false
    const idx = rosRow * buf.width + col
    if (idx < buf.data.length && buf.data[idx] === 255) return false
    return true
  }

  function pointInPolygon(px: number, py: number, poly: { x: number; y: number }[]): boolean {
    let inside = false
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i].x
      const yi = poly[i].y
      const xj = poly[j].x
      const yj = poly[j].y
      const intersect =
        yi > py !== yj > py &&
        px < ((xj - xi) * (py - yi)) / (yj - yi) + xi
      if (intersect) inside = !inside
    }
    return inside
  }

  function pointInWall(wx: number, wy: number): boolean {
    for (const w of mapStore.walls) {
      if (!w.points || w.points.length < 3) continue
      if (pointInPolygon(wx, wy, w.points)) return true
    }
    return false
  }

  function calcCellSize(canvasWidth: number, canvasHeight: number): number {
    const map = mapStore.currentMap
    if (!map.width || !map.height) return 3
    return Math.min(
      (canvasWidth - 40) / map.width,
      (canvasHeight - 40) / map.height,
      20
    )
  }

  function buildOccupancyImageData(): ImageData | null {
    const buf = mapStore.mapBuffer
    if (!buf.data.length || buf.width === 0 || buf.height === 0) return null
    if (!offscreenCtx) return null

    offscreenCanvas.width = buf.width
    offscreenCanvas.height = buf.height

    const imageData = offscreenCtx.createImageData(buf.width, buf.height)
    const pixels = imageData.data
    const raw = buf.data
    const len = buf.width * buf.height

    for (let i = 0; i < len; i++) {
      const canvasRow = Math.floor(i / buf.width)
      const col = i % buf.width
      const rosRow = buf.height - 1 - canvasRow
      const v = raw[rosRow * buf.width + col]
      const pi = i << 2

      if (v === 0) {
        pixels[pi] = 248; pixels[pi + 1] = 248; pixels[pi + 2] = 248; pixels[pi + 3] = 255
      } else if (v === 100) {
        pixels[pi] = 25; pixels[pi + 1] = 25; pixels[pi + 2] = 25; pixels[pi + 3] = 255
      } else if (v >= 1 && v <= 99) {
        const t = v / 100
        const g = Math.floor(248 * (1 - t))
        pixels[pi] = g; pixels[pi + 1] = g; pixels[pi + 2] = g; pixels[pi + 3] = 255
      } else {
        pixels[pi] = 205; pixels[pi + 1] = 205; pixels[pi + 2] = 205; pixels[pi + 3] = 255
      }
    }

    offscreenCtx.putImageData(imageData, 0, 0)
    mapImageDirty.value = false
    return imageData
  }

  function renderPointCloud(cs: number) {
    if (!pointCloudCtx) return
    const map = getReadyMap()
    const points = mapStore.pointCloudData
    if (!map || points.length === 0) return

    pointCloudCanvas.width = map.width * cs
    pointCloudCanvas.height = map.height * cs
    pointCloudCtx.clearRect(0, 0, pointCloudCanvas.width, pointCloudCanvas.height)

    const pixelSize = Math.max(cs * 0.5, 2)

    points.forEach((p) => {
      const px = p.x * cs
      const py = (map.height - p.y) * cs
      if (px < -100 || px > pointCloudCanvas.width + 100 ||
          py < -100 || py > pointCloudCanvas.height + 100) return

      let intensity = p.intensity || 0
      if (intensity > 255) intensity = 255
      if (intensity < 0) intensity = 0
      const ni = intensity / 255
      const blue = Math.floor(64 + ni * 191)
      const green = Math.floor(150 + (1 - ni) * 105)
      const alpha = 0.6 + ni * 0.4

      pointCloudCtx.beginPath()
      pointCloudCtx.fillStyle = `rgba(${green}, ${blue}, 255, ${alpha})`
      pointCloudCtx.arc(px, py, pixelSize / 2, 0, Math.PI * 2)
      pointCloudCtx.fill()
    })

    mapStore.pointCloudDirty = false
  }

  function drawMapGrid(ctx: CanvasRenderingContext2D, cs: number) {
    if (mapImageDirty.value || mapStore.mapBufferDirty) {
      buildOccupancyImageData()
      mapStore.mapBufferDirty = false
    }

    if (offscreenCanvas.width > 0 && offscreenCanvas.height > 0) {
      ctx.imageSmoothingEnabled = false
      ctx.drawImage(offscreenCanvas, 0, 0, offscreenCanvas.width * cs, offscreenCanvas.height * cs)
    }

    const m = getReadyMap()
    if (!m) return

    mapStore.drawLines.forEach((line: { points: { x: number; y: number }[] }) => {
      if (line.points.length < 2) return
      ctx.beginPath()
      ctx.strokeStyle = '#67c23a'
      ctx.lineWidth = 3
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      line.points.forEach((point: { x: number; y: number }, idx: number) => {
        const p = rosToCell(point.x, point.y)
        if (!p) return
        if (idx === 0) ctx.moveTo(p.x * cs, p.y * cs)
        else ctx.lineTo(p.x * cs, p.y * cs)
      })
      ctx.stroke()
      line.points.forEach((point: { x: number; y: number }) => {
        const p = rosToCell(point.x, point.y)
        if (!p) return
        ctx.beginPath()
        ctx.arc(p.x * cs, p.y * cs, 5, 0, Math.PI * 2)
        ctx.fillStyle = '#67c23a'
        ctx.fill()
        ctx.strokeStyle = '#fff'
        ctx.lineWidth = 2
        ctx.stroke()
      })
    })

    mapStore.drawPoints.forEach((point: { x: number; y: number }) => {
      const p = rosToCell(point.x, point.y)
      if (!p) return
      ctx.beginPath()
      ctx.arc(p.x * cs, p.y * cs, 8, 0, Math.PI * 2)
      ctx.fillStyle = '#f56c6c'
      ctx.fill()
      ctx.strokeStyle = '#fff'
      ctx.lineWidth = 2
      ctx.stroke()
      ctx.fillStyle = '#fff'
      ctx.font = 'bold 10px sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('×', p.x * cs, p.y * cs)
    })
  }

  function drawPointCloud(ctx: CanvasRenderingContext2D, cs: number) {
    if (mapStore.pointCloudDirty) {
      renderPointCloud(cs)
    }
    if (pointCloudCanvas.width > 0 && mapStore.pointCloudData.length > 0) {
      ctx.drawImage(pointCloudCanvas, 0, 0)
    }
  }

  function fitMapInView() {
    const container = containerRef.value
    const canvas = canvasRef.value
    if (!container || !canvas) return
    const map = mapStore.currentMap
    if (!map.width || !map.height) return

    const cw = container.clientWidth
    const ch = container.clientHeight
    const padding = 40
    const aw = cw - padding
    const ah = ch - padding

    const cs = Math.min(aw / map.width, ah / map.height, 20)

    cellSize.value = cs
    mapStore.zoom = 1
    mapStore.offset = {
      x: Math.max(0, (cw - map.width * cs) / 2),
      y: Math.max(0, (ch - map.height * cs) / 2),
    }

    mapImageDirty.value = true
  }

  function handleResize(onRequestRender: () => void) {
    nextTick(() => onRequestRender())
  }

  return {
    offscreenCanvas,
    offscreenCtx,
    pointCloudCanvas,
    pointCloudCtx,
    cellSize,
    mapImageDirty,
    hexToRgba,
    isEditMode,
    getScreenCoords,
    getReadyMap,
    rosToCell,
    screenToCell,
    screenToPhysical,
    screenToPreScale,
    paintAtEvent,
    isFreeSpace,
    pointInPolygon,
    pointInWall,
    calcCellSize,
    buildOccupancyImageData,
    renderPointCloud,
    drawMapGrid,
    drawPointCloud,
    fitMapInView,
    handleResize,
  }
}
