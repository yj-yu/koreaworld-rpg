// Migratory birds outside Seoul: seasons and hours, sites on real water and farmland, the way of a flock in numbers and in the shader, the cost near and far
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import * as THREE from 'three';
import * as SHIPPED from '../src/three-ns.js';
import { landAt, toXZ } from '../scripts/bake-salt-pans.mjs';
import { FITS, MOST_FLOCKS } from '../scripts/bake-country-birds.mjs';
import { COMPANY, KINDS, ROUTINE, drawnOf } from '../public/countryside/birds/species.js';
import { CLOUD, FIELD, ROOST, SEASONS, monthOf, placeAt, present } from '../public/countryside/birds/calendar.js';
import { MOTION_GLSL, bird, centre, flight, holdUntil } from '../public/countryside/birds/motion.js';
import { flying, resting, spread, steps } from '../public/countryside/birds/layout.js';
import { farBird, nearBird } from '../public/countryside/birds/shapes.js';
import { lakeAt } from '../public/countryside/birds/surface.js';
import { ROWS } from '../public/countryside/birds/shader.js';
import { MOST, createCountryBirds, detail, flocksOf } from '../public/countryside/birds/index.js';
import { settle } from '../public/countryside/birds/surface.js';
import { sunTimes } from '../public/lib/sun-times.js';

const { hypot } = Math;
const read = f => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url)));
const kst = text => Date.parse(text + ':00+09:00');

// ---- data ----

execFileSync(process.execPath, ['scripts/bake-country-birds.mjs', '--check'], { cwd: new URL('..', import.meta.url) });
const { sites } = read('public/data/country/birds.json');
const table = read('data/country-birds/sites.json');
const site = name => sites.find(s => s.name.startsWith(name));
sites.forEach((s, k) => {
  const all = s.birds.flatMap(b => b.flocks);
  assert(all.length <= MOST_FLOCKS && MOST_FLOCKS <= ROWS, `${s.name}: ${all.length} flocks`);
  assert(hypot(s.x, s.z) > 13000 + s.r, `${s.name} lies outside Seoul`);
  const taken = [];
  s.birds.forEach((b, i) => {
    const line = table.sites[k].birds[i];
    assert(table.sources[line.source], `${s.name} ${b.kind}: no source`);
    assert.equal(b.count, line.count, 'the real count is kept');
    const drawn = b.flocks.reduce((n, f) => n + f[0], 0);
    assert.equal(drawn, drawnOf(b.count));
    assert(drawn < b.count);
    for (const [n, ax, az, bx, bz] of b.flocks) {
      const r = spread(KINDS[b.kind], n);
      assert(FITS[line.roost.on](ax, az, r) && FITS[line.field.on](bx, bz, r), `${s.name}: ${b.kind} not on ${line.roost.on} or ${line.field.on}`);
      assert.equal(landAt(ax, az).cover === 13, b.wet[0]);
      assert.equal(landAt(bx, bz).cover === 13, b.wet[1]);
      for (const [x, z, area] of [[ax, az, line.roost], [bx, bz, line.field]]) {
        assert(hypot(x - s.x, z - s.z) <= s.r, 'inside its circle');
        const [cx, cz] = toXZ(area.lat, area.lon);
        assert(hypot(x - cx, z - cz) < 3100, `${s.name}: a place far from where it is known`);
        assert(taken.every(t => hypot(t[0] - x, t[1] - z) > t[2] + r), `${s.name}: two flocks in one place`);
        taken.push([x, z, r]);
      }
    }
  });
});

// ---- season ----

const here = (kind, day) => present(SEASONS[kind], monthOf(kst(day + 'T12:00')));
assert(Math.abs(monthOf(kst('2027-10-16T12:00')) - 10.5) < .01);
assert(here('teal', '2027-01-15') === 1, 'over the turn of the year');
assert(here('dunlin', '2027-05-05') === 1 && here('dunlin', '2027-09-05') === 1 && here('dunlin', '2027-07-01') === 0 && here('knot', '2027-01-10') === 0);
assert(here('spoonbill', '2027-06-20') === 1 && here('spoonbill', '2026-12-26') === 0);
for (const kind in SEASONS) {
  for (let m = 1; m < 13; m += .05) {
    const step = Math.abs(present(SEASONS[kind], m) - present(SEASONS[kind], m + .05));
    assert(step < .2, `${kind}: birds come and go all at once at ${m.toFixed(2)}`);
  }
}
for (const s of sites) if (!/Yubu|Aphae|Namdong/.test(s.name)) assert.equal(flocksOf(s, 7.5, false).length, 0, `${s.name}: birds in July`);

