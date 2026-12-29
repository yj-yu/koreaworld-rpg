// Surveyed signals on a street graph outside Seoul (public/traffic-ext/signal-survey/fit.js, packs.js) and what the signal plan makes of them.
// Small graphs with known answers. Run: node tests/regional-signals-fit.mjs
import assert from 'node:assert/strict';
import { fitSignals } from '../public/traffic-ext/signal-survey/fit.js';
import { createSignalPacks } from '../public/traffic-ext/signal-survey/packs.js';
import { encodeSignals } from '../public/traffic-ext/signal-survey/codec.js';
import { createRegionPlan } from '../public/traffic-ext/signal-plan.js';
import { flashLights } from '../public/traffic-ext/regional.js';
import { buildRoadGraph } from '../src/traffic/road-graph.js';
import { flashing, leftArrow, setNightFlash, signalPhaseState, SIGNAL_VEH as V } from '../src/traffic/signals.js';

// An arterial along x and streets across it, far from Seoul. [class, width, x, z, ...]
const X0 = 60000, Z0 = 60000, line = (c, w, ...p) => [c, w, ...p.map((v, i) => v + (i % 2 ? Z0 : X0))];
const main = xs => line(1, 24, ...[-600, ...xs, 900].flatMap(x => [x, 0])), street = (x, c = 3, w = 14) => line(c, w, x, -300, x, 0, x, 300);
const arm = (deg, dist = 18, arrow = false) => ({ ux: Math.sin(deg * Math.PI / 180), uz: Math.cos(deg * Math.PI / 180), dist, arrow }), E = 90, W = -90, S = 0, N = 180;
const at = (x, arms, more = {}) => ({ x: X0 + x, z: Z0 + 2, walk: true, cross: true, flash: false, arms, ...more });
function fit(roads, junctions, empty = () => false) {
  const g = buildRoadGraph(roads, null, null, undefined, undefined, { arms: 1 }), by = i => g.edges.filter(e => e.el === i);
  const keep = g.lights.map((_, i) => by(i).some(a => a.c <= 2 && by(i).some(b => b.c <= 3 && Math.abs(a.dx1 * b.dx1 + a.dz1 * b.dz1) < .72)));
  const r = fitSignals(g, { junctions: () => junctions, empty }, i => keep[i], () => 0, () => false);
  return { ...r, nodes: g.nodes, edges: g.edges, near: x => r.lights.filter(L => Math.hypot(L[0] - X0 - x, L[1] - Z0) < 30) };
}
const planned = g => { createRegionPlan()(g, () => false, 0); return g; };

