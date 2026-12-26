// Hillsides: where graves, fire watch, groves, dams and terraces stand, what the seasons change, and that every shape fits the ground and the budget
import assert from 'node:assert/strict';
import { buildSite, checkSite, outward, testEnv, villagesAt } from './lib/countryside.mjs';
import * as hill from '../public/countryside/hill/index.js';
import { gully, HIGH, wings } from '../public/countryside/hill/check-dam.js';
import { rises } from '../public/countryside/hill/fire-watch.js';
import { layPlot, plotAt } from '../public/countryside/hill/graves-plan.js';
import { walls } from '../public/countryside/hill/sandam.js';
import { chestnutShare, growsGarlic, sapShare, terraceShare } from '../public/countryside/hill/regions.js';
import { beside, passOf } from '../public/countryside/hill/roads.js';
import { line, taps } from '../public/countryside/hill/sap.js';
import { fireSeason, fruiting, grass, netsOut, sapRuns, straw, terraceCrop } from '../public/countryside/hill/seasons.js';
import { contours } from '../public/countryside/hill/terraces.js';
import { landAt } from '../scripts/bake-salt-pans.mjs';

const day = (month, date) => Math.round((Date.UTC(2027, month - 1, date) - Date.UTC(2027, 0, 1)) / 864e5);
const slope = (rise, yaw = 0) => ({ rise, yaw });

// ---- the year ----

assert(fireSeason(day(2, 1)) && fireSeason(day(5, 15)) && fireSeason(day(11, 1)) && fireSeason(day(12, 15)));
assert(!fireSeason(day(1, 31)) && !fireSeason(day(5, 16)) && !fireSeason(day(10, 31)) && !fireSeason(day(12, 16)));
assert(sapRuns(day(3, 1)) && !sapRuns(day(1, 20)) && !sapRuns(day(4, 10)));
assert(fruiting(day(5, 1)) && fruiting(day(10, 1)) && !fruiting(day(1, 15)) && !fruiting(day(8, 1)));
assert.equal(straw(day(1, 15)), 1);
assert.equal(straw(day(7, 15)), 0);
for (const family of [0, .5, .999]) {
  assert(grass(day(8, 20), family) > .35, 'high grass before the cutting');
  assert(grass(day(9, 20), family) < .1, 'cut before Chuseok');
}
assert(netsOut(day(10, 1)) && !netsOut(day(7, 1)), 'nuts fall in autumn');
for (let d = 0; d < 366; d++) {
  for (const garlic of [true, false]) assert(terraceCrop(d, garlic).colour.every(v => v > 0 && v < 1));
}
const greener = c => c[1] - c[0];
assert(greener(terraceCrop(day(2, 1), true).colour) > .1 && greener(terraceCrop(day(2, 1), false).colour) < 0, 'garlic is green in winter');

// ---- regions ----

assert(chestnutShare('공주시') > 5 * chestnutShare('파주시'));
assert(sapShare('구례군') > 0 && sapShare('파주시') === 0);
assert(terraceShare('남해군') > .5 && terraceShare('김제시') === 0 && growsGarlic('남해군'));

// ---- plots of graves ----

for (const style of ['single', 'pair', 'rows', 'jeju', 'vault']) {
  for (let seed = 1; seed < 80; seed++) {
    const { mounds, half } = layPlot(style, seed);
    assert.equal(mounds.length === 0, style === 'vault');
    for (const [k, a] of mounds.entries()) {
      assert(Math.abs(a.u) + a.r <= half + 1e-9);
      for (const b of mounds.slice(k + 1)) assert(Math.hypot(a.u - b.u, a.v - b.v) >= a.r + b.r, `${style} ${seed}: mounds touch`);
      if (style !== 'jeju') continue;
      const [, front, back] = walls(half);
      assert(a.v + a.r < front[1] && a.v - a.r > back[1] && Math.abs(a.u) + a.r < back[0], 'inside the wall');
    }
  }
}

