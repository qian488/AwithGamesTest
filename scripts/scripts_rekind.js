// Repair + rekind every themed file in two passes:
//   1) Fix painter function def: "...accent,kWORDk){..." -> "...accent,kind){..."
//      (Earlier scripts_rekind.js accidentally rewrote the default-param name.)
//   2) Replace the kind in the only TRUE call site
//      (anything that isn't preceded by "function ").
const fs = require('fs');
const path = require('path');

// ---- Mirror of scripts_theme_canvas.js THEME/CATEGORY/themeOf/MOTIF_KIND ----
const THEMES = {
  water:  { motif: "waves" },  fire: { motif: "flame" },   space: { motif: "stars" },
  animal: { motif: "leaf" },   food: { motif: "dots" },    nature: { motif: "leaf" },
  sports: { motif: "field" },  music: { motif: "note" },   card: { motif: "suit" },
  word:   { motif: "abc" },    puzzle: { motif: "grid" },  battle: { motif: "slash" },
  magic:  { motif: "sparkle" }
};
const CATEGORY = {
  "休闲": { motif: "dots" },   "街机": { motif: "stars" },  "益智": { motif: "grid" },
  "棋牌": { motif: "suit" },   "文字": { motif: "abc" },    "体育": { motif: "field" },
  "动作": { motif: "dots" },   "策略": { motif: "grid" },  "桌游": { motif: "suit" }
};
const T = [
  ["water",  /water|sea|ocean|海|鱼|🐟|🐠|🐡|🦑|🐙|🐬|🐳|🦈|🐚|⚓|🚢|🏖|🌊|💧|🤿|🎣|deepsea|beach|aquarium|pirate|canoe|surf|waterski|whale|shark|swim|boat|div/],
  ["fire",   /fire|火|🔥|⚡|💥|phoenix|lava|meteor|dragon|flame|burn|volcan/],
  ["space",  /space|太空|星|🚀|🛸|🌕|⭐|💫|☄|galaxian|spacewar|moonpatrol|comet|planet|cosmo|astro|nebula|crusad/],
  ["animal", /animal|动物|🐶|🐱|🐼|🐯|🐰|🐮|🐷|🐸|🐵|🦁|🐨|🐔|🦊|🐺|🐗|🦌|🐴|🐎|🐑|🐐|🦝|🐻|🐈|cat|dog|panda|zoo|safari|wolf|fox|bear|tiger|pet|farm|creature/],
  ["food",   /food|食|🍬|🍰|🍎|🍔|🍕|🍣|🍦|🍩|🍪|🥨|🧁|🍇|🍓|candy|cookie|cake|bakery|sweet|fruit|choco/],
  ["nature", /nature|花|草|树|🌷|🌲|🌿|🍀|🌸|🌼|🍂|⛄|🧺|🪁|garden|snowman|picnic|kite|flower|plant|leaf|spring/],
  ["sports", /sport|体|⚽|🏀|🏈|⚾|🎾|🏐|🏉|🎱|🏓|🏸|🥅|🎯|🏹|🛶|🏊|🤸|🤺|🏇|🥋|basketball|tennis|football|soccer|golf|run|jump|boxing|fence|gym|javelin|discus|vault|equestrian|canoe/],
  ["music",  /music|音|🎵|🎶|🎼|🎹|🎺|musicbox|rhythm|song|piano|drum/],
  ["card",   /card|牌|🃏|🎴|poker|texas|blackjack|bridge|gin|solitaire|spider|klondyke|war|oldmaid|domino|cribbage/],
  ["word",   /word|字|🔤|🔡|📝|📖|🔠|hangman|anagram|crossword|riddle|proverb|haiku|tongue|spell|letter/],
  ["puzzle", /puzzle|益|🧩|⬡|🔷|🔳|sudoku|block|match3|pipe|maze|number|slither|hexa|tower|merge|fillomino|shikaku|bridges|binary|yajilin|plumber|水管/],
  ["battle", /battle|⚔|🛡|🗡|💀|gladiator|knight|samurai|sword|assassin|vampire|werewolf|ghost|pirate|ninja|crusad/],
  ["magic",  /magic|魔|🔮|⚗|✨|alchemist|mythos|wizard|spell|rune|saga/],
];
function themeOf(g, emoji) {
  const s = (g.title + " " + g.slug + " " + (g.category || "") + " " + emoji).toLowerCase();
  for (const [name, re] of T) if (re.test(s)) return THEMES[name];
  return CATEGORY[g.category] || { motif: "grid" };
}
const MOTIF_KIND = {
  waves: "bubbles", flame: "embers", stars: "stars", leaf: "leaves", dots: "dots",
  field: "field",  note: "notes",   suit: "suits", abc: "letters", grid: "blocks",
  slash: "slashes", sparkle: "sparkles"
};

