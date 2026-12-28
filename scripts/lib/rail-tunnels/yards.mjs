// Yards and stations have loose ends too: sidings that stop, tracks cut by a road above them. They face each other just
// like two mouths do. What tells them apart: no railway runs on the ground over a tunnel, and a mouth stands alone.
const { hypot, ceil, floor, max } = Math;
const CELL = 40, BESIDE = 14, LEAVE = 30, CROWD = 110;
const k = (x, z) => floor(x / CELL) + ',' + floor(z / CELL);

export function surfaceIndex(tracks) {
  const cells = new Map();
  for (const P of tracks) for (let i = 1; i < P.length; i++) {
    const [a, b] = [P[i - 1], P[i]], n = max(1, ceil(hypot(b[0] - a[0], b[1] - a[1]) / 10));
    for (let j = 0; j <= n; j++) { const q = [a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n], c = k(...q); (cells.get(c) || cells.set(c, []).get(c)).push(q); }
  }
  // r at most CELL: only the squares next door are read
  return (x, z, r = BESIDE) => {
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of cells.get(k(x + i * CELL, z + j * CELL)) || []) if (hypot(q[0] - x, q[1] - z) < r) return true;
    return false;
  };
}

// Share of a line, away from its ends, that has a track on the ground beside it.
export function overlaid(P, onGround) {
  let all = 0, hit = 0;
  const [a, b] = [P[0], P.at(-1)];
  for (let i = 1; i < P.length; i++) {
    const n = max(1, ceil(hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) / 10));
    for (let j = 0; j < n; j++) {
      const x = P[i - 1][0] + (P[i][0] - P[i - 1][0]) * j / n, z = P[i - 1][1] + (P[i][1] - P[i - 1][1]) * j / n;
      if (Math.min(hypot(x - a[0], z - a[1]), hypot(x - b[0], z - b[1])) < LEAVE) continue;
      all++; if (onGround(x, z)) hit++;
    }
  }
  return all ? hit / all : 0;
}

// Other mouths close by that look the same way or back: two single bores are common, three are a yard.
export const crowded = (m, mouths) => mouths.filter(q => q !== m && hypot(q.x - m.x, q.z - m.z) < CROWD && Math.abs(q.ux * m.ux + q.uz * m.uz) > .8).length > 2;
