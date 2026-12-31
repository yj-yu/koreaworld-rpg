// Noryangjin fish market: every stall, seat and shop can be walked to, nothing stands in a wall, hours and auctions follow the published
// timetable, a fish is paid once, and nothing is left behind.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import * as M from '../public/markets/noryangjin/plan.js';
import { shapes } from '../public/visit/kit.js';

const inPoly = (pts, x, z) => { let s = 0; for (let i = 0; i < pts.length; i++) { const [a, b] = pts[i], [c, d] = pts[(i + 1) % pts.length], k = Math.sign((c - a) * (z - b) - (d - b) * (x - a)); if (k && s && k !== s) return false; s ||= k; } return true; };
const ground = () => -.6, solid = M.solidParts(ground), stairs = M.stairParts();
for (const p of [...solid, ...stairs]) assert(p.top > p.low && p.pts.flat().every(Number.isFinite), 'a sound block');

// ---- walking: a grid of 0.2 m on one floor, a body 0.5 m wide
function reach(y, area, starts) {
  const S = .2, [x0, x1, z0, z1] = area, nx = Math.round((x1 - x0) / S), nz = Math.round((z1 - z0) / S), shut = new Uint8Array(nx * nz), R = .25;
  for (const p of solid) { if (p.top < y + .35 || p.low > y + 1.7) continue; const xs = p.pts.map(q => q[0]), zs = p.pts.map(q => q[1]); for (let i = Math.max(0, Math.floor((Math.min(...xs) - R - x0) / S)); i < Math.min(nx, (Math.max(...xs) + R - x0) / S); i++) for (let j = Math.max(0, Math.floor((Math.min(...zs) - R - z0) / S)); j < Math.min(nz, (Math.max(...zs) + R - z0) / S); j++) shut[i * nz + j] = 1; }
  const on = new Uint8Array(nx * nz), id = (x, z) => Math.floor((x - x0) / S) * nz + Math.floor((z - z0) / S), todo = starts.map(q => id(...q)); for (const k of todo) { assert(!shut[k], 'the start is free'); on[k] = 1; }
  while (todo.length) { const k = todo.pop(), i = k / nz | 0, j = k % nz; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + a, v = j + b, q = u * nz + v; if (u < 0 || v < 0 || u >= nx || v >= nz || shut[q] || on[q]) continue; on[q] = 1; todo.push(q); } }
  return (x, z, r) => { for (let a = -r; a <= r; a += S) for (let b = -r; b <= r; b += S) if (Math.hypot(a, b) <= r && x + a > x0 && x + a < x1 && z + b > z0 && z + b < z1 && on[id(x + a, z + b)]) return true; return false; };
}
{
  const down = reach(M.F1, [-60, 139, -24, 38], [[M.GATES[0].x, 36]]);
  for (const g of M.GATES) assert(down(g.x, 33.4, .3), `south gate ${g.n} is open`);
  for (const s of M.STALLS) assert(down(...M.at(s, 0, .7), .6), `stall ${s.i} can be reached`);
  for (const l of M.RISE.lanes) assert(down(M.RISE.x0 - 1.4, l.z, .4), 'foot of the escalator');
  for (const x of Object.values(M.SITES)) assert(down(x, 8, .6), 'auction hall, through the passage from the stalls');
  const up = reach(M.F2, [31, 139.6, -24, 33], [[M.ATRIUM.x1 + 1.5, 18]]);
  for (const t of M.TABLES) for (const [a, b] of M.SEATS) assert(up(t.x + a, t.z + b, .5), `seat at table ${t.i}`);
  for (const s of M.SHOPS) assert(up(s.x, s.z + (s.yaw ? -.8 : .8), .7), `shop ${s.i}`);
}
// ---- nothing stands in a column or in another stall
const hit = (x, z, y) => solid.filter(p => p.top > y + .2 && p.low < y + 1.6 && inPoly(p.pts, x, z)).length;
for (const s of M.STALLS) { const [x, z] = M.at(s, 0, -1.2); assert(hit(x, z, M.F1) <= 1, `stall ${s.i} stands alone`); assert(x > M.HALL.x0 && x < M.HALL.x1 && z > M.HALL.z0 && z < M.HALL.z1); }
for (const t of M.TABLES) { const r = M.ROOMS[t.room]; assert(t.x - 1.1 > r.x0 && t.x + 1.1 < r.x1 && t.z - .72 > r.z0 && t.z + .72 < r.z1, `table ${t.i} is inside its room`); assert.equal(hit(t.x, t.z, M.F2), 1); }
for (const [x, z] of [[-3500, 5700], [-3600, 5760]]) { const [a, b] = M.toPlan(x, z), [c, d] = M.toWorld(a, b); assert(Math.hypot(c - x, d - z) < 1e-6); }
assert.equal(M.placeAt(60, M.F1, 12), 'hall'); assert.equal(M.placeAt(60, M.F2, 12), 'up'); assert.equal(M.placeAt(5, M.F1, 5), 'sale'); assert.equal(M.placeAt(-20, 0, 30), 'dock'); assert.equal(M.placeAt(60, 0, 60), '');

