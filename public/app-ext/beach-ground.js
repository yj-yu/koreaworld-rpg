// Ground of sand beaches outside Seoul (korea-stream.js buildTerrain, full tiles with map data). The public elevation is a 30 m radar
// surface: hotels and pines behind a beach lift the sand and the promenade into dunes 5 to 25 m high (Haeundae, 2026-12-24).
// A map beach (OSM natural=beach or sand beside the sea) gets an estimated profile instead: from the water up at about 1:15 to 1:25 to a
// flat back edge of at most CREST m (less on a narrow beach), then level ground that may climb only gently for some 150 m inland and
// is free again by REACH m. Real hills keep their height: the ground opened over 180 m (broad features only) above HILL m lifts the limit,
// and where woods cover the ground around (a cape like Dongbaek, too narrow for that window) the elevation itself counts instead.
// Estimate, not surveyed. Everything is taken on the global 10 m grid with a MARGIN m border, so both tiles of a seam get the same cells.
export const CREST = 4, REACH = 300, MARGIN = 420, WIDE = 100, HILL = 14, FRONT = 3, THIN = 25, BARE = 110;
const { min, max, hypot, floor } = Math;
// limit above the back edge (or above FRONT m, the least a sea front street stands at) of the sand, d metres inland
export const rise = d => .3 + .012 * d + 1.2 * (d / 100) ** 3 + (d > 200 ? 60 * ((d - 200) / 100) ** 2 : 0);
// Nearest marked cell of an N x N grid (two-pass vector propagation): index per cell, -1 where there is none
export function nearest(N, mark) {
  // offsets to the nearest marked cell so far, FAR where none is known
  const FAR = 9999, n = N * N, A = new Int16Array(n), B = new Int16Array(n).fill(FAR), S = new Int32Array(n);
  for (let q = 0; q < n; q++) if (mark[q]) B[q] = 0;
  const pass = (q, p, da, db) => {
    if (B[p] === FAR) return;
    const a = A[p] + da, b = B[p] + db, c = A[q], d = B[q];
    if (d === FAR || a * a + b * b < c * c + d * d) { A[q] = a; B[q] = b; }
  };
  for (let j = 0; j < N; j++) {
    const o = j * N;
    if (j) for (let i = 0; i < N; i++) { const q = o + i; if (B[q] === 0 && A[q] === 0) continue; pass(q, q - N, 0, -1); if (i) pass(q, q - N - 1, -1, -1); if (i < N - 1) pass(q, q - N + 1, 1, -1); }
    for (let i = 1; i < N; i++) pass(o + i, o + i - 1, -1, 0);
    for (let i = N - 2; i >= 0; i--) pass(o + i, o + i + 1, 1, 0);
  }
  for (let j = N - 1; j >= 0; j--) {
    const o = j * N;
    if (j < N - 1) for (let i = 0; i < N; i++) { const q = o + i; if (B[q] === 0 && A[q] === 0) continue; pass(q, q + N, 0, 1); if (i) pass(q, q + N - 1, -1, 1); if (i < N - 1) pass(q, q + N + 1, 1, 1); }
    for (let i = 1; i < N; i++) pass(o + i, o + i - 1, -1, 0);
    for (let i = N - 2; i >= 0; i--) pass(o + i, o + i + 1, 1, 0);
  }
  for (let q = 0; q < n; q++) S[q] = B[q] === FAR ? -1 : q + A[q] + B[q] * N;
  return S;
}
// Height of the sand s metres from the water on a beach w metres wide
export function sandHeight(s, w) {
  const back = min(CREST, .6 + w / 17), t = min(1, s / min(w, WIDE));
  return back * t ** .9;
}
/** mvts: map tiles covering the tile and MARGIN around it. open(i, j): ground opened over 180 m at a cell, or null without elevation. wood(x, z): baked woods. ground(x, z): baked land cover class (12 bare, 14 sea).
 *  outlines: beaches the map tiles leave out (shore-edits.js), dry: a sand bar where the map has sea.
 *  Changes heights, and the cover of wet sand, in place. Returns the number of cells changed. */
