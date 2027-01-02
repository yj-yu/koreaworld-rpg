// What another player rides in a sight (public/online/gear.js): skis, the same chair of a lift, a surfboard, a wing. Every ride gets
// through as one number, its shape exists, and two players on one chair sit side by side.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as THREE from 'three';
import * as P from '../public/online/place.js';
import { catchLevel } from '../public/visit/east/icefish/tackle.js';
import { GEAR, gearCode, readGear, ease, hold, held } from '../public/online/gear.js';
import { createGear } from '../public/online/gear-shapes.js';
import { boomCode, boomFrom, crewAt } from '../public/visit/east/sail/build.js';
import * as SKI from '../public/visit/east/ski/plan.js';

// ---- the number ----
const got = new Set();
for (const g of GEAR.slice(1)) for (const [what, sit, own] of g.poses) for (const lean of [-1.25, 0, .5]) {
  const v = P.packGear({ do: what, sit, gear: { is: g.is, lean, seat: 3, down: g.how === 'level' ? 1 : 0, tuck: 1 } }), b = P.unpack(JSON.parse(JSON.stringify(v)));
  assert.ok(v < 0 && v > -100, 'the server lets it pass'); assert.ok(!got.has(v)); got.add(v); assert.deepEqual([b.gear, b.do, b.sit, b.over, b.lie], [g.is, what, sit, !sit, null]);
  assert.ok(Math.abs(b.arg.lean - lean) < .05); if (g.how === 'seat') assert.equal(b.arg.seat, 3); if (g.how === 'snow') assert.equal(b.arg.tuck, 1); if (own) assert.equal(b.arg.pitch, own.pitch);
}
// An older surfer sends these same five numbers. Only waiting on the board folds the legs into a seat.
for (const [n, move] of [[20819, 'hands_lap'], [21331, 'crawl'], [21843, 'fly'], [22355, 'snowboard'], [22867, 'tread']]) {
  assert.equal(gearCode({ do: move, gear: { is: 'surfboard', lean: .5, down: .2 } }), n);
  const a = readGear(n);
  assert.deepEqual([a.gear, a.do, a.sit], ['surfboard', move, move === 'hands_lap' ? .3 : 0]);
}
// An older diver's number still means freefall. Only the aircraft and the canopy keep a seat.
assert.equal(gearCode({ do: 'fly', gear: { is: 'fall', lean: .5 } }), 37200);
{ const a = readGear(37200); assert.deepEqual([a.gear, a.do, a.sit], ['fall', 'fly', 0]); }
const snow = o => P.unpack(P.packGear({ do: 'ski', gear: { is: 'ski', lean: 0, ...o } })).arg;
assert.equal(snow({ plough: .6 }).plough, .6); assert.equal(snow({ plough: .6 }).tuck, 0); assert.equal(snow({ air: 1, tuck: 1 }).air, 1); assert.equal(snow({ air: 1, down: 1 }).down, 1);
assert.equal(P.packGear({ do: 'ski' }), 0); assert.equal(P.packGear(null), 0);
// the movements before it keep their numbers, and there is room for more of them
assert.ok(P.BODY.length < 256); assert.ok(!P.unpack(P.packBody({ do: P.BODY.at(-1), turn: 31, side: 'L', need: P.NEEDS.at(-1) })).gear); assert.ok(P.STILL.has('ski'));
{ const a = { lean: 0, seat: 1 }; ease(a, { lean: 1, seat: 2 }, .05); assert.ok(a.lean > .2 && a.lean < .8); assert.equal(a.seat, 2); }

