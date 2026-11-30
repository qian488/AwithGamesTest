// 批量重生成 322 款游戏的封面 SVG，使其贴合各自主题。
// 保留每款 SVG 里已有的 emoji 文本，仅替换渐变背景并加入主题母题装饰。
const fs = require("fs");
const path = require("path");

const DATA = path.join(__dirname, "data", "games.json");
const SAMPLES = path.join(__dirname, "public", "samples");

// 主题调色板：light=径向中心色, dark=边缘色, accent=装饰色
const THEMES = {
  water:  { light: "#1b6fa8", dark: "#0a2a44", accent: "#7fd4ff", motif: "waves" },
  fire:   { light: "#b5371b", dark: "#3a1208", accent: "#ff9b54", motif: "flame" },
  space:  { light: "#2a2a5e", dark: "#0a0a1f", accent: "#9aa6ff", motif: "stars" },
  animal: { light: "#2f7d4f", dark: "#10301e", accent: "#8fe0a8", motif: "leaf" },
  food:   { light: "#c85a8e", dark: "#3d1426", accent: "#ffb3d1", motif: "dots" },
  nature: { light: "#3f8f6b", dark: "#143026", accent: "#a8e6c0", motif: "leaf" },
  sports: { light: "#2f7d3a", dark: "#0f2e14", accent: "#b6f06a", motif: "field" },
  music:  { light: "#6a3fb0", dark: "#1e1140", accent: "#c9a3ff", motif: "note" },
  card:   { light: "#a83232", dark: "#3a0f0f", accent: "#ffd24a", motif: "suit" },
  word:   { light: "#3a4fb0", dark: "#11163a", accent: "#9fb0ff", motif: "abc" },
  puzzle: { light: "#2f7da8", dark: "#0f2e3a", accent: "#8fe0ff", motif: "grid" },
  battle: { light: "#7a2230", dark: "#2a0a10", accent: "#ff7a7a", motif: "slash" },
  magic:  { light: "#5a3fb0", dark: "#1a1140", accent: "#c9a3ff", motif: "sparkle" },
};

// 分类回退配色
const CATEGORY = {
  "休闲": { light: "#3a6f8f", dark: "#142a36", accent: "#8fd4ff", motif: "dots" },
  "街机": { light: "#6a2f8f", dark: "#1e0f36", accent: "#d08fff", motif: "stars" },
  "益智": { light: "#2f7da8", dark: "#0f2e3a", accent: "#8fe0ff", motif: "grid" },
  "棋牌": { light: "#a83232", dark: "#3a0f0f", accent: "#ffd24a", motif: "suit" },
  "文字": { light: "#3a4fb0", dark: "#11163a", accent: "#9fb0ff", motif: "abc" },
  "体育": { light: "#2f7d3a", dark: "#0f2e14", accent: "#b6f06a", motif: "field" },
  "动作": { light: "#b5371b", dark: "#3a1208", accent: "#ff9b54", motif: "slash" },
  "策略": { light: "#2f5a8f", dark: "#0f1e36", accent: "#8fb6ff", motif: "grid" },
  "桌游": { light: "#8f6a2f", dark: "#2e220f", accent: "#ffd24a", motif: "suit" },
};

function themeOf(g, emoji) {
  const s = (g.title + " " + g.slug + " " + (g.category || "") + " " + emoji).toLowerCase();
  const tests = [
    ["water", /water|sea|ocean|海|鱼|🐟|🐠|🐡|🦑|🐙|🐬|🐳|🦈|🐚|⚓|🚢|🏖|🌊|💧|🤿|🎣|deepsea|beach|aquarium|pirate|canoe|surf|waterski|whale|shark|swim|boat|div/],
    ["fire", /fire|火|🔥|⚡|💥|phoenix|lava|meteor|dragon|flame|burn|volcan/],
    ["space", /space|太空|星|🚀|🛸|🌕|⭐|💫|☄|galaxian|spacewar|moonpatrol|comet|planet|cosmo|astro|nebula|crusad/],
    ["animal", /animal|动物|🐶|🐱|🐼|🐯|🐰|🐮|🐷|🐸|🐵|🦁|🐨|🐔|🦊|🐺|🐗|🦌|🐴|🐎|🐑|🐐|🦝|🐻|🐈|cat|dog|panda|zoo|safari|wolf|fox|bear|tiger|pet|farm|creature/],
    ["food", /food|食|🍬|🍰|🍎|🍔|🍕|🍣|🍦|🍩|🍪|🥨|🧁|🍇|🍓|candy|cookie|cake|bakery|sweet|fruit|choco/],
    ["nature", /nature|花|草|树|🌷|🌲|🌿|🍀|🌸|🌼|🍂|⛄|🧺|🪁|garden|snowman|picnic|kite|flower|plant|leaf|spring/],
    ["sports", /sport|体|⚽|🏀|🏈|⚾|🎾|🏐|🏉|🎱|🏓|🏸|🥅|🎯|🏹|🛶|🏊|🤸|🤺|🏇|🥋|basketball|tennis|football|soccer|golf|run|jump|boxing|fence|gym|javelin|discus|vault|equestrian|canoe/],
    ["music", /music|音|🎵|🎶|🎼|🎹|🎺|musicbox|rhythm|song|piano|drum/],
    ["card", /card|牌|🃏|🎴|poker|texas|blackjack|bridge|gin|solitaire|spider|klondyke|war|oldmaid|domino|cribbage/],
    ["word", /word|字|🔤|🔡|📝|📖|🔠|hangman|anagram|crossword|riddle|proverb|haiku|tongue|spell|letter/],
    ["puzzle", /puzzle|益|🧩|⬡|🔷|🔳|sudoku|block|match3|pipe|maze|number|slither|hexa|tower|merge|fillomino|shikaku|bridges|binary|yajilin/],
    ["battle", /battle|战|⚔|🛡|🗡|🏯|🏰|💀|gladiator|knight|samurai|warrior|siege|conquest|army|fight|ninja|sword|assassin|vampire|werewolf|ghost|pirate/],
    ["magic", /magic|魔|🔮|⚗|✨|alchemist|mythos|wizard|spell|rune|saga/],
  ];
  for (const [name, re] of tests) if (re.test(s)) return THEMES[name];
  return CATEGORY[g.category] || THEMES.puzzle;
}

