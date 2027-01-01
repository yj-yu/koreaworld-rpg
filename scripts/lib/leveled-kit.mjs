// Landmark builder with two levels in one GLB. `b` holds the standard version,
// `d` the parts seen only up close (window frames, railings, joints). Detail
// indices follow the standard ones, so src/landmarks/index.js can stop at
// node.extras.standardCount beyond detailWithin metres or on low quality.
import fs from 'node:fs';
import { Document, NodeIO, VertexLayout } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { weldPrimitive } from '@gltf-transform/functions';
import { ShapeUtils, Vector2 } from 'three';
import { createHeritageBuilder, hexToLinear, BUCKET } from './heritage-park-kit.mjs';
import { watermarkGlbBuffer } from './glb-watermark.mjs';

export * from './heritage-park-kit.mjs';
export const { MATTE, WATER: GLASS, GLOW } = BUCKET;

/** Two builders with one set of materials. Glass uses the water bucket. `flat`
 * draws the glass with the walls, one draw less where there is little of it. */
export function createLeveled({ matte = {}, glass = {}, emissive = [1, .82, .55], seed = 1, flat = false } = {}) {
  const opts = { matteOpts: { rough: .74, metal: .04, ...matte }, waterOpts: { rough: .18, metal: .35, ...glass }, emissive, seed };
  return { b: Object.assign(createHeritageBuilder(opts), { flat }), d: createHeritageBuilder(opts) };
}

/** Smooth grid over fn(u, v) for u, v in 0..1. Winding decides the outside. */
export function surface(b, fn, nu, nv, hex, bucket = 0) {
  const at = [], normals = [], index = [], e = 1e-4;
  const color = typeof hex === 'function' ? hex : () => hex;
  const colors = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, p = fn(u, v);
    const sub = (a, c) => a.map((x, k) => x - c[k]);
    const du = sub(fn(Math.min(1, u + e), v), fn(Math.max(0, u - e), v));
    const dv = sub(fn(u, Math.min(1, v + e)), fn(u, Math.max(0, v - e)));
    let n = [du[1] * dv[2] - du[2] * dv[1], du[2] * dv[0] - du[0] * dv[2], du[0] * dv[1] - du[1] * dv[0]];
    const len = Math.hypot(...n);
    n = len > 1e-12 ? n.map(x => x / len) : [0, 1, 0];
    at.push(p); normals.push(n); colors.push(hexToLinear(color(u, v)));
    if (i < nu && j < nv) {
      const a = j * (nu + 1) + i, c = a + nu + 1;
      index.push(a, a + 1, c + 1, a, c + 1, c);
    }
  }
  return b.pushIndexedMesh(bucket, at, normals, colors, index);
}

/** Round pipe along points, smooth across its sides. */
export function tube(b, points, r, hex, { sides = 6, bucket = 0, closed = false } = {}) {
  const n = points.length, at = [], normals = [], index = [], color = hexToLinear(hex);
  const cross = (a, c) => [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]];
  const unit = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); };
  let side = null;
  for (let i = 0; i < n; i++) {
    const p = points[closed ? (i - 1 + n) % n : Math.max(0, i - 1)], q = points[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    const t = unit(q.map((x, k) => x - p[k]));
    if (side) { const k = side.reduce((s, x, m) => s + x * t[m], 0); side = unit(side.map((x, m) => x - k * t[m])); }
    else side = unit(cross(t, Math.abs(t[1]) > .9 ? [1, 0, 0] : [0, 1, 0]));
    const up = cross(t, side), rr = typeof r === 'function' ? r(i / (n - 1)) : r;
    for (let j = 0; j < sides; j++) {
      const a = j / sides * Math.PI * 2, m = side.map((x, k) => x * Math.cos(a) + up[k] * Math.sin(a));
      at.push(points[i].map((x, k) => x + m[k] * rr)); normals.push(m);
    }
  }
  for (let i = 0; i < (closed ? n : n - 1); i++) for (let j = 0; j < sides; j++) {
    const a = i * sides + j, c = i * sides + (j + 1) % sides, e = (i + 1) % n * sides;
    index.push(a, c, e + (j + 1) % sides, a, e + (j + 1) % sides, e + j);
  }
  return b.pushIndexedMesh(bucket, at, normals, at.map(() => color), index);
}

