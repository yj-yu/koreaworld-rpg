// Where the landmark models stand (public/data/world-static.json, landmarks-meta.json), for bakes that must leave them room.
import { readFileSync } from 'node:fs';
import { xz } from './korea-cells.mjs';

const json = f => JSON.parse(readFileSync(new URL('../../public/data/' + f, import.meta.url)));
// Every { id, x, z, boxes: [[x, z, ...] corners in the world] } whose id matches.
export function landmarkPlaces(re) {
  const meta = new Map(json('landmarks-meta.json').meta.map(m => [m.id, m])), out = new Map(), look = o => {
    if (!o || typeof o !== 'object') return;
    if (typeof o.id === 'string' && re.test(o.id) && Number.isFinite(o.lat) && !out.has(o.id)) {
      const m = meta.get(o.id), [x, z] = xz(o.lon, o.lat), a = m?.ry || 0, c = Math.cos(a), s = Math.sin(a);
      const corners = b => Array.isArray(b) ? [[b[0], b[2]], [b[1], b[2]], [b[1], b[3]], [b[0], b[3]]] : b.pts || [];
      out.set(o.id, { id: o.id, x, z, boxes: (m?.coll || []).map(b => corners(b).flatMap(([p, q]) => [x + p * c + q * s, z - p * s + q * c])).filter(P => P.length > 5) });
    }
    for (const v of Object.values(o)) look(v);
  };
  look(json('world-static.json'));
  return [...out.values()];
}
