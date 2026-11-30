/**
 * 通用无头试玩台（Generic Headless Playtest Harness）
 * -------------------------------------------------------------
 * 约定：每个原型在 HTML 的 <script> 里暴露 window.Game，接口如下：
 *   Game.meta                -> { slug, title, category, mechanic }
 *   Game.init()              -> 重置一局（无渲染）
 *   Game.state()             -> 返回当前只读状态对象
 *   Game.step(dt)            -> 推进一帧纯逻辑（无渲染）
 *   Game.botPlan(strategy)   -> 返回下一步动作对象（如 {angle,power} / {kind,...}），无动作返回 null
 *   Game.applyAction(a)      -> 执行一个动作（fire / build / ...）
 *   Game.autoPlay(strategy,maxFrames) -> 跑完整一局，返回：
 *        { win, crash, score, stages, reason, trace:[{stage,plot,...}], detail }
 * 试玩台只负责：加载脚本 -> 调 autoPlay N 局 -> 聚合胜率/崩溃/技巧梯度。
 * 具体"怎么玩"由各游戏自己实现，保证机制无关、可复用。
 *
 * 用法：
 *   node prototypes/_harness/generic.js <slug> [runs] [strategies]
 *   node prototypes/_harness/generic.js ballistic 8 pro,naive
 * 输出 JSON 到 prototypes/_harness/last_generic.json
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const GAME = process.argv[2];
if (!GAME) { console.error('用法: node generic.js <slug> [runs] [strategies]'); process.exit(1); }
const RUNS = parseInt(process.argv[3] || '8', 10);
const STRATS = (process.argv[4] || 'pro,naive').split(',').map(s => s.trim());

const HTML = path.join(__dirname, '..', GAME, GAME + '.html');
if (!fs.existsSync(HTML)) { console.error('找不到原型文件:', HTML); process.exit(1); }

const code = (() => {
  const html = fs.readFileSync(HTML, 'utf8');
  const ms = html.match(/<script>([\s\S]*?)<\/script>/g) || [];
  return ms.map(m => m.replace(/<\/?script>/g, '')).join('\n;\n');
})();

// ---- DOM / Canvas 桩：让游戏脚本在无浏览器环境下也能跑（渲染全部 no-op）----
function stubCtx() {
  const noop = () => {};
  return new Proxy({}, { get: (_, p) => {
    if (p === 'canvas') return { width: 800, height: 480 };
    if (p === 'createLinearGradient' || p === 'createRadialGradient') return () => ({ addColorStop: noop });
    if (p === 'measureText') return () => ({ width: 0 });
    return noop;
  }});
}
function fakeEl() {
  return {
    textContent: '', innerHTML: '', value: '', dataset: {}, style: {},
    classList: { add: () => {}, remove: () => {}, toggle: () => {} },
    addEventListener: () => {}, removeEventListener: () => {},
    getContext: () => stubCtx(),
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 480 }),
    width: 800, height: 480, appendChild: () => {}, setAttribute: () => {},
  };
}
const elements = {};
const document = {
  getElementById: (id) => (elements[id] = elements[id] || fakeEl()),
  querySelector: () => fakeEl(),
  querySelectorAll: () => [],
  createElement: () => fakeEl(),
  addEventListener: () => {}, body: fakeEl(),
};
const sandbox = {
  document, console,
  performance: { now: () => Date.now() },
  requestAnimationFrame: () => 0,
  cancelAnimationFrame: () => {},
  setTimeout: () => 0, clearTimeout: () => {},
  addEventListener: () => {}, removeEventListener: () => {},
  Math, Date, JSON, Object, Array, Proxy, Set, Map, isNaN, parseInt, parseFloat,
  window: {},
};
sandbox.window = sandbox;
vm.createContext(sandbox);
try {
  vm.runInContext(code, sandbox);
} catch (e) {
  console.error('脚本加载失败:', e.message);
  console.error(e.stack);
  process.exit(1);
}

const Game = sandbox.window.Game;
if (!Game || typeof Game.autoPlay !== 'function') {
  console.error('window.Game.autoPlay 未暴露，钩子缺失。该原型未接入通用试玩台。');
  process.exit(1);
}

// ---- 聚合 ----
function aggregate(results) {
  const wins = results.filter(r => r.win).length;
  const crashes = results.filter(r => r.crash).length;
  const scores = results.filter(r => !r.crash).map(r => r.score || 0);
  const avgScore = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
  // 逐 stage 聚合 plot 值（如剩余目标/残血/进度）
  const maxStages = Math.max(0, ...results.map(r => (r.trace ? r.trace.length : 0)));
  const perStage = [];
  for (let i = 0; i < maxStages; i++) {
    const vals = results.filter(r => r.trace && r.trace[i] && typeof r.trace[i].plot === 'number').map(r => r.trace[i].plot);
    perStage.push(vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null);
  }
  const deaths = results.filter(r => !r.win && !r.crash).map(r => 'stage' + (r.stages != null ? r.stages : '?') + (r.reason ? '(' + r.reason + ')' : ''));
  return { runs: results.length, winRate: wins / results.length, crashes, avgScore, perStage, deaths };
}

const report = { game: GAME, meta: Game.meta || null, strategies: {} };
for (const strat of STRATS) {
  const runs = [];
  for (let i = 0; i < RUNS; i++) {
    let res;
    try { res = Game.autoPlay(strat, 200000); }
    catch (e) { res = { win: false, crash: e.message + '\n' + (e.stack || ''), score: 0, stages: 0, reason: 'exception', trace: [] }; }
    runs.push(res);
  }
  report.strategies[strat] = { aggregate: aggregate(runs), sample: runs[0] };
}

console.log(JSON.stringify(report, null, 2));
fs.writeFileSync(path.join(__dirname, 'last_generic.json'), JSON.stringify(report, null, 2));
