const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

async function batchAudit(slugs) {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-gpu'],
  });

  const results = [];

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 480, height: 800 });

    for (const slug of slugs) {
      const gamePath = path.resolve(__dirname, '..', 'public', 'samples', `${slug}.html`);
      if (!fs.existsSync(gamePath)) {
        results.push({ slug, status: 'missing' });
        continue;
      }

      try {
        const gameUrl = `file:///${gamePath.replace(/\\/g, '/')}`;
        await page.goto(gameUrl, { waitUntil: 'domcontentloaded', timeout: 5000 });
        await new Promise(r => setTimeout(r, 800));

        const info = await page.evaluate(() => {
          const canvas = document.querySelector('canvas');
          const title = document.title;
          const buttons = document.querySelectorAll('button');
          const hasStart = Array.from(buttons).some(b =>
            /开始|start|play|new|重来|再来/i.test(b.textContent)
          );
          return {
            title,
            hasCanvas: !!canvas,
            canvasW: canvas ? canvas.width : 0,
            canvasH: canvas ? canvas.height : 0,
            buttonCount: buttons.length,
            hasStart,
          };
        });

        // Take screenshot for visual audit
        const ssPath = path.resolve(__dirname, '..', 'reports', `audit_${slug}.png`);
        await page.screenshot({ path: ssPath });

        results.push({ slug, status: 'ok', ...info });
        console.log(`✓ ${slug}: ${info.title} (${info.hasCanvas ? 'canvas' : 'no-canvas'}${info.hasStart ? ' +start-btn' : ''})`);
      } catch (e) {
        results.push({ slug, status: 'error', error: e.message.substring(0, 100) });
        console.log(`✗ ${slug}: ${e.message.substring(0, 80)}`);
      }
    }
  } finally {
    await browser.close();
  }

  const reportPath = path.resolve(__dirname, '..', 'reports', 'batch_audit.json');
  fs.writeFileSync(reportPath, JSON.stringify(results, null, 2));
  console.log(`\nReport: ${reportPath}`);
  console.log(`Total: ${results.length}, OK: ${results.filter(r => r.status === 'ok').length}`);

  return results;
}

const defaultSlugs = [
  '2048', 'snake', 'tetris', 'flappy', 'minesweeper', 'sudoku',
  'chess', 'gomoku', 'othello', 'connect4', 'checkers',
  'breakout', 'arkanoid', 'pong', 'asteroids', 'invaders',
  'match3', 'bejeweled', 'samegame', 'mahjong', 'solitaire',
  'memory', 'lights', 'sokoban', 'klotski', 'maze',
  'pool', 'bowling', 'golf', 'basketball', 'boxing',
  'wordle', 'crossword', 'hangman', 'boggle',
  'risk', 'battleship', 'towerdefense', 'dungeon', 'zombie'
];

const slugs = process.argv.length > 2 ? process.argv.slice(2) : defaultSlugs;
batchAudit(slugs).catch(e => { console.error(e); process.exit(1); });