function motifSVG(kind, accent) {
  switch (kind) {
    case "waves":
      return `<path d="M0 62 Q20 56 40 62 T80 62" stroke="${accent}" stroke-width="3" fill="none" opacity="0.5"/><path d="M0 70 Q20 64 40 70 T80 70" stroke="${accent}" stroke-width="3" fill="none" opacity="0.32"/>`;
    case "flame":
      return `<path d="M40 60 C33 51 47 49 40 39 C45 46 35 49 40 60 Z" fill="${accent}" opacity="0.6"/>`;
    case "stars":
      return `<circle cx="20" cy="22" r="2" fill="${accent}" opacity="0.75"/><circle cx="58" cy="17" r="1.6" fill="${accent}" opacity="0.7"/><circle cx="64" cy="32" r="2" fill="${accent}" opacity="0.7"/><circle cx="15" cy="36" r="1.6" fill="${accent}" opacity="0.7"/>`;
    case "leaf":
      return `<path d="M30 60 Q40 44 56 50 Q48 64 30 60 Z" fill="${accent}" opacity="0.5"/>`;
    case "dots":
      return `<circle cx="22" cy="58" r="3" fill="${accent}" opacity="0.5"/><circle cx="40" cy="64" r="2.6" fill="${accent}" opacity="0.45"/><circle cx="56" cy="58" r="3" fill="${accent}" opacity="0.5"/>`;
    case "field":
      return `<path d="M6 56 H74" stroke="${accent}" stroke-width="2" opacity="0.4"/><path d="M6 63 H74" stroke="${accent}" stroke-width="2" opacity="0.32"/><path d="M6 70 H74" stroke="${accent}" stroke-width="2" opacity="0.25"/>`;
    case "note":
      return `<circle cx="33" cy="58" r="4" fill="${accent}" opacity="0.6"/><rect x="36" y="44" width="2.4" height="15" fill="${accent}" opacity="0.6"/><path d="M36 44 q6 1 8 5" stroke="${accent}" stroke-width="2" fill="none" opacity="0.6"/>`;
    case "suit":
      return `<path d="M40 61 C33 52 25 55 30 46 C34 40 40 49 40 51 C40 49 46 40 50 46 C55 55 47 52 40 61 Z" fill="${accent}" opacity="0.6"/>`;
    case "abc":
      return `<text x="40" y="62" font-size="15" text-anchor="middle" font-family="system-ui" font-weight="700" fill="${accent}" opacity="0.6">Aa</text>`;
    case "grid":
      return `<rect x="27" y="56" width="8" height="8" rx="1.5" fill="${accent}" opacity="0.5"/><rect x="45" y="56" width="8" height="8" rx="1.5" fill="${accent}" opacity="0.4"/><rect x="36" y="64" width="8" height="8" rx="1.5" fill="${accent}" opacity="0.45"/>`;
    case "slash":
      return `<path d="M24 66 L56 46" stroke="${accent}" stroke-width="4" stroke-linecap="round" opacity="0.55"/>`;
    case "sparkle":
      return `<path d="M40 49 L42 58 L51 60 L42 62 L40 71 L38 62 L29 60 L38 58 Z" fill="${accent}" opacity="0.7"/>`;
    default:
      return "";
  }
}

const games = JSON.parse(fs.readFileSync(DATA, "utf8"));
let ok = 0, miss = 0, fallbackEmoji = 0;
const themeCount = {};
for (const g of games) {
  const base = (g.cover_url && /\.svg$/.test(g.cover_url)) ? path.basename(g.cover_url) : g.slug + ".svg";
  const svgPath = path.join(SAMPLES, base);
  if (!fs.existsSync(svgPath)) { miss++; continue; }
  const cur = fs.readFileSync(svgPath, "utf8");
  let m = cur.match(/<text[^>]*>([\s\S]*?)<\/text>/);
  let emoji = m ? m[1].trim() : "";
  if (!emoji) { emoji = "🎮"; fallbackEmoji++; }
  const t = themeOf(g, emoji);
  themeCount[t.light] = (themeCount[t.light] || 0) + 1;
  const svg =
`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
  <defs><radialGradient id="g" cx="50%" cy="35%" r="75%"><stop offset="0%" stop-color="${t.light}"/><stop offset="100%" stop-color="${t.dark}"/></radialGradient></defs>
  <circle cx="40" cy="40" r="40" fill="url(#g)"/>
  ${motifSVG(t.motif, t.accent)}
  <text x="40" y="42" font-size="40" text-anchor="middle" dominant-baseline="central">${emoji}</text>
</svg>
`;
  fs.writeFileSync(svgPath, svg, "utf8");
  ok++;
}
console.log("covers rewritten:", ok, "missing svg:", miss, "fallback emoji:", fallbackEmoji);
console.log("distinct palettes used:", Object.keys(themeCount).length);
