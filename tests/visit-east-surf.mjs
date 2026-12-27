// Surfing at Jukdo beach in Yangyang: the day, the waves over the sand bed, the board on them, and the module itself in a world without a page.
import assert from 'node:assert/strict';
import { visit } from './helpers/east-world.mjs';
import { EAST } from '../public/visit/east/list.js';
import { PLACES } from '../public/visit/places.js';
import * as R from '../public/visit/east/surf/plan.js';

assert.equal(PLACES.filter(p => p.id === 'surf').length, 1); assert.equal(R.RENT, 30000, 'rental as listed');
{ const e = EAST.find(e => e[0] === 'surf'); assert.ok(Math.abs(e[1] - R.SITE.at[0]) < 1e-6 && Math.abs(e[2] - R.SITE.at[1]) < 1e-6); }
// ---- the day: open by day, shut in a storm, flat or too big by the height of the swell; summer is lower than winter
assert.equal(R.state(8.5, 1, false), 'closed'); assert.equal(R.state(18, 1, false), 'closed'); assert.equal(R.state(12, 1, true), 'closed'); assert.equal(R.state(12, .2, false), 'flat'); assert.equal(R.state(12, 2.5, false), 'big'); assert.equal(R.state(12, 1, false), 'on');
for (let d = 0; d < 30; d++) { const s = R.swell(6, d), w = R.swell(12, d); assert.ok(s > .3 && s < .8 && w > .9 && w < 1.6 && w > s, `${s} ${w}`); } assert.equal(R.swell(6, 3, 1.7), 1.7, 'the live height wins');
// ---- a wave: slower and higher as the water shoals, breaks where it is as high as 0.78 of the depth, bigger waves break further out
assert.ok(Math.abs(R.speed(160) - Math.sqrt(9.81 * 4)) < .01 && R.speed(40) < R.speed(160)); assert.ok(R.shoal(1, 60) > R.shoal(1, 160) && R.shoal(1, 160) <= 1.03);
{ const a = R.breakAt(.6), b = R.breakAt(1), c = R.breakAt(1.6); assert.ok(a < b && b < c && a > 15 && c < R.FAR - 30, `${a} ${b} ${c}`); assert.ok(Math.abs(R.shoal(1, b) / R.depth(b) - R.BREAK) < .05); }
// ---- the sea: a crest every period, each breaks once, peels from its peak, and is gone at the shore
{ const sea = R.createSea(1, 3), seen = new Map(); let most = 0;
  for (let i = 0; i < 20 * 300; i++) { sea.step(.05); most = Math.max(most, sea.waves.length); for (const w of sea.waves) { assert.ok(w.u <= w.was && w.u > 0 && Number.isFinite(w.u)); const r = seen.get(w.id) || { broke: 0 }; if (w.tb >= 0 && !r.broke) { r.broke = w.u; assert.ok(!sea.broken(w, w.peak + 60) || w.all, 'the break starts at the peak'); assert.ok(sea.broken(w, w.peak)); } seen.set(w.id, r); assert.ok(sea.high(w, 0) >= 0 && sea.high(w, 0) < 2.2); } assert.ok(sea.lift(40, 0) >= 0 && sea.lift(40, 0) < 3); }
  assert.ok(Math.abs(sea.count - 300 / R.PERIOD) <= 2, `${sea.count} crests`); assert.ok(most <= 7, `${most} at once`); const broke = [...seen.values()].filter(r => r.broke).map(r => r.broke); assert.ok(broke.length > 30 && Math.min(...broke) > 20 && Math.max(...broke) < 110, `${Math.min(...broke)} to ${Math.max(...broke)}`); }