export async function beachGround({ n, cell, x0, z0, heights, cover, inlandW, mvts, open, wood, ground, scanInside, ringRow, brk, outlines = [] }) {
  const m = MARGIN / cell, N = n + 2 * m, X = x0 - MARGIN, Z = z0 - MARGIN, X1 = X + (N - 1) * cell, Z1 = Z + (N - 1) * cell;
  const over = o => o.x1 >= X && o.x0 <= X1 && o.z1 >= Z && o.z0 <= Z1;
  const sand = new Uint8Array(N * N), sea = new Uint8Array(N * N), works = new Uint8Array(N * N);
  let any = false;
  for (const v of mvts) for (const w of v.w) {
    if (!w.sea || !over(w)) continue;
    for (let j = max(0, Math.ceil((w.z0 - Z) / cell)), j1 = min(N - 1, floor((w.z1 - Z) / cell)); j <= j1; j++) {
      const z = Z + j * cell, o = ringRow(w.o, z), h = ringRow(w.h, z);
      for (let i = max(0, Math.ceil((w.x0 - X) / cell)), i1 = min(N - 1, floor((w.x1 - X) / cell)); i <= i1; i++) { const x = X + i * cell; if (o(x) && !h(x)) { sea[j * N + i] = 1; any = true; } }
    }
    await brk();
  }
  if (!any) return 0;
  const gap = (q, s) => s < 0 ? 1e4 : hypot(q % N - s % N, floor(q / N) - floor(s / N)) * cell;
  const own = outlines.filter(over), bar = new Uint8Array(N * N);
  for (const o of own) if (o.dry) scanInside(o, o.pts, X, Z, N, cell, q => { if (sea[q]) { sea[q] = 0; bar[q] = 1; } });
  const toSea = nearest(N, sea);
  await brk();
  for (const v of [...mvts, { z: own }]) for (const z of v.z) if ((z.zk === 8 || z.zk === 6) && over(z)) scanInside(z, z.pts, X, Z, N, cell, z.zk === 8 ? q => { sand[q] = 1; } : q => { works[q] = 1; });
  // Many beaches have no outline on the map (Hyeopjae): bare ground beside the sea in the satellite land cover counts, except in ports and works
  for (let q = 0; q < N * N; q++) if (!sand[q] && !sea[q] && !works[q] && gap(q, toSea[q]) <= BARE && ground(X + q % N * cell, Z + floor(q / N) * cell) === 12) sand[q] = 1;
  if (!sand.includes(1)) return 0;
  await brk();
  // dry sand of a beach: not under the sea outline, and within REACH of it (a bunker or a building site further in is not a beach)
  const land = new Uint8Array(N * N);
  for (let q = 0; q < N * N; q++) { if (sand[q] && (sea[q] || gap(q, toSea[q]) > REACH)) sand[q] = 0; land[q] = !sand[q] && !sea[q]; }
  // The strip the satellite saw under water but the map puts on the land side of its coast line is the wet foot of the beach (Hyeopjae)
  const beside = q => { for (let b = -6; b <= 6; b++) for (let a = -6; a <= 6; a++) if (a * a + b * b <= 36) { const p = q + b * N + a; if (p >= 0 && p < N * N && sand[p] === 1) return true; } return false; };
  for (let q = 0; q < N * N; q++) if (land[q] && gap(q, toSea[q]) <= 60 && ground(X + q % N * cell, Z + floor(q / N) * cell) === 14 && beside(q)) { sand[q] = 2; land[q] = 0; }
  await brk();
  // slivers under THIN m between water and pavement are the foot of a wall, not a beach
  const toLand = nearest(N, land);
  for (let q = 0; q < N * N; q++) if (sand[q] && gap(q, toSea[q]) + gap(q, toLand[q]) < THIN) { sand[q] = 0; land[q] = 1; }
  await brk();
  const toSand = nearest(N, sand);
  await brk();
  const Y = new Float32Array(N * N);
  for (let q = 0; q < N * N; q++) if (sand[q]) { const s = gap(q, toSea[q]) - cell * .4; Y[q] = sandHeight(s, s + gap(q, toLand[q]) - cell * .5); }
  // back edge heights, evened along the beach (its width changes from cell to cell)
  const E = Y.slice();
  for (let j = 2; j < N - 2; j++) for (let i = 2; i < N - 2; i++) { const q = j * N + i; if (!sand[q]) continue; let a = 0, c = 0; for (let b = -2; b <= 2; b++) for (let d = -2; d <= 2; d++) { const p = q + b * N + d; if (!land[p]) { a += Y[p]; c++; } } E[q] = a / c; }
  await brk();
  // the ground behind follows the back edge of its nearest sand, evened over 70 m: the nearest beach can change from one cell to the next
  const F = new Float32Array(N * N), T = new Float32Array(N * N);
  for (let q = 0; q < N * N; q++) F[q] = toSand[q] < 0 ? 0 : E[toSand[q]];
  for (const [A, B, st] of [[F, T, 1], [T, F, N]]) for (let l = 0; l < N; l++) { const o = st === 1 ? l * N : l; for (let k = 3; k < N - 3; k++) { let v = 0; for (let d = -3; d <= 3; d++) v += A[o + (k + d) * st]; B[o + k * st] = v / 7; } }
  await brk();
  const inRing = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
  const outlined = (x, z) => own.some(o => inRing(o.pts, x, z));
  let changed = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const q = j * n + i, p = (j + m) * N + i + m, s = toSand[p]; if (s < 0 || cover[q] === 3 && !bar[p] || inlandW[q]) continue;
    const h = heights[q], d = gap(p, s); let y;
    if (sand[p]) {
      if (cover[q] === 1 || cover[q] === 2 || bar[p] || cover[q] !== 8 && own.length && outlined(x0 + i * cell, z0 + j * cell)) cover[q] = 8;
      // far from the water a dune field may stand above the crest
      const far = gap(p, toSea[p]) - WIDE;
      y = far > 0 ? max(E[p], min(h, E[p] + far * .06)) : E[p];
    } else {
      if (d > REACH || sea[p]) continue;
      const e = F[p], top = max(FRONT, e) + rise(d);
      y = max(h, e - d / 30);
      if (y > top && open && h > HILL) {
        let w = 0; for (let b = -60; b <= 60; b += 10) for (let a = -60; a <= 60; a += 10) if (wood(x0 + i * cell + a, z0 + j * cell + b)) w++;
        const o = open(i, j), k = min(1, max(0, w / 169 - .3) / .5);
        y = min(y, top + max(0, o + max(0, h - o) * k - HILL) * 2.5);
      } else y = min(y, top);
    }
    if (y !== h) { heights[q] = y; changed++; }
  }
  return changed;
}
