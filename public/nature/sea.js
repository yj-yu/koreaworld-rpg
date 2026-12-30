// The open sea around the player for the ground shader (the `sea` parts of data/shaders/streamer-shaders/terrain.*.glsl): how far each spot
// is from the shore, how much surge reaches it, whether that shore is sand, and whether it is sea at all. Rivers and lakes stay as they were.
// No mesh and no draw of its own. One picture of 1.5 MB holds two maps:
//   near  512 x 512 cells of 10 m on the points of the ground tiles, from the land cover that is drawn
//   wide  256 x 256 cells of 128 m, from the 40 m land cover (public/korea/lc_*.bin, ESA WorldCover 2021, CC BY 4.0) and its sea bit
//   flats 256 x 256 cells of 20 m, the ground that the tide lays bare (public/nature/tidal-flats.js), beside the wide map
// Channels: metres to the shore, surge, sand, sea. Depth, surge, colour and slope of the bed are estimates: no sea chart is used.
import { createTidalFlats, paint } from './tidal-flats.js';

const { abs, floor, min, max, round, hypot, exp } = Math;
export const N = 512, CELL = 10, M = 256, WIDE = 128, LC = 16e3, LN = 400;
const SAND = new Set([8, 9, 12]), PAVED = new Set([0, 3, 4, 6, 13, 14, 33]);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, step = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// Colour of the seas (estimates by eye, linear): deep water, how fast red, green and blue fade per metre, slope of the sand, milkiness, waves.
const SEAS = {
  east: { deep: [.008, .050, .100], fade: [.34, .085, .050], bed: .020, milk: .30, wave: 1 },
  south: { deep: [.010, .055, .092], fade: [.36, .095, .062], bed: .020, milk: .38, wave: .85 },
  jeju: { deep: [.007, .048, .094], fade: [.27, .034, .026], bed: .011, milk: .0, wave: .8 },
  west: { deep: [.072, .092, .068], fade: [.62, .42, .55], bed: .010, milk: .85, wave: .42 },
};
/** What the water is like off (lat, lon): the seas blend into each other over some 40 km */
export function seaTone(lat, lon) {
  const jeju = 1 - step(33.75, 34.1, lat), west = (1 - step(126.35, 126.95, lon - (lat < 35 ? 0 : (lat - 35) * .12))) * (1 - jeju), east = step(35.0, 35.6, lat) * (1 - west) * (1 - jeju);
  const w = { jeju, west, east, south: max(0, 1 - jeju - west - east) }, out = { deep: [0, 0, 0], fade: [0, 0, 0], bed: 0, milk: 0, wave: 0 };
  for (const k in w) for (const f of ['bed', 'milk', 'wave']) out[f] += w[k] * SEAS[k][f];
  for (const k in w) for (const f of ['deep', 'fade']) for (let i = 0; i < 3; i++) out[f][i] += w[k] * SEAS[k][f][i];
  return out;
}

// The lists of one map are a megabyte each and a new map comes every few hundred metres of a flight: hand them back at once
// instead of leaving them for the browser's clean up, which a phone's memory may not outlast.
const spent = (...lists) => { for (const a of lists) if (a && a.buffer.byteLength === a.byteLength) a.buffer.transfer?.(0); };
// Smooths the stairs of the cells: three passes of 1 2 1 in both directions.
function* soften(a, n, times) {
  const t = new Float32Array(n);
  for (let p = 0; p < times; p++) {
    for (let j = 0; j < n; j++) {
      const o = j * n;
      let l = a[o];
      for (let i = 0; i < n; i++) {
        const c = a[o + i], r = a[o + min(n - 1, i + 1)];
        a[o + i] = (l + 2 * c + r) * .25;
        l = c;
      }
      if ((j & 63) === 63 && j + 1 < n) yield;
    }
    yield;
    t.set(a.subarray(0, n));
    for (let j = 0; j < n; j++) {
      const o = j * n, d = j < n - 1 ? o + n : o;
      for (let i = 0; i < n; i++) {
        const c = a[o + i];
        a[o + i] = (t[i] + 2 * c + a[d + i]) * .25;
        t[i] = c;
      }
      if ((j & 63) === 63 && j + 1 < n) yield;
    }
    yield;
  }
}
/** Signed distance in cells to the line where `wet` (0 to 1) passes one half, and the index of the cell that line runs by. Water is positive. */
export function* shoreline(wet, n, near = new Int32Array(n * n)) {
  const px = new Float32Array(n * n).fill(1e6), pz = new Float32Array(n * n).fill(1e6);
  near.fill(-1);
  // Coordinates are bounded by the map. Compare squared distances and
  // only take a square root when emitting the signed field.
  let coast = false;
  function put(k, x, z, a, b) {
    const dx = x - a, dz = z - b, cx = px[k] - a, cz = pz[k] - b;
    if (dx * dx + dz * dz < cx * cx + cz * cz) {
      px[k] = x; pz[k] = z; near[k] = k;
      coast = true;
    }
  }
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const q = j * n + i, v = wet[q] - .5, r = i < n - 1 ? wet[q + 1] - .5 : v, d = j < n - 1 ? wet[q + n] - .5 : v;
      if (v * r < 0) { const t = v / (v - r); put(q, i + t, j, i, j); put(q + 1, i + t, j, i + 1, j); }
      if (v * d < 0) { const t = v / (v - d); put(q, i, j + t, i, j); put(q + n, i, j + t, i, j + 1); }
    }
    if ((j & 31) === 31) yield;
  }
  // Nothing to propagate on open water or inland. Retain the sign of
  // individual cells even on a threshold plateau with no crossings.
  if (!coast) {
    spent(pz);
    for (let q = 0; q < px.length; q++) if (wet[q] < .5) px[q] = -1e6;
    return { dist: px, near };
  }
  function take(q, k, i, j) {
    const source = near[k];
    if (source < 0 || source === near[q]) return;
    const a = px[k] - i, b = pz[k] - j, c = px[q] - i, d = pz[q] - j;
    if (a * a + b * b < c * c + d * d) {
      px[q] = px[k]; pz[q] = pz[k]; near[q] = source;
    }
  }
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) { const q = j * n + i; if (i) take(q, q - 1, i, j); if (j) { take(q, q - n, i, j); if (i) take(q, q - n - 1, i, j); if (i < n - 1) take(q, q - n + 1, i, j); } }
    for (let i = n - 2; i >= 0; i--) take(j * n + i, j * n + i + 1, i, j);
    if ((j & 15) === 15) yield;
  }
  for (let j = n - 1; j >= 0; j--) {
    for (let i = n - 1; i >= 0; i--) { const q = j * n + i; if (i < n - 1) take(q, q + 1, i, j); if (j < n - 1) { take(q, q + n, i, j); if (i) take(q, q + n - 1, i, j); if (i < n - 1) take(q, q + n + 1, i, j); } }
    for (let i = 1; i < n; i++) take(j * n + i, j * n + i - 1, i, j);
    if ((j & 15) === 0) yield;
  }
  const dist = px;
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const q = j * n + i, a = px[q] - i, b = pz[q] - j;
      const d = near[q] < 0 ? 1e6 : Math.sqrt(a * a + b * b);
      dist[q] = wet[q] >= .5 ? d : -d;
    }
    if ((j & 31) === 31) yield;
  }
  spent(pz);
  return { dist, near };
}
/** How open to the waves a spot is, 0 (harbour, inlet) to 1: 16 ways out to sea, each counts once the water reaches far enough. */
export function openness(x, z, wetAt, sizeAt) {
  let k = 0;
  for (let i = 0; i < 16; i++) {
    const a = i / 8 * Math.PI, dx = Math.cos(a), dz = Math.sin(a);
    let r = 25;
    // Two steps in a row on land end a way, so that a single bad cell does not.
    // Each ray is saturated at 6 km, the whole score at 4.2.
    // Further water samples can only add to an already full score.
    for (let dry = 0; r < 6000 && dry < 2; r += sizeAt(r)) dry = wetAt(x + dx * r, z + dz * r) ? 0 : dry + 1;
    k += step(1200, 6000, r);
    if (k >= 4.2) return 1;
  }
  return step(.9, 4.2, k);
}