const base = await testEnv({ cover: x => (x < 0 ? 1 : 11) });
const seen = { ...base, villages: { near: () => [{ x: 300, z: 0, r: 100 }], town: () => ({ sido: '충남' }) }, cover: base.cover };
assert(plotAt(seen, 20, 0, slope(.15)), 'a south slope at the forest edge');
assert.equal(plotAt(seen, 20, 0, slope(.15, Math.PI)), null, 'not on the north side');
assert.equal(plotAt(seen, 20, 0, slope(.01)), null, 'not in the paddies');
assert.equal(plotAt(seen, -20, 0, slope(.15)), null, 'not under the trees');
assert.equal(plotAt(seen, 300, 0, slope(.15)), null, 'not in the village');
assert.equal(plotAt({ ...seen, villages: { ...seen.villages, near: () => [] } }, 20, 0, slope(.15)), null, 'not far from everybody');
const island = { ...seen, villages: { ...seen.villages, town: () => ({ sido: '제주' }) } };
const styles = new Set(Array.from({ length: 60 }, (_, k) => plotAt(island, 20 + k, 0, slope(.02))?.style));
assert.deepEqual([...styles].filter(Boolean), ['jeju'], 'in flat fields, behind a wall');

// ---- beside roads ----

const way = { w: 6, pts: [[-200, 0], [0, 0], [200, 0]] };
for (const z of [12, -12]) {
  const p = beside(way, 30, z, 1.5);
  assert(Math.abs(p.x - 30) < 1e-6 && Math.abs(p.z - Math.sign(z) * 4.5) < 1e-6, 'on its own side, off the road');
  assert(Math.cos(p.yaw) * -Math.sign(z) > .999, 'looks at the road');
}
assert(Math.abs(passOf(way, x => 50 - Math.abs(x - 40) * .1, 5)[0] - 40) <= 10);
assert.equal(passOf(way, x => 50 + x * .1, 5), null, 'a road that only climbs has no pass');
assert.equal(passOf(way, x => 50 + Math.abs(x) * .1, 5), null, 'nor has a valley');

// ---- dams, terraces, taps ----

const ravine = await testEnv({ H: (x, z) => 200 - .2 * z + .3 * Math.abs(x) });
assert(Math.abs(gully(ravine, 0, 0, 0) - 3.9) < 1e-6);
assert(gully(base, 0, 0, 0) < 1);
const [left, right] = wings(u => 10 + .3 * Math.abs(u), 10 + HIGH);
assert(left === -right && right >= HIGH / .3 && right < HIGH / .3 + 2);
assert.equal(wings(() => 10, 13), null, 'no dam on open ground');

const tilted = (u, v) => 100 - .3 * v + .4 * Math.sin(u / 6);
const lines = contours(tilted, .3);
assert(lines.length >= 4);
for (const [k, l] of lines.entries()) {
  l.v.forEach((v, n) => assert(Math.abs(tilted([-11, -7.4, -3.7, 0, 3.7, 7.4, 11][n], v) - l.y) < .01, 'level along the contour'));
  if (k) l.v.forEach((v, n) => assert(v - lines[k - 1].v[n] > 2.5, 'room to work a field'));
}
assert.deepEqual([.08, .15, .25, .4].map(taps), [0, 1, 2, 3]);
for (let seed = 0; seed < 50; seed++) line(seed).forEach(([, v], k, all) => assert(!k || v > all[k - 1][1], 'the tube runs down'));

assert(rises({ H: (x, z) => 100 - Math.hypot(x, z) * .1 }, 0, 0) > 8);
assert.equal(rises({ H: x => 100 - Math.abs(x) * .1 }, 0, 0), 0, 'a ridge that goes on is no top');

// ---- every kind on uneven ground, all through the year ----

