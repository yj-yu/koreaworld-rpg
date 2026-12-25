// Wind turbines and solar farms outside Seoul (public/nature/energy.js, energy-tiles.js, scripts/bake-energy.mjs)
//   1. Data: every listed tile reads back, farms lie in the tiles that name them, machines keep apart and stay out of Seoul, sizes bounded
//   2. Ground: forest and crops leave the farms and the pads, reclaimed sea becomes land, floating farms and the rest of a tile stay as is
//   3. Pieces: rows stay in the outline and off roads and buildings, face up and south, and every farm of the country fits the fixed mesh
//   4. Runtime: at most two draws and 20,000 triangles at any farm, rotors follow the wind, solids go away with the player, dispose empties
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import zlib from 'node:zlib';
import * as THREE from 'three';
import { TILES, TURBINES } from '../public/nature/energy-index.js';
import { MACRO, PAD, clearGround, decode, encode, inside, paint, tilesIn } from '../public/nature/energy-tiles.js';
import { MACHINES, QUADS, QUADS_LOW, ROW, SEEN, createEnergy, facing, lay, machine, rotorSpeed, table } from '../public/nature/energy.js';

execFileSync(process.execPath, ['scripts/bake-energy.mjs', '--check'], { stdio: 'pipe' }); // skipped by itself without the raw file
const { chunks } = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const inSeoul = (x, z) => !!chunks[Math.floor(x / 500) + ',' + Math.floor(z / 500)];
const file = ([gx, gz]) => `public/data/energy/e_${gx}_${gz}.bin`;
const raw = t => new Uint8Array(zlib.inflateRawSync(fs.readFileSync(file(t))));

// 1. Data
const farms = new Map(); let bytes = 0;
assert.equal(fs.readdirSync('public/data/energy').length, TILES.length);
for (const t of TILES) {
  const u8 = raw(t), list = decode(u8), [x0, z0] = t.map(v => v * MACRO); bytes += fs.statSync(file(t)).size;
  assert.deepEqual(encode(list), u8, 'reads back');
  for (const f of list) {
    assert.ok(f.x + f.x1 >= x0 && f.x + f.x0 <= x0 + MACRO && f.z + f.z1 >= z0 && f.z + f.z0 <= z0 + MACRO, 'farm touches its tile');
    farms.set(f.x + ',' + f.z, f);
  }
}
const all = [...farms.values()];
assert.ok(all.length > 2400 && TURBINES.length > 550 && bytes < 600e3);
for (const f of all) {
  assert.ok(!inSeoul(f.x, f.z) && f.rings[0].length >= 6 && f.year >= 2010 && f.year <= 2024);
  for (const n of tilesIn(f.x + f.x0, f.z + f.z0, f.x + f.x1, f.z + f.z1)) assert.ok(TILES.some(t => t.join('_') === n));
}
TURBINES.forEach(([x, z, hub, r], i) => {
  assert.ok(!inSeoul(x, z) && hub >= 60 && hub <= 120 && r < hub - 15, 'blades clear the ground');
  for (let j = i + 1; j < TURBINES.length && TURBINES[j][0] - x < 60; j++) assert.ok(Math.hypot(TURBINES[j][0] - x, TURBINES[j][1] - z) >= 59, 'one machine a place');
});
// Known places: Baeksu (Yeonggwang), Saemangeum (Gunsan), Hapcheon lake
const O = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')).origin, xz = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const count = (la, lo, r) => { const [x, z] = xz(la, lo); return TURBINES.filter(t => Math.hypot(t[0] - x, t[1] - z) < r).length; };
assert.ok(count(35.27, 126.34, 5000) > 40, 'Baeksu');
{ const [x, z] = xz(35.88203, 126.65293), f = all.find(f => inside(x - f.x, z - f.z, f.rings)); assert.ok(f && !f.water && f.x1 - f.x0 > 2000, 'Saemangeum'); }
{ const [x, z] = xz(35.56, 128.034); assert.ok(all.some(f => f.water && Math.hypot(f.x - x, f.z - z) < 400), 'Hapcheon floats'); }

