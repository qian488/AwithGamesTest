const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

function patchGameHtml(html, slug) {
  // Inject state exposure into game's IIFE - expose bird/pipes/over to window.__G
  if (slug === 'flappy') {
    html = html.replace(
      'let W,H,bird,pipes,score,over,raf,gap=180',
      'let W,H,bird,pipes,score,over,raf,gap=180'
    );
    html = html.replace(
      'function loop(){',
      'function loop(){try{window.__G={bird:{...bird},pipes:pipes.map(p=>({x:p.x,gapY:p.gapY})),score,over,gap,H:cv.height,W:cv.width};}catch(e){}'
    );
    html = html.replace(
      'function flap(){if(over){reset();return;}bird.vy=-5.0;}',
      'function flap(){if(over){reset();return;}bird.vy=-5.0;}window.__flap=function(){flap();};window.__reset=function(){reset();};'
    );
  } else if (slug === 'snake') {
    html = html.replace(
      'function step1(){',
      'function step1(){try{window.__G={snake:snake.map(s=>({...s})),food:{...food},dir:{...dir},score,over,N};}catch(e){}'
    );
    html = html.replace(
      /const MAP=/,
      'window.__changeDir=(nx,ny)=>{if(!(nx===-dir.x&&ny===-dir.y)){next={x:nx,y:ny};}};const MAP='
    );
  } else if (slug === 'tetris') {
    html = html.replace(
      /let cell,W,H,board,cur,curX,curY,curColor,score,over,drop=0,speed=\d+/,
      '$&;window.__G={get score(){return score},get over(){return over}};window.__action=(k)=>{const e=new KeyboardEvent("keydown",{code:k,bubbles:true});document.dispatchEvent(e);};'
    );
  }
  return html;
}

async function testFlappySmart(page, duration = 15000) {
  await page.evaluate(() => { window.__G = null; });
  const start = Date.now();
  let lastScore = 0;
  let bestScore = 0;
  let deaths = 0;

  while (Date.now() - start < duration) {
    const g = await page.evaluate(() => window.__G);
    if (!g) { await new Promise(r => setTimeout(r, 50)); continue; }

    if (g.over) {
      deaths++;
      await page.evaluate(() => window.__reset());
      await new Promise(r => setTimeout(r, 300));
      continue;
    }

    if (g.score > lastScore) {
      lastScore = g.score;
      if (g.score > bestScore) bestScore = g.score;
    }

    // Find the next pipe the bird needs to pass
    const bird = g.bird;
    const nextPipe = g.pipes.find(p => p.x + 52 > bird.x);
    if (nextPipe) {
      const gapCenter = nextPipe.gapY;
      const birdTargetY = gapCenter; // aim for center of gap
      if (bird.y > birdTargetY - 20) {
        await page.evaluate(() => window.__flap());
      }
    } else {
      // No pipe ahead, maintain altitude at 40% of screen
      if (bird.y > g.H * 0.4) {
        await page.evaluate(() => window.__flap());
      }
    }
    await new Promise(r => setTimeout(r, 16)); // ~60fps check rate
  }

  return { bestScore, deaths, lastScore };
}

async function testSnakeSmart(page, duration = 12000) {
  await page.evaluate(() => { window.__G = null; });
  const start = Date.now();
  let bestScore = 0;
  let deaths = 0;
  const dirMap = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

  while (Date.now() - start < duration) {
    const g = await page.evaluate(() => window.__G);
    if (!g) { await new Promise(r => setTimeout(r, 50)); continue; }

    if (g.over) {
      deaths++;
      // Click restart button
      await page.evaluate(() => {
        const btn = document.querySelector('#ov button');
        if (btn) btn.click();
      });
      await new Promise(r => setTimeout(r, 500));
      continue;
    }

    if (g.score > bestScore) bestScore = g.score;

    // Simple AI: move toward food while avoiding walls/self
    const head = g.snake[0];
    const food = g.food;
    let dx = food.x - head.x;
    let dy = food.y - head.y;

    // Choose axis with larger distance
    let dir;
    if (Math.abs(dx) > Math.abs(dy)) {
      dir = dx > 0 ? 'right' : 'left';
    } else {
      dir = dy > 0 ? 'down' : 'up';
    }

    const [nx, ny] = dirMap[dir];
    // Check if next position is safe
    const nextX = head.x + nx;
    const nextY = head.y + ny;
    const blocked = nextX < 0 || nextY < 0 || nextX >= g.N || nextY >= g.N ||
                    g.snake.some(s => s.x === nextX && s.y === nextY);

    if (blocked) {
      // Try perpendicular direction
      const alt = dir === 'left' || dir === 'right' ? (dy > 0 ? 'down' : 'up') : (dx > 0 ? 'right' : 'left');
      const [ax, ay] = dirMap[alt];
      await page.evaluate((x, y) => window.__changeDir(x, y), ax, ay);
    } else {
      await page.evaluate((x, y) => window.__changeDir(x, y), nx, ny);
    }
    await new Promise(r => setTimeout(r, 50));
  }

  return { bestScore, deaths };
}

async function testTetrisSmart(page, duration = 12000) {
  const start = Date.now();
  let bestScore = 0;

  while (Date.now() - start < duration) {
    const g = await page.evaluate(() => window.__G);
    if (!g) { await new Promise(r => setTimeout(r, 50)); continue; }

    if (g.over) {
      await page.evaluate(() => {
        const btn = document.querySelector('button');
        if (btn) btn.click();
      });
      await new Promise(r => setTimeout(r, 500));
      continue;
    }

    if (g.score > bestScore) bestScore = g.score;

    // Random but reasonable moves
    const moves = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
    const move = moves[Math.floor(Math.random() * moves.length)];
    await page.evaluate((m) => window.__action(m), move);
    await new Promise(r => setTimeout(r, 100 + Math.random() * 100));
  }

  return { bestScore };
}

async function testGame(slug) {
  const rawHtml = fs.readFileSync(
    path.resolve(__dirname, '..', 'public', 'samples', `${slug}.html`),
    'utf-8'
  );
  const patched = patchGameHtml(rawHtml, slug);

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-gpu'],
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 480, height: 800 });
    await page.setContent(patched, { waitUntil: 'domcontentloaded' });
    await new Promise(r => setTimeout(r, 500));

    const title = await page.title();
    console.log(`\n=== ${title} (${slug}) ===`);

    let result;
    if (slug === 'flappy') {
      result = await testFlappySmart(page, 15000);
    } else if (slug === 'snake') {
      result = await testSnakeSmart(page, 12000);
    } else if (slug === 'tetris') {
      result = await testTetrisSmart(page, 12000);
    } else {
      result = { error: 'no strategy' };
    }

    console.log(`Result:`, JSON.stringify(result));
    return { slug, title, ...result };
  } finally {
    await browser.close();
  }
}

async function main() {
  const slugs = process.argv.slice(2);
  if (slugs.length === 0) {
    console.log('Usage: node test_game.js <slug1> [slug2] ...');
    process.exit(1);
  }

  const results = [];
  for (const slug of slugs) {
    try {
      const r = await testGame(slug);
      results.push(r);
    } catch (e) {
      console.error(`Failed ${slug}: ${e.message}`);
      results.push({ slug, error: e.message });
    }
  }

  const reportPath = path.resolve(__dirname, '..', 'reports', 'game_test_report.json');
  fs.writeFileSync(reportPath, JSON.stringify(results, null, 2));
  console.log(`\nReport: ${reportPath}`);
}

main();