// every ride of a sight says what the others see
for (const d of readdirSync('public/visit/east', { withFileTypes: true })) if (d.isDirectory()) for (const m of readFileSync(`public/visit/east/${d.name}/index.js`, 'utf8').matchAll(/startRide\(S, \{([\s\S]{0,120})/g)) assert.ok(/gear|doing: 'rod'/.test(m[1]), `${d.name}: ride without gear`);

for (let a = -84; a <= 84; a++) assert.ok(Math.abs(boomFrom(boomCode(a)) - a) <= 6.01, 'the boom to 6 degrees'); assert.equal(boomFrom(boomCode(0)), 0);
{ const v = P.unpack(P.packGear({ do: 'hands_lap', gear: { is: 'dinghy', lean: .4, down: boomCode(-48) } })); assert.ok(Math.abs(boomFrom(v.arg.down) + 48) < 1e-9); }

// ---- the shapes ----
const gear = createGear({ THREE, heightAt: (x, z) => -.3 * z }), wait = () => new Promise(r => setTimeout(r, 0)); let most = 0;
for (const g of GEAR.slice(1)) {
  const e = { root: new THREE.Group(), yaw: .4, vx: 0, vy: 0, vz: 0, av: null, act: { gear: g.is, do: g.poses[0][0] }, gearArg: { lean: 0, tuck: 0, plough: 0, air: 0, down: 0, seat: 2 } };
  if (g.is === 'swing') { gear.step(e, .05, false); assert.ok(!e.gear, 'the swing stands in the sight'); continue; }
  for (let i = 0; i < 400 && !e.gear; i++) { gear.step(e, .05, false); await wait(); } assert.ok(e.gear, g.is); most = Math.max(most, e.gear.R.mesh.geometry.attributes.position.count / 3); assert.equal(e.root.children.length, 1, 'one draw');
  gear.draw(e);
  const bones = e.gear.R.mesh.skeleton.boneMatrices;
  assert.ok(bones.every(Number.isFinite) && bones.some(Boolean), g.is);
  if (g.is === 'moonboat') assert.ok(Math.abs(Math.hypot(bones[12], bones[14]) - .25) < 1e-5 && Math.abs(bones[13] + .12) < 1e-5, 'the floor is at the feet of the passenger');
  if (g.is === 'angler') {
    assert.equal(typeof e.gearArg.poseRide, 'function');
    for (const lean of [-.21, 0, .17]) {
      e.gearArg.lean = lean; gear.step(e, .05, false); gear.draw(e);
      const line = new THREE.Matrix4().fromArray(bones, 32), ring = new THREE.Vector3(0, .34, .5).applyMatrix4(new THREE.Matrix4().fromArray(bones, 16));
      assert.ok(new THREE.Vector3().applyMatrix4(line).distanceTo(ring) < 1e-5, 'the line starts at the last ring of the rod');
      const end = new THREE.Vector3(0, -1, 0).applyMatrix4(line);
      assert.ok(Math.hypot(end.x - .9 * Math.sin(.4), end.y, end.z - .9 * Math.cos(.4)) < 1e-5, 'the line ends in the hole');
    }
    // Repeated movement packets mustn't restart the lift. The control
    // eases over time, but emptying the hook takes effect straight away.
    const receive = (cm, now) => {
      e.act = P.unpack(P.packGear({do:'hands_lap',gear:{is:'angler',down:cm ? catchLevel(cm) : 0}}));
      ease(e.gearArg, e.act.arg, .05);
      gear.step(e, .05, false, now); gear.draw(e);
    };
    const point = (offset,y,z) => new THREE.Vector3(0,y,z).applyMatrix4(new THREE.Matrix4().fromArray(bones,offset));
    for (let cm = 20; cm <= 35; cm++) {
      let height = -.01;
      for (let i = 0; i < 10; i++) {
        receive(cm);
        const hook = point(32,-1,0), mouth = point(48,0,.17);
        assert.ok(mouth.distanceTo(hook) < 1e-5);
        assert.ok(Math.abs(mouth.distanceTo(point(48,0,-.17))*100 - cm) < .501);
        assert.ok(hook.y >= height - 1e-5 && hook.y - height < .11);
        height = hook.y;
      }
      assert.ok(Math.abs(height - .54) < 1e-5);
      receive(0);
      assert.ok(e.gearArg.down > 0, 'the previous level has not faded yet');
      assert.ok(Math.abs(point(32,-1,0).y) < 1e-5);
      assert.equal(bones[63],0,'a recast must remove the fish now');
    }
    // Do not replay a catch after the observer has been away. On a
    // short hiccup continue the last lift, even with no new packets.
    receive(0, 100);
    receive(35, 2600);
    assert.ok(Math.abs(point(32, -1, 0).y - .54) < 1e-5);
    receive(0, 2700);
    receive(35, 2750);
    const first = point(32, -1, 0).y;
    assert.ok(first > 0 && first < .1);
    gear.step(e, .05, false, 2850); gear.draw(e);
    const next = point(32, -1, 0).y;
    assert.ok(next > first && next < .2);
    gear.step(e, .05, false, 3950); gear.draw(e);
    assert.ok(Math.abs(point(32, -1, 0).y - .54) < 1e-5);
  }
  if (['ski', 'snowboard', 'surfboard', 'fall', 'moonboat'].includes(g.is)) assert.equal(typeof e.gearArg.poseRide, 'function', g.is);
  if (g.is === 'surfboard') for (const [move] of g.poses) {
    e.act.do = move; e.gearArg = { lean: 0 }; gear.step(e, .05, false); gear.draw(e);
    assert.ok(Math.abs(Math.hypot(bones[12], bones[14]) - (move === 'tread' ? 1.8 : 0)) < 1e-5, move + ': the board stays centred until a fall');
  }
  // The horse trots at the speed it is seen at and carries the rider; the crew of the dinghy sits across from the boom, on the hull.
  if (g.is === 'horse') { e.av = { obj: { scale: { y: .924 } } }; e.vx = 3 * Math.sin(.4); e.vz = 3 * Math.cos(.4); for (let i = 0; i < 60; i++) { gear.step(e, .05, false); gear.draw(e); }
    assert.equal(typeof e.gearArg.poseRide, 'function');
    const frame = new THREE.Matrix4().fromArray(bones);
    for (const [part, x, y, z] of [['seat', 0, 1.19, -.04], ['L', .30, .64, 0], ['R', -.30, .64, 0]]) {
      const target = new THREE.Vector3(...e.gearArg.tack[part]).multiplyScalar(.924).applyAxisAngle(new THREE.Vector3(0, 1, 0), e.yaw);
      assert.ok(target.distanceTo(new THREE.Vector3(x, y, z).applyMatrix4(frame)) < 1e-5, 'nearby rider fits the moving horse on a slope');
    }
    assert.equal(e.gear.gait.gait, 1); assert.ok(Math.abs(e.gearArg.saddle - 1.19) < .05); assert.ok(Math.abs(Math.hypot(bones[12], bones[14]) - .36) < 1e-5); assert.ok(bones[14] > 0, 'its middle is ahead of the rider'); }
  if (g.is === 'dinghy') for (const side of [-1, 1]) { e.gearArg = { lean: side * .3, down: boomCode(side * 40) }; for (let i = 0; i < 80; i++) { gear.step(e, .05, false); gear.draw(e); }
    const at = crewAt(e.yaw, side * .3, -side, false, {}); for (const [k, n] of [['x', 12], ['y', 13], ['z', 14]]) assert.ok(Math.abs(bones[n] + at[k]) < 1e-3, 'the crew sits in the hull'); }
  gear.step(e, .05, true); assert.equal(e.gear.R.mesh.visible, false, 'hidden while the sight draws it'); gear.off(e); assert.equal(e.root.children.length, 0); assert.equal(e.gear, null);
}
assert.ok(most < 6000, 'triangles ' + most);

// ---- lifts by the same clock ----
assert.equal(SKI.behind(100, 100), 0); assert.equal(SKI.behind(100, 130), 0); assert.equal(SKI.behind(100, 140), 10); assert.equal(SKI.behind(100, 95), -5); assert.equal(SKI.behind(86395, 5), 10, 'over midnight');
for (const kind of ['chair_lift', 'gondola']) for (const long of [600, 1200]) { const l = SKI.layout({ runs: [], pylons: [], lifts: [{ kind, pts: [0, 0, 0, long], name: '' }] }).lifts[0], n = SKI.ROUND * l.rule.v / l.rule.gap; assert.ok(Math.abs(n - Math.round(n)) < 1e-9, `${kind} ${long}: the same picture every ${SKI.ROUND} s`); }
const four = SKI.LIFT.chair_lift, eight = SKI.LIFT.gondola, used = [];
for (let i = 0; i < 4; i++) used.push(SKI.freeSeat(four, used)); assert.deepEqual([...used].sort(), [0, 1, 2, 3]); assert.equal(SKI.freeSeat(four, [1], 2), 2); assert.notEqual(SKI.freeSeat(four, [1], 1), 1); assert.equal(SKI.freeSeat(four, [0, 1, 2, 3], 1), 1, 'full: stays');
assert.ok(Math.abs(SKI.seatAt(four, 1).side - SKI.seatAt(four, 2).side) > .5); for (let n = 0; n < 8; n++) assert.ok(Math.abs(SKI.seatAt(eight, n).side) < .8);

{ const off = hold(o => (o.at.x = 5, o.gear === 'swing')); const o = { gear: 'swing', at: { x: 0 } }; assert.ok(held(o)); assert.equal(o.at.x, 5); off(); assert.ok(!held(o)); }
// Send the actual angler's seat through the same pose codec used online.
{
  const { visit } = await import('./helpers/east-world.mjs');
  const { EAST } = await import('../public/visit/east/list.js');
  const [id, lat, lon, , load] = EAST.find(e => e[0] === 'icefish');
  const w = await visit(id, load, lat, lon);
  w.G.st.activityTrip = { id, close: () => true };
  w.set(2027, 7, 3, 15).run(3);
  await w.offers().find(p => p.quick).run();
  const act = w.G.st.seat.doing;
  assert.equal(typeof act.arg.poseRide, 'function');
  const speed = P.packGear(act);
  assert.ok(speed < 0);
  const remote = P.unpack(JSON.parse(JSON.stringify(speed)));
  assert.deepEqual([remote.gear, remote.do, remote.sit], ['angler', 'hands_lap', .18]);
  w.P.dispose();
}
console.log('ride gear ok, up to', most, 'triangles');
