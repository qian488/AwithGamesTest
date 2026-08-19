// 把 322 款游戏的内部画面（canvas 背景 / DOM 页面）做成贴合各自主题。
// 方法：复用 deepsea 的单 canvas 思路——在游戏自己的渲染循环里、原本"清屏背景"的位置，
// 改为调用一个自包含的 AWITH_PAINT(ctx,ts,top,bottom,accent,kind) 画主题渐变+粒子。
// DOM 游戏（无 canvas）则注入主题暗色渐变背景，不破坏布局。
// 幂等：已含 AWITH_PAINT / awith-theme 的文件跳过。
const fs = require("fs");
const path = require("path");

const DATA = path.join(__dirname, "data", "games.json");
const SAMPLES = path.join(__dirname, "public", "samples");
const LIMIT = parseInt(process.argv[2] || "0", 10); // 0 = 全部

// ---------- 主题表（与封面同源） ----------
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
const CATEGORY = {
  "休闲": { light: "#3a6f8f", dark: "#142a36", accent: "#8fd4ff", motif: "dots" },
  "街机": { light: "#6a2f8f", dark: "#1e0f36", accent: "#d08fff", motif: "stars" },
  "益智": { light: "#2f7da8", dark: "#0f2e3a", accent: "#8fe0ff", motif: "grid" },
  "棋牌": { light: "#a83232", dark: "#3a0f0f", accent: "#ffd24a", motif: "suit" },
  "文字": { light: "#3a4fb0", dark: "#11163a", accent: "#9fb0ff", motif: "abc" },
  "体育": { light: "#2f7d3a", dark: "#0f2e14", accent: "#b6f06a", motif: "field" },
  "动作": { light: "#b5371b", dark: "#3a1208", accent: "#ff9b54", motif: "dots" },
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
    ["puzzle", /puzzle|益|🧩|⬡|🔷|🔳|sudoku|block|match3|pipe|maze|number|slither|hexa|tower|merge|fillomino|shikaku|bridges|binary|yajilin|plumber|水管/],
    ["battle", /battle|⚔|🛡|🗡|💀|gladiator|knight|samurai|sword|assassin|vampire|werewolf|ghost|pirate|ninja|crusad/],
    ["magic", /magic|魔|🔮|⚗|✨|alchemist|mythos|wizard|spell|rune|saga/],
  ];
  for (const [name, re] of tests) if (re.test(s)) return THEMES[name];
  return CATEGORY[g.category] || THEMES.puzzle;
}
const MOTIF_KIND = { waves:"bubbles", flame:"embers", stars:"stars", leaf:"leaves", dots:"dots", field:"field", note:"notes", suit:"suits", abc:"letters", grid:"blocks", slash:"slashes", sparkle:"sparkles" };

