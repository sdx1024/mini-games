# 灯塔守望（Phaser 3 版）

原创卡通塔防。三关战役：灯塔小路 → 渔村码头 → 礁石海湾，每关按丢失的生命评 1～3 星。星星可以在选关地图的「科技树」里换成永久加成；关卡和地图里还藏着 5 个彩蛋，找到也能得星。进度保存在浏览器本地。

## 运行

需要 Node.js 18 以上。

```bash
npm install
npm run dev
```

浏览器打开终端里显示的地址（默认 http://localhost:5173 ），手机和电脑在同一局域网时，手机也能用终端显示的局域网地址打开。

其他命令：

| 命令 | 作用 |
|---|---|
| `npm run build` | 类型检查并打包到 `dist/`，`dist/` 是纯静态网页，放到任何静态网站（如 GitHub Pages）都能玩 |
| `npm run preview` | 本地预览打包结果 |
| `npm run build:single` | 打包成一个独立的 `dist-single/index.html`，可以直接发给别人双击打开试玩 |
| `npm run balance` | 不开画面，用 6 种打法自动打完每一关，输出胜负和剩余生命，用来调难度。`npm run balance 2` 只跑第 2 关，`npm run balance 3 all` 表示科技全满 |

如果某台设备不支持 WebGL，在网址后面加 `?canvas` 改用 Canvas 方式渲染。

## 目录结构

| 路径 | 内容 |
|---|---|
| `src/data/units.ts` | 塔和敌人的数值 |
| `src/data/levels.ts` | 关卡：道路、石台、波次、地图装饰 |
| `src/data/tech.ts` | 科技树：5 条分支 × 3 级，花星星购买的永久加成 |
| `src/data/eggs.ts` | 彩蛋列表（第一次发现奖励 1 颗科技星） |
| `src/sim/` | 玩法逻辑（不依赖画面，可以在 Node 里运行） |
| `src/scenes/` | 画面：启动、标题、选关地图、战斗 |
| `src/art/` | 程序画的占位美术，以及素材清单加载 |
| `src/audio/sfx.ts` | 合成音效和背景音乐 |
| `public/assets/` | 放真实素材的位置，替换方法见 `public/assets/README.md` |
| `public/audio/` | 音效和背景音乐（ogg + m4a 两种格式，浏览器自动选） |
| `public/ui/ravenmore/` | Ravenmore 界面素材（面板、羊皮纸、横幅、血条） |
| `CREDITS.md` | 第三方素材的作者和协议，游戏标题页「鸣谢」里也能看到 |
| `tools/` | 平衡测试、关卡几何检查脚本 |

## 第三方素材

音效、音乐和部分界面素材来自 OpenGameArt.org，全部可以免费商用，其中 CC-BY 协议的需要署名，名单见 [CREDITS.md](CREDITS.md)。以后加新素材时，记得同时更新 `CREDITS.md` 和 `src/data/credits.ts`。

`npm run build:single` 会把音效、音乐（m4a 格式）和界面图片一起内嵌进单个 HTML 文件（约 6MB），双击就能完整体验。

## 换成真实美术素材

所有角色、塔、地图目前都是代码画的占位图。把素材图片放进 `public/assets/`，在 `manifest.json` 里登记对应名字，启动时自动替换，不用改代码。详见 `public/assets/README.md`。
