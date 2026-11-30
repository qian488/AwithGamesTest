# 原型迭代系统 · 标准（FRAMEWORK）

这个目录是 AwithGames 的**高质量原型沉淀区**，与 `public/samples/` 里那 119 个量产小游戏分开。量产游戏的问题是：质量参差、没有迭代过程、描述与玩法脱节。本目录用一套**有依据（非拍脑袋）**的文档与验证方法，解决"沉淀"——每个进来的游戏都带可追溯的设计、迭代与试玩记录。

本文是整个 `prototypes/` 工作区的标准，下面的结论来自对行业资料的检索（见文末参考），不是个人经验。

---

## 0. 工作流总览（谁做什么）

```
AI 产出 → 你验收
 ├─ DESIGN.md    策划案（定位/支柱/非目标/核心循环/机制/原型计划）
 ├─ <game>.html  可玩原型（自带无头试玩钩子）
 ├─ PLAYTEST.md  试玩方法与结果（无浏览器也能验证）
 ├─ ITERATE.md   版本迭代记录（改了什么/为什么/指标/下一步）
 └─ PRODUCT.md   商业化指标 + 上线埋点 + 项目管理排期
你只负责：试玩看手感、判断值不值得产品化、审策划案质量。
```

> **原型层 vs V1 层（重要）**：本文的文档与无头钩子标准认证的是**原型层**（"机制成立、可自动验证、不崩"），**不是 V1 质量**。流水线产出的"有钩子、有文档"的原型只是机制证明，不等于可上线游戏；V1 还需独立的"加深 + 打磨 + 迭代"关（见 `README.md` 两层质量模型）。猫鱼（catfish，V1 锚点）不满足本层钩子标准属正常，不视为缺陷、也不强行 retro 补钩子。

---

## 1. 设计文档标准（GDD）

### 1.1 早期原型用 One-page GDD（重点）
行业共识（Stone Librande 法，被多数现代 GDD 指南采纳）：**原型阶段只写一页**，包含：

- **一句话定位（High Concept / Elevator Pitch）**：两句话讲清"这是什么、为什么有人玩"。讲不清就说明概念还模糊。
- **设计支柱（Design Pillars，2–4 条）**：玩家必须体验到的几件事。支柱是**决策过滤器**——每个功能、每个数值都必须服务于至少一条支柱；同时写清**非目标（Non-goals）**，即你**刻意不做**的事，用来防范围蔓延。
- **核心循环（Core Gameplay Loop）**：玩家每 30 秒重复的动作链（动作→奖励→进度→回到动作）。**如果核心循环在纸面上不好玩，再多内容也救不回来**——这是最先要验证的东西。
- **原型计划与验证问题（Prototype Plan & Validation Question）**：最小可玩切片 = 一张图 + 一种机制 + 一个胜负条件 + 一个要回答的问题。例如"玩家不看教程能否理解供能机制？"

### 1.2 需要时再长成完整 GDD（12 节）
当项目要回答更多问题（美术方向、关卡结构、技术风险等）时，从一页长成 5–15 页的"活的 GDD"，标准 12 节：
1. 一句话定位　2. 设计支柱 + 非目标　3. 目标受众与平台　4. 核心循环
5. 机制与系统（含边界情况）　6. 叙事与世界　7. 美术与音频方向（贴参考图而非写长文）
8. UI/UX　9. 关卡/内容结构　10. 技术要求与风险　11. 生产与上线路线　12. 原型计划与验证标准

### 1.3 铁律
- **游戏本身才是真相，原型胜过文档**（GDD 与实机冲突时，以实机为准）。
- 文档是给人看的：假设读者是项目内同事（私域语境），可省基础术语解释，但逻辑要闭合。
- 先写 DESIGN 再写代码，避免"写完才发现方向不对"。
- AI 辅助团队里，一份好的 GDD（含相机、机制、约束、成功标准）能显著提升原型 prompt 质量。

---

## 2. 试玩与迭代标准（Playtest & Iterate）

### 2.1 量化指标（早期就必须采集，不只问"好不好玩"）
| 指标 | 含义 |
|---|---|
| Time to First Core Action | 玩家多久开始核心操作 |
| Completion Rate | 完成核心循环/通关的比例 |
| Frustration Points | 玩家反复失败或卡住的位置 |
| Average Session Length | 自然游玩时长 |
| Replay Behavior | 失败后是否想立刻重来 |

### 2.2 试玩评估三色灯
| 维度 | 🟢 继续迭代 | 🟡 转向(Pivot) | 🔴 砍掉(Kill) |
|---|---|---|---|
| 玩家参与 | 自然重玩多次 | 玩一次就走 | 没通关就退出 |
| 核心机制趣味 | 即使没打磨也上头 | 偶有亮点但不稳 | 枯燥/困惑 |
| 技术可行 | 在预算内 | 需优化 | 当前资源做不到 |
| 范围可行 | 排期可达 | 需大幅裁剪 | 超预算 3 倍+ |
| 差异化 | 明确独特价值 | 有少量亮点 | 与现有游戏雷同 |

### 2.3 三个迭代结局
每次试玩后只有三种选择：**迭代（Iterate）** / **转向（Pivot）** / **砍掉（Kill）**。最难的是 Kill——靠数据而非沉没成本做决定。

### 2.4 试玩纪律
- 一次试玩**最多改 3 个显著变量**，否则无法归因。
- 重大改动后**换新手试玩**（老玩家已学会，不再代表新用户）。
- **不许只写"优化了体验"**——每个版本必须写"为什么改"和"怎么验证"。
- 反馈要解读底层原因："太难"可能是机制不清/教学差/敌人不公平；"无聊"是节奏/多样性/目标感问题。

