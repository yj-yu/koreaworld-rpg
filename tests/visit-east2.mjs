// Ice fishing at Hwacheon, the snow festival of Taebaeksan, the light and boats of Woryeonggyo, Dano in Gangneung: calendar, handling, real map.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Matrix4, Vector3, Ray } from 'three';
import { personDouble, rigs } from './helpers/person-double.mjs';
import { visit, inBuilding, onRoad, wet } from './helpers/east-world.mjs';
import { EAST } from '../public/visit/east/list.js';
import { PLACES } from '../public/visit/places.js';
import * as W from '../public/visit/east/when.js';
import * as Ice from '../public/visit/east/icefish/plan.js';
import * as Snow from '../public/visit/east/snowfest/plan.js';
import * as Moon from '../public/visit/east/moonbridge/plan.js';
import * as Dano from '../public/visit/east/danoje/plan.js';
import { createCast, createPair, pose, wrestle } from '../public/visit/east/danoje/dance.js';

const day = (y, m, d, h = 12) => ({ ...W.dateOf(W.dayNumber(y, m, d)), h }), IDS = ['icefish', 'snowfest', 'moonbridge', 'danoje'];
for (const id of IDS) assert.equal(PLACES.filter(p => p.id === id).length, 1);

// ---- days as announced
assert.ok(!Ice.inSeason(day(2027, 1, 8)) && Ice.inSeason(day(2027, 1, 9)) && Ice.inSeason(day(2027, 1, 31)) && !Ice.inSeason(day(2027, 2, 1))); assert.equal(W.dateOf(Ice.nextFirst(day(2026, 12, 26))).md, '0109'); assert.ok(Ice.isOpen(day(2027, 1, 9, 20.9)) && !Ice.isOpen(day(2027, 1, 9, 21)));
assert.ok(!Snow.inSeason(day(2027, 1, 29)) && Snow.inSeason(day(2027, 1, 30)) && Snow.inSeason(day(2027, 2, 9)) && !Snow.inSeason(day(2027, 2, 10))); assert.ok(Snow.inContest(day(2027, 1, 22)) && Snow.inContest(day(2027, 1, 29)) && !Snow.inContest(day(2027, 1, 21)));
const art = (...d) => !!W.program(Moon.LIGHT, day(...d)), jet = (...d) => !!W.program(Moon.FOUNTAIN, day(...d)); assert.ok(art(2026, 12, 26, 20.1) && !art(2026, 12, 28, 20.1) && !art(2026, 10, 3, 20.1) && art(2026, 10, 3, 20.6)); assert.ok(jet(2026, 5, 2, 12.1) && !jet(2026, 5, 4, 12.1) && jet(2026, 8, 4, 20.1) && !jet(2026, 12, 26, 12.1) && !jet(2026, 5, 2, 12.2));
assert.ok(Moon.boatsOut(day(2026, 12, 26, 23.5)) && !Moon.boatsOut(day(2026, 12, 27, 23.5)) && !Moon.boatsOut(day(2026, 12, 28, 11)));
assert.ok(Dano.inSeason(day(2026, 6, 15)) && Dano.inSeason(day(2026, 6, 22)) && !Dano.inSeason(day(2026, 6, 14)) && !Dano.inSeason(day(2026, 6, 23))); assert.equal(Dano.nextDano(day(2026, 12, 26)).md, '0609'); assert.equal(Dano.nextDano(day(2032, 1, 1)), null);
{ const lunar = new Intl.DateTimeFormat('en-u-ca-dangi', { timeZone: 'UTC', month: 'numeric', day: 'numeric' }); for (const [y, md] of Object.entries(Dano.DANO)) assert.equal(lunar.format(Date.UTC(y, md.slice(0, 2) - 1, md.slice(2))), '5/5', y); }