// ---- hours ----

const sun = sunTimes(35.55, 126.72, kst('2027-01-10T12:00'));
const at = (routine, hour, q = .5, tide = 0) => placeAt(routine, q, (hour + 24) % 24, sun, tide);
for (const q of [0, .5, .99]) {
  assert(at('geese', 2, q) === ROOST && at('geese', 12, q) === FIELD && at('geese', 20, q) === ROOST);
  assert(at('cranes', 0, q) === ROOST && at('cranes', 12, q) === FIELD);
  assert(at('dusk', 13, q) === ROOST && at('dusk', sun.set + .2, q) === ROOST, 'teal rest until well after sunset');
  assert.equal(at('dusk', sun.set + .5, q), CLOUD, 'half an hour after sunset they are up');
  assert(at('dusk', sun.set + .7, q) === FIELD && at('dusk', 0, q) === FIELD && at('dusk', sun.rise - .5, q) === ROOST, 'back before dawn');
  assert(at('tide', 12, q, .1) === FIELD && at('tide', 12, q, .9) === ROOST);
}
assert(at('geese', sun.rise, 0) === FIELD && at('geese', sun.rise, .99) === ROOST, 'skeins leave one after the other');
for (const r of new Set(Object.values(ROUTINE))) {
  let changes = 0;
  for (let h = 0; h < 24; h += .02) if (at(r, h) !== at(r, h + .02)) changes++;
  assert(changes === 0 || changes === 2 || (r === 'dusk' && changes === 3), `${r}: ${changes} changes a day`);
}

// ---- the way of a flock ----

const speeds = (f, from, to, air = [0, 0, 0, 0], ground = [0, 0, 0, 0]) => {
  let [lo, hi] = [1e9, 0];
  for (let s = from; s < to; s += .5) {
    const v = hypot(...bird(f, air, ground, s + .05).map((p, i) => p - bird(f, air, ground, s - .05)[i])) / .1;
    [lo, hi] = [Math.min(lo, v), Math.max(hi, v)];
  }
  return [lo, hi];
};
const top = { teal: 27, dunlin: 24, knot: 24 };
let cruise = [1e9, 0];
for (const s of sites) {
  let seed = 0;
  for (const b of s.birds) {
    const K = KINDS[b.kind];
    for (const [n, ax, az, bx, bz] of b.flocks) {
      seed++;
      const f = flight(K, [ax, 3, az], [bx, 9, bz], { circle: K.circle, hold: K.hold, side: seed % 2 ? 1 : -1 });
      const air = flying(K, n, seed);
      const slots = resting(K, n, seed);
      assert(hypot(...centre(f, 0).map((v, i) => v - [ax, 3, az][i])) < .01 && hypot(...centre(f, f.end + 9).map((v, i) => v - [bx, 9, bz][i])) < .01, `${s.name} ${b.kind}: does not arrive`);
      for (const i of [0, n >> 1, n - 1]) {
        const g = [...slots[i], .1, -.1];
        const down = bird(f, air[i], g, -5);
        assert(hypot(down[0] - ax - g[0], down[1] - 3.1, down[2] - az - g[1]) < .01, 'on its own spot before the start');
        const there = bird(f, air[i], g, f.end + 10);
        assert(hypot(there[0] - bx - g[0], there[1] - 8.9, there[2] - bz - g[1]) < .01, 'and after the landing');
        const [, fastest] = speeds(f, 0, f.end + 6, air[i], g);
        assert(fastest < (top[b.kind] || 22), `${s.name} ${b.kind}: ${fastest.toFixed(1)} m/s`);
        for (let t = 0; t < f.end + 8; t += 1) {
          const y = bird(f, air[i], g, t)[1];
          assert(y > 2.8 && y < 9 + K.h * 1.75, `${s.name} ${b.kind}: ${y.toFixed(1)} m high at ${t} s`);
        }
        if (ROUTINE[b.kind] === 'geese') {
          const [a, z] = speeds(f, 24, f.end - 24, air[i], g);
          if (f.end > 60) cruise = [Math.min(cruise[0], a), Math.max(cruise[1], z)];
        }
      }
    }
  }
}
assert(cruise[0] >= 15 && cruise[1] <= 20, `geese at ${cruise.map(v => v.toFixed(1))} m/s`);
{
  // a cloud that is told to go on while it is up does not jump
  const f = flight(KINDS.teal, [0, 0, 0], [900, 0, 400], { circle: 150, hold: 1e6 });
  const before = centre(f, 140);
  holdUntil(f, 141);
  assert(hypot(...centre(f, 140).map((v, i) => v - before[i])) < 1e-6);
  const cloud = flying(KINDS.teal, 1100, 1).map(a => bird({ ...f, hold: 1e6, end: 1e6 }, a, [0, 0, 0, 0], 120));
  const height = cloud.map(p => p[1]);
  assert(Math.min(...height) > 25 && Math.max(...height) < 200, 'the cloud keeps off the water');
}

