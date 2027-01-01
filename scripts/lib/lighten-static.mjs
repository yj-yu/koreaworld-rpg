// Make a static landmark GLB lighter without changing what it shows.
// 1. Colours of plain materials go into the vertices, so parts that differ only in colour share one draw.
// 2. Faces that no free sight line reaches, repeats of a face and faces without area go.
// 3. Flat neighbours of one colour become as few triangles as their outline needs. No outline moves:
//    a corner goes only when it lies on a straight edge of every face that meets there.
//    Hidden faces with an edge in the open stay unless `seams` is off: their pixels show as a dotted line there.
// 4. Corners with the same bytes are stored once, in the order in which the triangles use them.
// Positions, normals and colours keep the bytes of the file. Images, extras and component types stay too, and
// names unless parts are joined. Models with moving parts or index ranges in their extras are refused.
import { ShapeUtils, Vector2 } from 'three';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { buildGlbBuffer, parseGlbBuffer } from './glb-watermark.mjs';

const ARRAY = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const FULL = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 }, SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const DIRS = 128, LEAF = 4, LIFT = .002, BEAM = 90000;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function matrixOf(n) {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1], s = n.scale || [1, 1, 1], t = n.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0,
    2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0,
    2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0, ...t, 1];
}
const times = (a, b) => Array.from({ length: 16 }, (_, i) => [0, 1, 2, 3].reduce((s, k) => s + a[k * 4 + i % 4] * b[(i >> 2) * 4 + k], 0));

// Every drawn part of the scene with its attributes in tight arrays.
function readParts(json, bin) {
  const views = json.bufferViews.map(v => {
    const e = v.extensions?.EXT_meshopt_compression;
    if (!e) return bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
    const out = new Uint8Array(e.count * e.byteStride);
    MeshoptDecoder.decodeGltfBuffer(out, e.count, e.byteStride, bin.subarray(e.byteOffset || 0, (e.byteOffset || 0) + e.byteLength), e.mode, e.filter);
    return out;
  });
  const read = i => {
    const a = json.accessors[i], T = ARRAY[a.componentType], n = SIZE[a.type], w = n * T.BYTES_PER_ELEMENT;
    if (a.sparse || a.bufferView == null) throw Error('sparse or empty accessor');
    const from = views[a.bufferView], step = json.bufferViews[a.bufferView].byteStride || w, bytes = new Uint8Array(a.count * w);
    for (let k = 0, o = a.byteOffset || 0; k < a.count; k++, o += step) bytes.set(from.subarray(o, o + w), k * w);
    return { array: new T(bytes.buffer), n, type: a.type, componentType: a.componentType, normalized: a.normalized };
  };
  const parts = [], uses = new Map(), walk = (i, up) => {
    const node = json.nodes[i], m = times(up, matrixOf(node));
    if (node.mesh != null) {
      uses.set(node.mesh, (uses.get(node.mesh) || 0) + 1);
      for (const prim of json.meshes[node.mesh].primitives) {
        if ((prim.mode ?? 4) !== 4 || prim.targets || prim.extensions) throw Error('only plain triangles');
        const at = Object.fromEntries(Object.entries(prim.attributes).map(([k, a]) => [k, read(a)]));
        const index = prim.indices == null ? Uint32Array.from({ length: at.POSITION.array.length / 3 }, (_, k) => k) : Uint32Array.from(read(prim.indices).array);
        parts.push({ node, m, prim, at, index, material: json.materials?.[prim.material] || {} });
      }
    }
    for (const c of node.children || []) walk(c, m);
  };
  for (const r of json.scenes[json.scene || 0].nodes) walk(r, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  if ([...uses.values()].some(n => n > 1)) throw Error('mesh used twice');
  if (json.skins?.length || json.animations?.length) throw Error('moving parts');
  if (parts.some(p => ['strips', 'levels', 'distant', 'standardVerts'].some(k => p.node.extras?.[k]))) throw Error('ranges in extras');
  return parts;
}

/** Bounding volume tree over triangles T (nine numbers each). hit(): does a ray leaving a face end on another one?
 * A one-sided face stops it only on its front: from behind, the eye looks through it. */
function tree(T, both) {
  const n = T.length / 9, order = Array.from({ length: n }, (_, i) => i), box = [], kids = [], spot = new Int32Array(128);
  const build = (from, to) => {
    const id = kids.length / 4, b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    kids.push(0, 0, from, to); box.push(...b);
    for (let k = from; k < to; k++) for (let v = 0; v < 9; v++) { const x = T[order[k] * 9 + v], e = v % 3; if (x < b[e]) b[e] = x; if (x > b[e + 3]) b[e + 3] = x; }
    for (let e = 0; e < 6; e++) box[id * 6 + e] = b[e];
    if (to - from > LEAF) {
      const axis = [0, 1, 2].reduce((a, e) => b[e + 3] - b[e] > b[a + 3] - b[a] ? e : a, 0), mid = i => T[i * 9 + axis] + T[i * 9 + 3 + axis] + T[i * 9 + 6 + axis];
      const half = (from + to) >> 1, sorted = order.slice(from, to).sort((p, q) => mid(p) - mid(q) || p - q);
      for (let k = from; k < to; k++) order[k] = sorted[k - from];
      const l = build(from, half), r = build(half, to);
      kids[id * 4] = l; kids[id * 4 + 1] = r;
    }
    return id;
  };
  if (n) build(0, n);
  const B = Float64Array.from(box), K = Int32Array.from(kids);
  const last = new Int32Array(DIRS).fill(-1); // the face that stopped the last ray in each direction, most often stops the next
  const on = (i, ox, oy, oz, dx, dy, dz, reach) => {
    const o = i * 9, ax = T[o], ay = T[o + 1], az = T[o + 2], ux = T[o + 3] - ax, uy = T[o + 4] - ay, uz = T[o + 5] - az, vx = T[o + 6] - ax, vy = T[o + 7] - ay, vz = T[o + 8] - az;
    const px = dy * vz - dz * vy, py = dz * vx - dx * vz, pz = dx * vy - dy * vx, det = ux * px + uy * py + uz * pz;
    // det < 0: the ray leaves through the front of this face
    if (Math.abs(det) < 1e-12 || det > 0 && !both[i]) return false;
    const sx = ox - ax, sy = oy - ay, sz = oz - az, u = (sx * px + sy * py + sz * pz) / det; if (u < 0 || u > 1) return false;
    const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, v = (dx * qx + dy * qy + dz * qz) / det; if (v < 0 || u + v > 1) return false;
    const far = (vx * qx + vy * qy + vz * qz) / det; return far > 1e-6 && far < reach;
  };
  const hit = (ox, oy, oz, dx, dy, dz, skip, r, reach = Infinity) => {
    if (!n) return false;
    const l = last[r]; if (l >= 0 && l !== skip && on(l, ox, oy, oz, dx, dy, dz, reach)) return true;
    const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz; let top = 1; spot[0] = 0;
    while (top) {
      const id = spot[--top], b = id * 6;
      const x0 = (B[b] - ox) * ix, x1 = (B[b + 3] - ox) * ix, y0 = (B[b + 1] - oy) * iy, y1 = (B[b + 4] - oy) * iy, z0 = (B[b + 2] - oz) * iz, z1 = (B[b + 5] - oz) * iz;
      if (Math.max(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1), 0) > Math.min(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)) + 1e-9) continue;
      if (K[id * 4]) { spot[top++] = K[id * 4]; spot[top++] = K[id * 4 + 1]; continue; }
      for (let k = K[id * 4 + 2]; k < K[id * 4 + 3]; k++) {
        const i = order[k]; if (i === skip) continue;
        if (on(i, ox, oy, oz, dx, dy, dz, reach)) { last[r] = i; return true; }
      }
    }
    return false;
  };
  return { hit, first: n ? look(T, both, B, K, Int32Array.from(order)) : () => -1 };
}
const SPHERE = Array.from({ length: DIRS }, (_, i) => { const y = 1 - (i + .5) * 2 / DIRS, r = Math.sqrt(1 - y * y), a = i * 2.399963; return [r * Math.cos(a), y, r * Math.sin(a)]; });

