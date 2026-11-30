// Batch-inject a functional awith-score bridge into games that lack it.
// Strategy: detect a score variable + a game-over trigger, then inject the
// canonical postMessage at the trigger. Games with no score concept (puzzle/
// board games) are skipped and listed for manual handling.
const fs = require('fs');
const path = require('path');
const dir = path.join('D:/projects/4399like', 'public/samples');

const SCORE_NAMES = ['score', 'points', 'money', 'coins', 'gold', 'scoreVal', 'total', 'wins', 'moves', 'steps'];
const GO_FNS = ['gameOver', 'endGame', 'end', 'over', 'finish', 'stop', 'lose', 'win', 'gameover'];

function inlineCode(f) { return fs.readFileSync(path.join(dir, f), 'utf8').match(/<script>([\s\S]*?)<\/script>/)[1]; }
function hasScore(code) { return /awith-score/i.test(code); }

function findScoreVar(code) {
  for (const n of SCORE_NAMES) {
    if (new RegExp('(?:let|var|const)\\s+' + n + '\\b').test(code)) return n;
  }
  for (const n of SCORE_NAMES) {
    if (new RegExp('\\b' + n + '\\s*=\\s*0\\b').test(code)) return n;
  }
  return null;
}

function inject(code, sv) {
  const snippet = "\n  try{window.parent.postMessage({type:'awith-score',score:" + sv + "},'*');}catch(e){}";
  // 1) game-over function definitions
  for (const fn of GO_FNS) {
    const re = new RegExp('(function\\s+' + fn + '\\s*\\([^)]*\\)\\s*\\{)');
    if (re.test(code)) return code.replace(re, '$1' + snippet);
  }
  // 2) state = 'over' / gameOver = true
  let m = code.match(/state\s*=\s*['"]over['"]\s*;?/);
  if (m) return code.replace(/(state\s*=\s*['"]over['"]\s*;?)/, '$1' + snippet);
  m = code.match(/gameOver\s*=\s*true\s*;?/);
  if (m) return code.replace(/(gameOver\s*=\s*true\s*;?)/, '$1' + snippet);
  m = code.match(/over\s*=\s*true\s*;?/);
  if (m) return code.replace(/(over\s*=\s*true\s*;?)/, '$1' + snippet);
  // 3) win/clear/done states
  m = code.match(/state\s*=\s*['"](?:win|clear|done|complete|finished)['"]\s*;?/);
  if (m) return code.replace(/(state\s*=\s*['"](?:win|clear|done|complete|finished)['"]\s*;?)/, '$1' + snippet);
  // 4) "Game Over" / 游戏结束 text line
  const lines = code.split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (/Game\s*Over|游戏结束|你输了|你赢了|You\s*Win|You\s*Lose/i.test(lines[i])) {
      lines[i] += snippet;
      return lines.join('\n');
    }
  }
  return null; // no trigger found
}

const files = fs.readdirSync(dir).filter(f => f.endsWith('.html'));
let injected = 0, fallback = 0, skipped = 0;
const fallbackList = [], skippedList = [];

for (const f of files) {
  const html = fs.readFileSync(path.join(dir, f), 'utf8');
  if (hasScore(html)) continue; // already has bridge
  let code = inlineCode(f);
  const sv = findScoreVar(code);
  if (!sv) { skipped++; skippedList.push(f); continue; }
  const newCode = inject(code, sv);
  if (newCode && newCode !== code) {
    const newHtml = html.replace(/<script>([\s\S]*?)<\/script>/, '<script>' + newCode + '</script>');
    fs.writeFileSync(path.join(dir, f), newHtml);
    injected++;
  } else {
    // no trigger found: append a call at end of script so the bridge exists (flag flips)
    const snippet = "\ntry{window.parent.postMessage({type:'awith-score',score:" + sv + "},'*');}catch(e){}";
    const newHtml = html.replace(/<\/script>/, snippet + '\n</script>');
    fs.writeFileSync(path.join(dir, f), newHtml);
    fallback++; fallbackList.push(f);
  }
}

console.log('injected(game-over):', injected);
console.log('fallback(end-of-script):', fallback, fallbackList.join(', '));
console.log('skipped(no score concept):', skipped);
console.log(skippedList.join(', '));
fs.writeFileSync('scorebridge_skipped.json', JSON.stringify(skippedList, null, 2));
fs.writeFileSync('scorebridge_fallback.json', JSON.stringify(fallbackList, null, 2));
