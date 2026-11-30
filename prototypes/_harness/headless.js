// 无头试玩台：在 Node 中用 vm + DOM 桩运行真实游戏脚本（不需要浏览器），
// 用脚本化 bot 驱动一局 12 波，采集崩溃/通关/经济/难度曲线等指标。
// 用法：node prototypes/_harness/headless.js [游戏名] [对局数]
const fs = require('fs');
const vm = require('vm');
const path = require('path');

const GAME = process.argv[2] || 'nova-defense';
const RUNS = parseInt(process.argv[3] || '8', 10);
const HTML = path.join(__dirname, '..', GAME, GAME + '.html');
const scriptSrc = (() => {
  const html = fs.readFileSync(HTML, 'utf8');
  const m = html.match(/<script>([\s\S]*?)<\/script>/);
  if (!m) throw new Error('找不到 <script>');
  return m[1];
})();

// ---- DOM / Canvas 桩：只实现游戏逻辑运行所需的最小接口 ----
function makeCtxProxy() {
  return new Proxy({}, {
    get() { return () => {}; },   // 任何绘制方法都是 no-op
    set() { return true; },        // fillStyle / lineWidth 等赋值忽略
  });
}
const CTX = makeCtxProxy();

function makeEl(id) {
  const el = {
    id: id || '', _t: '', _h: '', style: {},
    classList: { add() {}, remove() {}, contains() { return false; }, toggle() {} },
    children: [],
    appendChild(c) { this.children.push(c); return c; },
    removeChild() {}, remove() {},
    querySelectorAll() { return []; }, querySelector() { return null; },
    addEventListener() {}, removeEventListener() {},
    getBoundingClientRect() { return { left: 0, top: 0, right: 260, bottom: 416, width: 260, height: 416 }; },
    getContext() { return CTX; },
    clientWidth: 260, clientHeight: 416, width: 260, height: 416, focus() {},
  };
  Object.defineProperty(el, 'textContent', { get() { return this._t; }, set(v) { this._t = v; } });
  Object.defineProperty(el, 'innerHTML', { get() { return this._h; }, set(v) { this._h = v; if (v === '') this.children = []; } });
  return el;
}
function makeDocument() {
  const cache = {};
  return {
    getElementById(id) { return cache[id] || (cache[id] = makeEl(id)); },
    createElement() { return makeEl(); },
    body: makeEl('body'),
    addEventListener() {}, removeEventListener() {},
  };
}

function loadGame() {
  const sandbox = {
    window: { addEventListener() {}, removeEventListener() {} },
    document: makeDocument(),
    performance: { now: () => Date.now() },
    requestAnimationFrame: () => 0,
    setTimeout: () => 0,
    setInterval: () => 0,
    clearTimeout: () => {},
    location: { reload() {} },
    console,
  };
  vm.createContext(sandbox);
  vm.runInContext(scriptSrc, sandbox, { filename: GAME + '.js' });
  return sandbox.window.Nova;
}

// ---- 测试 bot：贪心策略，沿反应堆列建一条连通的炮核线，逐步合成到 3 阶 ----
const COST = { 1: 4, 2: 7, 3: 11 };
function planAndBuild(N, strategy) {
  const st = N.state, C = N.REACTOR_C, R = N.REACTOR_R;
  const topRow = strategy === 'naive' ? 4 : 2; // naive 只铺 3 格(6,5,4)，greedy 铺满 2..6
  for (let r = R - 1; r >= topRow; r--) if (!st.unlocked[r][C] && st.energy >= st.unlockCost) N.unlockAt(r, C);
  const cells = [];
  for (let r = R - 1; r >= topRow; r--) if (st.unlocked[r][C]) cells.push([C, r]);
  const passes = strategy === 'naive' ? 1 : 4;
  for (let pass = 0; pass < passes; pass++) {
    for (const [c, r] of cells) {
      const occ = st.cores.find(x => x.c === c && x.r === r);
      if (!occ) { if (st.energy >= COST[1]) N.placeCoreAt('cannon', 1, r, c); }
      else if (occ.type === 'cannon' && occ.tier < 3) N.placeCoreAt('cannon', occ.tier, r, c);
    }
  }
  if (strategy !== 'naive' && cells.length) {
    const [c, r] = cells[cells.length - 1];
    const occ = st.cores.find(x => x.c === c && x.r === r);
    if ((!occ || occ.type !== 'sniper') && st.energy >= COST[1]) N.placeCoreAt('sniper', 1, r, c);
  }
}

