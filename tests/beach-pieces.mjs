// What stands on the beaches: every piece is built on real beaches of the map in summer and winter, stays on the sand, in its circle and in the budget
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sculpt } from '../public/nature/kit.js';
import { classAt } from '../scripts/lib/beaches/cover.mjs';
import { across } from '../public/beaches/ground.js';
import { look } from '../public/beaches/now.js';
import * as places from '../public/beaches/places.js';
import { middleOf, piecesOf, rolesOf, shadesOf, stretches } from '../public/beaches/plan.js';
import { onSand } from '../public/beaches/actors/seats.js';
import * as shades from '../public/beaches/shades.js';
import { standing } from '../public/beaches/stands.js';
import * as theme from '../public/beaches/theme.js';
import { buildSite, testEnv } from './lib/countryside.mjs';

const WATER = 3;
const GRASS = 2;
/** The ground as the game draws it, from the 40 m map: sea is water, bare ground sand; it rises from the water */
const cover = (x, z) => ({ 100: WATER, 13: WATER, 12: 8 }[classAt(x, z)] ?? GRASS);
const list = places.read(JSON.parse(readFileSync(new URL('../public/data/country/beaches.json', import.meta.url), 'utf8')));
const by = id => list.find(b => b.id === id);
const height = (x, z) => {
  if (cover(x, z) === WATER) return 0;
  const near = places.near(list, x, z, 200);
  const d = near.length ? Math.max(0, ...near.map(b => places.locate(b, x, z)).filter(q => q.off < 200).map(q => q.d)) : 30;
  return .4 + Math.min(3.5, d / 22);
};
const env = await testEnv({ cover, H: height, free: (x, z) => cover(x, z) !== WATER });

const at = (b, when, weather = 'clear', live = { windSpeedMs: 3.6 }) => {
  const [x, z] = b.L[b.L.length >> 1];
  b.place = { lat: 37.5665 - z / 110950, lon: 126.978 + x / 88237.38 };
  return look(b, Date.parse(when + ':00+09:00'), weather, live);
};
const site = (b, i, now) => {
  const [x, z] = b.L[theme.pointOf(b, i)];
  return { k: `${b.id},${i}`, x, z, r: 36, b, i, g: across(env, b, middleOf(b, i)), now };
};

// ---- the plan ----

const names = (b, now) => new Set(Array.from({ length: stretches(b) }, (_, i) => piecesOf(b, i, now).map(p => p.shape)).flat());
const summer = names(by('sampo'), at(by('sampo'), '2026-08-01T14:00'));
for (const s of ['tower', 'lifePost', 'speaker', 'showers', 'footTaps', 'huts', 'stall', 'rules', 'wrack', 'shells']) assert(summer.has(s), s);
const winter = names(by('sampo'), at(by('sampo'), '2026-12-27T14:00'));
assert(winter.has('stacks') && winter.has('driftwood') && !winter.has('tower') && !winter.has('stall') && !winter.has('huts'));
assert(names(by('baramarae'), at(by('baramarae'), '2026-12-27T14:00')).has('trap') && !names(by('baramarae'), at(by('baramarae'), '2026-07-27T14:00')).has('trap'));
assert(names(by('sinduri'), at(by('sinduri'), '2026-06-27T14:00')).has('boardWalk'));
assert(names(by('gisamun'), at(by('gisamun'), '2026-12-27T14:00')).has('rack') && !winter.has('rack'));
assert(!names(by('mangchi'), at(by('mangchi'), '2026-07-20T14:00')).has('shells'), 'a beach of stones');
{
  const night = piecesOf(by('sampo'), stretches(by('sampo')) >> 1, at(by('sampo'), '2026-08-01T21:00'));
  assert.equal(night.find(p => p.shape === 'tower').o.flag, null, 'the flag comes down');
  const storm = piecesOf(by('sampo'), stretches(by('sampo')) >> 1, at(by('sampo'), '2026-08-01T14:00', 'storm'));
  assert.equal(storm.find(p => p.shape === 'tower').o.flag, 'red');
}
for (const b of list) for (let i = 0; i < stretches(b); i++) assert.deepEqual(rolesOf(b, i), rolesOf(b, i));

// ---- built ----

const used = new Set();
let most = [0, 0];
const check = (b, i, now) => {
  const s = site(b, i, now);
  if (!s.g) return;
  const a = buildSite(theme, s, env);
  const c = buildSite(theme, s, env);
  a.shapes.forEach((g, k) => {
    assert.deepEqual(g.p, c.shapes[k].p, `${s.k}: differs when built again`);
    for (let q = 0; q < g.p.length; q += 3) {
      const [x, y, z] = g.p.subarray(q, q + 3);
      assert(Number.isFinite(x + y + z));
      const h = y - height(x, z);
      assert(h > -2.2 && h < 9, `${s.k}: ${h.toFixed(1)} m from the ground`);
      assert(Math.hypot(x - s.x, z - s.z) < 150, `${s.k}: far out of its place`);
    }
  });
  most = most.map((v, k) => Math.max(v, a.tris[k]));
  assert(a.tris[0] < 1700 && a.tris[1] < 2600, `${s.k}: ${a.tris} triangles`);
  piecesOf(b, i, now).forEach(p => used.add(p.shape));
  return a;
};
for (const id of ['sampo', 'kkotji', 'sinduri', 'gisamun', 'gijang', 'baramarae', 'songho', 'songjiho', 'mangchi', 'seonyudo']) {
  const b = by(id);
  if (!b) continue;
  const m = stretches(b) >> 1;
  for (const when of ['2026-08-01T14:00', '2026-12-27T10:00', '2026-05-20T12:00']) {
    const now = at(b, when);
    for (const i of new Set([3, m - 6, m - 1, m, m + 1, m + 2, m + 3, stretches(b) - 4])) if (i >= 0 && i < stretches(b)) check(b, i, now);
  }
}
for (const s of ['tower', 'stacks', 'trap', 'driftwood', 'boardWalk', 'sedge', 'vitex', 'ropeFence', 'grove', 'resting', 'rack', 'lesson', 'report', 'ripples']) assert(used.has(s), s + ' was built');

