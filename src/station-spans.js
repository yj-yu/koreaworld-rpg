// Elevated structures with empty space beneath them. Loaded in the worker
// for station canopies and lots with authored rooftop geometry only.
const {min,max} = Math, INF = 1e9;

// Dobongsan station has two different clearances above the platforms.
export function canopy(ST, P, x0, z0, x1, z1, gmax, s, PALETTE, AR, inP, isNear, coll,
  cap, wallB, sdir, wq, mix, ht, box, mkC, rect4) {
  const n = P.length / 2;
  const cl = z0 >= ST[0][2] && z1 <= ST[0][3] && z1 >= ST[0][4] ? ST.slice(1).find(([a, b, c, d]) => x0 >= a && x1 <= b && z1 - z0 > c && z1 - z0 < d)?.[4] : 0;
  if (cl) {
    const ry = gmax + cl, rc = PALETTE[cl == 4 ? 1 : 2], ori = s < 0 ? -1 : 1;
    cap(P, ry, -1, rc, undefined, cap(P, ry + .3, 1, rc));
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ax = P[i * 2], az = P[i * 2 + 1], bx = P[j * 2], bz = P[j * 2 + 1], [ux, uz, L] = sdir(ax, az, bx, bz);
      if (L >= .05) wq(wallB, ax, az, bx, bz, ry, ry + .3, ori * uz, -ori * ux, rc);
    }
    for (let z = z0 + 8; z < z1 - 5; z += isNear ? 16 : 32) {
      let lo = INF, hi = -INF;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const az = P[j * 2 + 1], bz = P[i * 2 + 1];
        if ((az > z) != (bz > z)) { const x = mix(P[j * 2], P[i * 2], (z - az) / (bz - az)); lo = min(lo, x); hi = max(hi, x); }
      }
      if (hi - lo < 1) continue;
      for (const f of cl == 6 ? AR[10] : [.5]) {
        const x = mix(lo, hi, f);
        if (!inP(x, z)) continue;
        const y = ht(x, z) - .2;
        box(wallB, x, y, z, .4, ry - y, .4, PALETTE[3]);
        if (isNear) coll.push(mkC(rect4(x, z, .2, .2, 1, 0), x - .2, z - .2, x + .2, z + .2, ry));
      }
    }
    return true;
  }
}

// Polygons, in world coordinates, are baked from the very same rings as
// the Blender cladding. Roof terraces may have a concave outline.
export function spans(crown, x0, z0, datum, wallB, rc, coll, cap, sdir, wq, mkC, polyBB) {
  for (const [Q, low, high, tint] of crown.pieces) {
    const y0 = datum + low, y1 = datum + high;
    for (let i = 0; i < Q.length; i += 2) {
      const j = (i + 2) % Q.length;
      const [dx, dz] = sdir(Q[i], Q[i+1], Q[j], Q[j+1]);
      wq(wallB, Q[i], Q[i+1], Q[j], Q[j+1], y0, y1, dz, -dx, tint);
    }
    cap(Q, y0, -1, tint, undefined, cap(Q, y1, 1, rc));
    if (coll) coll.push(mkC(Q, ...polyBB(Q), y1, { bx: x0, bz: z0, rt: y0 }));
  }
}

export function fit(spec, height, n) {
  if (spec && Math.abs(spec.height - height) < .05 && (spec.fitted || spec.pieces && n === spec.corners)) return spec;
}

// Scan the handful of registered roofs once, including on tiles with
// hundreds of parcels. The caller owns the freshly decoded buildings array.
// For surveyed towers keep the source record and substitute a lobby only
// in this working set, before occlusion, facade and shop calculations.
export function fitLots(buildings, parts) {
  if (!parts) return;
  const sites = {};
  for (const i in parts) {
    const b = buildings[i], spec = b && fit(parts[i], b.h, b.pts.length >> 1);
    if (!spec) continue;
    const hasDeck = spec.fitted && spec.deck != null;
    if (hasDeck) {
      if (!spec.glassLobby || spec.corners !== b.pts.length / 2 ||
          !Number.isFinite(spec.deck) || spec.deck < 6.5 ||
          // A decoded decimetre height can round above the same decimal in JSON.
          spec.deck >= Math.min(b.h, spec.height)) continue;
      buildings[i] = { ...b, h: spec.deck, hEst: 1 };
    }
    // The full-size model starts above this lobby. It supplies the crown
    // (bit 0) and the upper floor count (4-11), but not the shopfront.
    sites[i] = (hasDeck || b.h === 6.5) && spec.glassLobby ? { ...spec, replaced: 0xff1 } : spec;
  }
  return sites;
}

export function mark(host, spec) {
  host.fittedRoof = true;
  host.porch = spec.porch;
  // A setback in front of a shop can have an authored sign above it.
  // Only glazed lobbies reserve the matching span on the wall itself.
  if (spec.glassLobby) host.glassLobby = true;
  if (spec.pieces) host.openCrown = true;
}
