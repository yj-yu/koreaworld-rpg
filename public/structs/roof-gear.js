// Water tanks, stair houses and air conditioners on flat roofs, placed by estimate from the outline of the building.
// Drawn by the city worker (src/chunk-worker.js), which loads this file with the road structures and passes its own tools.
const { min, floor, hypot } = Math;
export function roofGear(TB, { P, cx, cz, side, n, k, h, axis: [ux, uz], top, wall, core, hr, rnd, inP, nearWall, inOther, toward, rect4, eachPt, box, solid, wq, B }) {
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
