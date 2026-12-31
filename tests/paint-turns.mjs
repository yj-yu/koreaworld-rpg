// Boards, food and wall paintings are drawn a few milliseconds per frame (public/lib/paint-turns.js): the finished picture has to be the
// one drawn in a single go, and no step may hold more than a word or two in new letters.
import assert from 'node:assert/strict';

// ---- a canvas that writes down what is drawn on it, with everything that decides how it looks
const PROPS = ['fillStyle', 'strokeStyle', 'lineWidth', 'font', 'textAlign', 'textBaseline', 'globalAlpha', 'globalCompositeOperation', 'lineCap', 'lineJoin', 'shadowColor', 'shadowBlur', 'filter'];
const seen = new Set(); // words with their letters' size and weight
class Pen {
  constructor(canvas, log) {
    this.canvas = canvas; this.log = log; this.stack = []; this.state = Object.fromEntries(PROPS.map(p => [p, ''])); this.count = 0;
    for (const p of PROPS) Object.defineProperty(this, p, { get: () => this.state[p], set: v => { this.state[p] = v; } });
    for (const m of ['fillRect', 'strokeRect', 'clearRect', 'fill', 'stroke', 'fillText', 'strokeText', 'drawImage', 'beginPath', 'closePath', 'moveTo', 'lineTo', 'arc', 'arcTo', 'ellipse', 'rect', 'roundRect', 'bezierCurveTo', 'quadraticCurveTo', 'clip', 'translate', 'rotate', 'scale', 'transform', 'setTransform', 'setLineDash']) {
      this[m] = (...a) => { if (/Text$/.test(m)) seen.add(a[0] + this.state.font); const at = /^(fill|stroke|draw)/.test(m) ? PROPS.map(p => this.state[p]?.gradient ? this.state[p].gradient.join() : this.state[p]).join('|') : ''; this.log.push(m + ' ' + a.map(v => v?.getContext ? `canvas:${v.ink.length}:${v.ink.at(-1)}` : v).join() + ' ' + at); };
    }
  }
  save() { this.stack.push({ ...this.state }); this.log.push('save'); }
  restore() { this.state = this.stack.pop() || this.state; this.log.push('restore'); }
  measureText(s) { seen.add(s + this.state.font); return { width: s.length * (parseFloat(this.state.font.match(/([\d.]+)px/)?.[1]) || 10) * .8 }; }
  createLinearGradient(...a) { const gradient = ['linear', ...a]; return { gradient, addColorStop: (...c) => gradient.push(...c) }; }
  createRadialGradient(...a) { const gradient = ['radial', ...a]; return { gradient, addColorStop: (...c) => gradient.push(...c) }; }
}
const canvas = () => { const c = { width: 300, height: 150, ink: [] }, pen = new Pen(c, c.ink); c.getContext = () => pen; return c; };
globalThis.document ??= { baseURI: 'http://localhost/', createElement: () => canvas(), getElementById: () => null };

const { inTurns, atOnce, parts } = await import('../public/lib/paint-turns.js');
const { Shape } = await import('../public/sites/shape.js');
const stalls = await import('../public/sites/myeongdong-stalls-art.js'), alley = await import('../public/sites/myeongdong-alley-art.js');
const play = await import('../public/places/hongdae-play-art.js'), red = await import('../public/props-ext/red-road.js');
const street = await import('../public/props-ext/myeongdong-signs.js'), { AREAS } = await import('../public/props-ext/myeongdong-street.js');

