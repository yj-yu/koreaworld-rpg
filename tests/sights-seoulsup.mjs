// Seoul Forest: shape and manners of the deer, slide, fountain, quiz and opening rules. Run: node tests/sights-seoulsup.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as D from '../public/sights/seoulsup-deer.js';
import * as S from '../public/sights/seoulsup.js';
import * as N from '../public/nature/seoulsup.js';
import { sculpt } from '../public/nature/kit.js';

// the herd: one mesh inside the allowance, antlers and coat by season, every animal on its feet and as tall as a sika deer
const box = (d, i) => { const o = { lo: [9, 9, 9], hi: [-9, -9, -9] }; for (let v = 0; v < d.n; v++) if (d.a[v * 4] === i) for (let j = 0; j < 3; j++) { o.lo[j] = Math.min(o.lo[j], d.p[v * 3 + j]); o.hi[j] = Math.max(o.hi[j], d.p[v * 3 + j]); } return o; };
for (const m of [1, 5, 7, 10]) { const d = D.herdShape(m); assert.ok(d.n / 3 < 6000, `${d.n / 3} triangles`); for (const a of [d.p, d.v, d.c, d.a]) assert.ok(a.every(Number.isFinite)); for (let i = 0; i < 6; i++) { const b = box(d, i); assert.ok(Math.abs(b.lo[1]) < .01, 'hooves on the ground'); assert.ok(b.hi[2] - b.lo[2] > 1 && b.hi[2] - b.lo[2] < 1.8); } }
assert.deepEqual([1, 4, 5, 7, 9, 12].map(D.antlers), ['hard', 'none', 'none', 'velvet', 'hard', 'hard']); assert.ok(box(D.herdShape(12), 0).hi[1] > box(D.herdShape(5), 0).hi[1] + .25, 'the stag casts his antlers in spring');
assert.ok(D.winterCoat(12) && !D.winterCoat(7));

// manners: they come to somebody who stands still, run from a runner, and never leave the yard
const spots = N.RACKS.map(([x, z]) => [x + 1.4, z]), P = { x: 5026, z: 2580.6 }, herd = () => { const H = D.newHerd(N.YARD, spots); H.obs = N.RACKS.map(([x, z]) => [x, z, .75]); return H; }, run = (H, s, p, v, o) => { for (let i = 0; i < s * 30; i++) { D.herdStep(H, 1 / 30, p, v, o); for (const d of H.D) { assert.ok(Number.isFinite(d.x + d.z + d.yaw + d.neck + d.ear + d.phase)); assert.ok(D.inside(d.x, d.z, N.YARD), 'a deer outside the fence'); } } return H; };
assert.ok(!D.inside(P.x, P.z, N.YARD) && D.fenceAt(P.x, P.z, N.YARD).d < 2.8);
let H = run(herd(), 45, P, 0, { still: true }); assert.ok(H.came >= 2, `${H.came} came`); const first = H.D[H.order[0]]; assert.ok(Math.hypot(first.x - P.x, first.z - P.z) < 3.2, 'the first one stands at the hand');
const before = Math.hypot(first.x - P.x, first.z - P.z); run(H, 2, P, 6); assert.ok(H.calm === 0 && Math.hypot(first.x - P.x, first.z - P.z) > before + 4, 'a runner scares them'); run(H, 240, { x: 5300, z: 2500 }, 0);
{ // somebody stands on the footbridge over the yard: they come to stand in front of it and lift their heads
  const q = { x: 5030, z: 2562 }, h = run(herd(), 40, q, 0, { up: 5.6 }), d = h.D[h.order[0]]; assert.ok(h.came >= 2 && Math.hypot(d.x - q.x, d.z - q.z) < 7.5 && d.head < -.4 && d.neck < .1, 'heads up under the bridge');
}
assert.ok(run(herd(), 45, P, 1.4).came === 0, 'nobody comes to somebody who walks up and down'); assert.ok(D.trust(.5, .1, 1, 0, true) > D.trust(.5, .1, 1, 0, false) && D.trust(1, .1, 1, 5) === 0);

// opening rules
const at = s => Date.parse(s + '+09:00'); assert.ok(S.keeperHour(at('2026-05-05T10:40:00'), 10.7)); assert.ok(!S.keeperHour(at('2026-05-06T10:40:00'), 10.7)); assert.ok(!S.keeperHour(at('2026-12-24T10:40:00'), 10.7)); assert.ok(!S.keeperHour(at('2026-05-05T10:40:00'), 13));
assert.ok(S.forestOpen(6) && !S.forestOpen(5) && !S.forestOpen(22)); assert.ok(S.quizOpen(10) && !S.quizOpen(17)); assert.ok(S.fountainOn(7, 12) && !S.fountainOn(12, 12) && !S.fountainOn(7, 21));
// slide: a few seconds, at the speed of a playground, and it ends slowly enough to stand up
const [t, top, end] = S.slideRun(); assert.ok(t > 1.5 && t < 6 && top > 2.5 && top < 8 && end < top, `slide ${t} s ${top} m/s ${end}`);
// fountain: every jet has its dry moments, and there is always a good part of the square dry
for (let i = 0; i < 25; i++) { let on = 0; for (let s = 0; s < 60; s += .1) { const h = S.jetHeight(i, s); assert.ok(h >= 0 && h <= 2.11); on += h > .5; } assert.ok(on > 100 && on < 450, `jet ${i}: ${on}`); }
assert.equal(S.heading(0, -5), '북쪽'); assert.equal(S.heading(5, 5), '남동쪽'); assert.equal(S.QUIZ.length, N.POSTS.length); assert.ok(S.QUIZ.some(q => q.a) && S.QUIZ.some(q => !q.a));