/** Surface of revolution. profile = [[radius, y], ...] from bottom to top. */
export function lathe(b, cx, cz, profile, hex, { sides = 24, bucket = 0, hard = false, from = 0, to = Math.PI * 2 } = {}) {
  const c = hexToLinear(hex);
  for (let k = 0; k + 1 < profile.length; k++) {
    const [r0, y0] = profile[k], [r1, y1] = profile[k + 1], slope = Math.hypot(r1 - r0, y1 - y0) || 1;
    const nr = (y1 - y0) / slope, ny = (r0 - r1) / slope, at = [], normals = [], index = [];
    for (let i = 0; i <= sides; i++) {
      const a = from + (to - from) * i / sides, x = Math.cos(a), z = Math.sin(a);
      if (hard && i < sides) {
        const m = from + (to - from) * (i + 1) / sides;
        b.pushQuad(bucket, [cx + x * r0, y0, cz + z * r0], [cx + x * r1, y1, cz + z * r1],
          [cx + Math.cos(m) * r1, y1, cz + Math.sin(m) * r1], [cx + Math.cos(m) * r0, y0, cz + Math.sin(m) * r0], hex);
      }
      at.push([cx + x * r0, y0, cz + z * r0], [cx + x * r1, y1, cz + z * r1]);
      normals.push([x * nr, ny, z * nr], [x * nr, ny, z * nr]);
      if (i < sides) index.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2);
    }
    if (!hard) b.pushIndexedMesh(bucket, at, normals, at.map(() => c), index);
  }
}

/** Signed area > 0 means the ring runs clockwise seen from above (x east, z south). */
export const ringArea = ring => ring.reduce((s, [x, z], i) => { const [u, v] = ring[(i + 1) % ring.length]; return s + x * v - u * z; }, 0) / 2;

/** Flat roof or floor over a ring [[x, z], ...], holes optional. */
export function slab(b, ring, y, hex, { holes = [], bucket = 0, down = false } = {}) {
  const pts = [ring, ...holes].flat();
  for (const [i, j, k] of ShapeUtils.triangulateShape(ring.map(p => new Vector2(...p)), holes.map(h => h.map(p => new Vector2(...p))))) {
    const p = [i, j, k].map(n => [pts[n][0], y, pts[n][1]]);
    const up = (p[1][2] - p[0][2]) * (p[2][0] - p[0][0]) - (p[1][0] - p[0][0]) * (p[2][2] - p[0][2]) > 0;
    b.pushTri(bucket, p[0], p[up !== down ? 1 : 2], p[up !== down ? 2 : 1], hex);
  }
}

/** One wall edge with local helpers: s metres along, y up, o metres outward. */
export function edge([x0, z0], [x1, z1], outward = 1) {
  const len = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / len, dz = (z1 - z0) / len;
  const p = (s, y, o = 0) => [x0 + dx * s + dz * o * outward, y, z0 + dz * s - dx * o * outward];
  const quad = (b, s0, s1, y0, y1, o, hex, bucket = 0) => b.pushQuad(bucket, p(s0, y0, o), p(s0, y1, o), p(s1, y1, o), p(s1, y0, o), hex, p(1, 0, 1).map((v, k) => v - p(1, 0, 0)[k]));
  // Projecting bar: front, top, bottom and ends. No hidden back face.
  const bar = (b, s0, s1, y0, y1, o0, o1, hex, bucket = 0) => {
    quad(b, s0, s1, y0, y1, o1, hex, bucket);
    b.pushQuad(bucket, p(s0, y1, o0), p(s0, y1, o1), p(s1, y1, o1), p(s1, y1, o0), hex, [0, 1, 0]);
    b.pushQuad(bucket, p(s0, y0, o0), p(s0, y0, o1), p(s1, y0, o1), p(s1, y0, o0), hex, [0, -1, 0]);
    for (const [s, k] of [[s0, -1], [s1, 1]]) b.pushQuad(bucket, p(s, y0, o0), p(s, y1, o0), p(s, y1, o1), p(s, y0, o1), hex, [dx * k, 0, dz * k]);
  };
  return { len, dx, dz, p, quad, bar };
}

/** Walls around a ring. Calls each(edge, i) with outward facing edges. */
export function walls(ring, each) {
  const out = ringArea(ring) > 0 ? 1 : -1;
  ring.forEach((p, i) => each(edge(p, ring[(i + 1) % ring.length], out), i));
}

/**
 * Window grid on one edge: recessed glass with sill and reveal in the standard
 * version, frames and mullions in the detailed one. `lit(col, row)` picks the
 * panes that glow at night (estimated).
 */
