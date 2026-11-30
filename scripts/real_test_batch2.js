const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const games = require(path.resolve(__dirname, '..', 'data', 'games.json'));

const DONE = new Set(['bouncy','clicker','snake','breakout','memory','tetris','2048','shooter','flappy','match3','tictactoe','minesweeper','gomoku','dino','whack','puzzle','piano','onet','suika','sokoban','jump','bubble','solitaire','pool','goldminer','maze','othello','zuma','sheep','pong','pinball','xiangqi','ludo','monopoly','wordle','guess','sudoku','coinpusher','fishing','bomberman','pacman','invaders','tank','spot','checkers','battleship','hangman','simon','typing','race','dodge','tower100','blockpuzzle','nonogram','flow','unblock','connect4','yahtzee','blackjack','slot','bowling','archery','basketball','darts','towerdefense','airhockey','golf','pegsolitaire','bingo','roulette','reaction','stacking','asteroids','frogger','digdug','centipede','defender','galaga','arkanoid','qbert','snakebattle','shootemup','soccer','tennis','baseball','volleyball','skiing','boxing','moto','horse','snooker','skate','mahjong','chess','go','backgammon','domino','poker','uno','spades','rummy','bridge','slidepuzzle','lightsout','jigsaw','klotski','bejeweled','puyo','columns','samegame','cooking','farming','dressup','pet','idleclicker','gardening','crossword','anagram','wordsearch','runner','scrabble','risk','missile','joust','robotron','spyhunter','lightbike','fruitninja','ninja','jetpack','plumber','elevator','cricket','rugby','hockey','badminton','cycling','mancala','shogi','hearts','crazyeights','cribbage','tangram','kakuro','towerofhanoi','hitori','hexpuzzle','cookie','cafe','aquarium','zoo','bakery','hair','spa','flower','makeup','restaurant','spelling','wordchain','wordguess','wordbuild','wordhunt','civilization','galcon','ageofwar','stronghold','empire']);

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
  const remaining = games.filter(g => !DONE.has(g.slug));
  console.log(`Testing ${remaining.length} remaining games...\n`);
  const results = [];
  for (let i = 0; i < remaining.length; i++) {
    const r = await realTest(remaining[i].slug);
    results.push(r);
    process.stdout.write(`[${i + 1}/${remaining.length}] L${r.level} ${r.slug}${r.score > 0 ? ' s=' + r.score : ''}\n`);
    if ((i + 1) % 50 === 0) fs.writeFileSync(path.resolve(__dirname, '..', 'reports', 'real_p2.json'), JSON.stringify({ done: i + 1, results }, null, 2));
  }
  const l3 = results.filter(r => r.level === 3);
  const l2 = results.filter(r => r.level === 2);
  const l1 = results.filter(r => r.level === 1);
  const l0 = results.filter(r => r.level === 0);
  fs.writeFileSync(path.resolve(__dirname, '..', 'reports', 'real_p2.json'), JSON.stringify({ l3: l3.map(r => r.slug), l2: l2.map(r => r.slug), l1: l1.map(r => r.slug), l0: l0.map(r => r.slug) }, null, 2));
  console.log(`\n=== DONE ===`);
  console.log(`L3(can score): ${l3.length}`);
  console.log(`L2(interactive): ${l2.length}`);
  console.log(`L1(load only): ${l1.length}`);
  console.log(`L0(failed): ${l0.length}`);
})();
