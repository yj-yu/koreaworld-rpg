// The one copy of data/toll-gates.bin for all who ask: the plazas of the traffic and the ground of the streamer. A failed request is
// forgotten, so that a later one can succeed.
import { decodeGates } from './codec.js';

let pending = null;
export function tollGates(url = new URL('../../data/toll-gates.bin', import.meta.url).href) {
  return pending ??= fetch(url).then(r => { if (!r.ok) throw Error('No toll gates'); return r.arrayBuffer(); }).then(decodeGates).catch(() => { pending = null; return null; });
}
// Circles [x, z, radius] for the layers that dress bare pavement with trees, benches and lamps: a toll plaza is not such a place.
export const tollCircles = () => tollGates().then(G => (G || []).map(g => [g.x, g.z, Math.max(60, (g.hi - g.lo) / 2 + 10)]));
