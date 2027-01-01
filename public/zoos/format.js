// public/data/country/zoos.json as the pens of the game: metres on the map. Written by scripts/bake-regional-zoos.mjs.
const { cos, hypot, max, sin } = Math;

/** [[x, z], ...] of a row of decimetres from a middle */
const points = (row, m) => Array.from({ length: row.length / 2 }, (_, i) => [m.x + row[2 * i] / 10, m.z + row[2 * i + 1] / 10]);

export function decodeZoo(zoo) {
  const pens = zoo.pens.map((p, i) => ({
    zoo, key: `${zoo.id}${i}`, name: p.name, kind: p.kind,
    breeds: p.herds.map(h => h[0]),
    outline: points(p.line, zoo),
    board: p.board ? { x: zoo.x + p.board[0] / 10, z: zoo.z + p.board[1] / 10, nx: p.board[2], nz: p.board[3] } : null,
    things: p.things.map(([t, x, z, yaw, a, b]) => ({ t, x: zoo.x + x / 10, z: zoo.z + z / 10, yaw, a, b })),
    herds: p.herds.map(([breed, spots]) => ({ breed, spots: spots.map(([x, z, yaw, roam]) => ({ x: zoo.x + x / 10, z: zoo.z + z / 10, yaw, roam })) })),
  }));
  return { ...zoo, pens };
}

/** Places along a closed outline, no further apart than `step`: the corners stay. [[x, z], ...], the first one again at the end */
export function walk(outline, step) {
  const out = [];
  outline.forEach(([x, z], i) => {
    const [u, v] = outline[(i + 1) % outline.length];
    const n = max(1, Math.ceil(hypot(u - x, v - z) / step - .05));
    for (let k = 0; k < n; k++) out.push([x + (u - x) * k / n, z + (v - z) * k / n]);
  });
  return [...out, out[0]];
}

/** The smallest circle round points that is centred on the middle of their box */
export function circle(P) {
  const [xs, zs] = [0, 1].map(k => P.map(p => p[k]));
  const [x, z] = [xs, zs].map(v => (Math.min(...v) + max(...v)) / 2);
  return { x, z, r: max(...P.map(p => hypot(p[0] - x, p[1] - z))) };
}

/** From the frame of a thing to the map: u to its right, v to its front */
export const local = ({ x, z, yaw }) => (u, v) => [x + cos(yaw) * u + sin(yaw) * v, z - sin(yaw) * u + cos(yaw) * v];
