// Reserve forces training site in Naegok-dong, Seocho: what stands where. Data only, no browser needed. World metres: x east, z south, yaw 0 looks to +z.
// Sources: name and address (Sinheungmal-gil 79-39) and the bus stop from public listings, building outlines from the city chunks (OpenStreetMap contributors, ODbL),
//   the look of the mock town from one press photograph (Kukbang Ilbo in Nocut News, 2022-05-30: grey siding, white sliding windows, shop signs, a lane with an old car and a drum).
// est: which building holds what, the place and plan of the mock town and every size here are made for the game. It is not a plan of the real base.
export const est = true;

export const TOWN = {
  x: 9304, z: 12754, x0: 9266, x1: 9342, z0: 12722, z1: 12786, level: 101,
  starts: { blue: { x: 9270, z: 12754, yaw: Math.PI / 2 }, red: { x: 9338, z: 12754, yaw: -Math.PI / 2 } },   // room for ten people each, 68 m apart
  flag: { x: 9304, z: 12731 },      // on the ground floor at the north end of the side lane, equally far from both starts
  desk: { x: 9274, z: 12730, yaw: 0 }, // under the awning, gear is handed out over its south side
  lane: 3.5, side: 2.5, walk: 1.5,  // half widths of the main lane (along x) and the side lane (along z), width of the pavement
};
export const DRILL = { x0: 9180, x1: 9196, z0: 12710, z1: 12744 };
export const PATH = [[9226, 12735], [9246, 12744], [9266, 12752]];

// Four buildings of the city map that get a front. e: outline edge with the entrance, s: how far along it (0 to 1), h: height on the map
export const HALLS = [
  { id: 'reception', name: '안보교육관', h: 13.6, floors: 4, tone: 0xd9d4c6, band: 0x5d6f63, e: 16, s: .5,
    pts: [9247.7, 12679.7, 9243.7, 12686.5, 9243.1, 12686.5, 9240.6, 12691.1, 9241, 12691.6, 9237.6, 12698.3, 9236.7, 12697.9, 9234, 12703.1, 9234.2, 12703.9, 9230.7, 12710.4, 9230.1, 12710.3, 9227.2, 12715.2, 9228.1, 12715.6, 9224.3, 12722.5, 9223.5, 12722.4, 9222, 12724.7, 9214, 12720.2, 9240.1, 12671.9, 9248.7, 12676.5, 9246.9, 12679.3] },
  { id: 'gear', name: '장구류 대여소', h: 6.1, floors: 2, tone: 0xcfcabb, band: 0x5d6f63, e: 0, s: .5, pts: [9191.9, 12694.2, 9168.5, 12737.1, 9160.1, 12732.1, 9183.5, 12689.6] },
  { id: 'screen', name: '영상모의사격장', h: 10, floors: 3, tone: 0xd4d0c4, band: 0x4f6170, e: 12, s: .5,
    pts: [9216, 12737.5, 9212.8, 12743.7, 9211.7, 12743.3, 9209.2, 12747.9, 9210.2, 12748.7, 9206.2, 12755.6, 9205.2, 12755.4, 9202.6, 12760.1, 9203.4, 12761, 9199.1, 12768.9, 9198.2, 12768.5, 9196.5, 12771, 9188.7, 12766.8, 9208.5, 12729.7, 9216.7, 12734.1, 9215.3, 12736.8] },
  { id: 'range', name: '실내사격장', h: 10.5, floors: 1, tone: 0xb9bdbb, band: 0x4a5a4f, e: 3, s: .5, pts: [9326.8, 12855.1, 9341, 12865.8, 9375.2, 12820.5, 9361, 12809.7] },
];
/** Outline edge i of a hall: ends, middle, length, unit vector along it and unit vector out of the building */
export function edge(pts, i) {
  const n = pts.length / 2, j = (i + 1) % n, ax = pts[i * 2], az = pts[i * 2 + 1], bx = pts[j * 2], bz = pts[j * 2 + 1], L = Math.hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / L, uz = (bz - az) / L;
  let area = 0; for (let k = 0, q = n - 1; k < n; q = k++) area += pts[q * 2] * pts[k * 2 + 1] - pts[k * 2] * pts[q * 2 + 1];
  const o = area > 0 ? 1 : -1;
  return { ax, az, bx, bz, L, ux, uz, nx: uz * o, nz: -ux * o };
}
/** Where one stands in front of a hall, s: how far along its entrance edge */
export const doorAt = (h, s) => { const q = edge(h.pts, h.e), t = q.L * s; return { x: q.ax + q.ux * t + q.nx * 1.6, z: q.az + q.uz * t + q.nz * 1.6, nx: q.nx, nz: q.nz, yaw: Math.atan2(q.nx, q.nz) }; };
/** Where one stands in front of each door. yaw looks away from the building, nx nz points the same way */
export const DOORS = { ...Object.fromEntries(HALLS.map(h => [h.id, doorAt(h, h.s)])), cpr: doorAt(HALLS[0], .24), drone: { x: 9272, z: 12779, yaw: Math.PI / 2 } }; // drone: an open spot in the south of the level yard, flying east (the drill ground has parked cars)
export const GATE = { x: 9261.2, z: 12676.4, ux: .848, uz: .53, half: 3.4, wings: [9, 14] }; // across the way in, wings of fence to the west and east

