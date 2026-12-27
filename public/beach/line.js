// The water's edge of a beach as a ruler: metres along it, metres inland or out to sea. No page and no THREE.
//   A site gives its edge from a map. The edge that the game draws comes from the map of the sea (public/nature/sea.js) and can lie
//   some metres off, so the ruler is laid against the drawn one: `drawn(x, z)` gives metres out to sea, below 0 on land, or null.
export const X = lon => (lon - 126.978) * 88237.38, Z = lat => (37.5665 - lat) * 110950;
const STEP = 10;

export function shoreOf(site, drawn = () => null) {
  const line = site.line.map(([a, b]) => [X(a), Z(b)]), raw = [];
  let next = 0, s0 = 0;
  for (let i = 1; i < line.length; i++) {
    const [a, b] = line[i - 1], dx = line[i][0] - a, dz = line[i][1] - b, L = Math.hypot(dx, dz) || 1;
    for (; next <= s0 + L; next += STEP) { const t = (next - s0) / L; raw.push([a + dx * t, b + dz * t]); }
    s0 += L;
  }
  const n = raw.length, clamp = i => Math.max(0, Math.min(n - 1, i));
  // out to sea: right of the way the line is walked, smoothed over some 60 m
  const out = raw.map((_, i) => { const a = raw[clamp(i - 3)], b = raw[clamp(i + 3)], u = b[0] - a[0], v = b[1] - a[1], l = Math.hypot(u, v) || 1; return [-v / l, u / l]; });
  const off = raw.map(([x, z], i) => { let t = 0; for (let k = 0; k < 6; k++) { const d = drawn(x + out[i][0] * t, z + out[i][1] * t); if (d === null) return 0; t -= Math.max(-15, Math.min(15, d)); if (Math.abs(t) > 60) return null; } return t; });
  for (let i = 0; i < n; i++) if (off[i] === null) { let a = i, b = i; while (a >= 0 && off[a] === null) a--; while (b < n && off[b] === null) b++; off[i] = off[a] ?? off[b] ?? 0; }
  const soft = off.map((_, i) => (off[clamp(i - 1)] + 2 * off[i] + off[clamp(i + 1)]) / 4);
  return {
    length: s0,
    /** s metres along, d metres out to sea (below 0 inland): [x, z, seaX, seaZ] */
    at(s, d = 0) {
      const q = Math.max(0, Math.min(n - 1.0001, s / STEP)), i = Math.floor(q), f = q - i, j = clamp(i + 1), mix = (a, b) => a + (b - a) * f;
      let ox = mix(out[i][0], out[j][0]), oz = mix(out[i][1], out[j][1]); const l = Math.hypot(ox, oz) || 1; ox /= l; oz /= l; const t = mix(soft[i], soft[j]) + d;
      return [mix(raw[i][0], raw[j][0]) + ox * t, mix(raw[i][1], raw[j][1]) + oz * t, ox, oz];
    },
    /** The place on the ruler nearest to a point: [s, d] */
    near(x, z) { let b = 0, bd = Infinity; for (let i = 0; i < n; i++) { const d = (raw[i][0] - x) ** 2 + (raw[i][1] - z) ** 2; if (d < bd) { bd = d; b = i; } } return [b * STEP, (x - raw[b][0]) * out[b][0] + (z - raw[b][1]) * out[b][1] - soft[b]]; },
  };
}

export const rnd = (a, b = 0) => { let h = (Math.imul(Math.round(a * 8), 374761393) + Math.imul(Math.round(b * 8), 668265263)) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };

const COLOURS = [0xd9483b, 0x2f6fb3, 0xf0c23c, 0x2f9c8a];
/** Everything a site hires out, in fixed places: [{ kind, x, z, yaw, colour, seed, s, d }]. yaw: +z looks out to sea */
export function hired(site, shore) {
  const list = [], keep = (site.keep || []).map(([a, b, r]) => [X(a), Z(b), r]);
  (site.rows || []).forEach((row, r) => {
    const gap = row.gap || 3.2, C = row.colors || COLOURS;
    for (let k = 0; k < (row.ranks || 1); k++) for (let s = row.a + (k % 2) * gap * .5, i = 0; s <= row.b; s += gap, i++) {
      const seed = r * 131 + k * 17.3 + i, d = -(row.back + k * (gap + .5)) + (rnd(seed, 1) - .5) * .5, [x, z, ox, oz] = shore.at(s + (rnd(seed, 2) - .5) * .5, d);
      if (keep.some(q => Math.hypot(x - q[0], z - q[1]) < q[2])) continue;
      list.push({ kind: row.kind || 'mat', x, z, yaw: Math.atan2(ox, oz) + (rnd(seed, 3) - .5) * .16, colour: C[Math.floor(i / 6 + k) % C.length], seed, s, d });
    }
  });
  return list;
}
/** Towers of the lifeguards, and floats of the ropes round the bathing water: [x, z, yaw], every `step` metres */
export const towers = (site, shore) => (site.towers || []).map(s => { const [x, z, ox, oz] = shore.at(s, -9); return { x, z, yaw: Math.atan2(ox, oz), s }; });
export function floats(site, shore, step = 4) {
  const out = []; for (const w of site.swim || []) {
    const far = w.out || 60, put = (s, d) => { const [x, z] = shore.at(s, d); out.push([x, z]); };
    for (let d = 14; d < far; d += step) { put(w.a, d); put(w.b, d); } for (let s = w.a; s <= w.b; s += step) put(s, far);
  } return out;
}
