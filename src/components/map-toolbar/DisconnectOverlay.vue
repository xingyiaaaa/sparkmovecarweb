<template>
  <div v-if="!connected" class="disconnected-overlay">
    <div class="disconnected-content">
      <div class="radar-bg" aria-hidden="true"></div>
      <div class="tech-icon">
        <el-icon :size="52"><Connection /></el-icon>
      </div>
      <span class="status-text">ROBOT OFFLINE · 等待建立连接</span>
      <span class="status-sub">请在右上角输入机器人IP并发起连接</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Connection } from '@element-plus/icons-vue'
const props = defineProps<{ connected: boolean }>()
</script>

<style lang="scss" scoped>
.disconnected-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--bg-canvas);
  box-shadow: inset 0 0 80px rgba(0, 0, 0, 0.4);
  z-index: 20;
}

.disconnected-content {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  padding: 0 24px;
  text-align: center;
}

.radar-bg {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 260px;
  height: 260px;
  transform: translate(-50%, -50%);
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.06);
  background: radial-gradient(circle, rgba(255, 255, 255, 0.03) 0%, transparent 60%);
  pointer-events: none;
  z-index: 0;
}

.tech-icon {
  position: relative;
  z-index: 1;
  font-size: 48px;
  color: rgba(255, 255, 255, 0.15);
  margin-bottom: 4px;
}

.status-text {
  position: relative;
  z-index: 1;
  font-size: 13px;
  color: #707070;
  letter-spacing: 2px;
  font-weight: 400;
}

.status-sub {
  position: relative;
  z-index: 1;
  font-size: 12px;
  color: #555;
  letter-spacing: 1px;
  font-weight: 300;
}
</style>
