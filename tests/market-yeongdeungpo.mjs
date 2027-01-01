// Yeongdeungpo Traditional Market (public/markets/yeongdeungpo*.js): the streets stay free, nothing stands in a house, shops keep their hours, a bowl of soup is paid once,
// the mesh keeps to its budget wherever the player walks, and nothing is left behind.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { decodeChunk } from '../src/chunk-format.js';
import { LEFT, MID, ROOFS, LINES, GATES, GOODS, SHEETS, bays, beside, counter, free, local, openAt, people } from '../public/markets/yeongdeungpo-plan.js';
import { HOUSE_NAME, SHOPS, TEXT, WEST } from '../public/markets/yeongdeungpo-signs.js';

const { hypot, min, max } = Math, at = f => new URL('../public/' + f, import.meta.url);
const inside = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
const tile = f => { const b = readFileSync(at('chunks/' + f)); return decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const houses = ['c_-13_10.bin'].flatMap(f => tile(f).buildings.map(b => b.pts)), house = (x, z) => houses.some(p => inside(p, x, z));

// ---- plan against the tile
const all = bays(), men = people();
assert.ok(all.length > 85 && all.length < 125, all.length + ' shops'); assert.equal(new Set(all.map(b => b.id)).size, all.length); assert.deepEqual(all, bays(), 'the same every time');
for (const b of all) {
  assert.ok(b.f > (b.k === 'd' ? 2 : 3), b.id + ' leaves the street free'); assert.ok(b.deep >= 0 && b.f + b.deep <= free(b.k, b.side, (b.s0 + b.s1) / 2), b.id + ' reaches into its house');
  const [cx, cz, hl, hd] = counter(b); assert.ok(hl > .2, b.id);
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const [x, z] = local(b, cx + i * hl, cz + j * hd); assert.ok(!house(x, z), 'counter in a house ' + b.id); }
  assert.ok(b.name === null || b.name.replace('/', '').length > 2 || b.name === '봉닭', b.id); assert.ok(!b.name || b.trade, 'a sign over a shop that sells nothing ' + b.id);
}
for (const p of men) assert.ok(!house(p.x, p.z), 'merchant in a house ' + p.id);
for (const k in ROOFS) for (let s = .5; s < LINES[k].length; s += .5) for (const o of [-1, 0, 1]) { const [x, z] = beside(k, s, 1, o); assert.ok(!house(x, z), `a house in ${k} at ${s}`); }
assert.equal(GATES.length, 6); assert.ok(!openAt('main', 3) && openAt('main', 10) && !openAt('main', 21) && openAt('d', 21) && !openAt('d', 23));
// every letter on a sign is on the letter sheet, every heap on a picture sheet
const sheet = JSON.parse(readFileSync(at('markets/yeongdeungpo/letters.json'), 'utf8')), { b, r, s: brush } = sheet.faces, flat = o => typeof o === 'string' ? [o] : Object.values(o).flatMap(flat);
for (const c of [...Object.values(SHOPS).map(q => q[0] || ''), HOUSE_NAME, ...TEXT.inn].join('')) if (c !== '/') assert.ok(brush[c], 'no letter ' + c); for (const c of flat(TEXT).join('')) if (!' /'.includes(c)) assert.ok(b[c] || r[c] || brush[c], 'no letter ' + c);
// signs carry the shops' real names, each once, no telephone number and no maker's mark; every bay is in the list, and more than half of them have a name
const names = all.map(q => q.name).filter(Boolean); assert.equal(new Set(names).size, names.length, 'a name twice'); assert.ok(names.length > 50, names.length + ' names'); assert.deepEqual(Object.keys(SHOPS).sort(), all.map(q => q.id).sort()); assert.ok(!/\d/.test(names.join('')) && !/[A-Z]/.test(names.join('')));
const piles = Object.assign({}, ...await Promise.all(SHEETS.map(async s => (await import(`../public/markets/sheets/${s}.js`)).default))); for (const n of Object.values(GOODS).flat()) assert.ok(piles[n], 'no goods ' + n);

