// Colour of the cycle paths and walks of the Hangang parks (used by road-structs.js in the tile builder). Most of these cycle paths are plain grey
//   asphalt. Only some stretches are red, and some carry red bands across; the walk beside them is red-brown paving in a few parks.
// Where: read by eye off satellite pictures and road views of 2025 and 2026, about 5 m either way, never stored. Tones are estimates.
// Each line: a stretch as x, z, x, z, ... in metres. Paths are matched by place, so they may move a few metres when the map is made again.
export const RED = [
  [6749.5, 3557.1, 6792.0, 3571.9],
  [7294.1, 3858.6, 7317.3, 3874.2],
  [7321.5, 3877.0, 7342.3, 3890.9],
  [7346.4, 3893.6, 7386.7, 3917.8],
  [7398.2, 3923.9, 7406.3, 3927.8],
  [7426.8, 3938.3, 7442.7, 3946.7],
  [7454.2, 3952.8, 7476.0, 3965.0],
  [7503.8, 3980.8, 7523.6, 3992.6],
  [7530.5, 3996.6, 7564.2, 4016.3],
  [7594.4, 4033.8, 7615.7, 4046.9],
  [7619.9, 4049.7, 7634.6, 4063.2],
  [8804.4, 4390.1, 8849.1, 4394.9],
  [8874.0, 4397.2, 8889.0, 4398.5],
  [8923.9, 4401.2, 8948.8, 4402.8],
  [8963.8, 4403.7, 8988.8, 4404.7],
  [9028.7, 4405.4, 9083.7, 4404.3],
  [12088.9, 626.5, 12100.7, 604.5, 12174.3, 500.8, 12224.1, 427.0, 12300.4, 329, 12405.6, 203.4, 12464.2, 144.7, 12594.9, 18.3],
  [-5807.3, 3590.9, -5794.8, 3587.5],
  [14148.9, -81.4, 14164.4, -84.9, 14223.0, -86.3, 14271.1, -84.9, 14299.3, -82.1, 14337.6, -72.7, 14376.4, -66.1, 14625.6, -43.2],
  [-12370.0, -507.9, -12372.1, -526.7],
  [-12416.8, -636.1, -12427.7, -662.6, -12428.1, -667.9],
  [12578.6, 2112.2, 12597.7, 2045.9],
  [12430.2, 2554.1, 12461.1, 2466.4],
  [12519.4, 2259.6, 12510.0, 2261.1, 12501.3, 2264.8, 12494.1, 2270.7, 12488.1, 2279.2, 12485.1, 2290.2, 12485.1, 2298.6, 12487.1, 2306.0, 12496.1, 2313.3, 12499.9, 2313.4, 12503.7, 2309.4, 12499.4, 2297.6, 12500.1, 2289.8, 12502.5, 2283.9, 12507.7, 2279.1, 12521.2, 2273.3, 12523.3, 2269.6, 12522.3, 2261.7],
  [12509.5, 2339.3, 12531.8, 2268.7],
];
export const BANDS = [
  [-1889.9, 4863.0, -1862.5, 4882.4, -1844.2, 4900.7, -1816.6, 4913.1, -1768.5, 4927.8],
  [-6598.8, 3166.5, -6564.5, 3192.5],
  [8045.6, 5287.5, 8054.3, 5272.3, 8067.8, 5256.7, 8087.0, 5239.4, 8109.6, 5225.9, 8133.5, 5219.5, 8149.2, 5217.6, 8185.0, 5219.5, 8200.2, 5218.3, 8251.3, 5203.8, 8269.8, 5201.1],
];
export const WALKS = [
  [12567.2, 2151.6, 12697, 1700.9, 12729.2, 1593.9, 12729.0, 1589.9],
  [12750.0, 1508.0, 12770.9, 1446.8, 12814.3, 1351.9],
  [12900.0, 1194.9, 12932.3, 1103.1, 12955.5, 1042.2, 12982.6, 977, 13011.8, 914.8, 13053.4, 838.4, 13125.4, 721.8, 13177.8, 643.8, 13194.0, 615.2, 13199.2, 601.1, 13201.1, 569.9, 13215.3, 520.8, 13221.0, 509.5, 13233.3, 494.0, 13252.7, 476, 13264.6, 467.1, 13304.8, 443.0, 13331.4, 431.0],
  [-5699.0, 3544.3, -5644.0, 3520.0, -5611.4, 3510.3, -5579.0, 3504.6, -5512.7, 3499.8, -5483.1, 3503.6, -5463.7, 3509.2, -5433.8, 3525.5, -5406.0, 3537.8, -5362.5, 3549.0, -5315.2, 3550.4, -5266.6, 3563.0, -5233.4, 3575.7, -5201.9, 3585.2, -5160.0, 3592.7, -5081.9, 3601.0, -5054.9, 3608.3, -5025.6, 3621.0],
  [-1850.9, 4894.0, -1844.2, 4900.7, -1816.6, 4913.1, -1775.3, 4925.3, -1705.5, 4951.1, -1687.1, 4963.0, -1656.7, 5003.7, -1644.4, 5012.5, -1637.8, 5026.5, -1613.7, 5043.1, -1579.1, 5061.8, -1532.9, 5083.0],
  [6822.1, 3579.2, 6896.4, 3603.8, 6950.9, 3625.3, 7153.3, 3759.8],
  [-6543.0, 3208.8, -6494.5, 3244.1, -6470.4, 3267.0, -6403.7, 3322.0, -6359.7, 3350.4, -6312.8, 3386.1, -6257.2, 3442.3],
  [-12428.9, -727.9, -12428.6, -839.8, -12450.5, -867.7, -12453.1, -886.5, -12452.6, -922.9, -12471.9, -987.3],
  [12338.6, 2716.8, 12352.0, 2702.3, 12368.5, 2678.2, 12399.3, 2625.5],
];
const GREY = [.268, .259, .247], BANDED = [.255, .259, .282], // the shader lays red bands over this one: more blue than red
  BRICK = [.69, .2, .135], PAVER = [.5, .245, .17];
