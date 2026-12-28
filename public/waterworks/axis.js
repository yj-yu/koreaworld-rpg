// The crest line of a dam or weir as a ruler: s metres along it from its first end, d metres downstream (negative: into the reservoir).
// Whoever walks along it with s has the water flowing to the right, so downstream is right and the left bank of the river lies at the far end.
const { sin, cos, hypot, atan2, PI, max, min } = Math;
const RAD = PI / 180;

/** Points of a straight, mapped or arched crest, relative to its middle */
function outline({ len, to, line, type }, [mx, mz]) {
  if (line) return line.map(([x, z]) => [x - mx, z - mz]);
  const u = [sin(to * RAD), -cos(to * RAD)];
  const down = [cos(to * RAD), sin(to * RAD)];
  if (type !== 'arch') return [-len / 2, len / 2].map(s => [u[0] * s, u[1] * s]);
  // an arch dam bends into the reservoir. ESTIMATED: a rise of an eighth of its length
  const rise = len / 8;
  const N = 10;
  return Array.from({ length: N + 1 }, (_, i) => {
    const t = i / N * 2 - 1;
    const d = -rise * (1 - t * t) + rise * .5;
    return [u[0] * t * len / 2 + down[0] * d, u[1] * t * len / 2 + down[1] * d];
  });
}

export function createAxis(work, xz) {
  const mid = xz(...work.at);
  const P = outline(work, mid);
  const at = [0];
  for (let i = 1; i < P.length; i++) at.push(at[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const L = at.at(-1);
  const heading = P.slice(1).map((p, i) => atan2(p[0] - P[i][0], P[i][1] - p[1])); // compass, in radians
  const piece = s => { let i = 0; while (i < heading.length - 1 && s > at[i + 1]) i++; return i; };
  /** heading at s. It turns evenly from the middle of one straight piece to the middle of the next */
  function course(s) {
    const i = piece(s);
    const half = (at[i] + at[i + 1]) / 2;
    const j = s < half ? max(0, i - 1) : min(heading.length - 1, i + 1);
    if (i === j) return heading[i];
    const other = (at[j] + at[j + 1]) / 2;
    return heading[i] + (heading[j] - heading[i]) * (s - half) / (other - half);
  }
  /** place relative to the middle of the crest */
  function local(s, d = 0) {
    const i = piece(s);
    const t = s - at[i];
    const a = course(s);
    return [P[i][0] + sin(heading[i]) * t + cos(a) * d, P[i][1] - cos(heading[i]) * t + sin(a) * d];
  }
  return {
    L,
    mid,
    course,
    local,
    world(s, d = 0) { const p = local(s, d); return [p[0] + mid[0], p[1] + mid[1]]; },
    /** turn of a piece whose +x runs along the crest and whose +z looks downstream (public/nature/kit.js) */
    yaw: s => PI / 2 - course(s),
    /** s and d of a place in the world, on the nearest straight piece */
    find(x, z) {
      let best = null;
      for (let i = 0; i < heading.length; i++) {
        const dx = x - mid[0] - P[i][0];
        const dz = z - mid[1] - P[i][1];
        const a = heading[i];
        const t = max(i ? 0 : -1e9, min(i < heading.length - 1 ? at[i + 1] - at[i] : 1e9, dx * sin(a) - dz * cos(a)));
        const far = hypot(dx - sin(a) * t, dz + cos(a) * t);
        if (!best || far < best.far) best = { s: at[i] + t, d: dx * cos(a) + dz * sin(a), far };
      }
      return best;
    },
  };
}
