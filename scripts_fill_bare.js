// Give the last 6 bare-template games specific, code-verified mechanic rules
// (read from public/samples/*.html) and confirm 0 bare templates remain.

const fs = require("fs");
const path = require("path");
const ROOT = "D:/projects/4399like";
const INTROS = path.join(ROOT, "data/game_intros.json");

const SPECIFIC = {
  // 方向键/滑动 in controls; random maze, reach bottom-right green exit
  "maze": "用方向键或滑动在迷宫中寻路，到达右下角的绿色出口即过关。",
  // click 3+ connected same-color hexagons, timed, score+levels
  "hexa": "点击 3 个以上相连的同色六角块即可消除，在限时内尽量拿高分。",
  // click 2+ connected same-color cells, limited moves, clear board to advance
  "squish": "点击两个及以上相连的同色方块消除，在限定的步数内清空棋盘过关。",
  // click 2+ connected same-color hexagons, refill, score-based (no timer)
  "hexpuzzle": "点击 2 个以上相连的同色六边形即可消除并补充新块，尽量拿高分。",
  // click empty plot to plant, click ripe crop to harvest, 60s timer
  "happyfarm": "点击空地播种，等作物成熟后点击收获，在限时内尽量多收成。",
  // mouse-move to dodge/aim, auto-fire at nearest robot, clear screen to advance
  "berzerk": "移动鼠标操控角色走位，自动朝最近的机器人开火，消灭全屏机器人即可过关，小心别撞上它们。",
};

const BASE = new Set([
  "跟着画面提示操作，在限定时间内尽可能刷新高分或完成任务即可。",
  "操控角色应对不断刷新的挑战，活得越久、得分越高。",
  "观察局面、理清规律，用最少的步数达成通关条件。",
  "按对应棋牌规则走子或出牌，战胜对手、凑成牌型即获胜。",
  "根据提示拼写或找出正确单词，完成关卡目标。",
  "操控你的选手完成比赛动作，抢分或率先到达终点即胜。",
  "躲避敌方攻击、把握出击时机，在险境中生存并拿高分。",
  "合理调配资源与单位，制定策略击败对手或达成目标。",
  "遵循桌游规则行动，率先达成胜利条件即为赢家。",
  "按照游戏内的指引操作，达成目标即可。",
]);

const intros = JSON.parse(fs.readFileSync(INTROS, "utf8"));
let filled = 0;
for (const slug of Object.keys(SPECIFIC)) {
  if (!intros[slug]) continue;
  intros[slug].rules = SPECIFIC[slug];
  filled++;
}

// consistency guard + residual-bare count
function hasKb(c){return /方向键|WASD|键盘|输入|字母|数字|打字/.test(c);}
function hasClick(c){return /点击|鼠标|瞄准|触屏|滑动|拖动/.test(c);}
function ruleKb(r){return /方向键|WASD|键盘|打字/.test(r);}
function ruleClick(r){return /点击|鼠标|瞄准|拖动|滑动/.test(r);}
const issues=[]; let stillBase=0; const stillList=[];
for (const slug of Object.keys(intros)){
  const r=intros[slug].rules, c=intros[slug].controls||"";
  if(BASE.has(r)){stillBase++;stillList.push(slug);}
  const is=[];
  if(ruleKb(r)&&!hasKb(c))is.push("rule-claims-keyboard");
  if(ruleClick(r)&&!hasClick(c))is.push("rule-claims-click");
  if(is.length)issues.push(`${slug}: ${is.join(", ")} (controls="${c}")`);
}

fs.writeFileSync(INTROS, JSON.stringify(intros, null, 2), "utf8");
console.log(`filled=${filled} stillBase=${stillBase} ${stillList.join(",")}`);
console.log(`consistency issues: ${issues.length}`);
if(issues.length)console.log(issues.join("\n"));