// A river and the sea can meet in open water. Let the ocean reflection
// build up gradually on the seaward side of the boundary. Keep the river
// at zero, even beside a quay; flats and marine gameplay use the same map.
// Before the pass 0 is land, 1 is river and 255 is sea. Reuse the finished
// shoreline's index as a queue. No work per frame or new texture.
function* fadeEstuary(map, queue, n, cell, joined) {
  // A visual estimate of the mixing distance, not a salinity model.
  const reach = 400;
  const strength = d => max(2, round(255 * step(0, reach, d)));
  let end = 0, value = strength(.5 * cell);
  function visit(q, p) {
    if (map[p] === 255 && (!joined || joined(q, p))) { map[p] = value; queue[end++] = p; }
  }
  function around(q) {
    if (q % n) visit(q, q - 1);
    if (q % n < n - 1) visit(q, q + 1);
    if (q >= n) visit(q, q - n);
    if (q < map.length - n) visit(q, q + n);
  }
  // Only start on water connected across a face. A dam or a strip of
  // ground must not blend the sea with an independent pond.
  for (let q = 0; q < map.length; q++) {
    if (map[q] === 1) {
      around(q);
      if (n === N) map[q] = 0; // Fresh water cannot seed the near run-up.
    }
    if ((q & 32767) === 32767) yield;
  }
  for (let i = 0, d = 1.5 * cell; i < end && d < reach; d += cell) {
    value = strength(d);
    if (value === 255) break;
    const last = end;
    for (; i < last; i++) {
      around(queue[i]);
      if ((i & 4095) === 4095) yield;
    }
  }
}

// The first dry ring needs a scan. Only cells touching the last ring
// can change afterwards. Keep the strongest share arriving on the same
// step, never overwrite one that arrived earlier. Reuse the shore index.
function* runUp(open, next, wet, queue, n) {
  let end = 0;
  const stop = open.length - n - 1;
  next.fill(0);
  for (let q = n + 1; q < stop; q++) {
    if (wet[q] < .5 && !open[q]) {
      const share = max(q % n ? open[q - 1] : 0, q % n < n - 1 ? open[q + 1] : 0, open[q - n], open[q + n]);
      if (share) { queue[end++] = q; next[q] = share; }
    }
    if ((q & 16383) === 16383) yield;
  }
  function visit(q, share) {
    if (q <= n || q >= stop || wet[q] >= .5 || open[q] || next[q] >= share) return;
    if (!next[q]) queue[end++] = q;
    next[q] = share;
  }
  for (let head = 0, step = 1; head < end; step++) {
    const last = end;
    for (let i = head; i < last; i++) {
      open[queue[i]] = next[queue[i]];
      if ((i & 32767) === 32767) yield;
    }
    if (step === 4) break;
    for (; head < last; head++) {
      const q = queue[head], share = open[q];
      if (q % n) visit(q - 1, share);
      if (q % n < n - 1) visit(q + 1, share);
      visit(q - n, share);
      visit(q + n, share);
      if ((head & 4095) === 4095) yield;
    }
    yield;
  }
}

