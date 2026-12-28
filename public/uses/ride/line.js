// The baked pieces of a track put together again to one way, and places along it. Pure.
//   A piece (public/grounds/rides/format.js) brings the point before its first and after its last one, which belong to its neighbours: only its inner points are its own,
//   and the last of them is the first one of the piece that follows.
const { hypot, floor, max, min } = Math;
const key = p => Math.round(p.x * 4) + ',' + Math.round(p.z * 4);

/** Pieces of one kind in the order in which they follow each other: [[piece ...] ...] */
export function chain(pieces) {
  const starts = new Map(pieces.map(s => [key(s.points[1]), s]));
  const after = s => {
    const n = starts.get(key(s.points.at(-2)));
    return n === s ? undefined : n;
  };
  const followed = new Set(pieces.map(after).filter(Boolean));
  const used = new Set();
  const out = [];
  const follow = s => {
    const run = [];
    for (; s && !used.has(s); s = after(s)) {
      used.add(s);
      run.push(s);
    }
    if (run.length) out.push(run);
  };
  pieces.filter(s => !followed.has(s)).forEach(follow);
  // what is left are rings: they start at the piece with the lift behind the station, or at the first one
  const first = s => s.drive !== undefined && !s.drive && pieces.some(p => p.drive === 2 && after(p) === s);
  [...pieces].sort((a, b) => first(b) - first(a)).forEach(follow);
  return out;
}

/** All points of a run, those that two pieces share only once: { points, drive (of the piece each point belongs to), closed } */
export function joined(run) {
  const points = [];
  const drive = [];
  for (const s of run) {
    s.points.slice(points.length ? 2 : 1, -1).forEach(p => {
      points.push(p);
      drive.push(s.drive || 0);
    });
  }
  const closed = points.length > 2 && key(points[0]) === key(points.at(-1));
  return { points, drive, closed, before: run[0].points[0], behind: run.at(-1).points.at(-1) };
}

/** Lengths along points [x, y, z]: at(s) -> { i, t } the piece between two points and the share of it */
export function measure(P) {
  const S = [0];
  for (let i = 1; i < P.length; i++) S.push(S[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]));
  const total = S.at(-1);
  return {
    S, total,
    at(s) {
      const d = max(0, min(total, s));
      let [a, b] = [0, S.length - 1];
      while (b - a > 1) {
        const m = floor((a + b) / 2);
        if (S[m] <= d) a = m;
        else b = m;
      }
      return { i: a, t: S[b] > S[a] ? (d - S[a]) / (S[b] - S[a]) : 0 };
    },
  };
}
