<template>
  <div class="editor-toolbar">
    <div class="et-title">地图编辑</div>
    <div class="et-group">
      <button class="et-btn" :class="{ active: editorMode === 'wall-polygon' }" @click="handleSetMode('wall-polygon')">禁行区·多边形</button>
      <button class="et-btn" :class="{ active: editorMode === 'path' }" @click="handleSetMode('path')">轨迹</button>
      <button class="et-btn" :class="{ active: editorMode === 'poi' }" @click="handleSetMode('poi')">POI</button>
      <button class="et-btn" :class="{ active: editorMode === 'none' }" @click="handleSetMode('none')">浏览</button>
    </div>
    <div class="et-actions">
      <button class="et-btn et-finish" @click="$emit('finish-draft')">完成</button>
      <button class="et-btn et-clear" @click="$emit('clear-all')">清空</button>
      <button class="et-btn et-upload" @click="$emit('upload-editor')">保存并上传</button>
    </div>
    <div class="et-hint" v-if="editorMode === 'wall-polygon' || editorMode === 'path'">
      单击添加顶点，双击结束
    </div>
    <div class="et-hint" v-else-if="editorMode === 'poi'">
      单击落点后输入名称
    </div>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{ editorMode: 'wall-polygon' | 'path' | 'poi' | 'none' }>()
const emit = defineEmits<{
  (e: 'set-mode', mode: 'wall-polygon' | 'path' | 'poi' | 'none'): void
  (e: 'finish-draft'): void
  (e: 'clear-all'): void
  (e: 'upload-editor'): void
}>()

function handleSetMode(mode: 'wall-polygon' | 'path' | 'poi' | 'none') {
  emit('set-mode', mode)
}
</script>

<style lang="scss" scoped>
.editor-toolbar {
  position: absolute;
  top: 12px;
  right: 12px;
  width: 224px;
  background: var(--bg-panel);
  border: 1px solid $border-color;
  border-radius: $radius;
  padding: 10px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.25);
  z-index: 30;
}

.et-title {
  font-size: 13px;
  font-weight: 700;
  color: $text-primary;
  margin-bottom: 8px;
}

.et-group {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 8px;
}

.et-actions {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
  margin-bottom: 6px;
}

.et-btn {
  width: 100%;
  min-width: 0;
  padding: 6px 2px;
  font-size: 11px;
  line-height: 1.25;
  white-space: normal;
  border: 1px solid $border-color;
  border-radius: $radius;
  background: var(--bg-card);
  color: $text-secondary;
  cursor: pointer;
  transition: all $transition;
}

.et-btn:hover {
  border-color: $theme-primary;
  color: $theme-primary;
}

.et-btn.active {
  background: $theme-primary;
  border-color: $theme-primary;
  color: #fff;
}

.et-finish {
  border-color: #67c23a;
  color: #67c23a;
}

.et-finish:hover {
  background: #67c23a;
  color: #fff;
  border-color: #67c23a;
}

.et-clear {
  border-color: #f56c6c;
  color: #f56c6c;
}

.et-clear:hover {
  background: #f56c6c;
  color: #fff;
  border-color: #f56c6c;
}

.et-upload {
  border-color: $theme-primary;
  color: $theme-primary;
}

.et-upload:hover {
  background: $theme-primary;
  color: #fff;
}

.et-hint {
  font-size: 11px;
  color: $text-muted;
  line-height: 1.4;
}
</style>