/** The first face on a ray from outside, or -1. */
function look(T, both, B, K, order) {
  const spot = new Int32Array(128);
  return (ox, oy, oz, dx, dy, dz) => {
    const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz; let top = 1, near = Infinity, face = -1; spot[0] = 0;
    while (top) {
      const id = spot[--top], b = id * 6;
      const x0 = (B[b] - ox) * ix, x1 = (B[b + 3] - ox) * ix, y0 = (B[b + 1] - oy) * iy, y1 = (B[b + 4] - oy) * iy, z0 = (B[b + 2] - oz) * iz, z1 = (B[b + 5] - oz) * iz;
      if (Math.max(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1), 0) > Math.min(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1), near) + 1e-9) continue;
      if (K[id * 4]) { spot[top++] = K[id * 4]; spot[top++] = K[id * 4 + 1]; continue; }
      for (let k = K[id * 4 + 2]; k < K[id * 4 + 3]; k++) {
        const i = order[k], o = i * 9, ax = T[o], ay = T[o + 1], az = T[o + 2], ux = T[o + 3] - ax, uy = T[o + 4] - ay, uz = T[o + 5] - az, vx = T[o + 6] - ax, vy = T[o + 7] - ay, vz = T[o + 8] - az;
        const px = dy * vz - dz * vy, py = dz * vx - dx * vz, pz = dx * vy - dy * vx, det = ux * px + uy * py + uz * pz;
        if (Math.abs(det) < 1e-12 || det < 0 && !both[i]) continue;
        const sx = ox - ax, sy = oy - ay, sz = oz - az, u = (sx * px + sy * py + sz * pz) / det; if (u < 0 || u > 1) continue;
        const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, v = (dx * qx + dy * qy + dz * qz) / det; if (v < 0 || u + v > 1) continue;
        const far = (vx * qx + vy * qy + vz * qz) / det; if (far > 1e-6 && far < near) { near = far; face = i; }
      }
    }
    return face;
  };
}

