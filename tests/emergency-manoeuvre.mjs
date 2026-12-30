// The direction at a waypoint describes the move into it. The next move can be the opposite one.
// 전후진 전환 직후에도 앞은 막고 지나온 자리는 비운다. node tests/emergency-manoeuvre.mjs
import assert from 'node:assert/strict';
import { createBypass, gap } from '../public/traffic-ext/bypass.js';

function check(hz, scenario, walking) {
  const edge = { L: 120 }, sign = scenario === 'forward' ? -1 : 1;
  const turn = scenario !== 'away' && scenario !== 'blocked';
  const car = x => ({
    edge, len: 4.7, wid: 1.85, active: true, lane: 0, lo: 0, em: { state: 'drive' },
    motion: [x, 0, 0, 0, x, 0, 0, 1, 0, Math.PI / 2, 0, 0],
  });
  const crew = car(60), other = car(0);
  const st = { mode: walking ? 'walk' : 'other', pos: { x: 0, y: 0, z: 0 } };
  const length = walking ? .8 : other.len, width = walking ? .8 : other.wid;
  other.active = false;
  const by = createBypass({
    agents: [crew, other], st, surf: () => 0,
    laneMin: () => -3, laneRight: () => 3, laneOffset: () => 0, laneCount: () => 1,
    sample(_, m, out) { out[0] = m[0]; out[1] = 0; out[2] = 1; out[3] = 0; },
  });
  const path = Array.from({ length: 21 }, (_, i) => ({
    x: 60 + sign * (turn && i > 2 ? 4 - i : i) * .3,
    z: 0, tx: 1, tz: 0, d: turn && i > 2 ? -sign : sign, w: false,
  }));
  by.follow({ ag: crew, state: 'drive' }, path);
  let stop, obstacle, clearance = Infinity;
  for (let i = 0; i < hz * 9; i++) {
    const y = crew.yard, m = crew.motion;
    // Another responder or the player on foot arrives after planning. At a reversal it blocks the first return step.
    // On the straight stretch the same gap behind the vehicle must let it drive away.
    if (stop == null && y && (turn ? y.i === 2 : y.k >= .45)) {
      stop = m[4];
      const towards = scenario === 'blocked' ? 1 : -sign;
      obstacle = stop + towards * ((crew.len + length) / 2 + .14);
      if (walking) st.pos.x = obstacle;
      else { other.motion[0] = other.motion[4] = obstacle; other.active = true; }
    }
    if (scenario === 'clears' && i >= hz * 2) {
      other.active = false; st.pos.x = 0; obstacle = null;
    }
    y?.drive(crew, m, 1 / hz);
    if (obstacle != null) clearance = Math.min(clearance,
      gap(m[4], 0, 1, 0, crew.len, crew.wid, obstacle, 0, 1, 0, length, width));
  }
  const label = (walking ? 'pedestrian ' : 'vehicle ') + scenario + ' at ' + hz + ' Hz';
  assert.ok(Number.isFinite(stop) && clearance > 0 && clearance < Infinity, label + ' clearance ' + clearance);
  assert.equal(crew.yard, null, label + ' settles');
  const free = scenario === 'away' || scenario === 'clears';
  assert.equal(crew.motion[4], free ? path.at(-1).x : stop, label);
}

for (const hz of [20, 30, 60]) {
  for (const scenario of ['reverse', 'forward', 'away', 'blocked', 'clears']) {
    check(hz, scenario, true);
    check(hz, scenario, false);
  }
}
console.log('[PASS] first step after a reversal and clearance at a partial step');
