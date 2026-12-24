// 모든 지상 차의 조향(public/app-ext/fleet-drive.js): 화면 속도가 달라도 같고, 타이어가 버티는 만큼만 돌고, 놓으면 곧게 돌아온다
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createDrive, tune, DRY } from '../public/app-ext/fleet-drive.js';
import { setFleetSpecs } from '../src/fleet/specs.js';

const specs = setFleetSpecs(JSON.parse(fs.readFileSync('public/data/world-static.json')).fleetSpecs);
let count = 0;
for (const spec of Object.values(specs).filter(s => ['car', 'bus', 'moto'].includes(s.kind))) {
  for (const speed of [5, 16, 26]) {
    let reference;
    for (const hz of [30, 60, 120]) {
      const start = () => ({ car: { speed, steer: 0, yaw: 0 }, D: createDrive() });
      const run = ({ car, D }, steer, s) => { for (let i = 0; i < s * hz; i++) D.step(car, spec, { acc: .2, brk: 0, rev: 0, steer, slope: 0, mu: 1, vmax: 99 }, 1 / hz); return D.S.r; };
      const a = start(), rate = run(a, 1, 1), wheel = a.car.steer, T = tune(spec);
      assert.ok(rate > 0 && a.D.S.ay <= DRY * 1.1 * T.mu, spec.id + ' grip ' + a.D.S.ay);
      if (reference != null) assert.ok(Math.abs(reference / rate - 1) < .06, spec.id + ' same turn at ' + hz + ' Hz');
      reference = rate;
      if (speed === 5) assert.ok(speed / rate < Math.max(4.6, spec.length * 2), spec.id + ' low-speed turn ' + speed / rate);
      run(a, 0, .8);
      assert.ok(Math.abs(a.car.steer) < (speed === 5 ? wheel * .1 : .03) && Math.abs(a.D.S.r) < rate * .3, spec.id + ' wheel recenters ' + [speed, hz, a.car.steer / wheel, a.D.S.r / rate]);
      assert.ok(run(a, -.3, 1) < 0 && Math.abs(a.D.S.r) <= reference && a.car.steer < 0);
      assert.ok(run(start(), .1, 1) <= reference * .3, spec.id + ' small steering inputs stay controllable');
      count++;
    }
  }
}
assert.ok(count >= 17 * 3 * 3);
console.log('[PASS] road handling, turn and recovery at 30/60/120 Hz', count);
