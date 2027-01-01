// The last metres of track before a mouth. The terrain of the game is a 30 m survey without the cutting that leads to a
// real mouth, so the track climbed the hillside. Here it keeps to a railway grade and the ground is cut down to it.
const { hypot, max, min } = Math;
export const RUN = 120, GRADE = .02, SHALLOW = .45;
const DEEPEST = 26, UNDER_ROAD = 4.6; // a road stays where it is: over the cutting as a bridge, or the cutting ends before it

// One track. Q from chain.js, bed(x, z) the bed of a track on the ground there (null without terrain), lead: metres of Q
// that lie inside the tube. Returns [x, z, y, bed, state, metres] from the mouth outward, or null.
export function profile(Q, bed, lead = 0) {
  let first = 0;
  while (first + 2 < Q.length && Q[first][3] < lead - .3) first++;
  const G = Q.slice(first).map(q => [q[0], q[1], 0, bed(q[0], q[1]), q[2], q[3]]);
  let n = G.findIndex(g => g[3] == null); if (n < 0) n = G.length;
  for (let guard = 0; guard < 6 && n > 1; guard++) {
    const y0 = G[n - 1][3], span = G[n - 1][5] - G[0][5] || 1, deck = max(-GRADE, min(GRADE, (G[0][3] - y0) / span));
    G[n - 1][2] = y0;
    for (let i = n - 2; i >= 0; i--) {
      const l = G[i + 1][5] - G[i][5], prev = G[i + 1][2];
      G[i][2] = G[i][4] === 1 ? prev + deck * l : max(G[i][3] - DEEPEST, min(G[i][3], prev + GRADE * l));
    }
    const road = G.findIndex((g, i) => i < n - 1 && g[4] === 2 && g[3] - g[2] > .3 && g[3] - g[2] < UNDER_ROAD);
    if (road < 0) return G.slice(0, n);
    n = road + 1;
  }
  return null;
}

// All tracks of a mouth go in at one height, the lowest. The others are eased down to it on the way.
export function agree(profiles) {
  const all = profiles.filter(Boolean); if (!all.length) return null;
  const level = min(...all.map(G => G[0][2]));
  for (const G of all) { const off = G[0][2] - level, span = G.at(-1)[5] - G[0][5] || 1; for (const g of G) g[2] -= off * (1 - (g[5] - G[0][5]) / span); }
  return level;
}

export function levelAlong(G, d) {
  let i = 1; while (i < G.length - 1 && G[i][5] < d) i++;
  const a = G[i - 1], b = G[i], f = max(0, min(1, (d - a[5]) / (b[5] - a[5] || 1)));
  return a[2] + (b[2] - a[2]) * f;
}

// Puts a drawn piece on its profile. S: [x, z, y, state, metres along the piece, ...], state 1 on a bridge, 2 on a road,
// 3 not drawn. part: where the piece lies on the chain. side(x, z): ground, for the slopes of the ballast.
const EASE = 20;
export function applyProfile(S, part, G, ground) {
  const from = G[0][5], to = G.at(-1)[5], N = S.length;
  for (let i = 0; i < N; i++) {
    const s = S[i], d = part.from + (part.back ? part.length - s[4] : s[4]);
    if (d > to) continue;
    if (d < from - .3) { s[2] = G[0][2]; s[3] = 3; continue; }
    const y = levelAlong(G, d), f = min(1, (to - d) / EASE), g = ground(s[0], s[1]);
    s[2] += (y - s[2]) * f;
    if (g == null) continue;
    if (s[3] === 1 && g > s[2] - 1.2 || s[3] === 2 && g - s[2] > 1) {
      s[3] = 0;
      const a = S[max(0, i - 1)], b = S[min(N - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l * 2.3, nz = -(b[0] - a[0]) / l * 2.3;
      s[6] = ground(s[0] - nx, s[1] - nz) ?? g; s[7] = ground(s[0] + nx, s[1] + nz) ?? g;
    }
  }
}

// The middle of a cutting between the outer tracks: [x, z, y] from the mouth outward, as far as it is worth digging.
export function cuttingOf(profiles) {
  const lines = profiles.filter(Boolean), a = lines[0], b = lines.at(-1);
  if (!a || a[0][3] - a[0][2] < SHALLOW) return null;
  const mid = [];
  for (const p of a) {
    let q = b[0], best = Infinity;
    for (const r of b) { const d = hypot(r[0] - p[0], r[1] - p[1]); if (d < best) { best = d; q = r; } }
    // one floor serves both tracks: not where one of them is a bridge already, or runs at another height
    if (mid.length && (max(p[3] - p[2], q[3] - q[2]) < SHALLOW || min(p[3] - p[2], q[3] - q[2]) < -.5 || Math.abs(p[2] - q[2]) > .6) || p[5] - a[0][5] > RUN) break;
    const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
    if (!mid.length || hypot(m[0] - mid.at(-1)[0], m[1] - mid.at(-1)[1]) > .5) mid.push(m);
  }
  return mid.length > 2 ? mid : null;
}