const RISE = { terrace: .28, sap: .3, chestnut: .2, cabin: .06, banner: .04, dam: .2 };
const SHAPES = [
  ...['single', 'pair', 'rows', 'vault', 'jeju'].map(style => ['grave', { style, r: style === 'rows' ? 12 : style === 'jeju' ? 9 : 9.5 }]),
  ['terrace', { r: 19, rise: .28, garlic: true }], ['cabin', { r: 4 }], ['chestnut', { r: 13 }], ['sap', { r: 11 }], ['dam', { r: 18.5 }],
  ['logs', { r: 6 }], ['hives', { r: 7 }], ['pass', { r: 4.5 }], ['banner', { r: 2.6 }],
];
assert.deepEqual([...new Set(SHAPES.map(([kind]) => kind))].sort(), Object.keys(hill.KINDS).sort(), 'every kind is tried');
const most = {};
for (const [kind, more] of SHAPES) {
  const yaw = .7;
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  const H = (x, z) => {
    const u = c * (x - 5000) - s * (z - 90000);
    const v = s * (x - 5000) + c * (z - 90000);
    return 300 - (RISE[kind] ?? .13) * v + (kind === 'dam' ? .3 * Math.abs(u) : 0) + .2 * Math.sin(x / 7) + .15 * Math.cos(z / 6);
  };
  for (const d of [15, 60, 110, 165, 230, 262, 300, 330]) {
    const env = await testEnv({ H, day: d });
    for (let seed = 1; seed <= 9; seed++) {
      const site = { x: 5000, z: 90000, yaw, seed: seed * 7919, k: `${kind}-${seed}`, kind, ...more };
      const built = checkSite(hill, site, env, { deep: 1.7, high: kind === 'sap' ? 15 : 12 });
      const name = more.style || kind;
      most[name] = built.tris.map((n, k) => Math.max(n, most[name]?.[k] || 0));
      assert(built.tris[0] > 20 || built.planted.length, `${name}: something to see from afar`);
      assert(built.steps >= 1, `${name}: gives way to the frame`);
      assert(outward(built.shapes[0]) >= .97, `${name}: ${outward(built.shapes[0])} far`);
      // blades of grass are lit from above on both sides
      if (kind !== 'terrace' && kind !== 'grave') assert(outward(built.shapes[1]) >= .97, `${name}: ${outward(built.shapes[1])} near`);
      if (kind === 'cabin' || kind === 'banner' || kind === 'dam') assert(built.texts.length > 0);
      if (kind === 'terrace') {
        assert(built.ways.length >= 9, 'fields to walk on');
        for (const [x, z, y, turn, P, wide] of built.ways) {
          const t = P[1][0];
          const h = y - H(x + Math.cos(turn) * t, z - Math.sin(turn) * t);
          assert(h > 0 && h < 1.2 && wide > 1, `a field ${h.toFixed(2)} m over the slope`);
        }
      }
    }
    // where something stands already, nothing is built
    const full = await testEnv({ H, day: d, free: () => false });
    const site = { x: 5000, z: 90000, yaw, seed: 3, k: kind, kind, ...more };
    assert.deepEqual(buildSite(hill, site, full).tris.map(n => n > 0), [false, false], `${kind}: on top of something`);
  }
}

// ---- in the real land: true villages and land cover, made up hills ----

const hills = (x, z) => 260 + 55 * Math.sin(x / 170 + Math.sin(z / 400)) + 45 * Math.cos(z / 150) + 12 * Math.sin(x / 45 + z / 60);
const cover = (x, z) => {
  const c = landAt(x, z)?.cover;
  return c === 13 || c === undefined ? 3 : c;
};

async function walk(lat, lon, over) {
  const env = await testEnv({ H: hills, cover, day: 60, ...over });
  await villagesAt(env, lat, lon);
  const [x, z] = env.xz(lat, lon);
  const look = await hill.load(env);
  assert.deepEqual(hill.sites(look, x, z, 260, env), [], 'waits for the villages to arrive');
  const found = new Map();
  for (let k = 0; k < 6; k++) hill.sites(look, x, z, 260, env);
  for (let a = -900; a <= 900; a += 300) for (let b = -900; b <= 900; b += 300) {
    for (let k = 0; k < 8; k++) for (const s of hill.sites(look, x + a, z + b, 260, env)) {
      const old = found.get(s.k);
      if (old) assert(old.x === s.x && old.z === s.z && old.style === s.style, 'the same place every time');
      found.set(s.k, s);
      assert.notEqual(cover(s.x, s.z), 3, `${s.k} in the water`);
      if (s.kind === 'grave') {
        const d = Math.min(...env.villages.near(s.x, s.z, 700).map(v => Math.hypot(v.x - s.x, v.z - s.z) - v.r));
        assert(d >= 40 && d <= 600, `${s.k}: ${d} m from a village`);
      }
    }
  }
  const count = {};
  for (const s of found.values()) count[s.style || s.kind] = (count[s.style || s.kind] || 0) + 1;
  return count;
}

const andong = await walk(36.6, 128.65);
assert(andong.single + andong.pair + andong.rows > 5 && !andong.jeju, JSON.stringify(andong));
const hallim = await walk(33.4, 126.27);
assert(hallim.jeju > 3 && !hallim.single && !hallim.pair, JSON.stringify(hallim));
assert((await walk(36.47, 127.05)).chestnut > 5, 'chestnuts in Gongju');
assert((await walk(34.727, 127.893)).terrace > 2, 'terraces at Gacheon on Namhae');
assert((await walk(35.23, 127.55, { day: 60 })).sap > 0, 'sap in Gurye at the end of winter');
assert(!(await walk(35.23, 127.55, { day: 200 })).sap, 'and not in summer');

console.log('[OK] hillsides', Object.entries(most).map(([k, v]) => `${k} ${v.join('/')}`).join(', '));
