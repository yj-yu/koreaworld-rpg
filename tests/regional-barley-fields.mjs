// Barley fields of Hagwon farm, Gochang (public/props/barley-fields.js, data scripts/bake-barley-fields.mjs)
//   1. Data: small-parks.js knows the centre, the forest is kept off the fields
//   2. The year: green in May, gold in June, white in September, never a jump of more than a hand from one day to the next but for the two harvests
//   3. Pieces: the ground covers the fields, cards stand in a field, off the walks and under CARD_MAX; short crop stands on its rows
//   4. Runtime: waits for the ground, follows a change of it, stays in the triangle budget, dispose empties the scene
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { make, BARLEY, cropOn, coloursOf, CELL, CARD_MAX } from '../public/props/barley-fields.js';
import { BARLEY_AT } from '../public/props/small-parks.js';
import { pip } from '../src/street-props.js';

const LT = /const L = \{ THREE: \{ ([^}]*) \}/.exec(fs.readFileSync('src/street-props-bundle.js', 'utf8'))[1].split(',').map(s => s.trim());
for (const [, k] of fs.readFileSync('public/props/barley-fields.js', 'utf8').matchAll(/THREE\.(\w+)/g)) assert.ok(LT.includes(k), `${k} is in the bundle`);
const T = make({ THREE, pip }), all = g => { let r; do r = g.next(); while (!r.done); return r.value; }, [site] = BARLEY, [, [cx, cz], fields, walks] = site;
assert.deepEqual(BARLEY.map(b => b[1]), BARLEY_AT, 'small-parks.js knows where the farm is');
const O = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')).origin, inField = (x, z) => fields.some(P => pip(x, z, P));
const clear = JSON.parse(fs.readFileSync('public/data/landmark-tree-clear.json', 'utf8')).circles.filter(c => c[3].startsWith('청보리밭(')).map(([la, lo, r]) => [(lo - O.lon) * O.kx - cx, -(la - O.lat) * O.kz - cz, r]);
let spots = 0, kept = 0; for (let x = -520; x < 520; x += 9) for (let z = -520; z < 520; z += 9) if (inField(x, z)) { spots++; if (clear.some(c => Math.hypot(c[0] - x, c[1] - z) < c[2])) kept++; }
assert.ok(kept / spots > 0.88, `forest kept off ${kept} of ${spots}`);

const at = d => ({ ...cropOn(d), ...coloursOf(cropOn(d), d) }), may = at(122), june = at(152), sept = at(262), now = at(359);
assert.ok(may.h > 0.7 && may.top[1] > may.top[0] * 1.2 && june.top[0] > june.top[2] * 1.7 && june.gold === 1 && sept.buck && Math.min(...sept.top) > 200 && now.h < 0.2 && now.cover < 0.6 && now.cover > 0.3);
for (let d = 0; d < 366; d++) { const a = cropOn(d), b = cropOn((d + 1) % 366); assert.ok(a.h > 0 && a.h < 1.1 && [a.cover, a.ear, a.gold, a.bloom].every(v => v >= 0 && v <= 1)); if (d !== 159 && d !== 291) assert.ok(Math.abs(a.h - b.h) < 0.1, `day ${d}`); }

const E = all(T.edges(site)), { pos, idx } = all(T.layout(site, E)); let miss = 0;
const cells = new Set(); for (let i = 0; i < idx.length; i += 6) cells.add(Math.round((pos[idx[i] * 3] + cx) / CELL) + ',' + Math.round((pos[idx[i] * 3 + 1] + cz) / CELL));
for (let x = -520; x < 520; x += 7) for (let z = -520; z < 520; z += 7) if (inField(x, z) && !cells.has(Math.floor((x + cx) / CELL) + ',' + Math.floor((z + cz) / CELL))) miss++;
assert.equal(miss, 0, 'ground under every field'); assert.ok(idx.length / 3 < 9000, `${idx.length / 3} triangles`);
const [px, pz] = [walks[3][8], walks[3][9]];
for (const d of [122, 262, 359]) {
  const c = cropOn(d); let n = 0;
  for (let i = -4; i < 4; i++) for (let j = -4; j < 4; j++) for (const [x, z, , w, h] of T.cardsOf(site, E, c, Math.floor(px / T.TILE) + i, Math.floor(pz / T.TILE) + j)) {
    n++; assert.ok(inField(x, z) && w > 0.2 && h > 0.02 && h < 1.4); assert.ok(T.edgeAt(E, x, z)[1] >= 0.39, 'the walk is open');
  }
  assert.ok(n > 1500, `${n} cards on day ${d}`);
}

const scene = new THREE.Scene(), p = { x: cx + px, z: cz + pz }; let ground = false, lift = 0;
const layer = T.create({ scene, streamer: { hasTerrainAt: () => ground }, heightAt: (x, z) => 30 + lift + 6 * Math.cos((x - cx) / 120) }, site, 'spring'), run = n => { for (let i = 0; i < n; i++) layer.update(0.1, p); };
run(80); assert.ok(!layer.top.visible && layer.busy, 'waits for the terrain');
ground = true; run(400); assert.ok(layer.top.visible && !layer.busy && layer.cards.count > 2500 && layer.cards.count <= CARD_MAX, `cards ${layer.cards.count}`);
const y0 = layer.top.geometry.attributes.position.array[1]; lift = 5; run(400); assert.ok(Math.abs(layer.top.geometry.attributes.position.array[1] - y0 - 5) < 1e-3, 'follows the ground');
let most = 0; for (let x = -400; x <= 400; x += 100) for (let z = -400; z <= 400; z += 100) if (inField(x, z)) { p.x = cx + x; p.z = cz + z; run(120); most = Math.max(most, layer.cards.count); }
const total = layer.top.geometry.index.count / 3 + most * 2; assert.ok(most <= CARD_MAX && total < 20000, `triangles ${total}`);
layer.dispose(); assert.equal(scene.children.length, 0);
console.log('[PASS] regional-barley-fields', JSON.stringify({ ground: layer.top.geometry.index.count / 3, most, total }));
