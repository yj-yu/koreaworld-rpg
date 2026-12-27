// The resolution and rhythm of the WebGPU renderer on simple model devices.
// node tests/webgpu-pace.mjs
import assert from 'node:assert/strict';
import { frameLimit } from '../public/lib/frame-pacer.js';
import { TIERS, createPacer } from '../src/webgpu/light/tiers.js';

const tier = TIERS.phone, H = 1000 / 60, pc = () => createPacer(H), phone = () => createPacer(H, 1000 / 30);
// gpu: ms for a full picture, fixed: the part of it that pixels do not change, work: ms of scripts, hz: the screen.
// cap: the frame limit, with the skip of the loop in main.js. drift: slow swing of the cost over 23 s.
// hitch: seconds between frames that take 150 ms more.
// Every frame starts on a refresh and at most two are on their way, so a frame lasts whole refreshes.
function play({ gpu, fixed = 0, work = 6, hz = 60, cap = 0, drift = 0, hitch = 0, seconds = 60, pacer = phone(), scale = tier.scale }) {
  const due = frameLimit(), V = 1000 / hz, seen = [];
  let t = 0, last = -1e9, tick = -1e9, free = 0, older = 0, nextHitch = hitch * 1000 || Infinity, frames = 0;
  while (t < seconds * 1000) {
    let next = t + V;
    pacer.tick(t - tick); tick = t;
    if (due(t, cap)) {
      const to = pacer.step(t - last, scale, tier, work, cap);
      if (to !== scale) seen.push([t, to]);
      scale = to; last = t; frames++;
      let cost = gpu * (1 + drift * Math.sin(t / 23000 * 2 * Math.PI)) * (fixed + (1 - fixed) * (scale / tier.scale) ** 2);
      if (t > nextHitch) { nextHitch += hitch * 1000; cost += 150; }
      older = free; free = Math.max(t + work / 2, free) + cost;
      next = Math.max(t + work, older, next);
    }
    t = Math.ceil(next / V - 1e-6) * V;
  }
  const late = seen.filter(([at]) => at > seconds * 500);
  return { scale, target: pacer.target, pacer, seen, fps: frames / seconds, perMinute: late.length / (seconds / 120), first: seen[0]?.[0], floor: seen.find(([, s]) => s <= tier.minScale)?.[0] };
}
const near = (a, b) => assert.ok(Math.abs(a - b) < .05, `${a} is not ${b}`);
let r = play({ gpu: 10 });
near(r.scale, tier.scale); near(r.target, H);
r = play({ gpu: 24 });
near(r.target, H); assert.ok(r.scale < tier.scale && r.scale > tier.minScale, 'fewer pixels hold 60');
r = play({ gpu: 60 });
near(r.target, 1000 / 30); assert.ok(r.scale >= tier.minScale, 'out of reach of 60, an even 30');
r = play({ gpu: 10, work: 26 });
near(r.scale, tier.scale); near(r.target, 1000 / 30);
// An iPhone saving power shows 30 pictures a second. The picture must not stay blurred, and hardly ever change.
r = play({ gpu: 8, hz: 30, seconds: 20 });
near(r.target, 1000 / 30); assert.ok(r.scale > tier.minScale);
r = play({ gpu: 8, hz: 30, seconds: 600 });
assert.ok(r.perMinute <= 2, r.perMinute + ' changes a minute');
// Back in a light place the fast rhythm returns.
r = play({ gpu: 60 }); r = play({ gpu: 9, pacer: r.pacer, scale: r.scale });
near(r.target, H); near(r.scale, tier.scale);
// A PC has one goal, and a slow chip gets there within four seconds.
r = play({ gpu: 60, pacer: pc() });
near(r.scale, tier.minScale); near(r.target, H); assert.ok(r.floor < 4000, r.floor + ' ms to the lowest resolution');
r = play({ gpu: 38, fixed: .58, pacer: pc() });
near(r.scale, tier.minScale); near(r.target, H); assert.ok(r.first < 1300 && r.floor < 2500, `${r.first} and ${r.floor} ms`);

// An idle PC keeps the full picture on any screen and with a frame limit.
for (const [hz, cap] of [[50, 0], [60, 30], [50, 30], [75, 30], [100, 0], [144, 0], [144, 30], [90, 60], [144, 60], [120, 30]]) {
  r = play({ gpu: 8, hz, cap, pacer: pc() });
  if (cap) near(r.fps, cap);
  assert.equal(r.seen.length, 0, `${hz} Hz, cap ${cap}: ${r.seen.length} changes`);
}
// A screen at 30, such as a television or a laptop saving power, is known only after fewer pixels did not help.
r = play({ gpu: 8, hz: 30, pacer: pc() });
near(r.target, 1000 / 30); near(r.scale, tier.scale); assert.equal(r.perMinute, 0);
// The frame limit raised, or the window moved to a faster screen, brings the fast goal back.
r = play({ gpu: 24, cap: 30, pacer: pc() }); near(r.scale, tier.scale); near(r.target, 1000 / 30);
r = play({ gpu: 24, pacer: r.pacer, scale: r.scale }); near(r.target, H); assert.ok(r.scale < tier.scale);
r = play({ gpu: 8, hz: 50, pacer: pc() }); near(r.target, 20);
r = play({ gpu: 8, pacer: r.pacer, scale: r.scale }); near(r.target, H);
// A capped or a 50 Hz screen still lowers the resolution when the chip misses that rhythm.
assert.ok(play({ gpu: 50, cap: 30, pacer: pc() }).scale < tier.scale);
assert.ok(play({ gpu: 30, hz: 50, pacer: pc() }).scale < tier.scale);
// Single hitches are not a slow chip.
for (const hitch of [2, 5]) assert.equal(play({ gpu: 10, hitch, seconds: 120, pacer: pc() }).seen.length, 0, `a hitch every ${hitch} s`);
// It settles when the load swings around the edge.
for (const gpu of [15, 17, 19, 21, 24, 28]) for (const start of [pc, phone]) {
  r = play({ gpu, fixed: .6, drift: .25, seconds: 240, pacer: start() });
  assert.ok(r.perMinute <= 3, `${gpu} ms: ${r.perMinute} changes a minute`);
}
console.log('[PASS] WebGPU pace: 60 where it can be held, else an even 30 with a sharper picture, on 30 to 144 Hz and with a cap');
