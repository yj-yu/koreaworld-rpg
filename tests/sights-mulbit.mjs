// Mulbit Square, Yeouido Hangang Park: hours of the water, the ball on it, the tune on the deck, the swing, and the sites that stand there.
// Run: node tests/sights-mulbit.mjs
import assert from 'node:assert/strict';
import { sculpt } from '../public/nature/kit.js';
import * as N from '../public/nature/mulbit.js';
import * as S from '../public/sights/mulbit.js';
import * as F from '../scripts/fit-mulbit.mjs';
import { songFor } from '../public/journey/busk-core.js';
const near = (a, b, e, w) => assert.ok(Math.abs(a - b) <= e, `${w}: ${a} is not ${b}`);
{ // month, weekday, hour
  for (const [m, d, h, w] of [[12, 3, 14, 'winter'], [3, 6, 12, 'winter'], [4, 3, 12.2, 'run'], [4, 3, 13, 'pool'], [6, 1, 12.2, 'monday'], [6, 5, 12.2, 'friday'], [6, 5, 18.1, 'run'], [7, 3, 15.2, 'run'], [7, 3, 15.6, 'pool'], [9, 3, 15.2, 'pool'], [8, 6, 21.4, 'run'], [9, 6, 21.4, 'pool'], [8, 6, 22.5, 'night'], [8, 6, 5, 'night'], [10, 0, 20.4, 'run'], [11, 0, 12, 'winter']]) assert.equal(S.waterState(m, d, h), w, `${m} ${d} ${h}`);
  assert.ok(N.onStage(5, 5, 19.5) && N.onStage(9, 6, 20) && !N.onStage(7, 5, 20) && !N.onStage(12, 5, 20) && !N.onStage(5, 3, 20) && !N.onStage(5, 5, 21)); assert.ok(S.buskHours(10) && !S.buskHours(22) && !S.buskHours(3));
}
{ // both files agree where the square is
  for (const [s, v] of [[0, 0], [122, -20.5], [160, 7]]) { const p = N.at(s, v), a = N.local(...p), b = F.local(...p); near(a[0], s, .02, 's'); near(a[1], v, .02, 'v'); near(b[0], s, .02, 's of the ground'); near(b[1], v, .02, 'v of the ground'); }
  assert.equal(F.wanted(...N.at(60, 0))[1], 1); assert.equal(F.wanted(...N.at(60, 80))[1], 0); assert.equal(N.BASE, F.BASE); near(N.stairY(151), N.RIM - N.FALL.drop, 1e-9, 'first step'); for (let s = 151; s < 184; s += 2.6) assert.ok(N.stairY(s) - N.stairY(s + 2.6) < .3);
  for (let s = 151; s < 183; s += 2.6) assert.ok(N.stairY(s) > F.wanted(...N.at(s, 0))[0] - .05, 'the stairs lie on the ground at ' + s);
}
{ // the ball: a wading player brings it to the river end, slower than running, faster than a minute and a half; it stays in the basin whatever happens
  const drive = (speed, jet, off = 0) => { const b = S.ball(), p = { s: b.s - 2, v: b.v + off, vs: 0, vv: 0 }; for (let t = 0; t < 150; t += .02) { const tv = b.v + (b.vv > .3 ? .15 : b.vv < -.3 ? -.15 : 0), ds = b.s - .5 - p.s, dv = tv - p.v, d = Math.hypot(ds, dv) || 1; p.vs = p.s > b.s - .1 ? -speed * .7 : speed * Math.max(.3, ds / d); p.vv = speed * dv / d; if (Math.abs(p.vs) + Math.abs(p.vv) > speed) p.vs = Math.sign(p.vs) * Math.max(.2, speed - Math.abs(p.vv)); p.s += p.vs * .02; p.v += p.vv * .02; const e = S.float(b, .02, p, jet); assert.ok(b.s >= 0 && b.s <= S.GOAL && b.v >= N.UP.v0 && b.v <= N.UP.v1 && Number.isFinite(b.vs + b.vv + b.y)); if (e === 'goal') return t; } return 0; };
  const slow = drive(1.6, 0), fast = drive(4, 0), jets = drive(3, 1); assert.ok(slow > 20 && slow < 120, 'walking ' + slow); assert.ok(fast > 8 && fast < slow, 'running ' + fast); assert.ok(jets > 0, 'with the jets on');
  const b = S.ball(); b.vv = 5; b.vs = 0; for (let i = 0; i < 1500; i++) S.float(b, .02, null, 0); assert.ok(Math.hypot(b.vs, b.vv) < .05, 'it comes to rest');
}
{ // the tune: everything met, nothing met, half
  const play = f => { const p = S.player(songFor('t')), q = 60 / p.song.bpm; let i = 0; for (let t = -1; t < p.song.secs + 1; t += .02) { while (i < p.notes.length && p.notes[i][0] * q <= t) { if (f(i)) S.strike(p, t, p.notes[i][2]); i++; } S.pass(p, t); } return p; };
  const all = play(() => true), none = play(() => false), half = play(i => i % 2); assert.equal(all.hits, all.notes.length); assert.equal(S.share(all), 1); assert.equal(none.hits, 0); near(S.share(half), .5, .02, 'half'); assert.ok(all.notes.length > 40 && all.notes.length < 64); assert.ok(all.notes.every((n, i, a) => !i || n[0] - a[i - 1][0] >= 1), 'never more than one light a beat'); for (const l of [-1, 0, 1]) assert.ok(all.notes.filter(n => n[2] === l).length > 5);
  const p = S.player(songFor('t')); assert.equal(S.strike(p, p.notes[0][0], p.notes[0][2] === 1 ? 0 : 1), -1, 'wrong direction'); assert.equal(p.run, 0);
  assert.equal(S.listeners(none, 7, 18), 0); assert.equal(S.listeners(all, 7, 18), 12); assert.ok(S.listeners(all, 12, 18) < 12 && S.listeners(half, 7, 18) < 12); assert.equal(S.tips(none, 0, 0), 0); const w = S.tips(all, 12, 0); assert.ok(w > 4000 && w < 15000); assert.ok(S.tips(all, 12, 3) < w / 3); assert.equal(S.tips(all, 12, 40), 0);
}
{ // the swing: pushing with the movement rings the bells, leaning on one key does not, left alone it stops
  const go = (f, n) => { const q = { a: 0, w: .25 }; let m = 0; for (let i = 0; i < n * 60; i++) { S.swing(q, 1 / 60, ...f(q)); m = Math.max(m, Math.abs(q.a)); } return [q, m]; };
  const [q, m] = go(q => [q.w > 0, q.w < 0], 40); assert.ok(q.bells >= 10 && m <= S.AMAX + 1e-9, 'bells ' + q.bells); assert.ok(!(go(() => [1, 0], 40)[0].bells > 3), 'one key only'); assert.ok(Math.abs(go(() => [0, 0], 120)[0].a) < .02);
}
{ // what stands there: always the same, within the budget, free of the ways people walk
  const H = (x, z) => { const [h, w] = F.wanted(x, z); return 8.3 + (h - 8.3) * w; }, D = await N.load(), env = { H }, kinds = N.sites(D, -4376, 3916, 330, env); assert.equal(kinds.length, 8); assert.deepEqual(N.sites(D, -4376, 3916, 330, env), kinds); assert.equal(N.sites(D, 0, 0, 330, env).length, 0);
  let sum = 0; for (const s0 of kinds) for (const wet of [0, 1]) for (const extra of [{ wet, sun: 1, show: wet }]) {
    const far = sculpt(), fine = sculpt(), solids = [], paths = []; for (const _ of N.build({ ...s0, ...extra }, env, { far, near: fine, solid: (...a) => solids.push(a), path: (...a) => paths.push(a), text() {} })); const n = far.tris + fine.tris; assert.ok(n > 50 && n < 2700, `${s0.k} ${n}`); if (wet) sum += n;
    const d = far.done(); assert.ok(d.p.every(Number.isFinite), s0.k); if (/basin/.test(s0.k)) assert.ok(paths.length > 10);
    for (const [x, z, r] of solids) { const [s, v] = N.local(x, z); assert.ok(!(s < -3 && s > -12 && Math.abs(v) < 30), 'cycle path'); assert.ok(!(s > 124.2 && s < 127.8 && Math.abs(v) < 25), 'path between the basins'); assert.ok(Math.hypot(s - N.BUSK.s, v - N.BUSK.v) > r + .5, 'musician'); assert.ok(!(v < N.BUSK.v + 7 && v > N.BUSK.v && Math.abs(s - N.BUSK.s) < 1.2), 'lights of the tune'); }
  }
  assert.ok(sum < 10000, 'all together ' + sum); const flat = sculpt(); for (const _ of N.build(kinds.find(k => /basin1/.test(k.k)), { H: (x, z) => 7 + Math.sin(x / 9) * 2 }, { far: flat, near: flat, solid() {}, path() {}, text() {} })); assert.equal(flat.tris, 0, 'nothing on ground that was not repaired');
  const w = S.waterShape(); assert.ok(w.p.length / 9 < 900 && w.a.length / 4 === w.p.length / 3);
}
console.log('sights-mulbit ok');
