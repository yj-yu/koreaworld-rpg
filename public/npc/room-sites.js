// The ground of a place the player is inside, as paramedics and officers who come in need it (room-help.js): where the door is, what is in
// the way, how to walk round it. A place says how it is built with one small `indoor()` (interact/city-interact.js and places/hall.js on
// their walking control, metro/metro-walk.js on the trip, traffic-ext/bus-cabin.js on the ride); one that does not has nobody coming in.
// Everything here is in the place's own axes, so a train and a bus may move: frame() writes where those axes are now into a matrix.
// No THREE and no DOM: tests/room-help.mjs runs it.
//
//   site = siteOf(place, info)
//     frame(M)               writes the 16 numbers of the matrix. fixed: they never change
//     entry(P)               { x, z, yaw } the door they come in by, looking inwards
//     push(p, r)             out of walls and furniture, true if it moved
//     clear(p)               out of the furniture alone: who pushes the stretcher may still be in the doorway
//     floor(x, z)            height there
//     rail(from, to)         the way in an aisle or through the ticket gates, [[x, z], ...]. Without it people find their own way
//     narrow                 no room for a wheeled stretcher: the patient is carried on a sheet
//     floors                 several storeys: floor(x, z, y) and push(p, r, y) take the height somebody stands at
//   info.where               what kind of place it is, for place-police.js. info.nurse: their clothes where the staff look after somebody themselves
//     open()                 a bus or a train: the doors stand open now
const { min, max, abs, hypot, sin, cos, atan2, PI } = Math;
const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
export const write = (M, x, y, z, yaw) => { const s = sin(yaw), c = cos(yaw); M.splice ? M.splice(0, 16, c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, x, y, z, 1) : M.set([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, x, y, z, 1]); return M; };

/** out of boxes [x0, z0, x1, z1] and into the walls */
export function boxed(solid, wall, p, r) {
  let hit = false;
  for (const [a, b, c, d] of solid) {
    const L = p.x - (a - r), R = c + r - p.x, N = p.z - (b - r), S = d + r - p.z, m = min(L, R, N, S); if (m <= 0) continue; hit = true;
    if (m === L) p.x = a - r; else if (m === R) p.x = c + r; else if (m === N) p.z = b - r; else p.z = d + r;
  }
  const [a, b, c, d] = wall, x = max(a + r, min(c - r, p.x)), z = max(b + r, min(d - r, p.z)); if (x !== p.x || z !== p.z) { p.x = x; p.z = z; hit = true; } return hit;
}
/** the same where the place only knows whether a spot is taken: the nearest free one around it */
export function nudged(hit, p) {
  if (!hit(p.x, p.z)) return false;
  for (let d = .1; d < 1; d += .1) for (let k = 0; k < 12; k++) { const x = p.x + sin(k * PI / 6) * d, z = p.z + cos(k * PI / 6) * d; if (!hit(x, z)) { p.x = x; p.z = z; return true; } }
  return true;
}
const OPEN = [-1e6, -1e6, 1e6, 1e6]; // no walls
const tidy = L => L.filter((p, i) => !i || hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]) > .02);

