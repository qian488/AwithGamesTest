// Analyze games lacking an awith-score bridge: find score var name + game-over
// trigger patterns so we can inject a postMessage reliably.
const fs = require('fs');
const path = require('path');

const dir = path.join('D:/projects/4399like', 'public/samples');
const files = fs.readdirSync(dir).filter(f => f.endsWith('.html'));

function inlineCode(f) {
  const html = fs.readFileSync(path.join(dir, f), 'utf8');
  const m = html.match(/<script>([\s\S]*?)<\/script>/);
  return m ? m[1] : '';
}

const noScore = [];
const withScore = [];
for (const f of files) {
  const code = inlineCode(f);
  if (/awith-score/i.test(code)) withScore.push(f);
  else noScore.push({ f, code });
}

console.log('total files:', files.length, '| with score:', withScore.length, '| NO score:', noScore.length);

// How do the WITH-score games actually post? show distinct patterns.
const patterns = {};
for (const f of withScore) {
  const code = inlineCode(f);
  const ms = code.match(/awith-score[^;]*?score[^;]*;/g) || code.match(/postMessage\(\{[^}]*awith-score[^}]*\}[^;]*;/g) || [];
  for (const s of ms) {
    const key = s.replace(/\s+/g, ' ').replace(/score\s*[:=]\s*[^,;]+/, 'score:<X>').slice(0, 80);
    patterns[key] = (patterns[key] || 0) + 1;
  }
}
console.log('\n--- with-score postMessage patterns (top) ---');
Object.entries(patterns).sort((a, b) => b[1] - a[1]).slice(0, 15).forEach(([k, v]) => console.log(v, k));

// For noScore games, detect score var + game-over markers.
function detect(code) {
  const hasScoreVar = /(?:let|var|const)\s+score\b|score\s*=\s*0|score\s*\+=|score\+\+|score\s*--/.test(code);
  const gameOverFn = /function\s+gameOver|function\s+endGame|function\s+end\b|gameOver\s*\(\)|endGame\s*\(\)|\.gameOver\b/.test(code);
  const overFlag = /gameOver\s*=\s*true|state\s*=\s*['"]over['"]|state\s*=\s*['"]gameover['"]|over\s*=\s*true/.test(code);
  const overText = /Game\s*Over|游戏结束|你输了|你赢了|You\s*Win|You\s*Lose|GAME\s*OVER/i.test(code);
  const canvas = /getContext\s*\(|canvas|requestAnimationFrame/.test(code);
  const fnCount = (code.match(/function\s+\w+/g) || []).length;
  return { hasScoreVar, gameOverFn, overFlag, overText, canvas, fnCount };
}

const buckets = { scoreVar_only: 0, goFn_only: 0, both: 0, neither: 0 };
const sample = [];
for (const { f, code } of noScore) {
  const d = detect(code);
  const tag = d.hasScoreVar && (d.gameOverFn || d.overFlag || d.overText) ? 'both'
    : d.hasScoreVar ? 'scoreVar_only'
    : (d.gameOverFn || d.overFlag || d.overText) ? 'goFn_only' : 'neither';
  buckets[tag]++;
  if (sample.length < 25) sample.push({ f, ...d });
}

console.log('\n--- detection buckets ---');
console.log(JSON.stringify(buckets, null, 2));

console.log('\n--- sample of NO-score games ---');
for (const s of sample) {
  console.log(`${s.f.padEnd(22)} scoreVar=${s.hasScoreVar?1:0} goFn=${s.gameOverFn?1:0} overFlag=${s.overFlag?1:0} overText=${s.overText?1:0} canvas=${s.canvas?1:0} fns=${s.fnCount}`);
}

// List games with NEITHER score var nor gameover marker (hardest).
const neither = noScore.filter(({ code }) => { const d = detect(code); return !d.hasScoreVar && !d.gameOverFn && !d.overFlag && !d.overText; }).map(x => x.f);
console.log('\n--- NEITHER (count=' + neither.length + ') ---');
console.log(neither.join(', '));
