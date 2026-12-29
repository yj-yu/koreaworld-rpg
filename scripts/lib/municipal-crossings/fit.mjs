// The worker draws a 3.6 m plaque along the road. The stored unit vector
// follows the road, not the pedestrian's heading across it.
export function projection(x, z, line) {
  const { ax, az, bx, bz } = line;
  const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
  if (L < .1) return;
  const ux = dx / L, uz = dz / L;
  const s = Math.max(0, Math.min(L, (x - ax) * ux + (z - az) * uz));
  const px = ax + s * ux, pz = az + s * uz;
  return { px, pz, ux, uz, d: Math.hypot(x - px, z - pz), s, L, line };
}

function atJunction(x, z, lines) {
  const nodes = new Map();
  for (const { ax, az, bx, bz } of lines) {
    for (const [a, b] of [[ax, az], [bx, bz]]) {
      if (Math.hypot(x - a, z - b) > 32) continue;
      const key = Math.round(a * 2) + ',' + Math.round(b * 2);
      const n = (nodes.get(key) || 0) + 1;
      if (n >= 3) return true;
      nodes.set(key, n);
    }
  }
  return false;
}

export function fit(x, z, lanes, width, length, lines) {
  let selected;
  for (const line of lines) {
    if (!line.walkable || line.flags !== 0 || line.c < 2 || line.c > 4 || line.half < 3) continue;
    const p = projection(x, z, line);
    if (!p || p.d > Math.min(line.half + 2, 6)) continue;
    if (!selected || p.d < selected.d) selected = p;
  }
  if (!selected) return;
  const { ux, uz, s, L, line } = selected;
  const { c, half } = line;
  if (Math.min(s, L - s) < 2.4 || width > 6.5) return;
  if (length < half * 1.1 || length > half * 3.2 + 2 || lanes * 2.1 > 2 * half + 2) return;
  const px = Math.round(selected.px * 10) / 10, pz = Math.round(selected.pz * 10) / 10;
  if (atJunction(px, pz, lines)) return;
  for (const other of lines) {
    if (other === line) continue;
    const p = projection(px, pz, other);
    if (!p || p.d > Math.max(half, other.half) + 4) continue;
    if (!other.walkable || other.flags !== 0 || Math.abs(p.ux * uz - p.uz * ux) > .2) return;
    if (p.d <= 2 && (Math.abs(other.half - half) > .1 || other.c !== c)) return;
  }
  return { px, pz, ux, uz, width: 2 * half, roadClass: c };
}

export function clearLandings(row, check) {
  const { px, pz, ux, uz, width } = row;
  for (const d of [-width / 2 - 1, 0, width / 2 + 1]) for (const offset of [-2, 2]) {
    if (!check(px + offset * ux - d * uz, pz + offset * uz + d * ux)) return false;
  }
  return true;
}
