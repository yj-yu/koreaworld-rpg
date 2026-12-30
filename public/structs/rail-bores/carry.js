// The part of a track in a tunnel that trains are given: all of it when both ends meet a drawn track, else as far as the
// other tracks around the player reach. A train starts at the far end of its run, and would start kilometres away.
const { hypot } = Math;

// line: [x, z, y] points, from and to: whether that end meets a drawn track, r: metres around (x, z)
export function carried(line, x, z, r, from, to) {
  if (from && to) return line;
  const inside = p => hypot(p[0] - x, p[1] - z) < r;
  // the stretch around the player, or the one that starts at the end that is drawn
  let a = -1, b = -1, best = Infinity;
  if (from) a = 0; else if (to) b = line.length - 1;
  else line.forEach((p, i) => { const d = hypot(p[0] - x, p[1] - z); if (d < best) { best = d; a = b = i; } });
  if (!from && !to && best > r) return null;
  if (!to) { if (b < a) b = a; while (b < line.length - 1 && (inside(line[b + 1]) || b === a)) b++; }
  if (!from) { if (a < 0) a = b; while (a > 0 && (inside(line[a - 1]) || a === b)) a--; }
  return b > a ? line.slice(a, b + 1) : null;
}

// Metres from the middle of the tube: is the player in it?
export function beside(P, x, z) {
  let best = Infinity;
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], dx = P[i][0] - a[0], dz = P[i][1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, hypot(x - a[0] - dx * t, z - a[1] - dz * t));
  }
  return best;
}
