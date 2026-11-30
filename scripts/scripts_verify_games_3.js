const BASE = 'http://localhost:3001';

const NEW = [
  'missile','joust','robotron','spyhunter','lightbike','fruitninja','ninja','jetpack','plumber','elevator',
  'cricket','rugby','hockey','badminton','cycling','mancala','shogi','hearts','crazyeights','cribbage',
  'tangram','kakuro','towerofhanoi','hitori','hexpuzzle','cookie','cafe','aquarium','zoo','bakery',
  'hair','spa','flower','makeup','restaurant','spelling','wordchain','wordguess','wordbuild','wordhunt',
  'civilization','galcon','ageofwar','stronghold','empire','pinata','marble','knight','bartender','zombie',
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
  const api = await fetch(BASE + '/api/games');
  const data = await api.json();
  const games = Array.isArray(data) ? data : (data.games || []);
  console.log('API count:', games.length);

  const slugs = new Set(games.map((g) => g.slug));
  const missing = NEW.filter((s) => !slugs.has(s));
  console.log('New slugs missing from API:', missing.length ? missing.join(',') : 'none');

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

  const home = await fetch(BASE + '/');
  const html = await home.text();
  const coverMatches = [...html.matchAll(/\/samples\/[a-z0-9-]+\.svg/g)].map((m) => m[0]);
  const linkMatches = [...html.matchAll(/\/game\/[a-z0-9-]+/g)].map((m) => m[0]);
  console.log('Homepage unique covers:', new Set(coverMatches).size);
  console.log('Homepage unique game links:', new Set(linkMatches).size);

  console.log('RESULT:', games.length === 172 && missing.length === 0 && fail === 0 ? 'PASS' : 'CHECK');
})();
