// Per-game headless verifier. Loads one game's inline <script> in a mock DOM +
// stub Canvas2D, fires start, runs frames + timers, reports errors as JSON on stdout.
const fs = require('fs');
const path = require('path');

const slug = process.argv[2];
const samplesDir = path.join('D:/projects/4399like', 'public/samples');
let file = path.join(samplesDir, slug + '.html');
// The slug and the on-disk filename can differ (game_url drives the real path).
try {
  const gj = require('D:/projects/4399like/data/games.json');
  const arr = gj.games || gj;
  const entry = arr.find(x => x.slug === slug);
  if (entry && entry.game_url) {
    const fn = String(entry.game_url).replace(/^\/samples\//, '');
    const cand = path.join(samplesDir, fn);
    if (fs.existsSync(cand) && !fs.existsSync(file)) file = cand;
  }
} catch (e) {}

function fail(msg) {
  process.stdout.write(JSON.stringify({ slug, ok: false, error: msg }) + '\n');
  process.exit(0);
}
if (!fs.existsSync(file)) fail('missing-html');

const html = fs.readFileSync(file, 'utf8');
const m = html.match(/<script>([\s\S]*?)<\/script>/);
if (!m) fail('no-script');
const code = m[1];
const hasScore = /awith-score/i.test(code);

// ---- stub Canvas 2D context ----
function makeCtx() {
  const noop = () => {};
  const c = {};
  const methods = ['clearRect','fillRect','strokeRect','beginPath','closePath','moveTo','lineTo','arc','arcTo','ellipse','rect','fill','stroke','save','restore','translate','rotate','scale','setTransform','resetTransform','clip','setLineDash','fillText','strokeText','quadraticCurveTo','bezierCurveTo','drawImage','putImageData','scrollPathIntoRange'];
  for (const me of methods) c[me] = noop;
  c.measureText = () => ({ width: 0 });
  c.getImageData = (x, y, w, h) => ({ data: new Uint8ClampedArray((Math.max(0, w | 0)) * (Math.max(0, h | 0)) * 4) });
  c.createLinearGradient = () => ({ addColorStop: noop });
  c.createRadialGradient = () => ({ addColorStop: noop });
  c.createPattern = () => ({});
  ['fillStyle','strokeStyle','lineWidth','font','textAlign','textBaseline','globalAlpha','lineCap','lineJoin','shadowBlur','shadowColor','globalCompositeOperation','lineDashOffset'].forEach(p => { c[p] = ''; });
  return c;
}

function matchSelG(node, sel) {
  sel = (sel || '').trim();
  if (!sel) return false;
  if (sel[0] === '.') return node.classList && node.classList.contains(sel.slice(1));
  if (sel[0] === '#') return node._id === sel.slice(1);
  return node.tagName === sel.toUpperCase();
}
function walkTree(node, sel, out) {
  if (!node || !node.children) return;
  for (const c of node.children) { if (matchSelG(c, sel)) out.push(c); walkTree(c, sel, out); }
}

function makeStyle() {
  const store = {};
  return new Proxy(store, {
    get(t, p) {
      if (p === 'setProperty') return (k, v) => { store[k] = v; };
      if (p === 'removeProperty') return (k) => { delete store[k]; };
      if (p === 'getPropertyValue') return (k) => store[k] || '';
      return store[p];
    },
    set(t, p, v) { store[p] = v; return true; },
  });
}
function makeEl(tag) {
  const listeners = {};
  const cls = new Set();
  let _parent = null;
  let _id = '';
  function matchSel(node, sel) {
    sel = (sel || '').trim();
    if (!sel) return false;
    if (sel[0] === '.') return node.classList.contains(sel.slice(1));
    if (sel[0] === '#') return node._id === sel.slice(1);
    return node.tagName === sel.toUpperCase();
  }
  function walk(node, sel, out) {
    for (const c of node.children) { if (matchSel(c, sel)) out.push(c); walk(c, sel, out); }
  }
  const el = {
    tagName: (tag || 'div').toUpperCase(), tag,
    children: [], style: makeStyle(), dataset: {},
    _text: '', _html: '', _w: 0, _h: 0, _id: '',
    classList: { add: c => cls.add(c), remove: c => cls.delete(c), contains: c => cls.has(c), toggle: c => cls.has(c) ? cls.delete(c) : cls.add(c) },
    appendChild: c => { el.children.push(c); return c; },
    removeChild: c => { const i = el.children.indexOf(c); if (i >= 0) el.children.splice(i, 1); return c; },
    append: (...n) => { n.forEach(x => el.children.push(x)); },
    prepend: (...n) => { n.forEach(x => el.children.unshift(x)); },
    insertBefore: (n) => { el.children.push(n); return n; },
    remove: () => { if (_parent) _parent.removeChild(el); },
    addEventListener: (t, fn) => { (listeners[t] = listeners[t] || []).push(fn); },
    removeEventListener: () => {},
    setAttribute: (k, v) => { if (k === 'id') _id = String(v); },
    getAttribute: () => null, removeAttribute: () => {}, hasAttribute: () => false,
    getBoundingClientRect: () => ({ left: 0, top: 0, right: 400, bottom: 600, width: 400, height: 600, x: 0, y: 0, top: 0, left: 0 }),
    getContext: () => makeCtx(),
    toDataURL: () => 'data:image/png;base64,',
    focus: () => {}, blur: () => {}, click: () => el._fire('click'),
    cloneNode: () => makeEl(tag),
    querySelector: (sel) => { const out = []; walk(el, sel, out); return out[0] || makeEl('div'); },
    querySelectorAll: (sel) => { const out = []; walk(el, sel, out); return out; },
    getElementsByClassName: (c) => { const out = []; walk(el, '.' + c, out); return out; },
    contains: () => false,
    _listeners: listeners,
    _fire: (t, ev) => { (listeners[t] || []).forEach(fn => { try { fn(ev || { preventDefault() {}, stopPropagation() {} }); } catch (e) { throw e; } }); },
  };
  Object.defineProperty(el, 'textContent', { get: () => el._text, set: v => { el._text = String(v); } });
  Object.defineProperty(el, 'innerHTML', {
    get: () => el._html,
    set: v => {
      el._html = String(v); el.children = [];
      if (el._html) {
        const cm = el._html.match(/class="([^"]*)"/);
        const child = makeEl('div');
        if (cm) child.className = cm[1];
        const idm = el._html.match(/id="([^"]*)"/);
        if (idm) child._id = idm[1];
        el.children.push(child);
      }
    }
  });
  Object.defineProperty(el, 'className', { get: () => [...cls].join(' '), set: v => { cls.clear(); String(v).split(/\s+/).filter(Boolean).forEach(x => cls.add(x)); } });
  Object.defineProperty(el, 'width', { get: () => el._w, set: v => { el._w = v; } });
  Object.defineProperty(el, 'height', { get: () => el._h, set: v => { el._h = v; } });
  Object.defineProperty(el, 'offsetWidth', { get: () => 400 });
  Object.defineProperty(el, 'offsetHeight', { get: () => 600 });
  Object.defineProperty(el, 'parentNode', { get: () => { if (!_parent) _parent = makeEl('div'); return _parent; } });
  Object.defineProperty(el, 'parentElement', { get: () => { if (!_parent) _parent = makeEl('div'); return _parent; } });
  Object.defineProperty(el, 'nextSibling', { get: () => null });
  Object.defineProperty(el, 'firstChild', { get: () => el.children[0] || null });
  Object.defineProperty(el, 'lastChild', { get: () => el.children[el.children.length - 1] || null });
  return el;
}

