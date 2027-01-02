// Ice fishing at Hwacheon, the snow festival of Taebaeksan, the light and boats of Woryeonggyo, Dano in Gangneung: calendar, handling, real map.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ChunkCollider, triHitY } from '../src/streamer.js';
import { Matrix4, Vector3, Ray, Quaternion } from 'three';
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

// A beginner can recover from tapping too fast. A bad rhythm should
// delay a bite, never build up minutes of invisible negative progress.
{
  const h = Ice.createHole(() => .5);
  for (let i = 0; i < Ice.SKIM; ++i) h.press();
  h.step(2);
  for (let i = 0; i < 80; ++i) { h.step(.15); h.press(); }
  assert.equal(h.state, 'wait');
  for (let i = 0; i < 12 && h.state === 'wait'; ++i) { h.step(1); if (h.state === 'wait') h.press(); }
  assert.equal(h.state, 'bite');
}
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
  if (id === 'icefish' && w.P.crowd.F.length) {
    const { aWave, position, skinIndex } = w.mesh().geometry.attributes;
    // WebGPU expands the lamp weight to four bytes per vertex.
    const bytes = mb * 1e6 - aWave.array.byteLength + aWave.count * 4;
    assert.ok(bytes <= 2e6, 'ice with the WebGPU attribute layout: ' + bytes);
    const lamps = [], support = [], centres = new Set();
    for (let i = 0; i < position.count; i++) {
      if (skinIndex.getX(i) !== 0) continue;
      const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
      if (Math.abs(y - w.P.field.top - .014) < 1e-5) centres.add(x.toFixed(3) + ',' + z.toFixed(3));
      if (y > w.P.field.top + 3) (aWave.getX(i) < -.5 ? lamps : support).push([x,y,z]);
    }
    for (const [x,z] of Ice.HOLES)
      assert.ok(centres.has(x.toFixed(3) + ',' + z.toFixed(3)), 'water at the line end in every hole');
    assert.ok(lamps.length, 'paper fish still light up');
    assert.ok(lamps.every(([x,y,z]) => support.some(([u,v,w]) =>
      Math.abs(x-u) < .12 && Math.abs(v-y) < .27 && Math.abs(z-w) < .39)), 'every lantern hangs on a cable');
  }
  if (id === 'moonbridge') {
    const { x, z, wx, wz, yaw } = w.P.dock, c = new ChunkCollider(), y = w.P.R.mesh.position.y;
    c.extra = w.G.streamer.collider.extra;
    const point = (u, v) => ({ x: (x + wx) / 2 + Math.cos(yaw) * u + Math.sin(yaw) * v,
      z: (z + wz) / 2 - Math.sin(yaw) * u + Math.cos(yaw) * v, y });
    const top = (p, h) => assert.ok(Math.abs(c.roofAt(p.x, p.z, y, 10) - h) < .003, 'moonboat landing ' + h);
    for (const v of [-3.9, 0, 3.9]) top(point(0, v), y + .46);
    for (const u of [-1.1, 1.1]) for (const v of [-3, 0, 3]) top(point(u, v), y + .7);
    for (const p of [point(1.45, 0), point(0, 4.5), point(0, -5)]) {
      assert.equal(c.roofAt(p.x, p.z, y, 10), -Infinity, 'open water and the disembarkation point stay clear');
      assert.ok(!c.hits(p, .12));
    }
    const sign = point(0, -6.5);
    top(sign, w.K.ground(sign.x, sign.z) + 1.9);
    assert.ok(c.hits(sign, .15));
  }
  if (id === 'danoje') {
    const c = new ChunkCollider(), origin = w.P.R.mesh.position;
    c.extra = w.G.streamer.collider.extra;
    const xyz = (k, u = 0, v = 0) => {
      const p = w.P.spot[k];
      return { x: origin.x + p.x + u, y: origin.y + p.y, z: origin.z + p.z + v };
    };
    const top = (p, h, step = 4) => assert.ok(Math.abs(c.roofAt(p.x, p.z, p.y, step) - p.y - h) < .005, 'Dano surface ' + h);
    top(xyz('board'), 1.9);
    assert.ok(c.hits(xyz('board'), .2));
    assert.ok(!c.hits(xyz('board', 0, .9), .3));
    for (const key of ['wash', 'cake']) {
      const pole = xyz(key, 1.6, 1.2);
      assert.ok(!c.hits(xyz(key, 0, .9), .3), 'the path under the tent stays open');
      if (!Dano.inSeason(w.P.day)) {
        assert.ok(!c.hits(pole, .15));
        assert.equal(c.roofAt(pole.x, pole.z, pole.y, 4), -Infinity);
        continue;
      }
      assert.ok(c.hits(pole, .15), 'tent pole');
      top(xyz(key), key === 'cake' ? .76 : .75, 1);
      // Sample the actual still mesh along both slopes and near the support posts.
      const { attributes: { position }, index } = w.P.R.mesh.geometry;
      const offset = i => (index ? index.getX(i) : i) * 3;
      for (const [u, v, height] of [[0, 0, 2.95], [0, .625, 2.625], [-.875, 0, 2.625], [1.6, -1.2, 2.321]]) {
        const p = xyz(key, u, v);
        top(p, height);
        let surface = -Infinity;
        for (let i = 0; i < (index?.count ?? position.count); i += 3) {
          const y = triHitY(position.array, offset(i), offset(i + 1), offset(i + 2), p.x - origin.x, p.z - origin.z);
          if (y > surface) surface = y;
        }
        assert.ok(Math.abs(surface + origin.y - p.y - height) < .005, key + ' roof meets feet at ' + [u, v]);
      }
    }
  }
  w.go(w.pos.x + 3000, w.pos.z).run(1); assert.equal(w.shown.size, 0, id + ' is put away'); assert.equal(w.G.streamer.collider.extra.length, 0); w.P.dispose();
}
const open = async (id, ...at) => { const [, lat, lon, , load] = EAST.find(e => e[0] === id), w = await visit(id, load, lat, lon); w.set(...at).run(6); w.press = async (i, why = i) => { const o = w.offers().find(o => o.icon === i); assert.ok(o, `${id}: ${why}`); o.run(); await new Promise(r => setTimeout(r, 20)); }; w.sit = s => { for (let t = 0; t < s; t += .05) { w.G.st.seat?.(.05); w.run(.05); } }; return w; };
// Compare the actual animated tip and both ends of the line in field space.
function checkLine(w) {
  const bones = w.mesh().skeleton.boneMatrices;
  const on = (bone, y, z) => new Vector3(0, y, z).applyMatrix4(new Matrix4().fromArray(bones, bone * 16));
  assert.ok(bones.subarray(16, 6 * 16).every(Number.isFinite), 'no invalid fishing transforms');
  const foot = w.pos.clone().sub(w.mesh().position);
  assert.ok(foot.distanceTo(on(5, 0, 0)) < .001, 'stool is under the player on the ice');
  assert.ok(on(1, .34, .5).distanceTo(on(2, 0, 0)) < .001, 'line starts at the moving tip');
  if (w.P.hole.state === 'done' || w.P.hole.state === 'pull' && w.P.hole.up >= Ice.PULL - 1) {
    assert.ok(on(3, 0, .17).distanceTo(on(2, -1, 0)) < .001, 'the moving mouth stays on the hook');
  }
  if (w.P.hole.state === 'wait' || w.P.hole.state === 'bite') {
    const end = on(2, -1, 0), bob = on(4, 0, 0);
    assert.ok(Math.hypot(end.x - bob.x, end.z - bob.z) < .001, 'line reaches the ice hole');
  }
}
function checkGrip(w) {
  const act = w.P.ride.act, mesh = w.mesh();
  const rod = new Matrix4().fromArray(mesh.skeleton.boneMatrices, 16);
  const handle = new Vector3().applyMatrix4(rod);
  const shaft = new Vector3(0, .08, .12).transformDirection(rod);
  for (const [rig, scale] of [['woman', .9], ['man', 1], ['heavy man in a puffer', 1.11]]) {
    const p = personDouble({ body: rig === 'woman' ? 'f' : 'm' }, { rig, scale, seed: 2166136261 });
    p.obj.position.copy(w.pos).sub(mesh.position);
    p.obj.rotation.y = w.G.st.yaw;
    p.acts.start(act.do, { side: act.side, arg: act.arg, seconds: 10 });
    for (let i = 0; i < 15; i++) p.step(.05, 0, null, { sit: true, st: { seatHeight: act.sit } });
    assert.ok(!p.acts.needs().some(n => n.name === 'fishing-rod'), rig + ' carries only the ice rod');
    // Reconstruct the grip from the right hand's rest landmarks.
    const { bones, marks } = rigs[rig], at = n => new Vector3().fromArray(bones[n + '.R'].p);
    const fingers = at('Middle2').sub(at('Wrist'));
    const normal = at('Index2').sub(at('Pinky2')).cross(fingers).normalize();
    const axis = fingers.clone().cross(normal).normalize();
    const wrist = p.joints['Wrist.R'], rot = wrist.getWorldQuaternion(new Quaternion())
      .multiply(new Quaternion().fromArray(bones['Wrist.R'].q).invert());
    const grip = fingers.multiplyScalar(.98).addScaledVector(normal, .03 * marks.size)
      .multiplyScalar(scale).applyQuaternion(rot).add(wrist.getWorldPosition(new Vector3()));
    assert.ok(p.obj.worldToLocal(handle.clone()).z * scale >= .39, rig + ' grip clear of the chest');
    assert.ok(grip.distanceTo(handle) < .005, rig + ' grip on the short rod');
    assert.ok(axis.applyQuaternion(rot).angleTo(shaft) < .03, rig + ' grip follows the tilt');
    p.dispose();
  }
}
// A nearby walker can load the booth before the river tile. Arriving
// from the phone must still allow a single, correctly priced start.
for (const ready of [true, false]) {
  const [, lat, lon, , load] = EAST.find(e => e[0] === 'icefish');
  const w = await visit('icefish', load, lat, lon), cover = w.G.coverAt;
  w.G.coverAt = () => 0;
  w.set(2027, 1, 10, 12).run(3);
  const booth = w.mesh();
  assert.ok(booth);
  w.run(2);
  assert.ok(w.mesh() === booth, 'no repeated field search while passing the booth');
  if (ready) w.G.coverAt = cover;
  const { THINGS, goThing } = await import('../public/ui/things-to-do.js');
  const [title, , [pin]] = THINGS.flatMap(g => g[1]).find(t => t[0] === '얼음낚시');
  w.G.ensureSearch = async () => ({ visit: row => { w.go(row[3], row[4]); return { ok: true }; } });
  assert.ok(await goThing(w.G, title, pin));
  w.run(3);
  const start = w.offers().find(o => o.quick), field = w.mesh();
  assert.ok(start, 'arriving at a cached booth offers fishing');
  assert.equal(start.label.includes(Ice.FEE.toLocaleString()), ready);
  assert.equal(start.label.includes('무료'), !ready);
  assert.equal(w.won, 1e6);
  w.run(2);
  assert.ok(field && field !== booth && field === w.mesh(), 'rebuild exactly once on arrival');
  await Promise.all([start.run(), start.run()]);
  assert.ok(w.P.ride && w.P.hole);
  assert.equal(w.won, 1e6 - (ready ? Ice.FEE : 0));
  assert.equal(w.K.kept.ticket, ready ? w.P.day.n : undefined);
  w.P.dispose();
  assert.equal(w.shown.size, 0);
}
// Start from the same app button a player sees, with no visit to the kiosk.
for (const [month, day, hour, live] of [[7, 3, 15, false], [12, 30, 3, false], [1, 10, 23, false], [1, 10, 10, true]]) {
  const w = await open('icefish', 2027, month, day, hour);
  if (month === 7) {
    // The streamed river picked a platform near (64680, -59882), well away from the app pin.
    // Reproduce that displacement with a local water patch rather than changing the map.
    w.G.coverAt = (x, z) => Math.abs(x - 64680) < 40 && Math.abs(z + 59882) < 40 ? 3 : 0;
  }
  const { THINGS, goThing } = await import('../public/ui/things-to-do.js');
  const [what, , [pin]] = THINGS.flatMap(g => g[1]).find(t => t[0] === '얼음낚시');
  w.G.ensureSearch = async () => ({ visit: row => { w.go(row[3], row[4]); return { ok: true }; } });
  await goThing(w.G, what, pin);
  w.run(3);
  assert(!wet(w.pos.x, w.pos.z), 'app arrival is on the bank');
  const first = w.offers()[0], st = w.G.st;
  assert(first?.quick && first.label.includes('얼음낚시'), 'first prompt starts fishing');
  assert.equal(first.label.includes(Ice.FEE.toLocaleString()), live);
  assert.equal(w.won, 1e6, 'a jump never buys a ticket');
  if (live) {
    const charge = w.K.pay;
    w.K.pay = async (won, valid) => valid() && charge(won);
    st.parkBike = () => false;
    await first.run();
    assert.equal(w.won, 1e6, 'no charge until the bicycle pass can be saved');
    assert(!w.P.ride && !w.K.kept.ticket && !w.K.kept.voucher);
    delete st.parkBike;
  }
  await Promise.all([first.run(), first.run()]);
  assert(w.P.ride && w.P.hole, 'one tap seats the player, even in the off season');
  if (month === 7) assert.ok(Math.abs(w.P.field.z - w.pos.z) > 100, 'exercise a separate bank and platform');
  assert.equal(w.won, 1e6 - (live ? Ice.FEE : 0));
  assert.equal(w.K.kept.voucher, live ? Ice.BACK : undefined);
  assert.equal(w.K.kept.ticket, live ? w.P.day.n : undefined);
  for (let i = 0; i < 3; ++i) await w.press('🥄');
  w.sit(2.5);
  assert.equal(w.P.hole.state, 'wait');
  checkLine(w);
  if (month === 7) checkGrip(w);
  w.offers()[0].run();
  w.sit(.1);
  checkLine(w);
  if (month === 7) checkGrip(w);
  const neighbour = { ...w.pos, shown: true, mode: 'w', room: '' };
  const centre = () => new Vector3(0, 0, .9).applyMatrix4(new Matrix4().fromArray(w.mesh().skeleton.boneMatrices, 5 * 16)).add(w.mesh().position);
  const original = centre();
  w.G.keys = new Set(['KeyW']);
  w.sit(.2);
  assert(!st.seat);
  assert.deepEqual([w.P.day.y, w.P.day.m, w.P.day.d], [2027, month, day]);
  if (!live) assert.equal(w.xp || 0, 0);
  w.G.keys.clear();
  if (!live) {
    // Getting up used to put the player at a booth 136 m from the pin.
    // Let the site unload if it wants to, then try again without reopening the app.
    w.run(2);
    const actions = w.offers(), again = st.activityTrip?.select(actions);
    assert.ok(again?.quick && again.label === first.label, 'practice stays available on the bank after standing up');
    assert(w.G.coverAt(w.pos.x, w.pos.z) !== 3 && !onRoad(w.pos.x, w.pos.z) &&
      !inBuilding(w.pos.x, w.pos.z, .3), 'dry and clear');
    await again.run();
    w.sit(.85);
    assert(w.P.hole && w.P.ride && w.won === 1e6 && !w.K.kept.ticket, 'second practice is still free');
    const away = w.pos.clone(); away.x += 800;
    w.go(away.x, away.z);
    w.P.ride.stop();
    assert.equal(w.pos.x, away.x, 'unloading after travel leaves the new position alone');
  }
  if (live) {
    await goThing(w.G, what, pin);
    w.run(1);
    st.parkBike = () => false;
    await st.activityTrip.select(w.offers()).run();
    assert(!w.P.ride && !w.P.hole && w.K.kept.ticket === w.P.day.n, 'a failed stop keeps the festival pass');
    assert.equal(w.won, 1e6 - Ice.FEE);
    assert.equal(w.K.kept.voucher, Ice.BACK);
    delete st.parkBike;
  }
  // The friend arrives after the button appeared. Consult the latest
  // outdoor positions only on a press, not in offers or on each frame.
  let reads = 0, company = [];
  w.G.online = { inSession: true, peers: () => { reads++; return company; } };
  await goThing(w.G, what, pin);
  w.run(2);
  const back = w.offers()[0];
  assert(back.quick);
  assert.equal(reads, 0);
  const together = live || month === 7;
  company = together ? [neighbour] : [
    { ...neighbour, room: 'train' }, { ...neighbour, shown: false },
    { ...neighbour, y: neighbour.y + 5 }, { ...neighbour, x: NaN },
  ];
  await back.run();
  assert(w.P.hole);
  w.sit(.8);
  checkLine(w);
  const gap = Math.hypot(w.pos.x - neighbour.x, w.pos.z - neighbour.z);
  if (together) assert.ok(gap > 1, 'sit clear of the other angler, got ' + gap);
  else assert.ok(gap < .001, 'indoor, hidden or overhead visitors cannot take a seat');
  if (live) assert.ok(centre().distanceTo(original) > 2 && gap < 5, 'use a neighbouring festival hole');
  else assert.ok(centre().distanceTo(original) < .001, 'share the single practice hole');
  assert.equal(reads, 1);
  assert.equal(w.won, 1e6 - (live ? Ice.FEE : 0), 'second visit honours the day ticket');
  const spoon = w.offers()[0], hole = w.P.hole, left = hole.left;
  const boat = st.seat = () => true;
  await spoon.run();
  assert.equal(hole.left, left, 'do not skim ice from another seat');
  assert.equal(w.offers().length, 0);
  w.run(.05);
  assert.ok(!w.P.ride && !w.P.hole && st.seat === boat);
  st.seat = null;
  w.P.dispose();
}
// A festival pass is valid for one day. Closing time, rain or a new day
// can turn an occupied seat into practice, but never back into a paid one.
for (const edge of ['closing', 'weather', 'day', 'opening', 'paid']) {
  const w = await open('icefish', 2027, 1, 10, edge === 'opening' ? 8.95 : 20.95);
  const { THINGS, goThing } = await import('../public/ui/things-to-do.js');
  const [what, , [pin]] = THINGS.flatMap(g => g[1]).find(t => t[0] === '얼음낚시');
  w.G.ensureSearch = async () => ({ visit(row) { w.go(row[3], row[4]); return { ok: true }; } });
  await goThing(w.G, what, pin); w.run(2);
  await w.offers()[0].run();
  const wallet = w.won, redeemed = w.K.kept.voucher;
  if (edge === 'closing') w.set(2027, 1, 10, 21.02);
  if (edge === 'day') w.set(2027, 1, 11, 12);
  if (edge === 'opening') w.set(2027, 1, 10, 9.02);
  if (edge === 'weather') w.G.weather.mode = 'rain';
  w.sit(.4);
  if (edge === 'weather') w.G.weather.mode = 'clear';
  const tap = () => w.offers()[0].run();
  for (let i = 0; i < Ice.SKIM; ++i) {
    assert.ok(w.offers()[0].label.includes((Ice.SKIM - i) + '번 남음'));
    tap();
  }
  w.sit(2.7);
  for (let i = 0; i < 12 && w.P.hole.state === 'wait'; i++) { tap(); w.sit(.95); }
  assert.equal(w.P.hole.state, 'bite', edge);
  checkLine(w);
  tap();
  if (edge === 'paid') w.P.hole.size = 20;
  for (let i = 0; i < Ice.PULL; ++i) {
    w.sit(.2);
    assert.ok(w.offers()[0].label.includes((Ice.PULL - i) + '번 남음'));
    if (edge === 'paid' && (i === 2 || i === 3)) {
      // Wait until the line is under steady tension, then let it out one step.
      w.sit(1.35);
      const { hole, ride } = w.P, depth = hole.lure, level = ride.act.arg.height;
      assert.equal(hole.up, i);
      for (let j = 0; j < 6 && hole.up === i; j++) w.sit(.05);
      assert.equal(hole.up, i - 1);
      assert.ok(hole.lure > depth && ride.act.arg.height < level, 'a slip lowers the rod instead of reeling in');
      assert.ok(w.offers()[0].label.includes((Ice.PULL - i + 1) + '번 남음'));
      assert.equal(w.said.filter(s => s.includes('줄이 풀렸어요')).length, 1, 'one recovery cue per seat');
      if (i === 2) { checkGrip(w); checkLine(w); }
      tap(); w.sit(.05);
      assert.equal(hole.up, i);
      assert.ok(ride.act.arg.height > level && hole.lure === depth, 'reeling in lifts the rod again');
      if (i === 2) { checkLine(w); checkGrip(w); }
    }
    // A move can beat the next seat tick. The last pull must no longer count.
    if (edge === 'paid' && i === Ice.PULL - 1) {
      const last = w.offers()[0], x = w.pos.x;
      w.pos.x += 800;
      assert(w.P.ride.seated && !w.P.ride.active);
      last.run();
      assert.equal(w.K.kept.fish || 0, 0);
      assert.equal(w.xp || 0, 0);
      assert.equal(w.offers().length, 0);
      w.pos.x = x;
    }
    assert.equal(w.P.ride.act.gear.down, 0, 'a bite alone is not a catch');
    const pull = w.offers()[0];
    pull.run();
    if (i === Ice.PULL - 1) pull.run(); // A queued tug is not consent to cast again.
  }
  assert.equal(w.P.hole.state, 'done', edge);
  checkLine(w);
  assert.equal(w.K.kept.fish || 0, edge === 'paid' ? 1 : 0, edge);
  assert.equal(w.xp || 0, edge === 'paid' ? 45 : 0, edge);
  if (edge === 'paid') {
    assert.equal(w.P.ride.act.gear.down, 1 / 15, 'send the first catch on the final pull');
    const tipY = () => new Vector3(0, -1, 0).applyMatrix4(new Matrix4().fromArray(w.mesh().skeleton.boneMatrices, 32)).y;
    let previous = tipY();
    for (let i = 0; i < 12; i++) {
      w.sit(.05); checkLine(w);
      if (i === 3 || i === 7) {
        const hold = w.offers()[0];
        hold.run();
        assert.equal(w.P.hole.state, 'done', 'keep the catch in view until it clears the ice');
        assert.match(hold.label, /올리는 중/);
      }
      const next = tipY();
      assert.ok(next >= previous - .001 && next - previous < .11);
      previous = next;
    }
    const repeat = w.offers()[0];
    repeat.run();
    assert.equal(w.P.ride.act.gear.down, 0);
    w.sit(2.7);
    for (let i = 0; i < 12 && w.P.hole.state === 'wait'; i++) { tap(); w.sit(.95); }
    assert.equal(w.P.hole.state, 'bite');
    repeat.run();
    assert.equal(w.P.hole.state, 'bite', 'a stale cast cannot hook the next fish');
    tap(); w.P.hole.size = 35;
    for (let i = 0; i < Ice.PULL; ++i) { w.sit(.2); tap(); }
    w.sit(.2); checkLine(w);
    assert.equal(w.P.ride.act.gear.down, 1);
    assert.equal(w.K.kept.best, 35);
    assert.equal(w.K.kept.fish, 2);
    assert.match(w.said.at(-1), /35cm.*15cm/);
    assert.equal(w.xp, 45);
  }
  assert.equal(w.won, wallet); assert.equal(w.K.kept.voucher, redeemed);
  w.P.dispose();
}
// ---- a ticket, a hole, a fish
// A spot vacated after the day session can stay in use through a change
// in the weather or the clock. The returning crowd must leave it alone.
{
  const w = await open('icefish', 2027, 1, 9, 19), field = w.P.field;
  w.go(field.x + w.P.gate.x + 1.4, field.z + w.P.gate.z);
  await w.press('🎫');
  const f = w.P.crowd.F.find(f => f.sit && !f.on);
  const h = Ice.HOLES.find(([x,z]) => Math.hypot(x - f.x, z - f.z) < .9);
  assert.ok(h, 'a seat vacated for the night');
  w.go(field.x + h[0], field.z + h[1] + .8);
  await w.press('🎣');
  w.sit(.5);
  assert.ok(w.P.ride);
  w.set(2027, 1, 10, 10); w.sit(1);
  assert.ok(w.P.ride, 'practising while the field reopens');
  assert.ok(!f.on, 'a returning angler cannot sit at the occupied hole');
  w.P.ride.stop(); w.run(.25);
  const dist = () => Math.hypot(w.pos.x - field.x - f.x, w.pos.z - field.z - f.z);
  assert.ok(dist() < .25, 'the player is still beside the hole');
  assert.ok(!f.on, 'standing up does not make room for an angler');
  w.go(field.x + h[0] + 2, field.z + h[1]).run(.25);
  assert.ok(dist() > 1);
  assert.ok(f.on, 'the angler can return once the player leaves');
  // Sample the same rig used by a real party in the daytime, including
  // child-sized hands. The rod can lift but its line cannot leave the hole.
  const anglers = w.P.crowd.F.filter(p => p.on && p.sit);
  assert.ok(anglers.some(p => p.size < 1) && anglers.some(p => p.size === 1));
  const bones = w.mesh().skeleton.boneMatrices;
  const joint = (b, y = 0, z = 0) => new Vector3(0, y, z).applyMatrix4(new Matrix4().fromArray(bones, b * 16));
  const heights = anglers.map(() => []);
  for (let frame = 0; frame < 36; frame++) {
    w.run(.05);
    for (const [i, p] of anglers.entries()) {
      const tip = joint(p.b + 1, 0, p.length);
      assert.ok(tip.distanceTo(joint(p.b + 2)) < .001, 'line is attached to the moving rod');
      const end = joint(p.b + 2, -1);
      assert.ok(end.distanceTo(new Vector3(p.spot[0], p.y + .014, p.spot[1])) < .001, 'line stays in its own hole');
      heights[i].push(tip.y);
    }
  }
  for (const row of heights) assert.ok(Math.max(...row) - Math.min(...row) > .1, 'each visitor works the lure');
  w.set(2027, 1, 10, 19).run(.4);
  assert.ok(anglers.some(p => !p.on));
  for (const p of anglers) if (!p.on)
    assert.ok(bones.subarray(p.b * 16, (p.b + p.bones) * 16).every(v => !v), 'departing visitors take their gear');
  w.P.dispose(); assert.equal(w.shown.size, 0);
}
{ const w = await open('icefish', 2027, 1, 9, 12); const at = w.P.gate; assert.ok(!wet(F.x + at.x, F.z + at.z)); w.go(F.x + at.x + 1.4, F.z + at.z); await w.press('🎫'); assert.equal(w.won, 1e6 - Ice.FEE); const h = Ice.HOLES.find(h => { w.go(F.x + h[0], F.z + h[1] + .8); return w.offers().some(o => o.icon === '🎣'); }); assert.ok(h, 'a free hole'); await w.press('🎣'); assert.ok(w.P.ride && w.P.hole); for (let i = 0; i < 3; i++) await w.press('🥄'); w.sit(2.5); assert.equal(w.P.hole.state, 'wait'); w.G.keys = new Set(['KeyW']); w.sit(.2); assert.ok(!w.P.ride && !w.G.st.seat, 'walking gets up'); w.P.dispose(); }
// ---- Direct routes from the activity app. Run the selected prompt, not a hidden alternative.
async function tripTo(id, ...at) {
  const { THINGS, goThing } = await import('../public/ui/things-to-do.js');
  const [what, , pins] = THINGS.flatMap(g => g[1]).find(t => Array.isArray(t[2]) && t[2].some(p => p.at(-1) === id));
  const [, lat, lon, , load] = EAST.find(e => e[0] === id), w = await visit(id, load, lat, lon);
  if (id === 'gaetbae') {
    // Only the landmark mesh is a stand-in. Use the actual moving deck, wire, banks and fares.
    const { Group, Mesh, BoxGeometry } = w.K.THREE, [x, z] = w.K.xz(lat, lon);
    const nearObj = new Group(), hull = new Mesh(new BoxGeometry(9, .4, 3));
    hull.position.set(-6.5, .25, 0); nearObj.add(hull); nearObj.position.set(x, 0, z);
    w.G.landmarks.entries.push({ id: 'sokcho-abai-gaetbae', nearObj, x, z, y: 0 });
  }
  w.G.ensureSearch = async () => ({ visit: row => { w.go(row[3], row[4]); return { ok: true }; } });
  w.G.visit = { get: key => key === id ? w.P : null };
  const pay = w.K.pay; w.K.pay = async (price, valid) => { await Promise.resolve(); return valid() && pay(price); };
  await goThing(w.G, what, pins.find(p => p.at(-1) === id));
  w.set(...at).run(4);
  w.first = () => {
    const list = w.offers().map(o => ({ ...o, placeId: id }));
    return w.G.st.activityTrip?.select(list) || list[0];
  };
  assert.ok(w.first()?.quick, id + ' starts at the app pin');
  assert.equal(w.won, 1e6);
  return w;
}
// The game date can be ahead of Korea's clock. A return online must
// not reset XP for either day. Leave the day between them unclaimed.
{
  const w = await open('icefish', 2027, 1, 10, 12), real = Date.now;
  try {
    Date.now = () => Date.UTC(2027, 0, 10, 3);
    w.K.kept.day = { fish: '2027-01-10' };
    for (const [date, first] of [[12,true], [10,false], [12,false], [11,true], [10,false]]) {
      w.P.day = W.dateOf(W.dayNumber(2027, 1, date));
      assert.equal(w.P.once('fish', 45), first, 'reward follows the visit on Jan ' + date);
      w.K.kept = structuredClone(w.K.kept);
    }
    assert.equal(w.xp, 90);
    assert.equal(w.K.kept.n.fish, 5);
    assert.equal(w.K.kept.day.fish, '2027-01-11');
  } finally { Date.now = real; w.P.dispose(); }
}
// The same body can load another save while a fare is pending. If the
// debit has gone through, hand over the pass before another save can run.
{
  const { makeKit } = await import('../public/visit/kit.js');
  const w = await tripTo('icefish', 2027, 1, 10, 12);
  const payer = w.K.kept, other = {};
  w.K.pay = makeKit(w.K).pay;
  const q = { stats: () => ({ won: w.won }), addWon(n) {
    w.won += n;
    queueMicrotask(() => { w.K.kept = other; });
    return true;
  } };
  w.G.ensureQuests = async () => { w.K.kept = other; return q; };
  await w.first().run();
  assert.equal(w.won, 1e6);
  assert.deepEqual(other, {});
  w.K.kept = payer;
  w.G.ensureQuests = async () => q;
  await w.first().run();
  assert.equal(w.won, 1e6 - Ice.FEE);
  assert.equal(payer.ticket, w.P.day.n);
  assert.equal(payer.voucher, Ice.BACK);
  assert.equal(w.K.kept, other);
  assert.deepEqual(other, {});
  w.P.dispose();
}
{
  const w = await tripTo('snowfest', 2027, 1, 30, 12), first = w.first(), pin = w.pos.clone();
  assert.equal(first.icon, '🛷'); assert.equal(w.P.destination().label, first.label);
  w.set(2027, 1, 30, 17).run(1); first.run(); assert.ok(!w.P.ride); assert.match(w.said.at(-1), /오전 10시/);
  w.set(2027, 1, 30, 12).run(1);
  const clear = w.P.free; w.P.free = () => false; w.first().run(); assert.ok(!w.P.ride); w.P.free = clear;
  w.first().run(); w.G.st.seat(.05); assert.ok(Math.abs(w.pos.y - 3 - Snow.RUN.high) < .1);
  w.P.ride.stop(); assert.ok(!w.K.kept.fast && !w.xp, 'an interrupted slide was not a finish');
  w.pos.copy(pin);
  let options;
  w.G.interact = { show: (_, __, list) => { options = list; } };
  w.first().run(); assert.match(options[0][0], /눈썰매/); assert.match(options[1][0], /눈덩이/);
  options[0][2](); const from = w.P.run;
  for (let i = 0; i < 400 && w.G.st.seat; i++) w.G.st.seat(.05);
  assert.ok(!w.P.ride && w.K.kept.fast > 0 && Math.hypot(w.pos.x - from.x, w.pos.z - from.z) > 30);
  w.P.dispose();
}
{
  const w = await tripTo('snowfest', 2027, 1, 24, 12);
  assert.equal(w.first().icon, '⛏️'); w.first().run(); w.run(.5); w.first().run();
  assert.equal(w.P.cube.done, 2, 'can keep carving at the block during the contest');
  assert.ok(!w.P.run && !w.P.ride); w.P.dispose();
}
{
  const w = await tripTo('snowfest', 2026, 12, 26, 12); w.first().run();
  assert.match(w.said.at(-1), /1월 30일/); assert.ok(!w.P.ride); w.P.dispose();
}
{
  const w = await tripTo('moonbridge', 2026, 12, 26, 20.5), d = w.P.dock;
  w.K.onFoot = () => !w.G.st.seat;
  const offer = w.first(); assert.equal(offer.label, w.P.destination().label); assert.ok(offer.label.includes(Moon.PRICE.toLocaleString()));
  const wetting = offer.run(); w.G.weather.mode = 'rain'; await wetting; assert.match(w.said.at(-1), /비나 눈/);
  w.G.weather.mode = 'clear'; w.set(2026, 12, 26, 10).run(1); await w.first().run(); assert.match(w.said.at(-1), /토요일/);
  w.set(2026, 12, 26, 20.5).run(1);
  const pin = w.pos.clone(), leaving = w.first().run(); w.pos.x += 40; await leaving; w.pos.copy(pin);
  assert.equal(w.won, 1e6); assert.ok(!w.P.mine);
  const wallet = w.won; w.won = 0; await w.first().run(); assert.ok(!w.P.mine && !w.P.ride); w.won = wallet;
  let parks = 0;
  w.G.st.parkBike = () => { parks++; return false; };
  await w.first().run();
  assert.equal(parks, 1, 'one stop attempt before hiring a boat');
  assert.ok(!w.P.mine && !w.G.st.seat);
  assert.equal(w.won, 1e6, 'no charge when the bicycle pass could not be saved');
  delete w.G.st.parkBike;
  const buy = w.first(); await Promise.all([buy.run(), buy.run()]); assert.equal(w.won, 1e6 - Moon.PRICE);
  assert.ok(w.P.mine && w.P.ride); w.G.camera.rotation.set(0, d.yaw + Math.PI, 0); w.G.camera.updateMatrixWorld();
  // The city refreshes its prompt every 150 ms. Two more presses can
  // otherwise end a 150-second hire and charge for a second boat.
  const sail = n => { for (let i = 0; i < n; i++) w.G.st.seat(.05); };
  const firstBoat = w.P.mine;
  for (let i = 0; i < 3; i++) {
    sail(4); await w.first()?.run();
    assert.ok(w.P.mine === firstBoat && w.P.ride, 'a follow-up tap must not end the new hire');
  }
  assert.equal(w.won, 1e6 - Moon.PRICE);
  sail(4);
  // Point the bow back at the jetty. Its last safe position still offers landing.
  firstBoat.yaw = d.yaw + Math.PI;
  w.G.camera.rotation.set(0, d.yaw, 0); w.G.camera.updateMatrixWorld();
  sail(42);
  assert.ok(firstBoat.bump > 0);
  assert.ok(Math.hypot(firstBoat.x - d.wx, firstBoat.z - d.wz) > 2.2, 'bow stays outside the pier');
  // A moving seat is still the same action between pointerdown and click.
  const { nearbyActions } = await import('../public/ui/nearby.js');
  const hand = current => {
    const prompt = { style: { display: 'block' }, childNodes: [{ textContent: current.label }], click: current.run };
    return nearbyActions({ ...w.G, interact: { current } }, {
      querySelector: () => prompt, getElementById: () => null,
    })[0];
  };
  const dock = w.first(); assert.match(dock.label, /대고 내리기/);
  const firstHand = hand(dock);
  firstHand.run();
  assert.ok(!w.G.st.seat && !w.P.mine && !wet(w.pos.x, w.pos.z));
  w.G.camera.rotation.set(0, d.yaw + Math.PI, 0); w.G.camera.updateMatrixWorld();
  const ashore = async () => {
    const balance = w.won;
    w.run(.2);
    assert.ok(w.P.settling && w.G.st.activityTrip.pending(), 'reserve the action key after stepping ashore');
    assert.ok(!w.first()?.label.includes(Moon.PRICE.toLocaleString()), 'no immediate repurchase');
    await buy.run();
    assert.equal(w.won, balance);
    w.run(.54, 0, .54);
    assert.ok(w.P.settling, 'the action key is still reserved at 740 ms');
    w.run(.02, 0, .02);
    assert.ok(!w.P.settling && !w.G.st.activityTrip.pending());
    await buy.run();
    assert.equal(w.won, balance, 'the original purchase callback stays spent');
  };
  await ashore();
  await w.first().run(); sail(4); dock.run();
  assert.ok(w.P.mine && w.P.mine !== firstBoat && w.P.ride, 'an old landing prompt cannot end the next hire');
  assert.equal(w.won, 1e6 - 2 * Moon.PRICE);
  sail(12);
  assert.notEqual(firstHand.target, hand(w.first()).target, 'a new boat has a different hand target');
  sail(224);
  assert.ok(wet(w.pos.x, w.pos.z));
  const from = w.first(), down = hand(from); assert.match(from.label, /돌아가기/);
  sail(4);
  const to = w.first(), click = hand(to);
  assert.ok(Math.hypot(from.x - to.x, from.z - to.z) > .1);
  assert.equal(click.text, down.text);
  assert.equal(click.target, down.target, 'a refreshed moving return button still accepts the tap');
  click.run();
  assert.ok(!w.P.ride && !wet(w.pos.x, w.pos.z));
  await ashore();
  await w.first().run(); sail(1); w.P.ride.stop();
  assert.ok(!w.G.st.seat && !w.P.mine, 'forced cleanup still works immediately');
  w.G.st.tpFrom = {}; w.G.st.activityTrip = null;
  w.go(d.x, d.z);
  assert.ok(!w.P.settling && w.first().label.includes(Moon.PRICE.toLocaleString()), 'new visits are independent');
  assert.equal(w.first().s, undefined, 'the ticket counter stays tied to its physical location');
  w.P.dispose();
}
{
  const w = await tripTo('gaetbae', 2027, 1, 30, 12), start = w.pos.clone(), board = w.first();
  assert.match(board.label, /도착 후 500/);
  w.set(2027, 1, 30, 23).run(1); board.run(); assert.ok(!w.P.aboard); w.first().run(); assert.match(w.said.at(-1), /운항 시간/);
  w.set(2027, 1, 30, 12).run(1); w.first().run(); assert.ok(w.P.aboard);
  const pull = w.first(); assert.equal(pull.icon, '🪝'); pull.run(); w.run(70, 0, .2);
  assert.ok(w.P.aboard && w.pos.x > start.x + 30 && w.K.kept.owed); assert.equal(w.won, 1e6);
  pull.run(); assert.equal(w.P.raft.side, 1, 'a stale pull cannot evade the fare');
  const shore = w.pos.clone(), settle = w.first().run(); w.pos.x += 40; await settle; w.pos.copy(shore);
  assert.ok(w.K.kept.owed); assert.equal(w.won, 1e6);
  const fare = w.first(); await Promise.all([fare.run(), fare.run()]); await fare.run();
  assert.equal(w.won, 999500); assert.ok(!w.K.kept.owed && !w.K.kept.ticket);
  for (let i = 0; i < 3; i++) {
    w.run(.2); await w.first()?.run();
    assert.equal(w.won, 999500, 'a fresh tap after landing must not buy the return ticket');
    assert.ok(!w.K.kept.ticket && w.P.aboard);
  }
  w.run(.2); await fare.run(); assert.equal(w.won, 999500);
  assert.match(w.first().label, /표 사기/); await w.first().run(); assert.equal(w.won, 999000);
  w.first().run(); w.run(70, 0, .2); assert.equal(w.P.raft.side, -1);
  assert.ok(!w.K.kept.ticket && !w.K.kept.owed);
  w.G.st.activityTrip = null; w.pos.copy(start); w.run(.2);
  assert.ok(!w.P.aboard && !w.first().quick); w.first().run(); assert.ok(w.P.aboard, 'ordinary ramp boarding');
  w.P.dispose();
}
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
// The mask play has a current act and each stall needs the shared action lock.
{
  const w = await open('danoje', 2027, 6, 9, 13), { P, K, G } = w;
  const fun = [], timers = [];
  G.npc = { life: { n: { uuid: 'A' } } };
  K.fun = () => fun.push(G.npc.life.n.uuid);
  K.onFoot = () => !G.st.seat;
  P.wait = () => new Promise(resolve => timers.push(resolve));
  const visitStand = k => {
    const p = P.spot[k], o = P.R.mesh.position;
    return w.go(o.x + p.x, o.z + p.z + .9).offers().find(a => a.icon === (k === 'cake' ? '🍡' : '🌿'));
  };
  const old = visitStand('cake');
  w.pos.y += 2.6;
  assert.ok(!w.offers().some(o => o.icon === '🍡'), 'no stall action through the roof');
  await old.run();
  assert.ok(!P.busy && !timers.length);
  w.pos.y -= 2.6;
  const swap = old.run();
  assert.ok(P.busy);
  await old.run();
  assert.equal(timers.length, 1);
  G.npc.life.n.uuid = 'B';
  timers.shift()(); await swap;
  assert.ok(!P.busy);
  await old.run();
  assert.equal(timers.length, 0, 'discard the prompt of the previous visitor');

  const interrupted = visitStand('wash').run();
  w.go(w.pos.x + 8, w.pos.z).run(.1);
  const fresh = visitStand('wash').run();
  assert.equal(timers.length, 2);
  timers.shift()(); await interrupted;
  assert.ok(P.busy, 'the stale timer leaves the new action alone');
  assert.deepEqual([fun.length, w.xp, K.kept.n], [0, undefined, undefined]);
  timers.shift()(); await fresh;
  assert.equal(w.xp, 20);

  const cake = visitStand('cake');
  const react = G.hands.react;
  G.hands.react = () => false;
  await cake.run();
  G.hands.react = react;
  assert.deepEqual([timers.length, fun.length, K.kept.n.cake], [0, 1, undefined]);
  for (let i = 0; i < 2; i++) {
    const serving = cake.run();
    timers.shift()(); await serving;
    assert.equal(w.xp, 35, 'only the first tasting of the day gives XP');
  }
  assert.deepEqual(fun, ['B', 'B', 'B']);
  assert.deepEqual(K.kept.n, { wash: 1, cake: 2 });
  assert.ok(!P.busy);
  P.dispose();
}