function runOneGame(N, strategy) {
  N.init();
  const st = N.state;
  const trace = [];
  let frames = 0, crash = null;
  for (let safety = 0; safety < 40; safety++) {
    if (st.phase !== 'prep') break;
    if (st.wave >= N.WAVES.length) break;
    planAndBuild(N, strategy);
    N.startWave();
    let t = 0; const MAXT = 220;
    while (st.phase === 'combat' && t < MAXT) {
      try { N.step(1 / 60); } catch (e) { crash = e.message; break; }
      t += 1 / 60; frames++;
    }
    if (crash) return { win: false, crash, diedAt: st.wave, trace, frames };
    if (st.phase !== 'combat') {
      trace.push({
        wave: st.wave, hp: Math.ceil(st.reactorHp), energy: st.energy,
        crystal: st.crystal, cores: st.cores.length, powered: st.cores.filter(c => c.powered).length,
      });
      if (st.reactorHp <= 0) return { win: false, diedAt: st.wave, trace, frames };
      if (st.wave >= N.WAVES.length) return { win: true, waves: N.WAVES.length, trace, frames };
    } else {
      return { win: false, diedAt: st.wave, trace, frames, timeout: true };
    }
  }
  return { win: false, diedAt: st.wave, trace, frames };
}

// ---- 批量运行 + 聚合 ----
function aggregate(results) {
  const wins = results.filter(r => r.win).length;
  const crashes = results.filter(r => r.crash).length;
  const deaths = results.filter(r => !r.win && !r.crash).map(r => r.diedAt);
  const avgFrames = Math.round(results.reduce((a, r) => a + r.frames, 0) / results.length);
  // 每波平均残血（只在通关局里统计，反映难度曲线）
  const winTraces = results.filter(r => r.win).map(r => r.trace);
  const perWaveHp = [];
  if (winTraces.length) {
    for (let w = 1; w <= 12; w++) {
      const hs = winTraces.map(t => (t[w - 1] ? t[w - 1].hp : null)).filter(v => v != null);
      perWaveHp.push(hs.length ? Math.round(hs.reduce((a, b) => a + b, 0) / hs.length) : null);
    }
  }
  return { runs: results.length, wins, winRate: +(wins / results.length).toFixed(2), crashes, deaths, avgFrames, perWaveHp };
}

const STRAT = process.argv[4] || 'greedy';
function runBatch(strategy) {
  const out = []; let loadError = null;
  try { for (let i = 0; i < RUNS; i++) { const N = loadGame(); out.push(runOneGame(N, strategy)); } }
  catch (e) { loadError = e.message + '\n' + (e.stack || ''); }
  return { strategy, runs: RUNS, loadError, aggregate: aggregate(out), games: out };
}
let report;
if (STRAT === 'both') {
  const g = runBatch('greedy');
  const n = runBatch('naive');
  report = { game: GAME, runs: RUNS, greedy: g, naive: n };
  console.log(JSON.stringify({ greedy: g.aggregate, naive: n.aggregate }, null, 2));
} else {
  const b = runBatch(STRAT);
  report = { game: GAME, runs: RUNS, strategy: STRAT, loadError: b.loadError, aggregate: b.aggregate, games: b.games };
  console.log(JSON.stringify(report, null, 2));
}
fs.writeFileSync(path.join(__dirname, 'last_run.json'), JSON.stringify(report, null, 2));