// ---- run with a stand-in for the city
const node = () => new Proxy(function () {}, { get: (o, k) => k in o ? o[k] : k === Symbol.toPrimitive ? () => 0 : o[k] = node(), set: (o, k, v) => (o[k] = v, true), apply: () => node() });
globalThis.document = { getElementById: () => ({}), body: { append() {} }, head: { append() {} }, createElement: () => ({ style: {}, setAttribute() {}, remove() {}, getContext: () => ({ drawImage() {}, getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) }) }) }; globalThis.window ||= globalThis; globalThis.Image = class { set src(v) { setTimeout(() => this.onload(), 0); } };
globalThis.fetch = async u => ({ ok: true, json: async () => JSON.parse(readFileSync(new URL(u), 'utf8')), arrayBuffer: async () => new ArrayBuffer(8) });
const scene = new THREE.Scene(), extra = [], crowd = { outdoorVisitors: undefined, addExtra: l => extra.push(...l), extra }, lights = {}, st = { pos: new THREE.Vector3(-6157, 0, 5120), mode: 'walk', seat: null, yaw: 0, camYaw: 0 }, paid = []; let hour = 12, purse = 20000;
globalThis.__game = { scene, st, camera: new THREE.PerspectiveCamera(), env: {}, hour, keys: new Set(), streetlights: lights, renderer: { getContext: () => ({ getExtension: () => null }), domElement: {} }, streamer: { collider: crowd, isChunkLoaded: () => true }, surfaceAt: () => 0, heightAt: () => 0 };
const { SHEETS: S } = { SHEETS }, tables = await import('../public/markets/kit/sheets.js'); await Promise.all(S.map(tables.loadTable));
const { create } = await import('../public/markets/yeongdeungpo.js'), abort = new AbortController();
const K = { THREE, scene, place: { id: 'yeongdeungpo' }, signal: abort.signal, G: () => globalThis.__game, onFoot: () => st.mode === 'walk' && !st.seat, L: (s, v) => { for (const k in v || {}) s = s.replaceAll('{' + k + '}', v[k]); return s; }, say() {}, hour: () => hour, ground: () => 0, show: o => (scene.add(o), o), drop() {}, reward: async () => {}, pay: async (n, ok) => { await 0; if (ok && !ok() || purse < n) return false; purse -= n; paid.push(n); return true; } };
const quiet = console.error; console.error = () => {}; const M = await create(K), run = (n, dt = .1) => { for (let i = 0; i < n; i++) M.step(dt); };
run(400); const { mesh, S: W } = M.test, own = () => scene.children.filter(o => o === mesh || o === M.test.heaps).length; assert.ok(mesh, 'built'); assert.equal(own(), 2, 'the market and its goods: two meshes');
// its own roofs over four streets, the made up boards of the map keep off the ground floors
assert.deepEqual([...scene.userData.marketRoofs].sort(), ['yeongdeungpo', 'yeongdeungpo-d', 'yeongdeungpo-x', 'yeongdeungpo-xe']); assert.ok(__marketFloor(...LINES.main.at(40), 3)); assert.ok(!__marketFloor(-6310, 5139, 9));
assert.ok(extra.length >= all.filter(b => b.trade).length + 4, 'counters and tables are solid');
// walk everywhere: never out of room, only finite corners, and few triangles
let most = [0, 0, 0];
const walk = Object.keys(LINES).flatMap(k => Array.from({ length: LINES[k].length / 6 | 0 }, (_, i) => LINES[k].at(i * 6))).concat(Array.from({ length: 19 }, (_, i) => [-6350 + i * 5.7, 5124 + i * 1.8]), [[-6249, 5174], [-6254, 5190], [-6337, 5157], [-6341, 5170]]);
for (const [x, z] of walk)  { st.pos.set(x, 0, z); run(40); const h = M.test.heaps?.geometry.index.count / 3 || 0; most = [max(most[0], W.verts), max(most[1], W.index / 3), max(most[2], h)]; }
assert.ok(most[0] < W.P.length / 4 - 900 && most[1] < W.I.length / 3 - 1000, 'full: ' + most); assert.ok(most[1] + most[2] < 135000, 'triangles ' + most);
for (let i = 0; i < W.index; i++) assert.ok(W.I[i] < W.verts);
for (let i = 0; i < W.verts; i++) { const [a, y, c] = W.where(i), x = a - 6240, z = c + 5140; assert.ok(x > -6360 && x < -6125 && z > 5050 && z < 5222 && y > -.5 && y < 13, 'a corner far off ' + [x, y, z, i]); }
// eat: paid once, no second order while seated, up again with a key
const near = () => { const o = []; M.near(st.pos.x, st.pos.z, o); return o; }, { ROOM, place, PRICE } = await import('../public/markets/yeongdeungpo-house.js'), [hx, hz] = place(1, -1); assert.ok(ROOM.w > 3); st.pos.set(hx, 0, hz); run(40);
const [soup] = near(); assert.ok(soup, 'soup is served');
{ const pending = soup.run(); st.pos.x += 9; await pending; st.pos.x = hx; }
{ const pending = soup.run(); hour = 22.5; await pending; hour = 12; }
assert.deepEqual(paid, [], 'walked away or the kitchen closed during payment'); assert.equal(st.seat, null);
await soup.run(); assert.deepEqual(paid, [PRICE]); assert.equal(near().length, 0); await soup.run(); assert.deepEqual(paid, [PRICE], 'paid once'); assert.ok(st.seat);
for (let i = 0; i < 80; i++) { st.seat?.(.05); M.step(.05); } assert.ok(M.test.eat.food?.left <= 9); globalThis.__game.keys.add('KeyW'); globalThis.__game.keys.add('w'); for (let i = 0; i < 60; i++) { st.seat?.(.05); M.step(.05); } assert.equal(st.seat, null, 'up again'); globalThis.__game.keys.clear();
hour = 21; globalThis.__game.hour = 21; run(40); assert.ok(lights.areaFronts.get('market-yeongdeungpo').every(q => q.length === 9)); const late = lights.areaFronts.get('market-yeongdeungpo').length; assert.ok(late < 30, 'only the alley is lit after 20:30');
hour = 3; run(20); assert.ok(!lights.areaFronts.size, 'dark at night'); assert.equal(near().length, 0, 'no soup at night'); assert.equal(M.test.U.yO.value, 0);
st.activityTrip = { id: K.place.id, close: () => true };
assert.equal(near()[0]?.label, '영업시간 보기');
st.activityTrip = null;
hour = 12; run(20); M.dispose(); scene.remove(mesh); assert.equal(scene.children.length, 0, 'goods left behind'); assert.equal(extra.length, 0, 'collisions left behind'); assert.ok(!crowd.outdoorVisitors?.length, 'people left behind'); assert.ok(!scene.userData.marketRoofs.size && !globalThis.__marketFloor, 'the street of the map is back'); assert.ok(!lights.areaFronts.size);
// the older west part: every front is built here, off the houses and the middle of the lane; a board only where a name is known, else an awning, a door, a wall or a shutter
const { WEST_BAYS, WEST_ROWS } = await import('../public/markets/yeongdeungpo-west.js'); for (const id of WEST_ROWS) for (const e of [-1, 1]) assert.equal(WEST_BAYS.filter(q => q.row === id && q.side === e).length, WEST[id][e].length, `fronts of ${id} ${e}`);
for (const q of WEST_BAYS) { const [cx, cz, hl, hd] = counter(q); for (const i of [-1, 1]) { const [x, z] = local(q, cx + i * hl, cz + hd); assert.ok(!house(x, z), 'in a house ' + q.id); } assert.ok(q.f - cz - hd > .8, 'lane shut by ' + q.id); assert.ok(q.name || Object.keys(q.look).length, 'neither a sign nor a cover ' + q.id); assert.notEqual(q.name, ''); }
{ const n = WEST_BAYS.map(q => q.name).filter(Boolean); assert.ok(n.length > 35, n.length + ' names in the west'); assert.equal(new Set([...n, ...names]).size, n.length + names.length, 'a name twice'); assert.ok(!/[\dA-Z]/.test(n.join(''))); }
for (const { sign: q } of WEST_BAYS) if (q) for (const t of [q.name || '', q.sub?.[0] || '', ...(q.round?.[2] || []), ...(q.hang || []).slice(2), ...(q.big?.[2] || [])]) for (const c of t) if (c !== ' ') assert.ok(b[c] || r[c] || brush[c], 'no letter ' + c);
// stalls, bicycles and carts in the main street leave more than 1.5 m free on both sides, and stand in no house
for (const q of MID) { const [, cz, hl, hd] = counter(q); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const [x, z] = local(q, i * hl, cz + j * hd); assert.ok(!house(x, z), q.id); for (const o of all.filter(o => o.k === 'main' && o.trade)) { const [a, c, l, d] = counter(o), C = Math.cos(o.yaw), N = Math.sin(o.yaw), X = C * (x - o.x) - N * (z - o.z), Z = N * (x - o.x) + C * (z - o.z); assert.ok(max(Math.abs(X - a) - l, Math.abs(Z - c) - d) > 1.4, `${q.id} too close to ${o.id}`); } } }
for (const [k, x, z] of LEFT) assert.ok(!house(x, z), k + ' in a house');
console.error = quiet; void node; void min; void hypot;
console.log(`market-yeongdeungpo ok: ${all.length} shops, most ${most[0]} corners, ${most[1]} + ${most[2]} triangles`); process.exit(0);