const { hypot, max, min, abs } = Math;
const lines = L => L.map(v => { const P = []; for (let i = 0; i < v.length; i += 2) P.push([v[i], v[i + 1]]); return { P, x0: min(...P.map(p => p[0])), x1: max(...P.map(p => p[0])), z0: min(...P.map(p => p[1])), z1: max(...P.map(p => p[1])) }; });
const KINDS = [[lines(RED), 1], [lines(BANDS), 2]], BESIDE = lines(WALKS);
/** Is (x, z) within r metres of the stretch, and not past either end? -> the direction there, or null */
function on({ P, x0, x1, z0, z1 }, x, z, r) {
  if (x < x0 - r || x > x1 + r || z < z0 - r || z > z1 + r) return null;
  let best = null, bd = r;
  for (let i = 0; i + 1 < P.length; i++) {
    const [ax, az] = P[i], dx = P[i + 1][0] - ax, dz = P[i + 1][1] - az, l = hypot(dx, dz) || 1, t = ((x - ax) * dx + (z - az) * dz) / l, s = max(0, min(l, t)), d = hypot(x - ax - dx / l * s, z - az - dz / l * s);
    if (d < bd) { bd = d; best = i === 0 && t < 0 || i === P.length - 2 && t > l ? null : [dx / l, dz / l]; }
  }
  return best;
}
const near = (Z, P, r) => Z.filter(s => P.some(([x, z], i) => { const q = P[i + 1] || P[i]; return max(x, q[0]) > s.x0 - r && min(x, q[0]) < s.x1 + r && max(z, q[1]) > s.z0 - r && min(z, q[1]) < s.z1 + r; }));
/** Cut P where the answer of kind(x, z, dx, dz) changes: [{ P, k }, ...], the pieces join end to end */
function split(P, kind) {
  const out = []; let run = [P[0]], k = null, arc = P.arc || 0;
  for (let i = 0; i + 1 < P.length; i++) {
    const a = P[i], b = P[i + 1], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, u = (b[0] - a[0]) / l, v = (b[1] - a[1]) / l, n = max(1, Math.round(l)), at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], K = t => kind(...at(t), u, v);
    for (let j = 0; j < n; j++) {
      const q = K((j + .5) / n); k ??= q; if (q === k) continue;
      const c = at(j / n); if (j) run.push(c);
      if (run.length > 1) out.push({ P: run, k });
      run = [j ? [...c] : a]; k = q;
    }
    run.push(b);
  }
  if (run.length > 1) out.push({ P: run, k });
  for (const o of out) { o.P.arc = arc; for (let i = 1; i < o.P.length; i++) arc += hypot(o.P[i][0] - o.P[i - 1][0], o.P[i][1] - o.P[i - 1][1]); }
  return out;
}
/** A cycle path of width w as pieces for the ribbon of the tile builder, each with its colour and mark (road.1.1.glsl): .25 over that of a footpath,
    over .4 without the centre line */
export function cyclePieces(P, w, dy) {
  const mark = w < 2.5 ? .42 : .25 + w / 50, Z = KINDS.map(([L, k]) => [near(L, P, 5), k]).filter(q => q[0].length);
  const dress = (p, k) => Object.assign(p, { p: [[GREY, BRICK, BANDED][k], mark] });
  if (!Z.length || P.length < 2 || dy?.[0] != null) return [dress(P, 0)];
  return split(P, (x, z) => Z.find(([L]) => L.some(s => on(s, x, z, 5)))?.[1] || 0).map(o => dress(o.P, o.k));
}
/** A walk that runs along one of the paved stretches, as pieces; null where there is none */
export function walkPieces(P, w) {
  const Z = P.length > 1 ? near(BESIDE, P, 14) : []; if (!Z.length) return null;
  const out = split(P, (x, z, u, v) => Z.some(s => { const d = on(s, x, z, 14); return d && abs(d[0] * u + d[1] * v) > .94; }) ? 1 : 0);
  return out.some(o => o.k) ? out.map(o => o.k ? Object.assign(o.P, { p: [PAVER, w / 50] }) : o.P) : null;
}
