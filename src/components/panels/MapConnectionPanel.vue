<template>
  <div class="panel-section">
    <h4>连接状态</h4>
    <div class="info-row">
      <span>ROS Bridge</span>
      <span :style="{ color: connected ? '#67c23a' : '#f56c6c' }">
        {{ connected ? '在线' : '离线' }}
      </span>
    </div>
    <div class="info-row">
      <span>端点</span>
      <span class="info-value">{{ ip }}:{{ port }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{ connected: boolean; ip: string; port: string }>()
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
