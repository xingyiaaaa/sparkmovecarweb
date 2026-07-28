import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'
import path from 'path'

export default defineConfig({
  plugins: [
    vue(),
    AutoImport({
      resolvers: [ElementPlusResolver()],
    }),
    Components({
      resolvers: [ElementPlusResolver()],
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  server: {
    proxy: {
      // 车端 Flask 后端 API（端口 5000）：跟随、地图编辑等
      // 通过 VITE_ROBOT_IP 环境变量指定目标 IP，默认 localhost（仅本机调试用）
      '/api': {
        target: `http://${process.env.VITE_ROBOT_IP || 'localhost'}:5000`,
        changeOrigin: true,
      },
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('vue')) return 'vendor_vue'
            if (id.includes('pinia')) return 'vendor_pinia'
            if (id.includes('element-plus')) return 'vendor_elementplus'
            if (id.includes('roslib')) return 'vendor_roslib'
            if (id.includes('three')) return 'vendor_three'
            return 'vendor'
          }
        },
      },
    },
  },
  css: {
    preprocessorOptions: {
      scss: {
        additionalData: `@use "@/styles/variables" as *;`,
      },
    },
  },
})