export const STAND = { x: 9198, z: 12700, yaw: .1 }; // reviewing stand and flag at the north end of the drill ground, looking south over it

// ---- the mock town, metres from its middle: u east, v south ----
export const FLOOR = { h: 2.9, door: 1.1, head: 2.1, sill: .9, wall: .16 };
// front: side with the sign ('n' or 's'). open: { side: [[kind, middle along the side from its west or north end, width]] }
const usual = (w, d, front) => {
  const back = front === 's' ? 'n' : 's';
  return { [front]: [['door', w * .28, 1.1], ['window', w * .68, 1.8]], [back]: [['window', w * .3, 1.4], ['door', w * .75, 1.1]], w: [['window', d * .5, 1.4]], e: [['window', d * .5, 1.4]] };
};
const house = (id, name, ink, u0, v0, u1, v1, floors, front, tone, open) => ({ id, name, ink, u0, v0, u1, v1, floors, front, tone, open: open || usual(u1 - u0, v1 - v0, front) });
export const HOUSES = [
  house('n1', '편의점', 0, -27, -13, -17, -5.2, 2, 's', 0x7d8287),
  house('n2', '약국', 1, -14, -14, -5, -5.2, 2, 's', 0x858a8e),
  house('n3', '분식', 2, 5, -14, 14, -5.2, 2, 's', 0x7d8287),
  house('n4', '세탁소', 3, 17, -13, 27, -5.2, 1, 's', 0x8b9094),
  house('s1', '은행', 4, -27, 5.2, -17, 13, 1, 'n', 0x8b9094),
  house('s2', 'PC방', 5, -14, 5.2, -5, 14, 2, 'n', 0x7d8287),
  house('s3', '부동산', 6, 5, 5.2, 14, 14, 2, 'n', 0x858a8e),
  house('s4', '철물점', 7, 17, 5.2, 27, 13, 2, 'n', 0x7d8287),
  house('mid', '주민센터', 8, -5.5, -27, 5.5, -19, 2, 's', 0x9a9c98, { s: [['window', 2.4, 1.6], ['door', 5.5, 1.4], ['window', 8.6, 1.6]], n: [['window', 5.5, 1.6]], w: [['door', 4, 1.1]], e: [['door', 4, 1.1]] }),
];
// Things to crouch behind. w across, d deep, h high, r: turn. Heights near 1.1 m
const thing = (k, u, v, r = 0) => ({ k, u, v, r, ...{ bags: { w: 2.6, d: .75, h: 1.1 }, block: { w: 2, d: .6, h: 1.05 }, car: { w: 1.86, d: 4.7, h: 1.4 }, drum: { w: .6, d: .6, h: .9 }, tyres: { w: .9, d: .9, h: 1.1 }, desk: { w: 1.8, d: .7, h: 1 }, crate: { w: 1.1, d: 1.1, h: 1.1 } }[k] });
const H = Math.PI / 2;
const half = [ // the west half; the east half is its mirror image, so that neither squad has the better side
  thing('bags', -29.5, -1.9, H), thing('bags', -29.5, 2.2, H), thing('car', -20.5, -2.1, H + .05), thing('block', -15.6, 1.9, H), thing('drum', -14.6, 2.9), thing('drum', -23, 3),
  thing('bags', -9.4, -1.6, H), thing('tyres', -9.6, 3.6), thing('block', -3.4, -9.5), thing('crate', -15.5, -9), thing('tyres', -15.5, 9.6), thing('bags', -12, 18.5), thing('block', -21, 17.5, .2), thing('bags', -11.5, -18.6), thing('crate', -21, -17.5, .3), thing('desk', -22, -10.4), thing('desk', -9.6, 10.6), thing('block', -1.4, 16.5),
];
export const COVER = [...half, ...half.map(q => ({ ...q, u: -q.u, r: -q.r })), thing('block', 0, -.9, .12), thing('block', 0, .9, -.12)].map(q => ({ ...q, x: TOWN.x + q.u, z: TOWN.z + q.v }));
// Panels round the yard, 2.2 m high: [u, v, u, v]. Open in the west (way in from the halls) and in the east (service way)
export const FENCE = [[-38, -32, 38, -32], [-38, 32, 38, 32], [-38, -32, -38, -5], [-38, 2, -38, 32], [38, -32, 38, -3], [38, 3, 38, 32]];
export const FENCE_H = 2.2;
// Two concrete poles with a wire bracket: [u, v], r thick at the foot, h high
export const POLES = { at: [[-31.5, 4.3], [31.5, -4.3]], r: .17, h: 8.6 };