/** Marks the triangles that some free sight line reaches. `solid` faces stop a line, `fine` ones only near by. */
function visible(T, both, solid, fine, seams, grain) {
  // What lies on the lowest level stands on the ground.
  let ground = Infinity; for (let i = 1; i < T.length; i += 3) ground = Math.min(ground, T[i] + .001);
  const n = T.length / 9, pick = keep => { const id = [], t = []; for (let i = 0; i < n; i++) if (solid[i] && keep(i)) { id[i] = t.length / 9; for (let v = 0; v < 9; v++) t.push(T[i * 9 + v]); } return { id, ...tree(Float64Array.from(t), id.flatMap((_, i) => [both[i]])) }; };
  const all = pick(() => true), far = fine.includes(1) ? pick(i => !fine[i]) : null, seen = new Uint8Array(n);
  // From outside: beams from 96 sides find nearly all open faces, and what shows through a narrow joint.
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < T.length; i++) { const e = i % 3; if (T[i] < lo[e]) lo[e] = T[i]; if (T[i] > hi[e]) hi[e] = T[i]; }
  const mid = lo.map((v, e) => (v + hi[e]) / 2), R = Math.hypot(...sub(hi, lo)) / 2;
  for (const { id, first } of far ? [all, far] : [all]) {
    const back = []; id.forEach((k, i) => { back[k] = i; });
    for (let b = 0; b < 96; b++) {
      const y = -.02 + 1.02 * ((b + .5) / 96) ** 1.5, r = Math.sqrt(1 - y * y), a = b * 2.399963, d = [r * Math.cos(a), y, r * Math.sin(a)], U = [-Math.sin(a), 0, Math.cos(a)], V = cross(d, U);
      const reach = A => [0, 1, 2].reduce((s, e) => s + Math.abs(A[e]) * (hi[e] - lo[e]) / 2, 0), w = reach(U), h = reach(V), step = Math.sqrt(4 * w * h / BEAM);
      for (let p = -w + step * .31, c = 0; p < w; p += step, c++) for (let q = -h + step * (c * .618 % 1); q < h; q += step) {
        const o = [0, 1, 2].map(e => mid[e] + d[e] * R * 1.1 + U[e] * p + V[e] * q), f = first(o[0], o[1], o[2], -d[0], -d[1], -d[2]); if (f >= 0) seen[back[f]] = 1;
      }
    }
  }
  // Where an eye can be: spots on a grid, joined from outside through openings of at least 0.2 m. Open halls are in, sealed rooms are not.
  const size = sub(hi, lo), step = Math.max(.25, Math.min(.5, Math.max(...size) / 40), Math.cbrt(size.reduce((a, b) => a * (b + 1), 1) / 1.5e6)), N = size.map(v => Math.ceil(v / step) + 3);
  const spotAt = c => c.map((v, e) => lo[e] + (v - 1 + .37) * step), no = (x, y, z) => x + N[0] * (y + N[1] * z), room = new Uint8Array(N[0] * N[1] * N[2]), NEAR = [];
  {
    const go = [[0, N[1] - 1, 0]], free = (a, axis, way) => [0, 1, 2, 3, 4].every(k => {
      const p = spotAt(a), e = (axis + (k > 2 ? 2 : 1)) % 3, d = [0, 0, 0]; if (k) p[e] += k % 2 ? .1 : -.1; d[axis] = way;
      return !all.hit(...p, ...d, -1, k, step) && !all.hit(p[0] + d[0] * step, p[1] + d[1] * step, p[2] + d[2] * step, -d[0], -d[1], -d[2], -1, k + 8, step);
    });
    room[no(...go[0])] = 1;
    while (go.length) { const a = go.pop(); for (let axis = 0; axis < 3; axis++) for (const way of [1, -1]) { const b = a.slice(); b[axis] += way; if (b[axis] < 0 || b[axis] >= N[axis] || room[no(...b)] || !free(a, axis, way)) continue; room[no(...b)] = 1; go.push(b); } }
    for (let k = 0; k < 96; k++) { const S = SPHERE[(k * 37) % DIRS], l = 1 + (k % 12) ** 1.4 * .45; NEAR.push(S.map(v => Math.round(v * l))); }
  }
  // From each face left: free lines over a grid of points.
  const reaches = (i, { id, hit }) => {
    const o = i * 9, a = [T[o], T[o + 1], T[o + 2]], u = sub([T[o + 3], T[o + 4], T[o + 5]], a), w = sub([T[o + 6], T[o + 7], T[o + 8]], a), raw = cross(u, w), len = Math.hypot(...raw);
    const skip = id[i] ?? -1;
    // Points a hand apart, further only on walls over ten metres.
    const k = Math.max(6, Math.min(48, Math.ceil(Math.max(Math.hypot(...u), Math.hypot(...w), Math.hypot(...sub(w, u))) / .2)));
    for (let turn = 0; turn < 2; turn++) for (const side of both[i] ? [1, -1] : [1]) {
      const nx = raw[0] / len * side, ny = raw[1] / len * side, nz = raw[2] / len * side;
      for (let p = 0; p <= k; p++) for (let q = 0; p + q <= k; q++) {
        const e = .02, s = e + p / k * (1 - 3 * e), t = e + q / k * (1 - 3 * e), c = Math.cos((p * 7 + q * 13 + turn * 5) * .61), d = Math.sin((p * 7 + q * 13 + turn * 5) * .61);
        const x = a[0] + u[0] * s + w[0] * t + nx * LIFT, y = a[1] + u[1] * s + w[1] * t + ny * LIFT, z = a[2] + u[2] * s + w[2] * t + nz * LIFT;
        if (y < ground) continue;
        const at = [x, y, z].map((v, e) => Math.round((v - lo[e]) / step + .63));
        for (let r = turn ? 0 : (p + q) % 8; r < 96; r += turn ? 1 : 8) {
          const O = NEAR[r], X = at[0] + O[0], Y = at[1] + O[1], Z = at[2] + O[2]; if (X < 0 || Y < 0 || Z < 0 || X >= N[0] || Y >= N[1] || Z >= N[2] || !room[no(X, Y, Z)]) continue;
          const c = spotAt([X, Y, Z]), dx = c[0] - x, dy = c[1] - y, dz = c[2] - z, l = Math.hypot(dx, dy, dz);
          if ((dx * nx + dy * ny + dz * nz) / l > .01 && !hit(x, y, z, dx / l, dy / l, dz / l, skip, r, l)) return true;
        }
        // First pass: a quarter of the directions, enough for nearly every open face.
        for (let r = turn ? 0 : (p + q) % 4; r < DIRS; r += turn ? 1 : 4) {
          const S = SPHERE[r], dx = S[0] * c - S[2] * d, dy = S[1], dz = S[0] * d + S[2] * c;
          if (dx * nx + dy * ny + dz * nz > .01 && !hit(x, y, z, dx, dy, dz, skip, r)) return true;
        }
      }
    }
    return false;
  };
  // An edge in the open shares its pixels with the faces beside it: where two parts meet it shows as a dotted seam.
  // `grain`: an edge that many metres under a surface still counts, since from afar the card cannot tell them apart.
  const edge = (i, { id, hit }) => {
    const o = i * 9, v = [0, 3, 6].map(k => [T[o + k], T[o + k + 1], T[o + k + 2]]), skip = id[i] ?? -1;
    return [0, 1, 2].some(k => {
      const a = v[k], u = sub(v[(k + 1) % 3], a), m = Math.max(3, Math.min(24, Math.ceil(Math.hypot(...u) / .15)));
      for (let p = 0; p < m; p++) for (let r = 0; r < DIRS; r++) {
        const S = SPHERE[r], f = (p + .5) / m, x = a[0] + u[0] * f + S[0] * grain, y = a[1] + u[1] * f + S[1] * grain, z = a[2] + u[2] * f + S[2] * grain;
        if (y > ground + .01 && !hit(x, y, z, S[0], S[1], S[2], skip, r)) return true;
      }
      return false;
    });
  };
  for (let i = 0; i < n; i++) seen[i] = seen[i] || !solid[i] || reaches(i, all) || far && !fine[i] && reaches(i, far) || seams && edge(i, all) ? 1 : 0;
  return seen;
}

