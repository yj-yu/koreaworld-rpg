// Sections every few metres along a road side, made into short runs of straight lines.
const { abs, max, min, round } = Math;

const GAP = 20, SHORT = 12, ABSENT = 40, TOL = .15; // metres
const median = a => a.slice().sort((x, y) => x - y)[a.length >> 1];

// rows: [{ s, sec }] with sec from section.mjs; other: the sections of the opposite side at the same places.
// Gives runs of nodes [s, w, at, track]. A run of zero width: the road is surveyed there and has no pavement on this side.
export function profile(rows, other, length) {
  const R = rows.map(({ s, sec }) => ({ s, sec: sec || null, unclear: sec === false }));
  steady(R); fill(R);
  const runs = [];
  for (const [i, j] of stretches(R, r => r.sec)) {
    const a = R[i], b = R[j];
    if (b.s - a.s < SHORT) continue;
    const nodes = R.slice(i, j + 1).map(r => [r.s, r.sec.w, r.sec.at, r.sec.track]);
    // The first and last rows of a road stand at junctions, where the survey turns into the side street.
    if (a.s <= SHORT) nodes[0] = [0, ...nodes[0].slice(1)];
    if (length - b.s <= SHORT) nodes[nodes.length - 1] = [length, ...nodes.at(-1).slice(1)];
    tidyTrack(nodes);
    runs.push(simplify(nodes));
  }
  for (const [i, j] of stretches(R, (r, k) => !r.sec && !r.unclear && other[k])) {
    if (R[j].s - R[i].s >= ABSENT) runs.push([[round(R[i].s), 0, 0, 0], [round(R[j].s), 0, 0, 0]]);
  }
  return runs.sort((a, b) => a[0][0] - b[0][0]);
}

export function* stretches(R, on) {
  for (let i = 0; i < R.length; i++) if (on(R[i], i)) { let j = i; while (j + 1 < R.length && on(R[j + 1], j + 1)) j++; yield [i, j]; i = j; }
}

// Median of five: the corner of one block must not widen the whole street.
function steady(R) {
  const was = R.map(r => r.sec);
  R.forEach((r, i) => {
    if (!r.sec) return;
    const near = was.slice(max(0, i - 2), i + 3).filter(Boolean), T = near.filter(q => q.track);
    const track = T.length * 2 > near.length;
    r.sec = { w: median(near.map(q => q.w)), at: track ? median(T.map(q => q.at)) : 0, track: track ? median(T.map(q => q.track)) : 0 };
    if (r.sec.at + r.sec.track > r.sec.w) r.sec.at = max(0, r.sec.w - (r.sec.track = min(r.sec.track, r.sec.w)));
  });
}

// Driveways and bus bays interrupt the outlines for a few metres.
function fill(R) {
  for (const [i, j] of [...stretches(R, r => !r.sec)]) {
    const a = R[i - 1], b = R[j + 1];
    if (!a?.sec || !b?.sec || b.s - a.s > GAP) continue;
    for (let k = i; k <= j; k++) {
      const t = (R[k].s - a.s) / (b.s - a.s), mix = q => a.sec[q] + (b.sec[q] - a.sec[q]) * t, on = a.sec.track && b.sec.track;
      R[k].sec = { w: mix('w'), at: on ? mix('at') : 0, track: on ? mix('track') : 0 };
    }
  }
}

function tidyTrack(nodes) {
  const R = nodes.map(n => ({ n }));
  for (const [i, j] of [...stretches(R, r => !r.n[3])]) {
    const a = nodes[i - 1], b = nodes[j + 1];
    if (!a || !b || b[0] - a[0] > GAP) continue;
    for (let k = i; k <= j; k++) { const t = (nodes[k][0] - a[0]) / (b[0] - a[0]); nodes[k][2] = a[2] + (b[2] - a[2]) * t; nodes[k][3] = max(0, min(a[3] + (b[3] - a[3]) * t, nodes[k][1] - nodes[k][2])); }
  }
  for (const [i, j] of [...stretches(R, r => r.n[3])]) if (nodes[j][0] - nodes[i][0] < SHORT) for (let k = i; k <= j; k++) nodes[k][2] = nodes[k][3] = 0;
}

// Fewest nodes that keep every value within TOL. A track starts and ends at a node.
export function simplify(N, tol = TOL) {
  const keep = new Set([0, N.length - 1]);
  for (let i = 1; i < N.length; i++) if (!N[i][3] !== !N[i - 1][3]) { keep.add(i - 1); keep.add(i); }
  const split = (a, b) => {
    let worst = tol, at = 0;
    for (let i = a + 1; i < b; i++) {
      const t = (N[i][0] - N[a][0]) / (N[b][0] - N[a][0] || 1);
      for (let q = 1; q < 4; q++) { const e = abs(N[a][q] + (N[b][q] - N[a][q]) * t - N[i][q]); if (e > worst) { worst = e; at = i; } }
    }
    if (at) { keep.add(at); split(a, at); split(at, b); }
  };
  const fixed = [...keep].sort((a, b) => a - b);
  for (let i = 1; i < fixed.length; i++) split(fixed[i - 1], fixed[i]);
  return [...keep].sort((a, b) => a - b).map(i => [round(N[i][0]), ...N[i].slice(1).map(v => round(v * 10) / 10)]).filter((n, i, all) => !i || n[0] > all[i - 1][0]);
}
