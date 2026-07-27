<template>
  <div class="panel-section">
    <h4>网络连接</h4>
    <div class="setting-item">
      <span>IP 地址</span>
      <el-input v-model="robotStore.ip" size="small" class="setting-input" />
    </div>
    <div class="setting-item">
      <span>端口</span>
      <el-input v-model.number="robotStore.port" size="small" class="setting-input" />
    </div>
    <div class="setting-item">
      <span>自动重连</span>
      <el-switch v-model="autoReconnect" size="small" />
    </div>
  </div>
  <div class="panel-section">
    <h4>系统信息</h4>
    <div class="info-row">
      <span>电池</span>
      <span class="info-value">{{ robotStore.status.battery }}%</span>
    </div>
    <div class="info-row">
      <span>电压</span>
      <span class="info-value">{{ robotStore.status.voltage }}V</span>
    </div>
    <div class="info-row">
      <span>速度</span>
      <span class="info-value">{{ robotStore.status.speed.toFixed(2) }} m/s</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRobotStore } from '@/stores/robot'

const robotStore = useRobotStore()

const autoReconnect = ref(true)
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

.setting-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
  font-size: 13px;
  color: $text-secondary;

  .setting-input {
    width: 140px;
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
