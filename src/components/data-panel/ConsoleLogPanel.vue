<template>
  <div class="log-list">
    <div v-for="(log, idx) in logs" :key="idx" class="log-item">{{ log }}</div>
  </div>
</template>

<script setup lang="ts">
import type { LogEntry } from '@/types'
const props = defineProps<{ logs: LogEntry[] }>()
</script>

<style lang="scss" scoped>
.log-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.log-item {
  padding: 10px;
  background: var(--bg-card-2);
  border: 1px solid var(--border-color);
  border-radius: 6px;
  font-size: 12px;
  color: var(--text-secondary);
  word-break: break-word;
}
</style>
