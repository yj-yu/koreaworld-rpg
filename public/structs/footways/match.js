// Which surveyed road a drawn line runs along. The page cuts roads at junctions and at tunnels before it builds them, so the
// line is found by place, width and direction, never by number.
const { abs, hypot, max, min } = Math;
const ON = .6, SAME_W = .15;

export function prepare({ w, P, sides }) {
  const S = [0]; let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  P.forEach(([x, z], i) => { if (i) S.push(S[i - 1] + hypot(x - P[i - 1][0], z - P[i - 1][1])); x0 = min(x0, x); x1 = max(x1, x); z0 = min(z0, z); z1 = max(z1, z); });
  return { w, P, S, sides, box: [x0 - ON, z0 - ON, x1 + ON, z1 + ON] };
}

// Metres along the surveyed road and its direction beside (ux, uz) there: [s, 1 or -1], or null when it does not run here.
export function along({ P, S, box }, x, z, ux, uz) {
  if (x < box[0] || z < box[1] || x > box[2] || z > box[3]) return null;
  let best = ON, out = null;
  for (let i = 1; i < P.length; i++) {
    const [ax, az] = P[i - 1], dx = P[i][0] - ax, dz = P[i][1] - az, l = S[i] - S[i - 1]; if (l < .01) continue;
    const t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (l * l))), d = hypot(x - ax - dx * t, z - az - dz * t), dot = (dx * ux + dz * uz) / l;
    if (d < best && abs(dot) > .8) { best = d; out = [S[i - 1] + l * t, dot < 0 ? -1 : 1]; }
  }
  return out;
}

export const sameWidth = (road, w) => abs(road.w - w) < SAME_W;

// The survey of one side at s: [width, start of the track, its width]. Width 0: no pavement. null: not measured.
export function sideAt(runs, s) {
  for (const run of runs) {
    if (s < run[0][0] - .5 || s > run.at(-1)[0] + .5) continue;
    let i = 1; while (i < run.length - 1 && run[i][0] < s) i++;
    const a = run[i - 1], b = run[i], t = max(0, min(1, (s - a[0]) / (b[0] - a[0] || 1)));
    // Where the track begins or ends only one node has it. It keeps its place and tapers.
    const from = a[3] ? a[2] : b[2], to = b[3] ? b[2] : a[2];
    return [a[1] + (b[1] - a[1]) * t, from + (to - from) * t, a[3] + (b[3] - a[3]) * t];
  }
  return null;
}
