// Generate baseline game intros (background / rules / controls) for every game.
// Output: data/game_intros.json  { "<slug>": { background, rules, controls } }
// Controls are auto-detected from each game's inline <script>.

const fs = require("fs");
const path = require("path");

const ROOT = "D:/projects/4399like";
const SAMPLES = path.join(ROOT, "public/samples");
const OUT = path.join(ROOT, "data/game_intros.json");

const gj = JSON.parse(fs.readFileSync(path.join(ROOT, "data/games.json"), "utf8"));
const games = Array.isArray(gj) ? gj : gj.games || [];

// ---- category templates -------------------------------------------------
const CAT = {
  休闲: {
    bg: (t) => `《${t}》是一款轻松休闲的小游戏，适合碎片时间随手来一局。`,
    rules: () => "跟着画面提示操作，在限定时间内尽可能刷新高分或完成任务即可。",
  },
  街机: {
    bg: (t) => `《${t}》是节奏紧凑的街机风格小游戏，主打反应与操作的爽快感。`,
    rules: () => "操控角色应对不断刷新的挑战，活得越久、得分越高。",
  },
  益智: {
    bg: (t) => `《${t}》是一道烧脑的益智谜题，需要你动脑规划每一步。`,
    rules: () => "观察局面、理清规律，用最少的步数达成通关条件。",
  },
  棋牌: {
    bg: (t) => `《${t}》是经典棋牌玩法，规则清晰、老少皆宜。`,
    rules: () => "按对应棋牌规则走子或出牌，战胜对手、凑成牌型即获胜。",
  },
  文字: {
    bg: (t) => `《${t}》是一款文字类小游戏，拼词与词汇量是关键。`,
    rules: () => "根据提示拼写或找出正确单词，完成关卡目标。",
  },
  体育: {
    bg: (t) => `《${t}》把你带进运动场，复刻真实体育项目的紧张感。`,
    rules: () => "操控你的选手完成比赛动作，抢分或率先到达终点即胜。",
  },
  动作: {
    bg: (t) => `《${t}》是硬核动作小游戏，手速与走位决定生死。`,
    rules: () => "躲避敌方攻击、把握出击时机，在险境中生存并拿高分。",
  },
  策略: {
    bg: (t) => `《${t}》需要你运筹帷幄，每一步决策都影响胜负走向。`,
    rules: () => "合理调配资源与单位，制定策略击败对手或达成目标。",
  },
  桌游: {
    bg: (t) => `《${t}》把桌游搬到线上，和电脑 AI 一较高下。`,
    rules: () => "遵循桌游规则行动，率先达成胜利条件即为赢家。",
  },
};
const DEFAULT_CAT = {
  bg: (t) => `《${t}》是一款在线小游戏，打开即玩。`,
  rules: () => "按照游戏内的指引操作，达成目标即可。",
};

// ---- genre-specific rule hints (keyword -> hint sentence) ----------------
// IMPORTANT: match on the human title only (not code) to avoid substring
// false-positives like "eat" in "create", "car" in "scare", "pac" in "impact".
// English tokens use word boundaries.
const GENRE = [
  [/贪吃蛇|\bsnake\b/i, "操控蛇不断吃食物变长，注意别撞墙或咬到自己。"],
  [/俄罗斯|tetris|方块/i, "移动并旋转下落的方块，填满整行即可消除得分。"],
  [/2048|合并|\bmerge\b/i, "滑动合并相同数字，一步步凑出更大的方块。"],
  [/麻将/i, "摸牌打牌，凑成指定牌型即可胡牌。"],
  [/象棋|围棋|五子|gomoku|reversi|国际象棋|跳棋|军棋/i, "按棋子走法规律移动，将死或围困对手即获胜。"],
  [/飞机|射击|弹幕|galaga|大蜜蜂|太空|战机/i, "移动并射击敌人，同时注意躲开来袭的弹幕。"],
  [/跑酷|runner|跳跃|\bjump\b|忍者|跨栏/i, "角色自动向前，跳跃或变向躲开沿途障碍。"],
  [/消除|三消|\bmatch3?\b/i, "交换相邻元素，凑齐三个及以上同色即可消除。"],
  [/记忆|翻牌|配对|\bpair\b/i, "记住卡片位置，成对翻出相同的图案。"],
  [/拼图|\bjigsaw\b|\bpuzzle\b/i, "把零散的碎片拼回完整图案。"],
  [/赛车|摩托|自行车|\bmoto\b|\brace\b|\bcar\b/i, "控制好车速与走线，第一个冲线或跑出最好成绩。"],
  [/餐厅|咖啡|烘焙|cafe|bakery|厨房|烹饪|做饭|厨师/i, "按订单在限时内完成制作与出餐。"],
  [/钓鱼|\bfish\b/i, "把握起竿时机，钓起尽可能多的鱼。"],
  [/农场|\bfarm\b|种植|花园|gardening/i, "照料作物与动物，收获并经营你的小农场。"],
  [/塔防|\btower\b|defen/i, "建造防御塔，阻止敌人抵达终点。"],
  [/吃豆|\bpac\b/i, "吞食场景中的道具，同时避开追捕者。"],
];