---

## 3. 商业化与项目管理指标（PRODUCT）

### 3.1 早期北极星/护栏指标（KPI）
- **参与度**：会话时长、游玩频次、核心机制交互率。
- **留存**：D1 / D3 / D7（早期最关键的"粘性"信号）。
- **核心循环完成率**：能否顺畅走完一局。
- **功能使用率**：哪些系统被用、哪些被忽略。
- **玩家反馈分**：结构化评分（乐趣/清晰度/推荐意愿）。

### 3.2 埋点原则
指标必须**锚定设计目标**，不是 universal 的。先写清"成功长什么样、失败长什么样"，再决定采什么事件。常见事件：波次开始/结束、核心放置、合成、技能释放、反应堆受损、失败波次、会话时长。

### 3.3 项目管理排期（若决定产品化）
- 用**里程碑 + 范围边界**管理：原型验证 → 垂直切片(10–15 分钟可玩切片) → 完整生产。
- 每个里程碑带"成功标准"和"Go / No-Go"判定，到阈值就停，不追求完美。
- 优先级矩阵：高频且高严重 → 上线前必修；低频低严重 →  backlog。

---

## 4. 无浏览器怎么验证实机（Headless Playtest）

这是本系统解决"AI 没有浏览器也能验证游戏"的方法，依据 Playwright 社区与游戏自动化实践：

### 4.1 两条路（已落地第一条，第二条为升级）
1. **纯 Node 无头试玩台（已实现，`_harness/headless.js`）**：用 `vm` + DOM/Canvas 桩在 Node 里**运行同一份游戏脚本**（渲染全部 no-op），通过游戏暴露的钩子驱动一个 bot 对局。不需要下载任何浏览器，稳定可复现。
2. **Playwright 无头 Chromium（升级路径）**：真实加载 canvas、模拟输入、截屏、抓 console 错误，还能"看像素玩"。需要安装 chromium（较重，受网络限制）。

### 4.2 游戏需暴露的钩子（已写入 nova-defense.html）
- `window.Nova`：暴露 `init / startWave / placeCoreAt / unlockAt / step` 与只读 `state / combat`。
- `window.render_game_to_text()`：返回当前状态的 JSON（供"不看画面也能玩/断言"）。
- `window.advanceTime(ms)`：确定性步进，让测试按固定步长推进帧。
- 把渲染从 `loop` 拆成纯逻辑 `step(dt)`（无渲染、可被驱动）。

### 4.3 试玩台能证明什么 / 不能证明什么
- **能证明**：脚本加载无运行时错误（崩溃检测）；核心循环可完整跑通（能赢/能输）；难度数值是否失衡（每波 reactor 残血、经济消耗）；最优 vs 粗糙玩法的胜率梯度。
- **不能证明**："好不好玩"（趣味是主观的，只能你验收）；画面观感（需 Playwright 截屏或你实机看）。

### 4.4 运行
```
# 通用台（新原型统一接这个）：按策略调 autoPlay 跑完整一局，对比技巧梯度
node prototypes/_harness/generic.js <slug> 8 pro,naive
# 专用台（兼容已完成的原型）
node prototypes/_harness/headless.js nova-defense 8 both     # Nova：贪婪 vs 粗糙
```
通用台输出 JSON 到 `prototypes/_harness/last_generic.json`；`headless.js` 专用台写到 `last_run.json`。

### 4.5 通用台要求游戏暴露的标准接口（window.Game）
为让"通用化"成立，每个新原型在 `<script>` 末尾暴露：
- `meta`：`{ slug, title, category, mechanic }`
- `init()`：重置一局（无渲染）
- `state()`：返回当前只读状态
- `step(dt)`：推进一帧纯逻辑（无渲染）
- `botPlan(strategy)`：返回下一步动作（如 `{angle,power}` / `{kind,...}`），无动作返回 null
- `applyAction(a)`：执行一个动作
- `autoPlay(strategy, maxFrames)`：跑完整一局，返回 `{ win, crash, score, stages, reason, trace, detail }`
- `renderText()`：返回状态 JSON 字符串

试玩台只负责"加载→调 autoPlay N 局→聚合"，具体怎么玩由各游戏自实现，保证**机制无关、可复用**。

---

## 5. 目录约定
```
prototypes/
  README.md        本目录说明（指向本标准）
  FRAMEWORK.md     本标准（设计/试玩/商业化/无头验证）
  <game-slug>/
    <game-slug>.html  # 可玩最终版（自包含单文件，零外部依赖，含试玩钩子）
    DESIGN.md          # 策划案（§1 标准）
    ITERATE.md         # 迭代记录（§2 标准）
    PLAYTEST.md        # 试玩方法与结果（§4 标准）
    PRODUCT.md         # 商业化 + 排期（§3 标准）
```
本目录**不参与**游戏门户的自动构建，是独立的设计沙盒。

---

## 参考来源（检索所得，非个人经验）
- How to Write a GDD (Featurebase) — 支柱/核心循环/一页 vs 完整 GDD
- Game Design Document Guide (Seele AI) — 12 节模板、原型计划与验证问题、AI 辅助
- One-Page GDD (Indie Game Academy / Ziva) — 五段式、Non-goals 防范围蔓延
- Game Prototyping: Playtest Metrics & Iterate/Pivot/Kill (Generalist Programmer)
- Playtesting frameworks & KPI stack (skilldb / Wayline / boardgames.news) — 量化指标、三色灯、设计锚定指标
- Playwright HTML5 游戏自动化测试 (CSDN / Qumge / agentskills) — `render_game_to_text` / `advanceTime` 钩子、无头 Chromium 实机验证
