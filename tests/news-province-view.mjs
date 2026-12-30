import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { xz } from '../scripts/lib/korea-cells.mjs';

// Run the real news phone renderer in this standalone Node process. No game loop.
const baseURI = new URL('../public/', import.meta.url).href;
let clock = 7000, calls = 0;
globalThis.performance = { now: () => clock };
Date.now = () => Date.parse('2026-12-13T14:00:00+09:00');
globalThis.document = {
  baseURI, createElement: () => ({ style: {}, classList: { add() {} } }),
  head: { appendChild() {} }, body: { append() {} }, getElementById: () => null,
};
globalThis.location = { search: '' };
globalThis.requestAnimationFrame = globalThis.setTimeout = globalThis.setInterval = () => 0;
globalThis.addEventListener = () => {};
globalThis.fetch = async url => {
  assert.match(url, /\/data\/(news\/[^/]+|seoul-markets)\.json$/);
  return { ok: true, json: async () => JSON.parse(readFileSync(new URL(url), 'utf8')) };
};
const { createNews } = await import('../public/news/news.js');
const [x, z] = xz(129.0596, 35.1577);
const G = { st: { pos: { x, z }, mode: 'walk' }, weather: { mode: 'snow' }, heightAt: () => 0 };
const api = await createNews({ G, toXZ: (lat, lon) => xz(lon, lat) });
const actions = [], labels = [];
const ui = {
  A(fn) { return actions.push(fn); },
  row(icon, label) { labels.push(label); return label; },
  note: text => text, refresh() {}, btn: () => '',
};
const view = () => {
  actions.length = labels.length = 0;
  api.appDef.render(ui);
  return labels[0];
};
view();
actions[1]();
assert.equal(view(), '부산 📍');
const snow = () => api.active.find(e => e.live && e.k === 'wx');
const first = snow();
assert.equal(first.sd, '부산');

// A conflicting place lookup tests isolation between news selection and event anchors.
G.areaAt = () => { calls++; return { sido: '경남' }; };
clock += 2001;
assert.equal(view(), '경남 📍');
assert.equal(calls, 5);
for (let i = 0; i < 10; i++) { clock += 150; view(); }
assert.equal(calls, 5);
assert.deepEqual(snow(), first);
G.areaAt = () => { calls++; return null; };
clock += 2001;
assert.equal(view(), '부산 📍');
assert.equal(calls, 6);
assert.deepEqual(snow(), first);
console.log('news locality cache, fallback and weather anchors OK');
