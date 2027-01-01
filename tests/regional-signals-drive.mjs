// Cars at surveyed signals outside Seoul: the real road tiles and the real traffic manager in cities the survey covers.
//   the surveyed lights are in the street graph, cars stop at their red, every queue moves on, crossings between junctions work,
//   a graph built again a few hundred metres on shows the same lights, and without the tiles the game runs on the estimate as before.
// Run: node tests/regional-signals-drive.mjs [city ...] (names in tests/helpers/regional-city.mjs)
import assert from 'node:assert/strict';
import { regionalCity } from './helpers/regional-city.mjs';
import { flashing, signalPhaseState, SIGNAL_VEH as V } from '../src/traffic/signals.js';
import { createRedLightCam, redCamOn } from '../public/traffic-ext/red-light-cam.js';

const names = process.argv.slice(2), pick = names.length ? names : ['구월', '상무', '삼산'], SECONDS = 150;

async function drive(name, survey) {
  const city = await regionalCity({ survey });
  try {
    await city.go(name);
    const { lights } = city.graph, agents = city.traffic.agents, was = new Map(), still = new Map();
    const own = city.lights(), r = { lights: own.length, sv: own.filter(L => L.sv).length, green: 0, red: 0, waited: 0, longest: 0, mids: new Set(), ms: 0, speed: 0, n: 0 };
    const place = o => o.edge.L - o.motion[0];
    city.run(SECONDS, t => {
      const now = city.traffic.getSignalState().simTime;
      for (const a of agents) {
        if (!a.active || !a.edge?.kr || a.emg || a.police) { was.delete(a); still.delete(a); continue; }
        const e = a.edge, s = a.motion[0], v = a.motion[1], p = was.get(a);
        r.speed += v; r.n++;
        const wait = v < .2 ? (still.get(a) || 0) + 1 / 30 : 0; still.set(a, wait); r.longest = Math.max(r.longest, wait);
        if (wait > 3 && e.el >= 0 && lights[e.el]?.sv && place(a) < 45) r.waited++;
        // Out over the end of a road with a surveyed light: on which light? A right turn on red after a stop is allowed.
        if (p && p.e !== e && e.u === p.e.v && p.e.el >= 0 && lights[p.e.el]?.sv && !flashing(lights[p.e.el]) && p.e.L > 40 && !p.right) {
          const veh = [0, 4, 8].map(b => signalPhaseState(lights[p.e.el], now - b, p.e.ea, {}).veh); // it crossed the line some seconds ago
          if (veh.every(q => q === V.RED)) r.red++; else r.green++;
        }
        if (p?.e === e && e.ms) for (const [at, id, ax] of e.ms) if (lights[id].sv && p.s < at && s >= at) { r.ms++; r.mids.add(id); if (signalPhaseState(lights[id], now - 3, ax, {}).veh === V.RED && signalPhaseState(lights[id], now, ax, {}).veh === V.RED) r.red++; }
        was.set(a, { e, s, right: a.turn === 2 || a.sr });
      }
    });
    r.speed /= r.n;
    if (survey) { await city.go(name, 950); rebuilt(city, own); camera(city); }
    return r;
  } finally { city.close(); }
}

// The same light shows the same colour after the graph is built again
let kept = 0;
function rebuilt(city, before) {
  const { x, z } = city.st.pos;
  for (const L of city.lights()) {
    // Streets that end at the rim of the graph, 1.2 km out, can turn a junction into a crossing there. Nobody sees that far.
    if (Math.hypot(L[0] - x, L[1] - z) > 800) continue;
    const q = before.find(o => o !== L && o.sv && L.sv && Math.hypot(o[0] - L[0], o[1] - L[1]) < 2);
    if (!q) continue;
    const turn = Math.abs(q[2] * L[2] + q[3] * L[3]) < .7 ? 1 : 0;
    kept++;
    for (let t = 0; t < 42; t += 1) for (const ax of [0, 1]) assert.equal(signalPhaseState(L, t, ax, {}).veh, signalPhaseState(q, t, ax ^ turn, {}).veh, `light at ${L[0].toFixed(0)}, ${L[1].toFixed(0)} jumped`);
  }
}