// ---- the board: a rider who paddles out past the break, turns, paddles for a steep wave and stands up rides it to the beach
function bot(sea, s, o = {}) {
  const line = R.breakAt(sea.H * 1.3) + 4; let steer = 0, go = 0, up = false;
  if (s.mode === 'paddle') {
    if (!o.turned && s.u < line) { go = 1; steer = Math.cos(s.a) < 0 ? 1 : Math.sin(s.a) > .05 ? -1 : Math.sin(s.a) < -.05 ? 1 : 0; }
    else { o.turned = true; if (Math.cos(s.a) > -.98) steer = 1; else { const w = sea.next(s.u); go = o.lazy ? 0 : w && w.u - s.u < 9 && R.shoal(w.h, s.u) >= .62 * R.BREAK * R.depth(s.u) ? 1 : 0; } if (s.u < line - 25) o.turned = false; }
  } else if (s.mode === 'ride') { up = !o.prone; steer = s.stand >= 1 && s.ride.t < (o.hold ?? 5) ? (o.dir ?? 1) : 0; o.turned = false; }
  return [steer, go, up];
}
const session = (H, o = {}, secs = 600) => { const sea = R.createSea(H, 1), s = R.createSurfer(sea, 7, 0), notes = []; for (let i = 0; i < 20 * secs && s.mode !== 'out'; i++) { sea.step(.05); s.step(.05, ...bot(sea, s, o)); if (s.note) notes.push(s.note); assert.ok(Number.isFinite(s.u + s.v + s.a + s.sp) && s.u > 0 && s.u < R.FAR && Math.abs(s.v) <= R.WIDE); } return { s, notes }; };
for (const H of [.6, 1, 1.6]) {
  const { s, notes } = session(H); assert.equal(s.mode, 'out', `H ${H}: back on the beach`); assert.ok(notes.includes('caught') && notes.at(-1) === 'beach', notes.join(' ')); const r = s.last;
  assert.ok(r.stood > 8 && r.far > 40 && r.far < 260 && r.t > 10 && r.t < 60, JSON.stringify(r)); assert.ok(r.clean > 2, 'some of it on the open face'); assert.ok(r.far / r.t > 2.5 && r.far / r.t < 9, `${(r.far / r.t).toFixed(1)} m/s`);
}
// lying down the wave still carries one in, straight and slower along the shore; without paddling nothing is caught and the foam pushes one back
{ const a = session(1, { prone: true }).s.last, b = session(1).s.last; assert.equal(a.stood, 0); assert.ok(a.far < b.far, `${a.far} ${b.far}`); const { s, notes } = session(1, { lazy: true }, 240); assert.equal(s.rides, 0); assert.ok(!notes.includes('caught')); }
{ const sea = R.createSea(1.2, 2), s = R.createSurfer(sea, 30, 0); let pushed = 0; for (let i = 0; i < 20 * 60; i++) { sea.step(.05); const u = s.u; s.step(.05, 0, 0, false); if (s.note === 'washed') pushed++; assert.ok(s.u <= u + 1e-9, 'never carried out to sea'); } assert.ok(pushed >= 2, 'broken waves wash over one who sits inside the break'); }
// standing across the wave when the foam arrives ends in the water, and the rider gets back on the board
{ const { s, notes } = session(1.2, { hold: 99, dir: -1 }, 900), k = notes.indexOf('foam'); assert.ok(k >= 0 || notes.includes('beach'), notes.join(' ')); }
// A turns left of the way one looks: out to sea first, then round toward the shore
{ const sea = R.createSea(.5, 1), s = R.createSurfer(sea, 60, 0); for (let i = 0; i < 20; i++) s.step(.05, 1, 1); assert.ok(s.a > 0 && s.v < 0 && s.u > 60); }

