import { defineConfig } from 'vite';

// 相对基址：产物可直接部署到 GitHub Pages 的项目子路径，
// 也可放在任意静态目录里打开，不必改配置。
export default defineConfig({
  base: './',
  build: {
    target: 'es2020',
    assetsInlineLimit: 0,
  },
});
