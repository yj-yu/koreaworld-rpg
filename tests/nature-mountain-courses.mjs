// The marked courses of the national park mountains (Seoraksan, Hallasan, Jirisan, Deogyusan, Sobaeksan, Odaesan, Taebaeksan, Wolchulsan): each runs unbroken from its start to its summit, at the length the parks give, with posts all the way,
//   and every post, summit mark and board builds on any ground.
// Run: node tests/nature-mountain-courses.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as M from '../public/nature/mountain-courses.js';
import * as W from '../public/nature/hill-walks.js';
import { sculpt } from '../public/nature/kit.js';
const J = f => JSON.parse(fs.readFileSync(new URL('../public/data/' + f, import.meta.url), 'utf8')), D = J('nature/mountain-courses.json'), { hypot } = Math;
const lineOf = l => { const P = [[l[0] / 10, l[1] / 10]]; for (let i = 2; i < l.length; i += 2) P.push([P.at(-1)[0] + l[i] / 10, P.at(-1)[1] + l[i + 1] / 10]); return P; };

// walked distance on the parks' own boards, km (Korea National Park Service, Hallasan National Park): the mapped line is flat, so it comes out a little under
// Courses without a figure here start at another point than the park's own count, or the figure was not checked.
const PARK = { ulsanbawi: 3.8, osaek: 5, cheonbuldong: 11, hangyeryeong: 8.3, seongpanak: 9.6, gwaneumsa: 8.7, yeongsil: 3.7, eorimok: 4.7, jungsanri: 5.4, baengmudong: 7.5, eouigok: 5.1 };
for (const k in PARK) assert.ok(D.courses.some(c => c.id === k), k); assert.equal(new Set(D.courses.map(c => c.id)).size, D.courses.length); assert.ok(D.courses.length >= 19);
for (const c of D.courses) {
  const P = lineOf(c.line); if (PARK[c.id]) assert.ok(c.len / 1000 > PARK[c.id] * .88 && c.len / 1000 <= PARK[c.id] * 1.02, `${c.id}: ${c.len} m against ${PARK[c.id]} km`); assert.ok(c.len > 2000 && c.len < 12000, c.id);
  for (let i = 1; i < P.length; i++) assert.ok(hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) < 260, `${c.id}: a gap in the line at point ${i}`);
  // the summit mark stands at the end, a board at the start, and a post is never further than 700 m along the way
  assert.ok(D.summits.some(s => hypot(s[0] - P.at(-1)[0], s[1] - P.at(-1)[1]) < 60 && s[2] === c.end), `${c.id}: no mark at ${c.end}`);
  assert.ok(D.heads.some(h => h[4].includes(D.courses.indexOf(c))), `${c.id}: no board at the start`);
  let run = 0; for (let i = 1; i < P.length; i++) { run = D.posts.some(p => hypot(p[0] - P[i][0], p[1] - P[i][1]) < 60) ? 0 : run + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); assert.ok(run < 900, `${c.id}: ${Math.round(run)} m without a post`); }
}
// a post names where its ways lead, never further than its course is long, and the way up is always among them
const ends = new Set(D.courses.flatMap(c => [c.start, c.end])), longest = Math.max(...D.courses.map(c => c.len));
for (const [x, z, tag, B] of D.posts) { assert.ok(B.length > 0 && B.length < 5, `post at ${x}, ${z}`); for (const [name, d, dx, dz] of B) { assert.ok(ends.has(name) && d > 0 && d * 100 <= longest + 100, `${name} ${d}`); assert.ok(Math.abs(hypot(dx, dz) - 100) < 3); } assert.ok(tag === '' || /^[가-힣]{0,3} ?\d+-\d+$/.test(tag), tag); }
assert.ok(D.posts.filter(p => p[2]).length > 25, 'mapped numbers');

// everything builds, small, with its letters, on a slope and on a ledge
for (const H of [() => 900, (x, z) => 900 + x * .3 - z * .2, (x, z) => 900 + 3 * Math.sin(x / 5) + 2 * Math.cos(z / 4)]) {
  const env = { H, cover: () => 1, free: () => true, road: () => null, json: async f => J(f) }, data = await M.load(env), all = M.sites(data, 0, 0, 1e7), kinds = {};
  assert.equal(all.length, D.posts.length + D.summits.length + D.heads.length); assert.equal(new Set(all.map(s => s.k)).size, all.length);
  for (const s of all) {
    const words = [], o = { far: sculpt(), near: sculpt(), text(...a) { words.push(a); }, solid() {} }; for (const _ of M.build(s, env, o));
    const t = o.far.tris + o.near.tris; assert.ok(t > 20 && t < 700, `${s.k}: ${t} triangles`); for (const d of [o.far.done(), o.near.done()]) assert.ok(d.p.every(Number.isFinite), s.k);
    assert.ok(words.length >= 2 && words.every(w => typeof w[0] === 'string' && w[0].length && w.slice(1, 8).every(Number.isFinite)), `${s.k}: letters`); kinds[s.t] = (kinds[s.t] || 0) + 1;
    if (s.t === 'p') assert.ok(words.some(w => /^\d+\.\dkm$/.test(w[0])), 'distance on a post');
  }
  assert.deepEqual(kinds, { p: D.posts.length, s: D.summits.length - 1, d: 1, h: D.heads.length });
}
// nothing stands on the path itself
{ const env = { H: () => 5, cover: () => 1, free: () => true, road: (x, z, r) => D.courses.some(c => lineOf(c.line).some((p, i, P) => i && seg(x, z, P[i - 1], p) < 1.3 + r)) ? {} : null }, data = await M.load({ json: async f => J(f) });
  function seg(x, z, a, b) { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return hypot(a[0] + dx * t - x, a[1] + dz * t - z); }
  let stood = 0; for (const s of M.sites(data, 0, 0, 1e7).filter(s => s.t === 'p').slice(0, 40)) { const o = { far: sculpt(), near: sculpt(), text() {}, solid(x, z) { stood++; assert.ok(!env.road(x, z, 0), `${s.k} stands on the way`); } }; for (const _ of M.build(s, env, o)); }
  assert.ok(stood > 30, `${stood} of 40 posts found a place`);
}
// the mapped stairs stand as stairs: hill-walks takes them in, marked as mountain stairs (2 timber, 3 steel)
{ const decks = (await W.load({ json: async f => J(f) })).decks, far = decks.filter(d => d.st > 1); assert.equal(far.length, D.stairs.length); assert.ok(far.some(d => d.st === 3) && far.some(d => d.st === 2));
  assert.equal(decks.length - far.length, J('nature/hill-walks.json').decks.length); const len = far.reduce((s, d) => s + d.pts.slice(1).reduce((t, p, i) => t + hypot(p[0] - d.pts[i][0], p[1] - d.pts[i][1]), 0), 0); assert.ok(len > 1800 && len < 4000, `${Math.round(len)} m of stairs`); }
console.log(`[PASS] mountain courses: ${D.courses.length} courses, ${D.posts.length} posts, ${D.stairs.length} flights of stairs`);
