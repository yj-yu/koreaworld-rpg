// Running water, ice and rain of the valley falls: the sheet hangs on the lip that the model script draws, water follows the months, ice the frost.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { lcAt } from '../scripts/lib/korea-landcover.mjs';
import { xz } from '../public/visit/kit.js';
import { THINGS } from '../public/ui/things-to-do.js';
import { FALLS, jiktangLip } from '../public/waterfalls/falls.js';
import { pillars } from '../public/waterfalls/ice.js';
import { WATERFALLS } from '../public/waterfalls/list.js';
import { baseFlow, flowOf, iceOf, rainOf, soak } from '../public/waterfalls/season.js';
import { createFall } from '../public/waterfalls/visit.js';
import { createWater, sheets } from '../public/waterfalls/water.js';

const heroes = new Map(JSON.parse(readFileSync('public/data/world-static.json', 'utf8')).heroLandmarks.map(h => [h.id, h]));
const words = JSON.parse(readFileSync('public/i18n/en.json', 'utf8'));

assert.equal(WATERFALLS.length, Object.keys(FALLS).length);
for (const [id, lat, lon, wake] of WATERFALLS) {
  const fall = FALLS[id.slice(5)];
  const hero = heroes.get(fall.model);
  assert.deepEqual([lat, lon], [hero.lat, hero.lon], `${id} wakes where its model stands`);
  assert.deepEqual(fall.at, [lat, lon]);
  assert(wake >= 250 && wake <= 600);
  for (const text of [fall.name, ...fall.facts]) assert(words[text], `English for ${text}`);
  for (const part of fall.parts) {
    const [top, foot] = [part.at(0, 0), part.at(0, 1)];
    assert(Math.abs(top[1] - foot[1] - part.h) < .3, `${id}: falls ${part.h} m`);
    for (let t = 0; t < 1; t += .1) assert(part.at(0, t)[1] >= part.at(0, t + .1)[1], `${id}: water never climbs`);
    assert(Math.hypot(foot[0] - part.foot[0], foot[2] - part.foot[2]) < 2.2, `${id}: it lands in its foam`);
  }
}
// the lip drawn here is the one of the model: its white water lies between the lip and 5 m in front of it
assert(jiktangLip(-36) > 29 && jiktangLip(25) < 13 && Math.abs(jiktangLip(1.5) - 22.2) < 1.2);

// Inland stations peak in July, the east coast in August.
for (const [id, fall] of Object.entries(FALLS)) {
  assert.equal(fall.rain.length, 12);
  const days = Array.from({ length: 366 }, (_, d) => baseFlow(fall, d));
  const month = d => new Date(Date.UTC(2028, 0, 1 + d)).getUTCMonth() + 1;
  assert.equal(month(days.indexOf(Math.max(...days))), id === 'yongso' ? 8 : 7);
  assert([12, 1].includes(month(days.indexOf(Math.min(...days)))));
  assert(days.every(v => v > 0 && v <= fall.basin));
  assert(Math.abs(days[365] - days[0]) < .002);
}
const share = (fall, d) => baseFlow(fall, d) / fall.basin;
assert(share(FALLS.jiktang, 196) > share(FALLS.yongchu, 196));
assert(share(FALLS.yongso, 258) > share(FALLS.jiktang, 258));

assert.equal(rainOf('clear'), 0);
let left = 0;
for (let i = 0; i < 1200; i++) left = soak(left, rainOf('storm'), .5);
assert(left > .85, 'ten minutes of a storm');
const wet = left;
for (let i = 0; i < 1200; i++) left = soak(left, 0, .5);
assert(left > wet * .85 && left < wet, 'still high ten minutes after it');

// Rain after a storm slows drainage. Two shorter intervals agree with a long one.
const shower = soak(1, .6, 1800);
assert(shower > soak(1, 0, 1800) && shower < 1);
assert(Math.abs(soak(soak(1, .6, 600), .6, 1200) - shower) < 1e-12);

