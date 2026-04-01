# 找熊猫 (Find Panda)

一个基于 Cocos Creator 4 的益智解谜游戏。

## 游戏规则

- 在网格中放置熊猫，使每根竹子恰好与一只熊猫正交相邻
- 每只熊猫恰好对应一根竹子
- 熊猫之间不能相邻（包括对角线方向）
- 每行每列的熊猫数量必须与提示数字一致

## 特性

- 12 个精心设计的关卡（5x5 到 8x8）
- 点击切换格子状态（空地 → 草地 → 熊猫）
- 拖拽快速标记草地
- 所有关卡均通过算法验证，保证唯一解

## 开发

使用 Cocos Creator 4 CLI 构建：

```bash
cocos build --project . --platform web-mobile
```

关卡生成工具：

```bash
node tools/generate-levels.js
```
