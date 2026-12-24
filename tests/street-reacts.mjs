// What people do when something happens in the street: public/npc/street-reacts.js. Run: node tests/street-reacts.mjs
// A straight street: a pavement 4 m wide (x 0 to 4) between shop fronts and the carriageway, everybody walking along it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createStreetEvents } from '../public/npc/street-events.js';
import { createReacts, LINES } from '../public/npc/street-reacts.js';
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
// 8. nothing going on costs nothing and touches nobody
{ const w = world(), a = w.add(1, 1); w.run(1); assert.equal(a.re, undefined); assert.equal(w.R.busy, false); let n = 0; const t0 = process.hrtime.bigint(); while (n++ < 1e6) w.R.step(a, DT); const ms = Number(process.hrtime.bigint() - t0) / 1e6; assert.ok(ms < 400, 'a million idle steps ' + ms); }
const en = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8')); for (const l of LINES) assert.ok(en[l], 'English for ' + l);
console.log('street reactions ok');