// A stalled frame and a series of small frames cover the same time in the valley.
function storm(steps) {
  const g = { weather: { mode: 'clear' }, st: { pos: { x: 0, z: 0 } } };
  const visit = createFall({
    THREE, scene: new THREE.Scene(), G: () => g, xz: () => [0, 0],
    kst: () => new Date(Date.UTC(2027, 6, 15)),
  }, FALLS.jiktang);
  visit.step(0);
  g.weather.mode = 'storm';
  for (const dt of steps) visit.step(dt);
  const { left, flow } = visit.state;
  visit.dispose();
  return { left, flow };
}
const long = storm([60]);
assert.equal(long.left, soak(0, 1, 60));
for (const dt of [.125, .75, 1.5]) {
  const short = storm(Array(60 / dt).fill(dt));
  assert(Math.abs(short.flow - long.flow) < 1e-12);
}

// the winter: solid in the Gangwon mountains in January, open water from April to November
for (const fall of Object.values(FALLS)) {
  for (const d of [105, 200, 300]) assert.equal(iceOf(fall, d), 0);
  const [autumn, deep] = [flowOf(fall, 280, 0, 0), flowOf(fall, 25, 0, iceOf(fall, 25))];
  assert(deep < autumn * .8);
}
assert(iceOf(FALLS.yongso, 25) > .7 && iceOf(FALLS.yongso, 25) > iceOf(FALLS.yongchu, 25), 'colder in the north');

// what the graphics card gets
for (const [id, fall] of Object.entries(FALLS)) {
  const s = sheets(fall.parts);
  const full = pillars(fall.parts, 1);
  const thin = pillars(fall.parts, .3);
  assert(s.I.length / 3 + full.i.length / 3 < 12000, `${id}: ${s.I.length / 3} + ${full.i.length / 3} triangles`);
  assert(full.i.length > thin.i.length, 'a hard winter has more ice');
  assert(s.P.every(Number.isFinite) && full.p.every(Number.isFinite));
  assert(Math.max(...s.I) < s.P.length / 3 && full.p.length / 3 < 65536);
  const water = createWater(THREE, fall);
  water.freeze(.8);
  assert.equal(water.meshes().length, 2);
  water.freeze(0);
  assert.equal(water.meshes().length, 1, 'the ice is gone in spring');
  water.dispose();
}
// A dry viewpoint for the river-wide falls. The ordinary prompt at the foam stays available.
{
  const fall = FALLS.jiktang, scene = new THREE.Scene(), [x, z] = xz(...fall.at);
  const pin = THINGS.flatMap(([, rows]) => rows.flatMap(([,, pins]) => pins || [])).find(p => p[3] === 'fall-jiktang');
  assert(pin, 'the activity app offers the viewpoint');
  const [px, pz] = xz(pin[1], pin[2]);
  const g = { st: { pos: { x: px, z: pz } }, weather: { mode: 'clear' } };
  const out = [], said = [];
  const it = createFall({
    THREE, scene, xz, G: () => g, kst: () => new Date(Date.UTC(2027, 6, 15)),
    L: text => text, say: line => said.push(line), onFoot: () => true,
  }, fall);
  assert.equal(it.destination(), null);
  const model = new THREE.Group();
  model.name = 'lm-near-' + fall.model;
  model.position.set(x, 0, z);
  model.add(new THREE.Group());
  scene.add(model);
  it.step(1);
  const at = it.destination();
  assert(![13, 255].includes(lcAt(px, pz)), 'the actual phone pin stands on mapped dry land');
  assert(Math.hypot(at.x - px, at.z - pz) < at.r, 'arrive within reach of the action');
  assert(![13, 255].includes(lcAt(at.x, at.z)), 'viewpoint stands on mapped dry land');
  it.near(x, z, out);
  assert.equal(out.length, 0, 'not at the river centre');
  g.weather.mode = 'storm';
  it.step(120);
  it.near(px, pz, out);
  assert.equal(out.length, 1);
  assert.equal(out[0].label, at.label);
  out[0].run();
  assert.match(said[0], /비가 와서/, 'the bank prompt reflects the elapsed rain at the falls');
  const [fx, , fz] = fall.parts[0].foot;
  it.near(x + fx, z + fz, out);
  assert.equal(out.length, 2);
  it.dispose();
  assert.equal(it.destination(), null);
}
console.log(`[OK] ${WATERFALLS.length} waterfalls run, swell and freeze`);
