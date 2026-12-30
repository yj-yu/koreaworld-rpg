// Pitches and tracks outside Seoul: tags, sizes by the rules of the sports, how rings become courts, shapes on level and rough ground, the store
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { TILE, decodeTile } from '../public/grounds/format.js';
import * as theme from '../public/grounds/pitches/theme.js';
import { KINDS, SURFACES, decodePitch, encodePitch } from '../public/grounds/pitches/format.js';
import { ARROW, COURTS, LANE, LAPS, STANDARD, baseOf, goalOf, lapOf, moundOf } from '../public/grounds/pitches/sizes.js';
import { COURT_MARKS, NETS } from '../public/grounds/pitches/marks/courts.js';
import { FIELD_MARKS } from '../public/grounds/pitches/marks/fields.js';
import { courtsOf, tiles } from '../public/grounds/pitches/parts.js';
import { createTaken, outlineOf } from '../public/grounds/pitches/taken.js';
import { ballpark } from '../scripts/lib/grounds/pitches/ballpark.mjs';
import { layCourts, layField } from '../scripts/lib/grounds/pitches/fit.mjs';
import { guess } from '../scripts/lib/grounds/pitches/guess.mjs';
import { lapFrom } from '../scripts/lib/grounds/pitches/lap.mjs';
import { settle, shareOn } from '../scripts/lib/grounds/pitches/overlap.mjs';
import { sportsOf, surfaceOf } from '../scripts/lib/grounds/pitches/sport.mjs';
import { trim } from '../scripts/lib/grounds/pitches/trim.mjs';
import { inside } from '../scripts/lib/grounds/shapes.mjs';
import { checkSite, outward, testEnv } from './lib/countryside.mjs';

const close = (a, b, e, text = '') => assert(Math.abs(a - b) <= e, `${text}: ${a} is not ${b}`);

// ---- tags ----
assert.deepEqual(sportsOf({ sport: 'soccer;footsal' }), ['soccer', 'futsal']);
assert.deepEqual(['족구', 'Gateball', 'skateboard;bmx', 'equestrian', 'ski_jumping', undefined].map(sport => sportsOf({ sport })[0]), ['jokgu', 'gateball', 'skate', 'plain', 'other', 'none']);
assert.deepEqual(['artificial_turf', 'grass', 'snad', 'ground', '우레탄', 'asphalt', 'recreation_grass', undefined].map(surface => surfaceOf({ surface })), ['turf', 'grass', 'sand', 'dirt', 'urethane', 'hard', null, null]);

// ---- rules of the sports ----
close(lapOf(STANDARD.straight, STANDARD.radius), 400, .01, 'World Athletics: 400 m along the first lane');
assert.deepEqual([goalOf('soccer', 105)[0], goalOf('futsal', 40)[0], goalOf('hockey', 91.4)[0]], [7.32, 3, 3.66]);
assert.deepEqual([baseOf(100), moundOf(27.43)], [27.43, 18.44]);
assert.deepEqual([ARROW(165), ARROW(100), ARROW(20)], [145, 70, 0]);
const extent = marks => [0, 1].map(k => Math.max(...marks.flatMap(m => m.points.map(p => Math.abs(p[k]))) ) * 2);
for (const [kind, c] of Object.entries(COURTS)) {
  const [long, wide] = extent(COURT_MARKS[kind](c.long, c.wide, false));
  const out = kind === 'gateball' ? 2 : 0;
  close(long, c.long + out, 1e-6, kind);
  close(wide, c.wide + out, 1e-6, kind);
}
for (const [kind, make] of Object.entries(FIELD_MARKS)) for (const [long, wide] of [[105, 68], [40, 20], [24, 14]]) {
  const e = extent(make(long, wide));
  assert(e[0] <= long + 1e-6 && e[1] <= wide + 1e-6, `${kind} ${long}: lines stay inside`);
}
assert.equal(NETS.tennis[1], .914);

// ---- rings become courts ----
const courts = (kind, long, wide) => {
  const l = layCourts(kind, { long, wide });
  return l && [l.cols * l.rows, l.turned];
};
assert.deepEqual(courts('tennis', 36.6, 18.3), [1, 0]);
assert.deepEqual(courts('tennis', 23.8, 11), [1, 0]);
assert.deepEqual(courts('tennis', 54, 36), [3, 1], 'three side by side');
assert.equal(courts('tennis', 16, 8), null, 'too small for a tennis court');
assert.deepEqual(courts('basketball', 28, 15), [1, 0]);
assert.equal(layCourts('basketball', { long: 16, wide: 15 }).courtLong, 14, 'half a court');
assert.deepEqual(courts('badminton', 16, 15), [2, 0]);
for (const kind of Object.keys(COURTS)) {
  for (let long = 10; long < 90; long += 7) {
    for (let wide = 6; wide <= long; wide += 5) {
      const l = layCourts(kind, { long, wide });
      if (!l) continue;
      const all = courtsOf({ kind, ...l });
      const [a, b] = l.turned ? [l.courtWide, l.courtLong] : [l.courtLong, l.courtWide];
      for (const [i, c] of all.entries()) {
        assert(Math.abs(c.u) + a / 2 <= l.long / 2 && Math.abs(c.v) + b / 2 <= l.wide / 2, `${kind} on ${long} x ${wide}`);
        for (const q of all.slice(i + 1)) assert(Math.abs(c.u - q.u) >= a - 1e-6 || Math.abs(c.v - q.v) >= b - 1e-6, `${kind} on ${long} x ${wide}: courts on each other`);
      }
    }
  }
}
const full = layField('soccer', { long: 112, wide: 74 });
assert.deepEqual([full.lineLong, full.lineWide], [105, 68]);
assert.equal(layField('soccer', { long: 12, wide: 8 }), null);

