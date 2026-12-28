// node tests/regional-signal-opposition.mjs
import assert from 'node:assert/strict';
import { regionalCity } from './helpers/regional-city.mjs';
import { createRegionPlan } from '../public/traffic-ext/signal-plan.js';
import { signalPhaseState, SIGNAL_VEH as V } from '../src/traffic/signals.js';

// A T has two parallel inbound lanes. A road behind the junction then
// arrives with the next chunk. It shares a signal but not the same node.
const plan = createRegionPlan();
function junction(opposed) {
  const light = Object.assign([0, 0, 1, 0, 0, null, 13, 11], { est: 1 });
  const nodes = Array.from({ length: 8 }, () => [0, 0, 0, []]);
  const edges = [];
  function road(u, v, dx, dz, w, el = 0) {
    nodes[u][3].push(edges.length);
    edges.push({ u, v, el, ea: dx ? 0 : 1, dx0: dx, dx1: dx, dz0: dz, dz1: dz, w, L: 80 });
  }
  road(0, 1, 1, 0, 18);
  road(1, 2, 1, 0, 18, -1);
  road(3, 4, 0, 1, 8);
  road(5, 4, 0, 1, 8);
  if (opposed) road(6, 7, 0, -1, 8);
  plan({ edges, nodes, lights: [light] }, () => false, 0);
  return light;
}
const a = junction(false), b = junction(true);
assert.equal(a.stem, 2);
assert.equal(b.stem, 0);
assert.equal(signalPhaseState(a, a.s1 + 1, 1, {}).veh, V.GREEN_LEFT);
assert.equal(signalPhaseState(b, a.s1 + 1, 1, {}).veh, V.GREEN);
for (let t = 0; t < 42; t += .25) for (const axis of [0, 1]) {
  const first = signalPhaseState(a, t, axis, {}), next = signalPhaseState(b, t, axis, {});
  assert.equal(next.ped, first.ped);
  assert.equal(next.veh, first.veh === V.GREEN_LEFT ? V.GREEN : first.veh);
}

const city = await regionalCity({ survey: true });
let compared = 0, surveyed = 0, stems = 0;
try {
  for (const name of ['동성로', '강릉', '삼산', '둔산']) for (const dx of [0, 900]) {
    await city.go(name, dx);
    const by = new Map();
    for (const e of city.edges()) {
      if (e.el < 0) continue;
      const L = city.graph.lights[e.el];
      if (!L.s1 || L.fx || Math.hypot(e.pts[0] - L[0], e.pts[1] - L[1]) < Math.max(10, L[7] * .6)) continue;
      const k = e.el * 2 + e.ea;
      if (!by.has(k)) by.set(k, []);
      by.get(k).push(e);
    }
    for (const arms of by.values()) {
      const { el, ea } = arms[0], L = city.graph.lights[el];
      if (L.stem >> ea & 1) stems++;
      if (!arms.some(u => arms.some(v => u.dx1 * v.dx1 + u.dz1 * v.dz1 < -.5))) continue;
      compared++;
      if (L.sv) surveyed++;
      const t = (ea ? L.s1 : 0) - L[4] + 1;
      assert.notEqual(signalPhaseState(L, t, ea, {}).veh, V.GREEN_LEFT,
        name + ' opposing approaches at ' + L[0] + ', ' + L[1]);
    }
  }
} finally { city.close(); }
assert.ok(compared > 100 && surveyed > 10 && stems > 10);
console.log('Opposing approaches', { compared, surveyed, stems });
