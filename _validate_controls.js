const fs = require("fs");
const d = JSON.parse(fs.readFileSync("data/game_intros.json", "utf8"));
const gj = JSON.parse(fs.readFileSync("data/games.json", "utf8"));
const arr = gj.games || gj;
const START = new Set(["startBtn", "start", "play", "playBtn", "btn", "restart", "restartBtn", "again", "againBtn", "begin", "beginBtn", "go", "goBtn", "menuBtn", "menu"]);
const CLICK = new Set(["click", "pointerdown", "mousedown", "touchstart", "touchmove"]);
function listeners(code) {
  const out = [];
  const re1 = /([A-Za-z_$][\w$]*|document|window|canvas|cv|grid|board|this)\s*\.\s*addEventListener\s*\(\s*['"]([a-z]+)['"]/g;
  let m;
  while ((m = re1.exec(code))) out.push([m[1], m[2]]);
  const re1b = /(?:getElementById|querySelector)\s*\(\s*['"](#?)([A-Za-z0-9_\-]+)['"]\s*\)\s*\.\s*addEventListener\s*\(\s*['"]([a-z]+)['"]/g;
  while ((m = re1b.exec(code))) out.push([m[2], m[3]]);
  const re1c = /([A-Za-z_$][\w$]*)\s*\[[^\]]+\]\s*\.\s*addEventListener\s*\(\s*['"]([a-z]+)['"]/g;
  while ((m = re1c.exec(code))) out.push([m[1], m[2]]);
  const re2 = /([A-Za-z_$][\w$]*|canvas|cv|document|window|grid|board)\s*\.\s*(on(click|mousedown|mousemove|pointerdown|pointermove|touchstart|touchmove|keydown))\s*=/g;
  while ((m = re2.exec(code))) out.push([m[1], m[2].slice(2)]);
  if (/<[^>]+\bonclick\s*=/.test(code)) out.push(["htmlattr", "click"]);
  return out;
}
let bad = [];
for (const g of arr) {
  const slug = g.slug;
  const file0 = "public/samples/" + (g.game_url ? String(g.game_url).replace(/^\/samples\//, "") : slug + ".html");
  const code = fs.existsSync(file0) ? fs.readFileSync(file0, "utf8") : "";
  const c = d[slug].controls;
  const arrows = /arrow(up|down|left|right)/i.test(code);
  const wasd = /\bKey[WASD]\b/.test(code) || /(?:e\.key|event\.key|\bk\b)\s*(?:===?|!==?)\s*['"](?:[WwAaSsDd])['"]/.test(code) || /\bcase\s+['"](?:[WwAaSsDd])['"]\s*:/.test(code);
  const space = /(?:key|code)\s*[=:]\s*['"](?:Space| )['"]/.test(code) || /keyCode\s*[=:]\s*32/.test(code) || /\bSpace\b/.test(code);
  const aim = /mousemove|pointermove|onmousemove|onpointermove/.test(code);
  const L = listeners(code);
  let click = false;
  for (const [t, ty] of L) {
    if (!CLICK.has(ty)) continue;
    if (t === "htmlattr") { click = true; break; }
    if (!START.has(t)) { click = true; break; }
  }
  const letterInput = /e\.key\.length\s*===?\s*1/.test(code) || /\^\[a-zA-Z\]\$/.test(code) || /ch\s*>=\s*'A'\s*&&\s*ch\s*<=\s*'Z'/.test(code) || /e\.key\.toUpperCase\(\)/.test(code);
  const textInput = /<input\b/i.test(code) && /addEventListener\s*\(\s*['"](?:input|keydown)['"]/.test(code);
  const touch = /touchstart|touchmove|touchend|ontouchstart|ontouchmove|ontouchend/.test(code);
  const FALLBACK = "鼠标点击或触屏点按即可操作。";
  const isFallback = c === FALLBACK;
  const claims = {
    arrows: /方向键/.test(c), wasd: /WASD/.test(c), space: /空格/.test(c),
    aim: /移动鼠标/.test(c), click: /鼠标点击|点击操作/.test(c) && !isFallback,
    keyboardType: /键盘输入字母/.test(c), touch: /触屏/.test(c) && !isFallback,
  };
  const sig = { arrows, wasd, space, aim, click, keyboardType: letterInput || textInput, touch };
  for (const k of Object.keys(claims)) {
    if (claims[k] && !sig[k]) bad.push(slug + ": 描述含[" + k + "]但代码无该输入");
  }
}
console.log("不一致数量:", bad.length);
console.log(bad.slice(0, 80).join("\n"));
