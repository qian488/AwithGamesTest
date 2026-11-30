const puppeteer = require('puppeteer-core');
const { PNG } = require('pngjs');
const path = require('path');
const fs = require('fs');

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const REPORTS = path.resolve(__dirname, '..', 'reports');

async function compareScreenshots(buf1, buf2) {
  const pixelmatch = (await import('pixelmatch')).default;
  const img1 = PNG.sync.read(buf1);
  const img2 = PNG.sync.read(buf2);
  const w = Math.min(img1.width, img2.width);
  const h = Math.min(img1.height, img2.height);
  const diff = new PNG({ width: w, height: h });
  const mismatch = pixelmatch(img1.data, img2.data, diff.data, w, h, { threshold: 0.1, includeAA: false });
  return { changePercent: ((w * h - mismatch) / (w * h) * 100) };
}

async function testOne(page, slug) {
  const htmlPath = `file:///${path.resolve(__dirname, '..', 'public', 'samples', `${slug}.html`).replace(/\\/g, '/')}`;
  try {
    await page.goto(htmlPath, { waitUntil: 'domcontentloaded', timeout: 6000 });
    await new Promise(r => setTimeout(r, 1200));

    // Click start
    await page.evaluate(() => {
      const b = [...document.querySelectorAll('button')].find(b =>
        /开始|start|play|new|再来|重来/i.test(b.textContent)
      );
      if (b) b.click();
    });
    await new Promise(r => setTimeout(r, 800));

    const buf1 = await page.screenshot({ type: 'png' });

    // 15 mixed interactions
    for (let i = 0; i < 15; i++) {
      const keys = ['Space','ArrowRight','ArrowLeft','ArrowUp','ArrowDown'];
      await page.keyboard.press(keys[i % 5]);
      await page.mouse.click(80 + Math.random() * 320, 150 + Math.random() * 500);
      await new Promise(r => setTimeout(r, 200));
    }

    const buf2 = await page.screenshot({ type: 'png' });
    const { changePercent } = await compareScreenshots(buf1, buf2);

    return {
      slug,
      changePercent: parseFloat(changePercent.toFixed(2)),
      status: changePercent > 5 ? 'interactive' :
              changePercent > 0.5 ? 'minor_change' :
              changePercent > 0 ? 'static' : 'no_change',
    };
  } catch (e) {
    return { slug, status: 'error', error: (e.message || '').substring(0, 60) };
  }
}

async function main() {
  const games = require(path.resolve(__dirname, '..', 'data', 'games.json'));
  const allSlugs = games.map(g => g.slug);

  // Load existing progress
  const progressFile = path.resolve(REPORTS, 'pixel_all.json');
  let existing = [];
  if (fs.existsSync(progressFile)) {
    const d = JSON.parse(fs.readFileSync(progressFile, 'utf8'));
    existing = d.results || [];
  }
  const doneSet = new Set(existing.map(r => r.slug));
  const remaining = allSlugs.filter(s => !doneSet.has(s));

  console.log(`Total: ${allSlugs.length}, Done: ${existing.length}, Remaining: ${remaining.length}`);
  if (remaining.length === 0) { console.log('All done!'); return; }

  const browser = await puppeteer.launch({
    executablePath: CHROME, headless: true,
    args: ['--no-sandbox', '--disable-gpu'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 480, height: 800 });

  const newResults = [];
  for (let i = 0; i < remaining.length; i++) {
    const r = await testOne(page, remaining[i]);
    newResults.push(r);
    const icon = r.status === 'interactive' ? '🟢' : r.status === 'minor_change' ? '🟡' :
                 r.status === 'static' ? '🟠' : r.status === 'no_change' ? '🔴' : '❌';
    process.stdout.write(`[${i+1}/${remaining.length}] ${icon} ${r.slug}: ${r.changePercent||0}% (${r.status})\n`);

    // Save every 25
    if ((i + 1) % 25 === 0 || i === remaining.length - 1) {
      const combined = [...existing, ...newResults];
      const summary = {
        total: allSlugs.length, done: combined.length,
        interactive: combined.filter(r => r.status === 'interactive').length,
        minor_change: combined.filter(r => r.status === 'minor_change').length,
        static: combined.filter(r => r.status === 'static').length,
        no_change: combined.filter(r => r.status === 'no_change').length,
        error: combined.filter(r => r.status === 'error').length,
      };
      fs.writeFileSync(progressFile, JSON.stringify({ ...summary, results: combined }, null, 2));
    }
  }

  await browser.close();

  const combined = [...existing, ...newResults];
  console.log('\n=== FINAL SUMMARY ===');
  console.log(`🟢 interactive: ${combined.filter(r => r.status === 'interactive').length}`);
  console.log(`🟡 minor_change: ${combined.filter(r => r.status === 'minor_change').length}`);
  console.log(`🟠 static: ${combined.filter(r => r.status === 'static').length}`);
  console.log(`🔴 no_change: ${combined.filter(r => r.status === 'no_change').length}`);
  console.log(`❌ error: ${combined.filter(r => r.status === 'error').length}`);

  // List non-interactive
  const nonInteractive = combined.filter(r => r.status !== 'interactive');
  if (nonInteractive.length > 0) {
    console.log('\nNon-interactive games:');
    nonInteractive.forEach(r => console.log(`  ${r.slug} (${r.status}: ${r.changePercent||0}%)`));
  }
}

main().catch(e => { console.error(e); process.exit(1); });