/** Fewer triangles for flat areas of one colour. tris: corner indices, three per face, `fine[t]` keeps the two ranges apart. */
function flatten(part, tris, fine, eps) {
  const { at } = part, nt = tris.length / 3, W = part.world, ids = new Map(), nv = W.length / 3, pid = new Int32Array(nv);
  const pk = at.POSITION.array;
  for (let i = 0; i < nv; i++) { const k = pk[i * 3] + ',' + pk[i * 3 + 1] + ',' + pk[i * 3 + 2]; if (!ids.has(k)) ids.set(k, i); pid[i] = ids.get(k); }
  const P = i => [W[i * 3], W[i * 3 + 1], W[i * 3 + 2]];
  const other = Object.entries(at).filter(([k]) => k !== 'POSITION' && !k.startsWith('TEXCOORD')), uvs = Object.entries(at).filter(([k]) => k.startsWith('TEXCOORD')).map(([, a]) => a);
  const face = i => other.map(([, a]) => Array.from(a.array.subarray(i * a.n, i * a.n + a.n)).join()).join('|');
  const key = [], nor = [];
  for (let t = 0; t < nt; t++) {
    const [a, b, c] = tris.slice(t * 3, t * 3 + 3), k = face(a), n = cross(sub(P(b), P(a)), sub(P(c), P(a))), l = Math.hypot(...n);
    key[t] = k === face(b) && k === face(c) ? k + '#' + fine[t] : null; nor[t] = n.map(x => x / l);
  }
  // Areas: faces of one key joined across shared edges, each within eps of the plane of the first.
  const edges = new Map();
  for (let t = 0; t < nt; t++) if (key[t]) for (let e = 0; e < 3; e++) { const k = pid[tris[t * 3 + e]] + ':' + pid[tris[t * 3 + (e + 1) % 3]]; edges.has(k) ? edges.get(k).push(t) : edges.set(k, [t]); }
  const area = new Int32Array(nt).fill(-1), areas = [];
  for (let s = 0; s < nt; s++) {
    if (area[s] >= 0 || !key[s]) continue;
    const id = areas.length, list = [s], n = nor[s], d = dot(n, P(tris[s * 3])); area[s] = id;
    const uv = uvs.map(a => { // the picture must run on evenly: fit it on the first face
      const [i, j, k] = tris.slice(s * 3, s * 3 + 3), u = sub(P(j), P(i)), w = sub(P(k), P(i)), uu = dot(u, u), uw = dot(u, w), ww = dot(w, w), D = uu * ww - uw * uw, g = (v, e) => a.array[v * a.n + e];
      const size = Math.max(1e-9, ...[0, 1].flatMap(e => [j, k].map(v => Math.abs(g(v, e) - g(i, e))))), unit = a.normalized ? 2 : 2e-5 * Math.max(1, size);
      return v => { const q = sub(P(v), P(i)), x = dot(q, u), y = dot(q, w), p = (x * ww - y * uw) / D, r = (y * uu - x * uw) / D; return [0, 1].every(e => Math.abs(g(i, e) + p * (g(j, e) - g(i, e)) + r * (g(k, e) - g(i, e)) - g(v, e)) <= unit); };
    });
    for (let h = 0; h < list.length; h++) for (let e = 0; e < 3; e++) {
      const t = list[h], near = edges.get(pid[tris[t * 3 + (e + 1) % 3]] + ':' + pid[tris[t * 3 + e]]);
      if (near?.length !== 1 || edges.get(pid[tris[t * 3 + e]] + ':' + pid[tris[t * 3 + (e + 1) % 3]]).length !== 1) continue;
      const o = near[0]; if (area[o] >= 0 || key[o] !== key[s] || dot(nor[o], n) < .9999) continue;
      const c = Array.from(tris.slice(o * 3, o * 3 + 3)); if (c.some(v => Math.abs(dot(n, P(v)) - d) > eps || !uv.every(f => f(v)))) continue;
      area[o] = id; list.push(o);
    }
    areas.push({ list, n });
  }
  // Outlines of each area. An area that touches itself in a corner stays as it is.
  const users = new Map(); // corner -> number of areas or single faces that need it, less those that let it go
  const need = (p, k) => users.set(p, (users.get(p) || 0) + k);
  for (let t = 0; t < nt; t++) if (area[t] < 0) for (let e = 0; e < 3; e++) need(pid[tris[t * 3 + e]], 1);
  for (const A of areas) {
    const next = new Map(), at = new Map(); let ok = true;
    const inside = new Set(A.list.flatMap(t => [0, 1, 2].map(e => pid[tris[t * 3 + e]] + ':' + pid[tris[t * 3 + (e + 1) % 3]])));
    for (const t of A.list) for (let e = 0; e < 3; e++) {
      const i = tris[t * 3 + e], a = pid[i], b = pid[tris[t * 3 + (e + 1) % 3]]; at.has(a) || at.set(a, i);
      if (inside.has(b + ':' + a)) continue;
      if (next.has(a)) ok = false; next.set(a, b);
    }
    A.at = at; A.loops = [];
    if (ok) for (const left = new Set(next.keys()); left.size;) { const loop = []; let p = left.values().next().value; while (left.delete(p)) { loop.push(p); p = next.get(p); } if (p !== loop[0]) ok = false; A.loops.push(loop); }
    A.ok = ok && A.list.length > 1;
    if (!A.ok) { for (const p of at.keys()) need(p, 1); continue; }
    A.free = new Set();
    for (const loop of A.loops) loop.forEach((p, k) => {
      const u = sub(P(p), P(loop.at(k - 1))), w = sub(P(loop[(k + 1) % loop.length]), P(p)), l = Math.hypot(...u), m = Math.hypot(...w);
      const off = Math.hypot(...cross(u, w)) / Math.hypot(u[0] + w[0], u[1] + w[1], u[2] + w[2]);
      if (dot(u, w) > 0 && l > 1e-9 && m > 1e-9 && off <= eps * .5) A.free.add(p); else need(p, 1);
    });
  }
  const out = new Map(), gone = new Uint8Array(nt);
  for (const A of areas) {
    if (!A.ok) continue;
    const loops = A.loops.map(l => l.filter(p => !A.free.has(p) || users.get(p) > 0)), ax = Math.abs(A.n[1]) < .9 ? [0, 1, 0] : [1, 0, 0], X = cross(ax, A.n), lx = Math.hypot(...X), U = X.map(v => v / lx), V = cross(A.n, U);
    if (loops.some(l => l.length < 3)) continue;
    const flat = loops.map(l => l.map(p => new Vector2(dot(P(p), U), dot(P(p), V)))), size = flat.map(l => ShapeUtils.area(l)), rim = size.indexOf(Math.max(...size));
    if (size.some((s, k) => k === rim ? s <= 0 : s >= 0)) continue;
    const list = [rim, ...loops.keys()].filter((k, i) => !i || k !== rim), pts = list.flatMap(k => loops[k]), xy = list.flatMap(k => flat[k]);
    const cut = ShapeUtils.triangulateShape(flat[rim].slice(), list.slice(1).map(k => flat[k].slice()));
    if (cut.length >= A.list.length || cut.length !== pts.length + 2 * loops.length - 4) continue;
    let sum = 0, bad = false;
    for (const f of cut) { const s = ShapeUtils.area(f.map(k => xy[k])); if (s < 0) f.reverse(); if (Math.abs(s) < 1e-10) bad = true; sum += Math.abs(s); }
    const whole = size.reduce((a, b) => a + b, 0);
    if (bad || Math.abs(sum - whole) > 1e-6 * whole) continue;
    for (const t of A.list) gone[t] = 1;
    out.set(A.list.reduce((a, b) => Math.min(a, b)), cut.flatMap(f => f.map(k => A.at.get(pts[k]))));
  }
  const kept = [], flags = [];
  for (let t = 0; t < nt; t++) {
    const now = out.get(t) || (gone[t] ? [] : Array.from(tris.slice(t * 3, t * 3 + 3)));
    for (const v of now) kept.push(v);
    for (let k = 0; k < now.length; k += 3) flags.push(fine[t]);
  }
  return [kept, flags];
}