// ---- the hole: an even hand is bitten sooner than a hasty one, a late strike loses the fish, slack line too
function fish(gap, react = .4, pull = .5) { const h = Ice.createHole(() => .5); let last = -9, bitten = 0; for (let t = 0; t < 240; t += .05) { const e = h.step(.05); if (e === 'bite') bitten = t; if (h.state === 'done') return { t, h }; const due = { skim: .3, wait: gap, bite: 9, pull }[h.state]; if (h.state === 'bite' ? t - bitten >= react : due && t - last >= due) { h.press(); last = t; } } return { t: 240, h }; }
{ const good = fish(1.1), slow = fish(4), hasty = fish(.3), late = fish(1.1, 1.6), slack = fish(1.1, .4, 3); assert.ok(good.t < 30, `caught after ${good.t} s`); for (const r of [slow, hasty, late, slack]) assert.equal(r.t, 240); assert.ok(good.h.size >= 20 && good.h.size <= 35); good.h.again(); assert.equal(good.h.state, 'sink'); }
// ---- the block: from the top down, hasty strokes chip only
{ const run = gap => { const b = Snow.createBlock(); let n = 0; while (b.done < b.all && n < 500) { b.step(gap); b.stroke(); n++; } return n; }; assert.equal(run(.5), Snow.PIECES.length); assert.ok(run(.2) > Snow.PIECES.length * 1.4); assert.ok(Snow.PIECES[Snow.ORDER[0]][1] > Snow.PIECES[Snow.ORDER.at(-1)][1]); }
// ---- the sled: downhill faster and faster, stops on the flat before its end
{ const s = Snow.createSled(1); let n = 0; while (s.step(1 / 60) && n++ < 3600); const { top, long, out } = Snow.RUN; assert.ok(s.s > top + long && s.s < top + long + out, `stops at ${s.s}`); assert.ok(s.top > 7 && s.top < 10.1, `${s.top} m/s`); assert.ok(s.t < 20); }
// ---- the swing: pushes at the turning points raise it to the bell, pushes at any time do not
{ const swing = when => { const s = Dano.createSwing(); for (let t = 0, l = -9; t < 90; t += 1 / 60) { if (when(s, t, l)) { s.push(); l = t; } s.step(1 / 60); } return s; }, good = swing((s, t, l) => t - l > .8 && Math.abs(s.v) < .12), blind = swing((s, t, l) => t - l > .37); assert.ok(good.rang && good.best < 100, `best ${good.best}`); assert.ok(blind.best < good.best * .8, `blind ${blind.best}`); }
// ---- the mask play and the wrestlers: inside the ring, no jumps
{ const cast = createCast(), last = {}; for (let t = 0; t < Dano.PLAY_SECONDS; t += .05) { const s = pose(cast, t); for (const p of cast) { if (!p.on) { delete last[p.id]; continue; } assert.ok(Math.hypot(p.x, p.z) < 6.3, `${s.id} ${p.id}`); const l = last[p.id]; if (l?.s === s.id) assert.ok(Math.hypot(p.x - l.x, p.z - l.z) < .35, `${s.id} ${p.id} jumps at ${s.t}`); last[p.id] = { s: s.id, x: p.x, z: p.z }; } }
  const pair = createPair(); for (let t = 0; t < 72; t += .1) { wrestle(pair, t); for (const p of pair) assert.ok(Math.hypot(p.x, p.z) < 2 && Number.isFinite(p.lean)); } }
// ---- a boat never leaves the water and turns to where it is pointed
{ const b = Moon.createBoat(0, 0, 0), free = x => x < 20; let bumps = 0; for (let i = 0; i < 1200; i++) { if (b.step(.05, Math.PI / 2, 1.5, free)) bumps++; assert.ok(b.x < 20); } assert.ok(bumps > 0 && b.x > 15 && Math.abs(b.yaw - Math.PI / 2) < .05); }
assert.ok(Math.abs(Moon.LONG - 323) < 3, 'the modelled part of the bridge'); assert.ok(Math.hypot(...Moon.along(Moon.LONG * .6, 0).slice(2)) > .999);
for (const [, f] of Moon.ART) for (let i = 0; i < 200; i++) { const [hex, k] = f(i / 200, (i % 4) / 3, i); assert.ok(hex >= 0 && k > 0 && k < 1.5); }

// ---- on the map: the ice lies on the river, its gate on the bank
const F = Ice.layField(wet); assert.ok(F); for (const [x, z] of Ice.HOLES) assert.ok(wet(F.x + x, F.z + z), 'a hole over the river'); assert.ok(!wet(F.x - F.bank, F.z) && F.bank < 90); assert.equal(Ice.layField(() => false), null, 'no water, no ice');