// ---- control detection --------------------------------------------------
function detectControls(code) {
  const flags = { arrows: false, wasd: false, space: false, click: false, move: false, touch: false };

  if (/Arrow(Up|Down|Left|Right)/.test(code)) flags.arrows = true;
  if (/\bKey[WASD]\b/.test(code) || /(?:key|code)\s*[=:]\s*['"](?:[wasd])['"]/.test(code) || /toLowerCase\(\)\s*[=:]\s*['"](?:w|a|s|d)['"]/.test(code)) flags.wasd = true;
  if (/(?:key|code)\s*[=:]\s*['"](?:Space| )['"]/.test(code) || /keyCode\s*[=:]\s*32/.test(code) || /\bSpace\b/.test(code)) flags.space = true;
  if (/pointerdown|mousedown|addEventListener\(\s*['"]click['"]|onclick|['"]click['"]/.test(code)) flags.click = true;
  if (/pointermove|mousemove/.test(code)) flags.move = true;
  if (/touchstart|touchmove|\btouch\b/.test(code)) flags.touch = true;

  const parts = [];
  const moveKeys = [];
  if (flags.arrows) moveKeys.push("键盘方向键");
  if (flags.wasd) moveKeys.push("WASD");
  if (moveKeys.length) parts.push(`用${moveKeys.join("或")}控制移动`);
  if (flags.space) parts.push("空格键确认或跳跃");
  if (flags.click && flags.move) parts.push("移动鼠标瞄准、点击操作");
  else if (flags.click) parts.push("鼠标点击进行操作");
  else if (flags.move) parts.push("移动鼠标进行操作");
  if (flags.touch) parts.push("也支持触屏点击或滑动");

  if (parts.length === 0) return "鼠标点击或触屏点按即可操作。";
  return parts.join("，") + "。";
}

// ---- per-game generation ------------------------------------------------
const out = {};
let ok = 0, fail = 0;

for (const g of games) {
  const slug = g.slug;
  const title = g.title || slug;
  const cat = g.category || "";
  try {
    // resolve file from game_url
    let file = path.join(SAMPLES, slug + ".html");
    if (g.game_url) {
      const fn = String(g.game_url).replace(/^\/samples\//, "");
      const cand = path.join(SAMPLES, fn);
      if (fs.existsSync(cand)) file = cand;
    }
    const html = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
    const code = html;

    const tpl = CAT[cat] || DEFAULT_CAT;
    let background = tpl.bg(title);
    let rules = tpl.rules();

    // genre hint (title-only, safe)
    const hint = GENRE.find(([re]) => re.test(title));
    if (hint) rules += hint[1];

    const controls = detectControls(code);

    out[slug] = { background, rules, controls };
    ok++;
  } catch (e) {
    out[slug] = {
      background: (CAT[cat] || DEFAULT_CAT).bg(title),
      rules: (CAT[cat] || DEFAULT_CAT).rules(),
      controls: "鼠标点击或触屏点按即可操作。",
    };
    fail++;
  }
}

fs.writeFileSync(OUT, JSON.stringify(out, null, 2), "utf8");
console.log(`generated intros: ${ok} ok, ${fail} fallback, total ${Object.keys(out).length} -> ${OUT}`);
