// Worker side: the painted area of a zone as part of the road mesh of its chunk. It is laid like a ribbon just above the
// roads and before the pavement is fitted to the ground, so it bends with them. Where no road is drawn between two
// carriageways it brings its own asphalt: the strokes are a pattern of the road material (detail 8: red 1 yellow, green room to the edge, blue 1 the tone of these roads).
const { cos, sin, hypot, min, max } = Math;
export const LIFT = .024, LINE = .15; // over the highest road, and the width of the border line (both estimated)
const WHITE = [.67, .66, .62], YELLOW = [.70, .44, .03], OPEN = 99;

export function insideZone(zones, x, z, pad = 0) {
  for (const { P, box } of zones) {
    if (x < box[0] - pad || x > box[2] + pad || z < box[1] - pad || z > box[3] + pad) continue;
    let c = false, near = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const [ax, az] = P[j], [bx, bz] = P[i];
      if ((bz > z) !== (az > z) && x < (ax - bx) * (z - bz) / (az - bz) + bx) c = !c;
      if (pad) { const dx = bx - ax, dz = bz - az, t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); near ||= hypot(x - ax - dx * t, z - az - dz * t) < pad; }
    }
    if (c || near) return true;
  }
  return false;
}

// Ear clipping. A zone has a few dozen corners at most. Points in order, positive area.
export function triangles(P) {
  const left = P.map((_, i) => i), out = [], turn = (a, b, c) => (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0]);
  while (left.length > 3) {
    let best = -1, wide = -Infinity;
    for (let i = 0; i < left.length; i++) {
      const a = left.at(i - 1), b = left[i], c = left[(i + 1) % left.length], area = turn(a, b, c);
      if (area <= 0) { if (area > -1e-9 && best < 0) best = i; continue; }
      if (left.some(k => k !== a && k !== b && k !== c && turn(a, b, k) >= 0 && turn(b, c, k) >= 0 && turn(c, a, k) >= 0)) continue;
      // The roundest ear keeps slivers out, which would show the folds of the ground.
      const l = max(hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]), hypot(P[b][0] - P[c][0], P[b][1] - P[c][1]), hypot(P[c][0] - P[a][0], P[c][1] - P[a][1])), q = area / (l * l);
      if (q > wide) { wide = q; best = i; }
    }
    if (best < 0) return null;
    const a = left.at(best - 1), b = left[best], c = left[(best + 1) % left.length];
    if (turn(a, b, c) > 1e-9) out.push(a, b, c);
    left.splice(best, 1);
  }
  if (turn(...left) > 1e-9) out.push(...left);
  return out;
}

// Inner side of the border line: each corner on its bisector, no further than three widths.
export function border(P, w = LINE) {
  return P.map((b, i) => {
    const a = P.at(i - 1), c = P[(i + 1) % P.length], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, m = hypot(c[0] - b[0], c[1] - b[1]) || 1;
    const nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, mx = -(c[1] - b[1]) / m, mz = (c[0] - b[0]) / m, k = 1 + nx * mx + nz * mz, s = w / max(k, .34);
    return [b[0] + (nx + mx) * s, b[1] + (nz + mz) * s];
  });
}

// B: the road buffer of the worker, y: height of the paint over the ground. Returns whether anything was laid.
export function layZones(B, zones, ground, y, ranges, blocked) {
  let laid = false;
  for (const zone of zones) {
    if (!zone.own || blocked?.(zone)) continue;
    const { P } = zone, idx = triangles(P); if (!idx) continue;
    const u = cos(zone.axis), v = sin(zone.axis), tone = [zone.yellow ? 1 : .05, OPEN, 1], line = zone.yellow ? YELLOW : WHITE;
    const first = B.p.length / 3, at = ([x, z], up) => ground(x, z) + y + up;
    for (const p of P) B.v(p[0], at(p, 0), p[1], 0, 1, 0, tone, 8, -(p[0] - zone.x) * v + (p[1] - zone.z) * u, (p[0] - zone.x) * u + (p[1] - zone.z) * v);
    for (let i = 0; i < idx.length; i += 3) B.t(first + idx[i], first + idx[i + 1], first + idx[i + 2]);
    ranges.push(first, first + P.length, y);
    const rim = B.p.length / 3, inner = border(P); let s = 0;
    for (let i = 0; i <= P.length; i++) {
      const p = P[i % P.length], q = inner[i % P.length]; if (i) s += hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]);
      B.v(p[0], at(p, .008), p[1], 0, 1, 0, line, 3, 0, s); B.v(q[0], at(q, .008), q[1], 0, 1, 0, line, 3, LINE, s);
      if (i) { const k = rim + 2 * i; B.q(k - 2, k - 1, k + 1, k); }
    }
    ranges.push(rim, rim + 2 * P.length + 2, y + .008);
    laid = true;
  }
  return laid;
}

// A building of the game that stands in a zone comes from another year than the survey.
export function builtOver({ P, box }, buildings) {
  const hit = (Q, n, x) => { for (let i = 0; i < n; i++) if (insideZone(x, Q(i)[0], Q(i)[1])) return true; return false; };
  return (buildings || []).some(b => {
    const p = b.pts, n = p.length / 2; let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < n; i++) { x0 = min(x0, p[2 * i]); x1 = max(x1, p[2 * i]); z0 = min(z0, p[2 * i + 1]); z1 = max(z1, p[2 * i + 1]); }
    if (x0 > box[2] || x1 < box[0] || z0 > box[3] || z1 < box[1]) return false;
    return hit(i => [p[2 * i], p[2 * i + 1]], n, [{ P, box }]) || hit(i => P[i], P.length, [{ P: Array.from({ length: n }, (_, i) => [p[2 * i], p[2 * i + 1]]), box: [x0, z0, x1, z1] }]);
  });
}
