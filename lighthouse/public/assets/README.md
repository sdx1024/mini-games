# 素材替换说明

游戏里所有图形目前都是程序画的占位图。把真实素材图片放进这个文件夹，再在 `manifest.json` 里登记，启动游戏时就会自动替换，**不用改代码**。没登记的部分继续用占位图。

## 步骤

1. 把图片放进 `public/assets/` 下任意子文件夹，比如 `public/assets/towers/archer1.png`。
2. 打开 `manifest.json`，参照 `manifest.example.json` 的写法，按下面的名字登记。
3. 刷新游戏。

## 可以替换的名字

| 名字 | 是什么 | 图片要求 |
|---|---|---|
| `terrain_1` `terrain_2` `terrain_3` | 第 1～3 关的整张地图背景 | 竖版 720×1280 比例（建议 1440×2560）。石台、道路位置要和现在的地图一致 |
| `tower_guard_1` ~ `tower_guard_3` | 卫兵哨所 1～3 级 | 单张图 |
| `tower_harpoon_1` ~ `tower_harpoon_3` | 鱼叉弩塔 1～3 级 | 单张图 |
| `tower_firework_1` ~ `tower_firework_3` | 烟火炮台 1～3 级 | 单张图 |
| `enemy_crab` `enemy_loach` `enemy_octo` `enemy_flyer` `enemy_turtle` `enemy_boss` | 6 种敌人 | 走路动画的横排帧图（sprite sheet），角色面朝右 |
| `guard_1` ~ `guard_3` | 1～3 级卫兵 | 走路动画帧图，面朝右 |
| `hero` | 灯塔守望人 | 走路动画帧图，面朝右 |
| `projectile_bolt` `projectile_rocket` | 鱼叉、烟花炮弹 | 单张图，弹头朝右 |

## 每一项的字段

- `file`：图片路径（相对 `public/assets/`）。
- `frameWidth` / `frameHeight`：动画帧图里每一帧的宽高（像素）。单张图不用写。
- `frames`：一共几帧。
- `fps`：动画每秒几帧，默认 8。
- `anchor`：图片上哪个点对准地面位置，`[0.5, 0.9]` 表示水平居中、靠近底部。
- `scale`：缩放。地图逻辑尺寸是 720×1280，小兵大约 40 高，塔大约 120～150 高，按这个比例换算。

名字以 `_` 开头的项会被忽略，可以用来写备注。