// The red light camera reads the same lights: straight over a surveyed junction on red is seen, on green it is not
let shots = 0;
function camera(city) {
  const { lights, edges } = city.graph, e = edges.find(q => q.kr && !q.dead && lights[q.el]?.sv && !lights[q.el].fx && q.L > 80 && q.pts.length === 4);
  if (!e) return;
  const L = lights[e.el], G = globalThis.__game, old = { ...G };
  Object.assign(G, { st: { car: { vid: 'sedan' }, mode: 'drive' }, fleet: { currentSpec: { kind: 'car' } } });
  for (const want of [V.RED, V.GREEN]) {
    let t0 = 0; while (signalPhaseState(L, t0, e.ea, {}).veh !== want || signalPhaseState(L, t0 + 5, e.ea, {}).veh !== want || signalPhaseState(L, t0 - 1, e.ea, {}).veh !== want) t0 += .5;
    let now = t0 - 3; const cam = createRedLightCam(() => {}), x0 = e.pts.at(-2), z0 = e.pts.at(-1);
    const ctx = { drive: () => true, near: () => [], edges, stopLines: P => { const s = P[0], along = (x0 - s[1]) * e.dx1 + (z0 - s[2]) * e.dz1 - 14; return [[along, L, e.ea]]; }, sig: (l, ax, d = 0) => signalPhaseState(l, now + d, ax, {}).veh, flash: flashing, edgesNear: () => [] };
    for (let s = -60; s < 90; s += 12 / 30) { now += 1 / 30; cam.update(1 / 30, x0 + e.dx1 * s, z0 + e.dz1 * s, 12, ctx); }
    assert.equal(cam.stats.ran, want === V.RED ? 1 : 0, `camera on ${want === V.RED ? 'red' : 'green'} (${JSON.stringify(cam.stats)})`); shots++;
  }
  assert.equal(typeof redCamOn(L), 'boolean');
  Object.assign(G, old);
}

for (const name of pick) {
  const r = await drive(name, true), b = await drive(name, false);
  const text = q => `${q.lights} lights (${q.sv} surveyed), ${q.speed.toFixed(1)} m/s, longest stop ${q.longest.toFixed(0)} s`;
  console.log(`[info] ${name}: ${text(r)}, ${r.green} crossed on their light, ${r.red} on red, ${r.ms} over ${r.mids.size} crossing signals. Without the survey ${text(b)}`);
  assert.equal(b.sv, 0); assert.ok(b.lights > 20, 'the estimate stands in when the tiles are missing');
  assert.ok(r.sv >= 15, `${name}: surveyed lights in the graph`);
  assert.ok(r.green > 60 && r.waited > 100, `${name}: cars wait and go`);
  assert.ok(r.red <= (r.green + r.ms) * .03, `${name}: ${r.red} of ${r.green + r.ms} over a red light`);
  assert.ok(r.longest < 90, `${name}: a car stood ${r.longest.toFixed(0)} s`); // two cycles
  assert.ok(r.speed > b.speed * .85, `${name}: traffic flows as before`);
}
{ // The rush at Seomyeon with its surveyed signals: one signal of the estimate is gone, so the cars stand on one long approach instead of
  // spilling over the block before it (tests/korea-rush-queue-depth.mjs checks the spill on the estimate).
  const city = await regionalCity({ hour: 8 });
  await city.go('서면');
  let n = 0, standing = 0, k = 0;
  city.run(100, () => { if (k++ < 1500 || k % 30) return; n++; for (const a of city.traffic.agents) if (a.active && a.edge?.kr && a.motion[1] < .5 && (a.edge.jb || a.edge.ju)) standing++; });
  city.close();
  console.log(`[info] 서면 08:00: ${(standing / n).toFixed(1)} cars stand on the core approaches`);
  assert.ok(standing / n > 20, 'queues in the rush');
}
assert.ok(kept > 10, kept + ' lights compared over a rebuild'); assert.ok(shots >= 2, 'camera checked');
console.log(`[PASS] regional-signals-drive: ${pick.join(', ')}, ${kept} lights steady over a rebuild`);