// The picture for the player at (px, pz). cover(x, z): land cover of a loaded ground tile, or -1. land(x, z): 1 sea, 0 other water, -1 land.
// place(x, z): how far the flats of a place reach, or null for a coast without them.
export function* seaMap(px, pz, cover, land, data, place = null) {
  const X = (round(px / CELL) - N / 2) * CELL, Z = (round(pz / CELL) - N / 2) * CELL, WX = (round(px / WIDE) - M / 2) * WIDE, WZ = (round(pz / WIDE) - M / 2) * WIDE;
  const wide = new Float32Array(M * M), flat = new Uint8Array(M * M);
  let any = 0, inland = false, river = false;
  for (let j = 0; j < M; j++) {
    const z = WZ + j * WIDE;
    for (let i = 0; i < M; i++) {
      // Four subcell samples without allocating a list of offsets per cell.
      const x = WX + i * WIDE;
      const a = land(x - 32, z - 32), b = land(x + 32, z - 32), c = land(x - 32, z + 32), d = land(x + 32, z + 32);
      const q = j * M + i, k = (a === 1) + (b === 1) + (c === 1) + (d === 1);
      wide[q] = k / 4;
      if (k) flat[q] = 255;
      else if (a === 0 || b === 0 || c === 0 || d === 0) { flat[q] = 1; inland = true; }
      any += k;
    }
    if ((j & 15) === 15) yield;
  }
  if (!any) { spent(wide, flat); return null; }
  const sea = new Uint8Array(N * N), wet = new Float32Array(N * N), kind = new Uint8Array(N * N);
  // The shoreline workspace first holds just the ambiguous cells: water
  // on the terrain, dry on the 40 m map. Most maps need no gap fill.
  const sites = new Int32Array(N * N);
  let gaps = 0;
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const q = j * N + i, x = X + i * CELL, z = Z + j * CELL, c = cover(x, z), l = land(x, z);
      kind[q] = c < 0 ? 1 : c; wet[q] = (c < 0 ? l >= 0 : c === 3) ? 1 : 0;
      // Drawn water is sea when the 40 m map has sea there or right beside it, so piers and coarse coasts do not cut holes.
      if (!wet[q]) continue;
      if (l === 0) { sea[q] = 1; river = true; }
      else if (l === 1 || land(x + 50, z) === 1 || land(x - 50, z) === 1 || land(x, z + 50) === 1 || land(x, z - 50) === 1) sea[q] = 255;
      else sites[gaps++] = q;
    }
    if ((j & 15) === 15) yield;
  }
  // Up to 150 m through drawn water, one layer at a time. Move the
  // connected cells to the tail before allowing them to seed the next.
  for (let k = 0; gaps && k < 15; k++) {
    const end = gaps;
    for (let i = 0; i < gaps;) {
      const q = sites[i];
      if (sea[q - N] === 255 || sea[q + N] === 255 ||
          (q % N && sea[q - 1] === 255) || (q % N < N - 1 && sea[q + 1] === 255)) {
        sites[i] = sites[--gaps];
        sites[gaps] = q;
      } else i++;
      if (((end - gaps + i) & 16383) === 16383) yield;
    }
    if (gaps === end) break;
    for (let i = gaps; i < end; i++) sea[sites[i]] = 255;
    yield;
  }
  // Unresolved drawn water is inland. A long disagreement between
  // surveys must not draw another hard line at the reach of the fill.
  if (gaps) {
    river = true;
    for (let i = 0; i < gaps; i++) sea[sites[i]] = 1;
  }
  yield* soften(wet, N, 2);
  const { dist, near } = yield* shoreline(wet, N, sites);
  // Surge and kind of shore are worked out every 40 m along the shore and handed to the water off it.
  const wetNear = (x, z) => { const i = round((x - X) / CELL), j = round((z - Z) / CELL); if (i >= 0 && j >= 0 && i < N && j < N) return wet[j * N + i] >= .5; const a = round((x - WX) / WIDE), b = round((z - WZ) / WIDE); return a < 0 || b < 0 || a >= M || b >= M || wide[b * M + a] >= .5; };
  const inside = (x, z) => x > X && z > Z && x < X + N * CELL && z < Z + N * CELL;
  const known = new Map(), surge = new Float32Array(N * N), sand = new Float32Array(N * N);
  let n = 0;
  const spot = q => {
    const i = q % N, j = floor(q / N), k = (j >> 2) * N + (i >> 2);
    let s = known.get(k);
    if (s) return s;
    // The nearest dry ground decides: sand, rock and grass, or a paved quay.
    let a = 0, b = 0, c = 0;
    for (let v = max(0, j - 4); v <= min(N - 1, j + 4); v++) for (let u = max(0, i - 4); u <= min(N - 1, i + 4); u++) { const g = kind[v * N + u]; if (wet[v * N + u] >= .5 || g === 3) continue; if (SAND.has(g)) a++; else if (PAVED.has(g)) b++; else c++; }
    const x = X + i * CELL, z = Z + j * CELL, o = openness(x, z, wetNear, r => r < 300 ? 14 : r < 1500 ? 45 : 128);
    known.set(k, s = [o * (a || c ? 1 : .22), a ? step(.25, .5, a / (a + b * .5 + c * .5)) : 0]); n += 40;
    return s;
  };
  for (let q = 0; q < N * N; q++) {
    const m = near[q];
    if (m >= 0) { if (dist[q] > -5) { const s = spot(m); surge[q] = max(s[0], step(25, 60, dist[q])); sand[q] = s[1]; } }
    else surge[q] = wet[q];
    // Keep the water-side share here, without another full-grid pass.
    // Shore type sampling still reads kind, but no longer needs sea.
    if (m >= 0 && wet[q] < .5) sea[q] = 0;
    // Long runs on the same shore can hit the cache all the way across
    // the map. Bound the slice by pixels as well as by newly sampled spots.
    if (n > 600 || (q & 8191) === 8191) { n = 0; yield; }
  }
  // Sea or river is decided on the water side of the shore and carried a few cells inland for the run-up.
  // No more shore types are sampled. Reuse the two byte grids for the water share and run-up.
  const open = sea, was = kind;
  if (river) yield* fadeEstuary(open, near, N, CELL);
  yield* runUp(open, was, wet, near, N);
  spent(near, wet, was);
  yield* soften(surge, N, 3);
  yield* soften(sand, N, 3);
  // Off the shore the bed follows the coast of some 400 m around, not the one clump of trees or the pier that happens to be nearest:
  // the mean over the water, on cells of 80 m.
  const B = N / 8, sum = new Float32Array(B * B), num = new Float32Array(B * B);
  for (let q = 0; q < N * N; q++) {
    if (dist[q] > 0 && dist[q] < 60) { const b = (q / N >> 3) * B + (q % N >> 3); sum[b] += sand[q]; num[b]++; }
    if ((q & 32767) === 32767) yield;
  }
  yield* soften(sum, B, 10);
  yield* soften(num, B, 10);
  for (let b = 0; b < B * B; b++) sum[b] = num[b] > .01 ? sum[b] / num[b] : 0;
  yield;
  for (let j = 0; j < N; j++) {
    const v = clamp(j / 8 - .5, 0, B - 1.001), b = floor(v), t = v - b;
    for (let i = 0; i < N; i++) {
      const q = j * N + i, k = step(1, 9, dist[q]);
      if (!k) continue;
      const u = clamp(i / 8 - .5, 0, B - 1.001), a = floor(u), s = u - a, o = b * B + a;
      sand[q] += ((sum[o] * (1 - s) + sum[o + 1] * s) * (1 - t) + (sum[o + B] * (1 - s) + sum[o + B + 1] * s) * t - sand[q]) * k;
    }
    if ((j & 31) === 31) yield;
  }
  // Inland maps return above. The caller keeps its own picture if provided.
  if (data === undefined) data = new Uint8Array(N * (N + M) * 4);
  for (let q = 0; q < N * N; q++) {
    const o = q * 4;
    data[o] = clamp(round((dist[q] * CELL + 24) * 2), 0, 255); data[o + 1] = clamp(surge[q], 0, 1) * 255; data[o + 2] = clamp(sand[q], 0, 1) * 255; data[o + 3] = open[q];
    if ((q & 16383) === 16383) yield;
  }
  spent(surge, open, sum, num);
  yield;
  yield* soften(wide, M, 1);
  const far = yield* shoreline(wide, M);
  // A 128 m pixel can reach across a pier to an isolated pond. Test
  // both sample rows at intervals shorter than the underlying 40 m cells.
  function joined(q, p) {
    const x = WX + q % M * WIDE, z = WZ + floor(q / M) * WIDE;
    const dx = (p % M - q % M) * 32, dz = (floor(p / M) - floor(q / M)) * 32;
    for (let side = -1; side <= 1; side += 2) {
      const a = x - side * dz, b = z + side * dx;
      let from = false;
      for (let i = -1; i <= 5; i++) {
        const v = land(a + i * dx, b + i * dz);
        if (v < 0) from = false;
        else if (i <= 1 && i && v === (flat[q] === 1 ? 0 : 1)) from = true;
        else if (from && i >= 3 && v === 1) return true;
      }
    }
    return false;
  }
  if (inland) yield* fadeEstuary(flat, far.near, M, WIDE, joined);
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
    const q = j * M + i, o = ((N + j) * N + i) * 4, d = far.dist[q] * WIDE;
    data[o] = clamp(round(d / 10), 0, 255); data[o + 1] = 255; data[o + 2] = 0;
    // Keep the run-up over unsampled dry cells, never over a known river.
    data[o + 3] = flat[q] === 1 ? 0 : flat[q] || (d > -200 ? 255 : 0);
    if ((q & 16383) === 16383) yield;
  }
  if (place) {
    const cell = (x, z) => clamp(round((z - Z) / CELL), 0, N - 1) * N + clamp(round((x - X) / CELL), 0, N - 1);
    const off = (x, z) => { const u = clamp((x - WX) / WIDE, 0, M - 1.001), v = clamp((z - WZ) / WIDE, 0, M - 1.001), a = floor(u), b = floor(v), s = u - a, t = v - b, q = b * M + a, D = far.dist; return ((D[q] * (1 - s) + D[q + 1] * s) * (1 - t) + (D[q + M] * (1 - s) + D[q + M + 1] * s) * t) * WIDE; };
    // A shore outside the near map counts as well, from the wide map.
    yield* paint(data, { N, X, Z, place, near: (x, z) => min(dist[cell(x, z)] * CELL, max(off(x, z), 0) + 200), sand: (x, z) => sand[cell(x, z)] });
  }
  spent(wide, dist, sand, flat, far.dist, far.near);
  // No water of rivers in the wide map: they carry no sea bit, and the ground shader asks for the bit first.
  return { data, box: [X, Z, 1 / CELL, 1], wide: [WX, WZ, 1 / WIDE] };
}