const box = (town, u0, v0, u1, v1, low, high, what) => {
  const a = town.x, b = town.z, y = town.level;
  return { pts: [a + u0, b + v0, a + u1, b + v0, a + u1, b + v1, a + u0, b + v1], low: y + low, top: y + high, what };
};
/** The parts of one wall of a house: [from, to, low, high] along the side, with its openings left out */
export function parts(q, side) {
  const L = side === 'n' || side === 's' ? q.u1 - q.u0 : q.v1 - q.v0, F = FLOOR, out = []; let at = 0;
  for (const [kind, mid, w] of [...(q.open[side] || [])].sort((a, b) => a[1] - b[1])) {
    const a = mid - w / 2, b = mid + w / 2;
    if (a > at) out.push([at, a, 0, F.h]);
    if (kind === 'window') out.push([a, b, 0, F.sill]);
    out.push([a, b, F.head, F.h]); at = b;
  }
  if (at < L) out.push([at, L, 0, F.h]);
  return out;
}
/** Every solid thing of the mock town as boxes { pts, low, top, what } in world metres: walls with their openings, upper floors, fence, cover */
export function walls(plan = PLAN) {
  const { town, houses, fence, cover } = plan, out = [], T = FLOOR.wall;
  for (const q of houses) {
    for (const side of 'nswe') for (const [a, b, low, high] of parts(q, side)) out.push(
      side === 'n' ? box(town, q.u0 + a, q.v0, q.u0 + b, q.v0 + T, low, high, 'wall') : side === 's' ? box(town, q.u0 + a, q.v1 - T, q.u0 + b, q.v1, low, high, 'wall')
        : side === 'w' ? box(town, q.u0, q.v0 + a, q.u0 + T, q.v0 + b, low, high, 'wall') : box(town, q.u1 - T, q.v0 + a, q.u1, q.v0 + b, low, high, 'wall'));
    out.push(box(town, q.u0, q.v0, q.u1, q.v1, FLOOR.h, q.floors * FLOOR.h + .3, 'upper'));
  }
  for (const h of plan.halls) if (h.own) out.push({ pts: h.pts, low: town.level, top: town.level + h.h, what: 'hall' }); // the others stand on the city map already
  for (const [a, b, c, d] of fence) out.push(box(town, Math.min(a, c) - .05, Math.min(b, d) - .05, Math.max(a, c) + .05, Math.max(b, d) + .05, 0, FENCE_H, 'fence'));
  for (const [u, v] of plan.poles?.at || []) { const r = plan.poles.r * .9; out.push(box(town, u - r, v - r, u + r, v + r, 0, plan.poles.h, 'pole')); }
  for (const q of cover) {
    const c = Math.cos(q.r), s = Math.sin(q.r);
    out.push({ pts: [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([i, j]) => { const a = i * q.w / 2, b = j * q.d / 2; return [q.x + a * c + b * s, q.z - a * s + b * c]; }), low: town.level, top: town.level + q.h, what: q.k });
  }
  return out;
}

const arena = { id: 'seocho', x: TOWN.x, z: TOWN.z, y: () => TOWN.level, bounds: { x0: TOWN.x0, x1: TOWN.x1, z0: TOWN.z0, z1: TOWN.z1 }, starts: TOWN.starts, flag: TOWN.flag, desk: TOWN.desk };
/** Everything about this site in one piece. Another site is another object of this form */
export const PLAN = { id: 'seocho', name: '서초 과학화예비군훈련장', est, town: TOWN, arena, doors: DOORS, halls: HALLS, houses: HOUSES, cover: COVER, fence: FENCE, poles: POLES, gate: GATE, stand: STAND, drill: DRILL, path: PATH };