// Plain parts of one finish become one part with the colours in the corners.
const plain = p => !['strips', 'standardCount'].some(k => p.node.extras?.[k]) && !p.prim.extras && !JSON.stringify(p.material).includes('Texture') && !p.material.extensions &&
  (p.material.alphaMode || 'OPAQUE') === 'OPAQUE' && !p.node.children?.length;
function joinColours(json, parts, special) {
  const groups = new Map(), tint = p => p.material.pbrMetallicRoughness?.baseColorFactor;
  for (const p of parts) {
    if (!plain(p) || !tint(p) || tint(p).some((v, i) => i > 2 ? v !== 1 : v < 0 || v > 1) || p.at.COLOR_0 || p.m.some((v, i) => v !== (i % 5 ? 0 : 1)) || p.at.POSITION.componentType !== 5126 || p.at.NORMAL?.componentType !== 5126) return parts;
    const { name, pbrMetallicRoughness: { baseColorFactor, ...pbr }, ...rest } = p.material, k = JSON.stringify([pbr, rest, special(name) ? name : '']);
    groups.has(k) ? groups.get(k).push(p) : groups.set(k, [p]);
  }
  if (groups.size === parts.length) return parts;
  // A joined part is drawn when its last one was: where two faces lie in one plane the later one shows.
  return [...groups.values()].sort((a, b) => parts.indexOf(a.at(-1)) - parts.indexOf(b.at(-1))).map(list => {
    const p = list.at(-1), gather = k => { const all = list.flatMap(q => Array.from(q.at[k].array)); return { ...p.at[k], array: Float32Array.from(all) }; };
    const at = { POSITION: gather('POSITION'), NORMAL: gather('NORMAL') };
    // sixteen bits, at most 0.00001 off
    at.COLOR_0 = { n: 3, type: 'VEC3', componentType: 5123, normalized: true, array: Uint16Array.from(list.flatMap(q => Array.from({ length: q.at.POSITION.array.length / 3 }, () => tint(q).slice(0, 3).map(v => Math.round(v * 65535))).flat())) };
    let base = 0; const index = [];
    for (const q of list) { for (const i of q.index) index.push(i + base); base += q.at.POSITION.array.length / 3; }
    p.material.pbrMetallicRoughness = { ...p.material.pbrMetallicRoughness }; delete p.material.pbrMetallicRoughness.baseColorFactor;
        return { ...p, at, index: Uint32Array.from(index) };
  });
}