// what stands still: allowance, and nothing solid where people stand to use a thing, or on the ways of the map
const env = { H: () => 10, road: () => null, cover: () => 1, free: () => true, winter: true, bare: true }, L = N.sites(null, 5300, 2500, 1e4), solid = []; assert.deepEqual(L.map(s => s.k), N.sites(null, 5300, 2500, 1e4).map(s => s.k));
for (const s of L) for (const bare of [true, false]) { const o = { far: sculpt(), near: sculpt(), text() {}, path() {}, crown() {}, solid(x, z, r) { if (bare) solid.push([x, z, r, s.k]); } }; for (const _ of N.build(s, { ...env, bare, winter: bare }, o)); assert.ok(o.far.tris + o.near.tris < 3700, `${s.k}: ${o.far.tris + o.near.tris} triangles`); }
const clear = (x, z, d, m) => { for (const [a, b, r, k] of solid) assert.ok(Math.max(Math.abs(a - x), Math.abs(b - z)) > r + d, `${m}: ${k} stands there`); };
const G = N.GIANT, spot = (u, v) => [G.x + Math.cos(G.yaw) * u + Math.sin(G.yaw) * v, G.z - Math.sin(G.yaw) * u + Math.cos(G.yaw) * v]; clear(...spot(0, -6.9), .1, 'foot of the stairs'); clear(...spot(1, 9.9), .1, 'end of the slide'); clear(4989.2, 2563.8, .2, 'feed machine');
for (const [x, z, a] of N.POSTS) for (const e of [-1, 1]) clear(x + Math.cos(a) * e * 1.3 + Math.sin(a) * 1.1, z - Math.sin(a) * e * 1.3 + Math.cos(a) * 1.1, .3, 'O and X plate');
const WAYS = [[[5683.5, 2474.3], [5680.3, 2483.4], [5667.3, 2521], [5665.1, 2527.5], [5650, 2571.1]], [[5650.5, 2462.9], [5647.7, 2471], [5634.7, 2509.3], [5632.5, 2515.8], [5625.9, 2535.4], [5613, 2573.4]], [[5604.2, 2477], [5535.8, 2453.1], [5521.6, 2450.8]], [[5532.5, 2686.1], [5473.9, 2665.5]], [[5003.8, 2573.6], [5081.2, 2539.4]], [[5557.8, 2567.4], [5510.4, 2592.9]], [[5497.7, 2585.9], [5464.3, 2562.9], [5441.1, 2548.9], [5388.4, 2525.1]], [[5597.6, 2496], [5667.3, 2521], [5709.2, 2535.9]],
  [[5538.8, 2476.3], [5560.7, 2519.8], [5554.1, 2539.4], [5571.1, 2545.3], [5577.5, 2525.7], [5560.7, 2519.8]], [[5554.1, 2539.4], [5512.5, 2549.3]], [[5595.5, 2502.5], [5573.3, 2567.1]]]; // the last three: round and to the open air stage
for (const w of WAYS) for (let i = 0; i + 1 < w.length; i++) { const l = Math.hypot(w[i + 1][0] - w[i][0], w[i + 1][1] - w[i][1]); for (let d = 0; d <= l; d += .5) clear(w[i][0] + (w[i + 1][0] - w[i][0]) * d / l, w[i][1] + (w[i + 1][1] - w[i][1]) * d / l, .45, 'on a way'); }

