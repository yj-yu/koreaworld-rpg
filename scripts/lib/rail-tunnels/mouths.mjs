// Loose ends side by side belong to one mouth: a double track runs through one tube. OSM often ends the two tracks some
// tens of metres apart. The mouth stands at the outer one, and the other track gets a lead: the last metres of its
// piece on the ground, which lie inside the tube.
const { hypot, abs } = Math;
const BESIDE = 9, AHEAD = 110, SAME = .985;

// Distance from an end to the line of a track.
function gapTo(P, { x, z }) {
  let best = Infinity;
  for (let i = 1; i < P.length; i++) {
    const [ax, az] = P[i - 1], dx = P[i][0] - ax, dz = P[i][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}

// The last `lead` metres of a piece, from the mouth to its end, both included.
export function leadIn(back, lead) {
  if (lead < .5) return [];
  const out = [back[0]];
  let left = lead;
  for (let i = 1; i < back.length; i++) {
    const a = back[i - 1], b = back[i], l = hypot(b[0] - a[0], b[1] - a[1]);
    if (left < .15) return out.reverse();
    if (l < .15) continue;
    if (l >= left) { out.push([a[0] + (b[0] - a[0]) * left / l, a[1] + (b[1] - a[1]) * left / l]); return out.reverse(); }
    out.push(b); left -= l;
  }
  return null; // the track is shorter
}

export function groupMouths(ends) {
  const cells = new Map(), key = (x, z) => Math.floor(x / 60) + ',' + Math.floor(z / 60), group = ends.map((_, i) => i);
  ends.forEach((e, i) => { const k = key(e.x, e.z); (cells.get(k) || cells.set(k, []).get(k)).push(i); });
  const root = i => { while (group[i] !== i) i = group[i]; return i; };
  ends.forEach((a, i) => {
    for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) for (const j of cells.get(key(a.x + u * 60, a.z + v * 60)) || []) {
      if (j <= i) continue;
      const b = ends[j], dx = b.x - a.x, dz = b.z - a.z;
      if (a.ux * b.ux + a.uz * b.uz < SAME || abs(dx * a.ux + dz * a.uz) > AHEAD) continue;
      // the deeper of the two ran past the other one on its way in
      const [deeper, other] = dx * a.ux + dz * a.uz > 0 ? [b, a] : [a, b], side = gapTo(deeper.back, other);
      if (side > 2.5 && side < BESIDE) group[root(j)] = root(i);
    }
  });
  const by = new Map();
  ends.forEach((e, i) => { const r = root(i); (by.get(r) || by.set(r, []).get(r)).push(e); });
  return [...by.values()].map(list => {
    const n = list.length, ux = list.reduce((s, e) => s + e.ux, 0), uz = list.reduce((s, e) => s + e.uz, 0), l = hypot(ux, uz) || 1;
    const m = { ux: ux / l, uz: uz / l, x: list.reduce((s, e) => s + e.x, 0) / n, z: list.reduce((s, e) => s + e.z, 0) / n };
    // from left to right, looking into the hill
    const side = e => (e.z - m.z) * m.ux - (e.x - m.x) * m.uz;
    const depth = list.map(e => (e.x - m.x) * m.ux + (e.z - m.z) * m.uz), outer = Math.min(...depth);
    list.forEach((e, i) => { e.lead = leadIn(e.back, depth[i] - outer); });
    const kept = list.filter(e => e.lead);
    m.ends = kept.sort((a, b) => side(a) - side(b));
    // the middle of the mouth itself
    const at = m.ends.map(e => e.lead[0] || [e.x, e.z]);
    m.x = at.reduce((s, p) => s + p[0], 0) / at.length; m.z = at.reduce((s, p) => s + p[1], 0) / at.length;
    return m;
  });
}