const idCache = {};
const docListeners = {};
const document = {
  getElementById: id => idCache[id] || (idCache[id] = makeEl(id === 'c' ? 'canvas' : 'div')),
  createElement: t => makeEl(t),
  createElementNS: (ns, t) => makeEl(t),
  querySelector: (sel) => { const out = []; walkTree(document.body, sel, out); return out[0] || makeEl('div'); },
  querySelectorAll: (sel) => { const out = []; walkTree(document.body, sel, out); return out; },
  addEventListener: (t, fn) => { (docListeners[t] = docListeners[t] || []).push(fn); },
  removeEventListener: () => {},
  body: makeEl('body'),
  documentElement: makeEl('html'),
  getElementsByClassName: (c) => { const out = []; walkTree(document.body, '.' + c, out); return out; },
  getElementsByTagName: (t) => { const out = []; walkTree(document.body, t, out); return out; },
};

// Parse static HTML elements (incl. canvas width/height) so querySelector /
// getElementById see the real DOM the browser would build from the markup.
(function parseStatic() {
  const tagRe = /<([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g;
  let tm;
  while ((tm = tagRe.exec(html))) {
    const tag = tm[1].toLowerCase();
    if (tag === 'script' || tag === 'style' || tag === 'meta' || tag === 'link' || tag === 'title' || tag === 'input' || tag === 'img' || tag === 'hr' || tag === 'br') continue;
    const attrs = tm[2];
    const el = makeEl(tag);
    const idm = attrs.match(/id="([^"]*)"/);
    const cm = attrs.match(/class="([^"]*)"/);
    const wm = attrs.match(/\bwidth="(\d+)"/);
    const hm = attrs.match(/\bheight="(\d+)"/);
    if (idm) { el._id = idm[1]; idCache[idm[1]] = el; }
    if (cm) el.className = cm[1];
    if (wm) el._w = +wm[1];
    if (hm) el._h = +hm[1];
    document.body.appendChild(el);
  }
})();