/** raw GLB in, { buffer, before, after } out. `special(name)`: materials the game treats by name. `glow(name)`: lights, never touched.
 * `eps`: metres a corner may lie off the plane it joins; files with coarser steps use up to half a millimetre. */
export async function lightenGlb(raw, { special = () => false, glow = () => false, eps = 1e-4, seams = true, grain = .001 } = {}) {
  await MeshoptDecoder.ready; await MeshoptEncoder.ready;
  const { json, bin } = parseGlbBuffer(raw), all = readParts(json, bin);
  const count = parts => ({ triangles: parts.reduce((n, p) => n + p.index.length / 3, 0), vertices: parts.reduce((n, p) => n + p.at.POSITION.array.length / 3, 0), draws: parts.length });
  const before = count(all), parts = joinColours(json, all, special), T = [], both = [], solid = [], fine = [];
  for (const p of parts) {
    // Corner data that no picture reads is dead weight.
    for (const k of Object.keys(p.at)) if (k.startsWith('TEXCOORD') && !JSON.stringify(p.material).includes('Texture') && !p.material.extensions) delete p.at[k];
    const P = p.at.POSITION, f = P.normalized ? 1 / FULL[P.componentType] : 1, m = p.m; p.world = new Float64Array(P.array.length);
    p.eps = P.componentType === 5126 ? eps : Math.min(5e-4, Math.max(eps, .6 * f * Math.max(...[0, 4, 8].map(e => Math.hypot(m[e], m[e + 1], m[e + 2])))));
    for (let i = 0; i < P.array.length; i += 3) { const [x, y, z] = [0, 1, 2].map(e => P.array[i + e] * f); for (let e = 0; e < 3; e++) p.world[i + e] = m[e] * x + m[4 + e] * y + m[8 + e] * z + m[12 + e]; }
    const flip = dot(cross(m.slice(0, 3), m.slice(4, 7)), m.slice(8, 11)) < 0, n = p.node.extras?.standardCount ?? Infinity;
    p.light = glow(p.node.name) || glow(p.material.name) || (p.material.alphaMode || 'OPAQUE') !== 'OPAQUE'; p.from = both.length; p.fine = [];
    for (let i = 0; i < p.index.length; i += 3) {
      for (const k of flip ? [0, 2, 1] : [0, 1, 2]) for (let e = 0; e < 3; e++) T.push(p.world[p.index[i + k] * 3 + e]);
      both.push(p.material.doubleSided ? 1 : 0); solid.push(p.light ? 0 : 1); fine.push(i >= n ? 1 : 0); p.fine.push(i >= n ? 1 : 0);
    }
  }
  const area = i => { const v = k => T.slice(i * 9 + k * 3, i * 9 + k * 3 + 3), a = v(0); return Math.hypot(...cross(sub(v(1), a), sub(v(2), a))) / 2; };
  const flat = both.map((_, i) => area(i) < 1e-9);
  for (const [i, f] of flat.entries()) if (f) solid[i] = 0;
  const seen = visible(Float64Array.from(T), both, solid, fine, seams, grain), hidden = seen.filter(s => !s).length;
  for (const p of parts) {
    const done = new Set(), attrs = Object.values(p.at), row = i => attrs.map(a => Array.from(a.array.subarray(i * a.n, i * a.n + a.n)).join()).join(';');
    let tris = [], marks = [];
    // Of two equal faces the later one is what the card shows.
    for (let t = p.index.length / 3 - 1; t >= 0; t--) {
      if (!p.light && (flat[p.from + t] || !seen[p.from + t])) continue;
      const c = Array.from(p.index.subarray(t * 3, t * 3 + 3));
      if (!p.light) { const r = c.map(row), s = r.indexOf([...r].sort()[0]), k = [r[s], r[(s + 1) % 3], r[(s + 2) % 3]].join('/') + p.fine[t]; if (done.has(k)) continue; done.add(k); }
      tris.push(c); marks.push(p.fine[t]);
    }
    tris = tris.reverse().flat(); marks.reverse();
    if (!p.light) for (let n = Infinity; tris.length < n;) { n = tris.length; [tris, marks] = flatten(p, tris, marks, p.eps); }
    // Equal corners once, in order of use.
    const at = new Map(), use = [], index = tris.map(i => { const k = row(i); if (!at.has(k)) { at.set(k, use.length); use.push(i); } return at.get(k); });
    if (p.node.extras?.standardCount) p.node.extras.standardCount = marks.filter(f => !f).length * 3;
    p.index = Uint32Array.from(index);
    for (const a of attrs) { const out = new a.array.constructor(use.length * a.n); use.forEach((i, k) => out.set(a.array.subarray(i * a.n, i * a.n + a.n), k * a.n)); a.array = out; }
  }
  const after = { ...count(parts), hidden };
  if (after.triangles === before.triangles && after.vertices === before.vertices && after.draws === before.draws) return { buffer: raw, before, after };
  return { buffer: write(json, bin, parts), before, after };
}

