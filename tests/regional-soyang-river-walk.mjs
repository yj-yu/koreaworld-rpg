// [BLDG-B] Chuncheon: the Soyang river walk by the Soyanggang Skywalk walked and lit; Myeongdong in the evening (lead request
// 2026-12-13, 37.8950,127.7200 and 37.8810,127.7280)
//   node tests/regional-soyang-river-walk.mjs
//  1. public/props/river-walks.json (scripts/bake-hill-walks.mjs --set river, OSM ODbL foot paths and cycleways): the bake reproduces
//     it (raw file present), one walk river-soyang, its lines in the circle, a line within 10 m of the Skywalk and of the land
//     audit points (its information point, the bank east of it, the statue)
//  2. public/props/promenades.js: the river walk lines come after the hill lines (the others keep their indices), lamps only (no
//     rails, no benches), 3 or more within 80 m of each land audit point (buildings and carriageways of the national tiles kept clear)
//  3. public/npc/regional-crowd.js: ATTR_WALKS unchanged, ATTR_WALKS_MORE has the Skywalk (attrW 1 there, 0 at Myeongdong);
//     promChains makes river walk chains by the Skywalk; npc.js loads river-walks.json
//  4. Myeongdong (37.8810,127.7280) is in the Chuncheon downtown and its night lift at 20 h (traffic-ext/nightlife.js)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import * as THREE from 'three';
import { cellOf, inPoly, segD, xz } from '../scripts/lib/korea-cells.mjs';
import * as sp from '../src/street-props.js';
import * as RC from '../public/npc/regional-crowd.js';

const rj = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const O = rj('public/chunks/manifest.json').origin;
// SKY: the Skywalk viewpoint (on the deck over the water); the audit points on land (OSM, outside 의암호, and land cover in the game):
// INFO the Skywalk information point at its land end (node 7160197935), EAST the bank between it and the statue, STATUE the 소양강 처녀상
const SKY = xz(127.7235, 37.8946), INFO = xz(127.72376, 37.89333), EAST = xz(127.72571, 37.89365), STATUE = xz(127.72725, 37.89384), MD = xz(127.7280, 37.8810);

// 1
if (fs.existsSync('raw/osm/river-walks-korea.json')) {
  const bk = spawnSync(process.execPath, ['scripts/bake-hill-walks.mjs', '--set', 'river', '--check'], { encoding: 'utf8' });
  assert.equal(bk.status, 0, 'river-walks.json is what the bake makes: ' + bk.stdout.slice(-200));
}
const RW = rj('public/props/river-walks.json');
assert.ok(RW.estimated && /OpenStreetMap/.test(RW.source));
assert.deepEqual(RW.walks.map(w => w.id), ['river-soyang']);
assert.match(fs.readFileSync('scripts/fetch-osm-hill-walks.mjs', 'utf8'), /RIVER_AREAS = \[\['soyang', 37\.8950, 127\.7210, 800\]\]/);
const [cx, cz] = xz(127.7210, 37.8950), W = RW.walks[0];
let len = 0;
for (const p of W.paths) for (let i = 0; i + 1 < p.length; i += 2) { assert.ok(Math.hypot(p[i] - cx, p[i + 1] - cz) <= 801); if (i) len += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); }
assert.ok(W.paths.length >= 10 && len >= 2500, `river walk lines ${W.paths.length}, ${Math.round(len)} m`);
const lineD = ([x, z]) => Math.min(...W.paths.map(p => { let d = Infinity; for (let i = 2; i + 1 < p.length; i += 2) d = Math.min(d, segD(x, z, p[i - 2], p[i - 1], p[i], p[i + 1])); return d; }));
for (const [n, p] of [['Skywalk', SKY], ['info', INFO], ['east', EAST], ['statue', STATUE]]) assert.ok(lineD(p) <= 10.5, `a line by the ${n} point (${lineD(p).toFixed(1)})`);
console.log(`[PASS] 1. river-walks.json: ${W.paths.length} lines, ${Math.round(len)} m`);

