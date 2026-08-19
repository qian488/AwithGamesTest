const fs = require("fs");
const path = require("path");
const S = "public/samples";
const games = JSON.parse(fs.readFileSync("data/games.json", "utf8"));

// 1) list gradient-skipped (already themed) canvas games
const grad = [];
for (const g of games) {
  const base = (g.cover_url && /\.svg$/.test(g.cover_url)) ? path.basename(g.cover_url, ".svg") : g.slug;
  const p = S + "/" + base + ".html";
  if (!fs.existsSync(p)) continue;
  const s = fs.readFileSync(p, "utf8");
  const cm = s.match(/(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*[^=;\n]*?\.getContext\(\s*['"]2d['"]\s*\)/);
  const cv = cm ? cm[1] : null;
  if (!cv) continue;
  const isGrad = /createLinearGradient\(\s*0\s*,\s*0\s*,\s*0\s*,\s*(H|cv\.height|canvas\.height|\d{2,})/.test(s) || /createRadialGradient/.test(s);
  if (isGrad && !s.includes("AWITH_PAINT")) grad.push(g.slug);
}
console.log("GRADIENT-SKIPPED (already themed):", grad.join(", "));

// 2) for clearRect-based themed games, confirm the injected call sits inside a render loop
let clearGames = 0, clearInLoop = 0, clearMaybeInit = 0, samples = [];
for (const g of games) {
  const base = (g.cover_url && /\.svg$/.test(g.cover_url)) ? path.basename(g.cover_url, ".svg") : g.slug;
  const p = S + "/" + base + ".html";
  if (!fs.existsSync(p)) continue;
  const s = fs.readFileSync(p, "utf8");
  if (!s.includes("AWITH_PAINT")) continue;
  const cm = s.match(/(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*[^=;\n]*?\.getContext\(\s*['"]2d['"]\s*\)/);
  const cv = cm ? cm[1] : null;
  if (!cv) continue;
  const reClear = new RegExp(cv + "\\.clearRect\\(\\s*0\\s*,\\s*0\\s*,[^)]*\\)");
  if (!reClear.test(s)) continue;
  clearGames++;
  // find index of first clearRect and first requestAnimationFrame; if rAF comes before clearRect, clearRect is likely in init
  const iClear = s.search(reClear);
  const iRaf = s.indexOf("requestAnimationFrame");
  if (iRaf === -1 || iClear > iRaf) clearInLoop++;
  else { clearMaybeInit++; if (samples.length < 5) samples.push(g.slug); }
}
console.log("clearRect-based themed:", clearGames, "call-in-loop:", clearInLoop, "call-maybe-before-loop:", clearMaybeInit);
console.log("maybe-before-loop samples:", samples.join(", "));

// 3) theme distribution of canvas-themed games
const dist = {};
for (const g of games) {
  const base = (g.cover_url && /\.svg$/.test(g.cover_url)) ? path.basename(g.cover_url, ".svg") : g.slug;
  const p = S + "/" + base + ".html";
  if (!fs.existsSync(p)) continue;
  const s = fs.readFileSync(p, "utf8");
  if (!s.includes("AWITH_PAINT")) continue;
  const m = s.match(/AWITH_PAINT\([^)]*'(bubbles|embers|stars|leaves|dots|field|notes|suits|letters|blocks|slashes|sparkles)'\)/);
  const kind = m ? m[1] : "?";
  dist[kind] = (dist[kind] || 0) + 1;
}
console.log("KIND DIST:", JSON.stringify(dist));