// the candidates of the E key with a stand-in for the game
const said = [], keys = new Set(), st = { pos: { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } }, mode: 'walk', yaw: 0, walkPhase: 0, seat: null }, g = { keys, heightAt: () => 10, hands: { do: (n, p, o) => new Promise(() => {}), stop() {}, react() {} } }, mem = {}; let hour = 12, month = 12;
const ctx = { G: () => g, st, P: st.pos, tr: (s, o) => o ? s.replace(/\{(\w+)\}/g, (_, k) => o[k]) : s, say: (s, o) => said.push(ctx.tr(s, o)), cue() {}, keep() {}, xp() {}, save: () => mem, get hour() { return hour; }, get month() { return month; }, get foot() { return !st.seat; }, scene: { add() {} } };
const M = S.create(ctx), list = () => { const o = []; M.near(st.pos.x, st.pos.z, o); return o; }, go = (x, z) => { st.pos.x = x; st.pos.z = z; };
go(...spot(0, -7.2)); list().find(c => /거인/.test(c.label)).run(); assert.equal(M.riding, 'up'); for (let i = 0; i < 60 * 9 && M.riding === 'up'; i++) st.seat(1 / 60); assert.equal(M.riding, 'top'); assert.ok(st.pos.y > 13); list().find(c => c.label === '미끄럼틀 타기').run(); for (let i = 0; i < 600 && st.seat; i++) st.seat(1 / 60); assert.ok(!st.seat && st.pos.y === 10 && mem.slides === 1, 'down again and on foot');
go(...spot(0, -7.2)); list()[0].run(); for (let i = 0; i < 120; i++) st.seat(1 / 60); M.leave(); assert.ok(!st.seat && st.pos.y === 10, 'leaving puts the player back on the ground');
go(N.POSTS[0][0], N.POSTS[0][1] + 1.5); list().find(c => /읽기/.test(c.label)).run(); { const [x, z, a] = N.POSTS[0]; go(x - Math.cos(a) * 1.3 + Math.sin(a) * 1.1, z + Math.sin(a) * 1.3 + Math.cos(a) * 1.1); } list().find(c => /^O/.test(c.label)).run(); assert.equal(mem.quiz.a[0], 1); assert.ok(said.at(-1).startsWith('맞아요')); hour = 18; go(N.POSTS[1][0], N.POSTS[1][1] + 1.5); assert.ok(/10시부터/.test(list()[0].label));
{ // The location check can run before the next seat step following a jump.
  M.leave(); hour = 12; go(...spot(0, -7.2)); const climb = list()[0];
  climb.run(); st.seat(.05); const previous = st.seat;
  st.pos.set(20, 9, 30); M.leave(); assert.deepEqual([st.pos.x, st.pos.y, st.pos.z], [20, 9, 30]);
  assert(!st.seat); go(...spot(0, -7.2)); climb.run(); assert(!st.seat, 'a previous E prompt is inert');
  list()[0].run(); assert(st.seat && st.seat !== previous); assert(!previous(.05));
  const other = st.seat = () => true; M.leave(); assert.equal(st.seat, other); st.seat = null;
}
{ // A double tap must not pay twice. Leaving cancels hints, including a queued next-post message.
  const timers = new Map(), schedule = globalThis.setTimeout, clear = globalThis.clearTimeout;
  let seq = 0; globalThis.setTimeout = fn => (timers.set(++seq, fn), seq); globalThis.clearTimeout = id => timers.delete(id);
  try {
    const data = {}, xp = [], v = S.create({ ...ctx, save: () => data, xp: n => xp.push(n) });
    const current = () => { const out = []; v.near(st.pos.x, st.pos.z, out); return out; };
    function answer(i) {
      const [x, z, a] = N.POSTS[i]; go(x, z + 1.5); current().find(c => /읽기/.test(c.label)).run();
      const e = S.QUIZ[i].a ? -1 : 1;
      go(x + Math.cos(a) * e * 1.3 + Math.sin(a) * 1.1, z - Math.sin(a) * e * 1.3 + Math.cos(a) * 1.1);
      const press = current().find(c => /^[OX]/.test(c.label)); press.run(); press.run();
    }
    answer(0); assert.deepEqual(xp, [8]); assert.equal(timers.size, 1);
    const old = [...timers.values()][0], n = said.length; v.leave(); old();
    assert.equal(timers.size, 0); assert.equal(said.length, n);
    for (let i = 1; i < N.POSTS.length; i++) answer(i);
    v.leave(); assert.equal(timers.size, 0); assert.deepEqual(xp, [8, 8, 8, 8, 8, 60]);
    assert(data.explorer, 'finishing still earns the badge even when leaving before the toast');
  } finally { globalThis.setTimeout = schedule; globalThis.clearTimeout = clear; }
}
// every Korean text has its English, once the lead has merged it (skipped where the list is not here)
const extra = '/tmp/i18n/seoulsup.json', src = fs.readFileSync(new URL('../public/sights/seoulsup.js', import.meta.url), 'utf8').split('\n').filter(l => !l.startsWith('//')).join('\n'), en = { ...JSON.parse(fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url))), ...(fs.existsSync(extra) ? JSON.parse(fs.readFileSync(extra)) : {}) };
const texts = [...src.matchAll(/'([^'\n]*[가-힣][^'\n]*)'/g)].map(m => m[1]).concat(D.HERD.map(h => h.name)), miss = [...new Set(texts)].filter(t => !(t in en)); if (process.env.I18N) console.log(JSON.stringify(miss, null, 1)); else if (miss.length) console.log(`[note] ${miss.length} texts wait for English`);
console.log(`[PASS] seoulsup: herd ${D.herdShape(12).n / 3} triangles, slide ${t.toFixed(1)} s, ${solid.length} solids clear of the ways`); process.exit(0);
