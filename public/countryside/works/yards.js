// The grounds of the works as outlines, for the layers that guess what else lies on bare ground: public/props/block-yards.js marks no car park there.
export const FILE = new URL('../../data/country/works.json', import.meta.url);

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

/** The outlines, or none where the list does not arrive */
export const loadYards = () => fetch(FILE).then(r => (r.ok ? r.json() : { works: [] })).then(d => outlines(d.works)).catch(() => []);
