// Resolve only the lights the traffic graph can actually keep in a local
// road sample. The survey can explicitly remove an estimated light.
import { existsSync, readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { slotRange, slotRoads, packOf } from '../../../public/structs/footways/slot.js';
import { decodeSignals } from '../../../public/traffic-ext/signal-survey/codec.js';
import { tileOf, TILE } from '../../../public/traffic-ext/junction-names/codec.js';
import { fitSignals } from '../../../public/traffic-ext/signal-survey/fit.js';
import { regionalWays } from '../../../public/traffic-ext/regional.js';
import { buildRoadGraph } from '../../../src/traffic/road-graph.js';
import { segD } from '../korea-cells.mjs';

function tiles(key, parse) {
  const cache = new Map();
  return id => {
    if (!cache.has(id)) {
      const file = new URL('../../../public/' + key + id + '.bin', import.meta.url);
      if (cache.size >= 12) cache.delete(cache.keys().next().value);
      cache.set(id, existsSync(file) ? parse(id, readFileSync(file)) : null);
    }
    return cache.get(id);
  };
}

function localSurvey() {
  const get = tiles('data/regional-signals/', decodeSignals);
  return {
    empty: (x, z) => !!get(tileOf(x, z))?.empty(x, z),
    junctions(x, z, r) {
      const out = [];
      for (let a = Math.floor((x - r) / TILE); a <= Math.floor((x + r) / TILE); a++) {
        for (let b = Math.floor((z - r) / TILE); b <= Math.floor((z + r) / TILE); b++) {
          for (const j of get(a + '_' + b)?.junctions || []) {
            if (Math.abs(j.x - x) <= r && Math.abs(j.z - z) <= r) out.push(j);
          }
        }
      }
      return out;
    },
  };
}

export function probe() {
  const survey = localSurvey();
  const get = tiles('korea/r_', (_, raw) => {
    const data = inflateRawSync(raw);
    return new DataView(data.buffer, data.byteOffset, data.byteLength);
  });
  return (x, z) => {
    const ways = [];
    let arterial = false;
    const start = n => Math.floor((n - 330) / 500), end = n => Math.floor((n + 330) / 500);
    for (let a = start(x); a <= end(x); a++) for (let b = start(z); b <= end(z); b++) {
      const d = get(packOf(a, b));
      if (!d) continue;
      for (const { c, w, flags: f, P } of slotRoads(d, ...slotRange(d, a, b), a, b)) {
        let distance = Infinity;
        for (let i = 1; i < P.length; i++) {
          distance = Math.min(distance, segD(x, z, ...P[i - 1], ...P[i]));
        }
        if (distance > 165) continue;
        if (distance < 25 && (f & 113)) return;
        if (distance <= 40 && c <= 2) arterial = true;
        ways.push({ c, w, f, o: f >> 1 & 1, bridge: !!(f & 1), pts: P });
      }
    }
    if (!ways.length || (!arterial && !survey.junctions(x, z, 40).length)) return;
    const [roads, direction] = regionalWays(ways);
    const g = buildRoadGraph(roads, null, null, direction, undefined, { arms: 1 });
    const by = g.lights.map(() => []);
    for (const e of g.edges) if (e.el >= 0) by[e.el].push(e);
    const usual = i => by[i].some(a => a.c <= 2 && by[i].some(b =>
      b.c <= 3 && Math.abs(a.dx1 * b.dx1 + a.dz1 * b.dz1) < .72));
    // Mirror createQueues' local light qualification without running
    // vehicles. The signal cycle phase does not affect plate placement.
    const { lights } = fitSignals(g, survey, usual, () => 0, e => !!roads[e.ri]?.ys);
    const close = lights.filter(L => Math.hypot(L[0] - x, L[1] - z) <= 52);
    if (close.length !== 1) return;
    const L = close[0], distance = Math.hypot(L[0] - x, L[1] - z);
    if (distance > 32 || L.fx) return;
    return { x: L[0], z: L[1], distance, measured: !!L.sv };
  };
}
