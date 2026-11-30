const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const REPORTS = path.resolve(__dirname, '..', 'reports');
const allGames = require(path.resolve(__dirname, '..', 'data', 'games.json'));

async function quickTest(slug) {
  const htmlPath = path.resolve(__dirname, '..', 'public', 'samples', `${slug}.html`);
  if (!fs.existsSync(htmlPath)) return { slug, ok: false, err: 'no file' };

  const browser = await puppeteer.launch({
    executablePath: CHROME, headless: true,
    args: ['--no-sandbox', '--disable-gpu'],
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 480, height: 800 });

    const url = `file:///${htmlPath.replace(/\\/g, '/')}`;
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 6000 });
    await new Promise(r => setTimeout(r, 600));

    const info = await page.evaluate(() => {
      const c = document.querySelector('canvas');
      return {
        title: document.title,
        hasCanvas: !!c,
        bodyLen: document.body.innerText.length,
      };
    });

    // Click start
    await page.evaluate(() => {
      const b = [...document.querySelectorAll('button')].find(b =>
        /开始|start|play|new|再来|重来/i.test(b.textContent)
      );
      if (b) b.click();
    });
    await new Promise(r => setTimeout(r, 800));

    // Quick interaction burst
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press(['Space','ArrowRight','ArrowLeft','ArrowUp','ArrowDown'][i]);
      await new Promise(r => setTimeout(r, 100));
    }

    // Screenshot
    await page.screenshot({ path: path.join(REPORTS, `all_${slug}.png`) });

    return { slug, ok: true, title: info.title, canvas: info.hasCanvas };
  } catch (e) {
    return { slug, ok: false, err: e.message.substring(0, 60) };
  } finally {
    await browser.close();
  }
}

async function main() {
  const slugs = allGames.map(g => g.slug);
  console.log(`Testing ${slugs.length} games...\n`);

  const results = [];
  const batchSize = 1;

  for (let i = 0; i < slugs.length; i++) {
    const r = await quickTest(slugs[i]);
    results.push(r);
    const icon = r.ok ? '✓' : '✗';
    const line = `[${i+1}/${slugs.length}] ${icon} ${r.slug}: ${r.title || r.err}`;
    process.stdout.write(line + '\n');

    // Write progress every 10 games
    if ((i + 1) % 10 === 0 || i === slugs.length - 1) {
      fs.writeFileSync(
        path.join(REPORTS, 'full_test_progress.json'),
        JSON.stringify({ done: i + 1, total: slugs.length, results }, null, 2)
      );
    }
  }

  const passed = results.filter(r => r.ok).length;
  const failed = results.filter(r => !r.ok);

  fs.writeFileSync(
    path.join(REPORTS, 'full_test_report.json'),
    JSON.stringify({ total: results.length, passed, failed: failed.length, results }, null, 2)
  );

  console.log(`\n=== DONE ===`);
  console.log(`Passed: ${passed}/${results.length}`);
  if (failed.length > 0) {
    console.log(`Failed (${failed.length}):`);
    failed.forEach(f => console.log(`  ${f.slug}: ${f.err}`));
  }
}

main().catch(e => { console.error(e); process.exit(1); });