// 2. Ground: a 21 x 21 tile of 10 m, a square farm of 100 m in its middle
const square = (more = {}) => ({ x: 100, z: 100, x0: -50, z0: -50, x1: 50, z1: 50, rings: [Float32Array.of(-50, -50, 50, -50, 50, 50, -50, 50)], blocks: [], water: false, ...more });
{
  const n = 21, kinds = [1, 11, 3], N = n * n;
  for (const k of kinds) {
    const cover = new Uint8Array(N).fill(k), h = new Float32Array(N).fill(2), changed = paint([square()], 0, 0, n, 10, cover, h);
    assert.ok(changed >= 81 && changed <= 121, `${changed} samples`);
    assert.equal(cover[10 * n + 10], 32); assert.equal(cover[0], k); assert.equal(h[0], 2);
    assert.equal(h[10 * n + 10] > 2, k === 3, 'only a water bed is lifted');
    assert.equal(paint([square()], 0, 0, n, 10, cover, h), 0, 'a second pass changes nothing');
  }
  const lake = new Uint8Array(N).fill(3); assert.equal(paint([square({ water: true })], 0, 0, n, 10, lake, new Float32Array(N)), 0);
  const t = TURBINES.find(t => !tilesIn(t[0] - 100, t[1] - 100, t[0] + 100, t[1] + 100).length); // no farm file is asked for
  const wood = new Uint8Array(N).fill(1); await clearGround(t[0] - 100, t[1] - 100, n, 10, new Float32Array(N), wood);
  const felled = wood.filter(c => c === 32).length; assert.ok(Math.abs(felled * 100 - Math.PI * PAD ** 2) < 900, `pad ${felled}`);
}

// 3. Pieces
const flat = { H: () => 5, wet: () => false, ways: () => [] };
const pieces = (list, x, z, env = flat, low = false) => { const out = []; for (const _ of lay(list, x, z, env, (P, N, u0, u1, v0, v1, kind) => out.push({ P, N, kind }), null, low)); return out; };
{
  const f = { ...square(), blocks: [[20, 20, 6]] }, road = [40, 80, 160, 80, 3];
  const out = pieces([f], 100, 100, { ...flat, ways: () => [road] }), tops = out.filter(p => p.kind === 0), [half, foot, high] = table(false);
  assert.ok(tops.length > 25 && out.some(p => p.kind === 2), 'tables on posts');
  for (const { P, N } of tops) {
    const [a, b, , d] = P, e1 = b.map((v, i) => v - a[i]), e2 = d.map((v, i) => v - a[i]), up = e1[2] * e2[0] - e1[0] * e2[2];
    assert.ok(up > 0 && N[1] > .9 && N[2] > .3, 'faces up and south');
    assert.ok(a[2] - d[2] > 2 * half - .01 && a[1] === 5 + foot && Math.abs(d[1] - 5 - high) < 1e-9, 'low edge in the south');
    const z = (a[2] + d[2]) / 2; for (const x of [a[0] + .1, b[0] - .1]) assert.ok(inside(x - f.x, z - f.z, f.rings), 'inside the outline');
    assert.ok(Math.abs(z - 80) >= 6, 'off the road'); assert.ok(Math.hypot(Math.max(0, a[0] - 120, 120 - b[0]), z - 120) >= 6, 'off the building');
    assert.ok(half * 2 < ROW - 1.5, 'room to walk between rows');
  }
  assert.equal(pieces([{ ...f, water: true }], 100, 100).filter(p => p.kind === 2).length > 0, true, 'no water drawn: it stands on land');
  const afloat = pieces([{ ...f, water: true }], 100, 100, { ...flat, wet: () => true }); assert.ok(afloat.length && afloat.every(p => p.kind === 0 && p.P[0][1] === p.P[1][1]), 'level and without posts on water');
  assert.ok(pieces([f], 2500, 100).every(p => p.kind === 1), 'strips far away'); assert.equal(pieces([f], 9000, 100).length, 0);
}
let most = 0, worst = 0; const TRI = machine().idx.length / 3;
for (const low of [false, true]) for (const f of all) {
  const n = pieces(all.filter(g => Math.hypot(g.x - f.x, g.z - f.z) < 7000), f.x, f.z, { ...flat, wet: () => f.water }, low).length;
  assert.ok(n <= (low ? QUADS_LOW : QUADS), `${n} pieces at ${f.x},${f.z}`);
  if (!low) { most = Math.max(most, n); worst = Math.max(worst, n * 2 + Math.min(MACHINES, TURBINES.filter(t => Math.hypot(t[0] - f.x, t[1] - f.z) < SEEN).length) * TRI); }
}
assert.ok(worst <= 20000, `${worst} triangles`);
const crowd = Math.max(...TURBINES.map(([x, z]) => TURBINES.filter(t => Math.hypot(t[0] - x, t[1] - z) < SEEN).length));
assert.ok(crowd <= MACHINES, `${crowd} machines in sight`);

