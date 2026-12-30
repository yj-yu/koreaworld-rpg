// The beaches of the mainland outside Jeju and Ulleungdo: their shore lines, days and what is known of each (public/data/country/beaches.json,
// scripts/bake-beach-shores.mjs from data/beaches/beaches.json). A place on a beach is told by two numbers: s, metres along the line, and d, metres
// inland of the water (below 0: out at sea). The sand is on the left of the line, x to the east and z to the south.
const { hypot, max, min } = Math;

/** Metres from the first point to every point of a line */
const lengths = L => L.reduce((s, p, i) => { s.push(i ? s[i - 1] + hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]) : 0); return s; }, []);

function unpack(row, seasons, index) {
  const L = [];
  let [x, z] = [0, 0];
  for (let i = 0; i < row.line.length; i += 2) L.push([x += row.line[i], z += row.line[i + 1]]);
  const xs = L.map(p => p[0]);
  const zs = L.map(p => p[1]);
  const at = lengths(L);
  const tags = new Set(row.tags || []);
  return { id: row.id, name: row.name, wide: row.wide, season: seasons[row.season] || null, has: t => tags.has(t), index, L, at, long: at.at(-1), box: [min(...xs), min(...zs), max(...xs), max(...zs)], keep: row.keep || [] };
}

export const read = data => data.beaches.map((row, i) => unpack(row, data.seasons, i));

// Both themes of one scene share surveys. A new scene may have different
// ground loaded and must not inherit the old scene's unfinished request.
const shared = new WeakMap();
export function load(env) {
  if (!shared.has(env)) {
    shared.set(env, env.json('country/beaches.json').then(read, e => { shared.delete(env); throw e; }));
  }
  return shared.get(env);
}

/** Those whose box comes within r of a point */
export function within({ box }, x, z, r) {
  return x > box[0] - r && x < box[2] + r && z > box[1] - r && z < box[3] + r;
}

export function near(list, x, z, r) {
  return list.filter(b => within(b, x, z, r));
}

/** Point and directions at s metres along the line: { x, z, tx, tz (along), nx, nz (inland) }. The directions turn evenly between the points */
export function frame(b, s) {
  const { L, at } = b;
  const q = max(0, min(b.long, s));
  let i = min(L.length - 2, Math.floor(q / b.long * (L.length - 1)));
  while (i > 0 && at[i] > q) i--;
  while (i < L.length - 2 && at[i + 1] < q) i++;
  const t = (q - at[i]) / (at[i + 1] - at[i] || 1);
  const way = k => [L[min(L.length - 1, k + 1)][0] - L[max(0, k - 1)][0], L[min(L.length - 1, k + 1)][1] - L[max(0, k - 1)][1]];
  const [a, c] = [way(i), way(i + 1)];
  let tx = a[0] + (c[0] - a[0]) * t;
  let tz = a[1] + (c[1] - a[1]) * t;
  const l = hypot(tx, tz) || 1;
  tx /= l;
  tz /= l;
  return { x: L[i][0] + (L[i + 1][0] - L[i][0]) * t, z: L[i][1] + (L[i + 1][1] - L[i][1]) * t, tx, tz, nx: tz, nz: -tx };
}

/** Where a point is on a beach: { s, d, off }. off: metres to the line, below 0 never; past the ends s stays at the end */
export function locate(b, x, z) {
  let best = { off: Infinity, s: 0, d: 0 };
  for (let i = 0; i + 1 < b.L.length; i++) {
    const [ax, az] = b.L[i];
    const [dx, dz] = [b.L[i + 1][0] - ax, b.L[i + 1][1] - az];
    const l2 = dx * dx + dz * dz || 1;
    const t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / l2));
    const [ox, oz] = [x - ax - dx * t, z - az - dz * t];
    const off = hypot(ox, oz);
    if (off < best.off) best = { off, s: b.at[i] + t * (b.at[i + 1] - b.at[i]), d: ox * dz - oz * dx >= 0 ? off : -off };
  }
  return best;
}