{ // Nothing surveyed: the estimate, as before
  const g = fit([main([0, 400]), street(0), street(400)], []);
  assert.equal(g.lights.length, 2); assert.ok(g.lights.every(L => L.est && !L.sv));
  assert.ok(g.edges.every(e => e.el < 0 || g.nodes[e.v][4] === e.el));
}
{ // One surveyed signal, one junction the survey found bare, one nobody looked at, and a signal the estimate does not have
  const g = fit([main([-300, 0, 300, 600]), street(-300), street(0), street(300), street(600, 4, 6)],
    [at(0, [arm(E, 18, true), arm(W, 18, true), arm(S), arm(N)]), at(600, [arm(E), arm(W), arm(S)])], x => Math.abs(x - X0 - 300) < 70);
  assert.ok(g.near(0)[0]?.sv && g.near(600)[0]?.sv, 'surveyed'); assert.equal(g.near(300).length, 0, 'the survey found none');
  assert.ok(g.near(-300)[0]?.est && !g.near(-300)[0].sv, 'not surveyed: estimate'); assert.equal(g.stats.dropped, 1);
  assert.ok(g.edges.some(e => e.el >= 0 && g.lights[e.el] === g.near(600)[0]), 'streets end at the added light');
  planned(g);
  const L = g.near(0)[0], ew = Math.abs(L[2]) > .7 ? 0 : 1;
  assert.ok(leftArrow(L, ew) && !leftArrow(L, 1 - ew), 'the left arrow stays on the road that has the lamp');
  for (let t = 0, both = 0; t < 42; t += .25) { for (const ax of [0, 1]) both += signalPhaseState(L, t, ax, {}).veh !== V.RED; assert.ok(both < 2, 'one road at a time'); both = 0; }
}
{ // Arrow lamps on both roads: both keep a separate left turn and time to go straight
  const g = planned(fit([main([0]), street(0)], [at(0, [E, W, S, N].map(d => arm(d, 18, true)))])), L = g.near(0)[0];
  assert.ok(leftArrow(L, 0) && leftArrow(L, 1));
  for (const ax of [0, 1]) { let go = 0, left = 0; for (let t = 0; t < 42; t += .25) { const v = signalPhaseState(L, t, ax, {}).veh; go += v === V.GREEN; left += v === V.RED_LEFT; } assert.ok(go >= 40 && left >= 10, `${go} ${left}`); }
}
{ // A pedestrian signal between junctions holds both directions, once, though its halves are two records
  const g = planned(fit([main([0, 500]), street(0), street(500)], [at(240, [arm(E, 6)], { cross: false }), at(262, [arm(W, 6)], { cross: false })]));
  const mid = g.near(250), on = g.edges.filter(e => e.ms);
  assert.equal(mid.length, 1); assert.equal(on.length, 2); assert.ok(on.every(e => e.ms.length === 1 && g.lights[e.ms[0][1]] === mid[0]));
  assert.ok(Math.abs(on[0].ms[0][0] + on[1].ms[0][0] - on[0].L) < 1, 'the same place from both ends');
  let green = 0; for (let t = 0; t < 42; t++) green += signalPhaseState(mid[0], t, 0, {}).veh === V.GREEN;
  assert.ok(green > 15 && green < 32, 'cars go most of the time, people cross in the rest: ' + green);
}
{ // A row of fallback positions close to a surveyed signal: its lane was followed past them
  const g = fit([main([-60, 0]), street(-60), street(0)], [at(0, [arm(E), arm(W), arm(S), arm(N)])]);
  assert.equal(g.lights.length, 1); assert.ok(g.lights[0].sv);
}
{ // Beacons flash all day. The bigger road goes on amber, the other stops. The night rule leaves them alone.
  const g = planned(fit([main([0, 400]), street(0), street(400)], [at(0, [arm(E), arm(S)], { flash: true }), at(200, [arm(E)], { flash: true })]));
  const L = g.near(0)[0], ew = Math.abs(L[2]) > .7 ? 0 : 1, other = g.near(400)[0];
  assert.equal(g.near(200).length, 0, 'a beacon on the open road holds nobody');
  assert.ok(L.fx && L.fl === ew + 1 && flashing(L) && !flashing(other));
  for (let t = 0; t < 42; t += 5) assert.deepEqual([0, 1].map(ax => signalPhaseState(L, t, ax, {}).veh), ew ? [V.RED, V.GREEN] : [V.GREEN, V.RED]);
  flashLights(g.edges, g.lights); assert.equal(L.fl, ew + 1);
  setNightFlash(1); assert.ok(flashing(L)); setNightFlash(0); assert.ok(flashing(L) && !flashing(other));
}
{ // Tiles: waited for, kept within a bound, and any failure means "not surveyed"
  let now = 0, asked = [];
  const wait = () => new Promise(r => setTimeout(r, 2)), tile = (id, x) => encodeSignals(id, { junctions: [{ x, z: 8000, cross: true, arms: [{ heading: 0, dist: 9 }] }], empty: [] });
  const ids = Array.from({ length: 12 }, (_, i) => i + '_0');
  const P = createSignalPacks(async f => { asked.push(f); return f === 'index.json' ? { tiles: ids } : f === '3_0.bin' ? new Uint8Array(3) : f === '4_0.bin' ? null : tile(f.slice(0, -4), 16000 * parseInt(f) + 8000); });
  assert.equal(P.ready(8000, 8000, now), false); await wait(); assert.equal(P.ready(8000, 8000, now), true);
  assert.equal(P.junctions(8000, 8000, 100).length, 1); assert.equal(asked.filter(f => f === '0_0.bin').length, 1);
  for (const i of [3, 4]) { P.ready(16000 * i + 8000, 8000, now); await wait(); assert.equal(P.ready(16000 * i + 8000, 8000, now), true); assert.equal(P.junctions(16000 * i + 8000, 8000, 100).length, 0); assert.equal(P.empty(16000 * i + 8000, 8000), false); }
  for (let i = 0; i < 12; i++) { P.ready(16000 * i + 8000, 8000, now); await wait(); } assert.ok(P.size <= 4, P.size + ' tiles kept');
  let answer; const slow = createSignalPacks(f => f === 'index.json' ? { tiles: ids } : new Promise(ok => { answer = () => ok(tile('0_0', 8000)); }));
  assert.equal(slow.ready(8000, 8000, now), false); now += 3; await wait();
  assert.equal(slow.ready(8000, 8000, now), true, 'a slow line does not keep the streets empty'); assert.equal(slow.late(), false);
  answer(); await wait(); assert.equal(slow.late(), true, 'come in after the graph was built'); assert.equal(slow.ready(8000, 8000, now), true); assert.equal(slow.late(), false, 'once');
  // Both sides of a tile boundary missed the first graph. One response may stall.
  const pending = new Map();
  const pair = createSignalPacks(f => f === 'index.json' ? { tiles: ids } : new Promise(ok => pending.set(f, ok)));
  assert.equal(pair.ready(16000, 8000, 0), false); await wait();
  assert.equal(pair.ready(16000, 8000, 2), true);
  for (const [id, x] of [['1_0', 16020], ['0_0', 15980]]) {
    pending.get(id + '.bin')(tile(id, x)); await wait();
    assert.equal(pair.late(), true, 'each available side can replace its estimates');
    assert.equal(pair.ready(16000, 8000, 3), true);
    assert.equal(pair.late(), false);
  }
  assert.equal(pair.junctions(16000, 8000, 50).length, 2);
  const none = createSignalPacks(async () => { throw Error('offline'); }); none.ready(0, 0, now); await wait(); assert.equal(none.ready(0, 0, now), true);
  for (const fail of ['index.json', '0_0.bin', 'broken']) {
    let failed = false, calls = 0;
    const retry = createSignalPacks(async f => {
      calls++;
      if (!failed && (f === fail || fail === 'broken' && f === '0_0.bin')) {
        failed = true;
        return fail === 'broken' ? new Uint8Array(2) : null;
      }
      return f === 'index.json' ? { tiles: ['0_0'] } : tile('0_0', 8000);
    });
    retry.ready(8000, 8000, 0); await wait();
    const first = calls;
    assert.equal(retry.ready(8000, 8000, 1), true); await wait();
    assert.equal(calls, first, 'no hot retry');
    assert.equal(retry.junctions(8000, 8000, 100).length, 0);
    assert.equal(retry.ready(8000, 8000, 30), true, 'keep the estimate during a retry');
    await wait();
    assert.equal(retry.late(), true, fail);
    assert.equal(retry.ready(8000, 8000, 31), true);
    assert.equal(retry.late(), false, 'invalidate once');
    assert.equal(retry.junctions(8000, 8000, 100).length, 1);
    retry.ready(24000, 8000, 60); await wait();
    retry.ready(24000, 8000, 120); await wait();
    assert.equal(calls, first + (fail === 'index.json' ? 2 : 1), 'no fetch for an unlisted tile');
  }
}
console.log('[PASS] regional-signals-fit');
