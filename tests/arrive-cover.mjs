// The loading screens lift once the place stands still, never earlier, and never keep the player out for good.
import assert from 'node:assert/strict';
import { settle, meter, remaining, travel } from '../public/ui/arrive.js';

const city = left => {
  const G = { left, worldFrames: 0, skips: 0, zeroHitch: { info: { get skips() { return G.skips; } } },
    streamer: { pendingUploads: 0, stats: () => ({ inFlight: G.left, queued: 0, commitQueueLen: 0 }) } };
  const t = setInterval(() => { G.worldFrames++; if (G.left && G.drain !== false) G.left--; }, 5);
  G.end = () => clearInterval(t);
  return G;
};

{ // Streets first, then the late body. Both are waited for, and the share only reaches 1 when nothing is left.
  const G = city(5), seen = [];
  let body = false;
  setTimeout(() => { body = true; }, 250);
  assert.equal(remaining(G, [{ busy: true }, null, undefined], [() => false]), 10);
  assert.equal(await settle(G, { need: [() => body], on: f => seen.push(f) }), true);
  assert.ok(body, 'lifted before the body was there');
  assert.equal(G.left, 0);
  assert.ok(seen[0] < 1 && seen.at(-1) === 1);
  G.end();
}
{ // A file that never answers: the city opens after the stall, long before the limit.
  const G = city(3); G.drain = false;
  const t0 = performance.now();
  assert.equal(await settle(G, { ms: 5000, stall: 200 }), false);
  assert.ok(performance.now() - t0 < 1500);
  G.end();
}
{ // Slow but moving work is not a stall. The limit still holds when frames never come.
  const G = city(0); G.end();
  const t0 = performance.now();
  assert.equal(await settle(G, { ms: 300, stall: 100 }), false, 'no frame was drawn');
  assert.ok(performance.now() - t0 >= 290);
}
{ // Objects skipped while their shaders are built are still missing from the picture.
  const G = city(0); G.skips = 2;
  setTimeout(() => { G.skips = 0; }, 200);
  const t0 = performance.now();
  assert.equal(await settle(G), true);
  assert.ok(performance.now() - t0 >= 190);
  G.end();
}
{ // The bar never goes back, creeps while nothing is reported, and stays under its ceiling.
  const seen = [], bar = meter(v => seen.push(v), 4);
  bar.to(0, .5);
  await new Promise(r => setTimeout(r, 120));
  const crept = bar.at;
  assert.ok(crept > 0 && crept < .5, 'creeps below the ceiling');
  bar.to(.4); bar.to(.1);
  await new Promise(r => setTimeout(r, 200));
  assert.ok(bar.at >= .39 && bar.at < .5);
  bar.full();
  assert.equal(seen.at(-1), 1);
  assert.ok(seen.every((v, i) => !i || v >= seen[i - 1]), 'the bar went back');
}
{ // Behind another screen a jump only moves the player.
  globalThis.document = { querySelector: () => ({}) };
  assert.equal(await travel({}, '서면', async on => { assert.equal(on, undefined); return 7; }), 7);
}
console.log('[PASS] loading screens wait for the place, move forward and always let go');
