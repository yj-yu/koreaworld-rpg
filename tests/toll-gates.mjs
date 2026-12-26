// Surveyed toll plazas outside Seoul (public/data/toll-gates.bin, public/traffic-ext/toll-gates/): the pack, what stands on the ground,
// that nothing stands where the game's traffic drives, and that fees, landmark plazas and approach speeds are as before.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { createTollPlazas, TOLL_OWN } from '../public/traffic-ext/toll-plazas.js';
import { TOLL_FLAT } from '../public/traffic-ext/toll-flat.js';
import { decodeGates, encodeGates, SECTIONS } from '../public/traffic-ext/toll-gates/codec.js';
import { plazaBoxes, sections } from '../public/traffic-ext/toll-gates/layout.js';
import { keyOf, mergeTolls } from '../public/traffic-ext/toll-gates/merge.js';
import { pavedAt, plazaSurface } from '../public/traffic-ext/toll-gates/surface.js';
import { carriageways } from '../scripts/lib/regional-tolls/game-roads.mjs';
import { tollLanes } from '../scripts/lib/regional-tolls/lanes.mjs';
import { laneRows, plazas } from '../scripts/lib/regional-tolls/rows.mjs';
import { boothOf, islands } from '../scripts/lib/regional-tolls/islands.mjs';
import { frame } from '../scripts/lib/regional-tolls/plane.mjs';
import { seoulChunk } from '../scripts/lib/korea-cells.mjs';