const SITES = {
  // One room with a door at +Z. info: { o: { x, y, z }, W, D, solid, door }
  shop({ o, W, D, solid, door }) {
    const wall = [-W / 2, -D / 2, W / 2, D / 2];
    return { fixed: true, frame: M => write(M, o.x, o.y, o.z, 0), entry: () => ({ x: door[0], z: min(door[1], D / 2 - .5), yaw: PI }), push: (p, r) => boxed(solid, wall, p, r), clear: p => boxed(solid, OPEN, p, .2), floor: () => 0 };
  },
  // A hall with a plan of its own. info: { o, hit(x, z, y), level(x, z, y), exits, y }
  hall({ o, hit, level, exits, y }) {
    const shut = (x, z) => hit(x, z, y);
    return { fixed: true, frame: M => write(M, o.x, o.y, o.z, 0), push: p => nudged(shut, p), floor: (x, z) => level(x, z, y),
      entry(P) {
        const near = exits.filter(e => abs(level(e.x, e.z, e.y ?? y) - y) < 1.2).sort((a, b) => hypot(a.x - P.x, a.z - P.z) - hypot(b.x - P.x, b.z - P.z))[0];
        const at = near ? { x: near.x, z: near.z } : away(shut, P); push1(shut, at); return { ...at, yaw: atan2(P.x - at.x, P.z - at.z) };
      } };
  },
  // An airport terminal: storeys, a plan of its own, long ways. Whoever comes was on patrol: they walk up from a spot the player does not look at.
  // info: { at, hit(x, z, y), level(x, z, y) -> height or null, me() -> { y, look: [x, z] } }, all in the axes of the building
  terminal({ at, hit, level, me }) {
    const shut = (x, z, y) => level(x, z, y) == null || hit(x, z, y);
    return { fixed: true, floors: true, frame: M => write(M, at.x, at.y, at.z, at.yaw), floor: (x, z, y = me().y) => level(x, z, y) ?? y,
      push(p, r, y = me().y) { let hitAny = false; const free = (x, z) => { for (let k = 0; k < 4; k++) if (shut(x + sin(k * PI / 2) * r, z + cos(k * PI / 2) * r, y)) return false; return !shut(x, z, y); }; if (!free(p.x, p.z)) hitAny = nudged((x, z) => !free(x, z), p); return hitAny; },
      entry(P) {
        const { y, look } = me(), clear = (x, z) => !shut(x, z, y) && ![0, 1, 2, 3].some(k => shut(x + sin(k * PI / 2) * .5, z + cos(k * PI / 2) * .5, y)); let best = null, top = -1e9;
        for (let k = 0; k < 24; k++) { const s = sin(k * PI / 12), c = cos(k * PI / 12), view = s * look[0] + c * look[1]; let d = 0; while (d < 20 && clear(P.x + s * (d + .5), P.z + c * (d + .5))) d += .5; const v = min(d, 16) - max(0, view) * 14; if (d > 1 && v > top) { top = v; best = { x: P.x + s * d, z: P.z + c * d }; } }
        best ||= { x: P.x, z: P.z }; return { ...best, y, yaw: atan2(P.x - best.x, P.z - best.z) };
      } };
  },
  // The unpaid side, the gates and the paid side. z from the front wall. info: { at, half, gate, landing, mouth: { x, z, side }, benches }
  gates({ at, half, gate, landing, mouth, benches = [] }) {
    const wall = z => z > gate ? [-4.4, gate - 2, 4.4, landing] : [-half + .1, .1, half - .1, gate + 2], lane = p => abs(p.z - gate) < 1.1;
    const push = (p, r) => { if (lane(p)) { const x = p.x; p.x = max(-.25, min(.25, x)); return p.x !== x; } return boxed(benches, wall(p.z), p, r); };
    const through = (a, b) => (a[1] - gate) * (b[1] - gate) < 0, s = mouth.side;
    return { fixed: true, frame: M => write(M, at.x, at.y, at.z, at.yaw), push, clear: p => boxed(benches, OPEN, p, .2), floor: () => 0,
      entry: () => ({ x: mouth.x - (s === 2 ? 0 : s * .7), z: mouth.z + (s === 2 ? -.7 : s ? 0 : .7), yaw: s === 2 ? PI : s ? -s * PI / 2 : 0 }),
      rail: (a, b) => through(a, b) ? tidy([a, [0, a[1] < gate ? gate - 1.5 : gate + 1.5], [0, a[1] < gate ? gate + 1.5 : gate - 1.5], b]) : null };
  },
  // A platform. z from the foot of the stairs to the edge. info: { at, wide, deep, seats }
  platform({ at, wide, deep, seats = [] }) {
    const wall = [-wide, .05, wide, deep];
    return { fixed: true, frame: M => write(M, at.x, at.y, at.z, at.yaw), entry: () => ({ x: 0, z: .55, yaw: 0 }), push: (p, r) => boxed(seats, wall, p, r), floor: () => 0 };
  },
  // A coach. x along it, z across, the open doors at -z. info() again every frame: { at, door(x), open, turned }
  train(info) {
    const wall = [-15.85, -1.17, 15.85, 1.17];
    return { narrow: true, frame: M => { const { at } = info.now(); return write(M, at.x, at.y, at.z, at.yaw); }, open: () => info.now().open, turned: () => info.now().turned, entry: P => ({ x: info.door(P.x), z: -2.5, yaw: 0 }), floor: () => 0,
      push: (p, r) => p.z > -1.2 && boxed([], wall, p, r), rail: (a, b) => { const d = info.door((a[1] < -1.2 ? a : b)[0]), out = p => p[1] < -1.2; return tidy([a, ...(out(a) ? [[d, a[1]], [d, 0]] : [[a[0], 0]]), ...(out(b) ? [[d, 0], [d, b[1]]] : [[b[0], 0]]), b]); } };
  },
  // A bus. z along it, the doors at -x. info: { matrix, K: the plan of the bus, sill: how high its floor is, open(), hold() }
  bus({ matrix, K, sill, open, hold }) {
    const D = K.DOORS.at(-1), dz = (D.z0 + D.z1) / 2, X = -K.HALF - .75, mid = K.aisle || 0, out = p => p[0] < -K.HALF;
    return { narrow: true, frame: M => { const e = matrix.elements; for (let i = 0; i < 16; i++) M[i] = e[i]; return M; }, open, hold, entry: () => ({ x: X, z: dz, yaw: PI / 2 }), floor: (x, z) => x < -K.HALF - .1 ? -sill : K.floorAt(x, z, { deck: 0 }), push: () => false,
      rail: (a, b) => tidy([a, ...(out(a) ? [[mid, dz]] : [[mid, a[1]]]), ...(out(b) ? [[mid, dz]] : [[mid, b[1]]]), b]) };
  },
};
const push1 = (shut, p) => nudged(shut, p);
// no door on this floor: from somewhere a few metres off, as if by the stairs or the lift (simplified)
function away(shut, P) { let best = { x: P.x, z: P.z }, far = 0; for (let k = 0; k < 16; k++) { let d = 0; const s = sin(k * PI / 8), c = cos(k * PI / 8); while (d < 9 && !shut(P.x + s * (d + .5), P.z + c * (d + .5))) d += .5; if (d > far) { far = d; best = { x: P.x + s * d, z: P.z + c * d }; } } return best; }

export function siteOf(info) { const make = info && SITES[info.kind]; return make ? { kind: info.kind, out: info.out, where: info.where, nurse: info.nurse, scene: info.scene, layer: info.layer, call: info.call, ...make(info) } : null; }
export { IDENTITY };

/** along a line of points: the spot s metres from its start and the way it leads there. Before the start and past the end it goes straight on */
export function along(L, s) {
  let i = 0; for (; i < L.length - 2; i++) { const d = hypot(L[i + 1][0] - L[i][0], L[i + 1][1] - L[i][1]); if (s <= d) break; s -= d; }
  const a = L[i], b = L[i + 1] || [a[0], a[1] + 1], d = hypot(b[0] - a[0], b[1] - a[1]) || 1; return { x: a[0] + (b[0] - a[0]) / d * s, z: a[1] + (b[1] - a[1]) / d * s, yaw: atan2(b[0] - a[0], b[1] - a[1]) };
}
export const long = L => { let s = 0; for (let i = 1; i < L.length; i++) s += hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); return s; };
