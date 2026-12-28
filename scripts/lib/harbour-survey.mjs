// Exercise the exact client motion, including the two different rotations
// inbound and outbound. Only the bake and standalone checks import this.
import { PORTS } from '../../public/harbours/ports.js';
import { LANES } from '../../public/harbours/lanes.js';
import { wayOut } from '../../public/harbours/service.js';
import { turnClear } from './harbour-turn.mjs';

export function dimensions(port) {
  return port.ship === 'cruise' ? [174, 21] : [23, 5.5];
}

export function* samples(length, width) {
  const n = Math.ceil(length / 10);
  const m = Math.ceil(width / 10);
  for (let i = -n; i <= n; i++) {
    for (let j = -m; j <= m; j++) yield [length * i / n, width * j / m];
  }
}

// At 10 m resolution a fixed quay can already overlap a hull at rest.
// Report these cells separately. Never exempt a new cell or a later
// return to the same cell after leaving the quay.
export function survey(route, offsets, cover) {
  const start = route.at(0);
  const berth = new Set();
  let probes = 0, dock = 0, contacts = 0, first;
  let alongside = true;
  for (let k = 0; k <= Math.ceil(route.T * 4); k++) {
    const time = Math.min(k / 4, route.T);
    const { x, z, out, back } = route.at(time);
    let grounded = false;
    for (const yaw of [out, back]) {
      const c = Math.cos(yaw), s = Math.sin(yaw);
      for (const [a, b] of offsets) {
        const u = x + s * a + c * b, v = z + c * a - s * b;
        const value = cover(u, v);
        if (!Number.isFinite(value) || value < 0 || value === 255) throw Error('Missing harbour terrain at ' + [u, v]);
        probes++;
        if (value === 3) continue;
        const cell = Math.round(u / 10) + ',' + Math.round(v / 10);
        if (!time) berth.add(cell);
        grounded = true;
        if (alongside && out === start.out && back === start.back && berth.has(cell)) {
          dock++;
        } else {
          contacts++;
          first ??= { time, x: u, z: v, value };
        }
      }
    }
    if (!grounded) alongside = false;
  }
  return { probes, dock, contacts, first };
}

export async function surveyHarbour(id, terrain) {
  const port = PORTS[id], lane = LANES[id];
  const [length, width] = dimensions(port);
  const reach = Math.ceil(Math.hypot(length, width)) + 10;
  // Preload a small box covering the sideways departure, backing run and
  // all points up to the sea transfer. Bound it before loading any tiles.
  const xs = [port.at[0]], zs = [port.at[1]];
  for (let i = 0; i < lane.path.length; i += 2) {
    xs.push(lane.path[i]); zs.push(lane.path[i + 1]);
  }
  xs.push(xs[1] + Math.sin(lane.f) * lane.run);
  zs.push(zs[1] + Math.cos(lane.f) * lane.run);
  const tiles = values => {
    const lo = Math.floor((Math.min(...values) - reach) / 1000);
    const hi = Math.floor((Math.max(...values) + reach) / 1000);
    if (!Number.isFinite(lo + hi) || hi - lo > 6) throw Error('Invalid harbour extent: ' + id);
    return Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  };
  const gx = tiles(xs), gz = tiles(zs);
  for (const i of gx) for (const j of gz) await terrain.tileOf(i, j);
  const water = (x, z) => terrain.coverNow(x, z) === 3;
  const clear = turnClear(xs[1], zs[1], length, width, water);
  return { id, clear, ...survey(wayOut(id), [...samples(length, width)], terrain.coverNow) };
}
