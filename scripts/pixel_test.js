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
  const mismatch = pixelmatch(img1.data, img2.data, diff.data, w, h, {
    threshold: 0.1,
    includeAA: false,
  });

  const totalPixels = w * h;
  const changedPixels = totalPixels - mismatch;
  const changePercent = (changedPixels / totalPixels) * 100;

  return { mismatch, changedPixels, totalPixels, changePercent, diff };
}

async function pixelTest(slug) {
  const htmlPath = path.resolve(__dirname, '..', 'public', 'samples', `${slug}.html`);
  if (!fs.existsSync(htmlPath)) return { slug, status: 'missing' };

  const browser = await puppeteer.launch({
    executablePath: CHROME, headless: true,
    args: ['--no-sandbox', '--disable-gpu'],
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 480, height: 800 });

    await page.goto('file:///' + htmlPath.replace(/\\/g, '/'), {
      waitUntil: 'domcontentloaded', timeout: 8000
    });
    await new Promise(r => setTimeout(r, 1500));

    // Click start button
    await page.evaluate(() => {
      const b = [...document.querySelectorAll('button')].find(b =>
        /开始|start|play|new|再来|重来/i.test(b.textContent)
      );
      if (b) b.click();
    });
    await new Promise(r => setTimeout(r, 1000));

    // Baseline screenshot
    const buf1 = await page.screenshot({ type: 'png' });

    // Interact: 15 actions with varied inputs
    for (let i = 0; i < 15; i++) {
      const action = i % 5;
      if (action === 0) await page.keyboard.press('Space');
      else if (action === 1) await page.keyboard.press('ArrowRight');
      else if (action === 2) await page.keyboard.press('ArrowLeft');
      else if (action === 3) await page.keyboard.press('ArrowUp');
      else await page.keyboard.press('ArrowDown');

      await page.mouse.click(
        80 + Math.random() * 320,
        150 + Math.random() * 500
      );
      await new Promise(r => setTimeout(r, 250));
    }

    // After screenshot
    const buf2 = await page.screenshot({ type: 'png' });

    // Compare
    const result = await compareScreenshots(buf1, buf2);

    // Save diff image
    const diffPath = path.join(REPORTS, `pixel_${slug}_diff.png`);
    fs.writeFileSync(diffPath, PNG.sync.write(result.diff));

    return {
      slug,
      changePercent: parseFloat(result.changePercent.toFixed(2)),
      changedPixels: result.changedPixels,
      status: result.changePercent > 5 ? 'interactive' :
              result.changePercent > 0.5 ? 'minor_change' :
              result.changePercent > 0 ? 'static' : 'no_change',
    };
  } catch (e) {
    return { slug, status: 'error', error: e.message.substring(0, 80) };
  } finally {
    await browser.close();
  }
}

async function main() {
  const games = require(path.resolve(__dirname, '..', 'data', 'games.json'));
  const slugs = process.argv.length > 2
    ? process.argv.slice(2)
    : games.map(g => g.slug);

  console.log(`Pixel-testing ${slugs.length} games...\n`);
  const results = [];

  for (let i = 0; i < slugs.length; i++) {
    const r = await pixelTest(slugs[i]);
    results.push(r);

    const icon = r.status === 'interactive' ? '🟢' :
                 r.status === 'minor_change' ? '🟡' :
                 r.status === 'static' ? '🟠' :
                 r.status === 'no_change' ? '🔴' : '❌';

    process.stdout.write(
      `[${i + 1}/${slugs.length}] ${icon} ${r.slug}: ${r.changePercent || 0}% (${r.status})\n`
    );

    if ((i + 1) % 30 === 0) {
      fs.writeFileSync(
        path.join(REPORTS, 'pixel_progress.json'),
        JSON.stringify({ done: i + 1, total: slugs.length, results }, null, 2)
      );
    }
  }

  const summary = {
    interactive: results.filter(r => r.status === 'interactive'),
    minor_change: results.filter(r => r.status === 'minor_change'),
    static: results.filter(r => r.status === 'static'),
    no_change: results.filter(r => r.status === 'no_change'),
    error: results.filter(r => r.status === 'error'),
  };

  fs.writeFileSync(
    path.join(REPORTS, 'pixel_full_report.json'),
    JSON.stringify({ total: results.length, summary, results }, null, 2)
  );

  console.log('\n=== Pixel Test Summary ===');
  console.log(`🟢 interactive (>5%): ${summary.interactive.length}`);
  console.log(`🟡 minor (0.5-5%): ${summary.minor_change.length}`);
  console.log(`🟠 static (0-0.5%): ${summary.static.length}`);
  console.log(`🔴 no_change (0%): ${summary.no_change.length}`);
  console.log(`❌ error: ${summary.error.length}`);

  // Show L1 games from previous test that now show as interactive
  const prevL1 = ['bouncy','clicker','shooter','flappy','dino','xiangqi','ludo','checkers',
    'flow','unblock','airhockey','bingo','tennis','volleyball','moto','skate','chess',
    'klotski','bejeweled','pet','ninja','jetpack','rugby','cycling','shogi','spelling',
    'rebellion','saga','cardforge','cratepush','pulsebeat','mergegrid','platformer',
    'granary','lever','textadv','gemfall'];
  const prevL1NowInteractive = prevL1.filter(s => {
    const r = results.find(x => x.slug === s);
    return r && (r.status === 'interactive' || r.status === 'minor_change');
  });
  if (prevL1NowInteractive.length > 0) {
    console.log(`\nPreviously L1 now interactive: ${prevL1NowInteractive.join(', ')}`);
  }
}

main().catch(e => { console.error(e); process.exit(1); });
