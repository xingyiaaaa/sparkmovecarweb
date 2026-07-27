<template>
  <div class="ros-content">
    <div class="ros-toolbar">
      <el-button type="primary" size="small" @click="refreshTopics" :loading="loading">
        <el-icon><Refresh /></el-icon>
        刷新话题
      </el-button>
      <el-button size="small" @click="subscribeAllTopicsBtn">
        <el-icon><Plus /></el-icon>
        订阅全部
      </el-button>
      <el-button size="small" @click="unsubscribeAllTopicsBtn">
        <el-icon><Minus /></el-icon>
        取消订阅
      </el-button>
    </div>
    <div class="topic-list">
      <div
        v-for="topic in rosTopics"
        :key="topic.name"
        class="topic-item"
        :class="{ subscribed: topic.subscribed }"
        @click="toggleTopic(topic)"
      >
        <span class="topic-indicator">{{ topic.subscribed ? '●' : '○' }}</span>
        <span class="topic-name">{{ topic.name }}</span>
        <span class="topic-type">{{ topic.type }}</span>
        <span class="topic-time" v-if="topic.lastUpdate">{{ formatTime(topic.lastUpdate) }}</span>
      </div>
    </div>
    <div v-if="selectedTopic" class="topic-detail">
      <div class="detail-header">
        <span>{{ selectedTopic.name }}</span>
        <span class="detail-type">{{ selectedTopic.type }}</span>
      </div>
      <pre class="detail-data">{{ formatMessage(selectedTopic.message) }}</pre>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted } from 'vue'
import { Refresh, Plus, Minus } from '@element-plus/icons-vue'
import { useRobotStore } from '@/stores/robot'
import { rosApi, type TopicInfo } from '@/api/ros'

const robotStore = useRobotStore()
const loading = ref(false)
const rosTopics = ref<TopicInfo[]>([])
const selectedTopic = ref<TopicInfo | null>(null)
const subscribedTopics = ref<Set<string>>(new Set())

function formatTime(timestamp: number): string {
  const date = new Date(timestamp)
  return date.toLocaleTimeString('zh-CN', { hour12: false })
}

function formatMessage(message: any): string {
  if (!message) return '无数据'
  return JSON.stringify(message, null, 2)
}

async function refreshTopics() {
  loading.value = true
  rosApi.getTopics((topics) => {
    topics.forEach((topic) => {
      const existing = rosTopics.value.find(t => t.name === topic.name)
      if (existing) {
        topic.subscribed = subscribedTopics.value.has(topic.name)
        topic.message = existing.message
        topic.lastUpdate = existing.lastUpdate
      } else {
        topic.subscribed = false
      }
    })
    rosTopics.value = [...topics]
    loading.value = false
  })
}

function subscribeAllTopicsBtn() {
  rosApi.subscribeAllTopics((topic) => {
    const existing = rosTopics.value.find(t => t.name === topic.name)
    if (existing) {
      existing.message = topic.message
      existing.lastUpdate = topic.lastUpdate
      existing.subscribed = true
    } else {
      topic.subscribed = true
      rosTopics.value.push(topic)
    }
    subscribedTopics.value.add(topic.name)
  })
}

function unsubscribeAllTopicsBtn() {
  rosApi.unsubscribeAllTopics()
  rosTopics.value.forEach(topic => {
    topic.subscribed = false
    topic.message = null
  })
  subscribedTopics.value.clear()
  selectedTopic.value = null
}

function toggleTopic(topic: TopicInfo) {
  if (topic.subscribed) {
    rosApi.unsubscribeTopic(topic.name)
    topic.subscribed = false
    subscribedTopics.value.delete(topic.name)
    if (selectedTopic.value?.name === topic.name) {
      selectedTopic.value = null
    }
  } else {
    topic.subscribed = true
    subscribedTopics.value.add(topic.name)
    rosApi.subscribeTopic(topic.name, topic.type, (message: any) => {
      topic.message = message
      topic.lastUpdate = Date.now()
      if (selectedTopic.value?.name === topic.name) {
        selectedTopic.value = { ...topic }
      }
    })
  }
  selectedTopic.value = topic
}

watch(() => robotStore.status.connected, (connected) => {
  if (connected) {
    setTimeout(() => { refreshTopics() }, 1000)
  } else {
    rosTopics.value = []
    subscribedTopics.value.clear()
    selectedTopic.value = null
  }
})

function handleTopicsRefresh() {
  if (robotStore.status.connected) {
    refreshTopics()
  }
}

onMounted(() => {
  if (robotStore.status.connected) {
    refreshTopics()
  }
  window.addEventListener('ros-topics-refresh', handleTopicsRefresh)
})

onUnmounted(() => {
  unsubscribeAllTopicsBtn()
  window.removeEventListener('ros-topics-refresh', handleTopicsRefresh)
})
</script>

<style lang="scss" scoped>
.ros-content {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.ros-toolbar {
  display: flex;
  gap: 8px;
}

.topic-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
  max-height: 120px;
  overflow-y: auto;
}

.topic-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 8px;
  background: var(--bg-card-2);
  border: 1px solid $border-color;
  border-radius: 4px;
  font-size: 11px;
  cursor: pointer;
  transition: all $transition;
}

.topic-item:hover {
  border-color: color-mix(in srgb, $theme-primary 40%, transparent);
}

.topic-item.subscribed {
  background: color-mix(in srgb, $theme-primary 6%, transparent);
  border-color: color-mix(in srgb, $theme-primary 40%, transparent);
}

.topic-indicator {
  font-size: 8px;
  color: $theme-primary;
}

.topic-name {
  flex: 1;
  color: $theme-primary;
  font-family: monospace;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.topic-type {
  color: $text-muted;
  font-family: monospace;
  font-size: 10px;
  max-width: 150px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.topic-time {
  color: $accent-green;
  font-size: 10px;
  min-width: 60px;
  text-align: right;
}

.topic-detail {
  padding: 8px;
  background: var(--bg-card-2);
  border: 1px solid $border-color;
  border-radius: 4px;
  margin-top: 4px;
}

.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
  font-size: 12px;
  color: $theme-primary;
  font-family: monospace;
}

.detail-type {
  font-size: 10px;
  color: $text-muted;
}

.detail-data {
  font-family: monospace;
  font-size: 11px;
  color: $text-secondary;
  max-height: 80px;
  overflow-y: auto;
  white-space: pre-wrap;
  word-break: break-all;
}
</style>
