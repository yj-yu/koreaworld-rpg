// Low detail on small screens. Keep the source DEM, collision and the close
// triangles intact. Only the renderer sees an alternative at long range.
import { regroup, split } from './clusters.js';
import { RUN, FEW, SPAN } from './tile-ready.js';

// Survey colours are linear RGB. Use three normalised bytes and keep the
// same shader, including its alpha, on the small-screen terrain pages.
export function colorsToBytes(out, a, start, end) {
  for (let i = start; i < end; i++) {
    const x = a[i];
    if (!(x >= 0 && x <= 1)) return false;
    out[i] = x * 255 + .5;
  }
  return true;
}

// Near and distant patches must take the same diagonals where a ridge
// or a paint boundary needs all the retained samples.
export function patchHalf(tri) {
  return function half(a,b,c,left,right,centre=false) {
    const m=(a+b)/2, q=(a+c)/2, h=(b+c)/2;
    if (!centre) {
      if (left) tri(m,b,c);
      if (right) tri(q,left?m:b,c);
      tri(a,left?m:b,right?q:c);
    } else if (left && right) {
      tri(a,m,q); tri(q,m,h); tri(m,b,h); tri(q,h,c);
    } else {
      if (left) tri(a,m,h);
      if (right) tri(a,h,q);
      tri(left?m:a,b,h); tri(right?q:a,h,c);
    }
  };
}

const GRID = 51, END = 50, COUNT = GRID * GRID;
const BASE = 101 * 101, FACES = END * END * 6;

// Both surfaces interpolate the very same centimetre samples. Subtracting
// any plane preserves their difference, so the spread of the residuals
// bounds even errors between samples. Keep paving to the close tolerance.
function detailed(h, i, size) {
  const color = h.length > COUNT ? (h[COUNT + (i >> 3)] >> ((i & 7) * 2)) & 3 : -1;
  const limit = size * (color > 0 ? 2 : 45);
  const a = h[i], d = h[i + size * (GRID + 1)] - a, s = h[i + size] - h[i + size * GRID];
  const x = (d + s) * .5, z = (d - s) * .5;
  let lo = 0, hi = 0;
  for (let row = 0; row <= size; row++) {
    for (let col = 0, k = i + row * GRID; col <= size; col++, k++) {
      if (color >= 0 && ((h[COUNT + (k >> 3)] >> ((k & 7) * 2)) & 3) !== color) return true;
      const r = size * (h[k] - a) - x * col - z * row;
      if (r > hi) hi = r;
      else if (r < lo) lo = r;
    }
    if (hi - lo > limit) return true;
  }
  return false;
}

// Mark leaf corners. A second pass sees every split required by the
// neighbours. Adjacent patches, close or far, agree at every metre.
function distant(h, out, marks, leaves, slots) {
  marks.fill(0);
  let n = 0, end = 0;
  // Follow the same 4 m grid as the close mesh, starting two metres
  // inside the square. Its cells can omit their centre or shared
  // midpoints. Only divide where those vertices still exist.
  function square(a, w) {
    const keep = detailed(h, a, w), u = w / 2, v = GRID * u;
    if (keep && w > 2 && slots[a + u + v]) {
      square(a, u); square(a + u, u); square(a + v, u); square(a + u + v, u);
      return;
    }
    const b = a + GRID * w, c = a + w;
    marks[a] = marks[b] = marks[c] = marks[b + w] = 1;
    if (keep) {
      if (slots[a + u]) marks[a + u] = 1;
      if (slots[a + v]) marks[a + v] = 1;
      if (slots[b + u]) marks[b + u] = 1;
      if (slots[c + v]) marks[c + v] = 1;
    }
    leaves[end++] = (a << 4) | (keep ? 8 : 0) | (w - 1);
  }
  for (let i = 0; i < GRID; i++) marks[i] = marks[i * GRID] = marks[END * GRID + i] = marks[END + i * GRID] = 1;
  // Six 8 m blocks fit from 2 m to the far edge, including the last
  // unsimplified strip. Cover the first row and column separately.
  for (let z = 2; z < END; z += 8) for (let x = 2; x < END; x += 8) square(z * GRID + x, 8);
  for (let i = 2; i < END; i += 2) { square(i, 2); square(i * GRID, 2); }
  square(0, 2);
  // Split only the two outside legs of a triangle. Keep its diagonal.
  function half(a, u, v, w) {
    let i = 1, j = 1;
    while (!marks[a + u * i]) i++;
    while (!marks[a + v * j]) j++;
    let b = a + u * i, c = a + v * j;
    out[n++] = a; out[n++] = b; out[n++] = c;
    while (++i <= w) if (marks[a + u * i]) {
      out[n++] = b; b = a + u * i; out[n++] = b; out[n++] = c;
    }
    while (++j <= w) if (marks[a + v * j]) {
      out[n++] = b; out[n++] = a + v * j; out[n++] = c; c = a + v * j;
    }
  }
  const retained = patchHalf((a, b, c) => { out[n++] = a; out[n++] = b; out[n++] = c; });
  for (let k = 0; k < end; k++) {
    const code = leaves[k], a = code >> 4, w = (code & 7) + 1;
    if (code & 8) {
      const b = a + w * GRID, c = a + w, d = b + w, centre = slots[(a + d) / 2];
      retained(a, b, c, marks[(a + b) / 2], marks[(a + c) / 2], centre);
      retained(d, c, b, marks[(d + c) / 2], marks[(d + b) / 2], centre);
    } else {
      half(a, GRID, 1, w);
      half(a + w * (GRID + 1), -GRID, -1, w);
    }
  }
  return n;
}

