// The wider circle of real buildings over the city: only high up, only with time to spare, and gone at the first slow moment.
// node tests/webgpu-far-city.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FAR, createFarCity, farRule } from '../src/webgpu/far-city.js';

const run = (step, n, ...a) => { let r; for (let i = 0; i < n; i++) r = step(...a); return r; };
let step = farRule();
assert.equal(run(step, 9, 200, 10, true), '', 'not before ten good seconds');
assert.equal(step(200, 10, true), 'far');
assert.equal(step(200, 250, true), 'keep', 'fast flight fetches nothing more');
assert.equal(step(70, 10, true), 'far', 'a dip changes nothing');
assert.equal(step(30, 10, true), '', 'the street has its usual circle');
assert.equal(run(step, 10, 200, 10, true), 'far');
assert.equal(step(200, 10, false), '', 'one slow second ends it');
assert.equal(run(step, 58, 200, 10, true), ''); assert.equal(run(step, 3, 200, 10, true), 'far', 'again after a minute');
step(200, 10, false); assert.equal(run(step, 110, 200, 10, true), '', 'the next wait is twice as long');
step = farRule(); assert.equal(run(step, 500, 200, 10, false), '', 'never on a slow chip');
step = farRule(); assert.equal(run(step, 500, 2, 5, true), '', 'never on the street');

// With the real function of the streamer, whose circle a new quality resets.
const set = /setReach: (f => \{.*?\}),\n/.exec(readFileSync(new URL('../src/streamer.js', import.meta.url), 'utf8'))?.[1];
assert.ok(set, 'the streamer takes a circle');
assert.match(readFileSync(new URL('../scripts/vite-webgpu.mjs', import.meta.url), 'utf8'), /renderer\.setCity\(\{[^}]*, streamer \}\)/, 'the renderer is given the streamer');
const high = { nearR: 850, midR: 1900, evictR: 2500, cap: 120 };
const city = new Function('high', `let lodCfg = high; return { setReach: ${set}, get circle() { return lodCfg; }, reset() { lodCfg = high; }, terrainHeightAt: () => 20 };`)(high);
const camera = { matrixWorld: { elements: [...Array(12).fill(0), 0, 300, 0, 1] } };
const frames = (each, seconds, full = true) => { for (let i = 0; i < seconds * 60; i++) { t += 1000 / 60; each(camera, t, full); } };
let t = 0;
globalThis.__koopCull = {};
frames(createFarCity(city, { handheld: false }), 30); assert.equal(city.circle.midR, FAR.midR, 'on by itself');
city.setReach(null);
globalThis.location = { search: '?far=0' };
frames(createFarCity(city, { handheld: false }), 30); assert.equal(city.circle, high, 'the address can switch it off');
globalThis.location = { search: '?far=1' };
let each = createFarCity(city, { handheld: false });
frames(each, 15); assert.equal(city.circle.midR, FAR.midR); assert.equal(city.circle.nearR, high.nearR, 'near detail stays as it is');
city.reset(); frames(each, 2); assert.equal(city.circle.midR, FAR.midR, 'also after another quality was picked');
frames(each, 2, false); assert.equal(city.circle, high, 'back to the very same circle');
delete globalThis.__koopCull;
each = createFarCity(city, { handheld: false }); frames(each, 30); assert.equal(city.circle, high, 'not without the store');
createFarCity(city, { handheld: true })(camera, 1e9, true); assert.equal(city.circle, high, 'not on phones');
console.log('[PASS] webgpu-far-city');