// Generated by scripts/build-korea-sea.mjs. Each row starts at a signed
// tile column. Each hex digit marks the 8 km quadrants with no marine cell.
const INLAND = {"0":[-2,"affffffffffff5"],"1":[-1,"bffffffffffff4"],"2":[-1,"bffffffffffffd"],"3":[-1,"bfffffffffffff"],"4":[-3,"cc0fffffffffffff"],"5":[-3,"bfcfffffffffffff5"],"6":[-3,"afffffffffffffff"],"7":[-3,"2fffffffffffffff5"],"8":[-2,"fffffffffffffff"],"9":[-2,"fffffffffffffff"],"10":[-2,"2ffffffffffffff"],"11":[-2,"2afffffffffffffd"],"12":[-2,"cffffffffffffff5"],"13":[-2,"bffffffffffffff5"],"14":[-3,"8fffffffffffffff"],"15":[-3,"effffffffffffff1"],"16":[-3,"fffffffffff7333"],"17":[-3,"effffffb3f700000000000000000f"],"18":[-3,"fffff30000000000003"],"19":[-3,"2ff72"],"20":[-2,"6508000000000004"],"21":[-5,"818"],"22":[22,"c"],"23":[22,"f"],"24":[-13,"f"],"25":[20,"84"],"26":[19,"a5d"],"27":[19,"effd"],"28":[-4,"8cf000000000000000000efffff"],"29":[-4,"33300000000000000004fffdfff"],"30":[15,"bf10ffff"],"-8":[-9,"c0ffffffffffffff4"],"-7":[-11,"afffffffffffffffff5"],"-6":[-12,"8fffffffffffffffffff"],"-5":[-11,"fffffffffffffffffff5"],"-4":[-9,"f3bfffffffffffffff"],"-3":[-9,"300371ffffffffffffd"],"-2":[-2,"afffffffffff4"],"-1":[-3,"3fffffffffffff"]};