// ---- tracks: outer edge, inner edge, and what is no track ----
for (const lanes of [6, 8, 9]) {
  const wide = 2 * (36.5 + lanes * LANE);
  const t = lapFrom({ long: 84.39 + wide, wide });
  assert.deepEqual([t.lap, t.straight, t.radius, t.lanes], [400, 84.39, 36.5, lanes]);
}
assert.equal(lapFrom({ long: 157.4, wide: 73 }).inner, true, 'a line round the field');
for (const [long, wide] of [[88.7, 45.9], [121, 87], [66, 43], [130, 60]]) {
  const t = lapFrom({ long, wide });
  if (t.lap) close(lapOf(t.straight, t.radius), t.lap, .01, 'exact lap');
  assert(!t.lap || LAPS.some(l => l[0] === t.lap));
}
assert.equal(lapFrom({ long: 60, wide: 12 }), null);

// ---- ball parks ----
for (const turn of [.3, 2, 4.1, 5.6]) {
  const ring = [[0, 0], ...Array.from({ length: 9 }, (_, i) => turn - Math.PI / 4 + i * Math.PI / 16).map(a => [100 * Math.cos(a), 100 * Math.sin(a)])];
  const b = ballpark(ring);
  assert(Math.hypot(b.x, b.z) < 6 && Math.cos(b.axis - turn) > .99 && b.like > .9, `ball park turned by ${turn}`);
}

// ---- pitches without a sport ----
const box = (long, wide) => [[0, 0], [long, 0], [long, wide], [0, wide]];
const say = (long, wide, over = {}) => guess({ rect: { long, wide, fill: 1 }, points: box(long, wide), surface: null, school: 80, ...over });
assert.deepEqual([say(80, 50, { school: 5 }), say(105, 68), say(28, 15), say(36, 18), say(40, 20), say(60, 20)], ['yard', 'soccer', 'plain', 'tennis', 'futsal', 'plain'].map((k, i) => (i === 2 ? 'basketball' : k)));

// ---- trimming and overlaps ----
const wall = { blocked: x => x > 40 };
const cut = trim({ x: 0, z: 0, yaw: 0, long: 100, wide: 50 }, wall);
assert(cut.x + cut.long / 2 <= 40 && cut.long > 80 && cut.wide > 47, 'only the blocked side goes');
assert.equal(trim({ x: 0, z: 0, yaw: 0, long: 100, wide: 50 }, { blocked: () => true }), null);
const place = (id, kind, x, long, wide, over) => ({ id, kind, x, z: 0, yaw: 0, long, wide, lineLong: long - 8, lineWide: wide - 8, ...over });
const why = {};
const stay = settle([
  place('a', 'soccer', 0, 100, 60), place('b', 'soccer', 3, 98, 60), place('c', 'yard', 500, 90, 60, { estimated: true }), place('d', 'basketball', 535, 15, 15), place('e', 'plain', 900, 40, 40),
], (p, text) => { why[p.id] = text; });
assert.deepEqual(stay.map(p => p.id).sort().join(''), 'acde');
assert.equal(why.b, 'mapped twice');
assert(stay.find(p => p.id === 'd').raised && stay.find(p => p.id === 'c').kind === 'plain', 'a court in a yard is raised and takes its lines');
assert.equal(shareOn(place('x', 'plain', 0, 10, 10), place('y', 'plain', 5, 10, 10)), .5);

// ---- rows ----
const samples = {
  baseball: { radius: 100, long: 100, wide: 100 }, track: { straight: 84.4, radius: 36.5, lanes: 8, infield: 3, lap: 400, long: 177, wide: 92.6 }, sprint: { lanes: 4, long: 110, wide: 4.9 },
  archery: { long: 160, wide: 30, range: 145 }, skate: { long: 40, wide: 20 }, plain: { long: 60, wide: 45 },
};
const pitchFor = kind => {
  const size = samples[kind] || (COURTS[kind] ? layCourts(kind, { long: 40, wide: 38 }) : layField(kind, kind === 'soccer' || kind === 'hockey' || kind === 'yard' ? { long: 109, wide: 71 } : { long: 43, wide: 23 }));
  return { kind, x: 50000, z: 90000, yaw: 1.234, surface: 'urethane', variant: 1, fence: size.radius ? 0 : 15, lit: true, ...size };
};
for (const kind of KINDS) {
  const p = pitchFor(kind);
  const back = decodePitch([0, 0, ...encodePitch(p)], p.x, p.z);
  for (const k of Object.keys(p)) (typeof p[k] === 'number' ? close(back[k], p[k], .051, `${kind} ${k}`) : assert.equal(back[k], p[k], `${kind} ${k}`));
}

