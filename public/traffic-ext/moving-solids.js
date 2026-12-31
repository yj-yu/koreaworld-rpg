// Collision for the things that move or lie on the water: river buses, sightseeing boats, ferries, moored boats, the police helicopter.
// The world collider (src/streamer.js ChunkCollider) holds buildings and street fixtures, which never move. It asks this registry too
// (coll.solids), so walking, swimming, the sky suit, the parachute and the aircraft all stop at a hull, and can stand on its deck.
// A solid is a stack of flat topped convex prisms in metres: outline [side, ahead] seen from above, low and top above its origin.
// The outlines follow boat-models.js (tests/moving-solids.mjs compares them); most rails and masts are left out.
// Rooms are made of the same prisms: thin walls, and floors with an underside (low) that also stop a jumping head. A part may add
//   in: true               indoor part (wall, furniture): people are 0.22 m wide against it, so a 0.7 m doorway lets them through
//   see: true              the walking camera looks past it (bulwarks, rails, seats)
//   guard: m              stops a walker this much above its top too: nobody steps from it over the side, a jump clears it
//   room: true            ceiling of a room: the camera of whoever is under it stays in, also at an open door
//   thickness: optional vertical depth of a slab. Its underside follows the top. Leave unset for a level bottom.
//   rise: [z0, y0, z1, y1] sloping top for ramps and stairs, y0 at z0 to y1 at z1; top is the higher of the two
// b.spots = [{ at: [side, up, ahead], r, icon, name, label, run }] offers an E key action at that place (public/interact/city-interact.js).
import { CLOSED } from './cruise-plan.js';
const { abs, hypot, atan2, min, max } = Math;
const SLIM = 0.22; // half the width of a person between walls, m (estimate)

