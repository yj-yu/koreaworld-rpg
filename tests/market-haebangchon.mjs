// The lane of Sinheung Market (public/markets/haebangchon*.js): one can walk round it and in at both ends, nothing stands inside a house, it opens and shuts, one pays once, nothing stays behind.
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { decodeChunk } from '../src/chunk-format.js';
import { ring, reach, fronts, legs, people, open, TABLES, BENCH, PASSAGE, STAIR, ROOMS } from '../public/markets/haebangchon-plan.js';

const { hypot } = Math, inside = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
const houses = decodeChunk(Uint8Array.from(readFileSync(new URL('../public/chunks/c_1_4.bin', import.meta.url))).buffer).buildings.map(b => b.pts).filter(p => p.some((v, i) => !(i & 1) && Math.abs(v - 620) < 45 && Math.abs(p[i + 1] - 2366) < 45));
const house = (x, z) => houses.some(p => inside(p, x, z)), R = ring();

// ---- plan against the tile
assert.ok(R.length > 95 && R.length < 120, 'ring ' + R.length);
for (let s = 0; s < R.length; s += .5) { const [x, z] = R.at(s), [a, b] = reach(s, R.length); assert.ok(!house(x, z), 'a house on the lane at ' + s.toFixed(1)); assert.ok(a + b > 2.1, 'lane too narrow at ' + s.toFixed(1)); }
for (let t = 0; t <= 1; t += .05) for (const k of [.3, .5, .7]) { const [a, b, c, d, e, f, g, h] = PASSAGE, x = (a + (g - a) * t) * (1 - k) + (c + (e - c) * t) * k, z = (b + (h - b) * t) * (1 - k) + (d + (f - d) * t) * k; assert.ok(!house(x, z), 'the gate is shut'); }
for (let t = 0; t <= 1; t += .05) assert.ok(!house(STAIR[0] + (STAIR[2] - STAIR[0]) * t, STAIR[1] + (STAIR[3] - STAIR[1]) * t), 'the steps are shut');
const L = legs(), F = fronts(), P = people();
assert.equal(L.length * 3, 48, '48 pipes');
for (const [x, z] of L) assert.ok(!house(x, z), `leg in a house ${x} ${z}`);
for (const [x, z] of [...TABLES, BENCH]) assert.ok(!house(x, z), `table in a house ${x} ${z}`);
for (const q of [...P.men, ...P.seats]) { assert.ok(!house(q.x, q.z), 'person in a house ' + q.id); assert.ok(L.every(l => hypot(l[0] - q.x, l[1] - q.z) > .4), 'person in a leg ' + q.id); }
for (const f of F) assert.ok(!house(f.x + f.nx * .7, f.z + f.nz * .7) && house(f.x - f.nx * .8, f.z - f.nz * .8), 'front not on a wall ' + f.i);
assert.equal(new Set([...P.men, ...P.seats].map(q => q.id)).size, P.men.length + P.seats.length);
assert.deepEqual(Object.values(ROOMS).map(r => r[0]).sort(), ['arc', 'den', 'knit']);
assert.ok(!open(9) && open(12) && open(22.5) && !open(23.5) && !open(3), 'hours');

// ---- the lane built with a stand-in for the city
const node = () => new Proxy(function () {}, { get: (o, k) => k in o ? o[k] : k === Symbol.toPrimitive ? () => 0 : o[k] = node(), set: (o, k, v) => (o[k] = v, true), apply: () => node() });
globalThis.document ||= node(); globalThis.window ||= globalThis;
const { createMarket } = await import('../public/markets/haebangchon.js');
const scene = new THREE.Scene(), solids = [], paid = [], won = [], crowd = { outdoorVisitors: undefined, roofAt: () => 98 }, lights = {};
let hour = 20, night = 1, held = null;
let freed = 0;
const st = { pos: { x: 630, y: 80, z: 2360 }, camYaw: 0 };
const K = { THREE, g: { st, scene, env: {}, streetlights: lights }, low: false, closed: false, p: st.pos, coll: () => crowd, tr: t => t, ground: () => 80, hour: () => hour, dark: () => night, say() {}, toast() {}, cue() {}, prompt: (out, q) => { if (!q.ok || q.ok()) out.push(q); },
  add: m => (scene.add(m), m), drop: m => { m.removeFromParent(); m.geometry.dispose(); for (const q of [].concat(m.material)) q.dispose(); }, solid: l => (solids.push(...l), l), unsolid: l => { for (const b of l) solids.splice(solids.indexOf(b), 1); },
  pay: async n => { paid.push(n); return true; }, reward: (...a) => { won.push(a[0]); }, hold: (at, o) => (held = { at, on: true, stop() { held.on = false; o.onStop?.(); } }) };
