// The posts of the street as the sky suit meets them (public/carjack/carjack.js keeps the list, for whoever walks).
// A walker only needs the lowest four metres of a post. Whoever flies needs its top, so each kind has the height of its drawn model:
//   lamp posts 10 m (the lamp head is at 9.91 m, src/props/streetlights.js LED_Y), signal posts 6.3 m, utility poles 11.6 m
//   (public/props/street-poles.js POLE.H), the sign post of a subway entrance 4 m. A tree trunk takes its own model's height.
// Mast arms, lamp heads, cross-arms, wires and leaves are not solid: only the shaft is (simplification).
export const TOP = { streetlights: 10, 'streetlights-tee': 10, 'traffic-light-poles': 6.3, pole: 11.6, sign: 4 };
// The walls of a subway entrance in its own axes, [u0, v0, u1, v1, half thickness]: both sides and the back, open towards the stairs.
export const CANOPY = [[-2, -2.9, -2, 2.9, 0.1], [2, -2.9, 2, 2.9, 0.1], [-2, 2.9, 2, 2.9, 0.1]];
// A steel bollard at a crossing (public/props-ext/road-covers.js bollardShape): 0.87 m above the paving, 0.18 m across at its collar.
export const BOLLARD = { r: .09, top: .87 };
// The bicycles of a public bike station (public/traffic-ext/docked-bikes.js DOCKED, WHEEL, FRONT), each a line along its frame in
// the station's own axes, [u0, v0, u1, v1, half width]: front wheel in the dock, 1.75 m long, 1.07 m to the handlebar.
const WHEEL = .55, FRONT = -.17, HALF = .875, WIDE = .28;
export const DOCKS = [[-1.35, .33], [-.45, .30], [1.35, .345]].map(([x, a]) => {
  const s = Math.sin(a), c = Math.cos(a), ox = x - s * WHEEL, oz = FRONT + c * WHEEL, h = HALF - WIDE;
  return [ox + s * h, oz - c * h, ox - s * h, oz + c * h, WIDE];
}), DOCK_TOP = 1.07;
export const BODY = .4, TALL = 1.8, STEP = .4; // the flyer: half its width, its height from the feet up, the longest step of the sweep (m)
const REACH = .75; // further than any post is thick plus BODY: a post is listed in the cells it stands in, not in the one beside it

/**
 * One frame of flight over the ground from (x0, z0) to p (y: the feet). at(x, z): the posts of the cell at that place, each
 * { ax, az, bx, bz, r, y0, t } (a line from a to b seen from above, its thickness, its foot and its top; without t it is not a post).
 * Returns true when a post was in the way: p stands beside it and v has lost its part into it, as coll.slideFlight does at a wall.
 */
export function meetPosts(at, x0, z0, p, v) {
  const dx = p.x - x0, dz = p.z - z0, n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / STEP));
  for (let i = 1; i <= n; i++) {
    let x = x0 + dx * i / n, z = z0 + dz * i / n, met = false;
    // the cells within reach of this point: up to four, each list once
    let l0 = null, l1 = null, l2 = null;
    for (let j = 0; j < 4; j++) {
      const list = at(x + (j & 1 ? REACH : -REACH), z + (j & 2 ? REACH : -REACH));
      if (!list || list === l0 || list === l1 || list === l2) continue;
      if (!j) l0 = list; else if (j === 1) l1 = list; else l2 = list;
      for (const o of list) {
        if (o.t == null || p.y > o.t || p.y + TALL < o.y0) continue;
        const ex = o.bx - o.ax, ez = o.bz - o.az, L2 = ex * ex + ez * ez, k = L2 ? Math.min(1, Math.max(0, ((x - o.ax) * ex + (z - o.az) * ez) / L2)) : 0;
        let nx = x - (o.ax + ex * k), nz = z - (o.az + ez * k);
        const d = Math.hypot(nx, nz), need = o.r + BODY;
        if (d >= need) continue;
        // dead centre: back the way it came
        if (d < 1e-4) { const s = Math.hypot(dx, dz) || 1; nx = -dx / s; nz = -dz / s; } else { nx /= d; nz /= d; }
        x += nx * (need - d + .01); z += nz * (need - d + .01);
        const into = Math.min(0, v.x * nx + v.z * nz);
        v.x -= into * nx; v.z -= into * nz; met = true;
      }
    }
    if (met) { p.x = x; p.z = z; return true; }
  }
  return false;
}
