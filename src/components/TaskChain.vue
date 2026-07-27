<template>
  <div class="task-chain">
    <TaskToolbox />
    <TaskCanvas />
    <TaskConsole />
  </div>
</template>

<script setup lang="ts">
import TaskToolbox from '@/components/taskchain/TaskToolbox.vue'
import TaskCanvas from '@/components/taskchain/TaskCanvas.vue'
import TaskConsole from '@/components/taskchain/TaskConsole.vue'
</script>

<style lang="scss" scoped>
.task-chain {
  flex: 1;
  display: flex;
  min-width: 0;
  background: $bg-primary;
}
</style>