let rafCb = null;
const timeoutCbs = [];
const intervalCbs = [];
let perfNow = 0;

// ---- media / misc stubs (games use these as bare globals) ----
class FakeAudio { constructor() { this.currentTime = 0; this.volume = 1; this.loop = false; } play() { return Promise.resolve(); } pause() {} load() {} addEventListener() {} }
class FakeImage { constructor() { this.width = 0; this.height = 0; this.onload = null; this.onerror = null; this._s = ''; } set src(v) { this._s = v; if (this.onload) timeoutCbs.push(() => this.onload()); } get src() { return this._s; } }
function FakeAudioCtx() {
  return {
    createOscillator: () => ({ frequency: { value: 0, setValueAtTime() {} }, type: '', connect() {}, start() {}, stop() {} }),
    createGain: () => ({ gain: { value: 0, setValueAtTime() {} }, connect() {} }),
    createBufferSource: () => ({ connect() {}, start() {}, stop() {}, buffer: null }),
    destination: {}, currentTime: 0, state: 'running', resume() { return Promise.resolve(); }, suspend() { return Promise.resolve(); },
  };
}
const screenStub = { width: 400, height: 600, availWidth: 400, availHeight: 600 };

const window = {
  addEventListener: () => {}, removeEventListener: () => {},
  postMessage: () => {}, parent: { postMessage: () => {} },
  requestAnimationFrame: cb => { rafCb = cb; return 1; },
  innerWidth: 400, innerHeight: 600, outerWidth: 400, outerHeight: 600, devicePixelRatio: 1,
  location: { href: 'about:blank', search: '', hash: '' },
  localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {} },
  sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {} },
  performance: { now: () => perfNow },
  screen: screenStub, self: null,
  Audio: FakeAudio, Image: FakeImage, AudioContext: FakeAudioCtx, webkitAudioContext: FakeAudioCtx,
  alert: () => {}, confirm: () => true, prompt: () => null,
  Math, Date, JSON, console,
};
window.self = window;

const sandboxGlobals = {
  document, window,
  requestAnimationFrame: cb => { rafCb = cb; return 1; },
  cancelAnimationFrame: () => { rafCb = null; },
  setTimeout: (cb) => { timeoutCbs.push(cb); return timeoutCbs.length; },
  setInterval: (cb) => { intervalCbs.push(cb); return intervalCbs.length; },
  clearTimeout: () => {}, clearInterval: () => {},
  performance: { now: () => perfNow },
  Math, Date, JSON, console, Object, Array, String, Number, Boolean, Set, Map, RegExp, Error, isNaN, parseInt, parseFloat, Promise,
  navigator: { userAgent: 'node' },
  localStorage: window.localStorage, sessionStorage: window.sessionStorage,
  alert: () => {}, confirm: () => true,
  addEventListener: () => {}, removeEventListener: () => {},
  innerWidth: 400, innerHeight: 600, outerWidth: 400, outerHeight: 600, devicePixelRatio: 1, screen: screenStub,
  Audio: FakeAudio, Image: FakeImage, AudioContext: FakeAudioCtx, webkitAudioContext: FakeAudioCtx, self: window,
};

