const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const REMAINING = ['rebellion','diplomacy','fortress','crusade','nomad','dynasty','saga','mythos','tavern','caravan','alchemist','ranger','goblin','nova-defense','ballistic','cardforge','cratepush','pulsebeat','mergegrid','bullethell','platformer','granary','lever','textadv','gemfall','catfish'];

async function realTest(slug) {
  const htmlPath = path.resolve(__dirname, '..', 'public', 'samples', `${slug}.html`);
  if (!fs.existsSync(htmlPath)) return { slug, level: 0, reason: 'no file' };
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--disable-gpu'] });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 480, height: 800 });
    await page.goto('file:///' + htmlPath.replace(/\\/g, '/'), { waitUntil: 'domcontentloaded', timeout: 6000 });
    await new Promise(r => setTimeout(r, 800));
    await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(b => /开始|start|play|new|再来|重来/i.test(b.textContent)); if (b) b.click(); });
    await new Promise(r => setTimeout(r, 1500));
    const before = await page.evaluate(() => document.body.innerText);
    for (let i = 0; i < 10; i++) {
      await page.keyboard.press(['Space', 'ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'][i % 5]);
      await page.mouse.click(100 + Math.random() * 280, 200 + Math.random() * 400);
      await new Promise(r => setTimeout(r, 200));
    }
    const after = await page.evaluate(() => document.body.innerText);
    const sc = await page.evaluate(() => {
      const spans = document.querySelectorAll('span');
      for (const s of spans) { const v = parseInt(s.textContent); if (!isNaN(v) && v > 0) return { f: true, v }; }
      return { f: false, v: 0 };
    });
    let level = 1;
    if (before !== after) level = 2;
    if (sc.f) level = 3;
    return { slug, level, score: sc.v };
  } catch (e) { return { slug, level: 0 }; } finally { await browser.close(); }
}

(async () => {
  const results = [];
  for (let i = 0; i < REMAINING.length; i++) {
    const r = await realTest(REMAINING[i]);
    results.push(r);
    process.stdout.write(`[${i + 1}/${REMAINING.length}] L${r.level} ${r.slug}${r.score > 0 ? ' s=' + r.score : ''}\n`);
  }
  const l3 = results.filter(r => r.level === 3);
  const l2 = results.filter(r => r.level === 2);
  const l1 = results.filter(r => r.level === 1);
  console.log(`\nL3:${l3.length} L2:${l2.length} L1:${l1.length}`);
  console.log('L3:', l3.map(r => r.slug).join(', '));
  fs.writeFileSync(path.resolve(__dirname, '..', 'reports', 'real_p3.json'), JSON.stringify(results, null, 2));
})();
