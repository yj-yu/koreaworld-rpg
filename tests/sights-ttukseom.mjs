// Ttukseom Hangang Park: season and hours of the snow sled hill, the ride, the climbing wall, and the sites that stand there.
// Run: node tests/sights-ttukseom.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { sculpt } from '../public/nature/kit.js';
import * as N from '../public/nature/ttukseom.js';
import * as S from '../public/sights/ttukseom.js';
import { YARD, inside } from '../scripts/fit-ttukseom.mjs';
const D = JSON.parse(fs.readFileSync(new URL('../public/data/nature/ttukseom.json', import.meta.url)));
{ // season, hours, the midday closing
  const t = [[701, 12, 'none'], [1215, 12, 'soon'], [1224, 12, 'soon'], [1231, 8.9, 'early'], [1231, 9, 'open'], [105, 12.5, 'rest'], [105, 13, 'open'], [105, 17, 'late'], [214, 16.9, 'open'], [215, 10, 'over'], [301, 10, 'none']]; for (const [md, h, w] of t) assert.equal(S.sledState(D, md, h), w, `${md} ${h}`);
  assert.equal(S.sledState({ ...D, sled: { ...D.sled, trial: [12, 24] } }, 1224, 10), 'open'); assert.ok(S.wallOpen(D, 8) && S.wallOpen(D, 21.9) && !S.wallOpen(D, 22) && !S.wallOpen(D, 7)); assert.ok(N.within(1231, [12, 10], [2, 20]) && N.within(110, [12, 10], [2, 20]) && !N.within(601, [12, 10], [2, 20]));
}
const run = (x, steer, o = {}) => { const r = S.rider(x), ev = []; let v = 0, air = 0; for (let i = 0; i < 80 * 40; i++) { const e = S.slide(r, .0125, steer(r), o.push ?? .55, o.brake ?? 0); if (e) ev.push(e); v = Math.max(v, r.v); if (r.air) air += .0125; assert.ok(Math.abs(r.x) <= S.TOP_W && r.s < N.HILL.len && r.y >= N.hillH(r.s) - .001); if (r.done && r.v < .1) break; } return { t: r.done, v, air, ev, end: r.s }; };
{ // the ride: energy is never made, good lines beat bad ones, everybody comes to rest on the mats
  const idle = run(-1.9, () => 0), good = run(1.9, r => Math.max(-1, Math.min(1, S.drive({ ...r, seed: 0 }) * 1.25)), { push: 1 }), bad = run(5.7, () => 1), slow = run(1.9, () => 0, { brake: 1 });
  console.log('  ride: straight', idle.t.toFixed(2), 'ice', good.t.toFixed(2), 'edge', (bad.t || 0).toFixed(2), 'braking', (slow.t || 0).toFixed(2), 'top speed', (good.v * 3.6).toFixed(0), 'km/h, in the air', good.air.toFixed(2), 's, ends at', good.end.toFixed(1), idle.ev.join(' '));
  assert.ok(good.t > 7 && good.t < 14 && good.t < idle.t && (!bad.t || good.t < bad.t - .5)); assert.ok(good.v < Math.sqrt(2 * 9.81 * N.HILL.top) + 2); assert.ok(good.air > .1 && good.air < 2); assert.ok(good.ev.includes('hop')); for (const r of [idle, good]) assert.ok(r.end > N.HILL.mats && r.end < N.HILL.len, `rest at ${r.end}`);
  const riders = [0, 1, 2].map(i => { const r = S.rider(S.LANES[i], i); for (let k = 0; k < 2400 && !r.done; k++) S.slide(r, .0125, S.drive(r), .55 + .1 * i); return r.done; }); console.log('  other visitors', riders.map(t => t.toFixed(2)).join(' ')); assert.ok(riders.every(t => t > good.t && t < 16)); assert.equal(S.place({ done: good.t }, riders.map(done => ({ done }))), 1 + riders.filter(t => t < good.t).length);
  const a = S.rider(0), b = S.rider(1); a.u = 2; assert.ok(S.knock(a, b) && b.u > a.u); assert.ok(Math.hypot(a.x - b.x, a.s - b.s) > 1.19);
}
{ // the wall: every route goes, patience beats haste on the hard one, holds lie on their facet
  const go = (r, wait) => { const c = S.climber(); let ev = '', t = 0, rest = false; while (t < 240 && !c.top && !c.fell) { const q = S.restOf(r, c.hands); if (wait) rest = q > .6 && c.grip < .95; ev = S.climb(c, r, .02, 0, rest ? 0 : 1) || ev; t += .02; } return { ev, t, grip: c.grip }; };
  for (const r of N.ROUTES) { const f = N.FACETS[r.f]; assert.ok(r.top < f.top - 1, r.id); for (const [a, h] of r.holds) assert.ok(a > f.a0 + .1 && a < f.a1 - .1 && h > .5 && h < f.top - .5, `${r.id}: hold ${a} ${h}`); const p = go(r, true), q = go(r, false); console.log(`  ${r.id}: patient ${p.ev} ${p.t.toFixed(0)} s, hasty ${q.ev} ${q.t.toFixed(0)} s, grip ${q.grip.toFixed(2)}`); assert.equal(p.ev, 'top', r.id); if (r.id === 'easy') assert.equal(q.ev, 'top'); if (r.id === 'hard') assert.equal(q.ev, 'fall'); }
}
{ // sites: the same twice, in budget, whole outlines cut up, nothing solid on the stairs, the slope and the platform
  assert.ok([...D.plaza, ...N.PLOTS.map(q => N.GARDEN.at(...q))].every(q => inside(...q, D.garden)), 'the rose garden stays inside its outline');
  const env = { H: () => 11, free: () => true, road: () => null, cover: () => 0, winter: true, bare: true }, real = Date.now; let most = 0;
  for (const day of ['2026-12-24', '2027-01-10', '2027-05-20', '2027-07-20', '2027-10-10']) {
    Date.now = () => Date.parse(day + 'T03:00:00Z'); const all = N.sites(D, 7900, 4080, 1e4); assert.deepEqual(N.sites(D, 7900, 4080, 1e4).map(s => s.k), all.map(s => s.k)); assert.equal(all.some(s => s.k === 'hill'), /-12-|-01-/.test(day)); let sum = 0;
    for (const s of all) { const o = { far: sculpt(), near: sculpt(), solids: [], ways: [], solid(...a) { o.solids.push(a); }, text() {}, path(...a) { o.ways.push(a); } }; for (const _ of N.build(s, env, o)); const n = o.far.tris + o.near.tris; most = Math.max(most, n); assert.ok(n < 3000, `${day} ${s.k}: ${n} triangles`); if (Math.hypot(s.x - 7890, s.z - 4090) < 100) sum += n;
      if (s.k === 'hill') { assert.equal(o.ways.length, 3); for (const [x, z, r, top] of o.solids) { const a = x - N.HILL.x, b = z - N.HILL.z, t = a * N.HILL.c + b * N.HILL.s, q = -a * N.HILL.s + b * N.HILL.c; if (t < N.HILL.back + .3) continue; const way = Math.min(N.hillH(t + r), q > N.HILL.hw - .8 ? N.stairH(t + r) : 99); assert.ok(top <= 11 + way - .5, `solid sticks out at ${t.toFixed(1)} ${q.toFixed(1)}`); } } }
    assert.ok(sum < 9500, `${day}: ${sum} triangles round the pool`);
  }
  Date.now = real; for (const P of [D.pool, D.kids, D.baby, D.splash]) { const ar = L => { let a = 0; for (let i = 0, j = L.length - 1; i < L.length; j = i++) a += L[j][0] * L[i][1] - L[i][0] * L[j][1]; return Math.abs(a) / 2; }; assert.ok(Math.abs(N.ears(P).reduce((t, q) => t + ar(q), 0) - ar(P)) < .5); }
  for (const [s, b] of [[N.HILL.back, -9], [N.HILL.back, 12], [84, 0], [39, 21]]) assert.ok(inside(...N.HILL.at(s, b), YARD), `hill leaves the yard at ${s} ${b}`); let rough = 0; assert.ok(!N.levelYard(() => (rough += 1))); console.log('  largest site', most, 'triangles');
}
{ // a refused payment buys nothing, and off season the booth only gives information
  let paid = 0, money = false; const said = [], save = {}, st = { mode: 'walk', camYaw: 0, camPitch: .2, camDist: 7 }, pos = { x: 0, y: 11, z: 0, set(x, y, z) { Object.assign(this, { x, y, z }); }, copy() {} }, G = { heightAt: () => 11, surfaceAt: () => 11, keys: new Set(), streamer: {}, npc: null }; globalThis.document = { baseURI: 'http://x/' }; globalThis.fetch = async () => ({ json: async () => D });
  const ctx = { G: () => G, P: pos, st, hour: 10, foot: true, tr: (s, o) => s.replace(/\{(\w+)\}/g, (m, k) => o?.[k] ?? m), say: s => said.push(s), cue() {}, save: () => save, keep() {}, xp() {}, async pay() { paid++; return money; }, scene: {} };
  const real = Date.now; Date.now = () => Date.parse('2027-01-05T03:00:00Z'); const m = await S.create(ctx), at = (s, b) => { const [x, z] = N.HILL.at(s, b); pos.x = x; pos.z = z; const out = []; m.near(x, z, out); return out; };
  let c = at(39, 19.2).find(q => /입장권/.test(q.label)); assert.ok(c && /6,000/.test(c.label)); await c.run(); assert.equal(paid, 1); assert.ok(!save.ticket); at(43, 13.9)[0].run(); assert.ok(!m.towing); money = true;
  await c.run(); assert.equal(paid, 1, 'an old booth action at the rack cannot charge'); assert.ok(!save.ticket);
  await at(39, 19.2).find(q => /입장권/.test(q.label)).run(); assert.equal(paid, 2); assert.ok(save.ticket); assert.ok(!at(39, 19.2).some(q => /입장권/.test(q.label)));
  Date.now = () => Date.parse('2026-12-24T03:00:00Z'); c = at(39, 19.2).find(q => /안내/.test(q.label)); const n = paid; await c.run(); assert.equal(paid, n); assert.ok(/월/.test(said.at(-1))); Date.now = () => Date.parse('2027-07-05T03:00:00Z'); assert.equal(at(39, 19.2).length, 0); Date.now = real;
}
console.log('[PASS] sights-ttukseom');
