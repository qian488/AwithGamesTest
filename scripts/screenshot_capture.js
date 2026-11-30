const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const REPORTS = path.resolve(__dirname, '..', 'reports');
const SCREENSHOTS = path.join(REPORTS, 'screenshots');

async function captureGame(page, slug) {
  const htmlPath = `file:///${path.resolve(__dirname, '..', 'public', 'samples', `${slug}.html`).replace(/\\/g, '/')}`;
  const screenshots = [];
  
  try {
    await page.goto(htmlPath, { waitUntil: 'domcontentloaded', timeout: 6000 });
    await new Promise(r => setTimeout(r, 1200));
    
    // Screenshot 1: Initial state
    const s1 = path.join(SCREENSHOTS, `${slug}_01_initial.png`);
    await page.screenshot({ path: s1, type: 'png' });
    screenshots.push(s1);
    
    // Click start
    await page.evaluate(() => {
      const b = [...document.querySelectorAll('button')].find(b =>
        /开始|start|play|new|再来|重来/i.test(b.textContent)
      );
      if (b) b.click();
    });
    await new Promise(r => setTimeout(r, 800));
    
    // Screenshot 2: After start
    const s2 = path.join(SCREENSHOTS, `${slug}_02_playing.png`);
    await page.screenshot({ path: s2, type: 'png' });
    screenshots.push(s2);
    
    // Play a bit
    for (let i = 0; i < 8; i++) {
      const keys = ['Space', 'ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'];
      await page.keyboard.press(keys[i % 5]);
      await page.mouse.click(80 + Math.random() * 320, 150 + Math.random() * 500);
      await new Promise(r => setTimeout(r, 200));
    }
    
    // Screenshot 3: After interaction
    const s3 = path.join(SCREENSHOTS, `${slug}_03_interacted.png`);
    await page.screenshot({ path: s3, type: 'png' });
    screenshots.push(s3);
    
    // Get game info
    const info = await page.evaluate(() => ({
      title: document.title,
      canvasCount: document.querySelectorAll('canvas').length,
      buttonCount: document.querySelectorAll('button').length,
      hasText: document.body.innerText.length > 0,
      bodyText: document.body.innerText.substring(0, 200),
    }));
    
    return { slug, status: 'ok', screenshots, info };
  } catch (e) {
    return { slug, status: 'error', error: (e.message || '').substring(0, 80), screenshots };
  }
}

async function main() {
  // Create screenshots directory
  if (!fs.existsSync(SCREENSHOTS)) fs.mkdirSync(SCREENSHOTS, { recursive: true });
  
  const games = require(path.resolve(__dirname, '..', 'data', 'games.json'));
  const batch = process.argv.length > 2 
    ? process.argv.slice(2).map(s => parseInt(s) || 0).filter(n => n > 0).map(n => games[n-1])
    : games.slice(0, 20); // First 20 by default
  
  const slugs = batch.map(g => g.slug);
  console.log(`Capturing ${slugs.length} games...\n`);
  
  const browser = await puppeteer.launch({
    executablePath: CHROME, headless: true,
    args: ['--no-sandbox', '--disable-gpu'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 480, height: 800 });
  
  const results = [];
  for (let i = 0; i < slugs.length; i++) {
    const r = await captureGame(page, slugs[i]);
    results.push(r);
    const icon = r.status === 'ok' ? '✅' : '❌';
    console.log(`[${i+1}/${slugs.length}] ${icon} ${r.slug} (${r.screenshots.length} screenshots)`);
  }
  
  await browser.close();
  
  // Save manifest
  const manifest = {
    total: results.length,
    success: results.filter(r => r.status === 'ok').length,
    failed: results.filter(r => r.status !== 'ok').length,
    results,
  };
  fs.writeFileSync(path.join(SCREENSHOTS, 'manifest.json'), JSON.stringify(manifest, null, 2));
  
  console.log(`\nDone! ${manifest.success} captured, ${manifest.failed} failed`);
  console.log(`Screenshots saved to: ${SCREENSHOTS}`);
}

main().catch(e => { console.error(e); process.exit(1); });