const box = (hw, z0, z1, top, low = -9, x = 0) => ({ low, top, pts: [[x - hw, z0], [x + hw, z0], [x + hw, z1], [x - hw, z1]] });
// a hull seen from above: full beam from the stern to the shoulder, then curving in to the stem
const hull = (hw, stern, shoulder, stem, top, tip = 0.1) => {
  const m = shoulder + (stem - shoulder) * 0.6, w = Math.max(0.68, (1 + tip) / 2);
  return { low: -9, top, pts: [[-hw, stern], [hw, stern], [hw, shoulder], [hw * w, m], [hw * tip, stem], [-hw * tip, stem], [-hw * w, m], [-hw, shoulder]] };
};
// thin wall along each side of an open or closed line of points, on its inner (left hand) side
const fence = (pts, th, low, top, more) => pts.slice(1).map((b, i) => {
  const a = pts[i], l = hypot(b[0] - a[0], b[1] - a[1]), nx = (a[1] - b[1]) / l * th, nz = (b[0] - a[0]) / l * th;
  return { low, top, pts: [a, b, [b[0] + nx, b[1] + nz], [a[0] + nx, a[1] + nz]], ...more };
});
const from = (x0, x1, z0, z1, low, top, more) => ({ low, top, pts: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], ...more });
const WALL = { in: true }, THING = { in: true, see: true, guard: 0.55 }, STEP = { in: true, see: true };
const slab = (x0, x1, z0, z1, low, top, o) => ({ ...box((x1 - x0) / 2, z0, z1, top, low, (x0 + x1) / 2), ...o });
// Car ferry: car deck between bulwarks, a ramp at each end (parts 0 and 1, moved by ferries.js within the outline given here, which `near` is measured from), engine casing, passenger deck with the
// saloon, sun deck round the wheelhouse, and the stairs between them
function carFerry() {
  const see = { see: true, guard: 0.55 }, wall = WALL, seat = THING, P = [], both = f => { f(1); f(-1); };
  both(k => P.push({ ...box(3, min(k * 18.5, k * 23.4), max(k * 18.5, k * 23.4), 1.445, -9, -1.85), rise: [18.5 * k, 1.445, 23.4 * k, 1.445] }));
  P.push({ low: -9, top: 1.45, pts: [[-4.8, -19.6], [4.8, -19.6], [5.5, -13.5], [5.5, 13.5], [4.8, 19.6], [-4.8, 19.6], [-5.5, 13.5], [-5.5, -13.5]] });
  both(s => { // bulwarks, tapering at the ends. Outlines run the same way round as box
    P.push(slab(min(s * 5.5, s * 5.3), max(s * 5.5, s * 5.3), -13.5, 13.5, 1.44, 2.46, see));
    both(k => { const q = [[s * 5.3, k * 13.5], [s * 5.5, k * 13.5], [s * 5.12, k * 18.2], [s * 4.92, k * 18.2]]; P.push({ low: 1.44, top: 2.46, pts: s * k > 0 ? q : q.reverse(), ...see }); });
  });
  both(k => { for (const x of [-5.22, 1.55]) P.push(box(0.16, k * 17.9 - 0.21, k * 17.9 + 0.21, 4.74, 1.44, x)); P.push(slab(1.75, 4.7, k * 19.35 - 0.04, k * 19.35 + 0.04, 1.44, 2.46, see)); });
  P.push(slab(4.35, 4.85, 11.75, 13.25, 1.44, 2.05, see), slab(4.35, 4.85, -15.75, -14.25, 1.44, 2.05, see)); // deck lockers
  P.push(slab(2.45, 5.35, -5, 5, 1.44, 3.75), slab(2.15, 5.65, -9.4, 6.6, 3.75, 3.89)); // casing, passenger deck
  P.push(slab(4.25, 5.2, 6.6, 10, 1.44, 3.89, { rise: [6.6, 3.89, 10, 1.45] }), slab(4.25, 5.2, -12.8, -9.4, 1.44, 3.89, { rise: [-12.8, 1.45, -9.4, 3.89] }), slab(2.35, 3.15, -8.9, -6, 3.89, 6.2, { rise: [-8.9, 3.89, -6, 6.2], in: true }));
  both(k => { const z = k > 0 ? 6.48 : -9.28, r = (x0, x1, z0, z1) => P.push(slab(x0, x1, min(z0, z1), max(z0, z1), 3.89, 4.94, seat)); r(2.24, 2.3, k * 5, z); r(5.5, 5.56, k * 5, z); r(2.24, 4.2, z - 0.03, z + 0.03); r(5.25, 5.56, z - 0.03, z + 0.03); });
  both(s => { const x = 3.9 + s * 1.41; P.push(slab(x - 0.04, x + 0.04, -5, 5, 3.89, 6.06, wall)); const b = 3.9 + s * 1.13; P.push(slab(b - 0.25, b + 0.25, -4.35, 4.35, 3.89, 4.33, seat)); });
  both(k => { const z = k * 4.96; P.push(slab(2.45, 3.45, z - 0.04, z + 0.04, 3.89, 6.06, wall), slab(4.35, 5.35, z - 0.04, z + 0.04, 3.89, 6.06, wall), slab(4.62, 5.26, k * 4.62 - 0.29, k * 4.62 + 0.29, 3.89, 4.89, seat)); });
  both(k => P.push(slab(3.45, 4.35, k * 4.96 - 0.04, k * 4.96 + 0.04, 5.84, 6.06, wall))); // over the doorways
  P.push(slab(2.16, 2.24, -9.3, -5, 1.44, 2.46, see), slab(2.2, 4.25, -9.34, -9.26, 1.44, 2.46, see)); // fence: no vehicle under the low passenger deck aft
  P.push(slab(2.45, 5.35, -5, 5, 6.06, 6.08, { room: true }), slab(2.05, 5.75, -6, 6, 6.06, 6.2)); // ceiling and roof of the saloon, sun deck
  both(k => { const r = (x0, x1, z0, z1) => P.push(slab(x0, x1, min(z0, z1), max(z0, z1), 6.2, 7.21, seat)); r(2.14, 2.2, k * 2.35, k * 5.91); r(5.6, 5.66, k * 2.35, k * 5.91); if (k > 0) r(2.14, 5.66, 5.85, 5.91); else r(3.2, 5.66, -5.91, -5.85); P.push(slab(2.86, 3.34, k * 3.6 - 0.24, k * 3.6 + 0.24, 6.2, 7.7, see), slab(4.45, 5.15, k * 4.6 - 0.75, k * 4.6 + 0.75, 6.2, 6.9, see)); });
  P.push(slab(2.3, 5.5, -2.35, 2.35, 6.2, 7.97)); // wheelhouse
  return P;
}
export const SHAPES = {
  // hull and deck, foredeck, bulwarks and bow rail; wheelhouse with its door at the back (boat-models.js CABIN_DOOR), fittings (boat-cabins.js); deck gear
  fishingBoat: [
    hull(1.78, -5.7, 1.2, 5.6, 0.82), { ...hull(1.76, 1.03, 1.3, 5.5, 1.37), low: 0.7, rise: [1.03, 0.82, 1.46, 1.37], see: true },
    from(1.04, 1.13, -3.6, -1.0, 0.7, 3.05, WALL), from(-1.13, -1.04, -3.6, -1.0, 0.7, 3.05, WALL), from(-1.13, 1.13, -1.09, -1.0, 0.7, 3.05, WALL), from(-1.13, -0.36, -3.62, -3.52, 0.7, 3.05, WALL), from(0.44, 1.13, -3.62, -3.52, 0.7, 3.05, WALL),
    { ...box(1.32, -3.85, -0.78, 3.13, 3.0), room: true }, { ...box(1.42, -5.5, -3.62, 2.77, 2.72), see: true },
    from(-1.04, 1.04, -1.6, -1.05, 0.7, 1.7, THING), from(-0.63, -0.21, -2.46, -1.82, 0.7, 1.52, THING), from(0.62, 1.04, -3.5, -2.3, 0.7, 1.27, THING),
    from(-0.62, 0.62, -0.37, 0.47, 0.7, 1.02, STEP), from(-0.62, 0.62, 0.73, 1.57, 0.7, 1.02, STEP), from(-1.78, -0.88, -0.45, 1.55, 0.7, 1.4, THING), from(0.9, 1.78, -0.57, -0.13, 0.7, 1.62, THING),
    from(1.11, 1.78, 1.5, 1.9, 0.7, 1.7, THING), from(0.5, 1.78, -5.7, -4.55, 0.7, 1.2, THING), from(-0.09, 0.09, 2.51, 2.69, 1.3, 5.8, THING),
    // last, so that whoever is squeezed between two things ends up on board
    ...fence([[-1.78, 1.3], [-1.78, -5.7], [1.78, -5.7], [1.78, 1.3]], 0.1, 0.7, 1.36, THING), ...fence([[1.78, 1.3], [1.16, 3.84], [0.25, 5.5], [-0.25, 5.5], [-1.16, 3.84], [-1.78, 1.3]], 0.1, 0.7, 2.05, THING),
  ],
  coastalFerry: [hull(5.42, -22.7, 9.5, 22.6, 3.0), box(5.3, -20.4, 13.2, 5.83), box(4.4, -13.4, 11.1, 8.33), box(3.9, 5.6, 11, 10.51), box(1.15, -9.4, -5.3, 11.96)],
  carFerry: carFerry(),
  riverBus: [hull(4.65, -16.7, 13.6, 18.2, 1.59, 0.7), hull(4.45, -14, 6.8, 11.7, 4.44, 0.5), box(2.5, 1.35, 7.75, 6.13)],
  riverCruiser: Object.assign([hull(6.9, -33, 16, 33, 1.75), hull(6.6, -27, 12, 22.2, 5, 0.4), hull(5.7, -21.6, 8, 17.6, 8, 0.4), box(2.85, 6.4, 12.6, 10.1)], { doors: [1, -1].map(s => ({ x: s * 6.75, z: -21.5, y: 1.75, w: 1.8 })) }), // rooms: river-cruiser-cabin.js
  cruiseShip: CLOSED, // open rooms and decks near the player: cruise-rooms.js
  helicopter: [{ ...box(1.2, -7.6, 2.7, 3.3, 0), air: true }],
};
// where people come aboard, both sides alike: side, ahead, top of the coaming above the water, width (m). The deck inside is at 3.0 m
SHAPES.coastalFerry.doors = [{ x: 5.42, z: 3.55, y: 3.33, w: 1.6 }];