export function inlandWindow(x, z, half, hasCover) {
  const step = LC / 2;
  for (let j = floor((z - half) / step); j <= floor((z + half) / step); j++) {
    const gz = floor(j / 2), row = INLAND[gz];
    if (!row) return false;
    for (let i = floor((x - half) / step); i <= floor((x + half) / step); i++) {
      const gx = floor(i / 2), bit = (j & 1) * 2 + (i & 1);
      if (!(parseInt(row[1][gx - row[0]], 16) & (1 << bit)) || !hasCover(gx, gz)) return false;
    }
  }
  return true;
}

// Generated short bays by 16 km tile. Only the sea map uses these
// additional runs. The ground streamer keeps its original depth mask.
const INLETS = {"-4_4":[10275,1,399,2,398,2,398,2,398,3,397,5,397,1],"-4_5":[10220,19,381,2,1,14,1,2,380,18,1,3,378,13,4,1,2,2,379,12,4,2,1,1,380,12,5,1,383,11,390,12,389,8,393,3,1,3,394,1],"-4_6":[70207,18,382,18,383,17,383,17,383,17,384,16,384,16,385,15,385,15,385,15,385,15,386,14,386,14,387,13,387,13,387,13,387,13,387,13,388,12,388,12,387,13,387,13,388,12,389,1,3,7,395,5,396,4,396,4,397,3,397,3,396,4,396,4,396,4,396,4,396,4,396,4,396,4,397,3,397,3,398,2,398,2,399,1,3188,2,360,4,34,9],"-4_17":[26115,1,396,4,394,7,392,8,392,8,392,9,391,9,390,10,391,1,1,7,394,6,60607,50,350,51,350,50,350,51,349,51,349,52,348,53,348,52,348,53,348,53,347,52,349,51,349,19,3,31,347,12,10,28,1,2,348,10,14,27,350,7,17,25,351,5,21,3,1,11,5,2,381,11,390,2,2,2,1,1,52706,7,393,6,394,5,395,5,395,5,395,4,396,4,396,4,396,4,396,4,396,4,396,4,396,4,396,4,396,4,396,4,396,4,396,4,396,4,396,4,396,4,396,4,396,4,396,5,395,6],"-4_18":[275,9,391,10,390,10,390,10,390,11,389,12,388,13,387,18,382,22,378,26,374,26,3,1,370,32,368,32,368,33,367,35,365,35,365,36,364,35,365,35,365,35,365,35,365,36,364,36,364,37,363,38,362,38,362,37,363,37,363,37,363,37,363,37,363,1,3,32,364,1,2,33,365,34,365,35,365,35,365,35,365,34,366,34,366,34,366,33,367,33,367,32,368,31,369,29,371,28,372,27,373,27,373,27,373,27,373,28,372,28,372,28,372,27,373,27,373,27,373,27,373,26,374,26,374,26,374,25,375,24,376,24,376,23,377,23,377,23,377,23,377,23,377,23,377,23,377,24,376,24,376,25,375,25,375,25,100425,14,386,15,385,15,385,16,384,15,385,15,385,15,385,15,385,15,385,15,385,14,386,14,386,12,388,11,389,11,389,12,388,12,3,3,382,20,380,20,380,20,380,21,379,22,1,2,375,27,373,27,373,27,373,27,373,27,373,28,372,12,2,14,372,10,5,13,372,10,5,12,373,1,7,2,13,1,376,2,398,1,399,1,399,1,5938,35,364,36,363,37,363,37,363,37,366,34,366,34,366,33,356,2,7,2,1,32,355,7,2,36,353,47,352,48,352,26,1,20,352,48,352,36,1,10,353,38,2,7,352,42,2,4,352,45,355,45,355,44,356,36,1,5,358,35,3,4,358,34,5,2,363,30,371,29],"-4_19":[254,28,372,26,374,25,375,25,375,25,375,23,376,24,369,31,369,30,369,29,366,34,366,34,366,33,367,32,368,32,368,31,369,31,369,30,370,29,368,1,1,30,365,34,364,36,364,36,364,35,364,34],"-2_1":[48183,2,398,2,398,4,396,4,1,1,394,6],"2_18":[97178,1,399,1,399,1,399,2,398,4,397,4,396,8,392,10,393,9,394,6,397,4,397,3,397,3,396,3,396,4,397,3,397,3,397,2,398,2,398,2,398,2,398,2,398,2,398,2,344,3,34,4,1,1,7,1,1,5,342,5,27,2,3,7,6,8,342,7,8,5,2,3,2,2,2,13,5,4,2,3,343,5,1,2,4,7,1,8,1,10,1,2,6,8,344,42,8,6,345,1,1,37,1,1,4,2,3,5,345,39,5,3,3,4,344,44,2,3,2,4,344,56,39683,4],"2_20":[104924,1,397,3,396,4,396,4,396,4,395,5,395,5,395,5,395,5,394,6,394,6,394,6,394,6,393,7,393,7,393,7,393,7,393,7,393,7,393,7,393,7,393,7,394,6,394,6,395,5,396,4,396,4,397,3,399,1,399,1],"3_18":[46930,3,396,4,394,6,393,6,392,8,392,7,393,5,395,3,396,2,399,1,399,1,398,2,398,2,398,2,398,2,398,2,398,2,398,2,398,2,398,2,398,2,398,2,398,2,398,2,398,2,398,2,398,2],"4_18":[36474,1,399,1,399,1,398,2,397,3,396,4,396,4,396,4,396,4,397,3,398,2,398,2,399,1,399,1,399,1,399,1],"5_18":[133500,2,398,2,397,3,397,4,395,6,394,6,394,5,394,10,389,11,388,13,387,16,384,18,381,19,381,21,380,22,378,23,377,24,377,6,2,17,375,6,2,19,374,4,2,10,1,11,372,5,1,10,2,10,371,6,2,9,7,5,371,6,2,9,11,1,370,7,2,9,11,1,371,6,2,10,3,1,377,7,2,14,378,6,4,15,375,7,3,17,374,7,2,19,371,8,1,20,371,29,371,29,356,2,13,29,355,5,9,1,1,29,354,7,3,1,3,32,352,48,350,50,350,50,350,50,350,50,350,50,350,50],"6_18":[47230,1,398,5,395,3,393,2,3,2,3,1,389,2,4,14,380,2,4,18,376,2,4,18],"7_18":[52225,1,399,4,396,4,396,4,3198,1,5,2,390,3,1,7,389,12,388,12,388,7,2,3,388,5,4,3,388,5,2,5,388,11,389,10,390,9,391,4,2,1,393,4,2,1,393,4,396,5,395,5,395,6,394,6,394,7,393,7,393,8,392,10,390,10,390,10,390,11,389,11,389,11,389,13,387,13,387,13,387,14,386,14,386,14,386,14,386,13,46537,1,399,4,396,6,394,6,394,6,394,7,393,7,393,7,393,7,393,7,393,7,393,7,393,7,393,6,394,6,394,6,394,1,1,3,397,1],"8_16":[135523,2,398,2,398,2,398,2,398,2,398,2,398,2,398,2,398,2,398,2,398,2,390,3,4,3,391,9,392,8,393,7,393,7,395,5,397,3,397,3,399,1],"8_17":[47624,1,398,2,398,2,399,1],"8_18":[90019,17,385,15,390,3,3,6,395,4,38680,4],"9_18":[10075,16,384,16,384,16,384,17,383,16,384,7,1,8,384,5,4,6,385,4,6,5,395,3,399,1,399,1],"11_16":[144203,2,398,3,397,3,397,3,398,2,398,2,398,2,396,5,395,5,394,6,393,7,370,2,1,2,17,8,370,5,17,8,369,6,16,9,368,7,15,9,768,1,396,4,396,4,396,4,396,4,396,4,395,5,393,7,394,6,395,5,396,4,397,3,397,3,399,1,399,1,1595,3,398,3,395,6,394,6,393,7,393,7],"11_17":[170,5,396,4,397,3,398,2,1999,1,395,1,3,1,395,1,2,2,394,2,1,3,394,6,394,6,393,7,393,7,390,10,390,10,384,1,4,11,383,2,3,12,383,17,383,17,383,17,383,17,383,17],"15_29":[33925,2,398,4,396,5,395,7,393,10,390,11,389,13,387,13,387,13,387,13,387,13,387,12,388,13,387,13,387,2,4,6,388,2,5,4,389,1,6,4,397,3,397,2,3190,3,397,3,397,4,396,5,395,6,394,5,395,2,3571,12,388,12,388,10,391,8,392,8,393,7,393,8,393,7,394,7,394,7,393,7,394,4,396,3,397,1],"15_30":[81635,1,1,4,393,9,391,9,391,9,383,1,6,10,382,2,7,9,382,2,7,10,381,2,8,6,15,1,368,3,7,9,5,1,1,1,4,2,367,4,6,9,5,3,5,2,366,4,6,10,4,3,5,2,366,4,6,10,5,2,4,4,365,4,6,9,7,2,4,3,365,2,9,8,5,6,1,5,364,2,9,8,5,13,363,2,9,8,2,16,363,2,9,25,364,36,364,6,1,29,364,6,1,28,365,11,1,22,366,33,6,1,360,32,6,6,356,32,6,6,356,31,8,5,356,32,8,4,356,35,6,5,354,46,354,45,355,45,355,44,356,42,358,39,361,30,3,4,363,27,6,2,365,27,373,27,373,27,373,27,373,27,373,27,373,27,373,27,373,27,373,27,373,27,12,3,358,27,11,5,357,28,10,6,356,28,10,6,356,28,10,6,356,28,8,7,357,28,7,7,358,28,7,6,359,28,7,6,359,28,7,8,357,29,4,10,357,29,1,13,357,43,357,40,360,37,363,36,364,35,365,34,366,32,368,30,370,28,372,27,373,26,374,26,374,26,374,26],"17_27":[130225,22,378,15,385,6,8,1,385,6,394,5,395,6,394,5,395,5,395,5,395,5,395,4,396,4,396,4,396,3,397,3],"21_25":[70181,18,384,13,389,9,392,8,394,6,395,6,395,6,395,5,397,3]};

