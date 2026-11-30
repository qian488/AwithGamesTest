const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const games = require(path.resolve(__dirname, '..', 'data', 'games.json'));
const BATCH_SIZE = 20;
const allResults = [];

// Load existing progress
const progressFile = path.resolve(__dirname, '..', 'reports', 'pixel_all.json');
let existing = [];
if (fs.existsSync(progressFile)) {
  const data = JSON.parse(fs.readFileSync(progressFile, 'utf8'));
  existing = data.results || [];
  console.log(`Resuming from ${existing.length} already tested`);
}

const doneSet = new Set(existing.map(r => r.slug));
const remaining = games.map(g => g.slug).filter(s => !doneSet.has(s));

console.log(`Testing ${remaining.length} remaining games in batches of ${BATCH_SIZE}...\n`);

for (let i = 0; i < remaining.length; i += BATCH_SIZE) {
  const batch = remaining.slice(i, i + BATCH_SIZE);
  const batchStr = batch.join(',');

  console.log(`--- Batch ${Math.floor(i/BATCH_SIZE)+1}: ${batch.join(', ')} ---`);

  for (const slug of batch) {
    try {
      const out = execSync(
        `node scripts/pixel_test.js ${slug}`,
        { cwd: path.resolve(__dirname, '..'), timeout: 30000, encoding: 'utf8' }
      );
      // Parse the output line: [1/1] 🟢 snake: 45.62% (interactive)
      const match = out.match(/\[1\/1\]\s+(\S+)\s+(\S+):\s+([\d.]+)%\s+\((\S+)\)/);
      if (match) {
        const r = { status: match[4], slug: match[2], changePercent: parseFloat(match[3]) };
        allResults.push(r);
        const icon = r.status === 'interactive' ? '🟢' :
                     r.status === 'minor_change' ? '🟡' :
                     r.status === 'static' ? '🟠' :
                     r.status === 'no_change' ? '🔴' : '❌';
        console.log(`  ${icon} ${r.slug}: ${r.changePercent}%`);
      } else {
        allResults.push({ slug, status: 'parse_error' });
        console.log(`  ❌ ${slug}: parse error`);
      }
    } catch (e) {
      allResults.push({ slug, status: 'error', error: (e.message || '').substring(0, 50) });
      console.log(`  ❌ ${slug}: error`);
    }
  }

  // Save progress after each batch
  const combined = [...existing, ...allResults];
  fs.writeFileSync(progressFile, JSON.stringify({
    total: games.length,
    done: combined.length,
    interactive: combined.filter(r => r.status === 'interactive').length,
    minor_change: combined.filter(r => r.status === 'minor_change').length,
    static: combined.filter(r => r.status === 'static').length,
    no_change: combined.filter(r => r.status === 'no_change').length,
    error: combined.filter(r => r.status === 'error').length,
    results: combined,
  }, null, 2));
  console.log(`  [saved ${combined.length}/${games.length}]\n`);
}

const combined = [...existing, ...allResults];
console.log('\n=== FINAL SUMMARY ===');
console.log(`🟢 interactive: ${combined.filter(r => r.status === 'interactive').length}`);
console.log(`🟡 minor_change: ${combined.filter(r => r.status === 'minor_change').length}`);
console.log(`🟠 static: ${combined.filter(r => r.status === 'static').length}`);
console.log(`🔴 no_change: ${combined.filter(r => r.status === 'no_change').length}`);
console.log(`❌ error: ${combined.filter(r => r.status === 'error').length}`);
