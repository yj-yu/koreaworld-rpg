// Who moves on a beach: guests, swimmers, surfers on the waves of the shader, gulls, the loudspeaker and the player's own ride. Rules only, no browser
import assert from 'node:assert/strict';
import { SURFED, surfSpot, rolesOf, stretches } from '../public/beaches/plan.js';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { shapes } from '../public/visit/rig.js';
import { fly, resting } from '../public/beaches/actors/gulls.js';
import { inWater, onSand } from '../public/beaches/actors/seats.js';
import { createSurfer, lineUp, onWave, poseSurfer } from '../public/beaches/actors/surfers.js';
import { createAnnouncer } from '../public/beaches/announce.js';
import { createBoardRide } from '../public/beaches/board-ride.js';
import { share } from '../public/beaches/guests.js';
import { look } from '../public/beaches/now.js';
import { frame, read } from '../public/beaches/places.js';
import { createRental } from '../public/beaches/rental.js';
import { interruptVisitors } from '../public/lib/visitor.js';
import { DECK } from '../public/beaches/shapes/guard.js';
import { BEAT, crestAt, phase } from '../public/beaches/waves.js';
import { bonesOf, draw } from '../public/beaches/visit.js';

const list = read(JSON.parse(readFileSync(new URL('../public/data/country/beaches.json', import.meta.url), 'utf8')));
const by = id => list.find(b => b.id === id);
const at = (id, when, weather = 'clear') => {
  const b = by(id);
  const [x, z] = b.L[b.L.length >> 1];
  b.place = { lat: 37.5665 - z / 110950, lon: 126.978 + x / 88237.38 };
  return look(b, Date.parse(when + ':00+09:00'), weather, { windSpeedMs: 4 });
};
const sand = (id, when, weather) => onSand(by(id), by(id).long / 2, at(id, when, weather), () => 60);

// ---- people ----

const full = sand('sampo', '2026-08-01T14:30');
assert(full.length > 60, `${full.length} on the fullest day`);
assert(full.filter(q => q.guard).every(q => q.up > DECK) && full.some(q => q.guard));
assert.equal(new Set(full.map(q => q.id)).size, full.length, 'nobody twice');
assert(sand('sampo', '2026-08-01T18:30').every(q => !q.guard), 'the lifeguards go home at six');
assert(sand('sampo', '2026-12-27T14:30').length < full.length / 8 && sand('sampo', '2026-12-27T03:30').length === 0);
assert(sand('sampo', '2026-08-01T14:30', 'storm').length < 6);
assert(sand('jeongdongjin', '2027-01-01T07:25').length > 20 && sand('jeongdongjin', '2027-01-01T10:25').length < 15, 'the first sunrise');
assert(sand('kkotji', '2027-01-01T07:25').length < 12, 'the west coast sleeps');

const swim = (id, when, w) => inWater(by(id), 700, at(id, when, w), 26).length;
assert(swim('sampo', '2026-08-01T14:30') > 20 && swim('sampo', '2026-08-01T18:05') === 0 && swim('sampo', '2026-12-27T14:30') === 0);
for (const q of inWater(by('songjiho'), surfSpot(by('songjiho')), at('songjiho', '2026-08-01T14:30'), 26)) assert(Math.abs(q.s - surfSpot(by('songjiho'))) >= SURFED, 'bathers among the surfers');
assert.equal(swim('sampo', '2026-08-01T14:30', 'storm'), 0, 'nobody under a red flag');
for (const q of inWater(by('sampo'), 700, at('sampo', '2026-08-01T14:30'), 26)) assert(q.d >= 4 && q.d <= 34, 'inside the buoys');
{
  const seats = Array.from({ length: 30 }, (_, i) => ({ id: i, x: i * 3, z: 0 }));
  const { real, stiff } = share(seats, 0, 0, 10);
  assert(real.size === 10 && stiff.length === 20 && stiff.every(q => !real.has(q)));
  assert([...share(seats, 0, 0, 30).real].every(q => q.x < 36), 'only near ones are real people');
}

// ---- surfers ----