/** One 16 km file of the 40 m land cover as a list of 1 sea, 0 other water, -1 land. 255 is no data, far off the coast. The bit is only right for water. */
export function readLand(u8, gx, gz) {
  const n = LN, out = new Int8Array(n * n).fill(-1), bits = u8.length > 8 + n * n ? 8 + n * n : 0;
  for (let k = 0; k < n * n; k++) { const c = u8[8 + k]; if (c === 13 || c === 255) out[k] = bits && u8[bits + (k >> 3)] & (1 << (k & 7)) ? 1 : 0; }
  const runs = INLETS[gx + '_' + gz];
  if (runs) for (let i = 0, k = 0; i < runs.length; i += 2) {
    k += runs[i];
    const end = k + runs[i + 1];
    for (; k < end; k++) if (u8[8 + k] === 13) out[k] = 1;
  }
  return out;
}

// Bilinear sampling of one channel of the packed sea texture. The near
// sea mask (10 m) and the flat itself (20 m) are on different grids.
function sample(data, offset, s, t) {
  const next = offset + N * 4;
  return ((data[offset] * (1 - s) + data[offset + 4] * s) * (1 - t)
        + (data[next] * (1 - s) + data[next + 4] * s) * t) / 255;
}

function seaShare(data, a, b, offset) {
  const i = floor(a), j = floor(b);
  return sample(data, offset + (j * N + i) * 4 + 3, a - i, b - j);
}

