// The grounds of the freight places as outlines, for the layers that guess what else lies on bare ground: ../works/yards.js hands them on.
export const FILE = new URL('../../data/country/freight.json', import.meta.url);

/** Rectangles { u, v, w, d } a place takes besides its building */
const rectangles = ({ w, d, things, yard }) => (yard ? yard.map(q => (q.side % 2 ? { ...q, w: q.d, d: q.w } : q)) : [{ u: 0, v: things ? d / 2 : 0, w, d }, ...things || []]);

/** [x, z, x, z, ...] of each */
export const outlines = places => places.flatMap(p => {
  const [s, c] = [Math.sin(p.yaw), Math.cos(p.yaw)];
  return rectangles(p).map(q => [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([i, j]) => {
    const [u, v] = [q.u + i * q.w / 2, q.v + j * q.d / 2];
    return [p.x + c * u + s * v, p.z - s * u + c * v];
  }));
});