const water = { surge: .8, seconds: 0, beatAt() { return this.seconds * BEAT; } };
const modes = new Set();
let ridden = 0;
for (let seed = 1; seed < 9; seed++) {
  const u = createSurfer(seed, 200);
  let last = null;
  for (let k = 0; k < 30 * 600; k++) {
    water.seconds = k / 30 + seed;
    const before = [u.s, u.d, u.mode];
    u.step(1 / 30, water);
    modes.add(u.mode);
    assert(Number.isFinite(u.s + u.d) && u.d > 3 && u.d < 110, `${u.mode} at ${u.d}`);
    if (k && before[2] === u.mode) assert(Math.hypot(u.s - before[0], u.d - before[1]) < .3, `${u.mode}: a jump of ${Math.hypot(u.s - before[0], u.d - before[1]).toFixed(2)} m`);
    if (u.mode === 'ride' && u.t > 1.5) {
      const s = phase(water.beatAt(), u.d) - u.n;
      assert(s < .05 && s > -.35, `on the face of the wave, not ${s.toFixed(2)} from its crest`);
      ridden++;
    }
    last = u;
  }
  assert(last.rides > 2, `${last.rides} rides in ten minutes`);
}
for (const m of ['sit', 'paddle', 'ride', 'fall', 'out']) assert(modes.has(m), m);
assert(ridden > 1000);
assert(lineUp(.2) < lineUp(1) && lineUp(1) <= 80);
{
  let d = 40;
  for (let k = 0; k < 20; k++) d = onWave(7, 6, d);
  assert(Math.abs(d - crestAt(6 + .045, 7)) < .01, 'the search along the wave ends on it');
}
{ // all poses are written, and hidden bones stay hidden
  const seen = new Map();
  const R = { put: (b, ...v) => seen.set(b, v), body: (b, ...v) => seen.set(b, v), limb: (b, ...v) => seen.set(b, v), hide(b, n = 1) { for (let i = 0; i < n; i++) seen.set(b + i, null); } };
  for (const mode of modes) {
    seen.clear();
    poseSurfer(R, 12, { mode, t: .7, way: 1 }, { x: 1, y: 0, z: 2 }, 1, 3);
    assert.equal(seen.size, 6, mode);
    for (const v of seen.values()) assert(!v || v.every(Number.isFinite), mode);
  }
}

// ---- the player's ride ----

function play(press, lean) {
  const r = createBoardRide(100, 6);
  const events = [];
  for (let k = 0; k < 30 * 240 && !events.includes('beach'); k++) {
    water.seconds = k / 30;
    if (press(r)) r.press(water);
    const e = r.step(1 / 30, lean(r), water);
    if (e) events.push(e);
    assert(Number.isFinite(r.d + r.s + r.bend) && r.d > -1 && r.d < 110);
  }
  return { r, events };
}
{
  const good = play(r => r.mode === 'wait' && r.wait(water) > 2 && r.wait(water) < 4 || r.mode === 'lift' && r.t > .3, r => (Math.abs(r.bend) > .15 ? -Math.sign(r.bend) : 0));
  assert(good.events.includes('line') && good.events.includes('lift') && good.events.includes('beach'), 'balanced all the way in: ' + good.events);
  assert(good.r.best > 15, `${good.r.best.toFixed(0)} m`);
  assert(play(r => r.mode === 'wait' && r.wait(water) > 2 && r.wait(water) < 4 || r.mode === 'lift' && r.t > .3, () => 1).events.includes('fall'), 'leaning one way all the time ends in the water');
  assert(play(r => r.mode === 'wait' && r.wait(water) > 5.8, () => 0).events.includes('early'));
  assert(play(r => r.mode === 'wait' && r.wait(water) < .8, () => 0).events.includes('missed'));
  assert(play(r => r.mode === 'wait' && r.wait(water) > 2 && r.wait(water) < 4, () => 0).events.includes('fall'), 'too slow to stand up');
  const r = createBoardRide(100, 40);
  r.home();
  let e = '';
  for (let k = 0; k < 3000 && e !== 'ashore'; k++) e = r.step(1 / 30, 0, water);
  assert.equal(e, 'ashore', 'one can always go back');
}