// The render mesh is already packed. Recover a local grid address from
// each retained vertex so both versions can use that one allocation.
// The survey and the mesh used for collisions are never touched.
export function* meterView(pack, sliced, rgb, release) {
  const { pos, idx, meter } = pack;
  const vertices = pos.length / 3;
  // Extra indices must fit both the vertex bytes that packing released
  // and the colour bytes saved on this upload. With float colour (HDR)
  // keep only the near indices. Eight words per full vertex, 23 B packed.
  // The vertical faces after the grids have the same vertex count
  // before and after packing, so they cannot fund extra indices.
  const last = meter[meter.length - 1];
  const omitted = BASE + meter.length * COUNT - last.base - last.count;
  const extra = rgb ? Math.min(omitted * 8, Math.floor(vertices * 9 / 4)) : 0;
  const coarse = new Uint32Array((100 * 100 - meter.length * 25) * 6);
  const slots = new Uint16Array(COUNT), marks = new Uint8Array(COUNT);
  const leaves = new Uint16Array(625), out = new Uint16Array(FACES);
  let src = 0, offset = 0, total = idx.length;
  for (const patch of meter) {
    if (sliced) yield;
    const { first, end, h, base, count } = patch;
    coarse.set(idx.subarray(src, first), offset);
    offset += first - src;
    src = end;
    const x = pos[base * 3], z = pos[base * 3 + 2];
    slots.fill(0);
    let lo = Infinity, hi = -Infinity;
    for (let i = 0, at = base * 3; i < count; i++, at += 3) {
      const k = (pos[at + 2] - z) * GRID + pos[at] - x;
      slots[k] = i + 1;
      lo = Math.min(lo, pos[at + 1]); hi = Math.max(hi, pos[at + 1]);
    }
    patch.lo = lo; patch.hi = hi;
    if (!extra) continue;
    if (sliced) yield;
    const n = distant(h, out, marks, leaves, slots);
    if (n >= .86 * (end - first)) continue; // one range on rough patches
    if (sliced) yield;
    for (let i = 0; i < n; i++) {
      const slot = slots[out[i]];
      if (!slot) throw Error('Missing survey corner');
      out[i] = slot - 1;
    }
    patch.alt = out.slice(0, n);
    total += n;
  }
  // Exposed banks and the sides of adjoining kilometre tiles follow
  // the last ground quad. Neither detail level can leave these out.
  const edge = src + coarse.length - offset;
  coarse.set(idx.subarray(src, edge), offset);
  const sides = idx.subarray(edge);
  const edges = sides.length ? (yield* split(pos, sides, null, sliced, RUN, FEW, SPAN)).data : null;
  const base = pos.subarray(0, BASE * 3);
  const sorted = yield* regroup(base, coarse, sliced);
  const blocks = yield* split(base, sorted, null, sliced, RUN, FEW, SPAN);
  const cut = new Uint32Array(blocks.data.length + (edges?.length || 0) + meter.length * 8), box = new Float32Array(cut.buffer);
  const far = new Uint32Array(cut.length / 4), away = new Uint8Array(cut.length / 8);
  // Prefer the alternatives that save the most triangles per index.
  const budget = idx.length + extra;
  if (total > budget) {
    const candidates = meter.filter(p => p.alt);
    const ratio = p => (p.end - p.first) / p.alt.length;
    candidates.sort((a, b) => ratio(a) - ratio(b));
    for (const p of candidates) {
      total -= p.alt.length;
      p.alt = null;
      if (total <= budget) break;
    }
  }
  if (sliced) yield;
  const data = new Uint32Array(total);
  data.set(sorted);
  cut.set(blocks.data);
  let at = sorted.length, next = idx.length, o = blocks.data.length;
  if (edges) {
    data.set(sides, at);
    cut.set(edges, o);
    for (let k = 3; k < edges.length; k += 8) cut[o + k] += at;
    at += sides.length;
    o += edges.length;
  }
  for (const p of meter) {
    if (sliced) yield;
    const x = pos[p.base * 3], z = pos[p.base * 3 + 2];
    box[o] = x; box[o + 1] = p.lo; box[o + 2] = z; cut[o + 3] = at;
    box[o + 4] = x + END; box[o + 5] = p.hi; box[o + 6] = z + END; cut[o + 7] = p.end - p.first;
    data.set(idx.subarray(p.first, p.end), at);
    at += p.end - p.first;
    if (p.alt) {
      far[o / 4] = next; far[o / 4 + 1] = p.alt.length;
      for (let i = 0; i < p.alt.length; i++) data[next++] = p.base + p.alt[i];
      p.alt = null;
    }
    o += 8;
  }
  if (at !== idx.length || next !== total) throw Error('Incomplete survey tile');
  pack.meter = null;
  // The single-mesh fallback and the page's full draw both stop before
  // the alternatives. No render pass may ever draw both at once.
  pack.idx = data.subarray(0, at);
  release?.(idx);
  return { src: data, cut, bands: { near: at, far, away } };
}

// Distance to the nearest point on the ground square, independent of yaw.
// Use a wider ring for narrower views, and a 32 m gap for walking back.
export function farPatch(bands, box, o, cam) {
  if (!cam.isPerspectiveCamera || cam.isArrayCamera) return false;
  const m = cam.matrixWorld.elements, i = o / 8;
  const dx = Math.max(0, box[o] - m[12], m[12] - box[o + 4]);
  const dz = Math.max(0, box[o + 2] - m[14], m[14] - box[o + 6]);
  const near = Math.max(320, 210 * Math.abs(cam.projectionMatrix.elements[5])) + (bands.away[i] ? 0 : 32);
  bands.away[i] = dx * dx + dz * dz > near * near ? 1 : 0;
  return bands.away[i];
}
