<template>
  <div class="panel-section">
    <h4>预设航线库</h4>
    <div v-if="showSaveRow" class="save-route-row">
      <el-input v-model="newRouteName" size="small" placeholder="输入航线名称（如：一楼大厅巡检线）" class="route-name-input" />
      <el-button size="small" type="primary" :disabled="!newRouteName.trim()" @click="saveRoute">保存当前航线</el-button>
    </div>
    <div v-if="savedRoutes.length === 0" class="empty-state" style="margin-top: 8px">
      <span>暂无保存的航线</span>
    </div>
    <div v-else class="route-list">
      <div v-for="route in savedRoutes" :key="route.id" class="route-item">
        <div class="route-info">
          <span class="route-name">{{ route.name }}</span>
          <span class="route-meta">{{ route.waypoints.length }} 个航点 · {{ route.createdAt }}</span>
        </div>
        <div class="route-actions">
          <el-button size="small" type="success" @click="$emit('load-route', route.id)">使用</el-button>
          <el-button size="small" type="danger" @click="$emit('delete-route', route.id)">删除</el-button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

interface RouteItem {
  id: string
  name: string
  waypoints: any[]
  createdAt: string
}

const props = defineProps<{
  savedRoutes: RouteItem[]
  showSaveRow: boolean
}>()

const emit = defineEmits<{
  (e: 'save-route', name: string): void
  (e: 'load-route', id: string): void
  (e: 'delete-route', id: string): void
}>()

const newRouteName = ref('')

function saveRoute() {
  if (!newRouteName.value.trim()) return
  emit('save-route', newRouteName.value.trim())
  newRouteName.value = ''
}
</script>

<style lang="scss" scoped>
.panel-section {
  margin-bottom: 14px;
  padding: 14px 4px;
}

h4 {
  font-size: 13px;
  font-weight: 600;
  color: $text-primary;
  margin-bottom: 12px;
  padding-left: 9px;
  border-left: 3px solid $theme-primary;
  line-height: 1.2;
}

.save-route-row,
.route-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.route-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px;
  background: $bg-card;
  border: 1px solid $border-color;
  border-radius: 8px;
}

.route-name {
  font-weight: 600;
  color: $text-primary;
}

.route-meta {
  font-size: 11px;
  color: $text-muted;
}

.route-actions {
  display: flex;
  gap: 8px;
}
</style>
