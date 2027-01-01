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
  let best = ON * ON, alignment = 0, out = null;
  for (let i = 1; i < P.length; i++) {
    const [ax, az] = P[i - 1], dx = P[i][0] - ax, dz = P[i][1] - az, l = S[i] - S[i - 1]; if (l < .01) continue;
    if (x < min(ax, P[i][0]) - ON || x > max(ax, P[i][0]) + ON ||
        z < min(az, P[i][1]) - ON || z > max(az, P[i][1]) + ON) continue;
    const t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (l * l)));
    const d = (x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2, dot = (dx * ux + dz * uz) / l;
    // A doubled-back approach can touch the same vertex on opposite
    // bearings. Round-off at the endpoint must not swap the two sidewalks.
    const angle = abs(dot);
    if (angle <= .8 || d >= ON * ON) continue;
    if (d < best - 1e-12 || (abs(d - best) <= 1e-12 && angle > alignment)) {
      best = d;
      alignment = angle;
      out = [S[i - 1] + l * t, dot < 0 ? -1 : 1];
    }
  }
  return out;
}

export const sameWidth = (road, w) => abs(road.w - w) < SAME_W;

// At a shared endpoint a collinear neighbour can be a perfect match
// for the first row alone. Prefer a survey that follows the drawn street
// at both ends. Curves and roads cut back by the builder need not have
// identical points. Keep all candidates for rows outside that survey.
export function sameLine(a, b, direction) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const q = b[direction > 0 ? i : b.length - 1 - i];
    if (a[i][0] !== q[0] || a[i][1] !== q[1]) return false;
  }
  return true;
}

export function candidates(roads, w, P) {
  const near = roads.filter(q => sameWidth(q, w));
  if (near.length < 2 || P.length < 2) return near;
  const a = P[0], b = P[1], d = P[P.length - 1], c = P[P.length - 2];
  const x = b[0] - a[0], z = b[1] - a[1], u = d[0] - c[0], v = d[1] - c[1];
  const len = hypot(x, z), end = hypot(u, v);
  if (!len || !end) return near;
  let pick = -1, complete = false;
  for (let i = 0; i < near.length; i++) {
    const q = near[i], start = along(q, a[0], a[1], x / len, z / len);
    if (!start) continue;
    const last = along(q, d[0], d[1], u / end, v / end);
    if (!last || last[1] !== start[1] || (last[0] - start[0]) * start[1] < 1) continue;
    // Overlapping fragments may both cover this stretch. A complete
    // surveyed line within the source's 0.1 m precision wins that tie.
    if (pick < 0) pick = i;
    if (q.S[q.S.length - 1] - abs(last[0] - start[0]) <= .1) {
      // Parallel carriageways sometimes have the same endpoints and width.
      // Prefer the matching bend sequence over an earlier endpoint match.
      if (sameLine(P, q.P, start[1])) { pick = i; break; }
      if (!complete) { pick = i; complete = true; }
    }
  }
  if (pick > 0) {
    const preferred = near[pick];
    for (let i = pick; i > 0; i--) near[i] = near[i - 1];
    near[0] = preferred;
  }
  return near;
}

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