export function windowGrid({ b, d }, e, { s0 = 0, s1 = e.len, y0, y1, rows, cols, wall, glass = 0x4b6272, frame = 0xd8d8d4, pierW = .28, spandrel = .32, depth = .18, lit = null, glow = 0xffe2ae, mullions = 1 }) {
  const w = (s1 - s0) / cols, h = (y1 - y0) / rows;
  for (let r = 0; r < rows; r++) {
    const y = y0 + r * h, a = y + h * spandrel;
    e.quad(b, s0, s1, y, a, 0, wall);
    for (let c = 0; c < cols; c++) {
      const s = s0 + c * w, l = s + w * pierW / 2, k = s + w * (1 - pierW / 2), on = lit?.(c, r);
      e.quad(b, s, l, a, y + h, 0, wall); e.quad(b, k, s + w, a, y + h, 0, wall);
      e.quad(b, l, k, a, y + h, -depth, on ? glow : glass, on ? GLOW : GLASS);
      b.pushQuad(0, e.p(l, a, 0), e.p(l, a, -depth), e.p(k, a, -depth), e.p(k, a, 0), frame, [0, 1, 0]);
      d.pushQuad(0, e.p(l, a, 0), e.p(l, y + h, 0), e.p(l, y + h, -depth), e.p(l, a, -depth), wall);
      d.pushQuad(0, e.p(k, a, 0), e.p(k, y + h, 0), e.p(k, y + h, -depth), e.p(k, a, -depth), wall);
      for (let m = 1; m <= mullions; m++) { const t = l + (k - l) * m / (mullions + 1); e.bar(d, t - .035, t + .035, a, y + h, -depth, -depth + .07, frame); }
      e.bar(d, l, k, a, a + .07, -depth, -depth + .07, frame);
    }
  }
}

/** Handrail along points [[x, y, z], ...]. Posts and bars go to builder b. */
export function railing(b, points, { h = 1.1, gap = 1.5, hex = 0x9aa3a8, bars = 3, r = .025 } = {}) {
  for (let i = 0; i + 1 < points.length; i++) {
    const p = points[i], q = points[i + 1], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[2] - p[2]) / gap));
    const at = (t, y) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t + y, p[2] + (q[2] - p[2]) * t];
    for (let k = 1; k <= bars; k++) tube(b, [at(0, h * k / bars), at(1, h * k / bars)], k === bars ? r * 1.5 : r * .7, hex, { sides: 4 });
    for (let k = i ? 1 : 0; k <= n; k++) tube(b, [at(k / n, 0), at(k / n, h)], r, hex, { sides: 4 });
  }
}

function append(a, c) {
  const n = a.pos.length / 3, out = { idx: a.idx.concat(c.idx.map(v => v + n)) };
  for (const key of ['pos', 'norm', 'color']) out[key] = a[key].concat(c[key]);
  return out;
}

/** Flat strip along points, h tall. Two triangles a span, for rails and cables
 * too thin to show their roundness. `across` is the direction of h. */
export function ribbon(b, points, h, hex, { across = [0, 1, 0], bucket = 0 } = {}) {
  const off = (p, s) => p.map((x, k) => x + across[k] * h * s / 2);
  for (let i = 0; i + 1 < points.length; i++) {
    const p = points[i], q = points[i + 1];
    b.pushQuad(bucket, off(p, -1), off(q, -1), off(q, 1), off(p, 1), hex);
  }
}

/** Turn triangles whose corner order disagrees with their stored normals. Both
 * sides are drawn, so a wrong order would shade the visible side as its back. */
function settle({ pos, norm, idx }) {
  for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3];
    const u = [0, 1, 2].map(k => pos[b + k] - pos[a + k]), v = [0, 1, 2].map(k => pos[c + k] - pos[a + k]);
    const f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if ([0, 1, 2].reduce((s, k) => s + f[k] * (norm[a + k] + norm[b + k] + norm[c + k]), 0) < 0) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
  }
}

