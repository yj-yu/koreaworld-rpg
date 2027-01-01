// One instance serves one active area. The game keeps the stop labels,
// road geometry and player state on its side.
import { createPlanner } from '../../app-ext/regional-transit/planner.js';
import { projectedX, projectedZ } from '../../app-ext/regional-transit/planner-walk.js';

let planner;
self.onmessage = ({ data }) => {
  const positions = data.survey ?? data.positions;
  if (positions) {
    const { routes, shifts } = data;
    // Service offsets consume the survey coordinates synchronously. Only
    // the lazy walking grid needs positions afterwards, in game metres.
    const stops = { length: positions.length / 2, positions, use: data.use };
    planner = createPlanner({ stops, routes });
    const point = { lat: 0, lon: 0 };
    for (let i = 0; i < positions.length; i += 2) {
      point.lat = positions[i];
      point.lon = positions[i + 1];
      positions[i] = projectedX(point);
      positions[i + 1] = projectedZ(point);
    }
    if (data.survey) {
      // Sign-extend each 9-bit field independently. Divide the integer
      // sum once to recover the same decimal coordinate as the phone.
      for (let k = 0; k < shifts.length; k++) {
        const word = shifts[k];
        const index = (word >>> 18) * 2;
        const dx = (word << 14) >> 23, dz = (word << 23) >> 23;
        positions[index] = (Math.trunc(positions[index] * 10) + dx) / 10;
        positions[index + 1] = (Math.trunc(positions[index + 1] * 10) + dz) / 10;
      }
    } else {
      const scale = shifts instanceof Int32Array ? 10 : 1;
      for (let k = 0; k < shifts?.length; k += 3) {
        const index = 2 * shifts[k];
        positions[index] = shifts[k + 1] / scale;
        positions[index + 1] = shifts[k + 2] / scale;
      }
    }
    // serviceFor owns the normalized times and offsets. This worker's
    // private route copies only need stop order and provenance afterwards.
    for (const route of routes) {
      if (route.departures) route.departures = null;
      if (route.previousDepartures) route.previousDepartures = null;
      if (route.nextDepartures) route.nextDepartures = null;
      if (route.offsets) route.offsets = null;
    }
    return;
  }
  const { id, from, to, minute } = data;
  self.postMessage({ id, journey: planner.plan(from, to, minute, data.options) });
};
