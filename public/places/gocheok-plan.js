// Room metres, looking from home towards centre field (+z). The field follows
// Seoul Facilities Corporation's 99/122 m fences and 18.44 m pitching distance.
// https://www.sisul.or.kr/open_content/publicity/bbs/bbsMsgDetail.do?bcd=community&msg_seq=134&pgno=43
// https://www.sisul.or.kr/open_content/publicity/bbs/bbsMsgDetail.do?bcd=pub_story&msg_seq=625
// The foul territory, seats, access stairs and lifts are a walkable estimate.
// This open field route is for a game tour, not a guide to public access.
const { abs, hypot, min, max, atan2, SQRT2 } = Math;
export const DECK = 7.7,
  PLATE = 18.44,
  BASE = 27.432 / SQRT2,
  POLE = 99 / SQRT2;
const side = [
  [0, -15],
  [10, -14],
  [20, -8],
  [31, 2],
  [43, 15],
  [55, 30],
  [65, 46],
  [POLE, 60],
  [POLE, POLE],
  [66, 82],
  [59, 93],
  [47, 105],
  [33, 114],
  [17, 120],
  [0, 122],
];
const outline = [
  ...side,
  ...side
    .slice(1, -1)
    .reverse()
    .map(([x, z]) => [-x, z]),
];
const C = 48,
  R = C + 15;
export const N = outline.length;
export const panels = outline.map(([x, z], i) => {
  const [u, v] = outline[(i + 1) % N],
    dx = u - x,
    dz = v - z,
    section = min(i, N - i - 1);
  return {
    i,
    x,
    z,
    dx,
    dz,
    length: hypot(dx, dz),
    section,
    upper: section < 8,
    out: section >= 8,
    eye: section === 13,
    gate: section === 0,
    dugout: section === 2 || section === 3,
    yaw: atan2(-dz, dx),
    cross: x * dz - (z - C) * dx,
  };
});
export const scale = (d) => 1 + d / R;
export const point = (p, t, d, h) => [(p.x + p.dx * t) * scale(d), h, C + (p.z - C + p.dz * t) * scale(d)];
export const TIERS = [
  { d: 1.5, rows: 12, top: DECK },
  { d: 17.5, rows: 7, bottom: DECK, top: 10.1 },
  { d: 14.5, rows: 8, bottom: 16, top: 20.8 },
  { d: 25, rows: 9, bottom: 20.8, top: 27.1 },
];
export const lifts = [
  { x: -8, z: -30.4 },
  { x: 8, z: -30.4 },
];
export const wallTop = (p) => (p.out ? 4 : p.dugout ? 2.75 : 1.56);
export const bottom = (p, tier) => TIERS[tier].bottom ?? wallTop(p) + 0.18;
export const levels = (p, k) => {
  const b = TIERS[k],
    base = bottom(p, k);
  return (j) => base + ((b.top - base) * j) / b.rows;
};
export const gap = (p, k, end) => (p.gate && (end ? p.i === N - 1 : p.i === 0) ? (k === 1 ? 4.62 : 1.85) : 1.12);

// Each section is a pair of rays and a chord. Invert the very same projection
// used by the meshes, so stair widths, sloping sides and chair rows agree.
export function locate(x, z) {
  const w = z - C;
  for (const p of panels) {
    const a = p.x * w - (p.z - C) * x,
      b = x * p.dz - w * p.dx;
    if (a < -1e-7 || a > b + 1e-7 || b <= 0) continue;
    const d = (b / p.cross - 1) * R,
      t = a / b,
      width = (p.length * b) / p.cross;
    return { p, d, t, left: t * width, right: (1 - t) * width };
  }
  return { p: panels[0], d: -R, t: 0, left: 0, right: 0 };
}

export function rowAt(d, up) {
  const k = up ? (d < 25 ? 2 : 3) : d < 17.5 ? 0 : 1;
  const row = d - TIERS[k].d;
  return row >= 0 && row < TIERS[k].rows ? { k, row } : null;
}
export const aisle = (s, k, margin = 0) => s.left < gap(s.p, k, false) - margin || s.right < gap(s.p, k, true) - margin;
const passage = (p, k, x) => p.gate && k === 1 && abs(x) < 4.5;
export const mound = (x, z) => 0.254 * min(1, max(0, (2.74 - hypot(x, z - PLATE - 0.46)) / 2.1));

export function level(x, z, y) {
  const s = locate(x, z),
    { p, d } = s,
    up = y > 13.5;
  if (!up && d <= -1.75) return mound(x, z);
  if (!up && p.gate && abs(x) < 4.5 && d >= 17.5) return DECK;
  if (!up && d < 1.5) return p.gate && abs(x) < 1.85 ? max(0, ((d + 1.75) / 3.25) * bottom(p, 0)) : d <= 0 ? 0 : bottom(p, 0);
  const r = rowAt(d, up);
  if (r) {
    const h = levels(p, r.k),
      n = Math.floor(r.row);
    if (!aisle(s, r.k)) return h(n);
    const steps = Math.ceil((h(n + 1) - h(n)) / 0.235);
    return h(n + Math.floor((r.row - n) * steps) / steps);
  }
  return up ? (d < 14.5 ? 16 : d < 25 ? 20.8 : 27.1) : d < 17.5 ? DECK : TIERS[1].top;
}

export function blocked(x, z, y, camera = false) {
  const s = locate(x, z),
    { p, d } = s,
    up = y > 13.5;
  if (abs(abs(x) - 8) < 1.59 && (up ? y > 19 : y > 6)) {
    const front = up ? -38.55 : -31.05;
    if (z < front && z > front - 2.27) return true;
  }
  if (up) {
    if (!p.upper || d < 13.8 || d > 36.25) return true;
    if (p.section === 7 && (p.i === 7 ? s.right : s.left) < 0.32) return true;
  } else {
    if (d < -0.34) return p.gate && d > -1.75 && abs(x) > 1.54 && abs(x) < 1.95;
    if (d < 1.5) return !p.gate || abs(x) > 1.54;
    if (p.gate && d > 17.2 && abs(x) < 4.5) return abs(x) > 4.13 || z < -42.35;
    if (d > 26.6 || p.eye) return true;
    if (p.gate && d > 17.2 && abs(x) < 4.96) return true;
    if (p.section === 12 && (p.i === 12 ? s.right : s.left) < 0.34) return true;
  }
  const r = rowAt(d, up);
  if (!r || passage(p, r.k, x) || aisle(s, r.k, 0.22)) return false;
  // The front of each row is a footway. Walk in from either aisle.
  const f = r.row % 1;
  return camera ? f > 0.38 && y < levels(p, r.k)(Math.floor(r.row)) + 1.12 : f > 0.3;
}