// An offered E-key launch belongs to the current visitor, day and shore.
{
  function rentalAt(b) {
    const [x, z] = b.L[b.L.length >> 1];
    b.place = { lat: 37.5665 - z / 110950, lon: 126.978 + x / 88237.38 };
    const at = surfSpot(b);
    let edge = 0;
    const place = (s, d) => {
      const f = frame(b, s);
      return { x: f.x + f.nx * (edge + d), z: f.z + f.nz * (edge + d), sea: Math.atan2(-f.nx, -f.nz) };
    };
    let ms = Date.parse('2026-08-01T14:30:00+09:00'), id = 'first';
    const date = () => new Date(ms + 324e5);
    let record = { board: date().toISOString().slice(0, 10) };
    let sky = look(b, ms, 'clear', { windSpeedMs: 4 });
    const pos = { ...place(at, 2), y: 0, set(x, y, z) { Object.assign(this, { x, y, z }); } };
    const g = { st: { pos, mode: 'walk', yaw: 0, tpFrom: null }, npc: () => ({ life: { n: { uuid: id } } }) };
    const K = {
      G: () => g, get kept() { return record; }, kst: date,
      onFoot: () => g.st.mode === 'walk' && !g.st.metro && !g.st.seat,
      ground: () => 0, L: v => v, save() {}, say() {}, reward() {},
    };
    const water = { dry: false, gap: 0, surge: .6, beatAt: () => 0 };
    const rental = createRental({
      K, b, env: { H: () => 0 }, place, piece: () => null,
      water, now: () => sky, board() {}, hide() {},
    });
    function offer() {
      const out = [];
      rental.near(pos.x, pos.z, out);
      return out.find(q => q.label === '보드에 엎드려 나가기');
    }
    const storm = () => { sky = look(b, ms, 'storm', { windSpeedMs: 14 }); };
    const midnight = () => { ms = Date.parse('2026-08-02T14:30:00+09:00'); sky = look(b, ms, 'clear', { windSpeedMs: 4 }); };
    const dark = () => { ms = Date.parse('2026-08-01T23:00:00+09:00'); sky = look(b, ms, 'clear', { windSpeedMs: 4 }); };
    const move = () => { pos.x += 1000; };
    const smallMove = () => { pos.x += .2; };
    const groundChanged = () => { edge += 15; };
    const renew = () => { midnight(); record = { board: date().toISOString().slice(0, 10) }; };
    const teleport = () => { g.st.tpFrom = { x: pos.x, z: pos.z }; };
    const switchBody = () => { id = 'second'; record = { board: date().toISOString().slice(0, 10) }; };
    const expire = () => { record = {}; };
    const interrupt = () => interruptVisitors(g.st);
    const dry = () => { water.dry = true; };
    const dispose = () => rental.dispose();
    return { rental, offer, g, storm, midnight, renew, dark, move, smallMove, groundChanged, teleport, switchBody, expire, interrupt, dry, dispose };
  }
  let count = 0;
  for (const b of list.filter(b => Array.from({ length: stretches(b) }, (_, i) => rolesOf(b, i)).some(w => w.rack))) {
    const good = rentalAt(b);
    const valid = good.offer();
    assert(valid, b.id + ' eligible board launch');
    good.smallMove();
    valid.run();
    assert(good.rental.ride && good.g.st.seat, b.id + ' normal hired board can launch');
    good.dispose();
    for (const why of ['storm', 'midnight', 'renew', 'dark', 'move', 'groundChanged', 'teleport', 'switchBody', 'expire', 'interrupt', 'dry', 'dispose']) {
      const held = rentalAt(b);
      const offer = held.offer();
      assert(offer, b.id + ' initial eligible launch');
      held[why]();
      offer.run();
      assert(!held.rental.ride && !held.g.st.seat, b.id + ': stale launch after ' + why);
      // A fresh offer must still work for a changed body or a new visit,
      // provided the current receipt and local conditions permit it.
      if (['renew', 'teleport', 'switchBody', 'interrupt'].includes(why)) {
        const fresh = held.offer();
        assert(fresh, b.id + ': new eligible offer after ' + why);
        fresh.run();
        assert(held.rental.ride && held.g.st.seat, b.id + ': new launch after ' + why);
      }
      if (why === 'dispose') assert(!held.offer(), b.id + ': disposed visit stays inactive');
      held.dispose();
      count++;
    }
  }
  assert(count >= 72);
  console.log('board launch:', count, 'stale actual shore offers blocked');
}

// ---- gulls ----

{
  const flock = resting(12, 5);
  const rest = { x: 0, y: 1, z: 0 };
  const run = (q, walker, danger, s) => { for (let k = 0; k < s * 30; k++) fly(q, 1 / 30, k / 30, rest, walker, danger); return q; };
  const calm = run({ ...flock[0] }, null, 50, 5);
  assert(Math.hypot(calm.x, calm.z) < .1 && Math.abs(calm.y - 1.16) < .05, 'at rest on its feet');
  assert(run({ ...flock[1] }, null, 3, 5).y > 3, 'up when somebody comes close');
  const host = { x: 30, y: 1, z: 5 };
  const fed = run({ ...flock[2] }, host, 50, 12);
  assert(Math.hypot(fed.x - 30, fed.z - 5) < 9 && fed.y > 2 && fed.y < 8, 'over the one with the snacks');
}

// ---- the loudspeaker ----

{
  const say = createAnnouncer();
  const heard = [];
  for (let h = 8.9; h < 18.3; h += .01) {
    const swim = h >= 9 && h < 18;
    const line = say({ swim, closing: swim ? 18 - h : null, to: 18 }, h > 13 && h < 14 ? 'red' : 'green');
    if (line) heard.push(line.text);
  }
  assert.equal(heard.length, 4, heard.join('\n'));
  assert(createAnnouncer()({ swim: true, closing: 5, to: 18 }, 'red') === null, 'who arrives hears nothing at once');
  const en = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8'));
  for (const t of heard) assert(en[t], 'no English for ' + t);
}

// ---- the mesh ----

for (const n of [{ swim: 26, sit: 16, stand: 14, surf: 8, gulls: 12 }, { swim: 14, sit: 9, stand: 8, surf: 5, gulls: 7 }]) {
  const T = shapes(THREE);
  const bone = bonesOf(n);
  for (const _ of draw(T, n, bone, { warm: true, wear: { mm: 3, long: true } }));
  assert(T.triangles < (n.swim > 20 ? 14000 : 8000), `${T.triangles} triangles`);
  const g = T.finish(false);
  const used = new Set();
  for (let i = 0; i < g.attributes.skinIndex.count; i++) used.add(g.attributes.skinIndex.getX(i));
  assert.equal(used.size, bone.count, 'every bone has a shape');
  console.log(`beach life OK: ${T.triangles} triangles, ${bone.count} parts`);
}