// 2
const PM = (await import('../public/props/promenades.js')).make({ THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, isBldg: sp.isBldg, run: sp.run, mergeParts: sp.mergeParts });
const prom = rj('public/props/promenades.json'), bike = rj('public/traffic-ext/bike-paths.json'), sea = rj('public/props/seafronts.json'), hill = rj('public/props/hill-walks.json');
const L0 = PM.linesOf(prom, bike, sea, hill), L1 = PM.linesOf(prom, bike, sea, hill, RW);
assert.equal(L1.length, L0.length + W.paths.length);
assert.deepEqual(L1.slice(0, L0.length), L0, 'the other lines keep their indices');
assert.ok(L1.slice(L0.length).every(l => l.kind === 'rwalk'));
const bAt = (x, z) => cellOf(Math.floor(x / 500), Math.floor(z / 500)).b.filter(P => inPoly(x, z, P)).map(P => ({ pts: P, kind: 'b' }));
const rd = (x, z, m, cmax) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [hw, Q, rc] of cellOf(Math.floor(x / 500) + a, Math.floor(z / 500) + b).r) if (rc <= cmax) for (let i = 0; i + 3 < Q.length; i += 2) if (segD(x, z, Q[i], Q[i + 1], Q[i + 2], Q[i + 3]) < hw + m) return true; return false; };
const lampsNear = (lines, [x, z]) => {
  const S = PM.samplesOf(lines); let n = 0, other = 0;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const out = sp.run(PM.placeSteps({ tx: Math.floor(x / 500) + a, tz: Math.floor(z / 500) + b, bAt, rd, H: () => 0, samples: S, cover: null }));
    n += out.filter(o => o.lh && Math.hypot(o.x - x, o.z - z) < 80).length;
    other += PM.placeSteps.last.posts + PM.placeSteps.last.benches;
  }
  return [n, other];
};
const lm = {};
for (const [n, p] of [['info', INFO], ['east', EAST], ['statue', STATUE]]) {
  const [la, oa] = lampsNear(L1, p), [lb, ob] = lampsNear(L0, p);
  assert.equal(oa, ob, `${n}: no rails or benches from the river walk`);
  assert.ok(la >= lb + 3, `${n}: river walk lamps within 80 m ${lb} -> ${la}`);
  lm[n] = [lb, la];
}
console.log('[PASS] 2. lamps within 80 m (before, after): ' + JSON.stringify(lm));

// 3
assert.deepEqual(RC.ATTR_WALKS.map(a => a[0]), ['Odongdo'], 'ATTR_WALKS unchanged');
assert.deepEqual(RC.ATTR_WALKS_MORE, [['Soyanggang Skywalk', 37.8946, 127.7235, 450]]);
assert.equal(RC.attrW(...SKY, O), 1, 'the Skywalk is visited all day');
// Myeongdong-gil is its own walking street (PED_WALKS_EXTRA), so it has a weight, but the Skywalk circle must not reach it.
const [, skLa, skLo, skR] = RC.ATTR_WALKS_MORE[0];
assert.ok(Math.hypot(xz(skLo, skLa)[0] - MD[0], xz(skLo, skLa)[1] - MD[1]) > skR + RC.ATTR_FADE, 'the Skywalk circle does not reach Myeongdong');
assert.ok(RC.PED_WALKS_EXTRA.some(w => w[0] === 'Chuncheon Myeongdong-gil') && RC.attrW(...MD, O) > 0.5, 'Myeongdong is walked as a shopping street');
const pairs = q => { const o = []; for (let i = 0; i + 1 < q.length; i += 2) o.push([q[i], q[i + 1]]); return o; };
const ch = RC.promChains(W.paths.map(q => ({ P: pairs(q), water: 1 })), Math.floor(INFO[0] / 500), Math.floor(INFO[1] / 500), 500, () => true, () => 0);
assert.ok(ch.length >= 2 && ch.every(c => !c.hill && !c.plain), `river walk chains in the info point's chunk: ${ch.length}`);
assert.ok(fs.readFileSync('public/npc/npc.js', 'utf8').includes("'props/river-walks.json'"), 'npc.js walks the river lines');
assert.ok(fs.readFileSync('public/props/promenades.js', 'utf8').includes("get('./river-walks.json')"), 'promenades.js lights them');
console.log(`[PASS] 3. attrW 1 at the Skywalk; ${ch.length} chains in the info point's chunk`);

// 4
const C = RC.createRegionalCrowd({ markets: [], hours: [8, 16] }, (la, lo) => xz(lo, la));
const r = C.at(...MD, 20, 1, 3);
assert.equal(r.down, 'Chuncheon');
assert.equal(r.night, 'Chuncheon');
console.log('[PASS] 4. Myeongdong: downtown and night lift at 20 h');
console.log('=== REGIONAL SOYANG RIVER WALK TESTS PASSED ===');