const THREE = { Color: class {}, Matrix4: class {}, Vector3: class {} }, sheet = () => new Shape(THREE, { w: 1024, h: 1024 });
const LINES = [['a', 480, 300, 560, 420], ['b', 520, 312, 600, 330]];
const PAINTERS = {
  'food in July': () => { const s = sheet(); return [stalls.paint(s, 7), () => [s.day.canvas, s.lit.canvas]]; },
  'food in January': () => { const s = sheet(); return [stalls.paint(s, 1), () => [s.day.canvas, s.lit.canvas]]; },
  'the shops of the alley': () => { const s = sheet(); return [alley.paint(s), () => [s.day.canvas, s.lit.canvas]]; },
  'the playground of Hongdae': () => { const c = canvas(); return [play.paint(c.getContext('2d')), () => [c]]; },
  'the Red Road': () => { const c = canvas(); return [red.drawAtlas(c), () => [c]]; },
  'the posters of Myeongdong': () => { const c = canvas(); return [street.artSteps(c, LINES), () => [c]]; },
  'the posters of Hongdae': () => { const c = canvas(); return [street.artSteps(c, LINES, AREAS.find(a => a.id === 'hongdae').art), () => [c]]; },
};
const plain = v => JSON.stringify(v, (k, x) => typeof x === 'function' ? undefined : x);
let clock = 0; const real = performance.now.bind(performance); let table = '';
for (const [name, make] of Object.entries(PAINTERS)) {
  const [once, inkA] = make(), a = atOnce(once), want = inkA().map(c => c.ink);
  assert.ok(want.flat().length > 400, name);
  // left open wherever it can be left, with another picture of the same kind drawn in between
  const [one, inkB] = make(), [two, inkC] = make(); let steps = 0, most = 0, r, done2 = false;
  do { seen.clear(); r = one.next(); most = Math.max(most, seen.size); steps++; if (!done2 && steps % 3) done2 = !!two.next().done; } while (!r.done);
  while (!done2) done2 = !!two.next().done;
  assert.equal(plain(r.value), plain(a), name); assert.deepEqual(inkB().map(c => c.ink), want, name); assert.deepEqual(inkC().map(c => c.ink), want, name);
  assert.ok(most <= 5, `${name}: ${most} words in one step`); assert.ok(steps >= 20, `${name}: ${steps} steps`);
  table += `\n  ${name}: ${want.flat().length} strokes, ${steps} steps, at most ${most} words in one`;
}

// ---- turns: a frame gets PART ms of work, the answer comes at the end, an error arrives, an unwanted picture stops
const frames = []; globalThis.requestAnimationFrame = f => frames.push(f); performance.now = () => clock;
const settle = async () => { for (let i = 0; i < 5; i++) await null; }, frame = async () => { const l = frames.splice(0); for (const f of l) f(clock); await settle(); };
let made = 0, answer; const slow = function* () { for (let i = 0; i < 10; i++) { clock += 1; made++; yield; } return 'ready'; };
inTurns(slow()).then(v => { answer = v; }); assert.equal(made, 0); await frame(); assert.equal(made, 3); let n = 1; while (!answer && n < 20) { await frame(); n++; } assert.equal(answer, 'ready'); assert.equal(made, 10); assert.ok(n >= 4 && n <= 5, n);
let failed; inTurns((function* () { yield; throw Error('no ink'); })()).catch(e => { failed = e.message; }); await frame(); await frame(); assert.equal(failed, 'no ink');
let gone = false, closed = false; made = 0; const it = (function* () { try { yield* slow(); } finally { closed = true; } })(); let end = 'open'; inTurns(it, { stop: () => gone }).then(v => { end = v; }); await frame(); gone = true; await frame(); assert.equal(end, undefined); assert.equal(made, 3); assert.ok(closed);
assert.deepEqual([...parts(undefined)], []); assert.equal(frames.length, 0); performance.now = real;

// ---- the size of the sign buffers, counted with interruptions
const { countSignVerts } = await import('../src/signs.js');
const f = [0, 0, 3, 40, 0, 0, 0, 1, 1, 0, 100, {}, 1], items = []; for (let i = 0; i < 400; i++) items.push([f, i % 90 + 2, .6 + i % 7 * .3, .7, 3, 3.8, [0, 1, 5][i % 3], i % 12, ['약국', '달빛피부', 'CAFE', '김밥'][i % 4], 1, null, null, 0, 0]);
const all = countSignVerts(items); let tally = { at: 0, quads: 0 }, calls = 0, got; clock = 0; performance.now = () => clock += .5; do { calls++; got = countSignVerts(items, tally, clock + .4); } while (!got); performance.now = real;
assert.deepEqual(got, all); assert.ok(calls > 20, `${calls} calls`); assert.ok(all[0] > 4000 && all[1] === all[0] * 1.5);
console.log('PASS paint-turns' + table);