// 1. The bake on a small plaza: two lanes each way, booths marked, kerb lines round an island between the lanes of a direction.
{
  const lane = (x, dir, type) => { const s = dir > 0 ? 1 : -1, P = [[x, -40 * s], [x, 0], [x, 40 * s]]; return [{ p: { linktype: type, roadrank: '1' }, P: P.slice(0, 2) }, { p: { linktype: type, roadrank: '1' }, P: P.slice(1) }]; };
  const links = [lane(-3, 1, '2'), lane(-8.4, 1, '3'), lane(3, -1, '2'), lane(8.4, -1, '3')].flat(), booths = [-3, -8.4, 3, 8.4].map(x => [x, 0]);
  const lanes = tollLanes(links, booths), P = plazas(laneRows(lanes));
  assert.equal(lanes.length, 4); assert.equal(P.length, 1, 'both directions are one plaza'); assert.equal(P[0].lanes.length, 4);
  assert.deepEqual(P[0].lanes.map(l => l.hipass), [false, true, true, false]);
  const kerbs = [-6.7, -4.6, 6.7, 4.6].map(x => [[x, -20], [x, 20]]), I = islands(P[0], kerbs), real = I.filter(s => s.measured);
  assert.equal(real.length, 2); for (const s of real) assert.ok(Math.abs(s.b - s.a - 2.1) < .01 && s.back >= 18 && s.front >= 18);
  // Traffic keeps right: with the heading, offsets grow to the right, and the driver's window is on the left.
  const f = frame(0, 0, 0, 1); assert.ok(f.to(-1, 0)[1] > 0);
  for (const s of I) for (const i of boothOf(P[0], s)) { const l = P[0].lanes[i]; assert.ok(!l.hipass && (l.dir > 0 ? s.b < l.o : s.a > l.o), 'a booth is on the driver\'s side'); }
}
// 2. The pack
const raw = fs.readFileSync('public/data/toll-gates.bin'), gates = decodeGates(raw), data = JSON.parse(fs.readFileSync('public/data/korea-highway.json', 'utf8')), keys = new Set(data.tolls.map(t => t[1] + ',' + t[2]));
assert.ok(gates.length > 280 && raw.length < 80000, `${gates.length} gates`);
assert.deepEqual(Buffer.from(encodeGates(gates.map(g => ({ ...g, ...g.body() })))), raw, 'read and written again it is the same');
assert.throws(() => decodeGates(raw.subarray(0, raw.length - 40)), /pack|data/);
let hipass = 0, count = 0, booths = 0, blocked = 0, boxes = 0, most = 0;
for (const g of gates) {
  const b = g.body(), full = { ...b, bridge: g.bridge };
  assert.ok(!seoulChunk(Math.floor(g.x / 500), Math.floor(g.z / 500)), 'nothing in the Seoul city data');
  assert.ok(!g.was || keys.has(g.was), 'replaces a mapped plaza: ' + g.was);
  assert.ok(b.lanes.length && b.lanes.every((l, i) => l.path.length === SECTIONS.length && (!i || l.o > b.lanes[i - 1].o)), 'lanes from left to right');
  assert.ok(g.lo < b.lanes[0].o && g.hi > b.lanes.at(-1).o);
  count += b.lanes.length; hipass += b.lanes.filter(l => l.hipass).length;
  for (const s of b.islands) for (const i of s.booths) { booths++; assert.ok(!b.lanes[i].hipass && (b.lanes[i].dir > 0 ? s.a < b.lanes[i].o : s.b > b.lanes[i].o)); }
  const { boxes: B, heads } = plazaBoxes(full, () => 0); boxes += B.length; most = Math.max(most, B.length);
  assert.equal(heads.filter(h => h.kind === 1).length, b.lanes.filter(l => l.hipass).length); assert.ok(B.every(q => [q.w, q.h, q.d].every(v => v > 0) && [q.o, q.y, q.v].every(Number.isFinite)));
  // Whatever reaches below 4.5 m stays off every carriageway part the traffic of the game drives on.
  const f = frame(g.x, g.z, Math.sin(g.angle), Math.cos(g.angle)), vs = [-13, -6, 0, 6, 13], roads = carriageways(f, 95, vs);
  for (const q of B) if (q.y - q.h / 2 < 4.5) for (const r of roads) if (Math.abs(r.v - q.v) < q.d / 2 + 3 && q.o + q.w / 2 > r.o - r.half + .8 && q.o - q.w / 2 < r.o + r.half - .8) blocked++;
  const S = plazaSurface(full, f.from, () => 0, () => 0); assert.ok(S.pos.every(Number.isFinite) && S.idx.every(i => i < S.pos.length / 3)); if (!g.bridge) assert.ok(pavedAt(b.lanes, 0).length >= 1);
}
assert.ok(count > 1900 && hipass > 900 && booths > 500, JSON.stringify({ count, hipass, booths }));
assert.ok(most <= 330, `boxes of the widest plaza ${most}`);
assert.equal(blocked, 0, 'islands, booths and columns off the driven lanes');
// 3. The list the fees and speeds go by
const merged = mergeTolls(data.tolls, gates, TOLL_OWN), K = new Set(merged.map(keyOf));
for (const k of [...TOLL_OWN, ...Object.keys(TOLL_FLAT)]) assert.ok(K.has(k), 'still there with its key: ' + k);
for (const t of merged) if (TOLL_OWN.has(keyOf(t))) assert.ok(!t.gate, 'landmark plazas keep their own lanes');
for (const k of keys) assert.ok(K.has(k), 'no mapped plaza is lost: ' + k);
assert.equal(new Set(merged.filter(t => !t.gate).map(keyOf)).size, merged.filter(t => !t.gate).length);
assert.deepEqual(mergeTolls(data.tolls, null, TOLL_OWN).length, data.tolls.length, 'without the pack all as before');
for (const lowSpec of [true, false]) {
  const scene = new THREE.Scene(), coll = { roadAt: () => 11, extra: [] }, T = createTollPlazas({ THREE, scene, heightAt: () => 10, coll, lowSpec }, data, gates); let time = 0;
  for (const t of merged.filter(t => t.gate && !t.gate.own)) {
    T.update(true, t.x, t.z, ++time);
    assert.ok(scene.children.length >= 1 && scene.children.length <= (lowSpec ? 1 : 3), 'a bounded number of plazas');
    const g = scene.children.find(g => g.position.x === t.x && g.position.z === t.z); assert.ok(g && g.children.length <= 3, 'three draws at most');
    assert.ok(Math.abs(T.limit(26, [0, 0, 0, 0, t.x, 0, t.z, Math.sin(t.angle), Math.cos(t.angle)]) - Math.sqrt(69)) < 1e-6 || t.lo > 1 || t.hi < -1, 'slow at the booths');
  }
  assert.ok(coll.extra.length > 0); T.update(false, 0, 0, ++time); assert.equal(scene.children.length, 0); assert.equal(coll.extra.length, 0, 'collision boxes go with the plaza');
}
// 4. Fees: in at one surveyed expressway plaza, out at another. A plaza off the expressways with an unknown fee charges nothing.
{
  const say = [], hold = globalThis.__game; let won = 100000;
  globalThis.__game = { st: { mode: 'drive', car: { vid: 'sedan' } }, toast: m => say.push(m), clockH: () => 12, weekday: 3, ensureQuests: async () => ({ addWon: v => { won += v; }, stats: () => ({ won }) }) };
  const T = createTollPlazas({ THREE, scene: null, heightAt: () => 0 }, data, gates), cross = t => { const o = (t.lo + t.hi) / 2, f = frame(t.x, t.z, t.sin, t.cos); for (const v of [-9, 9]) T.update(true, ...f.from(v, o), v + 100 * ++n); }; let n = 0;
  const far = merged.filter(t => t.gate?.express && !TOLL_FLAT[keyOf(t)]), a = far[0], b = far.find(t => Math.hypot(t.x - a.x, t.z - a.z) > 30000), c = merged.find(t => t.free);
  cross(a); assert.ok(T.entry); cross(b); assert.equal(T.tollStats.paid, 1); await new Promise(r => setTimeout(r, 5)); assert.ok(won < 100000);
  if (c) { const before = T.tollStats.paid; cross(c); assert.equal(T.entry, null); assert.equal(T.tollStats.paid, before); }
  globalThis.__game = hold;
}
console.log('toll gates checked', { gates: gates.length, lanes: count, hipass, booths, boxesMean: Math.round(boxes / gates.length), boxesMost: most, sections: gates.reduce((s, g) => s + sections(g.body()).length, 0) });
