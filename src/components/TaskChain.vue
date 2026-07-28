<template>
  <div class="task-chain">
    <TaskToolbox />
    <TaskCanvas />
    <TaskConsole />
  </div>
</template>

<script setup lang="ts">
import { defineAsyncComponent, h } from 'vue'

const TaskToolbox = defineAsyncComponent({
  loader: () => import('@/components/taskchain/TaskToolbox.vue'),
  delay: 100,
})
const TaskCanvas = defineAsyncComponent({
  loader: () => import('@/components/taskchain/TaskCanvas.vue'),
  loadingComponent: {
    render() {
      return h('div', { style: 'flex:1;display:flex;align-items:center;justify-content:center;color:#999;' }, '加载任务画布...')
    },
  },
  delay: 200,
})
const TaskConsole = defineAsyncComponent({
  loader: () => import('@/components/taskchain/TaskConsole.vue'),
  delay: 100,
})
</script>

<style lang="scss" scoped>
.task-chain {
  flex: 1;
  display: flex;
  min-width: 0;
  background: $bg-primary;
}
</style>