// ---- every module for real, in and out of its season
const RUN = [['icefish', 2027, 1, 9, 12], ['icefish', 2026, 12, 26, 12], ['snowfest', 2027, 1, 30, 12], ['snowfest', 2027, 1, 24, 12], ['snowfest', 2026, 12, 26, 12], ['moonbridge', 2026, 12, 26, 20.01], ['moonbridge', 2026, 5, 2, 12.01], ['danoje', 2026, 6, 19, 18.01], ['danoje', 2026, 6, 19, 13], ['danoje', 2026, 12, 26, 12]];
for (const [id, ...at] of RUN) {
  const [, lat, lon, , load] = EAST.find(e => e[0] === id), w = await visit(id, load, lat, lon); w.set(...at); w.run(6, 1 / 90); assert.ok(w.mesh(), id + ' is built'); const mb = [...w.shown].reduce((n, o) => n + Object.values(o.geometry.attributes).reduce((a, b) => a + b.array.byteLength, 0), 0) / 1e6;
  assert.ok(w.triangles() <= 20000, `${id} ${w.triangles()} triangles`); assert.ok(mb <= 2, `${id} ${mb} MB`); assert.ok([...w.shown].filter(o => o.visible).length <= 2, id + ' draws'); w.run(30, 1 / 90, .1); assert.ok(w.mesh().skeleton.boneMatrices.every(Number.isFinite), id + ' bones');
  if (process.env.SHOW) console.log(id, at.join(' '), w.triangles(), mb.toFixed(2), w.P.crowd?.F.length, w.said);
  w.go(w.pos.x + 3000, w.pos.z).run(1); assert.equal(w.shown.size, 0, id + ' is put away'); assert.equal(w.G.streamer.collider.extra.length, 0); w.P.dispose();
}
const open = async (id, ...at) => { const [, lat, lon, , load] = EAST.find(e => e[0] === id), w = await visit(id, load, lat, lon); w.set(...at).run(6); w.press = async (i, why = i) => { const o = w.offers().find(o => o.icon === i); assert.ok(o, `${id}: ${why}`); o.run(); await new Promise(r => setTimeout(r, 20)); }; w.sit = s => { for (let t = 0; t < s; t += .05) { w.G.st.seat?.(.05); w.run(.05); } }; return w; };
// ---- a ticket, a hole, a fish
{ const w = await open('icefish', 2027, 1, 9, 12); const at = w.P.gate; assert.ok(!wet(F.x + at.x, F.z + at.z)); w.go(F.x + at.x + 1.4, F.z + at.z); await w.press('🎫'); assert.equal(w.won, 1e6 - Ice.FEE); const h = Ice.HOLES.find(h => { w.go(F.x + h[0], F.z + h[1] + .8); return w.offers().some(o => o.icon === '🎣'); }); assert.ok(h, 'a free hole'); await w.press('🎣'); assert.ok(w.P.ride && w.P.hole); for (let i = 0; i < 3; i++) await w.press('🥄'); w.sit(2.5); assert.equal(w.P.hole.state, 'wait'); w.G.keys = new Set(['KeyW']); w.sit(.2); assert.ok(!w.P.ride && !w.G.st.seat, 'walking gets up'); w.P.dispose(); }
// ---- the sled run lies on free ground and carries the player down
{ const w = await open('snowfest', 2027, 1, 30, 12), r = w.P.run; for (let s = 0; s < 55; s += 3) { const x = r.x + Math.sin(r.a) * s, z = r.z + Math.cos(r.a) * s; assert.ok(!wet(x, z) && !inBuilding(x, z, .5) && !onRoad(x, z), `sled run free at ${s} m`); } const b = w.P.spot.block; w.go(b.x, b.z + 1.2); for (let i = 0; i < Snow.PIECES.length; i++) { await w.press('⛏️'); w.run(.45); } assert.equal(w.P.cube.done, w.P.cube.all); assert.ok(w.said.some(s => s.includes('토끼')));
  w.go(r.x + Math.sin(r.a) * 1.2, r.z + Math.cos(r.a) * 1.2); w.pos.y = 3 + Snow.RUN.high; const from = [w.pos.x, w.pos.z]; await w.press('🛷'); w.sit(20); assert.ok(!w.P.ride && Math.hypot(w.pos.x - from[0], w.pos.z - from[1]) > 30); w.P.dispose(); }