// ---- the signs: every number once, a name that was read stays with its number, every name has its picture, no name is made up
{
  const { KNOWN, LOOSE, EAT, FRONT } = await import('../public/markets/noryangjin-signs.js'), { default: own } = await import('../public/markets/noryangjin/sheet.js');
  for (const [t, list] of Object.entries(KNOWN)) { const here = M.STALLS.filter(s => s.trade === t), read = new Set([...Object.values(list), ...LOOSE[t], '']); assert.equal(new Set(here.map(M.signNo)).size, here.length, 'numbers are not used twice'); for (const s of here) { assert(read.has(s.name), s.name); assert(!s.name || own['n-' + t + '-' + s.name], 'picture of ' + s.name); for (const c of s.name) assert(own['g-' + c], 'letter ' + c); if (s.no in list) assert.equal(s.name, list[s.no]); } }
  assert.equal(M.ROOMS.length, EAT.length); for (const r of M.ROOMS) { assert(own['e-' + r.name], r.name); assert(FRONT[r.name]); }; assert.equal(M.signNo(M.STALLS.find(s => s.trade === 'live')), '001');
}
// ---- hours as published by the market; 27 December 2026 is a Sunday
{
  const day = n => new Date(Date.UTC(2026, 11, n)), id = (d, h) => M.saleAt(day(d), h)?.id ?? null;
  assert.deepEqual([0, .99, 1, 1.5, 2.9, 3, 4.9, 5, 13].map(h => id(29, h)), ['common', 'common', 'shell', 'choice', 'choice', 'live', 'live', null, null]);
  assert.equal(id(27, 1), null, 'no auction on Sunday'); assert.equal(M.saleAt(new Date(Date.UTC(2027, 0, 1)), 1), null, 'none on New Year'); assert(M.isOpen('live', 4) && !M.isOpen('fresh', 1) && M.isOpen('fresh', 1.5) && !M.isOpen('shell', 22) && M.isOpen('frozen', 3.5));
  assert(M.lotsOut(day(28), 23) && !M.lotsOut(day(26), 23) && !M.lotsOut(day(29), 12), 'boxes are laid out the evening before');
}
// ---- the auction is the same for everybody, prices make sense
for (const s of M.SALES) for (let t = 1e6; t < 1e6 + 900; t += 7) { const a = M.lotAt(s, t), c = M.choices(a); assert.deepEqual(a, M.lotAt(s, t)); assert(a.won > 0 && a.won % 100 === 0); assert(c.includes(a.won) && new Set(c).size === 3, `three different answers for ${a.won}`); }
// ---- choosing and haggling
{
  const winter = new Date(Date.UTC(2026, 11, 29)), summer = new Date(Date.UTC(2026, 6, 29)); let cut = 0;
  for (const s of M.STALLS.filter(s => s.trade === 'live')) { const list = M.offer(s, winter); assert(list.length > 1 && list.every(o => o.won >= 10000 && o.won % 1000 === 0)); assert(!M.offer(s, summer).some(o => o.k === 'yellow'), 'yellowtail is a winter fish'); let off = 0; for (let n = 0; n < 3; n++) { const r = M.haggle(s, winter, n); assert(r.off >= 0 && r.say); off += r.off; } assert(off <= .15, 'a merchant never gives much away'); if (off) cut++; for (const o of list) assert(M.priceOf(o, off) <= o.won && M.priceOf(o, off) >= 1000); }
  assert(cut > 40, 'asking helps at many stalls');
}
// ---- the mesh and the visit itself, without a browser
const ctx = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'measureText' ? () => ({ width: 40 }) : k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : /Gradient/.test(k) ? () => ({ addColorStop() {} }) : () => {}, set: (o, k, v) => (o[k] = v, true) });
globalThis.document ||= { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }), addEventListener() {}, removeEventListener() {} };
globalThis.addEventListener ||= () => {}; globalThis.removeEventListener ||= () => {}; globalThis.dispatchEvent ||= () => {};
{ // the picture sheets: every cell lies inside, heaps have a full grid of heights, and both ways of packing give back about the same colour
  const { default: sea } = await import('../public/markets/sheets/seafood.js'), { cellsOf, RELIEF, SIZE } = await import('../public/markets/noryangjin/atlas.js'), { pack } = await import('../public/markets/noryangjin/pack-worker.js'), cells = cellsOf();
  assert.equal(new Set(Object.values(sea).map(v => v.at)).size, Object.keys(sea).length); for (const [k, u] of Object.entries(cells)) assert(u.every(v => v >= 0 && v <= 1) && u[0] < u[2] && u[3] < u[1], k); for (const k in sea) { assert.equal(RELIEF[k].h.length, 17 * 13, k); assert(sea[k].up > .005 && sea[k].up < .3, k); }
  for (const [f, h] of [['sheets/seafood.webp', 1024], ['noryangjin/sheet.webp', SIZE[1] - 1024]]) { const b = fs.readFileSync(new URL('../public/markets/' + f, import.meta.url)); assert.equal(b.toString('latin1', 8, 15), 'WEBPVP8', f); assert.equal((b.readUInt16LE(28) & 16383), h, f); assert(b.length < 420000, f); }
  const px = new Uint8ClampedArray(64).fill(255); for (let i = 0; i < 16; i++) px.set([200, 60, 30], i * 4); const d = pack('dxt', px, 4, 4), e = pack('etc', px, 4, 4); assert.equal(d.length, 8); assert(Math.abs((d[1] >> 3) * 255 / 31 - 200) < 9 && (d[0] & 31) < 6); assert.equal(e.length, 8); assert(Math.abs((e[0] >> 3) * 255 / 31 - 200) < 12);
}
{
  const { buildHall } = await import('../public/markets/noryangjin/hall.js'), V = buildHall(THREE, ground); let most = 0, faces = 0; V.cast(M.STALLS.map(s => { const [a, b] = M.toWorld(s.x, s.z); return { x: a, z: b, h: s.i, yaw: 0, floorY: M.F1, y: -1e4 }; }), true);
  for (const [x, y, z] of [[63, M.F1, 12], [101, M.F1, 27], [70, M.F1, -12], [5, M.F1, 5], [60, M.F2, 24], [101, M.F2, 12], [49, 0, 42], [-20, 0, 36], ...[-20, -12.2, -4.2, 3.8, 11.8, 19.8].flatMap(z => [36, 48, 60, 72, 84, 116, 128, 136].map(x => [x, M.F1, z]))]) { V.aim(x, y, z, true, true); assert.equal(V.stat.full, 0, 'everything fits'); most = Math.max(most, V.stat.verts); faces = Math.max(faces, V.stat.faces); }
  console.log('largest view', most, 'corners', faces, 'triangles'); assert(most <= 43500 && faces < 30000, `${most} corners, ${faces} triangles`); assert.equal(V.aim(136, M.F1, 19.8, true), false, 'not filled again while standing'); V.dispose();
}
if (fs.existsSync(new URL('../public/markets/merchants.js', import.meta.url))) {
  const scene = new THREE.Scene(), st = { pos: new THREE.Vector3(), mode: 'walk', yaw: 0 }, coll = {}; let purse = 400000, paid = [], rows = [], said = []; const lamp = new THREE.PointLight(0xffffff, 0); scene.add(lamp);
  let soil = 10; const G = globalThis.__game = { st, keys: new Set(), heightAt: () => soil, streamer: { collider: coll }, interact: { show: (t, s, r) => { rows = r; } }, toast: s => said.push(s) };
  let hour = 13; const kept = {}, K = { THREE, scene, shapes: () => shapes(THREE), G: () => G, place: { id: 'market-noryangjin' }, signal: new AbortController().signal, L: (s, o) => { for (const k in o || {}) s = s.replaceAll('{' + k + '}', o[k]); return s; }, say: s => said.push(s), hour: () => hour, kst: () => new Date(Date.UTC(2026, 11, 29, hour)), onFoot: () => true, kept, save() {}, reward() {}, async pay(n, ok) { await 0; if (ok && !ok() || purse < n) return false; purse -= n; paid.push(n); return true; } };
  const { create } = await import('../public/markets/noryangjin.js'), before = scene.children.length, I = create(K), s = M.STALLS.find(q => q.trade === 'live' && q.z > 5);
  const stand = (x, y, z) => { const [a, b] = M.toWorld(x, z); st.pos.set(a, 10 + y, b); I.step(.3); }, near = () => { const o = []; I.near(st.pos.x, st.pos.z, o); return o; };
  stand(...(([x, z]) => [x, M.F1, z])(M.at(s, 0, .7))); assert.equal(I.place, 'hall'); assert(lamp.intensity > 0, 'light over the player'); const [first] = near(); assert.equal(first.label, '활어 고르기'); first.run(); assert(rows.length > 1); rows[0][2](); const price = rows[0][1]; assert(price > 0);
  const buy = rows[0][2]; await Promise.all([buy(), buy()]); assert.equal(paid.filter(n => n === price).length, 1, 'one fish is paid once'); assert(kept.bag); await buy(); assert.equal(paid.length, 1, 'one fish in the hand at a time');
  hour = 3.4; stand(M.SITES.live, M.F1, 6); assert.equal(I.sale.id, 'live'); hour = 13; stand(60, 0, 80); assert.equal(I.place, ''); assert.equal(lamp.intensity, 0, 'the light goes out outside');
  assert(!I.needsRefresh()); stand(72, M.F1, 18); assert.equal(I.place, 'hall'); const y0 = st.pos.y; soil = 11.65; assert(I.needsRefresh(), 'the hall stands up again when finer ground comes'); assert(st.pos.y >= y0 + 1.65, 'and takes the player along'); soil = 10;
  I.dispose(); assert.equal(scene.children.length, before, 'no mesh is left'); assert.equal((coll.outdoorVisitors || []).filter(q => String(q.id).startsWith('nor-')).length, 0, 'nobody is left standing');
  const left = coll.solids?.list ?? coll.solids?.all ?? []; assert.equal([...(left.values?.() ?? left)].length, 0, 'no wall is left');
}
console.log('market-noryangjin ok');
