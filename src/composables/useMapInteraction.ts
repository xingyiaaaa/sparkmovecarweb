import { ElMessage, ElMessageBox } from 'element-plus'
import { rosApi } from '@/api/ros'
import * as ROSLIB from 'roslib'
import { yawToQuaternion } from '@/utils/coordinateConverter'
import type { EditorMode } from '@/types'

export function useMapInteraction(
  canvasRef: ReturnType<typeof import('vue').ref<HTMLCanvasElement>>,
  renderer: ReturnType<typeof import('./useMapRenderer').useMapRenderer>,
  mapStore: ReturnType<typeof import('@/stores/map').useMapStore>,
  robotStore: ReturnType<typeof import('@/stores/robot').useRobotStore>,
  navStore: ReturnType<typeof import('@/stores/navigation').useNavigationStore>,
) {
  let _requestRender: (() => void) | null = null

  function setRequestRender(fn: () => void) {
    _requestRender = fn
  }

  function rr() {
    if (_requestRender) _requestRender()
  }

  let editStage = 0
  let editStart: { wx: number; wy: number } | null = null
  let editStartPixel: { cx: number; cy: number } | null = null
  let editCurrent: { cx: number; cy: number } | null = null

  let isPointerDown = false
  let isPanning = false
  let movedDuringDrag = false
  let lastMouse = { x: 0, y: 0 }
  let pointerDownPos = { x: 0, y: 0 }

  function setMode(mode: EditorMode) {
    mapStore.setEditorMode(mode)
    rr()
  }

  function finishDraft() {
    if (mapStore.editorMode === 'wall-polygon' && mapStore.tempWallPoints.length >= 3) {
      mapStore.addWall({ id: 'w_' + Date.now(), shape: 'polygon', points: [...mapStore.tempWallPoints] })
      mapStore.tempWallPoints = []
    } else if (mapStore.editorMode === 'wall-polygon') {
      mapStore.tempWallPoints = []
    }
    if (mapStore.editorMode === 'path' && mapStore.tempPathPoints.length >= 2) {
      mapStore.addCustomPath({ id: 'p_' + Date.now(), points: [...mapStore.tempPathPoints] })
      mapStore.tempPathPoints = []
    } else if (mapStore.editorMode === 'path') {
      mapStore.tempPathPoints = []
    }
    rr()
  }

  function clearAll() {
    mapStore.clearEditor()
    rr()
  }

  function uploadEditor() {
    try {
      const payload = mapStore.publishMapEditor()
      ElMessage.success(`已上传：${payload.virtual_walls.length} 禁行区 / ${payload.custom_paths.length} 轨迹 / ${payload.pois.length} POI`)
      navStore.addLog?.('✅ 地图编辑上传 /map_editor/update')
    } catch (e) {
      console.error('[MapCanvas] publishMapEditor error:', e)
      ElMessage.error('上传失败，请确认 ROS Bridge 已连接')
    }
  }

  function publishInitialPose(x: number, y: number, orientation: { z: number; w: number }) {
    try {
      const ros = (rosApi as any).ros
      if (!ros) {
        console.error('[MapCanvas] ❌ ROS 实例未初始化 (ros is null)，无法发送初始定位')
        navStore.addLog('❌ ROS 实例未初始化，无法发送初始定位')
        return
      }
      if (!ros.isConnected) {
        console.error('[MapCanvas] ❌ ROS 未连接，无法发送初始定位')
        navStore.addLog('❌ ROS 未连接，无法发送初始定位')
        return
      }
      const topic = new ROSLIB.Topic({
        ros,
        name: '/initialpose',
        messageType: 'geometry_msgs/msg/PoseWithCovarianceStamped',
      })
      const msg = {
        header: { frame_id: 'map', stamp: { sec: 0, nanosec: 0 } },
        pose: {
          pose: {
            position: { x, y, z: 0 },
            orientation: { x: 0, y: 0, z: orientation.z, w: orientation.w },
          },
          covariance: [
            0.25, 0, 0, 0, 0, 0,
            0, 0.25, 0, 0, 0, 0,
            0, 0, 0, 0, 0, 0,
            0, 0, 0, 0, 0, 0,
            0, 0, 0, 0, 0, 0,
            0, 0, 0, 0, 0, 0.06853891945200942,
          ],
        },
      }
      topic.publish(msg)
    } catch (err) {
      console.error('[MapCanvas] publishInitialPose error:', err)
    }
  }

  function handleEditorClick(sx: number, sy: number) {
    const w = renderer.screenToPhysical(sx, sy)
    if (!w) {
      ElMessage.warning('当前地图元数据未就绪，无法定位坐标')
      return
    }
    if (mapStore.editorMode === 'wall-polygon') {
      mapStore.tempWallPoints.push({ x: w.x, y: w.y })
      rr()
    } else if (mapStore.editorMode === 'path') {
      mapStore.tempPathPoints.push({ x: w.x, y: w.y })
      rr()
    } else if (mapStore.editorMode === 'poi') {
      ElMessageBox.prompt('请输入 POI 名称', '添加 POI', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        inputValue: 'POI' + (mapStore.pois.length + 1),
      }).then(({ value }) => {
        mapStore.addPoi({ id: 'poi_' + Date.now(), x: w.x, y: w.y, name: value || 'POI' })
        rr()
      }).catch(() => {})
    }
  }

  function finalizeEdit(x: number, y: number, yaw: number) {
    const q = yawToQuaternion(yaw)

    if (navStore.isInitialPoseMode) {
      publishInitialPose(x, y, q)
      navStore.addLog(`✅ 初始定位已发送 → (${x.toFixed(3)}, ${y.toFixed(3)}), yaw=${yaw.toFixed(3)}`)
      navStore.exitInitialPoseMode()
      return
    }

    if (navStore.currentStatus === 'ADDING') {
      if (renderer.pointInWall(x, y)) {
        ElMessage.warning('目标点位于禁行区内，请重新选择！')
        return
      }
      if (!renderer.isFreeSpace(x, y)) {
        ElMessage.warning('点击位置超出地图有效边界或位于障碍，请重新选择！')
        return
      }
      navStore.waypointList.push({
        x,
        y,
        yaw,
        qz: q.z,
        qw: q.w,
      })
      navStore.addLog(`✅ 航点 #${navStore.waypointList.length} → (${x.toFixed(3)}, ${y.toFixed(3)}), yaw=${yaw.toFixed(3)}`)
      navStore.updateInspectionUI()
    }
  }

  function handleEditClick(sx: number, sy: number) {
    const world = renderer.screenToPhysical(sx, sy)
    if (!world) {
      ElMessage.warning('当前地图元数据未就绪，无法定位坐标，请稍候或重新连接地图')
      return
    }

    if (editStage === 0) {
      if (navStore.currentStatus === 'ADDING' && renderer.pointInWall(world.x, world.y)) {
        ElMessage.warning('目标点位于禁行区内，请重新选择！')
        return
      }
      editStage = 1
      editStart = { wx: world.x, wy: world.y }
      editStartPixel = renderer.screenToPreScale(sx, sy)
      editCurrent = null
      rr()
      return
    }

    const cur = renderer.screenToPreScale(sx, sy)
    if (editStartPixel && editStart) {
      const dx = cur.cx - editStartPixel.cx
      const dy = -(cur.cy - editStartPixel.cy)
      const yaw = Math.atan2(dy, dx)
      finalizeEdit(editStart.wx, editStart.wy, yaw)
    }
    editStage = 0
    editStart = null
    editStartPixel = null
    editCurrent = null
    rr()
  }

  function onPointerDown(e: MouseEvent) {
    if (e.button === 2) return
    isPointerDown = true
    movedDuringDrag = false
    lastMouse = { x: e.clientX, y: e.clientY }
    pointerDownPos = { x: e.clientX, y: e.clientY }

    if (e.button === 0 && mapStore.mapEditTool !== 'none' && mapStore.mapBuffer.width > 0) {
      mapStore.beginMapStroke()
      renderer.paintAtEvent(e)
      rr()
      return
    }

    if (renderer.isEditMode()) return

    if (mapStore.editorMode !== 'none') return

    isPanning = true
  }

  function onPointerMove(e: MouseEvent) {
    const { sx, sy } = renderer.getScreenCoords(e)

    if (mapStore.mapEditTool !== 'none' && isPointerDown) {
      renderer.paintAtEvent(e)
      rr()
      return
    }

    if (isPanning) {
      const dx = e.clientX - lastMouse.x
      const dy = e.clientY - lastMouse.y
      if (dx !== 0 || dy !== 0) {
        mapStore.offset.x += dx
        mapStore.offset.y += dy
        movedDuringDrag = true
        lastMouse = { x: e.clientX, y: e.clientY }
        rr()
      }
      return
    }

    if (renderer.isEditMode() && isPointerDown && editStage === 1) {
      editCurrent = renderer.screenToPreScale(sx, sy)
      rr()
      return
    }
  }

  function onPointerUp(e: MouseEvent) {
    const { sx, sy } = renderer.getScreenCoords(e)

    if (mapStore.mapEditTool !== 'none' && isPointerDown) {
      mapStore.endMapStroke()
      isPointerDown = false
      isPanning = false
      rr()
      return
    }

    if (mapStore.editorMode !== 'none' && !renderer.isEditMode()) {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y)
      if (!movedDuringDrag && dist < 6) {
        handleEditorClick(sx, sy)
      }
      isPointerDown = false
      isPanning = false
      return
    }

    if (renderer.isEditMode()) {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y)
      if (!movedDuringDrag && dist < 6) {
        handleEditClick(sx, sy)
      }
    }

    isPointerDown = false
    isPanning = false
  }

  function onDoubleClick(e: MouseEvent) {
    const { sx, sy } = renderer.getScreenCoords(e)
    if (mapStore.editorMode === 'wall-polygon' && mapStore.tempWallPoints.length >= 3) {
      mapStore.addWall({ id: 'w_' + Date.now(), shape: 'polygon', points: [...mapStore.tempWallPoints] })
      mapStore.tempWallPoints = []
      rr()
    } else if (mapStore.editorMode === 'path' && mapStore.tempPathPoints.length >= 2) {
      mapStore.addCustomPath({ id: 'p_' + Date.now(), points: [...mapStore.tempPathPoints] })
      mapStore.tempPathPoints = []
      rr()
    }
  }

  function onPointerLeave() {
    if (renderer.isEditMode() && editStage === 1) {
      editCurrent = null
      rr()
    }
    isPointerDown = false
    isPanning = false
  }

  function onWheel(e: WheelEvent) {
    e.preventDefault()
    const canvas = canvasRef.value!
    const rect = canvas.getBoundingClientRect()
    const mouseX = e.clientX - rect.left
    const mouseY = e.clientY - rect.top

    const delta = e.deltaY > 0 ? -0.1 : 0.1
    const oldZoom = mapStore.zoom
    const newZoom = Math.max(0.5, Math.min(5.0, oldZoom + delta))
    if (newZoom === oldZoom) return

    const worldX = (mouseX - mapStore.offset.x) / oldZoom
    const worldY = (mouseY - mapStore.offset.y) / oldZoom

    mapStore.zoom = newZoom
    mapStore.offset.x = mouseX - worldX * newZoom
    mapStore.offset.y = mouseY - worldY * newZoom

    rr()
  }

  function resetEditState() {
    editStage = 0
    editStart = null
    editStartPixel = null
    editCurrent = null
  }

  return {
    editStage,
    editStart,
    editStartPixel,
    editCurrent,
    setMode,
    finishDraft,
    clearAll,
    uploadEditor,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onDoubleClick,
    onPointerLeave,
    onWheel,
    handleEditorClick,
    handleEditClick,
    finalizeEdit,
    publishInitialPose,
    resetEditState,
    setRequestRender,
  }
}