// ---- parasols ----

{
  const b = by('sampo');
  const m = stretches(b) >> 1;
  const g = across(env, b, middleOf(b, m));
  assert(g.deep >= 20, `${g.deep} m of sand at Daecheon`);
  const places0 = shadesOf(b, m + 1, 60, .5, true);
  assert(places0.length > 25);
  for (const p of places0) for (const q of places0) if (p !== q) assert(Math.hypot(p.a - q.a, p.d - q.d) > 3);
  assert(places0.filter(p => p.taken).length < shadesOf(b, m + 1, 60, 1, true).filter(p => p.taken).length);
  const now = at(b, '2026-08-01T14:00');
  const a = buildSite(shades, { x: g.x, z: g.z, b, i: m + 1, g: across(env, b, middleOf(b, m + 1)), full: 1, open: true }, env);
  assert(a.tris[0] > 200 && a.tris[0] < 1500 && a.tris[1] < 3200, `${a.tris} triangles of parasols`);
  assert(now.state.swim);
}

// ---- the ground comes late ----

{
  const late = { ...by('sampo'), cut: undefined, kept: undefined };
  const [x, z] = late.L[40];
  let loaded = false;
  const waiting = Object.create(env, { cover: { value: (a, c) => (loaded ? cover(a, c) : GRASS) }, day: { value: 0 } });
  for (let k = 0; k < 9; k++) assert.equal(theme.sites([late], x, z, 200, waiting).length, 0, 'nothing is built on ground that is not there');
  loaded = true;
  late.cut = undefined;
  let n = 0;
  for (let k = 0; k < 9; k++) n = theme.sites([late], x, z, 200, waiting).length;
  assert(n > 7, `${n} stretches once it is`);
}
{
  // the rows round a player and what lies under the nearest fit the one mesh together, on the widest beaches too
  for (const id of ['sampo', 'seonyudo', 'gisamun', 'kkotji']) {
    const b = by(id);
    const now = at(b, '2026-08-01T14:00');
    const T = Array.from({ length: stretches(b) }, (_, i) => {
      const s = site(b, i, now);
      return s.g ? buildSite(shades, { ...s, full: 1, open: true }, env).tris : [0, 0];
    });
    const step = b.long / stretches(b);
    for (let i = 0; i < T.length; i++) {
      const within = r => T.filter((_, k) => Math.abs(k - i) * step < r + 34);
      const all = within(shades.R).reduce((n, t) => n + t[0], 0) + within(shades.FINE).reduce((n, t) => n + t[1], 0);
      assert(all <= 10000, `${id} ${i}: ${all} triangles of parasols`);
    }
  }
}
{
  // a lifeguard or a guest under a parasol has a place only while the tower or the parasol stands
  const b = by('sampo');
  const now = at(b, '2026-08-01T14:00');
  const drawn = new Map();
  let n = 0;
  for (let i = 0; i < stretches(b); i++) {
    const s = { ...site(b, i, now), k: `test,${i}`, full: 1, open: true };
    if (!s.g) continue;
    const seats = onSand(b, middleOf(b, i), now, k => (k === i ? s.g.deep : 0)).filter(q => q.on);
    buildSite(theme, s, env);
    buildSite(shades, s, env);
    for (const q of seats) assert.equal(standing(b, q.on[0], i, q.on[1], drawn), null, 'before it is drawn');
    drawn.set(`beach:${s.k}`, 1).set(`beach-shades:${s.k}`, 1);
    n += seats.filter(q => standing(b, q.on[0], i, q.on[1], drawn)).length;
    drawn.delete(`beach:${s.k}`);
    for (const q of seats) if (q.on[0] === 'tower') assert.equal(standing(b, 'tower', i, 0, drawn), null, 'after it is gone');
  }
  assert(n > 200, `${n} people under parasols and on towers`);
}
{
  // nothing is set on the models that a beach has already
  const middle = (o, k) => [0, 1, 2].map(q => (o.p[k + q] + o.p[k + 3 + q] + o.p[k + 6 + q]) / 3);
  for (const b of list.filter(q => q.keep.length)) {
    for (const when of ['2026-08-01T14:00', '2026-12-27T14:00']) {
      const now = at(b, when);
      for (let i = 0; i < stretches(b); i++) {
        const s = site(b, i, now);
        for (const g of s.g ? buildSite(theme, s, env).shapes : []) {
          for (let k = 0; k < g.p.length; k += 9) {
            const [x, , z] = middle(g, k);
            assert(!b.keep.some(([a, c, r]) => Math.hypot(x - a, z - c) < r / 3), `${s.k}: a piece on a model: ${piecesOf(b, i, now).map(p => p.shape)}`);
          }
        }
      }
    }
  }
}
console.log(`beach pieces OK: ${used.size} kinds, at most ${most.join(' far and ')} near triangles on 40 m`);