// Like seaAt() in terrain.0.glsl, transition to the wide map at the edge.
// The flat fades out well inside the wide map, so its samples are in bounds.
function marine(data, u, x, z, a, b) {
  const close = seaShare(data, a, b, 0);
  const edge = max(abs(a - 255.5), abs(b - 255.5));
  if (edge <= 225) return close;
  const far = seaShare(data, (x - u[4]) * u[6], (z - u[5]) * u[6], N * N * 4);
  return close + (far - close) * step(225, 250, edge);
}

// Use the same footprint for a walker's footing and tide warning,
// including the narrow band where the wide water map takes over.
function flatEdge(d, u, x, z, a, b) {
  const edge = max(abs(a - 127.5), abs(b - 127.5));
  return edge >= 124 || marine(d, u, x, z, a * 2, b * 2) <= .001 ? Infinity : edge;
}

/** Flat channels for walkers and mudflat animals. The flat quarter stores an
 * estimated slope everywhere, even in rivers where the shader rejects it. */
export function sampleFlat(d, u, x, z) {
  const a = (x - u[0]) * u[2] * .5, b = (z - u[1]) * u[2] * .5;
  const e = flatEdge(d, u, x, z, a, b);
  if (e === Infinity) return null;
  const i = floor(a), j = floor(b), s = a - i, t = b - j;
  const o = ((N + j) * N + M + i) * 4;
  return [sample(d, o, s, t), sample(d, o + 1, s, t), sample(d, o + 2, s, t),
    sample(d, o + 3, s, t) * (1 - step(112, 124, e))];
}