// ---- the swing
{ const w = await open('danoje', 2026, 6, 19, 13), s = w.P.spot.swing, [x, z] = [w.P.R.mesh.position.x + s.x, w.P.R.mesh.position.z + s.z]; for (const k in w.P.spot) { const q = w.P.spot[k]; assert.ok(!wet(w.P.R.mesh.position.x + q.x, w.P.R.mesh.position.z + q.z), k + ' on dry ground'); } w.go(x, z); await w.press('🎏'); assert.ok(w.P.swing); w.sit(3); w.G.keys = new Set(['KeyS']); w.sit(.2); assert.ok(!w.P.swing && w.said.some(s => s.includes('각도'))); w.P.dispose(); }
// The festival pin is closer to the sign than to the swing.
{
  const { THINGS, goThing } = await import('../public/ui/things-to-do.js');
  const { held } = await import('../public/online/gear.js');
  const id = 'danoje', [title, , pins] = THINGS.flatMap(g => g[1]).find(t => t[2]?.some(p => p[1] === id));
  const w = await open(id, 2027, 6, 9, 13), { G, P } = w;
  const move = (x, z) => { G.st.tpFrom = w.pos.clone(); w.go(x, z); return true; };
  G.ensureSearch = async () => ({ visit: r => move(r[3], r[4]) });
  G.teleport = async (x, z, fly, opts) => { move(x, z); opts.onMove(); return true; };
  G.visit = { get: key => key === id ? P : null };
  const start = async () => assert.ok(await goThing(G, title, pins.find(p => p[1] === id)));
  const pick = () => G.st.activityTrip.select(w.offers().map(o => ({ ...o, placeId: id })));
  const at = k => [P.R.mesh.position.x + P.spot[k].x, P.R.mesh.position.z + P.spot[k].z + .9];
  for (let i = 0; i < 2; i++) {
    await start();
    const jump = pick(), target = P.destination();
    assert.equal(jump.icon, '📍'); assert.match(jump.label, /그네 타기/);
    assert.ok(!wet(jump.x, jump.z) && !inBuilding(jump.x, jump.z, .4) && !onRoad(jump.x, jump.z, .4));
    await jump.run(); assert.ok(!P.swing && !G.st.seat, 'arriving does not mount');
    const ride = pick();
    assert.equal(ride.label, '그네 타기'); assert.ok(ride.d + target.r < ride.r);
    if (!i) {
      assert.ok(held({ gear: 'swing', at: w.pos.clone(), arg: { lean: .1 } }));
      ride.run(); assert.ok(!P.swing); assert.match(pick().label, /강릉단오제 안내/);
      G.weather.mode = 'rain'; w.run(.6);
      ride.run(); assert.ok(!P.swing); assert.match(pick().label, /강릉단오제 안내/);
      G.weather.mode = 'clear'; w.run(.6);
    }
    pick().run(); assert.ok(P.swing && G.st.seat); assert.equal(P.destination(), null);
    assert.equal(w.offers()[0]?.label, '발 구르기');
    w.sit(2); G.keys = new Set(['KeyS']); w.sit(.15); G.keys.clear();
    assert.ok(!P.swing && !G.st.seat);
    const again = pick(); assert.equal(again.label, '그네 타기');
    w.go(...at('board')); again.run(); assert.ok(!P.swing, 'the old mount prompt cannot pull a walker back');
    assert.equal(pick().label, '강릉단오제 안내 보기');
    w.go(...at('wash')); assert.equal(pick().label, '창포물에 머리 감기');
  }
  for (const [month, hour, mode] of [[6, 13, 'rain'], [6, 21, 'clear'], [12, 13, 'clear']]) {
    await start(); G.weather.mode = mode; w.set(2027, month, 9, hour).run(2);
    const jump = pick(); assert.equal(jump.icon, '📍'); assert.match(jump.label, /강릉단오제 안내/);
    await jump.run(); assert.equal(pick().label, '강릉단오제 안내 보기');
    assert.ok(!P.swing && !G.st.seat);
  }
  P.dispose();
}
for (const f of ['ride.js', ...IDS.flatMap(d => fs.readdirSync('public/visit/east/' + d).map(f => d + '/' + f))]) assert.ok(!/[\u2013\u2014\u00b7]/.test(fs.readFileSync('public/visit/east/' + f, 'utf8')), f);
console.log(`visit-east2 ok: ${IDS.length} sights, ${RUN.length} days played`);