// 4. Runtime
{
  assert.equal(rotorSpeed(1, 43), 0); assert.equal(rotorSpeed(30, 43), 0); assert.ok(rotorSpeed(4, 43) > rotorSpeed(3, 43) && rotorSpeed(4, 68) < rotorSpeed(4, 43));
  const look = d => [Math.sin(facing(d)), Math.cos(facing(d))]; // +z of the model after the turn: x east, z south
  for (const [d, x, z] of [[0, 0, -1], [90, 1, 0], [180, 0, 1], [270, -1, 0]]) assert.ok(Math.hypot(look(d)[0] - x, look(d)[1] - z) < 1e-9, `faces ${d}`);
  const m = machine(), tower = m.p.filter((_, i) => i % 3 === 1 && m.part[i / 3 | 0] === 0); assert.ok(Math.max(...tower) < 1.05 && m.idx.every(i => i < m.part.length));

  const scene = new THREE.Scene(), solids = new Set(), frames = [], [bx, bz] = xz(35.27, 126.333);
  globalThis.requestAnimationFrame = f => frames.push(f); globalThis.cancelAnimationFrame = () => {};
  globalThis.document = { baseURI: 'http://game.test/' };
  globalThis.fetch = async u => new Response(fs.readFileSync('public' + new URL(u).pathname));
  globalThis.__game = { weather: { liveData: { windSpeedMs: 5, windDirDeg: 90 } }, streamer: { roadWaysAround: () => [], collider: { addExtra: l => l.forEach(b => solids.add(b)), removeExtra: l => l.forEach(b => solids.delete(b)) } } };
  const e = createEnergy({ THREE, H: () => 5, cover: () => 0, low: false, bare: true }, scene);
  const walk = async (x, z, n = 6) => { for (let i = 0; i < n; i++) { e.tick(x, z, new THREE.Color(.1, .1, .1), 1); await new Promise(r => setTimeout(r, 15)); while (frames.length) frames.shift()(); } };
  await walk(bx, bz);
  assert.equal(scene.children.length, 2, 'two draws'); assert.ok(e.stats.turbines > 40 && e.stats.solar.quads > 100);
  const g = e.solar.mesh.geometry; assert.equal(g.drawRange.count, e.stats.solar.quads * 6); assert.ok(g.attributes.position.array.slice(0, 3000).every(Number.isFinite));
  await walk(TURBINES[0][0] + 50, TURBINES[0][1]); assert.ok([...solids].some(b => b.top > 60), 'a tower stops walkers');
  await walk(0, 0); assert.ok(!e.wind.mesh.visible && !e.solar.mesh.visible && !solids.size, 'nothing left behind in Seoul');
  e.dispose(); assert.equal(scene.children.length, 0);
}
console.log(`PASS regional energy: ${TURBINES.length} turbines, ${all.length} solar farms (${all.filter(f => f.water).length} afloat), ${TILES.length} tiles ${(bytes / 1024).toFixed(0)} KB; at most ${most} pieces, ${worst} triangles at a farm, ${crowd} machines in sight`);
