// What people do when something happens in the street: public/npc/street-reacts.js. Run: node tests/street-reacts.mjs
// A straight street: a pavement 4 m wide (x 0 to 4) between shop fronts and the carriageway, everybody walking along it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createStreetEvents } from '../public/npc/street-events.js';
import { createReacts, LINES, steps, brave } from '../public/npc/street-reacts.js';
import { turnStride } from '../public/npc/gait.js';

const DT = 1 / 30, hy = Math.hypot, road = { p: [2, -100, 2, -50, 2, 0, 2, 50, 2, 100], c: 2 };
function world({ poles = [] } = {}) {
  let t = 0; const S = createStreetEvents(() => t), all = [], said = []; let jump = 0, off = 0, stuck = 0;
  const R = createReacts(S, {
    ok: (x, z) => x >= 0 && x <= 4, solid: (x, z) => poles.some(p => hy(p[0] - x, p[1] - z) < .35), turn: turnStride, free: a => { a.freed = true; }, join() { stuck++; }, witness: a => { a.saw = true; },
  }, () => t);
  const add = (x, z, o = {}) => { const a = { hs0: Math.imul(all.length + 1, 48271) >>> 0, x, z, y: 0, yaw: 0, ch: road, pts: road.p, vi: 3, d: 1, wt: 0, gaitMode: 1, gaitSpeed: 1.2, spd: 1.2, npc: { uuid: 'u' + all.length, age: 34 }, ...o }; all.push(a); return a; };
  const run = (s, each) => { for (let i = 0; i < s / DT; i++) { t += DT; R.frame(all, t); for (const a of all) {
    const x = a.x, z = a.z, g = a.g; let out = null;
    if (a.kdT > 0) { if (!a.fell) a.kdT -= DT; if (a.kdT <= 0) { a.kdT = 0; R.fallen(a); } }
    else {
      const tx = g ? g.x - Math.sin(g.yaw) * .12 + Math.cos(g.yaw) * .42 : 0, tz = g ? g.z - Math.cos(g.yaw) * .12 - Math.sin(g.yaw) * .42 : 0;
      out = R.step(a, DT, g, tx, tz);
      if (out?.lk) { const k = Math.atan2(out.lx, out.lz) - a.yaw; a.yaw += Math.atan2(Math.sin(k), Math.cos(k)) * Math.min(1, DT * out.lk); }
      if (!out && !(a.wt > 0)) { const X = g ? tx : a.pts[a.vi * 2], Z = g ? tz : a.pts[a.vi * 2 + 1], d = hy(X - a.x, Z - a.z); if (d > .3) { a.x += (X - a.x) / d * 1.2 * DT; a.z += (Z - a.z) / d * 1.2 * DT; } else if (!g) { a.d = a.vi + a.d < 0 || a.vi + a.d > 4 ? -a.d : a.d; a.vi += a.d; } }
    }
    const v = hy(a.x - x, a.z - z) / DT; a.gaitMode = v > .05 ? v > 2.6 ? 2 : 1 : 0; a.gaitSpeed = v; a.top = Math.max(a.top || 0, v); jump = Math.max(jump, v); if (a.x < -.01 || a.x > 4.01) off++;
    if (a.gl && a.gl !== a._l) said.push(a._l = a.gl); } each?.(t); } };
  return { S, R, all, add, run, said, get jump() { return jump; }, get off() { return off; }, get stuck() { return stuck; } };
}

