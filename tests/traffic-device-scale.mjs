// 기기 성능에 맞춘 교통량(public/traffic-ext/regional.js devTraffic): 느린 프레임이 이어질 때만 10%씩, 최대 50%, 여유가 오래 가면 되돌림
import assert from 'node:assert/strict';
import { devTraffic } from '../public/traffic-ext/regional.js';
globalThis.__koopDevTraffic = 1;
const toasts = [], f = devTraffic(m => toasts.push(m));
let t = 0, k = 1;
const run = (ms, frame, low = false) => { for (const end = t + ms; t < end; t += frame) k = f(t, low); return k; };
assert.equal(run(20000, 16.7), 1, '60 fps keeps every car');
assert.equal(run(3000, 30), 1, 'a short slow spell changes nothing');
assert.equal(run(2000, 1000), 1, 'hitches over 250 ms are ignored');
assert.equal(run(4500, 30), .9, 'slow for 4 s: 10% fewer');
assert.equal(run(60000, 30), .5, 'never below half');
assert.equal(toasts.length, 2, 'notices at most once a minute');
assert.match(toasts[0], /10% 줄였어요/);
assert.equal(run(20000, 20), .5, '50 fps holds the current share without oscillating');
assert.equal(run(17000, 1000 / 60), .6, 'a stable 60 Hz display restores one step after 15 s of headroom');
assert.equal(run(61000, 1000 / 60), 1, '60 fps restores full traffic');
assert.equal(run(10000, 30, true), 1, 'phones: 33 fps is fine');
// A cap of 30 frames a second chosen on a desktop (settings, or the default on battery): 33 ms frames are the cap, not the device.
{
  const g = devTraffic(() => {});
  let at = 0, share = 1;
  const held = (ms, frame, cap = 30) => { for (const end = at + ms; at < end; at += frame) share = g(at, false, cap); return share; };
  assert.equal(held(60000, 1000 / 30), 1, 'a desktop that holds its 30 fps cap keeps every car');
  assert.equal(held(8000, 50), .9, 'one that cannot hold the cap still loses cars');
  assert.equal(held(60000, 50), .5);
  assert.equal(held(18000, 1000 / 30), .6, 'and gets them back at the capped rhythm');
  assert.equal(held(4500, 30, 0), .5, 'without a cap 30 ms frames are slow, as before');
}
globalThis.__koopDevTraffic = .7; assert.equal(f(t + 16, false), .7, 'fixed share for tests');
globalThis.__koopDevTraffic = 0; assert.equal(f(t + 32, false), 1, 'off');
console.log('traffic device scale ok', toasts.length);
