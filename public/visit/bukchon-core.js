// Bukchon, the rules: the eight views, the hours for visitors, how much noise is too much, the knot, and where things stand along
// the walls. Pure: no page, no THREE. Test: tests/visit-bukchon.mjs.
//   Hours: Seoul and Jongno-gu keep Bukchon-ro 11-gil and the lanes round it (about 34,000 square metres) for the residents from 17:00
//   to 10:00. In force since 1 November 2024, fines since 1 March 2025 (news.seoul.go.kr/culture/archives/526017).
//   Views: the names and what each shows follow the city's walking leaflet (hanok.seoul.go.kr, TOUR_1705032369675.pdf). It calls the
//   fifth the way down and the sixth the way up; other pages of the city swap the two. The leaflet gives no coordinates, so the spots
//   and headings are estimates on the lanes of the map. Views 5 and 7 stand where N Seoul Tower (bearing 173) clears the roofs.
export const OPEN = [10, 17];
export const visitors = h => h >= OPEN[0] && h < OPEN[1];

// x, z: map metres. h: heading of the view (0 north, 90 east). red: inside the lanes with visiting hours
export const VIEWS = [
  { n: 1, x: 915, z: -1427.2, h: 88, name: '창덕궁 전경', see: '담장 너머로 창덕궁의 지붕이 보여요' },
  { n: 2, x: 966, z: -1713, h: 345, name: '원서동 공방길', see: '궁궐 담을 따라 공방이 이어지는 길이에요' },
  { n: 3, x: 711, z: -1806, h: 262, name: '가회동 11번지', see: '건너편 언덕에 가회동 31번지의 지붕이 모여 있어요' },
  { n: 4, x: 467.5, z: -1964, h: 176, red: 1, name: '가회동 31번지 언덕', see: '기와지붕이 물결처럼 겹쳐 보여요' },
  { n: 5, x: 482.05, z: -1848.6, h: 169, red: 1, name: '가회동 골목길 내림', see: '처마 사이로 시내와 남산이 내려다보여요' },
  { n: 6, x: 500.6, z: -1784, h: 343, red: 1, name: '가회동 골목길 오름', see: '골목을 따라 처마가 하늘로 이어져요' },
  { n: 7, x: 510.4, z: -1868.2, h: 169, red: 1, name: '가회동 31번지', see: '사는 분들의 하루가 흐르는 조용한 골목이에요' },
  { n: 8, x: 370, z: -1807, h: 275, name: '삼청동 돌계단길', see: '삼청동과 인왕산 쪽이 한눈에 들어와요' }
];
const wrap = a => ((a + 540) % 360) - 180;
export const FOOT = .75, AIM = 11, PITCH = .34;          // metres round the mark, degrees to each side, radians up or down
/** 'far', 'left', 'right' (turn that way), 'up', 'down' or 'ok'. yaw: st.camYaw, pitch: st.camPitch (more is down) */
export function aim(v, x, z, yaw, pitch = 0) {
  if (Math.hypot(v.x - x, v.z - z) > FOOT * 1.6) return 'far';
  const d = wrap(v.h + yaw * 180 / Math.PI); return d > AIM ? 'right' : d < -AIM ? 'left' : pitch > PITCH ? 'up' : pitch < -PITCH ? 'down' : 'ok';
}
/** keeps the picture. { first, all, n } */
export function stamp(kept, n) { const got = kept.views ||= {}, first = !got[n]; got[n] = 1; const k = VIEWS.filter(v => got[v.n]).length; const all = k === VIEWS.length && !kept.all; if (all) kept.all = 1; return { first, all, n: k }; }

// ---- noise near the doors. A patient neighbour: steps are nothing, a run past one door is nothing, running on for a while is.
export function createQuiet() {
  let level = 0, rest = 0, lots = 0;
  return {
    get level() { return level; },
    /** speed m/s on foot, car: driving through, shout: just called out. d: metres to the nearest gate. true: someone comes to look */
    step(dt, { speed = 0, car = false, shout = false, d = 99, h = 12 }) {
      rest -= dt; if (d > 14) { level = Math.max(0, level - dt * .3); return false; }
      const night = !visitors(h), add = car ? (speed > 1 ? .3 : .05) : speed > 3.2 ? .34 : 0;
      level = Math.max(0, Math.min(1.2, level + (add ? add * (night ? 1 : .55) : -.22) * dt + (shout ? (night ? 1.2 : .7) : 0)));
      if (level < 1 || rest > 0) return false; level = 0; rest = 45 + 45 * Math.min(3, lots++); return true;
    }
  };
}

