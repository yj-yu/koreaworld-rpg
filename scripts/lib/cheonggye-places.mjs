// Where the stepping stones and the stairs from the street stand along the Cheonggyecheon: distances in metres from the plaza head.
// The number of stairs follows the real restored reach (42 stairs in 5.84 km); the exact places are estimated.
// Written into public/data/cheonggyecheon.json by scripts/build-cheonggyecheon.mjs, read by src/cheonggyecheon.js.
export const SILL = 125, RISE = .16, GO = .3, LANDING = 1.5;
// walls that carry tile murals [from, to, side: -1 north, 0 both]: no stairs in front of them (ART in public/props-ext/cheonggye-stream.js)
export const TILED = [[395, 589, -1], [2691, 2751, -1], [2796, 2816, -1], [4164, 4216, 0]];

// d: the channel data. Returns rows [s] and stairs [s of the landing, side (1 left, -1 right), steps, height of the street]
export function places(d) {
  const S = d.s, N = S.length, st = d.step, r2 = v => Math.round(v * 100) / 100;
  const street = (i, sg) => d.edge ? S[i][4] + d.edge[i][sg > 0 ? 0 : 4] / 100 : S[i][4];
  const clear = (s, pad) => !(d.cross || []).some(([a, b]) => s > a - pad && s < b + pad);
  const dir = i => { const a = S[Math.max(0, i - 1)], b = S[Math.min(N - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; };
  // steps would fan out in a bend, so they stand only where the wall runs straight
  const bends = (i, j) => { for (let k = i; k < j; k++) { const [a, b] = dir(k), [c, e] = dir(k + 1); if (Math.abs(a * e - b * c) * Math.max(S[k][2], S[k][3]) > .45) return true; } return false; };
  const rows = [], stairs = [];
  for (let k = 1; k * 190 < (N - 8) * st; k++) { const s = k * 190 + 40 * Math.sin(k * 2.4); if (s > SILL + 40 && clear(s, 9)) rows.push(r2(s)); }
  // about one stair every 140 m, on alternate sides
  for (let k = 0; k * 139 + SILL + 75 < (N - 8) * st; k++) for (const shift of [0, 14, -14, 28, -28, 42]) {
    const sg = k & 1 ? 1 : -1, a = SILL + 75 + k * 139 + shift, i = Math.round(a / st), top = street(i, sg);
    const n = Math.round((top - S[i][4] + d.depth - .4) / RISE), e = a + LANDING + n * GO;
    if (n < 8 || n > 50 || e > (N - 3) * st || !clear((a + e) / 2, (e - a) / 2 + 2) || rows.some(r => r > a - 3 && r < e + 3) || TILED.some(([p, q, g]) => g !== -sg && e > p && a < q) || bends(i, Math.ceil(e / st))) continue;
    stairs.push([a, sg, n, r2(top)]); break;
  }
  return { rows, stairs };
}
