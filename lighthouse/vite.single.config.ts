import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

/* 打包成一个独立的 HTML 文件，方便直接发给别人双击试玩 */
export default defineConfig({
  base: './',
  plugins: [viteSingleFile()],
  build: { outDir: 'dist-single', chunkSizeWarningLimit: 4000 }
});
