# Ballistic · 弹道炮击 — 试玩方法与结果（PLAYTEST）

> 遵循 `prototypes/FRAMEWORK.md` §4（无浏览器也能验证）。本作用**通用试玩台** `prototypes/_harness/generic.js`。

## 方法
游戏在 `ballistic.html` 的 `<script>` 末尾暴露标准接口 `window.Game`（`meta/init/state/step/fire/botPlan/applyAction/autoPlay/renderText`）。试玩台用 `vm` + DOM/Canvas 桩在 Node 里**运行同一份游戏脚本**（渲染全部 no-op），按策略调用 `autoPlay` 跑完整一局，采集崩溃/胜负/得分/逐发轨迹。

```bash
node prototypes/_harness/generic.js ballistic 10 pro,naive
# 输出 JSON -> prototypes/_harness/last_generic.json
```

两种策略：
- `pro`：调用游戏内置 `solveShot()` 做弹道二分求解，挑最接近中段力度的角度，并叠加 ±1.2° / ±2% 的"人类手抖"噪声——代表**会算的玩家**。
- `naive`：固定 45° / 力度 430，完全无视目标距离与风向——代表**乱打的玩家**。

## 结果（10 局/策略，本轮实测）

| 策略 | 胜率 | 崩溃 | 均分 | 死亡位置 |
|---|---|---|---|---|
| `pro`（弹道求解） | **100%** | 0 | 1260 | 无 |
| `naive`（固定乱打） | **0%** | 0 | 0 | 全部弹药耗尽（stage0） |

`pro` 的逐发剩余目标轨迹（每关目标数 3→4→5）：
```
[2,1,0,  3,2,1,0,  4,3,2,1,0]
 关卡1清   关卡2清     关卡3清 → 通关
```
`naive` 的剩余目标恒为 `[3,3,3,3,...]`，一发未中。

## 能证明 / 不能证明
- ✅ **能证明**：脚本加载无运行时错误（0 崩溃）；核心循环可完整跑通（能赢）；技巧是胜负关键（`pro` 100% vs `naive` 0%，梯度显著）；三关难度递进可被"会算的玩家"克服。
- ❌ **不能证明**："好不好玩"（趣味主观，需你实机验收）；画面观感（需 Playwright 截屏或你肉眼看）。

## 结论
机制成立、可玩、可通关、零崩溃，且**技巧梯度清晰**——满足进入下一轮"实机手感验收"的条件。下一步交给你的试玩。
