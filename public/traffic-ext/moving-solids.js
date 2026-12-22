// Collision for the things that move or lie on the water: river buses, sightseeing boats, ferries, moored boats, the police helicopter.
// The world collider (src/streamer.js ChunkCollider) holds buildings and street fixtures, which never move. It asks this registry too
// (coll.solids), so walking, swimming, the sky suit, the parachute and the aircraft all stop at a hull, and can stand on its deck.
// A solid is a stack of flat topped convex prisms in metres: outline [side, ahead] seen from above, low and top above its origin.
// The outlines follow boat-models.js (tests/moving-solids.mjs compares them); rails, masts and bulwarks are left out.
const { abs, hypot, atan2 } = Math;

const box = (hw, z0, z1, top, low = -9, x = 0) => ({ low, top, pts: [[x - hw, z0], [x + hw, z0], [x + hw, z1], [x - hw, z1]] });
// a hull seen from above: full beam from the stern to the shoulder, then curving in to the stem
const hull = (hw, stern, shoulder, stem, top, tip = 0.1) => {
  const m = shoulder + (stem - shoulder) * 0.6, w = Math.max(0.68, (1 + tip) / 2);
  return { low: -9, top, pts: [[-hw, stern], [hw, stern], [hw, shoulder], [hw * w, m], [hw * tip, stem], [-hw * tip, stem], [-hw * w, m], [-hw, shoulder]] };
};
export const SHAPES = {
  fishingBoat: [hull(1.78, -5.7, 1.2, 5.6, 0.82), box(1.3, -3.7, -0.9, 3.13)],
  coastalFerry: [hull(5.42, -22.7, 9.5, 22.6, 3.0), box(5.3, -20.4, 13.2, 5.83), box(4.4, -13.4, 11.1, 8.33), box(3.9, 5.6, 11, 10.51), box(1.15, -9.4, -5.3, 11.96)],
  carFerry: [box(5.5, -19.6, 19.6, 1.45), box(3, -23.4, 23.4, 1.44, -9, -1.85), box(1.75, -6.6, 6.6, 6.2, -9, 3.9), box(1.85, -2.9, 2.9, 7.97, -9, 3.9)],
  riverBus: [hull(4.86, -16, 13, 17.4, 1.59, 0.7), hull(4.6, -13.4, 6.5, 11.2, 4.44, 0.5), box(2.6, 1.3, 7.4, 6.13)],
  riverCruiser: [hull(6.8, -23.8, 10.5, 23.8, 1.75), hull(6.5, -21.6, 9.5, 15.5, 4.8, 0.4), hull(5.6, -16.6, 6, 11.3, 7.43, 0.4), box(2.75, 3.2, 8.9, 9.48)],
  helicopter: [{ ...box(1.2, -7.6, 2.7, 3.3, 0), air: true }],
};

export function createSolids() {
  const list = [], hit = { nx: 0, nz: 0, depth: 0 };
  const inside = (pts, s, a, pad = 0) => {
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const ex = pts[i][0] - pts[j][0], ez = pts[i][1] - pts[j][1];
      if ((s - pts[j][0]) * ez - (a - pts[j][1]) * ex > pad * hypot(ex, ez)) return false;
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
    add(parts) {
      let reach = 0; for (const p of parts) for (const q of p.pts) reach = Math.max(reach, hypot(...q));
      const b = { parts, reach, on: false, x: 0, y: 0, z: 0, fx: 0, fz: 1 };
      list.push(b); return b;
    },
    remove(b) { const i = list.indexOf(b); if (i >= 0) list.splice(i, 1); },
    /** Put a solid at (x, y, z), its bow towards (fx, fz). Whoever stands on the deck moves along. */
    move(b, x, y, z, fx, fz) {
      const st = globalThis.__game?.st, jump = !b.on || abs(x - b.x) + abs(z - b.z) > 20;
      if (st && !jump) {
        const turn = atan2(fx * b.fz - fz * b.fx, fx * b.fx + fz * b.fz);
        const carry = (p, reach) => {
          const top = api.topOf(b, p.x, p.z, p.y + 0.3);
          if (!(top >= p.y - reach)) return false;
          const dx = p.x - b.x, dz = p.z - b.z, a = dx * b.fx + dz * b.fz, s = dx * b.fz - dz * b.fx;
          p.x = x + a * fx + s * fz; p.z = z + a * fz - s * fx; p.y += y - b.y; return true;
        };
        // a jump on deck still travels with the boat
        if (st.mode === 'walk' && st.pos && carry(st.pos, 2)) { st.yaw += turn; st.camYaw += turn; }
        if (st.car?.pos && carry(st.car.pos, 0.3)) st.car.yaw += turn;
      }
      b.x = x; b.y = y; b.z = z; b.fx = fx; b.fz = fz; b.on = true;
    },
    near(p, r) { for (const b of list) if (b.on && hypot(p.x - b.x, p.z - b.z) < b.reach + r) return true; return false; },
    topOf(b, x, z, limit) {
      let best = -Infinity; const dx = x - b.x, dz = z - b.z;
      if (abs(dx) > b.reach || abs(dz) > b.reach) return best;
      const a = dx * b.fx + dz * b.fz, s = dx * b.fz - dz * b.fx;
      for (const p of b.parts) { const y = b.y + p.top; if (!p.air && y > best && y <= limit && inside(p.pts, s, a)) best = y; }
      return best;
    },
    /** Highest deck or roof at (x, z) that is no higher than limit, else -Infinity */
    top(x, z, limit) { let best = -Infinity; for (const b of list) if (b.on) { const y = api.topOf(b, x, z, limit); if (y > best) best = y; } return best; },
    /** Push p out sideways, like ChunkCollider.push. fromY: the height before this step, so a descent from above lands on the deck */
    push(p, r, y, fromY, out) {
      let any = null;
      for (const b of list) {
        if (!b.on || abs(p.x - b.x) > b.reach + r || abs(p.z - b.z) > b.reach + r) continue;
        for (const q of b.parts) {
          const top = b.y + q.top;
          if (y > top || y < b.y + q.low || !q.air && fromY > y && fromY >= top) continue;
          const dx = p.x - b.x, dz = p.z - b.z;
          if (!exit(q.pts, dx * b.fz - dz * b.fx, dx * b.fx + dz * b.fz, r)) continue;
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