globalThis.__game = { camera: new THREE.PerspectiveCamera(), st, streamer: { collider: crowd } };
const rooms = [], M = createMarket(K, { room: id => rooms.push(id), told: {} });
await new Promise(r => setTimeout(r, 20));
assert.equal(scene.children.length, 2, 'two draws');
M.test.lane.mesh.material.addEventListener('dispose', () => freed++);
const { lane, film, way } = M.test, verts = lane.mesh.geometry.attributes.position.count + film.geometry.attributes.position.count;
assert.ok(lane.triangles + film.geometry.index.count / 3 < 126000, 'triangles ' + lane.triangles); assert.ok(verts < 190000, 'corners ' + verts);
for (const m of scene.children) for (const v of m.geometry.attributes.position.array) assert.ok(Number.isFinite(v));
// the picture sheet: every cell lies on it, none on another, and the list is the one of the Blender script
{ const { CELL, CW, CH } = await import('../public/markets/haebangchon-cells.js'), l = Object.entries(CELL), py = readFileSync(new URL('../scripts/textures/bake-haebangchon-lane.py', import.meta.url), 'utf8');
  for (const [n, [x, y, w, h]] of l) { assert.ok(x >= 2 && y >= 2 && x + w <= CW - 2 && y + h <= CH - 2, 'cell off the sheet ' + n); for (const [m, [a, b, c, d]] of l) assert.ok(m === n || x >= a + c || a >= x + w || y >= b + d || b >= y + h, `cells ${n} and ${m} overlap`); }
  for (const [, n, x, y, w, h, mw, mh] of py.matchAll(/cell\('(\w+)', (\d+), (\d+), (\d+), (\d+), ([\d.]+|FW), ([\d.]+|FH)\)/g)) assert.deepEqual(CELL[n], [+x, +y, +w, +h, mw === 'FW' ? 3.3 : +mw, mh === 'FH' ? 2.45 : +mh], 'cell of the script ' + n);
  for (const f of ['haebangchon_lane', 'haebangchon_lane_glow']) assert.ok(readFileSync(new URL(`../public/textures/${f}.webp`, import.meta.url)).length > 2e4); }
// the boards: each shop has one, every letter was cut, telephone numbers can belong to nobody and no drink maker is named
{ const { SIGNS } = await import('../public/markets/haebangchon-signs.js'), { LETTERS } = await import('../public/markets/haebangchon-letters.js'), { fronts } = await import('../public/markets/haebangchon-plan.js'), { CELL } = await import('../public/markets/haebangchon-cells.js');
  for (const f of fronts()) assert.ok(f.kind === 'knit' || SIGNS[f.board], 'no board for ' + f.kind); assert.equal(new Set(fronts().map(f => f.board).filter(Boolean)).size, fronts().filter(f => f.board).length, 'each board hangs once in the lane');
  const all = b => { for (const [t, face, u, v, h] of [...(b.t || []), ...(b.small || [])]) { for (const c of t) assert.ok(c === ' ' || LETTERS[face]?.[c], `letter ${c} of ${t}`); const n = t.match(/\d{3,4}-\d{4}/); if (n) assert.match(t, /000-\d{4}/, t); assert.ok(!/cola|콜라|코카/i.test(t), t); assert.ok(h > 0 && v > 0 && v < Math.max(b.h, .1) && Number.isFinite(u), t); } for (const c of [b.front, b.face, b.body?.[0]]) assert.ok(!c || CELL[c], c); for (const q of [...(b.arms || []), ...(b.more || [])]) all(q); }; Object.values(SIGNS).forEach(all); }
// one walks round: a body of .27 m stays clear of everything that stands there
const clear = (x, z, r = .27) => !solids.some(b => !b.low && hypot(Math.max(b.x0 - x, x - b.x1, 0), Math.max(b.z0 - z, z - b.z1, 0)) < r);
for (let s = 0; s < R.length; s += .4) { const [x, z, ux, uz] = R.at(s), o = way(s), X = x + uz * o, Z = z - ux * o; assert.ok(clear(X, Z) && !house(X, Z), 'the round is blocked at ' + s.toFixed(1)); }
assert.ok(solids.some(b => b.low > 82.5 && b.walkableRoof), 'the house over the gate can be walked under');
// doors and one paid seat
const list = []; M.near(620, 2367, list); assert.ok(list.length >= 7);
for (const q of list.filter(q => q.id)) q.run(); assert.deepEqual(rooms.sort(), ['arc', 'den', 'knit']);
const tea = list.find(q => q.icon === '🍵'); await tea.run(); assert.deepEqual(paid, [4500]); const now = []; M.near(620, 2367, now); assert.ok(!now.some(q => q.icon === '🍵'), 'no second cup while seated'); held.stop();
hour = 3; const shut = []; M.near(620, 2367, shut); assert.ok(!shut.some(q => q.icon === '🍵') && shut.some(q => q.icon === '🪑'), 'shut at night, the bench stays');
hour = 20; M.tick(.1); assert.ok(lights.areaFronts.get('market-haebangchon').length > 20, 'light on the ground'); hour = 1; M.tick(.1); assert.equal(lights.areaFronts.size, 0, 'dark after closing');
// the shared floor.js, once it is there: the map's boards keep off our fronts, not off the shops of the city, and come back afterwards
const floor = existsSync(new URL('../public/markets/floor.js', import.meta.url)); if (floor) { assert.equal(__marketFloor(629.4, 2380.8, 3), true); assert.equal(__marketFloor(629.4, 2380.8, 6), false); assert.equal(__marketFloor(620, 2367, 1), false); }
hour = 20; M.tick(.1); M.dispose(); if (floor) assert.equal(globalThis.__marketFloor, undefined); M.near(620, 2367, []);
assert.equal(scene.children.length, 0); assert.equal(solids.length, 0, 'collisions left'); assert.equal(lights.areaFronts.size, 0); assert.ok(!crowd.outdoorVisitors, 'people left'); assert.equal(freed, 1, 'the material of the lane goes too');
console.log('market-haebangchon ok:', verts, 'corners,', lane.triangles, 'triangles');
process.exit(0);
