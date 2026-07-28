import { createRouter, createWebHashHistory } from 'vue-router'
import { useMapStore } from '@/stores/map'
import type { ActiveTool } from '@/types'

const routes = [
  {
    path: '/',
    redirect: '/map',
  },
  {
    path: '/map',
    name: 'Map',
    component: () => import('@/components/MapCanvas.vue'),
    meta: { activeTool: 'map' as ActiveTool },
  },
  {
    path: '/mapping',
    name: 'Mapping',
    component: () => import('@/components/MapCanvas.vue'),
    meta: { activeTool: 'mapping' as ActiveTool },
  },
  {
    path: '/navigation',
    name: 'Navigation',
    component: () => import('@/components/MapCanvas.vue'),
    meta: { activeTool: 'navigation' as ActiveTool },
  },
  {
    path: '/taskchain',
    name: 'TaskChain',
    component: () => import('@/components/TaskChain.vue'),
    meta: { activeTool: 'taskchain' as ActiveTool },
  },
  {
    path: '/log',
    name: 'Log',
    component: () => import('@/components/MapCanvas.vue'),
    meta: { activeTool: 'log' as ActiveTool },
  },
  {
    path: '/settings',
    name: 'Settings',
    component: () => import('@/components/MapCanvas.vue'),
    meta: { activeTool: 'settings' as ActiveTool },
  },
]

const router = createRouter({
  history: createWebHashHistory(),
  routes,
})

function isPageRefresh(): boolean {
  try {
    const navEntry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
    if (navEntry && navEntry.type === 'reload') {
      return true
    }
  } catch (error) {
    // 部分浏览器或环境下可能不支持 PerformanceNavigationTiming
  }

  const sessionKey = '__app_navigation_count__'
  const prevCount = sessionStorage.getItem(sessionKey)
  const currentCount = String(Number(prevCount || 0) + 1)
  sessionStorage.setItem(sessionKey, currentCount)

  if (prevCount !== null && Number(currentCount) > 1) {
    return true
  }

  return false
}

let initialNavigationHandled = false

router.beforeEach((to, _from, next) => {
  const activeTool = to.meta.activeTool as ActiveTool | undefined

  if (!initialNavigationHandled && isPageRefresh() && to.path !== '/' && to.path !== '/map') {
    console.log('[Router] 检测到页面刷新，重定向到首页 /map')
    initialNavigationHandled = true
    next({ path: '/map', replace: true })
    return
  }

  initialNavigationHandled = true

  if (activeTool) {
    const mapStore = useMapStore()
    mapStore.activeTool = activeTool
  }

  next()
})

export default router
