// Audit all games: detect broken/absent + cluster "same gameplay, different skin".
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const root = 'D:/projects/4399like';
const gamesPath = path.join(root, 'data/games.json');
const samplesDir = path.join(root, 'public/samples');

const raw = JSON.parse(fs.readFileSync(gamesPath, 'utf8'));
const list = Array.isArray(raw) ? raw : (raw.games || []);

function stripStrings(code) {
  return code
    .replace(/`(?:\\.|[^`\\])*`/g, '""')
    .replace(/'(?:\\.|[^'\\])*'/g, '""')
    .replace(/"(?:\\.|[^"\\])*"/g, '""');
}
function normalize(code) {
  code = code.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ');
  code = stripStrings(code);
  code = code.replace(/\s+/g, '');
  return code;
}
function hash(s) { return crypto.createHash('md5').update(s).digest('hex').slice(0, 12); }
function tokens(code) {
  const set = new Set();
  const m = code.match(/[A-Za-z_$][A-Za-z0-9_$]*/g);
  if (m) for (const t of m) set.add(t);
  return set;
}
function jaccard(a, b) {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  return inter / (a.size + b.size - inter);
}

const data = {};
const failures = { missing: [], noScript: [], noScore: [], deadLoop: [] };
for (const g of list) {
  const slug = g.slug;
  const f = path.join(samplesDir, slug + '.html');
  if (!fs.existsSync(f)) { failures.missing.push(slug); data[slug] = null; continue; }
  const html = fs.readFileSync(f, 'utf8');
  const m = html.match(/<script>([\s\S]*?)<\/script>/);
  if (!m) { failures.noScript.push(slug); data[slug] = null; continue; }
  const code = m[1];
  const norm = normalize(code);
  const tok = tokens(stripStrings(code));
  const h = hash(norm);
  const hasScore = /awith-score/i.test(code);
  if (!hasScore) failures.noScore.push(slug);
  // "dead" = no clear loop and no event listeners -> unlikely interactive
  const hasLoop = /requestAnimationFrame|setInterval|setTimeout|addEventListener|onclick|onpointer/i.test(code);
  if (!hasLoop) failures.deadLoop.push(slug);
  data[slug] = { category: g.category, title: g.title, norm, tok, h, hasScore, len: code.length };
}

// 1) exact-hash clusters (pure reskins)
const byHash = {};
for (const [slug, d] of Object.entries(data)) {
  if (!d) continue;
  (byHash[d.h] = byHash[d.h] || []).push(slug);
}
const exactClusters = Object.values(byHash).filter(a => a.length >= 2)
  .sort((a, b) => b.length - a.length);

// 2) within-category similarity (near-reskins)
const byCat = {};
for (const [slug, d] of Object.entries(data)) {
  if (!d) continue;
  (byCat[d.category] = byCat[d.category] || []).push(slug);
}
const simClusters = [];
const visited = new Set();
for (const cat of Object.keys(byCat)) {
  const arr = byCat[cat];
  for (let i = 0; i < arr.length; i++) {
    for (let j = i + 1; j < arr.length; j++) {
      const a = data[arr[i]], b = data[arr[j]];
      const s = jaccard(a.tok, b.tok);
      if (s >= 0.62) {
        // group
        let grp = simClusters.find(g => g.slugs.includes(arr[i]) || g.slugs.includes(arr[j]));
        if (!grp) { grp = { cat, slugs: [] }; simClusters.push(grp); }
        if (!grp.slugs.includes(arr[i])) grp.slugs.push(arr[i]);
        if (!grp.slugs.includes(arr[j])) grp.slugs.push(arr[j]);
      }
    }
  }
}
// merge overlapping sim groups by cat
const merged = [];
for (const g of simClusters) {
  const hit = merged.find(m => m.cat === g.cat && m.slugs.some(s => g.slugs.includes(s)));
  if (hit) { for (const s of g.slugs) if (!hit.slugs.includes(s)) hit.slugs.push(s); }
  else merged.push({ cat: g.cat, slugs: [...g.slugs] });
}
const bigSim = merged.filter(g => g.slugs.length >= 3).sort((a, b) => b.slugs.length - a.slugs.length);

// output
const out = {
  total: list.length,
  failures,
  exactClusters: exactClusters.map(a => ({ size: a.length, slugs: a })),
  exactClusterCount: exactClusters.length,
  bigSimClusters: bigSim.map(g => ({ cat: g.cat, size: g.slugs.length, slugs: g.slugs })),
};
fs.writeFileSync(path.join(root, 'audit_report.json'), JSON.stringify(out, null, 2));

console.log('=== AUDIT SUMMARY ===');
console.log('total games:', out.total);
console.log('missing html:', failures.missing.length, failures.missing);
console.log('no <script>:', failures.noScript.length, failures.noScript);
console.log('no awith-score:', failures.noScore.length);
console.log('dead (no loop/events):', failures.deadLoop.length, failures.deadLoop.slice(0, 20));
console.log('\nexact reskin clusters (identical code):', exactClusters.length);
for (const c of out.exactClusters) console.log('  ['+c.size+'] '+c.slugs.join(', '));
console.log('\nlarge near-reskin clusters (size>=3, same category):', bigSim.length);
for (const c of bigSim) console.log('  ['+c.cat+'/'+c.size+'] '+c.slugs.join(', '));
console.log('\nreport written -> audit_report.json');
