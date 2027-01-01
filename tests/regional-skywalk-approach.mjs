// [BLDG-A V91] skywalk deck level from the bank approach (shots-1215-k: at the Soyang Skywalk the browser, with DEM terrain on,
// drew the deck at about 73.0 m, 0.2 m over the 72.8 m water mesh and 2.3 m under the 75.3 m bank path at the gpu-a spot syA,
// so it read as no bridge). The OSM land end sits at the waterline; the deck now starts at the level of the bank path behind it.
// A terrain profile like the browser one (72.4 m at and beyond the land end, the bank rising to 75.3 m behind it) is run through
// skySteps with no buildings or roads: the deck is at the approach level + BANK_UP, every ground under it + CLEAR, and at least
// 2 m over the 72.8 m water; a flat profile keeps the old level (no change where the land end is already at the path).
// Run: node tests/regional-skywalk-approach.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { SKYWALKS } from '../public/props/skywalks-data.js';
import { deckGrid, BANK_UP, CLEAR, APPROACH } from '../public/props/skywalks.js';

const sp = await import('../src/street-props.js');
const bundleSrc = fs.readFileSync('src/street-props-bundle.js', 'utf8');
const LT = /const L = \{ THREE: \{ ([^}]*) \}/.exec(bundleSrc)?.[1].split(',').map(s => s.trim());
const L = { THREE: Object.fromEntries(LT.map(k => [k, THREE[k]])), createStreetProps: sp.createStreetProps, pip: sp.pip, hash: sp.hash, run: sp.run, ring: sp.ring, edge: sp.edge, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg };
const SM = (await import('../public/props/skywalks.js')).make(L);

assert.ok(APPROACH >= 10 && APPROACH <= 40, 'approach 10..40 m');
const row = SKYWALKS[0], G = deckGrid(row), [, , [lx, lz]] = row;
const tx = Math.floor(lx / 500), tz = Math.floor(lz / 500);
const ctx = H => ({ tx, tz, bAt: () => [], rd: () => false, H, X: [row] });
const along = (x, z) => (x - lx) * G.ux + (z - lz) * G.uz;
const BED = 72.4, PATH = 75.3, WATER = 72.8;

// 1. waterline land end, bank path behind it
const Hw = (x, z) => { const a = along(x, z); return a >= 0 ? BED : BED + Math.min(PATH - BED, -a * 0.25); };
const out = SM.sky(ctx(Hw)), st = SM.skySteps.last;
assert.ok(st.tiles > 100, 'deck tiles');
const Y = st.y;
let back = Hw(lx, lz); for (let d = 2; d <= APPROACH; d += 2) back = Math.max(back, Hw(lx - G.ux * d, lz - G.uz * d));
assert.ok(Math.abs(Y - Math.max(back + BANK_UP, BED + CLEAR)) < 1e-6, 'deck at the approach level');
assert.ok(Y >= PATH + BANK_UP - 1e-6, `deck at the bank path (${Y.toFixed(2)} m against ${PATH})`);
assert.ok(Y >= WATER + 2, 'deck at least 2 m over the water');
for (const [x, z] of G.tiles) assert.ok(Y >= Hw(x, z) + CLEAR - 1e-6, 'clear of the ground under it');
const piers = out.round.concat(out.boxes).filter(it => it.s[1] > 1.5 && it.y + it.s[1] / 2 < Y);
assert.ok(piers.length > 0 && piers.every(r => r.y - r.s[1] / 2 <= Hw(r.x, r.z) + 1e-6), 'piers from the ground');
const glass = out.boxes.filter(b => Math.abs(b.y - (Y - 0.025)) < 1e-6);
assert.equal(glass.length, st.tiles, 'every glass panel at the deck level');
console.log(`[info] waterline profile: deck ${Y.toFixed(2)} m (old rule ${Math.max(Hw(lx, lz) + BANK_UP, BED + CLEAR).toFixed(2)} m), water ${WATER} m, path ${PATH} m; ${st.tiles} tiles, ${piers.length} pier parts`);
console.log('[PASS] 1. waterline land end: deck at the bank path, over the water');

// 2. flat ground: level unchanged
const Hf = () => 80;
SM.sky(ctx(Hf));
assert.ok(Math.abs(SM.skySteps.last.y - (80 + Math.max(BANK_UP, CLEAR))) < 1e-6, 'flat: old level');
console.log('[PASS] 2. flat ground: level as before');
console.log('=== REGIONAL SKYWALK APPROACH TESTS PASSED ===');