// ---- shapes ----
assert.deepEqual(tiles(70, 30).map(t => t.long), [35, 35]);
const grounds = {
  level: () => 12,
  slope: (x, z) => 40 + .06 * (x - 50000) - .04 * (z - 90000),
  rough: (x, z) => 20 + .8 * Math.sin(x / 9) * Math.cos(z / 11),
};
const most = {};
for (const [name, H] of Object.entries(grounds)) {
  const env = await testEnv({ H });
  for (const kind of KINDS) {
    for (const surface of SURFACES.slice(1)) {
      if (surface !== 'urethane' && name !== 'level') continue;
      const row = [0, 0, ...encodePitch({ ...pitchFor(kind), surface })];
      const item = theme.itemOf(row, 50000, 90000);
      for (const s of item.parts) {
        assert(Math.hypot(s.x - item.x, s.z - item.z) < item.r + s.r, `${s.k}: ${s.part} belongs to its pitch`);
        const built = checkSite(theme, s, env, { far: 450, near: 900, high: 15 });
        assert(built.tris[0] + built.tris[1] > 0, `${kind} ${s.part}: nothing there`);
        built.shapes.forEach(g => assert(outward(g) > .8, `${kind} ${s.part}`));
        if (['goal', 'net', 'hoop', 'fence', 'backstop', 'mast', 'ramp', 'target'].includes(s.part)) assert(built.solids.length, `${s.part} blocks the way`);
        most[s.part] = built.tris.map((n, i) => Math.max(n, most[s.part]?.[i] || 0));
      }
    }
  }
}

// lamps glow, and only of pitches that are lit
const night = theme.itemOf([0, 0, ...encodePitch(pitchFor('soccer'))], 50000, 90000).parts.filter(s => s.part === 'mast');
assert.equal(night.length, 4);
assert.equal(theme.itemOf([0, 0, ...encodePitch({ ...pitchFor('soccer'), lit: false })], 50000, 90000).parts.filter(s => s.part === 'mast').length, 0);

// ---- the store and the outlines for the yards that are guessed ----
const DIR = new URL('../public/data/grounds/', import.meta.url);
const get = async name => (name.endsWith('.json') ? JSON.parse(readFileSync(new URL(name, DIR))) : new Uint8Array(readFileSync(new URL(name, DIR))));
globalThis.fetch = async url => {
  const bytes = readFileSync(new URL(String(url).split('/').at(-1), DIR));
  return { ok: true, json: async () => JSON.parse(bytes), arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) };
};
const settled = () => new Promise(r => setTimeout(r, 30));
const file = readdirSync(DIR).filter(f => f.startsWith('pitches_')).sort()[200];
const [, gx, gz] = file.slice(0, -4).split('_').map(Number);
const [row] = decodeTile(await get(file));
const [x, z] = [gx * TILE + row[0] / 10, gz * TILE + row[1] / 10];
const store = theme.load();
for (let i = 0; i < 2; i++) {
  theme.sites(store, x, z, theme.R);
  await settled();
}
const [first, second] = [theme.sites(store, x, z, theme.R), theme.sites(store, x, z, theme.R)];
assert(first.length && first.every((s, i) => s === second[i]), 'the same objects every time');
assert.equal(new Set(first.map(s => s.k)).size, first.length, 'a key for each');
assert.deepEqual(theme.away(store), []);

const taken = createTaken({ get });
assert.equal(taken.inside(x - 50, z - 50, x + 50, z + 50), null, 'on its way');
await settled();
const rings = taken.inside(x - 50, z - 50, x + 50, z + 50);
const pairs = P => Array.from({ length: P.length / 2 }, (_, i) => [P[2 * i], P[2 * i + 1]]);
assert(rings.some(P => inside(x, z, pairs(P))), 'the pitch is taken');
const dead = createTaken({ get: async () => { throw new Error('offline'); } });
dead.inside(0, 0, 1, 1);
await settled();
assert.deepEqual(dead.inside(0, 0, 1, 1), [], 'without a connection nothing waits');
const wait = createTaken({ get }).round({ tx: Math.floor(x / 500), tz: Math.floor(z / 500) });
assert.equal(wait.next().value, 'wait');
await settled();
assert(wait.next().value.length > 0);
const fan = pairs(outlineOf(pitchFor('baseball')));
assert(inside(50000, 90000, fan) && fan.length === 8);
console.log('[OK] pitches and tracks; most triangles far, near by part:', JSON.stringify(most));