function write(json, bin, parts) {
  // Drop the nodes and meshes of joined parts.
  const live = new Set(parts.map(p => p.prim));
  if (json.meshes.some(m => m.primitives.some(p => !live.has(p)))) {
    const nodes = json.nodes.map((n, i) => n.mesh == null || json.meshes[n.mesh].primitives.some(p => live.has(p)) ? i : -1).filter(i => i >= 0), to = i => nodes.indexOf(i);
    for (const s of json.scenes) s.nodes = s.nodes.filter(i => to(i) >= 0).map(to);
    json.nodes = nodes.map(i => json.nodes[i]);
    const meshes = [...new Set(json.nodes.filter(n => n.mesh != null).map(n => n.mesh))];
    for (const n of json.nodes) if (n.children) n.children = n.children.map(to); // joined parts have no parents
    json.meshes = meshes.map(i => json.meshes[i]);
    for (const n of json.nodes) if (n.mesh != null) n.mesh = meshes.indexOf(n.mesh);
    for (const m of json.meshes) m.primitives = m.primitives.filter(p => live.has(p));
    const mats = [...new Set(json.meshes.flatMap(m => m.primitives.map(p => p.material)))];
    json.materials = mats.map(i => json.materials[i]);
    for (const m of json.meshes) for (const p of m.primitives) p.material = mats.indexOf(p.material);
  }
  const packed = json.bufferViews.some(v => v.extensions?.EXT_meshopt_compression), views = [], chunks = [], accessors = []; let size = 0, loose = 0;
  const add = (bytes, view) => { const pad = -bytes.length & 3; view.byteOffset = size; view.byteLength = bytes.length; view.buffer = 0; chunks.push(bytes, new Uint8Array(pad)); size += bytes.length + pad; views.push(view); return views.length - 1; };
  const data = (bytes, step, n, index) => {
    const target = index ? 34963 : 34962;
    if (!packed) return add(bytes, index ? { target } : { byteStride: step, target });
    const mode = index ? 'TRIANGLES' : 'ATTRIBUTES', e = MeshoptEncoder.encodeGltfBuffer(bytes, n, step, mode), pad = -e.length & 3;
    views.push({ buffer: 1, byteOffset: loose, byteLength: bytes.length, target, ...(index ? {} : { byteStride: step }), extensions: { EXT_meshopt_compression: { buffer: 0, byteOffset: size, byteLength: e.length, mode, byteStride: step, count: n } } });
    chunks.push(e, new Uint8Array(pad)); size += e.length + pad; loose += bytes.length + (-bytes.length & 3); return views.length - 1;
  };
  for (const im of json.images || []) if (im.bufferView != null) { const v = json.bufferViews[im.bufferView]; if (v.extensions) throw Error('packed image'); im.bufferView = add(bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength), {}); }
  for (const p of parts) {
    const n = p.at.POSITION.array.length / 3, names = Object.keys(p.at);
    let index = n > 65535 ? p.index : Uint16Array.from(p.index);
    if (packed) { // The codec turns triangles; keep the file and what it decodes to the same.
      const e = MeshoptEncoder.encodeGltfBuffer(new Uint8Array(index.buffer), index.length, index.BYTES_PER_ELEMENT, 'TRIANGLES'), d = new Uint8Array(index.byteLength);
      MeshoptDecoder.decodeGltfBuffer(d, index.length, index.BYTES_PER_ELEMENT, e, 'TRIANGLES'); index = new index.constructor(d.buffer);
    }
    const iv = data(new Uint8Array(index.buffer), index.BYTES_PER_ELEMENT, index.length, true);
    accessors.push({ type: 'SCALAR', componentType: index.BYTES_PER_ELEMENT === 2 ? 5123 : 5125, count: index.length, bufferView: iv }); p.prim.indices = accessors.length - 1; p.prim.attributes = {};
    const wide = names.map(k => { const a = p.at[k]; return a.n * a.array.BYTES_PER_ELEMENT + 3 & ~3; }), put = (k, bytes, step, off) => { const a = p.at[k], src = new Uint8Array(a.array.buffer, a.array.byteOffset, a.array.byteLength), w = a.n * a.array.BYTES_PER_ELEMENT; for (let i = 0; i < n; i++) bytes.set(src.subarray(i * w, i * w + w), i * step + off); };
    const accessor = (k, view, off) => {
      const a = p.at[k], acc = { type: a.type, componentType: a.componentType, count: n, bufferView: view };
      if (off) acc.byteOffset = off; if (a.normalized) acc.normalized = true;
      if (k === 'POSITION') for (const [f, m] of [['max', Math.max], ['min', Math.min]]) acc[f] = [0, 1, 2].map(e => { let v = a.array[e]; for (let i = e; i < a.array.length; i += 3) v = m(v, a.array[i]); return v; });
      accessors.push(acc); p.prim.attributes[k] = accessors.length - 1;
    };
    if (packed) names.forEach((k, i) => { const b = new Uint8Array(n * wide[i]); put(k, b, wide[i], 0); accessor(k, data(b, wide[i], n), 0); });
    else { const step = wide.reduce((a, b) => a + b, 0), b = new Uint8Array(n * step), off = wide.map((_, i) => wide.slice(0, i).reduce((a, c) => a + c, 0)); names.forEach((k, i) => put(k, b, step, off[i])); const v = data(b, step, n); names.forEach((k, i) => accessor(k, v, off[i])); }
  }
  json.bufferViews = views; json.accessors = accessors;
  json.buffers = [{ byteLength: size }, ...(packed ? [{ byteLength: loose, extensions: { EXT_meshopt_compression: { fallback: true } } }] : [])];
  return buildGlbBuffer(json, Buffer.concat(chunks));
}
