// Driver: run scripts_verify_one.js for every game as an isolated child process
// (so a hang/crash in one game cannot block the rest). Collect a JSON report.
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = 'D:/projects/4399like';
const games = JSON.parse(fs.readFileSync(path.join(root, 'data/games.json'), 'utf8'));
const one = path.join(root, 'scripts_verify_one.js');
const node = 'C:/Users/Awith/.workbuddy/binaries/node/versions/22.22.2/node.exe';

const results = [];
const summary = { total: games.length, missingHtml: [], noScript: [], loadErr: [], startErr: [], frameErr: [], timerErr: [], noScore: [], ok: [], hangs: [] };

for (const g of games) {
  const slug = g.slug;
  let out;
  try {
    out = execFileSync(node, [one, slug], { timeout: 4000, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  } catch (e) {
    if (e.killed || (e.signal === 'SIGTERM') || /timeout/i.test(String(e.message || ''))) {
      summary.hangs.push(slug);
      results.push({ slug, ok: false, error: 'HANG/timeout' });
      continue;
    }
    // non-timeout crash of the child (e.g. syntax) — treat as loadErr
    summary.loadErr.push(slug);
    results.push({ slug, ok: false, error: 'child-crash: ' + (e.message || '').slice(0, 200) });
    continue;
  }
  let r;
  try { r = JSON.parse(out.trim().split('\n').pop()); } catch (e) { summary.loadErr.push(slug); results.push({ slug, ok: false, error: 'bad-json' }); continue; }
  results.push(r);
  if (r.error === 'missing-html') summary.missingHtml.push(slug);
  else if (r.error === 'no-script') summary.noScript.push(slug);
  if (r.loadErr) summary.loadErr.push(slug);
  if (r.startErr) summary.startErr.push(slug);
  if (r.frameErr) summary.frameErr.push(slug);
  if (r.timerErr) summary.timerErr.push(slug);
  if (!r.hasScore) summary.noScore.push(slug);
  if (r.ok && !r.loadErr && !r.startErr && !r.frameErr && !r.timerErr) summary.ok.push(slug);
}

fs.writeFileSync(path.join(root, 'verify_report.json'), JSON.stringify({ summary, results }, null, 2));

console.log('=== VERIFY ALL (' + games.length + ' games) ===');
console.log('OK (no errors):', summary.ok.length);
console.log('missing html:', summary.missingHtml.length, summary.missingHtml);
console.log('no <script>:', summary.noScript.length, summary.noScript);
console.log('load errors:', summary.loadErr.length);
console.log('start errors:', summary.startErr.length);
console.log('frame errors:', summary.frameErr.length);
console.log('timer errors:', summary.timerErr.length);
console.log('hangs/timeouts:', summary.hangs.length, summary.hangs);
console.log('no awith-score:', summary.noScore.length);
if (summary.loadErr.length) console.log('\nLOAD ERRORS:\n' + summary.loadErr.map(s => ' - ' + s).join('\n'));
if (summary.startErr.length) console.log('\nSTART ERRORS:\n' + summary.startErr.map(s => ' - ' + s).join('\n'));
if (summary.frameErr.length) console.log('\nFRAME ERRORS:\n' + summary.frameErr.map(s => ' - ' + s).join('\n'));
if (summary.timerErr.length) console.log('\nTIMER ERRORS:\n' + summary.timerErr.map(s => ' - ' + s).join('\n'));
console.log('\nreport -> verify_report.json');
