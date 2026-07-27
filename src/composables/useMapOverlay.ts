export function useMapOverlay(
  renderer: ReturnType<typeof import('./useMapRenderer').useMapRenderer>,
  mapStore: ReturnType<typeof import('@/stores/map').useMapStore>,
  navStore: ReturnType<typeof import('@/stores/navigation').useNavigationStore>,
  robotStore: ReturnType<typeof import('@/stores/robot').useRobotStore>,
  interaction: ReturnType<typeof import('./useMapInteraction').useMapInteraction>,
) {
  function drawEditorLayer(ctx: CanvasRenderingContext2D, cs: number) {
    const m = renderer.getReadyMap()
    if (!m) return

    const drawWall = (pts: { x: number; y: number }[]) => {
      if (pts.length === 0) return
      ctx.beginPath()
      pts.forEach((pt, idx) => {
        const p = renderer.rosToCell(pt.x, pt.y)
        if (!p) return
        if (idx === 0) ctx.moveTo(p.x * cs, p.y * cs)
        else ctx.lineTo(p.x * cs, p.y * cs)
      })
      if (pts.length >= 3) ctx.closePath()
      ctx.fillStyle = 'rgba(245, 108, 108, 0.28)'
      ctx.fill()
      ctx.strokeStyle = '#f56c6c'
      ctx.lineWidth = 2
      ctx.stroke()
    }

    mapStore.walls.forEach((w) => drawWall(w.points))
    if (mapStore.editorMode === 'wall-polygon' && mapStore.tempWallPoints.length) {
      drawWall([...mapStore.tempWallPoints])
    }

    const drawPath = (pts: { x: number; y: number }[]) => {
      if (pts.length < 2) return
      ctx.beginPath()
      let started = false
      pts.forEach((pt) => {
        const p = renderer.rosToCell(pt.x, pt.y)
        if (!p) return
        if (!started) { ctx.moveTo(p.x * cs, p.y * cs); started = true }
        else ctx.lineTo(p.x * cs, p.y * cs)
      })
      if (!started) return
      ctx.strokeStyle = '#e6a23c'
      ctx.lineWidth = 3
      ctx.setLineDash([10, 6])
      ctx.stroke()
      ctx.setLineDash([])
    }

    mapStore.customPaths.forEach((path) => drawPath(path.points))
    if (mapStore.editorMode === 'path' && mapStore.tempPathPoints.length) {
      drawPath(mapStore.tempPathPoints)
    }

    const drawTempPts = (pts: { x: number; y: number }[]) => {
      pts.forEach((pt) => {
        const p = renderer.rosToCell(pt.x, pt.y)
        if (!p) return
        ctx.beginPath()
        ctx.arc(p.x * cs, p.y * cs, 5, 0, Math.PI * 2)
        ctx.fillStyle = '#fff'
        ctx.fill()
        ctx.strokeStyle = '#e6a23c'
        ctx.lineWidth = 2
        ctx.stroke()
      })
    }
    drawTempPts(mapStore.tempWallPoints)
    drawTempPts(mapStore.tempPathPoints)

    mapStore.pois.forEach((poi) => {
      const p = renderer.rosToCell(poi.x, poi.y)
      if (!p) return
      const cx = p.x * cs
      const cy = p.y * cs
      ctx.beginPath()
      ctx.arc(cx, cy, 7, 0, Math.PI * 2)
      ctx.fillStyle = '#9b59ff'
      ctx.fill()
      ctx.strokeStyle = '#fff'
      ctx.lineWidth = 2
      ctx.stroke()
      ctx.fillStyle = '#9b59ff'
      ctx.font = 'bold 12px sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'bottom'
      ctx.fillText(poi.name, cx, cy - 10)
    })
  }

  function drawPlans(ctx: CanvasRenderingContext2D, cs: number) {
    const m = renderer.getReadyMap()
    if (!m) return

    const drawPlan = (poses: { x: number; y: number }[], color: string, dashed: boolean) => {
      if (!poses || poses.length < 2) return
      ctx.beginPath()
      let started = false
      for (const pose of poses) {
        const p = renderer.rosToCell(pose.x, pose.y)
        if (!p) continue
        if (!started) { ctx.moveTo(p.x * cs, p.y * cs); started = true }
        else ctx.lineTo(p.x * cs, p.y * cs)
      }
      if (!started) return
      ctx.strokeStyle = color
      ctx.lineWidth = 2.5
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      if (dashed) ctx.setLineDash([8, 5])
      ctx.stroke()
      ctx.setLineDash([])
    }

    drawPlan(mapStore.globalPlan.poses, 'rgba(103, 194, 58, 0.9)', false)
    const localPlanColor = getComputedStyle(document.documentElement).getPropertyValue('--slider-color').trim() || '#409eff'
    drawPlan(mapStore.localPlan.poses, renderer.hexToRgba(localPlanColor, 0.9), false)
  }

  function drawWaypoints(ctx: CanvasRenderingContext2D, cs: number) {
    const wps = navStore.waypointList
    if (!wps || wps.length === 0) return

    for (const wp of wps) {
      const p = renderer.rosToCell(wp.x, wp.y)
      if (!p) continue
      ctx.beginPath()
      ctx.arc(p.x * cs, p.y * cs, 3.5, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(239, 68, 68, 0.5)'
      ctx.fill()
    }

    for (let i = 0; i < wps.length; i++) {
      const wp = wps[i]
      const p = renderer.rosToCell(wp.x, wp.y)
      if (!p) continue
      const cx = p.x * cs
      const cy = p.y * cs
      const num = i + 1
      const r = 10

      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
      ctx.fillStyle = '#EF4444'
      ctx.fill()
      ctx.strokeStyle = '#fff'
      ctx.lineWidth = 2
      ctx.stroke()

      ctx.fillStyle = '#fff'
      ctx.font = 'bold 11px sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(String(num), cx, cy)

      const a = -wp.yaw
      const sx = cx + r * Math.cos(a)
      const sy = cy + r * Math.sin(a)

      ctx.beginPath()
      ctx.moveTo(sx, sy)
      ctx.lineTo(sx + 16 * Math.cos(a), sy + 16 * Math.sin(a))
      ctx.strokeStyle = '#fff'
      ctx.lineWidth = 2
      ctx.stroke()

      const tipX = sx + 16 * Math.cos(a)
      const tipY = sy + 16 * Math.sin(a)
      const aAng = Math.PI / 6
      const al = 8
      ctx.beginPath()
      ctx.moveTo(tipX, tipY)
      ctx.lineTo(tipX - al * Math.cos(a - aAng), tipY - al * Math.sin(a - aAng))
      ctx.lineTo(tipX - al * Math.cos(a + aAng), tipY - al * Math.sin(a + aAng))
      ctx.closePath()
      ctx.fillStyle = '#fff'
      ctx.fill()
    }
  }

  function drawPreviewUi(
    ctx: CanvasRenderingContext2D,
    cs: number,
    start: { cx: number; cy: number },
    current: { cx: number; cy: number } | null,
    color: string,
  ) {
    const sx = start.cx
    const sy = start.cy

    ctx.beginPath()
    ctx.arc(sx, sy, 7, 0, Math.PI * 2)
    ctx.fillStyle = color
    ctx.fill()
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 2
    ctx.stroke()

    ctx.strokeStyle = 'rgba(255,255,255,0.5)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(sx - 4, sy)
    ctx.lineTo(sx + 4, sy)
    ctx.moveTo(sx, sy - 4)
    ctx.lineTo(sx, sy + 4)
    ctx.stroke()

    if (current) {
      const cx = current.cx
      const cy = current.cy
      ctx.beginPath()
      ctx.moveTo(sx, sy)
      ctx.lineTo(cx, cy)
      ctx.strokeStyle = color
      ctx.lineWidth = 2
      ctx.setLineDash([6, 4])
      ctx.stroke()
      ctx.setLineDash([])

      const angle = Math.atan2(cy - sy, cx - sx)
      const aLen = 14
      const aAng = Math.PI / 7
      ctx.beginPath()
      ctx.moveTo(cx, cy)
      ctx.lineTo(cx - aLen * Math.cos(angle - aAng), cy - aLen * Math.sin(angle - aAng))
      ctx.lineTo(cx - aLen * Math.cos(angle + aAng), cy - aLen * Math.sin(angle + aAng))
      ctx.closePath()
      ctx.fillStyle = color
      ctx.fill()
      ctx.strokeStyle = '#fff'
      ctx.lineWidth = 1
      ctx.stroke()
    }
  }

  function drawEditPreviews(ctx: CanvasRenderingContext2D, cs: number) {
    if (interaction.editStartPixel) {
      const color = navStore.isInitialPoseMode ? '#22c55e' : '#EF4444'
      drawPreviewUi(ctx, cs, interaction.editStartPixel, interaction.editCurrent, color)
    }
  }

  function drawRobot(ctx: CanvasRenderingContext2D, cs: number) {
    const p = renderer.rosToCell(robotStore.status.x, robotStore.status.y)
    if (!p) return

    const cx = p.x * cs
    const cy = p.y * cs

    ctx.beginPath()
    ctx.arc(cx, cy, 9, 0, Math.PI * 2)
    ctx.fillStyle = '#00bcd4'
    ctx.fill()
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 2
    ctx.stroke()

    const drawAngle = -robotStore.status.theta * Math.PI / 180
    const arrowLen = 18
    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.lineTo(cx + arrowLen * Math.cos(drawAngle), cy + arrowLen * Math.sin(drawAngle))
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 2.5
    ctx.stroke()
  }

  return {
    drawEditorLayer,
    drawPlans,
    drawWaypoints,
    drawEditPreviews,
    drawRobot,
    drawPreviewUi,
  }
}
