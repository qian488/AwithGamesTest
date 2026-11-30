const NEW = [
  'solitaire','pool','goldminer','maze','othello','zuma','sheep','pong','pinball','xiangqi',
  'ludo','monopoly','wordle','guess','sudoku','coinpusher','fishing','bomberman','pacman','invaders',
  'tank','spot','checkers','battleship','hangman','simon','typing','race','dodge','tower100',
  'blockpuzzle','nonogram','flow','unblock','connect4','yahtzee','blackjack','slot','bowling','archery',
  'basketball','darts','towerdefense','airhockey','golf','pegsolitaire','bingo','roulette','reaction','stacking'
];

async function code(u){ try { const r = await fetch(u); return r.status; } catch(e){ return 'ERR'; } }

(async () => {
  let fails = [];
  // API count
  const api = await (await fetch('http://localhost:3001/api/games')).json();
  console.log('API games count:', api.length);
  const apiSlugs = new Set(api.map(g => g.slug));
  const missing = NEW.filter(s => !apiSlugs.has(s));
  if (missing.length) console.log('MISSING in API:', missing);

  // per-game endpoints
  for (const s of NEW) {
    const d = await code('http://localhost:3001/game/' + s);
    const c = await code('http://localhost:3001/samples/' + s + '.svg');
    const h = await code('http://localhost:3001/samples/' + s + '.html');
    if (d !== 200 || c !== 200 || h !== 200) fails.push(`${s} d=${d} c=${c} h=${h}`);
  }
  console.log('per-game failures:', fails.length);
  if (fails.length) console.log(fails.join('\n'));

  // homepage covers
  const home = await (await fetch('http://localhost:3001/')).text();
  const cov = new Set(home.match(/\/samples\/[a-z0-9-]*\.svg/g) || []);
  const links = new Set(home.match(/\/game\/[a-z0-9-]*/g) || []);
  console.log('homepage unique covers:', cov.size, '| unique detail links:', links.size);
})();
