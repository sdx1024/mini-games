# 灯塔守望

原创卡通塔防游戏（8 关战役、科技树、彩蛋），主项目在 `lighthouse/` 目录（Vite + TypeScript + Phaser 3）。运行方法、目录结构、换素材的方法都在 [lighthouse/README.md](lighthouse/README.md)。

```bash
cd lighthouse
npm install
npm run dev
```

## 其他文件

| 文件 | 说明 |
|---|---|
| `games/lighthouse.html` | 旧的单文件版本（只有 1 关），保留作对照，以后不再更新 |
| `ds-game.ps1` | 调用 DeepSeek 生成或修改单文件游戏的脚本，需要环境变量 `DEEPSEEK_API_KEY` |
| `serve.ps1` | 本机静态服务器，用来打开 `games/` 里的单文件版本 |
| `prompts/lighthouse.txt` | 最初交给 DeepSeek 的设计需求（第一版，6 波） |