// ---- Apply ----
const games = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'games.json'), 'utf8'));
const SAMPLES = path.join(__dirname, 'public', 'samples');

let defRepaired = 0, callReplaced = 0, skipped = 0, missing = 0;
const slashesLeft = [];
const distribution = {};

for (const g of games) {
  const base = (g.cover_url && /\.svg$/.test(g.cover_url)) ? path.basename(g.cover_url, '.svg') : g.slug;
  const html = path.join(SAMPLES, base + '.html');
  if (!fs.existsSync(html)) { missing++; continue; }
  let s = fs.readFileSync(html, 'utf8');
  if (!s.includes('AWITH_PAINT')) { skipped++; continue; }

  // ---- Pass 1: Repair painter function definition ----
  // Match:  function AWITH_PAINT(ctx,ts,top,bottom,accent,kWORDk){
  const defRe = /function\s+AWITH_PAINT\s*\(([^)]*?)\)\s*\{/;
  const dm = s.match(defRe);
  if (dm) {
    const params = dm[1];
    if (/[,(\s]k[a-z]{4,12}k\s*\)\s*\{/.test(s.slice(dm.index, dm.index + dm[0].length + 40))) {
      // safer: just write the canonical signature back
      s = s.replace(defRe, 'function AWITH_PAINT(ctx,ts,top,bottom,accent,kind){');
      defRepaired++;
    }
  }

  // ---- Compute new kind from fresh theme rules ----
  let emoji = '🎮';
  const sp = path.join(SAMPLES, base + '.svg');
  if (fs.existsSync(sp)) {
    const m = fs.readFileSync(sp, 'utf8').match(/<text[^>]*>([\s\S]*?)<\/text>/);
    if (m && m[1].trim()) emoji = m[1].trim();
  }
  const newKind = MOTIF_KIND[themeOf(g, emoji).motif] || 'blocks';
  distribution[newKind] = (distribution[newKind] || 0) + 1;
  if (newKind === 'slashes') slashesLeft.push(g.slug);

  // ---- Pass 2: Replace kind in the (single) true CALL site only ----
  // Match the canonical call form: AWITH_PAINT(ctx,performance.now(),'..','..','..','<kind>');
  // Anchored on a trailing single- or double-quoted kind followed by ); to avoid swallowing
  // any inner function calls like performance.now().
  const callRe = /(?<!function\s)AWITH_PAINT\s*\(\s*[^,;]+,\s*[^,;]+,\s*['"][^'"]+['"]\s*,\s*['"][^'"]+['"]\s*,\s*['"][^'"]+['"]\s*,\s*(['"])([a-z]+)\1\s*\)\s*;?/g;
  let callFound = false;
  s = s.replace(callRe, function (full, quote, curKind) {
    if (callFound) return full;
    callFound = true;
    if (curKind === newKind) return full;
    callReplaced++;
    return full.replace(/,\s*(['"])[a-z]+\1\s*\)\s*;?$/, "," + quote + newKind + quote + ");");
  });
  // Note: if callFound=false we just skip (e.g. painter function def was the only AWITH_PAINT match)
  //       which can happen for gradient-skipped files that somehow still got a def — leave untouched.

  fs.writeFileSync(html, s, 'utf8');
}

console.log('def-repaired:', defRepaired, '| call-replaced:', callReplaced,
             '| skipped(untouched):', skipped, '| missing(no html):', missing);
console.log('SLASHES LEFT (' + slashesLeft.length + '):', slashesLeft.join(', '));
console.log('KIND DISTRIBUTION:', JSON.stringify(distribution));