/** Write a quantized and watermarked GLB. Returns its numbers. */
// fineMargin: metres past the edge of the model at which the fine parts end. Less for a wide place, whose far houses would keep theirs.
export async function exportLeveled({ b, d, everyDevice, fineMargin = 160 }, id, { root = 'public', file = `models/heroes/${id}.glb`, finish } = {}) {
  const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene(id);
  doc.createExtension(KHRMeshQuantization).setRequired(true);
  for (const k of [b, d]) k.buckets.forEach(settle);
  let extent = 0, reach = 0, min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9];
  for (const k of [b, d]) for (const { pos } of k.buckets) for (let i = 0; i < pos.length; i++) {
    extent = Math.max(extent, Math.abs(pos[i]));
    if (i % 3 !== 1) reach = Math.max(reach, Math.abs(pos[i]));
    min[i % 3] = Math.min(min[i % 3], pos[i]); max[i % 3] = Math.max(max[i % 3], pos[i]);
  }
  // A power of two step keeps the same rounding for every part of a model.
  const step = 2 ** Math.ceil(Math.log2(extent / 32767));
  const attr = (array, type, norm = false) => doc.createAccessor().setBuffer(buffer).setType(type).setArray(array).setNormalized(norm);
  // flat 'all' also draws the lamps with the walls: one draw call, no night light.
  const join = (k, i) => i || !b.flat ? k.buckets[i] : [1, ...(b.flat === 'all' ? [2] : [])].reduce((a, n) => append(a, k.buckets[n]), k.buckets[0]);
  for (const [i, name] of ['panel', 'water', 'glow'].entries()) {
    if (i === 1 && b.flat || i === 2 && b.flat === 'all') continue;
    // A batch with only fine parts has no standard surface to stop at.
    const s = join(b, i), f = join(d, i), n = s.pos.length / 3;
    const pos = s.pos.concat(f.pos), idx = s.idx.concat(f.idx.map(v => v + n));
    if (!idx.length) continue;
    const mat = doc.createMaterial(`${id}_${name}`).setDoubleSided(true);
    const o = i === 1 ? b.waterOpts : i === 2 ? { rough: .3, metal: .05 } : b.matteOpts;
    mat.setRoughnessFactor(o.rough).setMetallicFactor(o.metal);
    if (i === 2) mat.setEmissiveFactor(b.emissive);
    const prim = doc.createPrimitive().setMaterial(mat)
      .setIndices(attr(new Uint32Array(idx), 'SCALAR'))
      .setAttribute('POSITION', attr(Int16Array.from(pos, v => Math.round(v / step)), 'VEC3'))
      .setAttribute('NORMAL', attr(Int8Array.from(s.norm.concat(f.norm), v => Math.round(v * 127)), 'VEC3', true))
      .setAttribute('COLOR_0', attr(Uint8Array.from(s.color.concat(f.color), v => Math.round(v * 255)), 'VEC3', true));
    // A frame and its pane can share a position and normal but meet at a
    // texture seam. Include the coordinates in the weld on both levels.
    if (s.uv || f.uv) {
      const uv = [...(s.uv || []), ...(f.uv || [])];
      if (uv.length !== pos.length / 3 * 2 || uv.some(t => !(t >= 0 && t <= 1)))
        throw Error(`${id}: missing or invalid atlas coordinates for ${name}`);
      prim.setAttribute('TEXCOORD_0', attr(Uint16Array.from(uv, t => Math.round(t * 65535)), 'VEC2', true));
    }
    weldPrimitive(prim, { overwrite: true });
    const count = prim.getAttribute('POSITION').getCount();
    if (count < 65535) prim.getIndices().setArray(new Uint16Array(prim.getIndices().getArray()));
    const node = doc.createNode(`${id}_${name}`).setScale([step, step, step]).setMesh(doc.createMesh(`${id}_${name}`).addPrimitive(prim));
    const total = prim.getIndices().getCount();
    if (total !== idx.length) throw Error(`${id}: welding dropped triangles, the detail boundary moved`);
    if (s.idx.length && f.idx.length) {
      const extras = { standardCount: s.idx.length, detailWithin: Math.ceil(reach + fineMargin) };
      if (everyDevice) extras.everyDevice = true;
      node.setExtras(extras);
    }
    scene.addChild(node);
  }
  // Optional offline surface bake, after the model has its final coordinate frame.
  finish?.(doc, id);
  // Count the final scene, including meshes supplied by the surface bake.
  let standard = 0, full = 0, drawCalls = 0;
  for (const node of doc.getRoot().listNodes()) {
    for (const primitive of node.getMesh()?.listPrimitives() || []) {
      const count = primitive.getIndices()?.getCount() ?? primitive.getAttribute('POSITION').getCount();
      standard += (node.getExtras().standardCount ?? count) / 3;
      full += count / 3;
      drawCalls++;
    }
  }
  // The asset rules want plain buffers here; the build packs them with meshopt.
  const io = new NodeIO().setVertexLayout(VertexLayout.SEPARATE).registerExtensions([KHRMeshQuantization]);
  const out = await watermarkGlbBuffer(await io.writeBinary(doc), file);
  fs.writeFileSync(`${root}/${file}`, out.buffer && !(out instanceof Uint8Array) ? out.buffer : out);
  const round = a => a.map(v => +v.toFixed(2));
  return { id, standard, full, drawCalls, bytes: fs.statSync(`${root}/${file}`).size, min: round(min), max: round(max) };
}
