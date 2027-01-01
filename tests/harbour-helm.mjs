import assert from 'node:assert/strict';
import { lines, poseAt, stateAt, STAY } from '../public/harbours/service.js';
import { createHelm } from '../public/harbours/helm.js';

function voyage(l, e, stage = 'out') {
  const P = { l, e, ship: l.ship }, owner = { mode: 'walk', pos: {} };
  let t = l.shift + STAY + l.T + (stage === 'out' ? -60 : 15);
  const now = () => stateAt(l, t);
  const ride = { P, owner, stage, n: now().n };
  const base = () => poseAt(l, e, now());
  function stand(p, x = 0, y = 8.33, z = 8.35) {
    ride.pose = p;
    const c = Math.cos(p.yaw), s = Math.sin(p.yaw);
    Object.assign(owner.pos, { x: p.x + c * x + s * z, y, z: p.z - s * x + c * z });
  }
  stand(base());
  let disposed = 0;
  const controls = { rudder: 1, throttle: 1, reading(y, v) {
    assert.ok(Number.isFinite(y) && v >= 0);
  }, dispose() { disposed++; } };
  const panel = { helmPanel: (_, release) => { controls.release = release; return controls; } };
  const helm = createHelm(s => s, async () => panel);
  function prompt(paid = true, h = helm) {
    const out = [];
    h.near(out, ride, now(), now, () => paid, () => true);
    return out[0];
  }
  function advance(seconds) {
    for (let i = 0; i < seconds * 20; i++) {
      t += .05;
      helm.step(.05, ride, false, now, () => true, owner);
      const p = helm.pose(P, now(), base());
      assert.deepEqual(helm.pose(P, now(), base()), p, 'multiple scans never integrate twice');
      assert.deepEqual(helm.pose({ ...P }, now(), base()), base(), 'other boats keep service position');
      assert.ok(Math.hypot(p.x - base().x, p.z - base().z) < 18);
      assert.ok(Math.abs(p.yaw - poseAt(l, e, { ...now(), u: now().u }).yaw) < .6);
      stand(p);
    }
  }
  return { ride, controls, helm, prompt, now, base, advance, stand, panel, disposed: () => disposed };
}

for (const l of lines) for (const e of [0, 1]) {
  const v = voyage(l, e);
  if (l.ship) { assert.equal(v.prompt(), undefined); continue; }
  assert.equal(v.prompt(false), undefined);
  v.stand(v.base(), 0, 5.83);
  assert.equal(v.prompt(), undefined, 'lower deck');
  v.stand(v.base(), 2);
  assert.equal(v.prompt(), undefined, 'away from the wheel');
  v.stand(v.base());
  assert.ok(await v.prompt().run());
  v.advance(2);
  assert.ok(v.ride.pose.v > v.base().v);
  const drift = () => {
    const p = v.ride.pose, b = v.base();
    return (p.x - b.x) * Math.cos(b.yaw) - (p.z - b.z) * Math.sin(b.yaw);
  };
  assert.ok(drift() > .2);
  v.controls.throttle = v.controls.rudder = -1;
  v.advance(6);
  assert.ok(drift() < -.2);
  assert.ok(v.ride.pose.v < v.base().v);
  v.advance(51.5);
  assert.deepEqual(v.ride.pose, v.base(), 'rejoins the shared path before the handoff');
  assert.equal(v.disposed(), 1);
  const arrival = voyage(l, e, 'in');
  assert.ok(await arrival.prompt(false).run(), 'ticket consumed on handoff');
  arrival.advance(5);
  arrival.controls.release();
  assert.equal(arrival.disposed(), 1);
  assert.notDeepEqual(arrival.ride.pose, arrival.base(), 'no snap on release');
  arrival.advance(33);
  assert.deepEqual(arrival.ride.pose, arrival.base());
}

const v = voyage(lines[0], 0);
let finish;
const late = createHelm(s => s, () => new Promise(resolve => { finish = resolve; }));
const delayed = v.prompt(true, late).run();
late.reset();
finish(v.panel);
assert.equal(await delayed, false, 'no late controls after disposal');
const stale = v.prompt();
v.stand(v.base(), 0, 3);
assert.equal(await stale.run(), false);
v.stand(v.base());
assert.ok(await v.prompt().run());
v.stand(v.base(), 2);
v.helm.step(.1, v.ride, false, v.now, () => true, v.ride.owner);
assert.equal(v.disposed(), 1, 'walking away gives the wheel back');
v.stand(v.base());
assert.ok(await v.prompt().run());
v.helm.check(v.ride, true);
v.helm.reset();
assert.equal(v.disposed(), 2, 'handoff removes controls once');
console.log('Coastal helm: both directions, steering and throttle, arrival, cancellation and handoff passed');
