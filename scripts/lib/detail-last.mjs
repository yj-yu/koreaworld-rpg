// Put the thin parts of a hero (tile rolls, lattices, rails) at the end of its
// index buffer and note where they start. Past 420 m the game draws only the
// first `standardCount` indices (src/landmarks/index.js, detailParts): a part
// `width` metres wide is about one pixel there, so the picture stays the same.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';

// Parts joined by shared corners, with their mean width (area over length).
export function parts(position, index, scale) {
  const seen = new Map(), corner = new Int32Array(position.getCount()), v = [];
  const at = new Float64Array(corner.length * 3);
  for (let i = 0; i < corner.length; i++) {
    position.getElement(i, v);
    for (let e = 0; e < 3; e++) at[i * 3 + e] = v[e] * scale[e];
    const key = v.map((n, e) => Math.round(n * scale[e] * 1000)).join();
    if (!seen.has(key)) seen.set(key, i);
    corner[i] = seen.get(key);
  }
  const up = corner.map((_, i) => i);
  const root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let t = 0; t < index.length; t += 3) for (const k of [1, 2])
    up[root(corner[index[t + k]])] = root(corner[index[t]]);
  const out = new Map();
  for (let t = 0; t < index.length; t += 3) {
    const r = root(corner[index[t]]);
    let p = out.get(r);
    if (!p) out.set(r, p = { tris: [], area: 0, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] });
    p.tris.push(t);
    const [a, b, c] = [0, 1, 2].map(k => at.subarray(index[t + k] * 3, index[t + k] * 3 + 3));
    const u = [0, 1, 2].map(e => b[e] - a[e]), w = [0, 1, 2].map(e => c[e] - a[e]);
    p.area += Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2;
    for (const q of [a, b, c]) for (let e = 0; e < 3; e++) { p.lo[e] = Math.min(p.lo[e], q[e]); p.hi[e] = Math.max(p.hi[e], q[e]); }
  }
  return [...out.values()].map(p => ({ ...p, width: p.area / Math.hypot(...p.hi.map((h, e) => h - p.lo[e])) }));
}

export async function detailLast(file, { width = .6, least = 2000, closeOnMobile = 0 } = {}) {
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), doc = await io.read(file);
  let standard = 0, total = 0;
  for (const node of doc.getRoot().listNodes()) {
    const prims = node.getMesh()?.listPrimitives() ?? [];
    if (prims.length !== 1 || !prims[0].getIndices()) continue;
    const idx = prims[0].getIndices(), index = idx.getArray();
    total += index.length / 3;
    if (index.length / 3 < least) { standard += index.length / 3; continue; }
    const all = parts(prims[0].getAttribute('POSITION'), index, node.getWorldScale());
    const main = all.filter(p => p.width >= width), fine = all.filter(p => p.width < width);
    const order = [...main, ...fine].flatMap(p => p.tris).flatMap(t => [index[t], index[t + 1], index[t + 2]]);
    const count = main.reduce((n, p) => n + p.tris.length * 3, 0);
    standard += count / 3;
    if (!count || !fine.length) continue;
    idx.setArray(index.constructor.from(order));
    const extras = { ...node.getExtras(), standardCount: count };
    if (closeOnMobile > 0) Object.assign(extras, { everyDevice: true, detailWithin: closeOnMobile });
    node.setExtras(extras);
  }
  await io.write(file, doc);
  return { standard, total };
}
