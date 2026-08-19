const BASE = 'http://localhost:3001';

const NEW = [
  'asteroids','frogger','digdug','centipede','defender','galaga','arkanoid','qbert','snakebattle','shootemup',
  'soccer','tennis','baseball','volleyball','skiing','boxing','moto','horse','snooker','skate',
  'mahjong','chess','go','backgammon','domino','poker','uno','spades','rummy','bridge',
  'slidepuzzle','lightsout','jigsaw','klotski','bejeweled','puyo','columns','samegame','cooking','farming',
  'dressup','pet','idleclicker','gardening','crossword','anagram','wordsearch','runner','scrabble','risk',
];

async function get(url) {
  try {
    const r = await fetch(url, { redirect: 'manual' });
    return r.status;
  } catch (e) {
    return 'ERR:' + e.message;
  }
}

(async () => {
  // 1) API
  const api = await fetch(BASE + '/api/games');
  const data = await api.json();
  const games = Array.isArray(data) ? data : (data.games || []);
  console.log('API count:', games.length);

  const slugs = new Set(games.map((g) => g.slug));
  const missing = NEW.filter((s) => !slugs.has(s));
  console.log('New slugs missing from API:', missing.length ? missing.join(',') : 'none');

  // 2) per-game checks
  let fail = 0;
  const fails = [];
  for (const s of NEW) {
    const a = await get(BASE + '/game/' + s);
    const b = await get(BASE + '/samples/' + s + '.svg');
    const c = await get(BASE + '/samples/' + s + '.html');
    const ok = a === 200 && b === 200 && c === 200;
    if (!ok) {
      fail++;
      fails.push(`${s}: detail=${a} svg=${b} html=${c}`);
    }
  }
  console.log('Per-game failures:', fail);
  if (fail) console.log(fails.join('\n'));

  // 3) homepage unique counts
  const home = await fetch(BASE + '/');
  const html = await home.text();
  const coverMatches = [...html.matchAll(/\/samples\/[a-z0-9-]+\.svg/g)].map((m) => m[0]);
  const linkMatches = [...html.matchAll(/\/game\/[a-z0-9-]+/g)].map((m) => m[0]);
  console.log('Homepage unique covers:', new Set(coverMatches).size);
  console.log('Homepage unique game links:', new Set(linkMatches).size);

  console.log('RESULT:', games.length === 122 && missing.length === 0 && fail === 0 ? 'PASS' : 'CHECK');
})();
