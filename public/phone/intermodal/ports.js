import { PORTS } from '../../harbours/ports.js';
import { lines } from '../../harbours/service.js';
import { world } from '../../harbours/quay.js';

function counter(port, way, quay) {
  const desk = quay?.at?.counter;
  if (quay?.pl && desk) return world(quay.pl, desk[0], desk[2]);

  // A distant quay has no terrain mesh yet. The baked lane marks which
  // side of the hull faces land. In ferry deck coordinates this spot is
  // within the 2.2 m ticket interaction radius across all hall positions.
  // Check both orientations and terrain extremes in intermodal-ports.mjs.
  const { f, shore } = way;
  const [x, z] = port.at;
  const axes = { x, z, c: Math.cos(f) * shore, s: Math.sin(f) * shore };
  return world(axes, 18.8, -17.1 * shore);
}

function connections({ stops, modes }, x, z) {
  const rail = modes[1].base;
  const near = [];
  for (let id = 0; id < stops.length; id++) {
    const [, sx, sz] = stops[id];
    const distance = Math.hypot(x - sx, z - sz);
    if (distance < 6000) near.push({ id, meters: Math.round(distance) });
  }
  near.sort((a, b) => a.meters - b.meters || a.id - b.id);
  // Reserve the last slot for the other mode when four close stops
  // would otherwise hide the nearest station or coach terminal.
  if (near.length > 4) {
    const other = near.findIndex(stop => (stop.id >= rail) !== (near[0].id >= rail));
    if (other >= 4) near[3] = near[other];
    near.length = 4;
  }
  return near;
}

// Import this module only when opening the harbour picker. The simulated
// service clock runs separately from the coach/rail timetable. Only show
// the line's indicative crossing duration, never infer departures from it.
export async function harbours(directory, G = globalThis.__game) {
  const result = new Map();
  for (const line of lines) {
    if (line.ship === 'cruise') continue;
    for (const end of [0, 1]) {
      const id = end ? line.b : line.a;
      const to = end ? line.a : line.b;
      if (!result.has(id)) {
        const port = PORTS[id];
        const quay = G?.harbours?.ports?.find(p => p.id === id)?.quay;
        const [x, z] = counter(port, line.ways[end], quay);
        result.set(id, {
          name: port.name, en: port.en, id, x, z,
          near: connections(directory, x, z), routes: []
        });
      }
      result.get(id).routes.push({ to, minutes: line.min });
    }
  }
  return [...result.values()];
}
