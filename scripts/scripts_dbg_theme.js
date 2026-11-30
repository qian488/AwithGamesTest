const fs = require("fs");
const path = require("path");
const S = "public/samples";
const games = JSON.parse(fs.readFileSync("data/games.json", "utf8"));

function detectCtx(s) {
  const m = s.match(/(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*[^=;\n]*?\.getContext\(\s*['"]2d['"]\s*\)/);
  if (m) return m[1];
  for (const n of ["ctx", "cv", "g", "c"]) {
    if (new RegExp("\\b" + n + "\\.(fillRect|clearRect|beginPath|arc)\\b").test(s)) return n;
  }
  return null;
}

const dist = { noCtx: 0, grad: 0, fill: 0, clear: 0, neither: 0 };
const neitherSamples = [];
for (const g of games) {
  const base = (g.cover_url && /\.svg$/.test(g.cover_url)) ? path.basename(g.cover_url, ".svg") : g.slug;
  const p = S + "/" + base + ".html";
  if (!fs.existsSync(p)) continue;
  const s = fs.readFileSync(p, "utf8");
  const ctxVar = detectCtx(s);
  if (!ctxVar) { dist.noCtx++; continue; }
  const grad = /createLinearGradient\(\s*0\s*,\s*0\s*,\s*0\s*,\s*(H|cv\.height|canvas\.height|\d{2,})/.test(s) || /createRadialGradient/.test(s);
  if (grad) { dist.grad++; continue; }
  const reFill = new RegExp(ctxVar + "\\.fillRect\\(\\s*0\\s*,\\s*0\\s*,[^)]*\\)");
  const reClear = new RegExp(ctxVar + "\\.clearRect\\(\\s*0\\s*,\\s*0\\s*,[^)]*\\)");
  if (reFill.test(s)) dist.fill++;
  else if (reClear.test(s)) dist.clear++;
  else { dist.neither++; if (neitherSamples.length < 12) neitherSamples.push(base + " (ctx=" + ctxVar + ")"); }
}
console.log(JSON.stringify(dist, null, 2));
console.log("NEITHER samples:", neitherSamples.join(", "));
// show the actual clear-ish lines for a couple neither samples
for (const name of neitherSamples.slice(0, 4)) {
  const base = name.split(" ")[0];
  const s = fs.readFileSync(S + "/" + base + ".html", "utf8");
  const lines = s.split("\n").filter(l => /fillRect|clearRect|fillStyle|getContext/.test(l));
  console.log("\n=== " + base + " ===");
  console.log(lines.slice(0, 8).join("\n"));
}