function lighten(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  r = Math.min(255, Math.round(r + (255 - r) * f));
  g = Math.min(255, Math.round(g + (255 - g) * f));
  b = Math.min(255, Math.round(b + (255 - b) * f));
  return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

// ---------- 通用主题画家（注入到每个文件，自包含、无依赖） ----------
const PAINTER = `
function AWITH_PAINT(ctx,ts,top,bottom,accent,kind){
  var W=ctx.canvas.width,H=ctx.canvas.height,t=ts*0.001,i,x,y,a;
  var g=ctx.createLinearGradient(0,0,0,H);
  g.addColorStop(0,top); g.addColorStop(1,bottom);
  ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
  ctx.save();
  if(kind==='bubbles'){
    ctx.fillStyle='rgba(200,240,255,0.16)';
    for(i=0;i<10;i++){ x=(i*53+(t*16)%53)%W; y=H-((t*30+i*83)%(H+40)); ctx.beginPath(); ctx.arc(x,y,1.4+(i%3),0,6.2832); ctx.fill(); }
  } else if(kind==='embers'){
    for(i=0;i<14;i++){ x=(i*61+(t*10)%61)%W; y=H-((t*42+i*53)%(H+30)); a=0.22+0.22*Math.sin(t*3+i); ctx.fillStyle='rgba(255,'+(140+((i*37)%80))+',60,'+a.toFixed(2)+')'; ctx.beginPath(); ctx.arc(x,y,1.2+(i%2),0,6.2832); ctx.fill(); }
  } else if(kind==='stars'){
    for(i=0;i<26;i++){ x=(i*97)%W; y=(i*53)%H; a=0.35+0.4*Math.sin(t*2+i*1.3); ctx.fillStyle='rgba(220,230,255,'+a.toFixed(2)+')'; ctx.fillRect(x,y,1.6,1.6); }
    ctx.fillStyle='rgba(180,190,255,0.16)'; ctx.beginPath(); ctx.arc(W*0.8,H*0.25,Math.min(W,H)*0.10,0,6.2832); ctx.fill();
  } else if(kind==='leaves'){
    for(i=0;i<10;i++){ x=(i*71+(t*12)%71)%W; y=((t*22+i*61)%(H+30)); ctx.save(); ctx.translate(x,y); ctx.rotate(t*0.6+i); ctx.globalAlpha=0.30; ctx.fillStyle=accent; ctx.beginPath(); ctx.ellipse(0,0,5,2.4,0,0,6.2832); ctx.fill(); ctx.restore(); }
  } else if(kind==='dots'){
    for(i=0;i<12;i++){ x=(i*57+(t*14)%57)%W; y=H-((t*26+i*47)%(H+30)); ctx.globalAlpha=0.35; ctx.fillStyle=accent; ctx.beginPath(); ctx.arc(x,y,2+(i%3),0,6.2832); ctx.fill(); }
    ctx.globalAlpha=1;
  } else if(kind==='field'){
    ctx.fillStyle='rgba(255,255,255,0.05)';
    for(i=0;i<5;i++){ y=H*0.55 + i*(H*0.45/5) + ((t*30)%(H*0.45/5)); ctx.fillRect(0,y,W,2); }
    ctx.fillStyle='rgba(255,240,180,0.10)'; ctx.beginPath(); ctx.arc(W*0.85,H*0.18,Math.min(W,H)*0.07,0,6.2832); ctx.fill();
  } else if(kind==='notes'){
    var notes=['♪','♫','♩','♬']; ctx.fillStyle=accent; ctx.globalAlpha=0.5; ctx.font='20px serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
    for(i=0;i<8;i++){ x=(i*73+(t*10)%73)%W; y=H-((t*24+i*91)%(H+30)); ctx.fillText(notes[i%4],x,y); }
    ctx.globalAlpha=1;
  } else if(kind==='suits'){
    var suits=['♠','♥','♦','♣']; ctx.globalAlpha=0.5; ctx.font='18px serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
    for(i=0;i<8;i++){ x=(i*83+(t*8)%83)%W; y=(i*97+t*18)%(H+20); ctx.fillStyle=accent; ctx.fillText(suits[i%4],x,y); }
    ctx.globalAlpha=1;
  } else if(kind==='letters'){
    var L='ABCDEFGHIJKLMNOPQRSTUVWXYZ'; ctx.globalAlpha=0.10; ctx.font='bold 40px system-ui'; ctx.textAlign='center'; ctx.textBaseline='middle';
    for(i=0;i<6;i++){ x=(i*113+W/2)%W; y=(i*151+t*10)%(H+40)-20; ctx.fillStyle=accent; ctx.fillText(L[(i+Math.floor(t))%26],x,y); }
    ctx.globalAlpha=1;
  } else if(kind==='blocks'){
    ctx.globalAlpha=0.22; ctx.fillStyle=accent;
    for(i=0;i<14;i++){ x=(i*53+(t*6)%53)%W; y=(i*61+(t*9)%61)%(H+20); var s=8+(i%3)*4; ctx.fillRect(x,y,s,s); }
    ctx.globalAlpha=1;
  } else if(kind==='slashes'){
    ctx.strokeStyle=accent; ctx.globalAlpha=0.18; ctx.lineWidth=3;
    for(i=0;i<7;i++){ var off=((t*60)+i*90)%(W+H); ctx.beginPath(); ctx.moveTo(off-W,H-off+W); ctx.lineTo(off,H-off); ctx.stroke(); }
    ctx.globalAlpha=1;
  } else if(kind==='sparkles'){
    for(i=0;i<12;i++){ x=(i*89+(t*12)%89)%W; y=(i*67+(t*16)%67)%H; a=0.5+0.4*Math.sin(t*4+i); ctx.fillStyle=accent; ctx.globalAlpha=a; var r=4+(i%3); ctx.fillRect(x-r,y-0.8,2*r,1.6); ctx.fillRect(x-0.8,y-r,1.6,2*r); }
    ctx.globalAlpha=1;
  }
  ctx.restore();
}
`;

function detectCtx(s) {
  const m = s.match(/(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*[^=;\n]*?\.getContext\(\s*['"]2d['"]\s*\)/);
  if (m) return m[1];
  for (const n of ["ctx", "cv", "g", "c"]) {
    if (new RegExp("\\b" + n + "\\.(fillRect|clearRect|beginPath|arc)\\b").test(s)) return n;
  }
  return null;
}

const games = JSON.parse(fs.readFileSync(DATA, "utf8"));
let canvasDone = 0, canvasSkip = 0, domDone = 0, domSkip = 0, fail = 0;
const fails = [];

for (const g of games) {
  const base = (g.cover_url && /\.svg$/.test(g.cover_url)) ? path.basename(g.cover_url, ".svg") : g.slug;
  const htmlPath = path.join(SAMPLES, base + ".html");
  if (!fs.existsSync(htmlPath)) { fails.push(g.slug + ":no-html"); fail++; continue; }
  let s = fs.readFileSync(htmlPath, "utf8");

  // 取 emoji（优先 SVG 文本，回退 🎮）
  let emoji = "🎮";
  const svgPath = path.join(SAMPLES, base + ".svg");
  if (fs.existsSync(svgPath)) {
    const m = fs.readFileSync(svgPath, "utf8").match(/<text[^>]*>([\s\S]*?)<\/text>/);
    if (m && m[1].trim()) emoji = m[1].trim();
  }
  const th = themeOf(g, emoji);
  const kind = MOTIF_KIND[th.motif] || "blocks";
  const top = th.light, bottom = th.dark, accent = th.accent;
  const callArgs = "'" + top + "','" + bottom + "','" + accent + "','" + kind + "'";

  if (s.includes("AWITH_PAINT")) { canvasSkip++; continue; }       // 已处理
  if (s.includes('id="awith-theme"')) { domSkip++; continue; }      // 已处理

  const ctxVar = detectCtx(s);
  if (!ctxVar) {
    // DOM 游戏：注入主题暗色渐变背景
    const domBg = "radial-gradient(120% 80% at 50% -10%, " + lighten(th.dark, 0.35) + ", #15151b 60%)";
    const styleTag = '<style id="awith-theme">html,body{background:' + domBg + ' !important;}</style>\n';
    if (s.includes("</head>")) s = s.replace("</head>", styleTag + "</head>");
    else s = styleTag + s;
    fs.writeFileSync(htmlPath, s, "utf8");
    domDone++;
    continue;
  }

  // 已是自定义渐变背景的（如 deepsea 的水面、星空等）→ 视为已贴合，跳过
  if (/createLinearGradient\(\s*0\s*,\s*0\s*,\s*0\s*,\s*(H|cv\.height|canvas\.height|\d{2,})/.test(s) ||
      /createRadialGradient/.test(s)) {
    canvasSkip++;
    continue;
  }

  const reFill = new RegExp(ctxVar + "\\.fillRect\\(\\s*0\\s*,\\s*0\\s*,[^)]*\\)");
  const reClear = new RegExp(ctxVar + "\\.clearRect\\(\\s*0\\s*,\\s*0\\s*,[^)]*\\)");
  let injected = false;
  if (reFill.test(s)) {
    s = s.replace(reFill, "AWITH_PAINT(" + ctxVar + ",performance.now()," + callArgs + ")");
    injected = true;
  } else if (reClear.test(s)) {
    s = s.replace(reClear, function (m) {
      return m + "\n  AWITH_PAINT(" + ctxVar + ",performance.now()," + callArgs + ");";
    });
    injected = true;
  }

  if (!injected) { canvasSkip++; continue; } // 没有全屏清屏调用，无法安全挂载

  // 注入画家脚本（在游戏脚本之前，保证可用）
  const si = s.indexOf("<script");
  if (si === -1) { canvasSkip++; continue; }
  s = s.slice(0, si) + "<script>" + PAINTER + "</script>\n" + s.slice(si);
  fs.writeFileSync(htmlPath, s, "utf8");
  canvasDone++;

  if (LIMIT && (canvasDone + domDone) >= LIMIT) break;
}

console.log(JSON.stringify({ canvasDone, canvasSkip, domDone, domSkip, fail, fails: fails.slice(0, 10) }, null, 2));