// ---- a boat for hire
{ const w = await open('moonbridge', 2026, 12, 26, 20.5), d = w.P.dock; assert.ok(!wet(d.x, d.z) && wet(d.wx, d.wz), 'the landing is at the shore'); w.G.camera.rotation.set(0, d.yaw + Math.PI, 0); w.G.camera.updateMatrixWorld(); w.go(d.x, d.z); await w.press('🌙'); assert.ok(w.P.mine, 'on the water'); w.sit(12); assert.ok(Math.hypot(w.P.mine.x - d.wx, w.P.mine.z - d.wz) > 9 && wet(w.P.mine.x, w.P.mine.z));
  // The last part is the hired boat. Check the shoe landmarks against the actual moving hull.
  const { mesh } = w.P.R, { position, skinIndex } = mesh.geometry.attributes, boat = mesh.skeleton.bones.length - 1;
  const frame = new Matrix4().fromArray(mesh.skeleton.boneMatrices, boat * 16).invert(), act = w.P.ride.act;
  const point = i => new Vector3().fromBufferAttribute(position, i), hull = [];
  for (let i = 0; i < position.count; i += 3) if (skinIndex.getX(i) === boat) hull.push([point(i), point(i + 1), point(i + 2)]);
  // The first two passing boats have an adult and a child. Their simple legs move with the bench.
  for (const b of [1, 4]) {
    const local = new Matrix4().fromArray(mesh.skeleton.boneMatrices, 16 * b).invert().multiply(new Matrix4().fromArray(mesh.skeleton.boneMatrices, 16 * (b + 1)));
    let low = Infinity;
    for (let i = 0; i < position.count; i++) if (skinIndex.getX(i) === b + 1) low = Math.min(low, point(i).applyMatrix4(local).y);
    assert.ok(Math.abs(low - .12) < .025, 'passenger above the floor of boat ' + b);
  }
  // Keep an ordinary seat running with the same crossed-leg clip to check disembarkation.
  const seat = { sit: true, st: { seatHeight: act.sit } }, ordinary = personDouble({ body: 'm' }, { scale: 1, seed: 2166136261 });
  ordinary.acts.start('tread', { seconds: 10 }); ordinary.acts.start(act.do, { seconds: 10 });
  for (let i = 0; i < 20; i++) ordinary.step(.05, 0, null, seat);
  assert.ok(Math.abs(ordinary.joints['Toe.R'].quaternion.x) > .3, 'ordinary seats keep their clip');
  let passenger;
  for (const [rig, scale] of [['man', 1], ['woman', .9], ['heavy man in a puffer', 1.11], ['child', .71]]) {
    const p = personDouble({ body: rig === 'woman' ? 'f' : 'm' }, { rig, scale, seed: 2166136261 }), { marks, bodyY, bones } = rigs[rig];
    p.obj.position.copy(w.pos).sub(mesh.position); p.obj.rotation.y = w.G.st.yaw;
    if (rig === 'man') { passenger = p; p.acts.start('tread', { seconds: 10 }); } // boarding from water
    p.acts.start(act.do, { arg: act.arg, seconds: 10 });
    for (let i = 0; i < 20; i++) p.step(.05, 0, null, seat);
    const at = name => p.joints[name].getWorldPosition(new Vector3()).applyMatrix4(frame);
    for (const side of ['L', 'R']) {
      const foot = at('Foot.' + side), ray = new Ray(new Vector3(foot.x, 1.3, foot.z), new Vector3(0, -1, 0));
      let floor = -Infinity;
      for (const tri of hull) { const hit = ray.intersectTriangle(...tri, false, new Vector3()); if (hit) floor = Math.max(floor, hit.y); }
      assert.ok(Math.abs(p.joints['Toe.' + side].quaternion.w) > .9999, rig + ' uncurls both toes');
      assert.ok(at('LowerLeg.' + side).y < at('Hips').y + .18, rig + ' knees below the chest');
      assert.ok(foot.z > 0 && Math.abs(foot.y - floor - (bodyY - bones.Body.p[1] + .067 * marks.size) * scale) < .004, rig + ' feet on the floor');
    }
  }
  await w.press('🌙', 'back'); assert.ok(!w.P.ride && !w.G.st.seat && !wet(w.pos.x, w.pos.z));
  assert.doesNotThrow(() => act.arg.poseRide({ arg: act.arg }), 'lets go on the shore');
  for (const p of [ordinary, passenger]) {
    p.acts.stop('tread'); p.acts.stop(act.do);
    for (let i = 0; i < 16; i++) p.step(.05, 1);
  }
  for (const n of ['LowerLeg.R', 'Foot.R', 'Toe.R']) assert.deepEqual(passenger.joints[n].quaternion.toArray(), ordinary.joints[n].quaternion.toArray(), n + ' walks freely');
  w.P.dispose(); }
// ---- the swing
{ const w = await open('danoje', 2026, 6, 19, 13), s = w.P.spot.swing, [x, z] = [w.P.R.mesh.position.x + s.x, w.P.R.mesh.position.z + s.z]; for (const k in w.P.spot) { const q = w.P.spot[k]; assert.ok(!wet(w.P.R.mesh.position.x + q.x, w.P.R.mesh.position.z + q.z), k + ' on dry ground'); } w.go(x, z); await w.press('🎏'); assert.ok(w.P.swing); w.sit(3); w.G.keys = new Set(['KeyS']); w.sit(.2); assert.ok(!w.P.swing && w.said.some(s => s.includes('각도'))); w.P.dispose(); }
for (const f of ['ride.js', ...IDS.flatMap(d => fs.readdirSync('public/visit/east/' + d).map(f => d + '/' + f))]) assert.ok(!/[\u2013\u2014\u00b7]/.test(fs.readFileSync('public/visit/east/' + f, 'utf8')), f);
console.log(`visit-east2 ok: ${IDS.length} sights, ${RUN.length} days played`);