// ---- the knot (매듭): a loop to the left, a loop to the right through it, then both cords drawn tight in turn, little by little.
// Too fast, or the same cord again and again, and it twists: it has to be loosened a little and evened out.
export const KNOT = { price: 10000, open: [10, 17], pull: .17, soon: .55 };          // price: estimate. The craft centre closes at 17:00 from November to February (mediahub.seoul.go.kr/archives/2020133)
export const CORDS = [['쪽빛', 0x274b86], ['다홍', 0xb8302c], ['치자', 0xd69a22], ['옥빛', 0x4f9a86], ['자주', 0x7a2a52]];          // dye colours, estimate
export function createKnot() {
  const K = { step: 0, L: 0, R: 0, worst: 0, last: -9, done: false };
  Object.defineProperty(K, 'tight', { get: () => (K.L + K.R) / 2 }); Object.defineProperty(K, 'skew', { get: () => K.L - K.R });
  /** side 'L' or 'R', now in seconds. Says what happened: 'loop', 'wrong', 'pull', 'fast', 'skew', 'done' */
  K.hand = (side, now) => {
    if (K.done) return 'done';
    if (K.step < 2) { if (side !== (K.step ? 'R' : 'L')) return 'wrong'; K.step++; K.last = now; return 'loop'; }
    const other = side === 'L' ? 'R' : 'L', fast = now - K.last < KNOT.soon; K.last = now; const by = KNOT.pull * (fast ? 1.8 : 1);
    if (K[side] - K[other] > .3) { K[side] = K[other] + .3; K.worst = Math.max(K.worst, .45); return 'skew'; }          // the other cord has to follow first
    K[side] = Math.min(1, K[side] + by); if (fast) K.worst = Math.max(K.worst, .3); K.worst = Math.max(K.worst, Math.abs(K.L - K.R) - KNOT.pull);
    if (K.L >= .999 && K.R >= .999) { K.done = true; return 'done'; } return fast ? 'fast' : 'pull';
  };
  /** 3 even and close, 2 fine, 1 a little crooked */
  K.stars = () => K.worst < .16 ? 3 : K.worst < .36 ? 2 : 1;
  return K;
}
/** The cord as points [x, y, z] in units of the open knot: x to the right, z towards the maker, y up. */
export function cordLine(K, n = 132) {
  const out = [], a = Math.min(1, K.step), b = Math.max(0, K.step - 1), t = K.tight, r = 1 - .72 * t, s = K.skew * .5;
  // legs come from below left, make a loop to the left, one to the right through it, and leave below right
  const P = [[-.42, 0, 1.6], [-.3, 0, .8 + .1 * t]];
  const loop = (sd, on, w) => { const c = sd * .34 * r * on, q = .52 * r * on * w; for (let i = 0; i <= 10; i++) { const e = (i / 10) * 2 * Math.PI, u = sd * (1 - Math.cos(e)) * q + sd * .02, v = Math.sin(e) * q * .8; P.push([u - c * .3 + s * .35, .05 + .055 * Math.sin(e * 1.5 + (sd > 0 ? 1.5 : 0)) + (sd > 0 ? .04 : 0), -v * (sd > 0 ? 1 : -1) + .1 * sd * r]); } };
  P.push([0, .03, .3 * r]); if (a > 0) loop(-1, a, 1 + s); if (b > 0) loop(1, b, 1 - s); P.push([.05, .1, -.35 * r], [.06, .06, 0], [.3, 0, .8 + .1 * t], [.42, 0, 1.6]);
  // an even curve through the points (Catmull-Rom)
  for (let i = 0; i < n; i++) { const f = i / (n - 1) * (P.length - 1), k = Math.min(P.length - 2, Math.floor(f)), u = f - k, p = [P[Math.max(0, k - 1)], P[k], P[k + 1], P[Math.min(P.length - 1, k + 2)]]; out.push([0, 1, 2].map(j => .5 * (2 * p[1][j] + (p[2][j] - p[0][j]) * u + (2 * p[0][j] - 5 * p[1][j] + 4 * p[2][j] - p[3][j]) * u * u + (3 * p[1][j] - p[0][j] - 3 * p[2][j] + p[3][j]) * u * u * u))); }
  return out;
}

