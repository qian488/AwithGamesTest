const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const REPORTS = path.resolve(__dirname, '..', 'reports');

async function testOne(slug) {
  const htmlPath = path.resolve(__dirname, '..', 'public', 'samples', `${slug}.html`);
  if (!fs.existsSync(htmlPath)) return { slug, playable: false, reason: 'file missing' };

  const browser = await puppeteer.launch({
    executablePath: CHROME, headless: true,
    args: ['--no-sandbox', '--disable-gpu'],
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 480, height: 800 });

    const url = `file:///${htmlPath.replace(/\\/g, '/')}`;
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 8000 });
    await new Promise(r => setTimeout(r, 1000));

    // Screenshot: initial state
    await page.screenshot({ path: path.join(REPORTS, `test_${slug}_0.png`) });

    const info = await page.evaluate(() => {
      const canvas = document.querySelector('canvas');
      const buttons = [...document.querySelectorAll('button')];
      const startBtn = buttons.find(b => /开始|start|play|new|再来|重来|start/i.test(b.textContent));
      return {
        title: document.title,
        hasCanvas: !!canvas,
        canvasW: canvas?.clientWidth || 0,
        canvasH: canvas?.clientHeight || 0,
        startBtnText: startBtn?.textContent || null,
        bodyText: document.body.innerText.substring(0, 200),
      };
    });

    // Click start button if exists
    if (info.startBtnText) {
      await page.evaluate(() => {
        const btns = [...document.querySelectorAll('button')];
        const b = btns.find(b => /开始|start|play|new|再来|重来|start/i.test(b.textContent));
        if (b) b.click();
      });
      await new Promise(r => setTimeout(r, 1500));
    }

    // Interact: keyboard + mouse for 3 seconds
    const interactStart = Date.now();
    while (Date.now() - interactStart < 3000) {
      const r = Math.random();
      if (r < 0.3) await page.keyboard.press('ArrowRight');
      else if (r < 0.5) await page.keyboard.press('ArrowLeft');
      else if (r < 0.7) await page.keyboard.press('Space');
      else if (r < 0.85) await page.keyboard.press('ArrowUp');
      else await page.keyboard.press('ArrowDown');

      if (info.hasCanvas) {
        await page.mouse.click(
          100 + Math.random() * 280,
          300 + Math.random() * 300
        );
      }
      await new Promise(r => setTimeout(r, 200 + Math.random() * 300));
    }

    // Screenshot: after interaction
    await page.screenshot({ path: path.join(REPORTS, `test_${slug}_1.png`) });

    // Check if game responded to input (compare screenshots or check state change)
    const afterInfo = await page.evaluate(() => {
      const overlays = document.querySelectorAll('[style*="display: flex"], [style*="display:flex"]');
      const gameOver = [...overlays].some(el =>
        /游戏结束|game over|胜利|victory|win/i.test(el.textContent)
      );
      return { gameOver };
    });

    return {
      slug,
      title: info.title,
      hasCanvas: info.hasCanvas,
      startBtn: info.startBtnText,
      playable: true,
      gameOver: afterInfo.gameOver,
    };
  } catch (e) {
    return { slug, playable: false, reason: e.message.substring(0, 80) };
  } finally {
    await browser.close();
  }
}

async function runBatch(slugs) {
  console.log(`Testing ${slugs.length} games...\n`);
  const results = [];
  for (let i = 0; i < slugs.length; i++) {
    const slug = slugs[i];
    const r = await testOne(slug);
    results.push(r);
    const icon = r.playable ? '✅' : '❌';
    const extra = r.gameOver ? ' [game-over visible]' : '';
    console.log(`[${i+1}/${slugs.length}] ${icon} ${slug}: ${r.title || r.reason || 'unknown'}${extra}`);
  }

  fs.writeFileSync(
    path.join(REPORTS, 'playability_report.json'),
    JSON.stringify(results, null, 2)
  );

  console.log('\n=== Summary ===');
  console.log(`Playable: ${results.filter(r => r.playable).length}/${results.length}`);
  return results;
}

const games = process.argv.length > 2
  ? process.argv.slice(2)
  : [
      '2048', 'snake', 'tetris', 'flappy', 'minesweeper', 'sudoku',
      'gomoku', 'othello', 'connect4', 'checkers',
      'breakout', 'arkanoid', 'pong', 'asteroids', 'invaders',
      'match3', 'bejeweled', 'samegame', 'mahjong', 'solitaire',
      'memory', 'lights', 'sokoban', 'klotski', 'maze',
      'pool', 'bowling', 'golf', 'boxing',
      'wordle', 'hangman', 'battleship', 'towerdefense', 'dungeon', 'zombie',
      'catfish', 'chess', 'risk'
    ];

runBatch(games);
