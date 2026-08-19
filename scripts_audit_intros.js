// Audit + fix game intros against the ACTUAL game code (2nd pass, safe).
// - Controls: re-detected from real gameplay input (keyboard / mouse-aim /
//   click / touch), excluding the #start button and token noise (e.g. a
//   keydown that only pauses/restarts is NOT "keyboard control").
// - Rules: category template + a genre hint identified from the (curated)
//   title, gated by a SAFE code signature that avoids try/catch / check*
//   false positives.
// Output: updated data/game_intros.json + intros_audit.txt (per-game diff).

const fs = require("fs");
const path = require("path");

const ROOT = "D:/projects/4399like";
const SAMPLES = path.join(ROOT, "public/samples");
const GAMES_JSON = path.join(ROOT, "data/games.json");
const INTROS = path.join(ROOT, "data/game_intros.json");
const REPORT = path.join(ROOT, "intros_audit.txt");

const gj = JSON.parse(fs.readFileSync(GAMES_JSON, "utf8"));
const games = Array.isArray(gj) ? gj : gj.games || [];
const intros = JSON.parse(fs.readFileSync(INTROS, "utf8")); // current (pre-fix) values

const START_TARGETS = new Set([
  "startBtn", "start", "play", "playBtn", "btn", "restart", "restartBtn",
  "again", "againBtn", "begin", "beginBtn", "go", "goBtn", "menuBtn", "menu",
]);
const CLICK_TYPES = new Set(["click", "pointerdown", "mousedown", "touchstart", "touchmove"]);