// ---- the lanes that are paved (chunk roads, OpenStreetMap contributors, ODbL). A: the famous slope, C: the lane beside it, B: across the top
export const LANES = [
  { id: 'A', name: '북촌로11길', no: 11, pts: [[506, -1770], [503, -1776], [487, -1829], [475, -1866], [473, -1873]] },
  { id: 'C', name: '북촌로11다길', no: 3, pts: [[511, -1775], [513, -1777], [526, -1792], [530, -1798], [529, -1806], [521, -1827], [505, -1882]] },
  { id: 'B', name: '북촌로11가길', no: 60, pts: [[528, -1887.6], [505, -1882], [473, -1873], [463, -1883], [447, -1883]] }
];
export const inQuarter = (x, z) => x > 362 && x < 560 && z > -1975 && z < -1722;          // the lanes with visiting hours, a box round them (estimate)

const area = P => { let s = 0; for (let i = 0; i < P.length; i += 2) { const j = (i + 2) % P.length; s += P[i] * P[j + 1] - P[j] * P[i + 1]; } return Math.abs(s / 2); };
export const inside = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
const rnd = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
/** the free-standing gates among solid outlines { pts: flat numbers, h }: small and just over head height */
export const isGate = p => p.h > 2.6 && p.h < 3.4 && p.pts.length === 8 && area(p.pts) > 1 && area(p.pts) < 3.6;
/**
 * What stands along one wall of a lane. rows: [x, z, ux, uz, s], polys: solid outlines { pts, h, x0, x1, z0, z1 }.
 * Returns { walls: [[left], [right]] free metres of every row, items: [{ kind, x, z, yaw, seed, s }] }, yaw: which way it looks, away from the wall.
 */
export const dress = (...a) => { const g = dressing(...a); let r; do r = g.next(); while (!r.done); return r.value; };
export function* dressing(rows, polys, { from = 0, no = 1, max = 7 } = {}) {          // in small steps
  const walls = [[], []], items = [], at = [], hit = (x, z, near) => near.find(p => x >= p.x0 && x <= p.x1 && z >= p.z0 && z <= p.z1 && inside(x, z, p.pts));
  for (const [x, z] of rows) { at.push(polys.filter(p => x > p.x0 - max && x < p.x1 + max && z > p.z0 - max && z < p.z1 + max)); if (at.length % 12 === 0) yield; }
  for (const sd of [0, 1]) {
    const k = sd ? 1 : -1, what = [];
    for (const [i, [x, z, ux, uz]] of rows.entries()) { let d = 1, p = null; for (; d < max && !(p = hit(x - uz * d * k, z + ux * d * k, at[i])); d += .08); walls[sd].push(d); what[i] = p; if (i % 6 === 0) yield; }
    // gates: number plate and lamp beside each, nothing before it
    const gates = []; rows.forEach((r, i) => { if (what[i] && isGate(what[i]) && gates.at(-1)?.p !== what[i]) gates.push({ p: what[i], i0: i, i1: i }); else if (gates.length && gates.at(-1).p === what[i]) gates.at(-1).i1 = i; });
    const put = (i, kind, off, seed) => { const [x, z, ux, uz, s] = rows[i], d = walls[sd][i] - off; items.push({ kind, x: x - uz * d * k, z: z + ux * d * k, yaw: Math.atan2(uz * k, -ux * k), seed, s: s + from, sd }); };
    const flat = (i, n = 1) => { for (let j = i - n; j <= i + n; j++) if (!(walls[sd][j] < max - .1) || Math.abs(walls[sd][j] - walls[sd][i]) > .16) return false; return true; };
    const free = i => gates.every(g => i < g.i0 - 2 || i > g.i1 + 2);
    gates.forEach((g, q) => {
      for (const i of [g.i1 + 2, g.i0 - 2, g.i1 + 3, g.i0 - 3]) if (rows[i] && what[i] && !isGate(what[i]) && flat(i, 0)) { put(i, 'plate', .02, no + q * 4 + sd * 2 + Math.round(from / 10)); break; }
      const m = g.i0 + g.i1 >> 1; put(m, 'gate', 0, q);
      const j = [g.i0 - 1, g.i1 + 1].find(j => rows[j] && walls[sd][j] < max - .1); if (j != null) put(j, 'lamp', .03, q);
    });
    // pots and planters in groups against the plain walls, with bare wall between them
    for (let i = 3, gap = 0; i < rows.length - 3; i++) {
      if (gap-- > 0 || !free(i) || !flat(i)) continue; const u = rnd(i + from, sd + 5);
      put(i, u < .3 ? 'planter' : u < .62 ? 'pots' : u < .8 ? 'jars' : 'kale', .2, i + sd * 97 + Math.round(from)); gap = 4 + Math.floor(rnd(i, sd + 9) * 7);
    }
  }
  return { walls, items };
}
