// Frame pacer: picks an even rhythm the frames keep, never stalls, phones stop at 60 fps.
import assert from 'node:assert/strict';
import { framePacer } from '../public/lib/frame-pacer.js';

function run(hz, workMs, opts = {}, secs = 30, jitter = 0) {
  const p = framePacer(opts), v = 1e3 / hz;
  let t = 0, busy = 0, drawn = 0, lastDraw = -1, seed = 7;
  const gaps = [];
  const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
  while (t < secs * 1e3) {
    t += v;
    if (t < busy) continue; // main thread still working: this vsync gets no rAF
    if (!p.due(t)) continue;
    const w = workMs * (1 + jitter * (rnd() - .5));
    busy = t + w; drawn++;
    if (lastDraw >= 0 && t > secs * 500) gaps.push(t - lastDraw);
    lastDraw = t;
    p.judge(w);
  }
  gaps.sort((a, b) => a - b);
  const mid = gaps[gaps.length >> 1], even = gaps.filter(g => Math.abs(g - mid) < 1).length / gaps.length;
  return { beats: p.beats, fps: p.fps, beat: p.beat, even: +even.toFixed(2), spread: gaps[gaps.length * .95 | 0] - gaps[gaps.length * .05 | 0] };
}

let r = run(120, 4);
assert.equal(r.beats, 1, '120 Hz desktop with light frames keeps every vsync ' + JSON.stringify(r));
assert.ok(Math.abs(r.beat - 1e3 / 120) < .5, 'learns 120 Hz');
r = run(120, 12, {}, 30, .3);
assert.equal(r.fps, 60, '120 Hz desktop with 12 ms frames holds an even 60 fps ' + JSON.stringify(r));
r = run(120, 21, {}, 30, .5);
assert.ok(Math.abs(r.beat - 1e3 / 120) < .5, 'learns 120 Hz from 16.7, 25 and 33 ms deltas ' + JSON.stringify(r));
assert.ok(r.even >= .85 && r.fps >= 30 && r.fps <= 40, '120 Hz with 16 to 26 ms frames holds one rhythm ' + JSON.stringify(r));
r = run(120, 8, {}, 30, .5);
assert.equal(r.fps, 60, '120 Hz with 6 to 10 ms frames settles on an even 60 instead of jitter ' + JSON.stringify(r));
assert.ok(r.spread < 1, 'even gaps ' + JSON.stringify(r));
r = run(120, 4, { phone: true });
assert.equal(r.fps, 60, 'phones stop at 60 fps on 120 Hz screens ' + JSON.stringify(r));
r = run(60, 24, { phone: true }, 30, .3);
assert.equal(r.fps, 30, '60 Hz phone with 24 ms frames holds 30 fps ' + JSON.stringify(r));
r = run(60, 60);
assert.equal(r.fps, 30, 'never slower than the 36 ms rhythm limit ' + JSON.stringify(r));
r = run(60, 10);
assert.equal(r.fps, 60, '60 Hz with light frames stays at 60 ' + JSON.stringify(r));
// Load drops: rhythm comes back up.
{
  const p = framePacer(), v = 1e3 / 60; let t = 0, busy = 0;
  for (let i = 0; i < 4000; i++) { t += v; if (t < busy || !p.due(t)) continue; const w = i < 1500 ? 24 : 6; busy = t + w; p.judge(w); }
  assert.equal(p.beats, 1, 'returns to 60 fps when frames get light');
}
// Battery cap.
{
  const p = framePacer(); p.cap = 30; const v = 1e3 / 60; let t = 0, n = 0;
  for (let i = 0; i < 600; i++) { t += v; if (p.due(t)) { n++; p.judge(3); } }
  assert.ok(n >= 290 && n <= 310, 'cap 30 draws every other vsync, got ' + n);
}
console.log('frame-pacer ok');
