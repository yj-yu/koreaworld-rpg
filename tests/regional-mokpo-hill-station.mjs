// [BLDG-B] Mokpo (gpu-a shots-1214-y, 2026-12-13): Yudalsan hill park trails walked and lit, and a taxi rank at Mokpo station's front
//   node tests/regional-mokpo-hill-station.mjs
//  1. public/props/hill-walks.json (scripts/bake-hill-walks.mjs, OSM ODbL trails): the bake reproduces it (when the raw file is there),
//     its lines lie in the Yudalsan circle (public/npc/regional-crowd.js HILL_WALKS = scripts/fetch-osm-hill-walks.mjs AREAS) and pass
//     within 15 m of the shot points yd0, yd1 (yd4: 40 m, its nearest OSM trail)
//  2. public/props/promenades.js: the hill lines come after the others (their indices, so their prop keys, stay), get lamps only
//     (no rails, no benches), and 3 or more lamps stand within 80 m of yd0, yd1 and yd4 (buildings and carriageways of the national
//     tiles kept clear); without the hill lines none
//  3. public/npc/regional-crowd.js: promChains makes trail chains (hill: 1) round yd1; attrW is 1 there (hikers by day), 0 at Gyeongpo;
//     npc.js loads hill-walks.json and weights the trail chains by HILL_K
//  4. public/data/term-veh (scripts/bake-rest-vehicles.mjs KTX_TAXI_STANDS): 3 to 6 rank taxis (kind 9) within 40 m of the OSM taxi
//     stand at Mokpo station (node 12373147857), in a row 5.2 m or more apart, each on the kerb side of its road (right-hand traffic)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import * as THREE from 'three';
import { cellOf, inPoly, segD, xz } from '../scripts/lib/korea-cells.mjs';
import * as sp from '../src/street-props.js';
import * as RC from '../public/npc/regional-crowd.js';

const rj = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const manifest = rj('public/chunks/manifest.json'), O = manifest.origin;
const SHOTS = [['yd0', 34.7880, 126.3780], ['yd1', 34.7888, 126.3772], ['yd4', 34.7875, 126.3768]].map(([n, la, lo]) => [n, ...xz(lo, la)]);

// 1
const HW = rj('public/props/hill-walks.json');
if (fs.existsSync('raw/osm/hill-walks-korea.json')) {
  const bk = spawnSync(process.execPath, ['scripts/bake-hill-walks.mjs', '--check'], { encoding: 'utf8' });
  assert.equal(bk.status, 0, 'hill-walks.json is what the bake makes: ' + bk.stdout.slice(-200) + bk.stderr.slice(-200));
}
assert.ok(HW.estimated && /OpenStreetMap/.test(HW.source), 'estimated, OSM credited');
assert.deepEqual(HW.walks.map(w => w.id), ['hill-yudalsan']);
assert.deepEqual(RC.HILL_WALKS.map(([, la, lo, r]) => [la, lo, r]), [[34.7905, 126.3745, 700]], 'HILL_WALKS circle');
assert.match(fs.readFileSync('scripts/fetch-osm-hill-walks.mjs', 'utf8'), /\['yudalsan', 34\.7905, 126\.3745, 700\]/, 'the fetch takes the same circle');
const [hx, hz] = xz(126.3745, 34.7905), W = HW.walks[0];
assert.equal(W.water.length, W.paths.length);
let len = 0;
for (const p of W.paths) for (let i = 0; i + 1 < p.length; i += 2) { assert.ok(Math.hypot(p[i] - hx, p[i + 1] - hz) <= 701, 'line point in the circle'); if (i) len += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); }
assert.ok(W.paths.length >= 40 && len >= 6000, `trail lines ${W.paths.length}, ${Math.round(len)} m`);
const lineD = (x, z) => Math.min(...W.paths.map(p => { let d = Infinity; for (let i = 2; i + 1 < p.length; i += 2) d = Math.min(d, segD(x, z, p[i - 2], p[i - 1], p[i], p[i + 1])); return d; }));
// yd4: the nearest OSM trail is 37 m off (OSM itself)
for (const [n, x, z] of SHOTS) { const lim = n === 'yd4' ? 40 : 15; assert.ok(lineD(x, z) <= lim, `${n}: a trail within ${lim} m (${lineD(x, z).toFixed(1)})`); }
console.log(`[PASS] 1. hill-walks.json: ${W.paths.length} lines, ${Math.round(len)} m`);

