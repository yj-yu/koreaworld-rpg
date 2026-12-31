// What the markets build with (public/markets/kit): the sheets of goods, the heaps and boxes made from them, the row of shops and the strips where the made up fronts of the game stay away.
import assert from 'node:assert/strict';
import { readdirSync, existsSync, statSync } from 'node:fs';
import * as THREE from 'three';
globalThis.__game = { heightAt: () => 3, st: { pos: { x: 0, y: 3, z: 0 } } };
const { GRID, joinSheets, loadTable, spot } = await import('../public/markets/kit/sheets.js');
const { geometryOf, maker } = await import('../public/markets/kit/build.js');
const { cut, TRADES } = await import('../public/markets/kit/row.js');
const { holdFloor, strip } = await import('../public/markets/floor.js');
const dir = new URL('../public/markets/sheets/', import.meta.url), sheets = readdirSync(dir).filter(f => f.endsWith('.js')).map(f => f.slice(0, -3)), all = {};
for (const s of sheets) {
  const t = await loadTable(s), used = new Set(); assert.ok(existsSync(new URL(s + '.webp', dir)), s); assert.ok(statSync(new URL(s + '.webp', dir)).size < 400e3, s + ' is small');
  for (const [k, c] of Object.entries(t)) {
    if (c.px) { const [x, y, w, h] = c.px, l = Math.min(x, x + w); assert.ok(l >= 0 && l + Math.abs(w) <= 1024 && y >= 0 && h > 0 && y + h <= 1024, `${s} ${k}: inside the picture`); } // laid out freely; a width below 0 is the mirror
    else for (let a = 0; a < (c.across || 1); a++) for (let b = 0; b < (c.down || 1); b++) { const at = c.at + a + b * 4; assert.ok(at >= 0 && at < 20 && !used.has(at), `${s} ${k}: a cell of its own`); used.add(at); }
    assert.ok(c.w > 0 && c.d > 0 && ['top', 'front'].includes(c.view), k); if (c.h) assert.equal(c.h.length, GRID[0] * GRID[1], k);
    all[k] = c;
  }
}
assert.deepEqual(spot(3, 4), [.5, .5, .5, .5]);
{ const px = v => ({ data: new Uint8Array(16).fill(v), width: 2, height: 2 }), [j] = joinSheets([[px(1)], [px(2)], [px(3)]], false); assert.equal(j.width, 4); assert.equal(j.height, 4); assert.deepEqual([j.data[0], j.data[8], j.data[32], j.data[40]], [1, 2, 3, 0]); }
// heaps and boxes
const M = maker({ x: 100, y: 3, z: -50 }, ['raw', 'shop']); M.tray('apple', 100, 3.5, -50, 0, { fine: true }); M.box(101, 3, -50, 1, .5, .3, .4, [.5, .5, .5], { cell: 'crate' }); M.card('scale', 102, 3, -50, 0);
const g = M.geometry(THREE), P = g.attributes.position; assert.ok(P.count > 200); g.computeBoundingBox(); assert.ok(g.boundingBox.min.y > -.01 && g.boundingBox.max.y < 1 && g.boundingBox.max.x < 3, 'near its origin');
{ const n = g.attributes.normal; let up = 0; for (let i = 0; i < 221; i++) up += n.getY(i) > 0; assert.equal(up, 221, 'a heap looks up'); }
{ // seen from outside every face runs against the clock
  const I = g.index, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(); for (let i = 0; i < I.count; i += 3) { a.fromBufferAttribute(P, I.getX(i)); b.fromBufferAttribute(P, I.getX(i + 1)); c.fromBufferAttribute(P, I.getX(i + 2)); n.fromBufferAttribute(g.attributes.normal, I.getX(i)); assert.ok(b.sub(a).cross(c.sub(a)).dot(n) >= -1e-9); } }
