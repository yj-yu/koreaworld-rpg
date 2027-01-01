// Overhead power lines: tiles read back, towers stand apart and known lines exist, wires meet the arms, cost at the densest places, nothing stays behind
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import * as THREE from 'three';
import { TILE, nameOf, read, write } from '../public/props-ext/power-tiles.js';
import { roadModel } from '../public/app-ext/road-models.js';
import { SEEN, NEAR, MOST, FINE, TRIANGLES, weight, cuts, frame, lay, createPowerLines } from '../public/props-ext/power-lines.js';

execFileSync(process.execPath, ['scripts/bake-power-grid.mjs', '--check']); // skipped by itself without the raw file
const D = 'public/data/power/', { tiles } = JSON.parse(readFileSync('public/data/power-grid.json', 'utf8')), towers = new Map(), spans = []; let own = 0;
assert.equal(readdirSync(D).length, tiles.length / 2); assert(Math.max(...readdirSync(D).map(f => statSync(D + f).size)) < 8000, 'a tile is small');
for (let i = 0; i < tiles.length; i += 2) {
  const [gx, gz] = [tiles[i], tiles[i + 1]], b = readFileSync(`${D}w_${gx}_${gz}.bin`), T = read(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), gx, gz), name = T.t.map(nameOf);
  assert(Buffer.from(write(T.t, T.s, T.own, gx, gz)).equals(b), 'writes back the same');
  T.t.forEach((t, k) => { if (k < T.own) { own++; assert(t[0] >= gx * TILE - 1 && t[0] <= (gx + 1) * TILE + 1 && t[1] >= gz * TILE - 1 && t[1] <= (gz + 1) * TILE + 1); } assert(t[2] >= 10 && t[2] <= 200, `height ${t[2]}`); if (!towers.has(name[k])) towers.set(name[k], t); });
  for (const [a, c] of T.s) { assert(a < T.own && c < T.t.length); spans.push([name[a], name[c]]); const L = Math.hypot(T.t[a][0] - T.t[c][0], T.t[a][1] - T.t[c][1]); assert(L < 1310, `span ${L}`); }
}
assert.equal(towers.size, own, 'every guest is a tower of its own tile, none stands twice'); assert(own > 40000 && spans.length > 40000, `${own} towers, ${spans.length} spans`);
const O = JSON.parse(readFileSync('public/chunks/manifest.json', 'utf8')).origin, xz = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz], all = [...towers.values()];
const count = (la, lo, r) => { const [x, z] = xz(la, lo); return all.filter(t => Math.hypot(t[0] - x, t[1] - z) < r).length; };
for (const [n, la, lo] of [['Miryang', 35.50, 128.75], ['Dangjin', 36.95, 126.60], ['Taebaek', 37.16, 128.99], ['Yeonggwang', 35.35, 126.50], ['Seoul', 37.55, 126.98]]) assert(count(la, lo, 15000) > 40, `${n} ${count(la, lo, 15000)}`);
assert(all.filter(t => t[2] === 95).length > 300, '765 kV towers');