const topAt = (q, a) => { if (!q.rise) return q.top; const [z0, y0, z1, y1] = q.rise; return y0 + (y1 - y0) * max(0, min(1, (a - z0) / (z1 - z0))); };

export function createSolids() {
  const list = [], hit = { nx: 0, nz: 0, depth: 0 }, shift = { x: 0, y: 0, z: 0 };
  const inside = (pts, s, a) => {
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const ex = pts[i][0] - pts[j][0], ez = pts[i][1] - pts[j][1];
      if ((s - pts[j][0]) * ez - (a - pts[j][1]) * ex > 0) return false;
    }
    return true;
  };
  // way out of a convex outline for a circle of radius r: outward normal and distance in hit, or false
  function exit(pts, s, a, r) {
    let face = -Infinity, fs = 0, fa = 0, near = Infinity, qs = 0, qa = 0;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [x0, z0] = pts[j], ex = pts[i][0] - x0, ez = pts[i][1] - z0, L = hypot(ex, ez), ns = ez / L, na = -ex / L;
      const d = (s - x0) * ns + (a - z0) * na;
      if (d >= r) return false;
      if (d > face) { face = d; fs = ns; fa = na; }
      const t = Math.max(0, Math.min(1, ((s - x0) * ex + (a - z0) * ez) / (L * L))), ps = s - x0 - ex * t, pa = a - z0 - ez * t, q = hypot(ps, pa);
      if (q < near) { near = q; qs = ps; qa = pa; }
    }
    if (face <= 1e-6) { hit.nx = fs; hit.nz = fa; hit.depth = r - face; return true; }
    if (near >= r) return false;
    hit.nx = qs / near; hit.nz = qa / near; hit.depth = r - near; return true;
  }
  const api = {
    list,
    /** craft, id: 내구도(vehicle-wear.js)가 있는 탈것의 종류와 이름표 */
    add(parts, craft, id) {
      // Bound each prism while computing hull reach. A walk-in ship has hundreds of parts.
      // Car decks append movable obstacles later. Test parts beyond near.length in full.
      let reach = 0;
      const near = new Float32Array(parts.length * 4);
      for (let i = 0; i < parts.length; i++) {
        let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
        for (const q of parts[i].pts) {
          const x = q[0], z = q[1];
          reach = max(reach, hypot(x, z));
          x0 = min(x0, x); x1 = max(x1, x); z0 = min(z0, z); z1 = max(z1, z);
        }
        const e = i * 4;
        near[e] = x0 - .01; near[e + 1] = x1 + .01;
        near[e + 2] = z0 - .01; near[e + 3] = z1 + .01;
      }
      const b = { parts, craft, id, near, reach, on: false, x: 0, y: 0, z: 0, fx: 0, fz: 1, ahead: 0, side: 0, spots: null };
      list.push(b); return b;
    },
    remove(b) { const i = list.indexOf(b); if (i >= 0) list.splice(i, 1); },
    /** Put a solid at (x, y, z), its bow towards (fx, fz). Whoever stands on the deck moves along.
     *  ahead, side: how far the deck climbs per metre towards the bow and towards +side while the boat pitches and rolls */
    move(b, x, y, z, fx, fz, ahead = 0, side = 0) {
      const st = globalThis.__game?.st, jump = !b.on || abs(x - b.x) + abs(z - b.z) > 20;
      if (st && !jump) {
        const turn = atan2(fx * b.fz - fz * b.fx, fx * b.fx + fz * b.fz);
        const carry = (p, reach) => {
          const top = api.topOf(b, p.x, p.z, p.y + 0.3);
          if (!(top >= p.y - reach)) return false;
          const dx = p.x - b.x, dz = p.z - b.z, a = dx * b.fx + dz * b.fz, s = dx * b.fz - dz * b.fx;
          const nx = x + a * fx + s * fz, nz = z + a * fz - s * fx, up = y - b.y + a * (ahead - b.ahead) + s * (side - b.side);
          shift.x = nx - p.x; shift.y = up; shift.z = nz - p.z; p.x = nx; p.z = nz; p.y += up; return true;
        };
        // a jump on deck still travels with the boat
        if (st.mode === 'walk' && st.pos && carry(st.pos, 2)) {
          st.yaw += turn; st.camYaw += turn; const by = st.carried ||= { x: 0, z: 0 }; by.x += shift.x; by.z += shift.z; // people/player.js: no steps for this
          // some boats move after the walker and the camera were placed for this frame
          const g = globalThis.__game;
          for (const o of [g.getPerson?.(), g.camera]) if (o?.position) { o.position.x += shift.x; o.position.y += shift.y; o.position.z += shift.z; }
        }
        if (st.car?.pos && carry(st.car.pos, 0.3)) st.car.yaw += turn;
      }
      b.x = x; b.y = y; b.z = z; b.fx = fx; b.fz = fz; b.ahead = ahead; b.side = side; b.on = true;
    },
    near(p, r) { for (const b of list) if (b.on && hypot(p.x - b.x, p.z - b.z) < b.reach + r) return true; return false; },
    topOf(b, x, z, limit) {
      let best = -Infinity; const dx = x - b.x, dz = z - b.z;
      if (abs(dx) > b.reach || abs(dz) > b.reach) return best;
      const a = dx * b.fx + dz * b.fz, s = dx * b.fz - dz * b.fx;
      const y0 = b.y + a * b.ahead + s * b.side;
      for (let i = 0, N = b.near, L = b.parts; i < L.length; i++) { const e = 4 * i; if (s < N[e] || s > N[e + 1] || a < N[e + 2] || a > N[e + 3]) continue; const p = L[i]; if (p.air || y0 + p.top <= best) continue; const y = y0 + topAt(p, a); if (y > best && y <= limit && inside(p.pts, s, a)) best = y; }
      return best;
    },
    /** Lowest underside (ceiling, upper deck) over (x, z) between the heights y0 and y1, else Infinity */
    ceil(x, z, y0, y1) {
      let best = Infinity;
      for (const b of list) {
        const dx = x - b.x, dz = z - b.z; if (!b.on || abs(dx) > b.reach || abs(dz) > b.reach) continue;
        const a = dx * b.fx + dz * b.fz, s = dx * b.fz - dz * b.fx, up = b.y + a * b.ahead + s * b.side;
        for (let i = 0, N = b.near; i < b.parts.length; i++) {
          const e = i * 4;
          if (e < N.length && (s < N[e] || s > N[e + 1] || a < N[e + 2] || a > N[e + 3])) continue;
          const q = b.parts[i], y = up + (q.thickness ? topAt(q, a) - q.thickness : q.low);
          if (y > y0 && y < y1 && y < best && inside(q.pts, s, a)) best = y;
        }
      }
      return best;
    },
    /** How much of the line from p to p + (dx, dy, dz) is clear for the camera, 0 to 1 */
    sight(p, dx, dy, dz) {
      let clear = 1; const len = hypot(dx, dy, dz);
      for (const b of list) {
        const ox = p.x - b.x, oz = p.z - b.z; if (!b.on || abs(ox) > b.reach + len || abs(oz) > b.reach + len) continue;
        const a = ox * b.fx + oz * b.fz, s = ox * b.fz - oz * b.fx, da = dx * b.fx + dz * b.fz, ds = dx * b.fz - dz * b.fx;
        const y = p.y - b.y - a * b.ahead - s * b.side, dyl = dy - da * b.ahead - ds * b.side;
        // Reject only when the entire camera segment misses a part's local bounds.
        const s0 = min(s, s + ds), s1 = max(s, s + ds), a0 = min(a, a + da), a1 = max(a, a + da);
        part: for (let n = 0, N = b.near; n < b.parts.length; n++) {
          const e = n * 4;
          if (e < N.length && (s1 < N[e] || s0 > N[e + 1] || a1 < N[e + 2] || a0 > N[e + 3])) continue;
          const q = b.parts[n];
          if (q.see) continue;
          if (q.room && y < q.low && y > q.low - 3 && inside(q.pts, s, a)) for (let i = 0, j = q.pts.length - 1; i < q.pts.length; j = i++) {
            const ex = q.pts[i][0] - q.pts[j][0], ez = q.pts[i][1] - q.pts[j][1], v = ds * ez - da * ex;
            if (v > 1e-9) clear = min(clear, ((a - q.pts[j][1]) * ex - (s - q.pts[j][0]) * ez) / v);
          }
          let t0 = 0, t1 = clear;
          // cut the line by one face: v is how far outside it starts, dv how fast that grows
          const cut = (v, dv) => { if (abs(dv) < 1e-9) return v <= 0; const t = -v / dv; if (dv < 0) t0 = max(t0, t); else t1 = min(t1, t); return t0 < t1; };
          const k = q.rise ? (q.rise[3] - q.rise[1]) / (q.rise[2] - q.rise[0]) : 0;
          if (!cut(q.low - y, -dyl) || !cut(y - q.top, dyl)) continue;
          if (k || q.thickness) {
            const above = k ? y - q.rise[1] - (a - q.rise[0]) * k : y - q.top, dy = dyl - da * k;
            if (!cut(above, dy) || q.thickness && !cut(-above - q.thickness, -dy)) continue;
          }
          for (let i = 0, j = q.pts.length - 1; i < q.pts.length; j = i++) {
            const [x0, z0] = q.pts[j], ex = q.pts[i][0] - x0, ez = q.pts[i][1] - z0;
            if (!cut((s - x0) * ez - (a - z0) * ex, ds * ez - da * ex)) continue part;
          }
          if (t0 > 0) clear = t0; // a line that starts inside a part is not stopped by it
        }
      }
      return clear;
    },
    /** The solid whose deck p stands on, or null */
    under(p, reach = 0.6) { for (const b of list) if (b.on && api.topOf(b, p.x, p.z, p.y + 0.3) >= p.y - reach) return b; return null; },
    /** World position of the place [side, up, ahead] on a solid */
    place(b, [s, up, a], o = {}) { o.x = b.x + a * b.fx + s * b.fz; o.z = b.z + a * b.fz - s * b.fx; o.y = b.y + up + a * b.ahead + s * b.side; return o; },
    /** Highest deck or roof at (x, z) that is no higher than limit, else -Infinity */
    top(x, z, limit) { let best = -Infinity; for (const b of list) if (b.on) { const y = api.topOf(b, x, z, limit); if (y > best) best = y; } return best; },
    /** Push p out sideways, like ChunkCollider.push. fromY: the height before this step, so a descent from above lands on the deck */
    push(p, r, y, fromY, out) {
      let any = null;
      for (const b of list) {
        if (!b.on || abs(p.x - b.x) > b.reach + r || abs(p.z - b.z) > b.reach + r) continue;
        for (let i = 0, N = b.near, L = b.parts; i < L.length; i++) {
          const ox = p.x - b.x, oz = p.z - b.z, a = ox * b.fx + oz * b.fz, s = ox * b.fz - oz * b.fx, e = 4 * i;
          if (s < N[e] - r || s > N[e + 1] + r || a < N[e + 2] - r || a > N[e + 3] + r) continue;
          const q = L[i], up = b.y + a * b.ahead + s * b.side, top = up + topAt(q, a);
          if (y > top + (q.guard || 0) || y < (q.thickness ? top - q.thickness : up + q.low) || !q.air && fromY > y && fromY >= top) continue;
          if (!exit(q.pts, s, a, q.in ? min(r, SLIM) : r)) continue;
          const nx = hit.nx * b.fz + hit.nz * b.fx, nz = -hit.nx * b.fx + hit.nz * b.fz, d = hit.depth + 0.01;
          p.x += nx * d; p.z += nz * d; out.nx = nx; out.nz = nz; out.b = b; any = out;
        }
      }
      return any;
    },
  };
  return api;
}
/** The registry of the running game's collider (made on first use), or null before there is one */
export function solidsOf(coll = globalThis.__game?.streamer?.collider) { return coll ? coll.solids ||= createSolids() : null; }
