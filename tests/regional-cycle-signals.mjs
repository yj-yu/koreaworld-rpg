// node tests/regional-cycle-signals.mjs
// Exercise the rider and its collision pose on actual streamed roads.
// The only placement override starts one rider just before each line.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { regionalCity } from './helpers/regional-city.mjs';
import { createCityCyclists } from '../public/traffic-ext/cyclists-city.js';
import { flashing, signalPhaseState, SIGNAL_VEH as V } from '../src/traffic/signals.js';

globalThis.__game = { env: { tod: 'noon' } };
const { origin } = JSON.parse(readFileSync(new URL('../public/chunks/manifest.json', import.meta.url)));
const scene = new THREE.Scene();
const make = (graph, stopRem, inBox) => createCityCyclists(null, {
  THREE, scene, graph, origin, stopRem, inBox, flashing, signalPhaseState,
  lowSpec: true, heightAt: () => 0, unseen: () => false,
});
function place(C, e, s) {
  const r = C.riders[0];
  Object.assign(r, { on: true, kind: 'street', s, e, v: 5 });
  return r;
}

// Nearest of two unordered crossings, including a surveyed stop override.
// Waiting stops both the wheel rotation and the moving collision reference.
{
  const e = { kr: 1, c: 3, w: 7, L: 100, pts: [0, 0, 100, 0], cumLen: [0, 100],
    el: 0, ea: 0, ms: [[65, 1, 0], [35, 2, 0]] };
  const lights = [0, 1, 2].map(() => [0, 0, 1, 0, 0, null, 8, 10]);
  e.hd = { mid: new Map([[e.ms[1], 30]]) };
  let inside = false;
  const C = make({ lights }, () => 12, () => inside);
  const r = place(C, e, 24);
  const ride = t => C.update(.25, 0, 0, 12, t);
  ride(25);
  assert.ok(r.s > 24 && r.s < 25.25, 'slows before a red crossing');
  C.update(10, 0, 0, 12, 25);
  assert.equal(r.s, 29.1);
  const angle = r.angle;
  ride(26);
  assert.equal(r.angle, angle);
  assert.equal(r.obstacle.ref.motion[1], 0);
  ride(2);
  assert.ok(r.s > 29.1, 'resumes on green');
  r.s = 29.2;
  ride(27);
  assert.ok(r.s > 30, 'already past a line');
  r.s = 87.1;
  inside = true;
  ride(27);
  assert.ok(r.s > 88, 'clear the junction interior');
  inside = false;
  lights[0].fx = lights[0].fl = 1;
  r.s = 87.1;
  ride(27);
  assert.ok(r.s > 88, 'flashing beacon is not a permanent red');
  e.dead = true;
  ride(28);
  assert.equal(r.on, false, 'retired street does not keep a waiting rider');
  C.dispose();
}

const city = await regionalCity({ survey: true });
let checked = 0, surveyed = 0, arrows = 0, towns = 0;
try {
  const { graph } = city;
  const { edges, nodes, lights } = graph;
  // Non-fork two-way approaches use half the widest arm plus the 7 m
  // crossing allowance in the traffic manager. Prefer its cached value.
  const stop = e => e.sr ?? 7 + Math.max(e.w, ...nodes[e.v][3].map(id => edges[id].w)) / 2;
  const inside = e => {
    const L = lights[e.el];
    return Math.hypot(e.pts[0] - L[0], e.pts[1] - L[1]) < Math.max(10, L[7] * .6);
  };
  const C = make(graph, stop, inside);
  for (const [name, lat, lon] of [
    ['강릉'], ['둔산'], ['상무'], ['삼산'], ['구월'], ['세종'],
    ['안동', 36.568, 128.73], ['평창', 37.37, 128.39], ['해남', 34.573, 126.599],
  ]) {
    await city.go(lat ? [(lon - origin.lon) * origin.kx, (origin.lat - lat) * origin.kz] : name);
    const before = checked;
    for (const e of city.edges()) {
      if (e.c < 2 || e.c > 4 || e.ow || e.L > 350 || e.ms || e.el < 0 || inside(e)) continue;
      const L = lights[e.el], line = e.L - stop(e) - .9;
      if (line < 5 || flashing(L)) continue;
      const tick = t => C.update(.25, e.mx, e.mz, 12, t);
      const phase = t => signalPhaseState(L, t, e.ea, {}).veh;
      const times = new Map();
      for (let t = 0; t < 42; t += .5) times.set(phase(t), t);
      for (const red of [V.RED, V.YELLOW, V.RED_LEFT]) {
        if (!times.has(red)) continue;
        const r = place(C, e, line - .01);
        tick(times.get(red));
        assert.equal(r.s, line, name + ' rider crossed a closed line');
        assert.equal(r.obstacle.ref.motion[1], 0);
        tick(times.get(V.GREEN) ?? times.get(V.GREEN_LEFT));
        assert.ok(r.s > line);
        if (red === V.RED_LEFT) arrows++;
      }
      if (L.sv) surveyed++;
      checked++;
    }
    if (checked > before) towns++;
  }
  C.dispose();
} finally { city.close(); }
console.log('Regional cycle signals', { towns, checked, surveyed, arrows });
assert.ok(towns >= 6 && checked > 100 && surveyed > 20 && arrows > 10);