// ---- the module: built, light, rented at the rack, paddled out, a wave ridden, and put away
const [, lat, lon, , load] = EAST.find(e => e[0] === 'surf'), w = await visit('surf', load, lat, lon, {}), [bx, bz] = w.K.xz(lat, lon); w.go(bx, bz).set(2026, 10, 10, 13).run(10);
assert.ok(w.mesh(), 'built'); const tri = [...w.shown].reduce((n, o) => n + (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3, 0), mb = [...w.shown].reduce((n, o) => n + Object.values(o.geometry.attributes).reduce((a, b) => a + b.array.byteLength, 0) + (o.geometry.index?.array.byteLength || 0), 0) / 1e6;
assert.equal(w.shown.size, 1, 'one mesh'); assert.ok(tri <= 9000, `${tri} triangles`); assert.ok(mb <= 1, `${mb} MB`);
const F = w.P.F, sea = w.P.sea; assert.ok(sea && sea.H > .3 && sea.H < 2.2); assert.equal(w.G.coverAt(...w.P.world(30, 0)), 3, 'the sea is where the waves run'); assert.notEqual(w.G.coverAt(...w.P.world(-8, 0)), 3, 'and the beach behind the waterline');
{ const [u, v] = w.P.uv(...w.P.world(37, -12)); assert.ok(Math.abs(u - 37) < 1e-6 && Math.abs(v + 12) < 1e-6); assert.notEqual(w.G.coverAt(w.P.spot.x, w.P.spot.z), 3, 'the rack stands on land'); }
w.go(w.P.spot.x + 1, w.P.spot.z); assert.ok(w.offers().some(o => o.icon === '🎫')); w.P.enter(); assert.equal(w.P.me, null, 'no board, no surfing'); assert.ok(/빌리세요/.test(w.said.at(-1)));
await w.P.rent(); assert.equal(w.won, 1e6 - 30000); assert.ok(!w.offers().some(o => o.icon === '🎫')); w.go(...w.P.world(-3, 0)); assert.ok(w.offers().some(o => o.icon === '🌊'), 'the sea is offered at the waterline');
w.P.enter(); const m = w.P.me; assert.ok(m && w.G.st.seat, 'on the board'); assert.ok(!w.offers().length);
const o = {}, play = secs => { for (let t = 0; t < secs && w.G.st.seat && m.mode !== 'ride'; t += .05) { const [steer, go] = bot(w.P.sea, m, o); w.G.keys = new Set([...(steer > 0 ? ['KeyA'] : steer < 0 ? ['KeyD'] : []), ...(go ? ['KeyW'] : [])]); w.G.st.seat(.05); w.run(.05); } };
play(400); assert.equal(m.mode, 'ride', 'caught a wave'); assert.ok(/잡았습니다/.test(w.said.join(' '))); assert.equal(w.G.coverAt(w.pos.x, w.pos.z), 3, 'out on the sea');
w.G.keys = new Set(['KeyW']); for (let t = 0; t < 90 && w.G.st.seat; t += .05) { w.G.st.seat(.05); w.run(.05); } w.G.keys = new Set();
assert.equal(w.G.st.seat, null, 'the ride ends on the beach'); assert.equal(w.P.me, null); assert.ok(m.last.stood > 3, 'stood up'); assert.ok(/서서 탔습니다|일어서서 파도를 탔습니다/.test(w.said.join(' ')), w.said.slice(-3).join(' | ')); assert.ok(/물가로 나왔습니다/.test(w.said.at(-1)));
assert.ok(w.P.uv(w.pos.x, w.pos.z)[0] < 6, 'set down at the waterline'); assert.ok(w.mesh().skeleton.boneMatrices.every(Number.isFinite), 'bones');
// a jump on the map lets go of the board; nothing is rented in the evening
w.go(...w.P.world(-3, 0)); w.P.enter(); assert.ok(w.P.me); const far = w.pos.x + 900; w.G.st.pos.x = far; w.G.st.seat?.(.05); assert.equal(w.P.me, null); assert.equal(w.G.st.pos.x, far);
w.K.kept.rent = null; w.set(2026, 10, 10, 20).run(1); await w.P.rent(); assert.ok(/빌려주지 않습니다/.test(w.said.at(-1))); assert.equal(w.won, 1e6 - 30000);
w.go(w.pos.x + 3000, w.pos.z).run(1); assert.equal(w.shown.size, 0, 'put away'); w.P.dispose();
console.log('visit-east-surf ok:', tri, 'triangles');