export function createSea({ THREE, json }) {
  const G = () => globalThis.__game, U = globalThis.__koopSea, files = new Map();
  const placeholder = U?.tSea?.value, half = M / 2 * WIDE + 100;
  let atlasTiles;
  // Older streamers expose only the raw pairs. Do not build a second catalogue.
  function scanCover(gx, gz) {
    for (let i = 0; i < atlasTiles.length; i += 2) {
      if (atlasTiles[i] === gx && atlasTiles[i + 1] === gz) return true;
    }
    return false;
  }
  function unbind() {
    stats.on = false;
    if (!tex) return;
    if (U.tSea.value === tex) {
      U.uSea.value[3] = 0;
      U.tSea.value = placeholder;
    }
    // A ski slope temporarily holds the previous sampler to restore on departure.
    U.slopes?.replaceHeld?.(tex, placeholder);
  }
  function off() {
    unbind();
    tex?.dispose();
    tex = null;
  }
  let pending, dead = false, X = 1e9, Z = 1e9, seen = 0, next = 0, tex = null;
  let flats = createTidalFlats({ json });
  const stats = { maps: 0, ms: 0, on: false, tide: flats.stats };
  function cancel() {
    pending?.controller.abort();
    pending?.steps?.return();
    pending = null;
    files.clear();
    // A second coastal destination can reuse the same texture allocation.
    unbind();
  }
  async function file(gx, gz, hasCover, signal) {
    if (!hasCover(gx, gz)) return null;
    const k = gx + '_' + gz;
    if (!files.has(k)) {
      const url = new URL(`korea/lc_${k}.bin`, document.baseURI);
      files.set(k, fetch(url, { signal }).then(async r => {
        if (!r.ok || signal.aborted) return;
        const bytes = await r.arrayBuffer();
        if (signal.aborted) return;
        const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
        const raw = await new Response(stream).arrayBuffer();
        if (!signal.aborted) return readLand(new Uint8Array(raw), gx, gz);
      }).catch(() => undefined).then(tile => {
        // A late failure must not evict a fresh request for the same tile.
        if (!tile && !signal.aborted) files.delete(k);
        return tile;
      }));
    }
    return files.get(k);
  }
  async function make(job, hasCover) {
    const { x, z, controller: { signal } } = job;
    const g = G(), kr = g.streamer.korea;
    const L = new Map(), jobs = [];
    for (let gz = floor((z - half) / LC); gz <= floor((z + half) / LC); gz++) for (let gx = floor((x - half) / LC); gx <= floor((x + half) / LC); gx++) {
      const key = gx * 4096 + gz;
      jobs.push(file(gx, gz, hasCover, signal).then(t => L.set(key, t)));
    }
    if (jobs.length) await Promise.all(jobs);
    if (signal.aborted) return false;
    // Keep overlapping files for the return journey. Drop distant files.
    for (const k of files.keys()) { const [a, b] = k.split('_'); if (!L.has(a * 4096 + +b)) files.delete(k); }
    if ([...L.values()].includes(undefined)) return false;
    let lk = NaN, lt = null;
    const land = (a, b) => {
      const gx = floor(a / LC), gz = floor(b / LC), k = gx * 4096 + gz; if (k !== lk) { lk = k; lt = L.get(k); }
      // Without a file there is no land in the 16 km, or it lies beyond the map: ask the 2 km grid.
      return lt ? lt[floor((b - gz * LC) / 40) * LN + floor((a - gx * LC) / 40)] : kr.macroCoverAt(a, b) === 3 ? 1 : -1;
    };
    const st = g.streamer, drawn = (a, b) => st.hasTerrainAt(a, b) ? g.coverAt(a, b) : -1;
    const local = kr.north?.seaMap?.(x, z, drawn, land);
    // The previous texture can stay on screen for several frames. Never
    // change its water level or forecast until the replacement is ready.
    const candidate = createTidalFlats({ json });
    const place = await candidate.settle(g.manifest.origin, x, z, signal);
    if (signal.aborted) return false;
    const steps = job.steps = seaMap(x, z, local?.cover || drawn, local?.land || land, undefined, place);
    const r = await (globalThis.__koopWork ? globalThis.__koopWork.run(steps) : (() => { let s; do s = steps.next(); while (!s.done); return s.value; })());
    if (signal.aborted) { spent(r?.data); return false; }
    const u = U.uSea.value;
    if (!r) { off(); return true; }
    if (!tex) { tex = new THREE.DataTexture(r.data, N, N + M); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false; } else { tex.image.data.set(r.data); spent(r.data); }
    tex.needsUpdate = true; U.tSea.value = tex;
    const o = g.manifest.origin, t = seaTone(o.lat - z / o.kz, o.lon + x / o.kx);
    flats = candidate;
    stats.tide = flats.stats;
    u.set([...r.box, ...r.wide, t.wave, ...t.deep, t.bed, ...t.fade, t.milk, ...flats.now(g)]); stats.on = true; stats.maps++;
    return true;
  }
  return {
    stats,
    /** Distance to shore in metres, 0 on land and rivers, null off the map.
     * A walker on a tidal flat also sees the water between cell centres. */
    at(x, z, onFlat = false) {
      const u = U?.uSea.value; if (!tex || !stats.on) return null;
      const d = tex.image.data, i = round((x - u[0]) / CELL), j = round((z - u[1]) / CELL);
      const near = i >= 0 && j >= 0 && i < N && j < N;
      if (near) {
        const o = (j * N + i) * 4;
        if (d[o + 3] === 0) {
          // A foot can be on the tidal side of a 10 m sample that rounds
          // to a river. Farm sites still need the whole centre in the sea.
          if (!onFlat || u[19] < .5 ||
              flatEdge(d, u, x, z, (x - u[0]) * u[2] * .5, (z - u[1]) * u[2] * .5) === Infinity) return 0;
        }
        if (d[o] < 250) return max(0, d[o] / 2 - 24);
      }
      // A saturated 10 m sample is already at least 100 m out. The 128 m
      // grid can extend that range, but may sample a river across a bank.
      const a = round((x - u[4]) / WIDE), b = round((z - u[5]) / WIDE);
      if (a < 0 || b < 0 || a >= M || b >= M) return near ? 100 : null;
      const o = ((N + b) * N + a) * 4;
      if (d[o + 3] === 0) return near ? 100 : 0;
      return max(d[o] * 10, 100);
    },
    /** The flat at a point as the ground shader reads it, between the cells: [0 at the shore to 1 at the lowest water, mud, creeks, a flat at all], or null */
    flat(x, z) {
      const u = U?.uSea.value; if (!tex || !stats.on || u[19] < .5) return null;
      return sampleFlat(tex.image.data, u, x, z);
    },
    next: () => stats.on ? flats.next(G()) : null,
    tick(x, z) {
      const st = G()?.streamer, now = performance.now();
      if (dead || !U) return;
      // A warp beyond the wide map must not wait for a previous coast's
      // fetch, frame queue or cooldown. Ordinary travel still shares tiles.
      const far = (pending || tex || now < next) &&
        max(abs(x - (pending?.x ?? X)), abs(z - (pending?.z ?? Z))) > half;
      if (far) {
        cancel();
        X = x; Z = z; seen = null; next = 0;
      }
      if (stats.on) U.uSea.value.set(flats.now(G()), 16);
      if (pending || now < next) return;
      // Tiles come and go all the time in fast flight. The map reaches 2.5 km, so there it follows the place alone.
      if (!far && globalThis.__koopRush && hypot(x - X, z - Z) < 1500) return;
      const at = st?.korea?.atlas?.lcTiles;
      if (!at || !st.hasTerrainAt) {
        if (far) off();
        return;
      }
      if (at !== atlasTiles) {
        atlasTiles = at;
        seen = null;
      }
      const hasCover = st.korea.hasCoverTile || scanCover;
      // No terrain change can introduce a sea in a certified inland window.
      // Check its tiles before the 625 local samples. Missing tiles and local
      // overrides still need the full scan, even without player movement.
      if (!st.korea.north?.seaMap && inlandWindow(x, z, half, hasCover)) {
        if (files.size) files.clear();
        off();
        if (seen !== null || hypot(x - X, z - Z) >= 700) {
          X = x; Z = z; seen = null;
          next = now + 1500;
        }
        stats.ms = performance.now() - now;
        return;
      }
      // Built again after 700 m, and when the ground tiles around have come or changed: the land cover at 625 fixed places tells.
      let sig = 7; for (let j = -12; j <= 12; j++) for (let i = -12; i <= 12; i++) { const a = (round(x / 700) * 3.5 + i) * 200, b = (round(z / 700) * 3.5 + j) * 200; sig = (sig * 31 + (st.hasTerrainAt(a, b) ? G().coverAt(a, b) + 1 : 0)) | 0; }
      if (sig === seen && hypot(x - X, z - Z) < 700) return;
      const job = pending = { x, z, controller: new AbortController() };
      make(job, hasCover).then(ok => {
        if (pending !== job) return;
        pending = null;
        if (ok) { X = x; Z = z; seen = sig; }
        else if (!stats.on) off();
        stats.ms = performance.now() - now;
        next = performance.now() + (ok ? 1500 : 4000);
      }, e => {
        if (pending !== job) return;
        pending = null;
        if (!stats.on) off();
        console.warn('[sea]', e);
        next = performance.now() + 2e4;
      });
    },
    dispose() { dead = true; cancel(); off(); atlasTiles = null; },
  };
}