function getListeners(text) {
  const out = [];
  // identifier target:  el.addEventListener('x', ...)
  const re1 = /([A-Za-z_$][\w$]*|document|window|canvas|cv|grid|board|this)\s*\.\s*addEventListener\s*\(\s*['"]([a-z]+)['"]/g;
  let m;
  while ((m = re1.exec(text))) out.push([m[1], m[2]]);
  // chained target:  getElementById('X').addEventListener('x', ...)  / querySelector('X')...
  const re1b = /(?:getElementById|querySelector)\s*\(\s*['"](#?)([A-Za-z0-9_\-]+)['"]\s*\)\s*\.\s*addEventListener\s*\(\s*['"]([a-z]+)['"]/g;
  while ((m = re1b.exec(text))) out.push([m[2], m[3]]);
  // array-element target:  cards[i].addEventListener('x', ...)
  const re1c = /([A-Za-z_$][\w$]*)\s*\[[^\]]+\]\s*\.\s*addEventListener\s*\(\s*['"]([a-z]+)['"]/g;
  while ((m = re1c.exec(text))) out.push([m[1], m[2]]);
  const re2 = /([A-Za-z_$][\w$]*|canvas|cv|document|window|grid|board)\s*\.\s*(on(click|mousedown|mousemove|pointerdown|pointermove|touchstart|touchmove|keydown))\s*=/g;
  while ((m = re2.exec(text))) out.push([m[1], m[2].slice(2)]);
  const re3 = /<[^>]+\bonclick\s*=/gi;
  let c = 0;
  while ((m = re3.exec(text))) c++;
  if (c > 0) out.push(["htmlattr", "click"]);
  return out;
}

function detectControls(code) {
  const L = getListeners(code);

  const kbd = /keydown|onkeydown/.test(code);
  const arrows = /arrow(up|down|left|right)/i.test(code);
  const wasd =
    /\bKey[WASD]\b/.test(code) ||
    /(?:e\.key|event\.key|\bk\b)\s*(?:===?|!==?)\s*['"](?:[WwAaSsDd])['"]/.test(code) ||
    /\bcase\s+['"](?:[WwAaSsDd])['"]\s*:/.test(code);
  const space =
    /(?:key|code)\s*[=:]\s*['"](?:Space| )['"]/.test(code) ||
    /keyCode\s*[=:]\s*32/.test(code) ||
    /\bSpace\b/.test(code);

  // Detect letter/digit key input (typing / word games): these read a single
  // character from e.key, or use a <input> text field for typing.
  const letterInput =
    /e\.key\.length\s*===?\s*1/.test(code) ||
    /\^\[a-zA-Z\]\$/.test(code) ||
    /ch\s*>=\s*'A'\s*&&\s*ch\s*<=\s*'Z'/.test(code) ||
    /e\.key\.toUpperCase\(\)/.test(code);
  const textInput = /<input\b/i.test(code) && /addEventListener\s*\(\s*['"](?:input|keydown)['"]/.test(code);
  const kbdMove = arrows || wasd;
  const kbdType = kbd && !kbdMove && (letterInput || textInput); // typing-style input
  // Only treat as "keyboard control" if it actually moves/acts (not just a
  // pause/restart keydown handler).
  const kbdReal = kbdMove || kbdType || (kbd && space);

  const aim = /mousemove|pointermove|onmousemove|onpointermove/.test(code);

  let gameplayClick = false;
  for (const [t, ty] of L) {
    if (!CLICK_TYPES.has(ty)) continue;
    if (t === "htmlattr") { gameplayClick = true; break; }
    if (!START_TARGETS.has(t)) { gameplayClick = true; break; }
  }
  if (!gameplayClick) {
    const anyClick = L.some(([, ty]) => CLICK_TYPES.has(ty));
    const onlyStart = L.filter(([, ty]) => CLICK_TYPES.has(ty)).every(([t]) => START_TARGETS.has(t));
    if (anyClick && !onlyStart) gameplayClick = true;
  }

  // touch input — exclude CSS "touch-action" which is not an input handler.
  const touch = /touchstart|touchmove|touchend|ontouchstart|ontouchmove|ontouchend/.test(code);

  const parts = [];
  const moveKeys = [];
  if (arrows) moveKeys.push("方向键");
  if (wasd) moveKeys.push("WASD");
  if (kbdMove) parts.push("用" + moveKeys.join("或") + "控制移动");
  if (kbdType) parts.push("使用键盘输入字母/数字进行操作");
  if (space) parts.push("空格键确认/跳跃/发射");
  if (aim && gameplayClick) parts.push("移动鼠标瞄准并点击操作");
  else if (aim) parts.push("移动鼠标进行控制");
  else if (gameplayClick) parts.push("鼠标点击进行操作");
  if (touch && !aim) parts.push("也支持触屏点按或滑动");

  if (parts.length === 0) return "鼠标点击或触屏点按即可操作。";
  return parts.join("，") + "。";
}

// Title-identified genre hints, each gated by a SAFE code signature.
// Signatures deliberately avoid try/catch ("catch(") and generic "check".
const GENRE = [
  { re: /贪吃蛇|\bsnake\b/i, hint: "操控蛇不断吃食物变长，注意别撞墙或咬到自己。", sig: /snake|food|grow|\bbody\b/i },
  { re: /俄罗斯|tetris|方块/i, hint: "移动并旋转下落的方块，填满整行即可消除得分。", sig: /tetromino|piece|rotate|block|drop|tetris/i },
  { re: /2048|合并|\bmerge\b/i, hint: "滑动合并相同数字，一步步凑出更大的方块。", sig: /2048|merge|slide|combine|tile|grid/i },
  { re: /麻将/i, hint: "摸牌打牌，凑成指定牌型即可胡牌。", sig: /mahjong|tile|meld|pong|chi|discard/i },
  { re: /象棋|围棋|五子|gomoku|reversi|国际象棋|跳棋|军棋/i, hint: "在棋盘上按各自规则落子或走子，抢先连子、围地或吃子即获胜。", sig: /king|queen|knight|bishop|rook|pawn|stone|board|piece|连五|五子/i },
  { re: /飞机|射击|弹幕|galaga|大蜜蜂|太空|战机/i, hint: "移动并射击敌人，同时注意躲开来袭的弹幕。", sig: /bullet|enemy|alien|shoot|fire|laser|missile|projectile/i },
  { re: /跑酷|runner|跳跃|\bjump\b|忍者|跨栏/i, hint: "角色自动向前，跳跃或变向躲开沿途障碍。", sig: /onGround|gravity|obstacle|jump|scroll|ground|run\b/i },
  { re: /消除|三消|\bmatch3?\b/i, hint: "交换相邻元素，凑齐三个及以上同色即可消除。", sig: /match|swap|sameColor|clear|tile|group/i },
  { re: /记忆|翻牌|配对|\bpair\b|memory/i, hint: "记住卡片位置，成对翻出相同的图案。", sig: /flip|pair|memory|reveal|card/i },
  { re: /拼图|\bjigsaw\b|\bpuzzle\b|迷宫|maze/i, hint: "把零散的碎片拼回完整图案，或走出迷宫。", sig: /piece|tile|maze|fragment|jigsaw/i },
  { re: /赛车|摩托|自行车|\bmoto\b|\brace\b|\bcar\b/i, hint: "控制好车速与走线，第一个冲线或跑出最好成绩。", sig: /car|race|speed|lap|track|moto|vehicle|bike/i },
  { re: /餐厅|咖啡|烘焙|cafe|bakery|厨房|烹饪|做饭|厨师/i, hint: "按订单在限时内完成制作与出餐。", sig: /order|serve|recipe|customer|ingredient|dish|food/i },
  { re: /钓鱼|\bfish\b/i, hint: "把握起竿时机，钓起尽可能多的鱼。", sig: /fish|rod|bait|hook|catch\b(?!\(e\))/i },
  { re: /农场|\bfarm\b|种植|花园|gardening/i, hint: "照料作物与动物，收获并经营你的小农场。", sig: /crop|plant|water|harvest|farm|garden|seed/i },
  { re: /塔防|\btower\b|defen/i, hint: "建造防御塔，阻止敌人抵达终点。", sig: /tower|defen|enemy|base|turret/i },
  { re: /吃豆|\bpac\b/i, hint: "吞食场景中的道具，同时避开追捕者。", sig: /pac|dot|ghost|pellet/i },
];

const CAT_RULE = {
  休闲: "跟着画面提示操作，在限定时间内尽可能刷新高分或完成任务即可。",
  街机: "操控角色应对不断刷新的挑战，活得越久、得分越高。",
  益智: "观察局面、理清规律，用最少的步数达成通关条件。",
  棋牌: "按对应棋牌规则走子或出牌，战胜对手、凑成牌型即获胜。",
  文字: "根据提示拼写或找出正确单词，完成关卡目标。",
  体育: "操控你的选手完成比赛动作，抢分或率先到达终点即胜。",
  动作: "躲避敌方攻击、把握出击时机，在险境中生存并拿高分。",
  策略: "合理调配资源与单位，制定策略击败对手或达成目标。",
  桌游: "遵循桌游规则行动，率先达成胜利条件即为赢家。",
};
const DEFAULT_RULE = "按照游戏内的指引操作，达成目标即可。";

function rulesFor(title, code, cat) {
  const base = CAT_RULE[cat] || DEFAULT_RULE;
  const hit = GENRE.find((g) => g.re.test(title) && g.sig.test(code));
  return hit ? base + hit.hint : base;
}

// ---- run -----------------------------------------------------------------
const out = {};
let controlsChanged = 0, rulesChanged = 0;
const lines = [];

for (const g of games) {
  const slug = g.slug;
  const cat = g.category || "";
  const title = g.title || slug;
  const prev = intros[slug] || {};
  const prevControls = prev.controls || "";
  const prevRules = prev.rules || "";

  let file = path.join(SAMPLES, slug + ".html");
  if (g.game_url) {
    const fn = String(g.game_url).replace(/^\/samples\//, "");
    const cand = path.join(SAMPLES, fn);
    if (fs.existsSync(cand)) file = cand;
  }
  const code = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";

  const newControls = detectControls(code);
  const newRules = rulesFor(title, code, cat);

  const cChanged = newControls !== prevControls;
  const rChanged = newRules !== prevRules;
  if (cChanged) controlsChanged++;
  if (rChanged) rulesChanged++;

  out[slug] = {
    background: prev.background || "",
    rules: newRules,
    controls: newControls,
  };

  if (cChanged || rChanged) {
    lines.push(`• ${slug} [${cat}]`);
    if (cChanged) lines.push(`    操作: ${prevControls}  ->  ${newControls}`);
    if (rChanged) lines.push(`    规则: ${prevRules}  ->  ${newRules}`);
  }
}

fs.writeFileSync(INTROS, JSON.stringify(out, null, 2), "utf8");
lines.unshift(`汇总: 共 ${games.length} 个 | 操作方式修正 ${controlsChanged} 个 | 规则提示修正 ${rulesChanged} 个\n`);
lines.unshift("=== 游戏简介准确性审计（基于真实代码反查，安全签名）===\n");
fs.writeFileSync(REPORT, lines.join("\n"), "utf8");

console.log(`done. controlsChanged=${controlsChanged} rulesChanged=${rulesChanged} total=${games.length}`);
console.log(`report -> ${REPORT}`);
