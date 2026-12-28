// The people of the bathing beaches (public/beach): their figures and movements, and who is where at which hour, season and weather.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { shoreOf } from '../public/beach/line.js';
import { figure } from '../public/beach/figures.js';
import { guests, move, crowd } from '../public/beach/guests.js';
import { REGIONS } from '../public/beach/index.js';
import { BEACH_MOVES } from '../public/beach/moves.js';
import { GESTURES } from '../public/people/gestures.js';

// ---- 1. figures and movements
for (const kind of ['lounge', 'lie', 'sit', 'ring', 'swim', 'tread', 'wade', 'walk', 'guard', 'surf', 'sup']) for (const g of [0, 1]) { const m = figure(kind, g, 7); assert.ok(m.tris <= [260, 130][g] && m.P.every(Number.isFinite), `${kind} ${g} ${m.tris}`); }
for (const n of ['beach_lounge', 'beach_lie', 'beach_sit', 'beach_ring', 'beach_drift', 'beach_wade', 'beach_astride', 'beach_paddle']) assert.ok(BEACH_MOVES.includes(n) && GESTURES[n]);
assert.match(readFileSync('public/beach/index.js', 'utf8'), /import\('\.\/people\.js'\)/);
console.log('[PASS] 1. figures and movements');

// ---- 2. who is where, at Haeundae
const hae = (await REGIONS[0][5]()).SITES.find(b => b.id === 'haeundae'), shore = shoreOf(hae), noon = { hour: 14, open: true, duty: true, wild: false, weekend: true, month: 8 };
const kinds = l => l.reduce((o, g) => (o[g.kind] = (o[g.kind] || 0) + 1, o), {}), summer = guests(hae, shore, noon), k = kinds(summer);
for (const n of ['sit', 'lie', 'lounge', 'ring', 'wade', 'swim', 'tread', 'guard', 'walk']) assert.ok(k[n] > 0, `nobody does ${n}`); assert.equal(new Set(summer.map(g => g.id)).size, summer.length); assert.deepEqual(guests(hae, shore, noon), summer);
const inside = g => hae.swim.some(w => g.s >= w.a && g.s <= w.b && g.d <= w.out); for (const g of summer) if (/ring|swim|tread|wade/.test(g.kind)) assert.ok(g.d > 0 && inside(g), `${g.id} outside the rope`); else assert.ok(g.d < 0, `${g.id} in the water`);
for (const [what, change] of [['winter', { open: false, duty: false, month: 1 }], ['rain', { wild: true }], ['night', { duty: false, hour: 22 }]]) { const q = kinds(guests(hae, shore, { ...noon, ...change })); for (const n of ['lounge', 'lie', 'ring', 'swim', 'wade', 'tread', 'guard']) assert.ok(!q[n], `${n} in ${what}`); assert.ok(q.walk > 0, what); }
const early = crowd(hae, { ...noon, hour: 10 }).bath; assert.ok(early > 0 && early < crowd(hae, noon).bath && crowd(hae, { ...noon, weekend: false }).bath < crowd(hae, noon).bath);
const months = { ...hae, surf: [{ a: 900, b: 1050, months: [12, 1] }] }; assert.ok(kinds(guests(months, shore, { ...noon, open: false, duty: false, month: 1 })).surf > 0 && !kinds(guests(months, shore, noon)).surf);
// whoever moves keeps to their stretch, without a jump, facing the way they go
for (const g of summer.filter(g => g.v).slice(0, 40)) { let was = null; for (let t = 1e6; t < 1e6 + 700; t += .5) { const { x, z, yaw } = move(g, shore, t); if (was) { const dx = x - was[0], dz = z - was[1], d = Math.hypot(dx, dz); assert.ok(d < Math.abs(g.v) * .5 * 1.6 + .02, `${g.id} jumps ${d}`); if (d > .2 && was[2] === yaw) assert.ok(dx * Math.sin(yaw) + dz * Math.cos(yaw) > 0, `${g.id} walks backwards`); } was = [x, z, yaw]; } }
console.log('[PASS] 2. guests ' + JSON.stringify(k));
// ---- 3. a wide flat at low tide: dry to 35 m, then ever deeper water. Waders and swimmers go out after it, inside the rope, and come back
{ const { createTide, REACH } = await import('../public/beach/tide.js'); let edge = 35; const line = shore, list = guests(hae, line, noon).filter(g => g.d > 0), at0 = list.map(g => [g.x, g.z, g.d]);
  const out = (x, z) => { const [ax, az, ox, oz] = line.at(0, 0); let best = 1e9, d = 0; for (let s = 0; s < line.length; s += 8) { const [px, pz, nx, nz] = line.at(s, 0), q = (x - px) * nx + (z - pz) * nz, off = Math.hypot(x - px - nx * q, z - pz - nz * q); if (off < best) { best = off; d = q; } } return d; };
  const at = (x, z) => { const depth = Math.max(0, (out(x, z) - edge) / 25); return edge > 0 && depth < .6 ? { depth, dry: depth ? 0 : .5, sink: .02 } : null; };
  const few = list.filter((_, i) => i % 9 === 0), T = createTide(line); T.look(at); let there = 0;
  for (const g of few) if (T.place(g, at)) { there++; assert.ok(g.d > edge && g.d < REACH, `${g.id} ${g.d}`); if (g.kind === 'wade') assert.ok(g.lift < 0 && g.lift > -1, `${g.id} ${g.lift}`); else assert.ok(g.d < (g.top || 70), `${g.id} beyond the rope`); }
  assert.ok(there > few.length * .9, `${there} of ${few.length}`);
  edge = 150; T.look(at, 999); for (const g of few) assert.equal(T.place(g, at), g.kind === 'wade', 'dry as far as the rope: only waders');
  edge = 0; T.look(at, 999); for (const g of few) assert.ok(T.place(g, at)); for (const g of few) if (!g.v) { const [x, z, d] = at0[list.indexOf(g)]; assert.ok(Math.hypot(g.x - x, g.z - z) < .1 && Math.abs(g.d - d) < .1); }
  console.log('[PASS] 3. they follow the water'); }

// ---- 4. every piece of clothing exists for the body that wears it: a missing one leaves a person undrawn
const { beachWear } = await import('../public/beach/people.js'), look = await import('../public/avatar/look.js'), seen = new Set();
const PLACES = (await Promise.all(REGIONS.map(r => r[5]()))).flatMap(m => m.SITES);
for (const site of PLACES) for (const now of [noon, { ...noon, month: 1, open: false, duty: false }]) for (const g of guests(site, shoreOf(site), now)) {
  const { profile, opts } = beachWear(g, now.month)(look), o = opts.gear.outfit; for (const w of [...o.wear, o.shoes]) seen.add(`${w.split(' ')[0]}-${profile.body}`);
}
for (const n of seen) assert.ok(existsSync(`public/people-packs/${n}.kpl`), n + ' does not exist');
console.log('[PASS] 4. clothes ' + [...seen].sort().join(' '));
console.log('=== BEACH PEOPLE TESTS PASSED ===');