// ---- the same numbers in the shader ----

const js = MOTION_GLSL.replace(/^float (.*);$/m, (_, v) => 'let ' + v.replaceAll('float ', '') + ';')
  .replace(/(?:float|void) (\w+)\(([^)]*)\) \{/g, (_, name, args) => `function ${name}(${args.replaceAll('float ', '')}) {`).replaceAll('float ', 'let ')
  .replace('let moX; moY; moZ; moA; moW; moUp;', 'let moX, moY, moZ, moA, moW, moUp;');
const NAMES = { fX: 'x', fY: 'y', fZ: 'z', fAngle: 'angle', fLength: 'length', fRise: 'rise', fV: 'v', fH: 'h', fCircle: 'circle', fHold: 'hold', fCalm: 'calm', fClimb: 'climb', fBlend: 'blend', fBend: 'bend', fEnd: 'end' };
const shader = new Function(...Object.keys(NAMES), `const { sin, cos, max, min } = Math; const atan = Math.atan2; const clamp = (v, a, b) => min(b, max(a, v));
${js}
return (air, ground, t) => { moBird(...air, ...ground, t); return [moX, moY, moZ]; };`);
for (const f of [flight(KINDS.bean, [40, 3, -9], [900, 12, 1300], { side: -1 }), flight(KINDS.teal, [0, 1, 0], [-1500, 5, 700], { circle: 150, hold: 120 }), flight(KINDS.knot, [0, 1, 0], [0, 1, 0], { circle: 80, hold: 45, turn: 2 })]) {
  const run = shader(...Object.values(NAMES).map(k => f[k]));
  for (let t = -3; t < f.end + 9; t += 1.7) {
    const args = [[12, 4, -30, 1.2], [5, -8, .2, -.3], t];
    const [a, b] = [bird(f, ...args), run(...args)];
    a.forEach((v, i) => assert(Math.abs(v - b[i]) < 1e-3, `shader and numbers differ at ${t.toFixed(1)} s: ${a} and ${b}`));
  }
}

// ---- formations ----

const closest = P => {
  let d = 1e9;
  P.forEach((p, i) => { for (let j = 0; j < i; j++) d = Math.min(d, hypot(...p.map((v, k) => v - P[j][k]))); });
  return d;
};
for (const kind in KINDS) {
  const K = KINDS[kind];
  const n = Math.min(COMPANY[kind], 300);
  assert(closest(resting(K, n, 3)) > 2 * steps(K) * .7, `${kind}: birds stand in each other`);
  assert(closest(flying(K, n, 3).map(p => p.slice(0, 3))) > K.half * (K.air === 'cloud' ? .5 : 1.2), `${kind}: birds fly into each other`);
  assert(resting(K, n, 3).every(([x, z]) => hypot(x, z) < spread(K, n) * 1.35 + 1));
}
{
  const V = flying(KINDS.bean, 26, 4);
  assert(V.slice(1).every(p => p[2] < V[0][2]), 'one goose leads');
  assert(V.some(p => p[0] > 8) && V.some(p => p[0] < -8), 'two arms');
}

// ---- shapes and cost ----

assert.equal(nearBird().length, 12);
assert.equal(farBird().length, 6);
assert(MOST * nearBird().length <= 9000);
const up = ([a, b, c]) => (b[3] - a[3]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[3] - a[3]);
for (const t of nearBird().filter(t => t[0][0] === 0 || t[0][0] === 2 || t[0][0] === 3)) {
  // in the wing b is the share of the span: across is a times b
  const flat = t[0][0] ? t.map(([p, a, b, c]) => [p, a * b, 0, c]) : t;
  assert(up(flat) > 0, 'back and wings are wound to be seen from above');
}
{
  const flocks = Array.from({ length: 5 }, () => ({ birds: 400 }));
  const shares = detail(flocks, [100, 330, 900, 900, 900], [true, true], MOST);
  assert(shares[0].near && shares[1].near && !shares[2].near, 'a flock just past the edge stays detailed');
  assert(shares.reduce((n, s) => n + (s.near ? s.count : Math.ceil(s.count / 2)), 0) <= MOST);
}

