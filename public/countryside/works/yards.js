// The grounds of the works as outlines, for the layers that guess what else lies on bare ground: public/props/block-yards.js marks no car park there.
import { FILE as FREIGHT, outlines as freight } from '../freight/yards.js';

export const FILE = new URL('../../data/country/works.json', import.meta.url);
const RELICS = new URL('../../data/country/relics.json', import.meta.url); // monuments and old houses, public/countryside/relics

/** [x, z, x, z, ...] of every fenced yard, and of what stands beside a mill */
export function outlines(works) {
  const out = [];
  for (const { x, z, yaw, w, d, yard = null, tanks } of works) {
    if (tanks) continue;
    const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    for (const q of yard ? yard.map(p => ({ ...p, turned: p.side % 2 })) : [{ u: 0, v: 0, w, d }]) {
      const [a, b] = q.turned ? [q.d / 2, q.w / 2] : [q.w / 2, q.d / 2];
      out.push([[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([i, j]) => { const [u, v] = [q.u + i * a, q.v + j * b]; return [x + c * u + s * v, z - s * u + c * v]; }));
    }
  }
  return out;
}

const read = (file, use) => fetch(file).then(r => (r.ok ? r.json().then(use) : [])).catch(() => []);
/** The outlines of the works, the monuments and the freight places. A list that does not arrive counts as empty */
export const loadYards = () => Promise.all([read(FILE, d => outlines(d.works)), read(RELICS, d => outlines(d.relics)), read(FREIGHT, d => freight(d.places))]).then(a => a.flat());
