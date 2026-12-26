// The coach yards of the Seoul Express Bus Terminal: levels, lanes that touch nothing, a whole hour of coaches and passengers, the halls.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { decodeChunk, decodeTerrainTile } from '../src/chunk-format.js';
import { isHiddenFootprint } from '../scripts/lib/carriageway-buildings.mjs';
import * as P from '../public/places/express-terminal-plan.js';
import { SITES } from '../public/places/sites.js';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const bin = f => Uint8Array.from(readFileSync('public/chunks/' + f)).buffer, { hypot, abs } = Math;

// ---- bays and signs
for (const [yard, n] of [['gyeongbu', 51], ['honam', 39]]) { assert.equal(P.BAYS[yard].length, n); P.BAYS[yard].forEach((b, i) => { assert.equal(b.n, i + 1); assert.equal(P.GATES[yard].filter(g => b.n >= g[0] && b.n <= g[1]).length, 1, yard + b.n); }); }
{ const [u, v] = P.toLocal(...P.toWorld(37, -12)); assert.ok(hypot(u - 37, v + 12) < 1e-9); }
assert.ok(SITES.some(s => s.id === 'express-terminal'));

// ---- level ground, nothing of the old map left in the way
const terrain = [[2, 6], [2, 7]].map(([x, z]) => decodeTerrainTile(new Uint8Array(bin(`height_${x}_${z}.bin`)))); let nodes = 0;
for (const t of terrain) for (let j = 0; j < t.n; j++) for (let i = 0; i < t.n; i++) { const [u, v] = P.toLocal(t.x0 + i * t.cell, t.z0 + j * t.cell); for (const y of P.YARDS) if (u > y.x0 && u < y.x1 && v > y.z0 && v < y.z1) { nodes++; assert.ok(abs(t.heights[j * t.n + i] - P.yardLevel(y, u)) < .11, `ground ${u | 0},${v | 0}`); } }
assert.ok(nodes > 200);
const lane = Object.fromEntries(P.YARDS.map(y => [y.id, P.trace(P.LOOPS[y.id])])), solid = [];
for (const tile of ['4_13', '5_13']) { const c = decodeChunk(bin(`c_${tile}.bin`)); for (const b of c.buildings) if (!isHiddenFootprint(b.pts)) { const q = []; for (let i = 0; i < b.pts.length; i += 2) q.push(P.toLocal(b.pts[i], b.pts[i + 1])); solid.push(q); } }
const within = (q, [x, z]) => { let on = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > z) !== (q[j][1] > z) && x < (q[j][0] - q[i][0]) * (z - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) on = !on; return on; };
const clear = (o, what) => { for (const c of o) for (const q of solid) assert.ok(!within(q, c), what + ' in a building at ' + c.map(n => n.toFixed(1))); };
for (const id in lane) for (const p of lane[id]) clear(P.outline(p), id + ' lane');
for (const id in P.BAYS) for (const b of P.BAYS[id]) { const s = P.berth(b); clear(P.outline([s.u, s.v, s.yaw]), id + ' bay ' + b.n); }

// ---- the way in and out of the bays that are used: no jumps, no sudden turns, ends in the bay
for (const id in P.MOVING) for (const n of P.MOVING[id]) {
  const b = P.BAYS[id][n - 1], { inn, out } = P.moves(id, b), s = P.berth(b);
  for (const w of [inn, out]) { for (let i = 1; i < w.length; i++) { const a = w[i - 1], c = w[i], d = Math.atan2(Math.sin(c[2] - a[2]), Math.cos(c[2] - a[2])); assert.ok(hypot(a[0] - c[0], a[1] - c[1]) < 1.1 && abs(d) < .14, `${id} ${n} step ${i}`); } for (const p of w) clear(P.outline(p), `${id} ${n}`); }
  assert.ok(hypot(inn.at(-1)[0] - s.u, inn.at(-1)[1] - s.v) < .01 && hypot(out[0][0] - s.u, out[0][1] - s.v) < .01);
  assert.ok(P.gateOf(id, n)[2] !== '예비');
}

