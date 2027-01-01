// Water tanks, stair houses and air conditioners on flat roofs, placed by estimate from the outline of the building.
// Drawn by the city worker (src/chunk-worker.js), which loads this file with the road structures and passes its own tools.
const { min, max, floor, hypot } = Math;

// Roof of a new apartment tower (scripts/add-estate-walls.mjs): the lift and tank room two storeys high with a lower one beside it,
// and an open frame on the two longest walls that hides them from the ground. Sizes and places are estimates.
function estateRoof({ P, cx, cz, side, n, top, wall, inP, inOther, rect4, box, solid, eachPt }) {
  const E = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, x = P[i * 2], z = P[i * 2 + 1], dx = P[j * 2] - x, dz = P[j * 2 + 1] - z, l = hypot(dx, dz);
    E.push([l, x + dx / 2, z + dz / 2, dx / l, dz / l]);
  }
  E.sort((a, b) => b[0] - a[0]);
  const [, , , ux, uz] = E[0], fits = (x, z, a, b) => eachPt(rect4(x, z, a, b, ux, uz), (x, z) => inP(x, z, .5) && !inOther(x, z, P));
  const room = (x, z, a, b, h, c) => {
    if (!fits(x, z, a, b)) return;
    box(x, top, z, a * 2, h, b * 2, wall.map(v => v * c), ux, uz);
    box(x, top + h, z, a * 2 + .5, .25, b * 2 + .5, wall.map(v => v * .8), ux, uz);
    solid(rect4(x, z, a, b, ux, uz), x, z, hypot(a, b), top + h, { tank: 1 });
    return 1;
  };
  const a = min(4.6, side * .2), b = min(3.4, side * .15);
  for (const [s, t] of [[0, 0], [.2, 0], [-.2, 0], [0, .2], [0, -.2]]) {
    const x = cx + (ux * s - uz * t) * side, z = cz + (uz * s + ux * t) * side;
    if (!room(x, z, a, b, 5.8, .4)) continue;
    const e = a * 1.6 + .3;
    room(x + ux * e, z + uz * e, a * .6, b * .8, 3.1, .62) || room(x - ux * e, z - uz * e, a * .6, b * .8, 3.1, .62);
    break;
  }
  for (const [l, mx, mz, vx, vz] of E.slice(0, 2)) {
    if (l < 9) continue;
    const s = inP(mx - vz * .8, mz + vx * .8, 0) ? .45 : -.45, w = min(l - 2, 16), x = mx - vz * s, z = mz + vx * s;
    if (inOther(x, z, P)) continue;
    box(x, top + 2.7, z, w, .5, .5, wall, vx, vz);
    const posts = max(2, floor(w / 4) + 1);
    for (let i = 0; i < posts; i++) { const q = (i / (posts - 1) - .5) * (w - .4); box(x + vx * q, top, z + vz * q, .4, 2.7, .4, wall, vx, vz); }
  }
}
export function roofGear(TB, o) {
  if (o.est) return estateRoof(o);
  const { P, cx, cz, side, n, k, h, axis: [ux, uz], top, wall, core, hr, rnd, inP, inOther, rect4, eachPt, box, solid, wq, B } = o;
  const nearWall = (x, z, r, own) => [-r, 0, r].some(a => [-r, 0, r].some(b => inOther(x + a, z + b, own)));
  const toward = (i, f) => [cx + (P[i * 2] - cx) * f, cz + (P[i * 2 + 1] - cz) * f];
  const hv = hr(11, 13), O = [[cx, cz, side * .16 + 1]], free = (x, z, r) => O.every(([a, b, q]) => hypot(x - a, z - b) > q + r);
  if (hv < .7) {
    const [x, z] = toward(floor(rnd(cz * 17, cx * 19) * n), .45), sz = 1.2 + hv * .8, hs = sz * .5;
    if (inP(x, z, hs + .4) && eachPt(rect4(x, z, hs, hs, 1, 0), (x, z) => inP(x, z, .25)) && !nearWall(x, z, hs, P)) {
      const th = .8 + hv * .4;
      box(x, top, z, sz, th, sz, TB[14][floor(hv * 97) % TB[14].length]);
      O.push([x, z, sz]);
      solid(rect4(x, z, hs, hs, -1, 0), x, z, hs, top + th, { tank: 1 });
    }
  } else if (k == 2 && h >= 9) {
    const v = floor(hv * 7) % n, w = 3 + (hv - .7) * 3.3;
    for (const f of TB[17][16][9]) {
      const [x, z] = toward(v, f);
      if (![w / 2, 0].every(a => [1.5, 0].every(b => eachPt(rect4(x, z, a, b, ux, uz), (x, z) => inP(x, z, .3) && !inOther(x, z, P)))) || core && !free(x, z, 1.6)) continue;
      O.push([x, z, 2.6]);
      box(x, top, z, w, 2.4, 3, wall.map(c => min(1, c * 1.15)), ux, uz);
      const D = (cz - z) * ux > (cx - x) * uz ? 1 : -1, vx = -uz * D, vz = ux * D, ex = x + vx * 1.56, ez = z + vz * 1.56;
      wq(B, ex - ux * .45, ez - uz * .45, ex + ux * .45, ez + uz * .45, top, top + 2, vx, vz, TB[16][11]);
      solid(rect4(x, z, w / 2, 1.5, ux, uz), x, z, 2.6, top + 2.4);
      break;
    }
  }
  if (hr(23, 29) < .35) {
    const [x, z] = toward(floor(hr(31, 37) * n), .7);
    if (inP(x, z, .8) && !nearWall(x, z, .45, P) && free(x, z, .6)) box(x, top, z, .9, .65, .45, TB[15]);
  }
}