const two = geometryOf(THREE, [M.packed(), M.packed()]); assert.equal(two.attributes.position.count, P.count * 2); assert.equal(two.index.getX(two.index.count - 1), g.index.getX(g.index.count - 1) + P.count);
assert.throws(() => M.tray('gold', 0, 0, 0, 0), /gold/);
for (const t in TRADES) { assert.ok(TRADES[t].goods.some(k => all[k]), t + ' has goods'); assert.ok(TRADES[t].boards.length > 3); }
// the row: shops on both sides of the lane that look into it, side by side, with room for the gaps, and none in another on a bend
const line = [[0, 0], [30, 0], [50, 14]], row = { id: 't', line, half: 3, gaps: { 1: [[10, 14]] } }, S = cut(row); assert.deepEqual(cut(row), S, 'the same on every device'); assert.ok(S.length > 20);
const dist = (x, z) => Math.min(...line.slice(1).map((b, k) => { const a = line[k], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); }));
for (const s of S) { assert.ok(Math.abs(dist(s.x, s.z) - 3) < .01, 'on its side'); assert.ok(dist(s.x + s.fx, s.z + s.fz) < 2.1, 'it looks into the lane'); assert.ok(s.w > 1.7 && s.w < 6); assert.ok(Math.abs(Math.sin(s.yaw) - s.fx) < 1e-9 && Math.abs(Math.cos(s.yaw) - s.fz) < 1e-9); assert.ok(!(s.side === 1 && s.at + s.w / 2 > 10.01 && s.at - s.w / 2 < 13.99), 'the gap stays free'); }
for (const a of S) for (const b of S) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > (a.w + b.w) / 2 - .8, 'no shop in another');
// the rows of the covered streets: every lane with a row has its walls, the way stays free, no shop stands in a house, and there is somebody behind the goods
const { LANES, laneDistance } = await import('../public/props-ext/market-lanes.js'), { ROWS } = await import('../public/markets/rows.js'), { WALLS } = await import('../public/markets/walls.js'), { lanesOf } = await import('../public/markets/keepers.js'), { decodeChunk } = await import('../src/chunk-format.js'), { execFileSync } = await import('node:child_process'), { readFileSync } = await import('node:fs');
execFileSync(process.execPath, ['scripts/markets/lane-walls.mjs', '--check'], { stdio: 'pipe' });
const chunks = JSON.parse(readFileSync(new URL('../public/chunks/manifest.json', import.meta.url))).chunks, tiles = new Map(), tile = k => tiles.get(k) || tiles.set(k, decodeChunk(new Uint8Array(readFileSync(new URL('../public/chunks/' + chunks[k].file, import.meta.url))).buffer).buildings).get(k);
const inside = (x, z, Q) => { let c = false; for (let i = 0, j = Q.length - 2; i < Q.length; j = i, i += 2) if ((Q[i + 1] > z) !== (Q[j + 1] > z) && x < (Q[j] - Q[i]) * (z - Q[i + 1]) / (Q[j + 1] - Q[i + 1]) + Q[i]) c = !c; return c; };
for (const id in ROWS) assert.ok(LANES.some(l => l.id === id) && WALLS[id], id);
let count = 0, corner = 0;
for (const name of ['mangwon', 'tongin', 'yeongcheon', 'gyeongdong', 'jungang', 'jungbu', 'yeongdeungpo']) for (const l of lanesOf(name)) {
  const shops = cut(l), w = LANES.find(q => q.id === l.id).w; count += shops.length; assert.ok(shops.length > 5, l.id); for (const t in l.trades) assert.ok(TRADES[t], t);
  for (const s of shops) {
    const near = tile(Math.floor(s.x / 500) + ',' + Math.floor(s.z / 500)); assert.ok(s.front - s.out >= l.aisle - 1e-6 && s.depth > .2, `${l.id}: the way stays free`);
    assert.ok(laneDistance(s.x + s.fx * s.out, s.z + s.fz * s.out, l.line) > l.aisle - .35, l.id + ' at a bend');
    if ([-.4, 0, .4].some(q => near.some(b => inside(s.x + s.ux * s.w * q - s.fx * .05, s.z + s.uz * s.w * q - s.fz * .05, b.pts)))) corner++;
  }
}
assert.ok(count > 1000, count + ' shops'); assert.ok(corner <= 3, corner + ' fronts with a corner in a house');
// the made up fronts of the game keep off the strip while the market stands, and come back
const scene = { userData: {} }, one = holdFloor(scene, strip(line, 5)), two2 = holdFloor(scene, strip([[100, 0], [120, 0]], 5, 3));
assert.ok(__marketFloor(10, 4) && __marketFloor(10, 4, 4.5) && !__marketFloor(10, 4, 5.5) && !__marketFloor(10, 6) && __marketFloor(110, 1, 2) && !__marketFloor(110, 1, 3.5));
one(); assert.ok(!__marketFloor(10, 4) && __marketFloor(110, 1)); const turn = scene.userData.marketFloorTurn; two2(); assert.equal(globalThis.__marketFloor, undefined); assert.equal(scene.userData.marketFloorTurn, turn + 1);
console.log('ok market kit', sheets.join(' '));