// 1. a blast: the near ones duck or run, nobody leaves the pavement or jumps, and within a minute everybody walks on
{
  const w = world({ poles: [[2, 12], [1, -14], [3, 20]] }); for (let i = 0; i < 24; i++) w.add(.6 + (i % 4) * .9, -46 + i * 4, i % 6 === 5 ? { npc: { uuid: 'old' + i, age: 78 } } : {});
  const from = w.all.map(a => Math.abs(a.z)); w.S.post('blast', 6, 0, {}); const poses = new Set(); let ran = 0;
  w.run(9, () => { for (const a of w.all) if (a.re?.pose) poses.add(a.re.pose); });
  w.all.forEach((a, i) => { if (from[i] < 20) { assert.ok(Math.abs(a.z) > from[i] + 3, `${i} at ${from[i]} m only got to ${Math.abs(a.z).toFixed(1)}`); ran++; } });
  assert.ok(ran > 5 && poses.has('duck'), 'some cover their heads first'); assert.ok(w.all.some(a => a.top > 3)); assert.ok(w.all.filter(a => a.npc.age > 70).every(a => a.top < 2.7), 'old people do not sprint');
  const seen = new Set(); w.run(70, () => { for (const a of w.all) if (a.re?.pose) seen.add(a.re.pose); }); assert.ok(seen.has('call') || seen.has('film'), 'someone calls or films');
  assert.ok(w.all.every(a => !a.re), 'everybody is done: ' + w.all.filter(a => a.re).map(a => a.re.ph)); assert.ok(w.said.length >= 3, 'they talk about it'); assert.equal(w.off, 0, 'nobody off the pavement'); assert.ok(w.jump < 4.8, 'no jumps: ' + w.jump);
  const z = w.all.map(a => a.z); w.run(4); assert.ok(w.all.filter((a, i) => Math.abs(a.z - z[i]) > 1).length > 20, 'and walk on along the street');
}
// 2. a car on the pavement: people ahead get out of its path early, those behind it stay
{
  const w = world(), a = w.add(2.3, 0), b = w.add(1.8, 6), back = w.add(2, -45); let z = -24, hit = 0;
  w.run(5, () => { z += 9 * DT; if (z < 30) w.S.post('danger', 3.2, z, { vx: 0, vz: 9, who: w }); for (const p of [a, b]) if (Math.abs(p.z - z) < 2.3 && Math.abs(p.x - 3.2) < 1.2) hit++; });
  assert.equal(hit, 0, 'nobody in its way when it arrives'); assert.ok(!back.re?.hot); w.run(25); assert.ok(!a.re && !b.re); assert.equal(w.off, 0);
}
// 3. somebody run over: one kneels, one calls, others keep off, the fallen waits for the helper and gets up
{
  const w = world(), v = w.add(2, 0, { kdT: 5, kdA: false }), ring = []; for (let i = 0; i < 8; i++) w.add(1 + (i % 3), 5 + i * 1.6 * (i & 1 ? 1 : -1), {});
  const e = w.S.post('hit', 2, 0); e.who = v; e.player = true; const p = new Set(); let near = 9, down = 0;
  w.run(40, t => { if (v.kdT > 0) down = t; for (const a of w.all) if (a !== v && a.re) { if (a.re.pose) p.add(a.re.pose); if (a.re.pose === 'squat') near = Math.min(near, hy(a.x - v.x, a.z - v.z)); else if (v.kdT > 0 && a.re.ph === 'watch' && a.re.act !== 'help' && a.re.t > .5) ring.push(hy(a.x - v.x, a.z - v.z)); } });
  assert.ok(p.has('squat') && near < 1.3 && near > .4, 'one squats beside them ' + near); assert.ok(p.has('call'), 'one calls 119'); assert.ok(Math.min(...ring) > 1.3, 'the rest leave room ' + Math.min(...ring)); assert.ok(down > 5 && down < 20, 'looked after, then up again: ' + down);
  assert.ok(w.all.filter(a => a.saw).length > 2, 'witnesses remember the driver'); w.run(25); assert.ok(w.all.every(a => !a.re)); assert.equal(w.off, 0);
}
// 3b. hurt too badly to get up (life/casualties.js): the helper stays until the ambulance crew takes over, makes room, and everybody walks on
{
  const w = world(), v = w.add(2, 0, { kdT: 9, kdA: false, fell: { state: 'down', bed: null } }); for (let i = 0; i < 8; i++) w.add(1 + (i % 3), 5 + i * 1.6 * (i & 1 ? 1 : -1), {});
  const e = w.S.post('hit', 2, 0); e.who = v; const kneel = () => w.all.filter(a => a.re?.pose === 'squat').length;
  w.run(35); assert.ok(kneel() >= 1, 'still beside them after 35 s'); v.fell.state = 'treating'; w.run(6);
  assert.equal(kneel(), 0, 'the crew has the place to itself'); assert.ok(w.all.every(a => a === v || hy(a.x - v.x, a.z - v.z) > 1.2)); v.kdT = 0; v.fell = null; v.ab = 1; w.run(60); assert.ok(w.all.every(a => a === v || !a.re)); assert.equal(w.off, 0);
}
// 4. a parent takes the child along, and a friend stays at their side
{
  const w = world(), mum = w.add(1, 9, { _escort: true, strl: false }), c = w.add(1.4, 12.5, { g: mum, npc: { uuid: 'k', age: 7, guardianUuid: 'u0' } }); w.S.post('blast', 5, 0); let far = 0;
  w.run(9, t => { if (t > 4) far = Math.max(far, hy(mum.x - c.x, mum.z - c.z)); }); assert.ok(far < 1.6, 'never apart: ' + far); assert.ok(mum.z > 17 && c.z > 17, `${mum.z} ${c.z}`); w.run(40); assert.ok(!mum.re && !c.re);
}
// 5. who waits in a line comes back to the very place, the bench lets go first, the vendor stays
{
  const w = world(), q = w.add(1, 14, { wt: 1e9, pts: [1, 14], yaw: 1.2, gaitMode: 0 }), s = w.add(3.5, 15, { stall: 'x', wt: 1e9, pts: [3.5, 15] }), st = { trail: [1, 1], k: 'b' }, b = w.add(.5, 13, { sit: true, st, wt: 20 }); w.S.post('blast', 6, 0);
  w.run(2); assert.ok(b.wt <= .6 && b.sit, 'getting up'); b.sit = false; b.st = 0; b.wt = 0; w.run(3); assert.ok(Math.abs(q.z) > 16 && b.z > 15 && s.z === 15);
  w.run(90); assert.ok(!q.re && hy(q.x - 1, q.z - 14) < .01 && Math.abs(q.yaw - 1.2) < .1, 'back in line'); assert.equal(s.x, 3.5);
}
// 6. somebody who dodged off the kerb steps back onto the pavement before they stop to look or talk
{
  const w = world(), a = w.add(1, 4); w.S.post('danger', 2, 0, { vx: 0, vz: 6, who: w }); w.run(.6); assert.ok(a.re); a.x = -2.2; let on = 0; w.run(12, t => { if (!on && a.x >= 0) on = t; });
  assert.ok(on > 0 && on < 3.5, 'out of the road after ' + on); w.run(30); assert.ok(!a.re && a.x >= 0);
}
// 7. the car that frightened them blows up: whoever is calming down beside it runs again
{
  const w = world(); for (let i = 0; i < 6; i++) w.add(1 + (i % 3), -3 + i * 1.4); w.S.post('danger', 2, -8, { vx: 0, vz: 7, who: w }); w.run(4.5);
  w.S.post('blast', 5, 0); w.run(7); assert.ok(w.all.every(a => hy(a.x - 5, a.z) > 8), 'nobody stands by the fire ' + w.all.map(a => hy(a.x - 5, a.z).toFixed(1)));
}
// 9. a fist fight: somebody who steps in stands beside the two, palms out, and the one who fought back leaves off and walks away
{
  let P = 0, tries = 0, done = 0, posed = 0, close = 9;
  for (let k = 0; k < 40 && !done; k++) {
    const w = world(); w.all.length = 0; for (let i = 0; i < k; i++) w.add(2, 0); w.all.length = 0;
    const m = w.add(2, 1, { hs0: 1000 + k * 37 }); for (let i = 0; i < 9; i++) w.add(1 + (i % 3), (i & 1 ? 1 : -1) * (5 + i), { hs0: 7919 * (k + 3) * (i + 1) });
    let hit = 0; const foe = { x: 2, z: 0, on: () => true, hp: () => 90, quiet: () => (hit ? P - hit : 99), hit() { hit = P; } };
    w.R.struck(m, foe); hit = .01; if (m.re?.ph !== 'fight') continue; tries++;
    w.run(26, t => { P = t; for (const a of w.all) if (a.re?.pose === 'part') { posed++; close = Math.min(close, hy(a.x - foe.x, a.z - foe.z)); } if (posed && m.re?.ph !== 'fight') done = 1; });
    if (done) { w.run(50, t => { P = t; }); assert.ok(w.all.every(a => !a.re), 'all of them walk on ' + w.all.filter(a => a.re).map(a => a.re.ph)); assert.ok(hy(m.x - 2, m.z) > 3); }
    assert.equal(w.off, 0);
  }
  assert.ok(done && posed > 30 && close > .5 && close < 2, `steps in ${tries} ${posed} ${close}`);
  let n = 0; for (let i = 0; i < 4000; i++) if (steps(i * 7919, 3)) n++; assert.ok(n > 1000 && n < 1600, 'about one in three ' + n); assert.ok(!steps(1, 1, 12) && !steps(1, 1, 80));
}
// 10. patrol cars chase a car down the road: some look, some stop and watch or film from where they are, nobody runs or walks up
{
  const w = world(); for (let i = 0; i < 20; i++) w.add(1 + (i % 3), -20 + i * 2); let z = -60, went = 0; const acts = new Set(), at = new Map();
  w.run(9, () => { z += 14 * DT; w.S.post('pursuit', 8, z, { vx: 0, vz: 14, who: 'pursuit' }); for (const a of w.all) if (a.re) { acts.add(a.re.ph === 'watch' ? a.re.pose || 'watch' : a.re.act); if (a.re.ph === 'go' || a.re.ph === 'flee') went++; } });
  assert.ok(acts.has('glance') && (acts.has('watch') || acts.has('film')), [...acts].join()); assert.equal(went, 0); assert.equal(w.S.live().filter(e => e.kind === 'pursuit').length, 1, 'one chase is one event'); w.run(20); assert.ok(w.all.every(a => !a.re));
}
// 11. a driver dragged out: people keep away from it and talk about it
{ const w = world(); for (let i = 0; i < 12; i++) w.add(1 + (i % 3), -14 + i * 2.5); w.S.post('theft', 5, 0, { who: {} }); w.run(3); assert.ok(w.all.filter(a => a.re).length > 5); w.run(60); assert.ok(w.all.every(a => !a.re)); assert.equal(w.off, 0); }
// 12. somebody the player once hurt walks off (dread.js); nobody else is concerned, and somebody busy is not pulled away
{
  const w = world(), a = w.add(2, 5), b = w.add(3, 5), foe = { x: 2, z: 0 }; assert.ok(w.R.avoid(a, foe, { run: true, line: 'x' })); assert.ok(!w.R.avoid(a, foe)); w.run(5);
  assert.ok(a.z > 14 && a.top > 3, 'ran off ' + a.z); assert.equal(b.re, undefined); w.run(40); assert.ok(!a.re && w.off === 0);
}
// 8. nothing going on costs nothing and touches nobody
{ const w = world(), a = w.add(1, 1); w.run(1); assert.equal(a.re, undefined); assert.equal(w.R.busy, false); let n = 0; const t0 = process.hrtime.bigint(); while (n++ < 1e6) w.R.step(a, DT); const ms = Number(process.hrtime.bigint() - t0) / 1e6; assert.ok(ms < 400, 'a million idle steps ' + ms); }
const en = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8')); for (const l of LINES) assert.ok(en[l], 'English for ' + l);
// somebody seated is hit: at a table or behind a stall they cover their heads until it is over, from a bench they run
{
  const w = world(), a = w.add(2, 0, { sit: 1, st: { tableYaw: 0 } }), b = w.add(2, 20, { sit: 1, st: { k: 1 } }), foe = { x: 2, z: 1, on: () => true, quiet: () => 99, hit() {} };
  w.run(.1); w.R.struck(a, foe); assert.equal(a.re.ph, 'cower'); assert.equal(a.act.name, 'cover_head'); const at = [a.x, a.z]; w.run(2); assert.ok(a.sit); assert.deepEqual([a.x, a.z], at); w.run(8); assert.ok(!a.act, 'the arms come down again');
  let seed = 1; while (brave(seed, 34)) seed++; b.hs0 = seed; w.R.struck(b, foe); assert.notEqual(b.re.ph, 'cower'); assert.ok(b.re.up); assert.equal(b.re.act, 'flee');
}
// Both callers have finished reporting the crash. Their next two lines
// belong to the conversation, even if both have already used the phone.
{
  const w = world(), a = w.add(1, 8, { hs0: 4 }), b = w.add(2, 8, { hs0: 7 }), p = { x: 5, z: 0 };
  w.S.post('crash', p.x, p.z, {});
  const first = w.R.phone(a, p, 'first'), second = w.R.phone(b, p, 'second');
  w.run(2); assert.ok(first.ready() && second.ready()); first.stop(); second.stop();
  w.run(3);
  assert.equal(a.re.mate, b); assert.equal(b.re.mate, a);
  assert.equal(a.gl, a.re.line); assert.equal(b.gl, 'second');
  w.run(2); assert.equal(b.gl, b.re.line);
  assert.deepEqual(w.said, ['first', 'second', a.re.line, b.re.line]);
}
// A call has already begun in the half second before its pose is visible.
{
  const w = world(), a = w.add(1, 8, { hs0: 4 }), p = { x: 5, z: 0 };
  w.S.post('crash', p.x, p.z, {});
  const first = w.R.phone(a, p, 'first');
  w.run(2); first.stop(); w.run(1.9);
  const b = w.add(2, 8), call = w.R.phone(b, p, 'second');
  w.run(2);
  assert.ok(call.on() && call.ready()); assert.equal(b.gl, 'second'); assert.equal(b.re.mate, null);
}
// Face somebody with room to stand on the same level, even when the
// nearest pair of map coordinates belongs to somebody on a walkway above.
for (const [x, y] of [[1.15, 0], [1.65, 3]]) {
  const w = world(), a = w.add(1, 8, { hs0: 4 }), b = w.add(x, 8, { hs0: 7, y });
  const c = w.add(2.3, 8, { hs0: 11 }), p = { x: 5, z: 0 };
  w.S.post('crash', p.x, p.z, {});
  const calls = [a, b, c].map(u => w.R.phone(u, p, 'report'));
  w.run(2); for (const call of calls) call.stop();
  w.run(3); assert.equal(a.re.mate, c); assert.equal(c.re.mate, a);
}
// Only somebody who actually goes to help counts. A pedestrian still
// crossing, or a vendor staying at the stall, leaves the next two free
// to approach and call. Keep the event and volunteers' choices fixed.
for (const busy of [{ _crossWalk: true }, { stall: 'shop', st: {} }]) {
  const w = world(), v = w.add(2, 0, { kdT: 9 });
  const first = w.add(busy._crossWalk ? 4.25 : 1, 4, { ...busy, hs0: 1 });
  const helper = w.add(2, 3, { hs0: 1 }), caller = w.add(2, -4, { hs0: 5 });
  const e = w.S.post('hit', 2, 0, { who: v }); e.id = 1;
  w.run(.1);
  assert.equal(first.re.act, busy._crossWalk ? 'glance' : 'watch');
  assert.equal(helper.re.act, 'help');
  assert.equal(caller.re.act, 'call');
  w.run(4);
  assert.equal(helper.re.pose, 'squat');
  assert.equal(caller.re.pose, 'call');
}
// A shopper carrying a bag in each hand can stay by the patient.
// Someone with a free hand should raise the phone instead.
{
  const w = world(), v = w.add(2, 0, { kdT: 9 });
  const h = w.add(1, 4, { hs0: 1 }), busy = w.add(2, 3, { hs0: 1, carry: { w: .082 }, sbg: 1 });
  const caller = w.add(2, -4, { hs0: 5, carry: { w: .082 } });
  const e = w.S.post('hit', 2, 0, { who: v }); e.id = 1;
  w.run(.1);
  assert.equal(h.re.act, 'help');
  assert.equal(busy.re.act, 'watch');
  assert.equal(caller.re.act, 'call');
  assert.ok(w.R.busyness(h) > w.R.busyness(caller));
  w.run(4);
  assert.equal(caller.re.pose, 'call');
}
// Two people can meet at exactly the same point as one of them
// gets up. The helper backs away on the pavement, without dividing
// by the distance to the person who has just stood up.
{
  const w = world(), v = w.add(2, 0, { kdT: 9 });
  const h = w.add(1, 4, { hs0: 1 });
  const e = w.S.post('hit', 2, 0, { who: v }); e.id = 1;
  w.run(4);
  assert.equal(h.re.pose, 'squat');
  v.x = h.x; v.z = h.z; v.kdT = DT / 2;
  w.run(1.9);
  assert.ok(Number.isFinite(h.x + h.z + h.yaw));
  assert.ok(hy(v.x - h.x, v.z - h.z) > .55);
  assert.equal(w.off, 0);
}
// The person can be knocked further along the pavement while a
// helper is approaching. Wait for the landing and close the new gap.
{
  const w = world(), v = w.add(2, 0, { kdT: 9 });
  const h = w.add(1, 4, { hs0: 1 });
  const e = w.S.post('hit', 2, 0, { who: v }); e.id = 1;
  w.run(4);
  assert.equal(h.re.pose, 'squat');
  v.kdA = true;
  w.run(.45, () => {
    v.z += 4 * DT;
    assert.notEqual(h.re.pose, 'squat');
  });
  v.kdA = false;
  w.run(2);
  assert.equal(h.re.pose, 'squat');
  const gap = hy(v.x - h.x, v.z - h.z);
  assert.ok(gap > .4 && gap < 1.3);
}
// Helpers arriving on the same side must not kneel inside each other.
// They also need to leave room while moving past the patient's head.
for (const poles of [[], [[1.28, -1.35]]]) {
  const w = world({ poles }), v = w.add(2, 0, { kdT: 9 });
  const a = w.add(1, 4, { cmp: v.npc.uuid }), b = w.add(1, -4, { cmp: v.npc.uuid });
  const e = w.S.post('hit', 2, 0, { who: v }); e.id = 1;
  let gap = Infinity, clear = Infinity, together = 0;
  w.run(6, () => {
    if (a.re?.pose === 'squat' && b.re?.pose === 'squat') {
      gap = Math.min(gap, hy(a.x - b.x, a.z - b.z)); together++;
    }
    for (const h of [a, b]) clear = Math.min(clear, hy(h.x - v.x, h.z - v.z));
  });
  assert.ok(together * DT > 1);
  assert.ok(gap > .58, 'gap between helpers ' + gap);
  assert.ok(clear > .4, 'steps on the patient ' + clear);
}
// After a short backward step they can see the response, including
// when the pavement ends or a pole stands directly behind them.
for (const other of ['normal', 'kerb', 'pole']) {
  const poles = [], w = world({ poles }), v = w.add(2, 0, { kdT: 9 });
  const h = w.add(1, 4, { hs0: 1 });
  const e = w.S.post('hit', 2, 0, { who: v }); e.id = 1;
  w.run(4);
  assert.equal(h.re.pose, 'squat');
  const x = h.x = other === 'kerb' ? .001 : 1, z = h.z = 0;
  h.yaw = Math.PI / 2;
  v.x = x + .56; v.z = z; v.kdT = DT / 2;
  if (other === 'pole') poles.push([x - .35, z]);
  let turn = 0;
  w.run(1, () => {
    turn = Math.max(turn, Math.abs(h.yaw - Math.PI / 2));
  });
  assert.ok(turn < .01);
  assert.equal(w.off, 0);
  if (other === 'normal') assert.ok(Math.abs(hy(v.x - h.x, v.z - h.z) - .9) < .01);
  else assert.ok(hy(h.x - x, h.z - z) < .01);
}
// A helper may arrive after the witnesses have all stopped.
for (const reported of [false, true]) {
  const w = world(), v = w.add(2, 0, { kdT: 9 });
  const busy = w.add(1, 4, { hs0: 2, carry: { w: .082 }, sbg: 1 });
  const a = w.add(1, -4, { hs0: 2 }), b = w.add(2, 5, { hs0: 8 });
  const h = w.add(2, 3, { hs0: 1 });
  const caller = reported && w.add(2, -6, { hs0: 5 });
  const e = w.S.post('hit', 2, 0, { who: v }); e.id = 1;
  w.run(.1);
  assert.equal(a.re.act, 'watch');
  assert.equal(b.re.act, 'watch');
  assert.equal(h.re.act, 'help');
  w.run(4);
  assert.equal(h.re.pose, 'squat');
  assert.equal(busy.re.pose, null);
  assert.equal([a, b].filter(p => p.re.pose === 'call').length, reported ? 0 : 1);
  if (caller) assert.equal(caller.re.pose, 'call');
}
// This witness does not feel able to approach the patient. Calling
// from a safe distance is still possible, unless the crew is there.
for (const treating of [false, true]) {
  const w = world(), v = w.add(2, 0, { kdT: 9, fell: treating && { state: 'treating' } });
  const a = w.add(1, -4, { hs0: 2 });
  const e = w.S.post('hit', 2, 0, { who: v }); e.id = 1;
  w.run(.1);
  assert.equal(a.re.act, 'watch');
  w.run(4);
  assert.equal(a.re.pose, treating ? null : 'call');
}
console.log('street reactions ok');
