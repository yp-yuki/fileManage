import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { nodePolyfills } from 'vite-plugin-node-polyfills'

export default defineConfig({
  plugins: [
    react(),
    nodePolyfills({
      // 指定需要 polyfill 的模块
      include: [
        'events',
        'util',
        'stream',
        'buffer',
        'process'
      ],
      // 确保 global 被定义
      globals: {
        global: true,
        Buffer: true,
        process: true,
      },
      // 对于某些库可能需要 protocol imports
      protocolImports: true,
    })
  ],
  resolve: {
    alias: {
      '@': '/src',
      // 明确指定各个模块的别名
      events: 'events',
      util: 'util',
      stream: 'stream-browserify',
      buffer: 'buffer',
      process: 'process/browser'
    }
  },
  define: {
    // 定义全局变量
    global: 'globalThis',
    'process.env': {},
    'process.platform': '"browser"',
    'process.version': '"v16.0.0"',
  },
  optimizeDeps: {
    include: [
      'events',
      'util',
      'stream-browserify',
      'buffer',
      'process'
    ]
  }
})