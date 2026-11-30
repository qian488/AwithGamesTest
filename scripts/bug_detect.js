const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const REPORTS = path.resolve(__dirname, '..', 'reports');

async function deepTest(page, slug) {
  const htmlPath = `file:///${path.resolve(__dirname, '..', 'public', 'samples', `${slug}.html`).replace(/\\/g, '/')}`;
  const errors = [];
  const warnings = [];
  let loaded = false;

  page.removeAllListeners('console');
  page.removeAllListeners('pageerror');

  // Collect console messages
  page.on('console', msg => {
    const t = msg.type();
    const text = msg.text();
    if (t === 'error') errors.push(text.substring(0, 120));
    else if (t === 'warning') warnings.push(text.substring(0, 120));
  });

  page.on('pageerror', err => {
    errors.push(`PAGE_ERROR: ${(err.message || '').substring(0, 120)}`);
  });

  try {
    await page.goto(htmlPath, { waitUntil: 'domcontentloaded', timeout: 6000 });
    await new Promise(r => setTimeout(r, 1500));

    // Check for broken DOM
    const domInfo = await page.evaluate(() => {
      const canvas = document.querySelectorAll('canvas');
      const body = document.body;
      return {
        canvasCount: canvas.length,
        canvasSize: canvas.length > 0 ? `${canvas[0].width}x${canvas[0].height}` : 'none',
        bodySize: `${body.scrollWidth}x${body.scrollHeight}`,
        title: document.title,
        hasScripts: document.querySelectorAll('script').length,
      };
    });

    loaded = true;

    // Try clicking start
    await page.evaluate(() => {
      const b = [...document.querySelectorAll('button')].find(b =>
        /开始|start|play|new|再来|重来/i.test(b.textContent)
      );
      if (b) b.click();
    });
    await new Promise(r => setTimeout(r, 800));

    // Quick interaction
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press('Space');
      await page.mouse.click(100 + Math.random() * 280, 200 + Math.random() * 400);
      await new Promise(r => setTimeout(r, 150));
    }

    await new Promise(r => setTimeout(r, 500));

    // Check for errors after interaction
    const postErrors = errors.length;

    return {
      slug,
      loaded,
      domInfo,
      errors,
      warnings: warnings.slice(0, 5),
      hasCriticalError: errors.some(e =>
        e.includes('PAGE_ERROR') || e.includes('TypeError') || e.includes('ReferenceError')
      ),
    };
  } catch (e) {
    return {
      slug,
      loaded: false,
      error: (e.message || '').substring(0, 100),
      errors,
      hasCriticalError: true,
    };
  }
}

async function main() {
  const games = require(path.resolve(__dirname, '..', 'data', 'games.json'));
  const allSlugs = games.map(g => g.slug);

  console.log(`Deep-testing ${allSlugs.length} games for bugs...\n`);

  const browser = await puppeteer.launch({
    executablePath: CHROME, headless: true,
    args: ['--no-sandbox', '--disable-gpu'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 480, height: 800 });

  const results = [];
  const buggy = [];
  const noCanvas = [];
  const jsErrors = [];

  for (let i = 0; i < allSlugs.length; i++) {
    const r = await deepTest(page, allSlugs[i]);
    results.push(r);

    if (r.hasCriticalError) {
      buggy.push(r);
      console.log(`[BUG] ${r.slug}: ${r.errors.find(e => e.includes('PAGE_ERROR') || e.includes('TypeError'))?.substring(0, 80)}`);
    } else if (r.loaded && r.domInfo.canvasCount === 0) {
      noCanvas.push(r);
      console.log(`[NO_CANVAS] ${r.slug}`);
    } else if (!r.loaded) {
      buggy.push(r);
      console.log(`[FAIL] ${r.slug}: ${r.error}`);
    }

    if ((i + 1) % 50 === 0) {
      fs.writeFileSync(path.join(REPORTS, 'bug_progress.json'),
        JSON.stringify({ done: i + 1, total: allSlugs.length, buggy: buggy.length, noCanvas: noCanvas.length }, null, 2));
    }
  }

  await browser.close();

  // Final report
  const report = {
    total: results.length,
    buggy: buggy.map(r => ({ slug: r.slug, errors: r.errors, error: r.error })),
    noCanvas: noCanvas.map(r => ({ slug: r.slug, domInfo: r.domInfo })),
    clean: results.filter(r => !r.hasCriticalError && r.loaded && r.domInfo.canvasCount > 0).length,
  };

  fs.writeFileSync(path.join(REPORTS, 'bug_report.json'), JSON.stringify(report, null, 2));

  console.log('\n=== BUG REPORT ===');
  console.log(`Total games: ${report.total}`);
  console.log(`Clean: ${report.clean}`);
  console.log(`Buggy (JS errors): ${report.buggy.length}`);
  console.log(`No canvas: ${report.noCanvas.length}`);

  if (report.buggy.length > 0) {
    console.log('\nBuggy games:');
    report.buggy.forEach(b => {
      console.log(`  ${b.slug}:`);
      b.errors.forEach(e => console.log(`    - ${e}`));
    });
  }
}

main().catch(e => { console.error(e); process.exit(1); });