// ---- running ----

let now = 1e6;
let date = 0;
Object.defineProperty(globalThis.performance, 'now', { value: () => { now += .002; return now; }, configurable: true });
Date.now = () => date;
globalThis.document = { baseURI: 'http://localhost/' };
const triangles = [];
async function world(when, hour, low = false) {
  date = kst(when + 'T12:00');
  globalThis.__game = { hour };
  const scene = new THREE.Scene();
  // only what the game ships of three.js
  const env = { THREE: SHIPPED, low, H: () => 4, cover: (x, z) => { const c = landAt(x, z)?.cover; return c === 13 ? 3 : c; }, json: async f => read('public/data/' + f) };
  const birds = createCountryBirds(env, scene);
  birds.tick(0, 0);
  await new Promise(r => setTimeout(r, 5));
  const run = (x, z, seconds) => { for (let i = 0; i < seconds * 2; i++) { now += 500; birds.tick(x, z, 0); } return birds.stats; };
  return { birds, env, scene, run, mesh: () => scene.getObjectByName('country-birds') };
}
async function theme(when, hour) {
  const w = await world(when, hour);
  globalThis.__game.scene = w.scene;
  return w;
}
{
  // The shore permits 70% of the spread, but the sloping field permits
  // only 45%. Its height must match the offset passed to the shader.
  const env = {
    H: (x, z) => x + 2 * z,
    cover: x => x < 50 ? (x <= 14 ? 3 : 11) : (x <= 109 ? 11 : 3),
  };
  const job = settle(env, {}, [[0, 0], [100, 0]], Array(17).fill([20, 10]), [true, false]);
  assert.equal(job.next().done, false);
  assert.equal(job.next().done, false);
  const [a, b] = job.next().value;
  assert.deepEqual(a.spots[0], [9, 4.5, 18]);
  assert.deepEqual(b.spots[0], [9, 4.5, 18]);
  assert.equal(b.spots.length, 17);
}

