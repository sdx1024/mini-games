# 网页小游戏

用 DeepSeek API 生成单文件 HTML 小游戏，再由 Claude 审核、测试、修复。所有游戏都是单个 HTML 文件，不依赖任何外部资源，手机和电脑浏览器都能玩。

## 游戏

| 文件 | 说明 |
|---|---|
| `games/lighthouse.html` | **灯塔守望**：原创卡通塔防第一关。卫兵挡路、可操控的灯塔守望人、三种可升级的塔，6 波敌人加 Boss。当前主要在打磨这一款。 |
| `games/tower-defense.html` | **小小塔防**：赛博风迷宫塔防，7 种塔、科技树、3 张战役地图。 |

## 工具

- `ds-game.ps1`：调用 DeepSeek 生成或修改游戏。需要先设置环境变量 `DEEPSEEK_API_KEY`（Key 不在仓库里）。
  - 新建：`.\ds-game.ps1 -Prompt (Get-Content -Raw -Encoding UTF8 prompts\lighthouse.txt) -Out games\lighthouse.html`
  - 修改：`.\ds-game.ps1 -Base games\lighthouse.html -Prompt "修改要求" -Out games\lighthouse.html`
  - 默认模型 `deepseek-flash`（DeepSeek-V4.1-Flash）。它会先推理，推理也占输出额度，大游戏要用 `-MaxTokens 150000` 以上。
- `serve.ps1`：本机静态服务器，`http://localhost:8765/<文件名>` 打开 `games/` 里的游戏，用于发布前试玩测试。
- `prompts/`：生成每个游戏时交给 DeepSeek 的完整设计需求。

## 测试注意

- 浏览器标签页被切到后台时，游戏会自动暂停，画面也会停止刷新。这是正常行为，不是 bug。