// one span of 300 m on flat ground: the wires hang from both arms, sag 3 % and do not cross
const run = (T, S, x, z, H = () => 10) => { const bars = [], it = lay(T, S, x, z, H, (...b) => bars.push(b)); let r; do r = it.next(); while (!r.done); return { bars, solid: r.value }; };
{
  const T = new Map([['a', [0, 0, 50, 0]], ['b', [0, 300, 50, Math.PI - 1e-9]]]), { bars, solid } = run(T, [['a', 'b']], 0, 150); // the second tower is turned round
  assert.equal(solid.length, 2); assert.equal(bars.length, 8 * cuts(0)); for (const b of bars) assert(Math.abs(b[0] - b[3]) < .01, 'wires stay on their side');
  assert(Math.abs(Math.min(...bars.map(b => b[4])) - (10 + 50 * .66 - 3 - 9)) < .2, 'sag'); assert(Math.max(...bars.map(b => b[4])) <= 60.01);
  const slope = run(T, [], 0, 150, x => x * .3 + 10).solid[0]; assert(Math.abs(slope[1] - (10 - 4.2 * .3)) < 1e-9, 'the lowest leg meets the ground');
  const far = run(T, [], 0, FINE - 100); assert.equal(far.solid.length, 0); assert.equal(far.bars.length, 2 * frame(true).length); assert.equal(run(T, [], 0, SEEN + 400).bars.length, 0);
}
{ // densest places: the lines stay cheap everywhere
  const cell = new Map(); for (const t of all) { const k = Math.floor(t[0] / 1500) + ',' + Math.floor(t[1] / 1500); cell.set(k, [...(cell.get(k) || []), t]); }
  const busy = [...cell.values()].sort((a, b) => b.length - a.length).slice(0, 25); let most = 0, ms = 0;
  for (const L of busy) { const x = L[0][0], z = L[0][1], T = new Map([...towers].filter(([, t]) => Math.hypot(t[0] - x, t[1] - z) < 6000)), S = spans.filter(([a, b]) => T.has(a) && T.has(b)), t0 = performance.now(), r = run(T, S, x, z); ms = Math.max(ms, performance.now() - t0); most = Math.max(most, r.bars.length); assert(r.solid.length <= MOST && r.solid.every(t => Math.hypot(t[0] - x, t[2] - z) < NEAR)); assert(r.solid.length && r.solid.reduce((n, t) => n + weight(Math.hypot(t[0] - x, t[2] - z), t[3] * 50), 0) <= TRIANGLES); }
  for (const [l, n] of [[0, 5848], [1, 2868], [2, 776]]) assert.equal(roadModel(THREE, 'tower', l).index?.count / 3 || roadModel(THREE, 'tower', l).attributes.position.count / 3, n, 'weight() knows the model');
  assert(most < 32000, `${most} bars`); console.log(`[OK] at most ${most} line segments (${Math.round(most * 24 / 1024)} KB), ${ms.toFixed(1)} ms in slices`);
}
{ // in the game: one mesh of lines, the near towers block with their legs, dispose empties the scene
  const scene = new THREE.Scene(), solids = new Set(), frames = [], [x, z] = xz(35.50, 128.75), near = all.reduce((b, t) => Math.hypot(t[0] - x, t[1] - z) < Math.hypot(b[0] - x, b[1] - z) ? t : b); let ground = 10;
  globalThis.requestAnimationFrame = f => frames.push(f); globalThis.cancelAnimationFrame = () => {}; globalThis.document = { baseURI: 'http://game.test/' };
  globalThis.fetch = async u => new Response(readFileSync('public' + new URL(u).pathname)); globalThis.__game = { streamer: { collider: { addExtra: l => l.forEach(b => solids.add(b)), removeExtra: l => l.forEach(b => solids.delete(b)) } } };
  const p = createPowerLines({ THREE }, scene, () => ground), go = async (a, b) => { for (let i = 0; i < 8; i++) { p.update(a, b); await new Promise(r => setTimeout(r, 10)); while (frames.length) frames.shift()(); } };
  await go(near[0], near[1]); const wires = scene.children.filter(o => o.isLineSegments); assert.equal(wires.length, 1); assert.equal(wires[0].geometry.drawRange.count, p.stats.bars * 2); assert(p.stats.towers > 3 && solids.size >= 4 && solids.size % 4 === 0);
  const low = wires[0].geometry.attributes.position.array.slice(0, 600).filter((_, i) => i % 3 === 1), y0 = Math.min(...low); ground = 40; await go(near[0], near[1]); const after = scene.children.find(o => o.isLineSegments).geometry.attributes.position.array.slice(0, 600).filter((_, i) => i % 3 === 1); assert(Math.abs(Math.min(...after) - y0 - 30) < .1, 'follows ground that arrives late');
  p.dispose(); assert.equal(solids.size, 0); assert(!scene.children.some(o => /^power-/.test(o.name)));
}
console.log(`[OK] ${own} towers, ${spans.length} spans, ${tiles.length / 2} tiles`);
process.exit(0);
