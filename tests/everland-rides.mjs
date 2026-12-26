// The rides of Everland and Caribbean Bay move without a jump, start and end at rest, pull no harder than riders can stand, stay above the ground, and
// match everland.bin. Shapes of the fixed models: tests/everland-attractions.mjs.
import assert from 'node:assert/strict';
import { readFileSync as read, readdirSync } from 'node:fs';
import { unpack } from '../public/rides/everland/unpack.js';
import { createPark } from '../public/rides/everland/park.js';
import { createBook } from '../public/rides/everland/heard.js';
import { RIDES, KINDS, partList } from '../public/rides/everland/list.js';
import { STAY, fare, opened } from '../public/rides/everland/hours.js';
import { spin } from '../public/rides/everland/turns.js';
import { FILES } from '../public/rides/ride-sound.js';
import { sit } from '../public/rides/visitors.js';
import { groundOf, heightAt, insideOf } from '../scripts/regional-landmarks/everland/kit.mjs';
import { QUARTER_SITES } from '../scripts/regional-landmarks/everland/park-buildings.mjs';
import { latLonToXZ } from '../scripts/lib/heritage-park-kit.mjs';

const raw = read('public/rides/everland/everland.bin'), file = unpack(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)), { head, pos, index, color } = file;
const park = createPark(file.ways, head.feet), book = createBook(park), { LENGTH, seats } = park, gap = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));

// ---- the file ----
assert.equal(file.end, raw.length, 'nothing left over'); assert.ok(raw.length < 800e3 && index.length / 3 < 20000, 'too heavy');
assert.deepEqual(head.parts.map(p => p.name), partList().map(p => p.name), 'run pack-rides.mjs again');
let last = 0; for (const p of head.parts) { assert.equal(p.verts[0], last); last = p.verts[1]; assert.ok(head.sites[p.at], p.name + ' has no place'); } assert.equal(last, head.n);
assert.ok(index.every(i => i < head.n)); assert.ok(color.some((v, i) => i % 4 === 3 && v === 0), 'bulbs');
for (const [id, [lat, lon]] of Object.entries(head.sites)) if (id !== 'everland') { const { hero } = JSON.parse(read(`scripts/regional-landmarks/bespoke/${id}.json`, 'utf8')); assert.ok(Math.abs(hero.lat - lat) + Math.abs(hero.lon - lon) < 2e-6, id + ' has moved'); }

// ---- motion ----
const H = .05, HARD = { xtrain: 6, texpress: 6, racing: 3.8, boatstorm: 4.6 }; // hardest pull in g beside the weight; 3.5 for all others
for (const kind of KINDS) {
  const T = LENGTH[kind], n = seats[kind].length, spots = [0, n >> 1, n - 1], at = park.at[kind], pads = at !== 'everland' && JSON.parse(read(`scripts/regional-landmarks/bespoke/${at}.json`, 'utf8')).pads, g = pads ? null : groundOf(...head.sites[at]); // levelled ground is not in the survey
  assert.ok(T > 8 && T < 260, `${kind} takes ${T} s`); assert.ok(n > 0);
  for (const i of spots) {
    const a = park.seat(kind, i, 0), b = park.seat(kind, i, T); assert.ok(gap(park.seat(kind, i, -9).p, a.p) < 1e-9 && gap(park.seat(kind, i, T + 9).p, b.p) < 1e-9, kind + ' rests between runs');
    if (!park.isWay(kind) || ['xtrain', 'texpress', 'racing', 'train', 'boatriver'].includes(kind.split('#')[0])) assert.ok(gap(a.p, b.p) < .06, `${kind} ends ${gap(a.p, b.p).toFixed(2)} m from where it began`);
    let p0 = a.p, v0 = [0, 0, 0], q0 = a.q;
    for (let t = H; t <= T; t += H) {
      const { p, q } = park.seat(kind, i, t), v = p.map((x, k) => (x - p0[k]) / H), pull = gap(v, v0) / H / 9.81;
      assert.ok(Math.abs(Math.hypot(...q) - 1) < 1e-6 && pull < (HARD[kind.split('#')[0]] || 3.5), `${kind} seat ${i} at ${t.toFixed(2)} s: ${pull.toFixed(1)} g`);
      assert.ok(Math.abs(q.reduce((s, x, k) => s + x * q0[k], 0)) > .9, `${kind} at ${t.toFixed(2)} s turns too fast`); assert.ok(Math.hypot(...v) < 32);
      let floor; try { floor = g(p[0], p[2]); } catch {} if (floor != null) assert.ok(p[1] > floor, `${kind} seat ${i} at ${t.toFixed(1)} s is ${(floor - p[1]).toFixed(1)} m under the ground`);
      p0 = p; v0 = v; q0 = q;
    }
  }
}
// Riders sit upright while people get on, and nobody sits in somebody else's lap.
for (const kind of KINDS) {
  const all = seats[kind].map((_, i) => park.seat(kind, i, 0)); for (const { q } of all) assert.ok(spin(q, [0, 1, 0])[1] > .6, kind + ' tips people out');
  for (let i = 0; i < all.length; i++) for (let j = 0; j < i; j++) assert.ok(gap(all[i].p, all[j].p) > .36, `${kind}: seats ${j} and ${i} are ${gap(all[i].p, all[j].p).toFixed(2)} m apart`);
}
// Known figures: riders of the Frisbee, the Breakdance, the Top Scan and the Top Spin; two loops and a double corkscrew.
assert.deepEqual(['hurricane', 'rodeo', 'twist', 'topspin'].map(k => seats[k].length), [40, 48, 30, 38]);
{ let over = 0, was = 1; for (let t = 0; t < LENGTH.xtrain; t += .05) { const up = spin(park.seat('xtrain', 0, t).q, [0, 1, 0])[1]; if (up < 0 && was >= 0) over++; was = up; } assert.equal(over, 4, 'four times upside down'); }
// The racing coaster goes round forwards and comes back the same way backwards.
{ const T = LENGTH.racing, ahead = t => { const { p, q } = park.seat('racing', 0, t), b = park.seat('racing', 0, t + .1).p, f = spin(q, [0, 0, 1]); return b.reduce((s, v, i) => s + (v - p[i]) * f[i], 0); }; assert.ok(ahead(T * .25) > .2 && ahead(T * .75) < -.2); }

