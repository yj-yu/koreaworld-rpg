// Remove the triangles of a building that no eye outside can see: box backs
// against a wall, sills inside a frame, undersides on the ground. From points
// on each triangle, rays go out over its front half space. If every ray meets
// other surfaces, nothing is lost by leaving the triangle out. What only a
// thin part hides stays, because past 420 m the thin parts are not drawn
// (detail-last.mjs). In an arcade people look around inside: there a ray only
// counts as stopped within `indoors` metres. With `turn`, a face seen only from
// behind was wound the wrong way: it is turned to face out instead.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { compactPrimitive, simplifyPrimitive } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import { parts } from './detail-last.mjs';

const RAYS = 128, LEAF = 6;
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// Bounding volume tree over triangles T (nine numbers each), with an any-hit query.
function tree(T) {
  const n = T.length / 9, order = Array.from({ length: n }, (_, i) => i), mid = new Float64Array(n * 3), nodes = [];
  for (let i = 0; i < n; i++) for (let e = 0; e < 3; e++) mid[i * 3 + e] = (T[i * 9 + e] + T[i * 9 + 3 + e] + T[i * 9 + 6 + e]) / 3;
  const build = (from, to) => {
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], id = nodes.length, node = { lo, hi, from, to, left: 0, right: 0 };
    nodes.push(node);
    for (let k = from; k < to; k++) for (let v = 0; v < 9; v++) {
      const x = T[order[k] * 9 + v], e = v % 3;
      if (x < lo[e]) lo[e] = x;
      if (x > hi[e]) hi[e] = x;
    }
    if (to - from > LEAF) {
      const axis = [0, 1, 2].reduce((a, e) => hi[e] - lo[e] > hi[a] - lo[a] ? e : a, 0), half = (from + to) >> 1;
      order.splice(from, to - from, ...order.slice(from, to).sort((p, q) => mid[p * 3 + axis] - mid[q * 3 + axis]));
      node.left = build(from, half);
      node.right = build(half, to);
    }
    return id;
  };
  build(0, n);
  const stack = new Int32Array(128);
  return (ox, oy, oz, dx, dy, dz, skip, reach) => {
    const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz;
    let top = 1;
    stack[0] = 0;
    while (top) {
      const { lo, hi, from, to, left, right } = nodes[stack[--top]];
      const x0 = (lo[0] - ox) * ix, x1 = (hi[0] - ox) * ix, y0 = (lo[1] - oy) * iy, y1 = (hi[1] - oy) * iy, z0 = (lo[2] - oz) * iz, z1 = (hi[2] - oz) * iz;
      if (Math.max(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1), 0) > Math.min(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)) + 1e-9) continue;
      if (left) { stack[top++] = left; stack[top++] = right; continue; }
      for (let k = from; k < to; k++) {
        const i = order[k];
        if (i === skip) continue;
        const o = i * 9, ax = T[o], ay = T[o + 1], az = T[o + 2];
        const ux = T[o + 3] - ax, uy = T[o + 4] - ay, uz = T[o + 5] - az, vx = T[o + 6] - ax, vy = T[o + 7] - ay, vz = T[o + 8] - az;
        const px = dy * vz - dz * vy, py = dz * vx - dx * vz, pz = dx * vy - dy * vx, det = ux * px + uy * py + uz * pz;
        if (Math.abs(det) < 1e-12) continue;
        const sx = ox - ax, sy = oy - ay, sz = oz - az, u = (sx * px + sy * py + sz * pz) / det;
        if (u < 0 || u > 1) continue;
        const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, v = (dx * qx + dy * qy + dz * qz) / det;
        if (v < 0 || u + v > 1) continue;
        const far = (vx * qx + vy * qy + vz * qz) / det;
        if (far > 1e-6 && far < reach) return true;
      }
    }
    return false;
  };
}

const SPHERE = Array.from({ length: RAYS }, (_, i) => {
  const y = 1 - (i + .5) * 2 / RAYS, r = Math.sqrt(1 - y * y), a = i * 2.399963 + .37;
  return [r * Math.cos(a), y, r * Math.sin(a)];
});
const SPOTS = [[1 / 3, 1 / 3], [.06, .06], [.88, .06], [.06, .88], [.47, .06], [.06, .47], [.47, .47]];

// Join flat neighbours of one colour, moving no surface more than `error` metres.
export async function simplifyGlb(file, error) {
  await MeshoptSimplifier.ready;
  let after = 0;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), doc = await io.read(file);
  for (const node of doc.getRoot().listNodes()) for (const prim of node.getMesh()?.listPrimitives() ?? []) {
    const p = prim.getAttribute('POSITION'), lo = p.getMin([]), size = Math.max(...p.getMax([]).map((h, e) => h - lo[e])) * node.getWorldScale()[0];
    simplifyPrimitive(prim, { simplifier: MeshoptSimplifier, ratio: 0, error: error / size });
    after += prim.getIndices().getCount() / 3;
  }
  await io.write(file, doc);
  return after;
}