// At every site, let one minute pass across the first arrival of a
// migration season. Neither a teleport nor a clock jump should be needed.
for (const s of sites) {
  const at = t => flocksOf(s, monthOf(t), false).length;
  const start = kst('2027-01-01T00:00');
  let t = start + 36e5;
  while (t < start + 365 * 864e5 && (!at(t) || at(t - 36e5))) t += 36e5;
  assert.ok(t < start + 365 * 864e5, s.name);
  const w = await world('2027-01-01', 12);
  delete __game.hour;
  date = t - 30000;
  assert.equal(w.run(s.x, s.z, 1).flocks, 0, s.name);
  date = t + 30000;
  assert.equal(w.run(s.x, s.z, 1).flocks, at(t), s.name);
  assert.ok(w.mesh()?.count, s.name);
  date = t - 30000;
  assert.equal(w.run(s.x, s.z, 1).flocks, 0, s.name);
  assert.equal(w.mesh(), undefined);
  w.birds.dispose();
}
const camera = new THREE.PerspectiveCamera(65, 1, .3, 24000);
/** What the shader is told of the first flock: seconds of its flight, when that ends and how long it turns */
function row({ mesh, scene }) {
  const shader = { uniforms: {}, vertexShader: '', fragmentShader: '' };
  mesh().onBeforeRender({}, scene, camera);
  mesh().material.onBeforeCompile(shader);
  const data = shader.uniforms.uFlock.value.image.data;
  return { time: shader.uniforms.uTau.value[0], hold: data[9], end: data[14] };
}
for (const s of sites) {
  const { birds, scene, run, mesh } = await world(/Yubu|Aphae|Namdong/.test(s.name) ? '2027-05-05' : '2027-01-10', 12);
  const stats = run(s.x, s.z, 12);
  assert(mesh().count > 5 && stats.birds > 10 && stats.triangles <= 9000 && scene.children.length === 1, `${s.name}: ${JSON.stringify(stats)}`);
  triangles.push(stats.triangles);
  const g = mesh().geometry;
  for (const a of ['aAir0', 'aGround0', 'aGround1']) for (let i = 0; i < mesh().count * 4; i++) assert(Number.isFinite(g.attributes[a].array[i]));
  const versions = Object.values(g.attributes).map(a => a.version).join();
  for (let i = 0; i < 20; i++) { now += 16; mesh().onBeforeRender({}, scene, camera); }
  assert.equal(Object.values(g.attributes).map(a => a.version).join(), versions, 'a frame writes no bird');
  const far = s.r + 4200;
  const [fx, fz] = [[far, 0], [-far, 0], [0, far], [0, -far]].map(([a, b]) => [s.x + a, s.z + b]).find(p => sites.every(o => hypot(o.x - p[0], o.z - p[1]) > o.r + 4100));
  run(fx, fz, 1);
  assert(scene.children.length === 0 && birds.stats.birds === 0, 'nothing in the scene from afar');
  birds.dispose();
}
{
  const s = site('Yeongam');
  const [, x, z] = s.birds[0].flocks[0];
  const n = s.birds.flatMap(b => b.flocks).reduce((sum, f) => sum + f[0], 0);
  const full = (await world('2027-01-10', 13)).run(x + 900, z, 12).birds;
  const half = (await world('2027-01-10', 13, true)).run(x + 900, z, 12);
  assert(full === n && Math.abs(half.birds - n / 2) <= 3 && half.triangles <= 4500, `${full} and ${half.birds} birds`);
  assert.equal((await world('2027-07-10', 13)).run(x + 900, z, 12).birds, 0, 'none in July');

  // the clock passes sunset: the lake rises, turns, and lands in the fields
  const set = sunTimes(s.lat, s.lon, kst('2027-01-10T12:00')).set;
  const w = await world('2027-01-10', set + .2);
  const play = (hour, seconds) => { __game.hour = hour; w.run(x + 900, z, seconds); return row(w); };
  let r = play(set + .25, 10);
  assert(r.time > r.end, 'at rest before');
  r = play(set + .4, 60);
  assert(r.time > 50 && r.time < 70 && r.hold > 1e5, `up for ${r.time} s and still turning`);
  play(set + .52, 2);
  r = play(set + .67, 60);
  assert(r.end < 300 && r.time > 100, 'sent on to the fields');
  assert(play(set + .7, 200).time > r.end, 'and landed there');
}
{
  // cranes give way to a person
  const s = site('Imjin');
  const [, , , x, z] = s.birds[0].flocks[0];
  const w = await world('2027-01-10', 12);
  w.run(x + 400, z, 12);
  const calm = row(w).time;
  w.run(x + 30, z, 3);
  assert(calm > 60 && row(w).time < 4, 'they take off');
}
{
  // Two games can have terrain at the same coordinates while the first is retiring.
  const addLake = (scene, level) => {
    const bed = new THREE.BufferGeometry();
    bed.setAttribute('position', new THREE.Float32BufferAttribute([-1, level, -1, 1, level, -1, 0, level, 1], 3));
    bed.setIndex([0, 1, 2]);
    const water = new THREE.Mesh(bed);
    water.name = 'water';
    const tiles = new THREE.Group().add(water);
    scene.add(tiles);
    return tiles;
  };
  const first = new THREE.Scene(), next = new THREE.Scene();
  addLake(first, 4);
  assert.equal(lakeAt(first, 0, 0), 4);
  assert.equal(lakeAt(next, 0, 0), null);
  const tiles = addLake(next, 16);
  assert.equal(lakeAt(next, 0, 0), 16);
  assert.equal(lakeAt(first, 0, 0), 4);
  next.remove(tiles);
  addLake(next, 25);
  assert.equal(lakeAt(next, 0, 0), 25);
}
{
  // as a theme: no sites, a flock while the player is near, gone when he is back in Seoul
  const { sites: look, away } = await import('../public/countryside/birds/theme.js');
  const { env, scene } = await theme('2027-01-10', 12);
  const s = site('Yeongam');
  assert.deepEqual(look(null, s.x, s.z, 40, env), []);
  await new Promise(r => setTimeout(r, 5));
  for (let i = 0; i < 30; i++) { now += 500; look(null, s.x, s.z, 40, env); }
  assert(scene.getObjectByName('country-birds'));
  away();
  away();
  assert.equal(scene.children.length, 0);
}
console.log(`[OK] ${sites.length} sites, geese at ${cruise.map(v => v.toFixed(1)).join(' to ')} m/s, up to ${Math.max(...triangles)} triangles at noon`);