function runFrames(n) {
  for (let i = 0; i < n; i++) {
    if (!rafCb) break;
    const cb = rafCb; rafCb = null;
    perfNow += 16;
    cb(perfNow);
  }
}
function runTimers(passes) {
  for (let p = 0; p < passes; p++) {
    const t = timeoutCbs.splice(0);
    for (const cb of t) cb(perfNow);
    const iv = intervalCbs.slice();
    for (const cb of iv) cb(perfNow);
    runFrames(2);
  }
}

function loc(e) {
  const m = (e && e.stack || '').match(/<anonymous>:(\d+):(\d+)/);
  if (!m) return { line: null, snippet: null };
  const ln = +m[1];
  const lineText = (code.split('\n')[ln - 1] || '').trim();
  return { line: ln, snippet: lineText };
}

const result = { slug, ok: true, hasScore, loadErr: null, startErr: null, frameErr: null, timerErr: null, hasLoop: false, loadLine: null, startLine: null, frameLine: null, loadSnip: null, startSnip: null, frameSnip: null };

try {
  const fn = new Function(
    'document','window','requestAnimationFrame','cancelAnimationFrame','setTimeout','setInterval','clearTimeout','clearInterval','performance','Math','Date','JSON','console','Object','Array','String','Number','Boolean','Set','Map','RegExp','Error','isNaN','parseInt','parseFloat','Promise','navigator','localStorage','sessionStorage','alert','confirm','addEventListener','removeEventListener',
    'innerWidth','innerHeight','outerWidth','outerHeight','devicePixelRatio','screen','Audio','Image','AudioContext','webkitAudioContext','self',
    code
  );
  fn(
    document, window, sandboxGlobals.requestAnimationFrame, sandboxGlobals.cancelAnimationFrame,
    sandboxGlobals.setTimeout, sandboxGlobals.setInterval, sandboxGlobals.clearTimeout, sandboxGlobals.clearInterval,
    sandboxGlobals.performance, Math, Date, JSON, console, Object, Array, String, Number, Boolean, Set, Map, RegExp, Error, isNaN, parseInt, parseFloat, Promise, sandboxGlobals.navigator, sandboxGlobals.localStorage, sandboxGlobals.sessionStorage, sandboxGlobals.alert, sandboxGlobals.confirm, () => {}, () => {},
    sandboxGlobals.innerWidth, sandboxGlobals.innerHeight, sandboxGlobals.outerWidth, sandboxGlobals.outerHeight, sandboxGlobals.devicePixelRatio, sandboxGlobals.screen, sandboxGlobals.Audio, sandboxGlobals.Image, sandboxGlobals.AudioContext, sandboxGlobals.webkitAudioContext, sandboxGlobals.self
  );
  result.hasLoop = /requestAnimationFrame|setInterval|setTimeout|addEventListener|onclick|onpointer|onkeydown/i.test(code);
} catch (e) {
  result.loadErr = (e && e.message) || String(e);
  const L = loc(e); result.loadLine = L.line; result.loadSnip = L.snippet;
  result.ok = false;
  process.stdout.write(JSON.stringify(result) + '\n');
  process.exit(0);
}

// fire start
const start = idCache['start'] || idCache['restart'] || idCache['btn'];
if (start) {
  try { start._fire('click', { preventDefault() {}, stopPropagation() {} }); }
  catch (e) { const L = loc(e); result.startErr = (e && e.message) || String(e); result.startLine = L.line; result.startSnip = L.snippet; result.ok = false; }
}
// simulate input + frames + timers
try {
  // a pointer move/down + key to exercise handlers
  for (const id of Object.keys(idCache)) {
    const el = idCache[id];
    try { el._fire('pointermove', { clientX: 200, clientY: 300, preventDefault() {} }); } catch (e) {}
    try { el._fire('pointerdown', { clientX: 200, clientY: 300, preventDefault() {} }); } catch (e) {}
    try { el._fire('keydown', { key: 'a', code: 'KeyA', preventDefault() {} }); } catch (e) {}
  }
  runFrames(6);
  runTimers(3);
  runFrames(4);
} catch (e) {
  const L = loc(e); result.frameErr = (e && e.message) || String(e); result.frameLine = L.line; result.frameSnip = L.snippet;
  result.ok = false;
}

process.stdout.write(JSON.stringify(result) + '\n');
process.exit(0);
