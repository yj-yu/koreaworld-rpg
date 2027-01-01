// Tongin Market (public/markets/tongin.js): the file with its shapes is whole, every heap has a picture, merchants stand at their own shop and
// look into the street, and the middle of the lane stays free to walk.
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
const url = p => new URL('../' + p, import.meta.url), d = JSON.parse(readFileSync(url('public/markets/tongin/tongin.json'))), raw = readFileSync(url('public/markets/tongin/tongin.bin'));
const { LINE } = await import('../public/markets/tongin-line.js'), { openAt } = await import('../public/markets/tongin.js'), { KINDS, SHEETS } = await import('../public/markets/tongin-goods.js'), { WORK } = await import('../public/markets/merchants.js');
const { LANES } = await import('../public/props-ext/market-lanes.js');
// hours: 7 to 21, closed on the third Sunday
const day = s => new Date(s + 'T00:00:00Z');
assert.ok(openAt(7, day('2026-12-30'))); assert.ok(!openAt(6.9, day('2026-12-30'))); assert.ok(!openAt(21, day('2026-12-30')));
assert.ok(!openAt(12, day('2026-12-20')), 'third Sunday'); assert.ok(openAt(12, day('2026-12-13'))); assert.ok(openAt(12, day('2026-12-27'))); assert.ok(openAt(12, day('2026-12-21')));
// it stands on the lane that is paved and lit for it
assert.deepEqual(LANES.find(l => l.id === 'tongin').line, LINE);
/** metres from the middle of the lane (north +), and how far along */
function place(x, z) {
  let best = null, s = 0;
  for (let i = 1; i < LINE.length; i++) { const [ax, az] = LINE[i - 1], dx = LINE[i][0] - ax, dz = LINE[i][1] - az, l = Math.hypot(dx, dz), t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l / l)), px = x - ax - dx * t, pz = z - az - dz * t, r = Math.hypot(px, pz); if (!best || r < best.r) best = { r, s: s + l * t, o: (pz * dx - px * dz) / l > 0 ? r : -r, dir: [dx / l, dz / l], end: i === 1 && t === 0 || i === LINE.length - 1 && t === 1 }; s += l; }
  return best;
}
// the file: triangles, then 20 bytes a corner
const tri = d.idx.reduce((a, b) => a + b), n = d.n; assert.equal(raw.length, tri * 4 + n * 20); assert.ok(d.idx.every(k => k > 0 && k % 3 === 0)); assert.ok(tri / 3 < 110e3, 'weight ' + tri / 3); assert.ok(raw.length < 4.9e6);
const I = new Uint32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + tri * 4)); let most = 0; for (const i of I) if (i > most) most = i; assert.ok(most < n);
const at = raw.byteOffset + tri * 4, P = new Int16Array(raw.buffer.slice(at, at + n * 6)), A = new Uint8Array(raw.buffer.slice(at + n * 10, at + n * 14)), look = readFileSync(url('public/markets/tongin-look.js'), 'utf8');
const kinds = look.match(/const KIND = \[(.*?)\]/)[1].split(',').length; for (let i = 0; i < n; i++) assert.ok(A[i * 4] < kinds);
assert.match(readFileSync(url('scripts/markets/tongin/mesh.py'), 'utf8'), new RegExp(look.match(/const KIND = \[(.*?)\]/)[1].replace(/'/g, '').replace(/\s+/g, ' ') + ' = range'), 'the maker and the surface number the kinds alike');
// nothing at the height of a body in the middle of the lane
const ground = JSON.parse(readFileSync(url('scripts/markets/tongin/ground.json'))), G = (x, z) => ground.rows[Math.round(z - ground.z0)][Math.round(x - ground.x0)]; let low = 0;
for (let i = 0; i < n; i += 3) { const x = P[i * 3] * d.step + d.o[0], y = P[i * 3 + 1] * d.step + d.o[1], z = P[i * 3 + 2] * d.step + d.o[2], q = place(x, z), h = y - G(x, z); if (!q.end && h > .4 && h < 2 && Math.abs(q.o) < (A[i * 4] === 17 ? .7 : .9)) low++; }
assert.equal(low, 0, 'the middle is free (covers of the closed market reach further in)');
for (const [k, ...v] of d.solid) for (let i = 0; i < (k === 'box' ? 8 : 2); i += 2) { const q = place(v[i], v[i + 1]); assert.ok(q.end || Math.abs(q.o) > .8, 'solid in the way ' + v); }
// heaps
const cells = new Set(); for (const s of SHEETS) { const t = (await import(`../public/markets/sheets/${s}.js`)).default; assert.ok(Object.keys(t).length <= 20); for (const k in t) cells.add(k); assert.ok(statSync(url(`public/markets/sheets/${s}.webp`)).size < 4e5); }
assert.ok(d.goods.length > 700); for (const g of d.goods) { assert.ok(KINDS[g.n], 'no picture for ' + g.n); assert.ok(cells.has(KINDS[g.n][0]), g.n + ': ' + KINDS[g.n][0]); assert.ok(Math.abs(place(g.x, g.z).o) > .9); }
// people
const ids = new Set(d.people.map(p => p.id)); assert.equal(ids.size, d.people.length); assert.ok(d.people.length > 50); assert.ok(d.buyers.length > 20);
for (const p of d.people) { const q = place(p.x, p.z), o = Math.abs(q.o); assert.ok(WORK[p.trade], p.trade); assert.ok(o > 1.5 && o < 4, p.id + ' ' + o); assert.equal(q.o > 0, p.id[0] === 'n', p.id); assert.ok(Math.abs(place(p.x + Math.sin(p.yaw), p.z + Math.cos(p.yaw)).o) < o, p.id + ' looks into the lane'); assert.ok(Math.abs(p.y - G(p.x, p.z)) < .7); }
for (const b of d.buyers) { const o = Math.abs(place(b.x, b.z).o); assert.ok(o > 1 && o < 1.7, 'a customer stands before the counter'); assert.ok(Math.abs(place(b.x + Math.sin(b.yaw) * .5, b.z + Math.cos(b.yaw) * .5).o) > o, 'and looks at it'); }
console.log(`market-tongin: ${n} corners, ${tri / 3} triangles, ${d.goods.length} heaps, ${d.people.length} merchants, ${d.buyers.length} customers`);
