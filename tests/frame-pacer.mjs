// Frame pacer: never slower than unpaced frames, more even where that costs
// nothing, phones stop at 60 fps, battery cap holds.
import assert from 'node:assert/strict';
import { frameLimit, framePacer } from '../public/lib/frame-pacer.js';

// work(i, beats) gives the main-thread ms of frame i; busy frames delay the next rAF.
function run(hz, work, { paced = true, phone = false, secs = 40 } = {}) {
  const p = framePacer({ phone }), v = 1e3 / hz;
  let t = 0, busy = 0, last = -1, i = 0;
  const gaps = [];
  while (t < secs * 1e3) {
    t += v;
    if (t < busy) continue;
    if (paced) { if (!p.due(t)) continue; } else p.due(t);
    const w = work(i++, paced ? p.beats : 1);
    busy = t + w;
    if (last >= 0 && t > 10e3) gaps.push(t - last);
    last = t;
    p.judge(w);
  }
  const s = gaps.slice().sort((a, b) => a - b), mean = s.reduce((a, b) => a + b, 0) / s.length;
  const mid = s[s.length >> 1], even = s.filter(g => Math.abs(g - mid) < 1).length / s.length;
  return { fps: +(1e3 / mean).toFixed(1), even: +even.toFixed(2), beats: p.beats, beat: +p.beat.toFixed(2) };
}
let seed = 7;
const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
const jit = (m, j) => () => m * (1 + j * (rnd() - .5));
// Heavy tail like the measured Mac (median 12.7, p95 22.5 ms), plus 20% slower
// work while paced slowly (clock-down).
const mac = (i, beats) => (rnd() < .1 ? 18 + rnd() * 8 : 10 + rnd() * 5) * (beats > 2 ? 1.2 : 1);

const cases = [
  ['120 Hz light', 120, jit(4, 0)],
  ['120 Hz 12 ms', 120, jit(12, .3)],
  ['120 Hz 6 to 10 ms', 120, jit(8, .5)],
  ['120 Hz 16 to 26 ms', 120, jit(21, .5)],
  ['120 Hz Mac-like tail with clock-down', 120, mac],
  ['60 Hz 24 ms', 60, jit(24, .3)],
  ['60 Hz 10 ms', 60, jit(10, 0)],
];
for (const [name, hz, w] of cases) {
  seed = 7; const a = run(hz, w, { paced: false });
  seed = 7; const b = run(hz, w);
  assert.ok(b.fps >= a.fps * .96, `${name}: paced ${b.fps} fps must not be slower than unpaced ${a.fps} ` + JSON.stringify(b));
  assert.ok(b.even >= a.even - .02, `${name}: paced must be at least as even ` + JSON.stringify({ a, b }));
}
seed = 7; let r = run(120, jit(12, .3));
assert.ok(r.fps > 59 && r.even > .95, '120 Hz with 12 ms frames: even 60 ' + JSON.stringify(r));
seed = 7; r = run(120, jit(4, 0), { phone: true });
assert.ok(r.fps < 61 && r.fps > 59, 'phones stop at 60 fps on 120 Hz screens ' + JSON.stringify(r));
seed = 7; r = run(120, mac);
assert.ok(r.fps >= 55, 'Mac-like frames never settle at 30 ' + JSON.stringify(r));
seed = 7; r = run(120, jit(21, .5));
assert.ok(Math.abs(r.beat - 1e3 / 120) < .5, 'learns 120 Hz from 16.7, 25 and 33 ms deltas ' + JSON.stringify(r));
// Load drops: rhythm comes back up.
{
  const p = framePacer(), v = 1e3 / 60; let t = 0, busy = 0;
  for (let i = 0; i < 4000; i++) { t += v; if (t < busy || !p.due(t)) continue; const w = i < 1500 ? 24 : 6; busy = t + w; p.judge(w); }
  assert.equal(p.beats, 1, 'returns to 60 fps when frames get light');
}
for (const hz of [60, 90, 120, 144, 165, 240]) for (const cap of [30, 60]) {
  const due = frameLimit();
  const adaptive = framePacer(); adaptive.cap = cap;
  let frames = 0, paced = 0;
  for (let i = 0; i < 10 * hz; i++) {
    const t = Math.round(i * 10000 / hz) / 10;
    if (due(t, cap)) frames++;
    if (adaptive.due(t)) paced++;
  }
  assert.equal(paced, 10 * cap, `adaptive ${hz} Hz at ${cap} FPS`);
  assert.equal(frames, 10 * cap, `${hz} Hz at ${cap} FPS`);
}
{
  const due = frameLimit();
  assert.ok(due(0, 30) && !due(16, 30) && due(17, 60));
  assert.ok(due(5000, 60) && !due(5001, 60), 'no catch-up after a stall');
  assert.ok(due(5002, 0) && due(5003, 30), 'resize or resume resets the deadline');
}

// Frame cap.
{
  const p = framePacer(); p.cap = 30; const v = 1e3 / 60; let t = 0, n = 0;
  for (let i = 0; i < 600; i++) { t += v; if (p.due(t)) { n++; p.judge(3); } }
  assert.ok(n >= 290 && n <= 310, 'cap 30 draws every other vsync, got ' + n);
}
console.log('frame-pacer ok');