// ---- no ride goes through a house, and nobody has to get on inside one ----
{
  const spot = (lat, lon) => { const [x, z] = latLonToXZ(lat, lon); return [x, heightAt(x, z), z]; };
  const houses = QUARTER_SITES.flatMap(q => { const s = q.site(), [x, y, z] = spot(s.lat, s.lon); return s.coll.map(c => ({ id: s.id, top: y + c.h, P: c.pts.map(p => [p[0] + x, p[1] + z]) })); });
  for (const kind of KINDS) { const [x, y, z] = spot(...head.sites[park.at[kind]]); for (let t = 0; t < LENGTH[kind]; t += .25) { const { p } = park.seat(kind, 0, t), hit = houses.find(h => p[1] + y < h.top + 1 && insideOf(h.P, p[0] + x, p[2] + z)); assert.ok(!hit, `${kind} runs through ${hit?.id} at ${t} s`); } }
  for (const r of RIDES) { const [x, , z] = spot(...head.sites[park.at[r.kinds[0]]]), [a, b] = park.gate[r.name]; assert.ok(!houses.some(h => insideOf(h.P, a + x, b + z)), r.name + ': the way in is inside a house'); }
}

// ---- the day ----
for (const kind of KINDS) { const D = LENGTH[kind] + STAY; for (let t = 0; t < 2 * D; t += 7.3) { const s = park.stage(kind, 1.7e9 + t), u = park.stage(kind, 1.7e9 + t + D); assert.ok(s.on === u.on && Math.abs(s.t - u.t) < 1e-3 && s.left > 0 && s.left <= D); } }
// Boats of one ride never stand in the same place while people get on.
for (const r of RIDES) for (let t = 0; r.kinds.length > 1 && !r.name.startsWith('콜럼버스') && t < LENGTH[r.kinds[0]] + STAY; t += .5) assert.ok(r.kinds.filter(k => !park.stage(k, t).on).length < 2, r.name + ': two at the landing');
assert.ok(opened(10) && opened(21.9) && !opened(22) && !opened(9.9)); assert.deepEqual([fare(30, 11), fare(9, 11), fare(70, 11), fare(30, 16)], [52000, 42000, 42000, 29000]);

// ---- what is heard ----
for (const kind of KINDS) {
  const ev = book.events(kind); assert.ok(ev.length > 2 && ev.every((e, i) => !i || e.t >= ev[i - 1].t)); for (const e of ev) assert.ok(FILES.some(f => f === e.name || f.startsWith(e.name + '_')) || e.name === 'splash', e.name);
  for (let t = -1; t < LENGTH[kind] + 1; t += 1.3) { const m = book.moving(kind, t); assert.ok(Object.values(m).every(Number.isFinite) && m.work >= 0 && m.work <= 1 && m.rate > .3 && m.rate < 2, kind + ' at ' + t); }
}
assert.ok(book.events('texpress').some(e => e.name === 'fall'), 'they scream on the first drop'); assert.ok(book.events('boatfall').some(e => e.name === 'splash'), 'the boat splashes');
// A rider on a loop is turned with the seat: hips on it, head towards the seat's own up.
{ const s = park.seat('xtrain', 0, 84), q = {}; sit(q, { p: { x: s.p[0], y: s.p[1], z: s.p[2] }, q: { x: s.q[0], y: s.q[1], z: s.q[2], w: s.q[3] } }, 0, null); assert.ok(Math.abs(gap([q.x, q.y, q.z], s.p) - .46) < .01 && Math.abs(Math.hypot(...q.tip) - 1) < 1e-6, 'sits askew'); }

// ---- words ----
const en = JSON.parse(read('public/i18n/en.json')), said = readdirSync('public/rides/everland').filter(f => f.endsWith('.js')).flatMap(f => [...read('public/rides/everland/' + f, 'utf8').matchAll(/'([^'\n]*[가-힣][^'\n]*)'/g)].map(m => m[1])).filter(s => !['남자', '여자'].includes(s));
assert.ok(said.length > 25); for (const s of said) assert.ok(en[s] && !/[가-힣]/.test(en[s]), 'English for ' + s);
console.log('[PASS] everland-rides', RIDES.length, 'rides,', KINDS.reduce((s, k) => s + seats[k].length, 0), 'seats,', index.length / 3, 'triangles,', raw.length, 'bytes');