// Sample near the vertices and edge midpoints too. The usual points
// can all be inside another part even when a lip is visible all around.
const RIMS = [...SPOTS, [.001, .001], [.998, .001], [.001, .998], [.001, .4995], [.4995, .001], [.4995, .4995]];
// A narrow gap under an awning can be seen only at a grazing angle.
const GRAZING = SPHERE.concat(Array.from({ length: 16 }, (_, i) => {
  const a = i * Math.PI / 4, y = i < 8 ? .025 : -.025, r = Math.sqrt(1 - y * y);
  return [r * Math.cos(a), y, r * Math.sin(a)];
}));

// `keep`: leave faces that no ray from outside reached, for buildings with an open hall.
export async function dropHidden(file, { width = .6, indoors = Infinity, turn = false, keep: all = false, rims = false } = {}) {
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), doc = await io.read(file), list = [], T = [], thin = new Set();
  const panels = new Set(), spots = rims ? RIMS : SPOTS, rays = rims ? GRAZING : SPHERE;
  for (const node of doc.getRoot().listNodes()) for (const prim of node.getMesh()?.listPrimitives() ?? []) {
    const m = node.getWorldMatrix(), pos = prim.getAttribute('POSITION'), index = prim.getIndices().getArray(), v = [];
    const from = T.length / 9, both = prim.getMaterial()?.getDoubleSided();
    for (const i of index) {
      pos.getElement(i, v);
      for (let e = 0; e < 3; e++) T.push(m[e] * v[0] + m[4 + e] * v[1] + m[8 + e] * v[2] + m[12 + e]);
    }
    for (const p of parts(pos, index, node.getWorldScale())) {
      if (p.width < width) for (const t of p.tris) thin.add(from + t / 3);
      // Keep isolated sheets such as the two triangles of a stair picket.
      if (rims && p.tris.length <= 2) for (const t of p.tris) panels.add(from + t / 3);
    }
    list.push({ prim, index, from, both });
  }
  let floor = Infinity;
  for (let i = 1; i < T.length; i += 3) floor = Math.min(floor, T[i]);
  const hit = tree(T), solid = [], M = [];
  for (let i = 0; i < T.length / 9; i++) if (!thin.has(i)) { solid[i] = M.length / 9; for (let v = 0; v < 9; v++) M.push(T[i * 9 + v]); }
  const hitSolid = thin.size && M.length ? tree(M) : hit;
  const seen = (i, sides, hit, self, reach) => {
    const o = i * 9, a = T.slice(o, o + 3), u = [0, 1, 2].map(e => T[o + 3 + e] - a[e]), w = [0, 1, 2].map(e => T[o + 6 + e] - a[e]);
    const raw = cross(u, w), len = Math.hypot(...raw);
    if (len < 1e-10) return false;
    for (const side of sides) {
      const n = raw.map(x => x / len * side);
      for (const [s, t] of spots) {
        const p = [0, 1, 2].map(e => a[e] + u[e] * s + w[e] * t + n[e] * .002);
        if (p[1] < floor + .001) continue;
        for (const d of rays) if (d[0] * n[0] + d[1] * n[1] + d[2] * n[2] > .02 && !hit(...p, ...d, self, reach)) return true;
      }
    }
    return false;
  };
  const open = (i, sides) => seen(i, sides, hit, i, indoors) || !thin.has(i) && thin.size && seen(i, sides, hitSolid, solid[i], Infinity);
  let before = 0, after = 0, turned = 0;
  for (const { prim, index, from, both } of list) {
    const keep = [], back = [];
    for (let t = 0, i = from; t < index.length; t += 3, i++) {
      if ((rims && panels.has(i)) || open(i, both ? [1, -1] : [1])) keep.push(index[t], index[t + 1], index[t + 2]);
      else if (turn && !both && open(i, [-1])) back.push(index[t], index[t + 1], index[t + 2]);
      else if (all) keep.push(index[t], index[t + 1], index[t + 2]);
    }
    before += index.length / 3;
    after += (keep.length + back.length) / 3;
    turned += back.length / 3;
    if (back.length) {
      // Corners of turned faces get their own copy with the normal reversed.
      const at = new Map(), n = prim.getAttribute('POSITION').getCount();
      for (const v of back) if (!at.has(v)) at.set(v, n + at.size);
      for (const name of prim.listSemantics()) {
        const src = prim.getAttribute(name), k = src.getElementSize(), old = src.getArray(), out = new old.constructor((n + at.size) * k);
        out.set(old);
        for (const [v, w] of at) for (let e = 0; e < k; e++) out[w * k + e] = name === 'NORMAL' ? -old[v * k + e] : old[v * k + e];
        prim.setAttribute(name, src.clone().setArray(out));
      }
      for (let t = 0; t < back.length; t += 3) keep.push(at.get(back[t]), at.get(back[t + 2]), at.get(back[t + 1]));
    }
    if (!keep.length || keep.length === index.length && !back.length) continue;
    if (back.length) prim.setIndices(prim.getIndices().clone().setArray(new Uint32Array(keep)));
    else prim.getIndices().setArray(index.constructor.from(keep));
    compactPrimitive(prim);
  }
  await io.write(file, doc);
  return { before, after, turned };
}
