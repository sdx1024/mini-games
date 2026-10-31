import { defineConfig, type Plugin } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/* 把音频（只取 m4a，各浏览器都能播）和界面图片转成 data: 地址，写进页面开头，
   这样单个 HTML 文件双击就能听到真实音效、看到完整界面 */
function inlineAssets(): Plugin {
  const pub = join(__dirname, 'public');
  const pick: [string, string, string][] = [
    ['audio/sfx', '.m4a', 'audio/mp4'],
    ['audio/music', '.m4a', 'audio/mp4'],
    ['ui/ravenmore', '.png', 'image/png'],
    ['art/craftpix', '.png', 'image/png']
  ];
  return {
    name: 'inline-assets',
    transformIndexHtml(html) {
      const map: Record<string, string> = {};
      for (const [dir, ext, mime] of pick) {
        for (const f of readdirSync(join(pub, dir))) {
          if (!f.endsWith(ext)) continue;
          map[dir + '/' + f] = 'data:' + mime + ';base64,' + readFileSync(join(pub, dir, f)).toString('base64');
        }
      }
      return html.replace('<head>', '<head><script>window.__INLINE_ASSETS=' + JSON.stringify(map) + '</script>');
    }
  };
}

/* 打包成一个独立的 HTML 文件，方便直接发给别人双击试玩 */
export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [inlineAssets(), viteSingleFile()],
  build: { outDir: 'dist-single', chunkSizeWarningLimit: 4000 }
});