// ---- the place itself for an hour, without a screen
const ctx = new Proxy({}, { get: (_, k) => k === 'measureText' ? () => ({ width: 50 }) : k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : () => {}, set: () => true });
globalThis.document = { createElement: () => ({ getContext: () => ctx, width: 1, height: 1 }), body: { classList: { contains: () => false } } };
const { createSolids } = await import('../public/traffic-ext/moving-solids.js'), { create } = await import('../public/places/express-terminal.js');
const collider = { extra: [], addExtra(l) { this.extra.push(...l); }, removeExtra(l) { this.extra = this.extra.filter(q => !l.includes(q)); }, solids: createSolids() };
const far = new THREE.Mesh(new THREE.BoxGeometry(2.5, 3.5, 12)); far.name = 'traffic-coach-far'; far.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(72).fill(1), 3));
const scene = new THREE.Scene(); scene.add(far); let hour = 11; const pos = new THREE.Vector3(...(([x, z]) => [x, 16.01, z])(P.toWorld(94, 10)));
const camera = new THREE.PerspectiveCamera(); camera.position.copy(pos); const g = { scene, camera, st: { pos, mode: 'walk' }, streamer: { collider } }; globalThis.__game = g; globalThis.window = globalThis;
const added = [], K = { THREE, g, scene, site: { id: 'express-terminal' }, low: false, closed: false, coll: () => collider, hour: () => hour, dark: () => 0, onFoot: () => true, add: m => (added.push(m), m), solid: l => (l.forEach(b => assert.ok(b.pts.length === 8 && b.top > b.bottom, JSON.stringify(b))), collider.addExtra(l), l), prompt: (o, q) => o.push(q), ground: () => 18.6 };
const place = await create(K), box = q => P.outline(q.p), seen = { out: 0, in: 0, boarded: 0 };
assert.equal(added.length, 1); assert.ok(added[0].isBatchedMesh); assert.ok(place.triangles[0] + place.triangles[1] < 9000, 'still parts ' + place.triangles);
{ const o = []; place.near(pos.x, pos.z, o); assert.ok(o.length <= 1); const d = place.doors.find(q => q.id === 'gyeongbu' && q.k === 6); o.length = 0; place.near(d.x, d.z, o); assert.equal(o[0], d); }
const last = new Map(), state = new Map(); const runs = new Map();
for (let i = 0; i < 36000; i++) {
  place.tick(.1);
  for (const Y of place.yards) if (Y.run) { const q = Y.run.q; if (runs.get(Y) !== Y.run) { runs.set(Y, Y.run); seen[Y.run.out ? 'out' : 'in']++; } if (q.on && q.p && i % 3 === 0) { const o = box(q); for (const c of Y.list) if (c !== q && c.on) assert.ok(!P.touch(o, box(c)), `${Y.y.id} ${q.b.n} touches ${c.b.n}`); } }
  for (const q of place.folk) { const l = last.get(q); if (l && q.state !== 'come') assert.ok(hypot(q.x - l[0], q.z - l[1]) < 1.6 || state.get(q) !== q.state, 'a passenger jumps'); last.set(q, [q.x, q.z]); if (state.get(q) === 'go' && q.state === 'gone') seen.boarded++; state.set(q, q.state); }
}
assert.ok(seen.out > 20 && seen.in > 20 && seen.boarded > 60, JSON.stringify(seen));
// a coach waits for somebody who stands in its way
{ const Y = place.yards[1]; let n = 0; while (!(Y.run && !Y.run.out && Y.run.k > 40 && Y.run.k < 200) && n++ < 9000) place.tick(.1); const r = Y.run, [u, v, yaw] = r.way[Math.floor(r.k)], [x, z] = P.toWorld(u + Math.sin(yaw) * 16, v + Math.cos(yaw) * 16); pos.x = x; pos.z = z; for (let i = 0; i < 100; i++) place.tick(.1); const k = r.k; for (let i = 0; i < 100; i++) place.tick(.1); assert.ok(r.v === 0 && r.k === k, 'the coach drives on'); assert.ok(!P.touch(box(r.q), P.outline([...P.toLocal(x, z), 0]).map(([a, b]) => { const c = P.toLocal(x, z); return [c[0] + (a - c[0]) * .02, c[1] + (b - c[1]) * .02]; }))); }
// platforms can be stepped on, the deck is a roof and not a floor for somebody below
{ const S = collider.solids, at = (u, v, lim) => S.top(...P.toWorld(u, v), lim); assert.ok(abs(at(94, 5, 16.4) - 16.01) < .01); assert.ok(abs(at(-122, 5, 19.1) - 18.76) < .01); assert.ok(at(197, 10, 15.5) < 14.4); assert.ok(at(197, 10, 30) > 20); }
{ const [x, z] = P.toWorld(94, 10); pos.x = x; pos.z = z; } hour = 3; for (let i = 0; i < 9000; i++) place.tick(.1); assert.ok(place.yards.every(Y => Y.moving.every(q => !q.on)), 'coaches leave at night');
let glowReleased = 0;
place.pic.glow.addEventListener('dispose', () => glowReleased++);
place.dispose(); assert.equal(collider.solids.list.length, 0);
assert.equal(glowReleased, 1);

// ---- halls: every door leads to free floor, people have room, times are on the board
const H = await import('../public/places/express-terminal-hall.js');
for (const id of ['honam', 'gyeongbu']) {
  const Q = H.HALLS[id], plan = H.plan(THREE, K, { tick() {}, close() {} }, place, id, { x: 0, z: 40, yaw: 0 }, { low: false, hour: 11 }), start = { x: -Q.W / 2 + 1.5, z: 0 };
  assert.ok(plan.test.triangles < 45000, id + ' ' + plan.test.triangles);
  // every gate and the street door are joined by free floor
  const step = .5, key = (x, z) => Math.round(x / step) + ',' + Math.round(z / step), open = [[0, 40]], been = new Set([key(0, 40)]); assert.ok(!plan.hit(0, 40));
  while (open.length) { const [x, z] = open.pop(); for (const [a, b] of [[step, 0], [-step, 0], [0, step], [0, -step]]) { const k = key(x + a, z + b); if (!been.has(k) && !plan.hit(x + a, z + b)) { been.add(k); open.push([x + a, z + b]); } } }
  const free = (x, z) => [-1, 0, 1].some(a => [-1, 0, 1].some(b => been.has(key(x + a * step, z + b * step))));
  for (const b of plan.test.bays) { assert.ok(!plan.hit(start.x, b.z), `${id} gate ${b.n} is blocked`); assert.ok(free(start.x, b.z), `${id} gate ${b.n}`); }
  for (const e of [...plan.exits, ...plan.test.things]) assert.ok(free(e.x, e.z), `${id} ${e.label}`);
  for (const p of plan.test.V.list) assert.ok(p.mode === 'sit' || !plan.hit(p.x, p.z), id + ' visitor inside something'); plan.dispose();
  const t = H.timetable(id, 11); assert.ok(t.length === 12 && t.every(([m, , a], i) => m > 660 && m % 5 === 0 && (!i || m >= t[i - 1][0]) && P.BAYS[id][a - 1])); assert.equal(H.timetable(id, 23.9).length, 0);
}
console.log('express-terminal: ok', JSON.stringify(seen), 'still triangles', place.triangles.join(' + '));
