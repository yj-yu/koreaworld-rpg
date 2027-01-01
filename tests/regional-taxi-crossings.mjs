// A taxi must clear the exit side of a signal as well as the approach,
// even if repeated attempts have relaxed the unsignalised junction checks.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { regionalCity } from './helpers/regional-city.mjs';
import { sampleEdgeAt } from '../src/traffic/road-graph.js';
import { placesToStop } from '../public/traffic-ext/called-taxi.js';
import { stopsNear, KINDS } from '../public/traffic-ext/dispatch.js';

const straight = (x, u, v) => ({
  u, v, L: 160, pts: [x, 0, x + 160, 0], cumLen: [0, 160],
  c: 2, w: 8, mx: x + 80, mz: 0, el: 0,
});
const approach = straight(-160, 3, 0), exit = straight(0, 0, 4);
exit.ms = [[50, 2, 0], [100, 1, 1]];
for (const loose of [false, true]) {
  const test = e => placesToStop([exit, e], sampleEdgeAt, [0, 0], 300, loose);
  const ok = test(approach);
  for (const s of [5, 15.99, 35, 50, 65, 99, 115, 145]) {
    assert.equal(ok(exit, s, s, 0, 1, 0), false, 'unsafe at ' + s);
  }
  for (const s of [16, 34, 66, 80, 116, 144]) {
    assert.equal(ok(exit, s, s, 0, 1, 0), true, 'legal at ' + s);
  }
  for (const change of [{ dead: true }, { ys: [1, 1] }, { el: -1 }, { v: 7 }]) {
    assert.ok(test({ ...approach, ...change })(exit, 6, 6, 0, 1, 0));
  }
}

// Reproduce the 2 m kerb samples used by dispatch, on the real road graph.
// Use its surveyed and estimated signals, not hard-coded node or light IDs.
const places = [
  ['Busan', 35.1578, 129.0597], ['Daegu', 35.8693, 128.596],
  ['Jeongseon', 37.3807, 128.6609], ['Muju', 36.0068, 127.6607],
  ['Haenam', 34.573, 126.599], ['Damyang', 35.321, 126.989],
  ['Andong', 36.568, 128.73], ['Jeju', 33.4997, 126.5312],
  ['Gwangju', 35.1505, 126.8615], ['Jinju', 35.182, 128.084],
  ['Pyeongchang', 37.37, 128.39], ['Yeosu', 34.744, 127.7326],
  ['Sejong', 36.48, 127.289], ['Guwol', 37.4483, 126.7052],
  ['Suwon', 37.2636, 127.0286], ['Ulsan', 35.5384, 129.34],
  ['Daejeon', 36.3515, 127.3845], ['Gangneung', 37.764, 128.899],
];
const { origin } = JSON.parse(readFileSync(new URL('../public/chunks/manifest.json', import.meta.url)));
const { len } = KINDS.taxi;
const city = await regionalCity();
const close = (a, b) => Math.abs(Math.floor(a / 250) - Math.floor(b / 250)) <= 2;
let junctions = 0, crossings = 0, affected = 0;
try {
  for (const [name, lat, lon] of places) {
    const x = (lon - origin.lon) * origin.kx, z = (origin.lat - lat) * origin.kz;
    await city.go([x, z]);
    const edges = city.edges().filter(e => close(e.mx, x) && close(e.mz, z));
    const live = edges.filter(e => !e.dead && !e.ys && e.L > 0);
    const signals = new Set(live.filter(e => e.el >= 0).map(e => e.v));
    const ok = placesToStop(edges, sampleEdgeAt, [x, z]);
    const retry = placesToStop(edges, sampleEdgeAt, [x, z], 300, true);
    // Control with only the old approach signal rule; keep identical road
    // geometry and cross-street checks (including object identity).
    const roads = live.map(e => ({ __proto__: e, ms: null, u: -1 }));
    const control = placesToStop(roads, sampleEdgeAt, [x, z]);
    let blocked = 0;
    for (const [i, e] of live.entries()) {
      if (e.cf || e.ring || !e.c || e.L < len + 8 || e.ly && (e.ly.k || e.ly.free < 2.9)) continue;
      for (let s = len / 2 + 2; s <= e.L - len / 2 - 3; s += 2) {
        const m = [s, 0, 0, 0];
        sampleEdgeAt(e, m, m);
        const w = Math.max(0, (e.w || 6) / 2 - 1.4);
        const X = m[0] - w * m[3], Z = m[1] + w * m[2];
        if (Math.hypot(X - x, Z - z) > 250) continue;
        const args = [s, X, Z, m[2], m[3]];
        const start = s < 16 && signals.has(e.u);
        const mid = e.ms?.some(([at]) => Math.abs(at - s) < 16);
        const prior = control(roads[i], ...args);
        assert.equal(ok(e, ...args), prior && !start && !mid, name);
        if (start || mid || e.el >= 0 && e.L - s < 16) assert.equal(retry(e, ...args), false, name);
        if (!prior || !(start || mid)) continue;
        if (start) junctions++;
        if (mid) crossings++;
        if (!blocked++) {
          const options = stopsNear({ x: X, z: Z }, edges, sampleEdgeAt, { len, ok, reach: 250 });
          assert.ok(options.length, 'alternative pickup missing at ' + name);
        }
      }
    }
    if (blocked) affected++;
  }
} finally {
  city.close();
}
assert.ok(affected >= 10 && junctions > 100 && crossings > 100);
console.log({ affected, junctions, crossings });