// 2
const PM = (await import('../public/props/promenades.js')).make({ THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, isBldg: sp.isBldg, run: sp.run, mergeParts: sp.mergeParts });
const prom = rj('public/props/promenades.json'), bike = rj('public/traffic-ext/bike-paths.json'), sea = rj('public/props/seafronts.json');
const L0 = PM.linesOf(prom, bike, sea), L1 = PM.linesOf(prom, bike, sea, HW);
assert.equal(L1.length, L0.length + W.paths.length);
assert.deepEqual(L1.slice(0, L0.length), L0, 'the other lines keep their indices');
assert.ok(L1.slice(L0.length).every(l => l.kind === 'hill'));
const bAt = (x, z) => cellOf(Math.floor(x / 500), Math.floor(z / 500)).b.filter(P => inPoly(x, z, P)).map(P => ({ pts: P, kind: 'b' }));
const rd = (x, z, m, cmax) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [hw, Q, rc] of cellOf(Math.floor(x / 500) + a, Math.floor(z / 500) + b).r) if (rc <= cmax) for (let i = 0; i + 3 < Q.length; i += 2) if (segD(x, z, Q[i], Q[i + 1], Q[i + 2], Q[i + 3]) < hw + m) return true; return false; };
const lampsNear = (lines, x, z) => {
  const S = PM.samplesOf(lines); let n = 0, other = 0;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const tx = Math.floor(x / 500) + a, tz = Math.floor(z / 500) + b, out = sp.run(PM.placeSteps({ tx, tz, bAt, rd, H: () => 0, samples: S, cover: null }));
    n += out.filter(o => o.lh && Math.hypot(o.x - x, o.z - z) < 80).length;
    other += PM.placeSteps.last.posts + PM.placeSteps.last.benches;
  }
  return [n, other];
};
const lamps = {};
for (const [n, x, z] of SHOTS) {
  const [a, other] = lampsNear(L1, x, z), [b] = lampsNear(L0, x, z);
  assert.equal(other, 0, `${n}: no rails or benches on the trails`);
  assert.equal(b, 0, `${n}: no promenade lamps without the hill lines`);
  assert.ok(a >= 3, `${n}: trail lamps within 80 m ${a}`);
  lamps[n] = a;
}
console.log('[PASS] 2. trail lamps within 80 m: ' + JSON.stringify(lamps));

// 3
const pairs = q => { const o = []; for (let i = 0; i + 1 < q.length; i += 2) o.push([q[i], q[i + 1]]); return o; };
const hl = W.paths.map((q, i) => ({ P: pairs(q), water: W.water[i], hill: 1 })), [, x1, z1] = SHOTS[1];
const ch = RC.promChains(hl, Math.floor(x1 / 500), Math.floor(z1 / 500), 500, () => true, () => 0);
assert.ok(ch.length >= 4 && ch.every(c => c.hill === 1), `trail chains in yd1's chunk: ${ch.length}`);
assert.ok(RC.promChains(hl.map(({ hill, ...l }) => l), Math.floor(x1 / 500), Math.floor(z1 / 500), 500, () => true, () => 0).every(c => !c.hill), 'other lines: no hill flag');
assert.equal(RC.attrW(x1, z1, O), 1, 'yd1 is in the hill walk');
assert.equal(RC.attrW(...xz(128.908, 37.7955), O), 0, 'Gyeongpo is not');
assert.ok(RC.promHourW(14, false, 1) > RC.promHourW(14, false, 0), 'hikers by day');
assert.ok(RC.HILL_K > 1);
const npcSrc = fs.readFileSync('public/npc/npc.js', 'utf8');
assert.ok(npcSrc.includes("'props/hill-walks.json'") && /HILL_K/.test(npcSrc), 'npc.js loads the trails and weights them');
assert.ok(fs.readFileSync('public/props/promenades.js', 'utf8').includes("get('./hill-walks.json')"), 'promenades.js loads the trails');
console.log(`[PASS] 3. trail chains ${ch.length} in yd1's chunk, attrW 1`);

// 4
const [sx, sz] = xz(126.38598, 34.79081), T = 6000, q = T / 4e4, taxis = [];
for (const f of fs.readdirSync('public/data/term-veh')) {
  const m = f.match(/^p_(-?\d+)_(-?\d+)\.bin$/); if (!m) continue; const b = fs.readFileSync('public/data/term-veh/' + f);
  for (let i = 0, n = b.readUInt32LE(4); i < n; i++) { const o = 8 + i * 6, x = +m[1] * T + b.readUInt16LE(o) * q, z = +m[2] * T + b.readUInt16LE(o + 2) * q; if (b[o + 5] === 9 && Math.hypot(x - sx, z - sz) < 40) taxis.push([x, z, b[o + 4] * Math.PI / 128]); }
}
assert.ok(taxis.length >= 3 && taxis.length <= 6, `rank taxis at the Mokpo stand: ${taxis.length}`);
for (let i = 0; i < taxis.length; i++) for (let j = i + 1; j < taxis.length; j++) assert.ok(Math.hypot(taxis[i][0] - taxis[j][0], taxis[i][1] - taxis[j][1]) >= 5.2 - 0.3, 'taxis 5.2 m apart');
for (const [x, z, y] of taxis) {
  const fx = Math.sin(y), fz = Math.cos(y); let best = null;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [, P] of cellOf(Math.floor(x / 500) + a, Math.floor(z / 500) + b).r) for (let k = 0; k + 3 < P.length; k += 2) {
    const dx = P[k + 2] - P[k], dz = P[k + 3] - P[k + 1], L = Math.hypot(dx, dz); if (L < 1e-6 || Math.abs((dx * fx + dz * fz) / L) < 0.9) continue;
    const t = Math.max(0, Math.min(1, ((x - P[k]) * dx + (z - P[k + 1]) * dz) / (L * L))), px = P[k] + dx * t, pz = P[k + 1] + dz * t, d = Math.hypot(x - px, z - pz);
    if (d < 20 && (!best || d < best[0])) best = [d, px, pz];
  }
  assert.ok(best, 'a parallel road');
  assert.ok((x - best[1]) * -fz + (z - best[2]) * fx > 0, 'kerb on the right of the heading');
}
assert.match(fs.readFileSync('scripts/bake-rest-vehicles.mjs', 'utf8'), /KTX_TAXI_STANDS = \[\['목포', 34\.79081, 126\.38598\]\]/);
console.log(`[PASS] 4. Mokpo station stand: ${taxis.length} rank taxis`);
console.log('=== REGIONAL MOKPO HILL AND STATION TESTS PASSED ===');
