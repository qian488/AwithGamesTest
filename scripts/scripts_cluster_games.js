// Global homogenization clustering.
// Normalizes each game's inline <script> (strip comments, strings, numbers),
// tokenizes, builds k-shingle sets, and reports single-linkage clusters by
// Jaccard similarity. Surfaces "same mechanic, different skin" across categories.
const fs = require('fs');
const path = require('path');

const samplesDir = path.join('D:/projects/4399like', 'public/samples');
const gj = require('D:/projects/4399like/data/games.json');
const games = gj.games || gj;

function fileFor(slug) {
  let f = path.join(samplesDir, slug + '.html');
  const e = games.find(x => x.slug === slug);
  if (e && e.game_url) {
    const fn = String(e.game_url).replace(/^\/samples\//, '');
    const cand = path.join(samplesDir, fn);
    if (fs.existsSync(cand) && !fs.existsSync(f)) f = cand;
  }
  return f;
}

function normalize(code) {
  code = code.replace(/\/\/.*$/gm, ' ');
  code = code.replace(/\/\*[\s\S]*?\*\//g, ' ');
  code = code.replace(/`(?:\\.|[^`\\])*`/g, ' ');
  code = code.replace(/'(?:\\.|[^'\\])*'/g, ' ');
  code = code.replace(/"(?:\\.|[^"\\])*"/g, ' ');
  code = code.replace(/\b\d+(\.\d+)?\b/g, ' ');
  return code;
}

function shingles(code, k) {
  const norm = normalize(code);
  const toks = norm.match(/[A-Za-z_$][A-Za-z0-9_$]*|[{}()\[\].,;+\-*/%=<>!&|?:]+/g) || [];
  const set = new Set();
  for (let i = 0; i + k <= toks.length; i++) set.add(toks.slice(i, i + k).join(' '));
  return set;
}

function jaccard(a, b) {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  const [small, big] = a.size < b.size ? [a, b] : [b, a];
  for (const x of small) if (big.has(x)) inter++;
  return inter / (a.size + b.size - inter);
}

const K = 4;
const THRESH = 0.30; // tune: single-linkage merge threshold

const items = [];
for (const g of games) {
  const f = fileFor(g.slug);
  if (!fs.existsSync(f)) { console.error('MISSING', g.slug); continue; }
  const html = fs.readFileSync(f, 'utf8');
  const m = html.match(/<script>([\s\S]*?)<\/script>/);
  if (!m) continue;
  items.push({ slug: g.slug, title: g.title, cat: g.category, sh: shingles(m[1], K) });
}

// union-find
const parent = items.map((_, i) => i);
function find(x) { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; }
function union(a, b) { parent[find(a)] = find(b); }

for (let i = 0; i < items.length; i++) {
  for (let j = i + 1; j < items.length; j++) {
    if (jaccard(items[i].sh, items[j].sh) >= THRESH) union(i, j);
  }
}

const groups = {};
items.forEach((it, i) => { const r = find(i); (groups[r] = groups[r] || []).push(it); });

const clusters = Object.values(groups).filter(c => c.length >= 2)
  .sort((a, b) => b.length - a.length);

console.log(`Games analyzed: ${items.length}`);
console.log(`Clusters (size>=2) at Jaccard>=${THRESH}, k=${K}: ${clusters.length}`);
console.log('='.repeat(70));
clusters.forEach((c, idx) => {
  console.log(`\n[#${idx + 1}] size=${c.length}  cats=${[...new Set(c.map(x => x.cat))].join(',')}`);
  c.forEach(x => console.log(`   - ${x.slug}  (${x.cat})  ${x.title}`));
});

// Also dump the strongest pairwise pairs overall (top reskin candidates)
const pairs = [];
for (let i = 0; i < items.length; i++)
  for (let j = i + 1; j < items.length; j++) {
    const s = jaccard(items[i].sh, items[j].sh);
    if (s >= 0.45) pairs.push({ a: items[i].slug, b: items[j].slug, s });
  }
pairs.sort((x, y) => y.s - x.s);
console.log('\n' + '='.repeat(70));
console.log(`Strong pairs (Jaccard>=0.45): ${pairs.length}`);
pairs.slice(0, 60).forEach(p => console.log(`   ${p.s.toFixed(3)}  ${p.a}  <->  ${p.b}`));
