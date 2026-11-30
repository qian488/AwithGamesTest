// Fix regression: scripts_deepen_rules.js's fallback stripped the genre-specific
// rules from games that were NOT in SPECIFIC (snake/tetris/2048/match3/gomoku/
// shooter/pacman/towerdefense/mahjong/race...). This restores those to their
// previously-specific (OLD) text and keeps every genuine improvement intact.
//
// Strategy: for each slug, final rule = RESTORE[slug] (if it was regressed)
//            otherwise keep the current rule in game_intros.json (which already
//            holds the improved/unchanged specific text). Controls untouched.

const fs = require("fs");
const path = require("path");

const ROOT = "D:/projects/4399like";
const INTROS = path.join(ROOT, "data/game_intros.json");
const REPORT = path.join(ROOT, "intros_deepen.txt");
const FIXREPORT = path.join(ROOT, "intros_fix.txt");

const intros = JSON.parse(fs.readFileSync(INTROS, "utf8"));

// The 9 bare category templates that count as "not specific".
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
  "按照游戏内的指引操作，达成目标即可。", // DEFAULT
]);

// --- parse the diff report to find regressed slugs (OLD specific -> NEW base)
const lines = fs.readFileSync(REPORT, "utf8").split(/\r?\n/);
const RESTORE = {};
for (let i = 0; i < lines.length; i++) {
  const m = lines[i].match(/^• (\S+) \[/);
  if (!m) continue;
  const slug = m[1];
  const nxt = (lines[i + 1] || "").trim();
  const mm = nxt.match(/^规则:\s*(.*?)\s*->\s*(.*?)\s*$/);
  if (!mm) continue;
  const oldR = mm[1].trim();
  const newR = mm[2].trim();
  // regressed: NEW is a bare template, OLD is specific
  if (BASE.has(newR) && !BASE.has(oldR)) {
    RESTORE[slug] = oldR;
  }
}

// --- apply: RESTORE wins for regressed; otherwise keep current (specific) rule
const out = {};
let restored = 0, kept = 0, stillBase = 0;
const stillBaseList = [];
for (const slug of Object.keys(intros)) {
  const prev = intros[slug];
  const cur = prev.rules || "";
  const fixed = RESTORE[slug] || cur;
  if (RESTORE[slug]) restored++;
  else kept++;
  if (BASE.has(fixed)) { stillBase++; stillBaseList.push(slug); }
  out[slug] = {
    background: prev.background || "",
    rules: fixed,
    controls: prev.controls || "",
  };
}

// --- consistency guard: rule input-verbs vs verified controls ------------
function hasKb(c) { return /方向键|WASD|键盘|输入|字母|数字|打字/.test(c); }
function hasClick(c) { return /点击|鼠标|瞄准|触屏|滑动|拖动/.test(c); }
function ruleKb(r) { return /方向键|WASD|键盘|打字/.test(r); }
function ruleClick(r) { return /点击|鼠标|瞄准|拖动|滑动/.test(r); }
const consistencyIssues = [];
for (const slug of Object.keys(out)) {
  const r = out[slug].rules;
  const c = out[slug].controls;
  const issues = [];
  if (ruleKb(r) && !hasKb(c)) issues.push("rule-claims-keyboard");
  if (ruleClick(r) && !hasClick(c)) issues.push("rule-claims-click");
  if (issues.length) consistencyIssues.push(`${slug}: ${issues.join(", ")} (controls="${c}")`);
}

fs.writeFileSync(INTROS, JSON.stringify(out, null, 2), "utf8");

const fixLines = [];
fixLines.push(`=== 回归修复（恢复被误删的具体机制规则）===`);
fixLines.push(`恢复 ${restored} 个 | 保留现状 ${kept} 个 | 仍为裸模板 ${stillBase} 个`);
fixLines.push("");
for (const slug of Object.keys(RESTORE)) {
  fixLines.push(`• ${slug}`);
  fixLines.push(`    恢复: ${RESTORE[slug]}`);
}
fixLines.push("");
fixLines.push(`=== 残留裸模板（无具体机制可写，保持分类模板）===`);
fixLines.push(stillBaseList.length ? stillBaseList.join(", ") : "（无）");
fixLines.push("");
fixLines.push(`=== 一致性校验（规则输入措辞 vs 已验证操作）===`);
fixLines.push(consistencyIssues.length ? consistencyIssues.join("\n") : "无矛盾：所有规则的输入措辞均与已验证的操作一致。");

fs.writeFileSync(FIXREPORT, fixLines.join("\n"), "utf8");

console.log(`restored=${restored} kept=${kept} stillBase=${stillBase}`);
console.log(`consistency issues: ${consistencyIssues.length}`);
if (consistencyIssues.length) console.log(consistencyIssues.join("\n"));
console.log(`report -> ${FIXREPORT}`);
