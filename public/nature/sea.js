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
export function* shoreline(wet, n) {
  const px = new Float32Array(n * n).fill(1e6), pz = new Float32Array(n * n).fill(1e6), near = new Int32Array(n * n).fill(-1);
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
    for (let dry = 0; r < 9000 && dry < 2; r += sizeAt(r)) dry = wetAt(x + dx * r, z + dz * r) ? 0 : dry + 1;
    k += step(1200, 6000, r);
  }
  return step(.9, 4.2, k);
}

// The picture for the player at (px, pz). cover(x, z): land cover of a loaded ground tile, or -1. land(x, z): 1 sea, 0 other water, -1 land.
// place(x, z): how far the flats of a place reach, or null for a coast without them.
export function* seaMap(px, pz, cover, land, data, place = null) {
  const X = (round(px / CELL) - N / 2) * CELL, Z = (round(pz / CELL) - N / 2) * CELL, WX = (round(px / WIDE) - M / 2) * WIDE, WZ = (round(pz / WIDE) - M / 2) * WIDE;
  const wide = new Float32Array(M * M);
  let any = 0;
  for (let j = 0; j < M; j++) {
    const z = WZ + j * WIDE;
    for (let i = 0; i < M; i++) {
      // Four subcell samples without allocating a list of offsets per cell.
      const x = WX + i * WIDE;
      const k = (land(x - 32, z - 32) === 1) + (land(x + 32, z - 32) === 1)
              + (land(x - 32, z + 32) === 1) + (land(x + 32, z + 32) === 1);
      wide[j * M + i] = k / 4;
      any += k;
    }
    if ((j & 15) === 15) yield;
  }
  if (!any) { spent(wide); return null; }
  const sea = new Uint8Array(N * N), wet = new Float32Array(N * N), kind = new Uint8Array(N * N);
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const q = j * N + i, x = X + i * CELL, z = Z + j * CELL, c = cover(x, z), l = land(x, z);
      kind[q] = c < 0 ? 1 : c; wet[q] = (c < 0 ? l >= 0 : c === 3) ? 1 : 0;
      // Drawn water is sea when the 40 m map has sea there or right beside it, so piers and coarse coasts do not cut holes.
      sea[q] = wet[q] && (l === 1 || l < 0 && (land(x + 50, z) === 1 || land(x - 50, z) === 1 || land(x, z + 50) === 1 || land(x, z - 50) === 1)) ? 1 : 0;
    }
    if ((j & 15) === 15) yield;
  }
  // The rest of the water is sea where it touches sea through up to 150 m of water: narrow places the 40 m map calls land.
  for (let k = 0; k < 15; k++) {
    const add = [];
    for (let q = N; q < N * N - N; q++) if (wet[q] && !sea[q] && (sea[q - 1] || sea[q + 1] || sea[q - N] || sea[q + N]) && land(X + q % N * CELL, Z + floor(q / N) * CELL) !== 0) add.push(q);
    if (!add.length) break;
    for (const q of add) sea[q] = 1;
    yield;
  }
  yield* soften(wet, N, 2);
  const { dist, near } = yield* shoreline(wet, N);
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
    // Long runs on the same shore can hit the cache all the way across
    // the map. Bound the slice by pixels as well as by newly sampled spots.
    if (n > 600 || (q & 8191) === 8191) { n = 0; yield; }
  }
  // Sea or river is decided on the water side of the shore and carried a few cells inland for the run-up.
  // No more shore types are sampled. Reuse the two byte grids for this binary flood fill.
  const open = kind, was = sea;
  for (let q = 0; q < N * N; q++) open[q] = wet[q] >= .5 || near[q] < 0 ? sea[q] : 0;
  spent(near);
  for (let k = 0; k < 4; k++) {
    was.set(open);
    for (let q = N + 1; q < N * N - N - 1; q++) {
      if (wet[q] < .5 && !was[q]) open[q] = max(was[q - 1], was[q + 1], was[q - N], was[q + N]);
      if ((q & 32767) === 32767) yield;
    }
    yield;
  }
  spent(wet, was);
  yield* soften(surge, N, 3);
  yield* soften(sand, N, 3);
  // Off the shore the bed follows the coast of some 400 m around, not the one clump of trees or the pier that happens to be nearest:
  // the mean over the water, on cells of 80 m.
  const B = N / 8, sum = new Float32Array(B * B), num = new Float32Array(B * B);
  for (let q = 0; q < N * N; q++) if (dist[q] > 0 && dist[q] < 60) { const b = (q / N >> 3) * B + (q % N >> 3); sum[b] += sand[q]; num[b]++; }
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
    data[o] = clamp(round((dist[q] * CELL + 24) * 2), 0, 255); data[o + 1] = clamp(surge[q], 0, 1) * 255; data[o + 2] = clamp(sand[q], 0, 1) * 255; data[o + 3] = open[q] * 255;
    if ((q & 16383) === 16383) yield;
  }
  spent(surge, open, sum, num);
  yield;
  const flat = wide.slice();
  yield* soften(wide, M, 1);
  const far = yield* shoreline(wide, M);
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
    const q = j * M + i, o = ((N + j) * N + i) * 4, d = far.dist[q] * WIDE;
    data[o] = clamp(round(d / 10), 0, 255); data[o + 1] = 255; data[o + 2] = 0;
    // Any sea within a cell makes the cell sea: the ground there is drawn as land by its own colour.
    data[o + 3] = flat[q] || d > -200 ? 255 : 0;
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

/** One 16 km file of the 40 m land cover as a list of 1 sea, 0 other water, -1 land. 255 is no data, far off the coast. The bit is only right for water. */
export function readLand(u8) {
  const n = LN, out = new Int8Array(n * n).fill(-1), bits = u8.length > 8 + n * n ? 8 + n * n : 0;
  for (let k = 0; k < n * n; k++) { const c = u8[8 + k]; if (c === 13 || c === 255) out[k] = bits && u8[bits + (k >> 3)] & (1 << (k & 7)) ? 1 : 0; }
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

/** Flat channels for walkers and mudflat animals. The flat quarter stores an
 * estimated slope everywhere, even in rivers where the shader rejects it. */
export function sampleFlat(d, u, x, z) {
  const a = (x - u[0]) * u[2] * .5, b = (z - u[1]) * u[2] * .5;
  const e = max(abs(a - 127.5), abs(b - 127.5));
  if (e >= 124 || marine(d, u, x, z, a * 2, b * 2) <= .001) return null;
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
  const flats = createTidalFlats({ json }), stats = { maps: 0, ms: 0, on: false, tide: flats.stats };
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
        if (!signal.aborted) return readLand(new Uint8Array(raw));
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
    const place = await flats.settle(g.manifest.origin, x, z, signal);
    if (signal.aborted) return false;
    const steps = job.steps = seaMap(x, z, local?.cover || drawn, local?.land || land, undefined, place);
    const r = await (globalThis.__koopWork ? globalThis.__koopWork.run(steps) : (() => { let s; do s = steps.next(); while (!s.done); return s.value; })());
    if (signal.aborted) { spent(r?.data); return false; }
    const u = U.uSea.value;
    if (!r) { off(); return true; }
    if (!tex) { tex = new THREE.DataTexture(r.data, N, N + M); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false; } else { tex.image.data.set(r.data); spent(r.data); }
    tex.needsUpdate = true; U.tSea.value = tex;
    const o = g.manifest.origin, t = seaTone(o.lat - z / o.kz, o.lon + x / o.kx);
    u.set([...r.box, ...r.wide, t.wave, ...t.deep, t.bed, ...t.fade, t.milk, ...flats.now(g)]); stats.on = true; stats.maps++;
    return true;
  }
  return {
    stats,
    /** Metres from a point of the open sea to the shore, 0 on land and on rivers, or null where no map reaches */
    at(x, z) {
      const u = U?.uSea.value; if (!tex || !stats.on) return null;
      const d = tex.image.data, i = round((x - u[0]) / CELL), j = round((z - u[1]) / CELL);
      if (i >= 0 && j >= 0 && i < N && j < N) { const o = (j * N + i) * 4; if (d[o + 3] < 128) return 0; if (d[o] < 250) return max(0, d[o] / 2 - 24); }
      const a = round((x - u[4]) / WIDE), b = round((z - u[5]) / WIDE); if (a < 0 || b < 0 || a >= M || b >= M) return null;
      const o = ((N + b) * N + a) * 4; return d[o + 3] < 128 ? 0 : max(d[o] * 10, 100);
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
