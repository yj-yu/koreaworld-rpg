// The six towers face the lake to the southwest. The two phases
// use different forms of projecting glazing above the same street kit.
import { addBox, slab, walls } from './leveled-kit.mjs';
import { glazing } from './songdo/windows.mjs';
import { street, face, STEEL, GRAY, DARK, IVORY } from './songdo/entrances.mjs';

export const centralPark=[
  // -61,37 #9
  {phase:1,dir:'west',x:-30093,z:18768,top:163,floors:47,
    plan:[[24.4,-1.6],[1.9,24.5],[-24.2,2.0],[-1.7,-24.1]]},
  // -61,37 #14
  {phase:1,dir:'middle',x:-30018,z:18881,top:163,floors:47,
    plan:[[-2.7,1.7],[9.9,-14.2],[31.5,3.1],[11.5,28.2],[-29.3,-4.3],[-21.9,-13.6]]},
  // -60,37 #43
  {phase:1,dir:'east',x:-29923,z:18914,top:163,floors:47,
    plan:[[23.9,-2.1],[1.4,24.0],[-24.7,1.5],[-2.2,-24.6]]},
  // -60,38 #1
  {phase:2,dir:'west',x:-29846,z:19031,top:169,floors:49,
    plan:[[-4.0,-25.1],[25.6,1.1],[4.0,25.5],[-25.6,-0.7]]},
  // -60,38 #5
  {phase:2,dir:'middle',x:-29746,z:19054,top:152,floors:42,
    plan:[[-5.6,-25.2],[25.4,1.6],[4.8,25.4],[-26.2,-1.4]]},
  // -60,38 #9
  {phase:2,dir:'east',x:-29666,z:19168,top:152,floors:42,
    plan:[[-5.0,-23.8],[24.6,1.6],[6.0,23.2],[-23.6,-2.2]]},
];

// The curved glass advances 2.02 m from the wall over three floors,
// alternating with the recessed bays above and below. A separate normal
// on each edge carries the reflection around the curve.
function projecting({ b, d, pane }, { p, len, dx, dz }, i, left, count, { base, pitch, rows }) {
  const groups = Math.max(1, Math.round(len / 8.6));
  const width = len / groups;
  const depths = [0, 1.44, 2.02, 1.44, 0];
  const normals = depths.map((_, j) => {
    const slope = 2.02 * Math.PI * Math.cos(j * Math.PI / 4) / width;
    const n = Math.hypot(1, slope);
    return [(dz - dx * slope) / n, 0, (-dx - dz * slope) / n];
  });
  for (let r = 0; r < rows; r += 3) {
    const y = base + r * pitch, h = y + 3 * pitch;
    for (let k = 0; k < groups; k++) {
      const start = k * width, l = left + count * k / groups, step = count / groups;
      if ((r / 3 + k + i) % 2) {
        pane(b, face(p, start, start + width, y, h), l, l + step, r, r + 3, 0x9eb8ca);
        continue;
      }
      const at = (j, v, o = 0) => p(start + j * width / 4, v, depths[j] + o);
      for (let j = 0; j < 4; j++) {
        const x = l + step * j / 4, z = l + step * (j + 1) / 4;
        const n = [normals[j], normals[j + 1]];
        if (r < 15) {
          // The low panels have one darker operable row under the large
          // panes. Keep a shared curved seam across the whole bay.
          const v = y + pitch;
          pane(b, [at(j, y), at(j, v), at(j + 1, v), at(j + 1, y)], x, z, r, r + 1, 0xd4e7ef, n);
          pane(b, [at(j, v), at(j, h), at(j + 1, h), at(j + 1, v)], x, z, r + 1, r + 3, 0xf7fbff, n);
        } else {
          pane(b, [at(j, y), at(j, h), at(j + 1, h), at(j + 1, y)], x, z, r, r + 3, 0xf7fbff, n);
        }
        d.pushQuad(0, at(j, y, .06), at(j, y + .22, .06), at(j + 1, y + .22, .06), at(j + 1, y, .06), GRAY);
      }
      // The five points enclose a convex ledge. Close the underside as
      // well as the top, including at the lower detail level.
      for (let j = 1; j < 4; j++) {
        b.pushTri(0, at(0, h), at(j + 1, h), at(j, h), STEEL, [0, 1, 0]);
        b.pushTri(0, at(0, y), at(j, y), at(j + 1, y), DARK, [0, -1, 0]);
      }
    }
  }
}

function undulating({ b, d, pane }, { p, len }, left, count, { base, pitch, rows, peak }) {
  const swell = r => 3.6 - 3.45 * Math.sin(2 * Math.PI * r / rows);
  for (let r = 0; r < rows; r++) {
    const y = base + r * pitch, h = y + pitch, u = swell(r), v = swell(r + 1);
    const strip = (a, c, o) => [p(a, y, u + o), p(a, h, v + o), p(c, h, v + o), p(c, y, u + o)];
    pane(b, strip(0, len, 0), left, left + count, r, r + 1, 0xf4fbff);
    for (const x of [0, len]) {
      b.pushQuad(0, p(x, y), p(x, h), p(x, h, v), p(x, y, u), 0x385368);
      b.pushQuad(0, ...strip(x === 0 ? 0 : len - .29, x === 0 ? .29 : len, .12), STEEL);
      d.pushQuad(0, p(x, y, u * .54), p(x, h, v * .54), p(x, h, v * .54 + .092), p(x, y, u * .54 + .092), GRAY);
    }
    for (let j = 1; j < 10; j++) {
      const x = j * len / 10;
      const rib = j % 2 === 0;
      (rib ? b : d).pushQuad(0, ...strip(x, x + (rib ? .165 : .082), .084), rib ? DARK : STEEL);
    }
    const f = r % 3 === 0 ? .119 : .059, t = u + (v - u) * f;
    d.pushQuad(0, p(0, y, u + .07), p(0, y + pitch * f, t + .07),
      p(len, y + pitch * f, t + .07), p(len, y, u + .07), GRAY);
  }
  for (const y of [base, peak])
    b.pushQuad(0, p(0, y), p(0, y, 3.6), p(len, y, 3.6), p(len, y), STEEL);
}

function sides({ b, d, pane }, { p, quad, len }, left, count, { base, peak, pitch, rows }) {
  pane(b, face(p, 0, len, base, peak), left, left + count, 0, rows, 0xe2eff2);
  for (let k = 0; k < 6; k++) {
    const x = k * len / 6, w = len * .027;
    quad(b, x, x + w, base, peak, .28, IVORY);
    d.pushQuad(0, p(x, base), p(x, peak), p(x, peak, .28), p(x, base, .28), GRAY);
    quad(d, x + len / 12, x + len / 12 + .11, base, peak, .18, STEEL);
  }
  for (let r = 0; r < rows; r++) {
    const y = base + r * pitch;
    if (!(r % 5)) quad(b, 0, len, y, y + .62, .22, IVORY);
    else quad(d, 0, len, y, y + .12, .16, GRAY);
  }
}

function roof({ b, d, light, screen }, { plan, peak, top, phase }) {
  slab(b, plan, peak, GRAY);
  if (phase === 1) {
    // Keep the plant above the north return of the L-shaped tower.
    const cx = plan.length === 6 ? 7 : 0, cz = plan.length === 6 ? 6 : 0;
    addBox(b, cx - 6, cx + 6, peak, top - .26, cz - 4, cz + 4, STEEL);
    for (let j = -2; j <= 2; j++) {
      const x = cx + j * 2;
      addBox(d, x - .75, x + .75, top - .26, top, cz - 3, cz + 3, DARK);
    }
    for (const z of [cz - 4.07, cz + 4.07]) {
      const pt = (x, y) => [cx + x, top - y, z];
      for (let i = 0; i < 4; i++) {
        const y = .48 + i * .29;
        d.pushQuad(0, pt(-5.5, y), pt(-5.5, y + .145), pt(5.5, y + .145), pt(5.5, y), DARK);
      }
      light(b, [pt(-.36, .08), pt(-.36, .74), pt(.36, .74), pt(.36, .08)], 'red');
    }
    return;
  }
  const rotate = ([a, c]) => [.75 * a - .66 * c, .66 * a + .75 * c];
  const penthouse = [[-16, -13], [16, -13], [16, 3], [-16, 3]].map(rotate);
  walls(penthouse, ({ p, len, quad, bar }, k) => {
    const n = k % 2 === 0 ? 7 : 4;
    if (k % 2 === 0) screen(b, face(p, 0, len, peak, top), 0, 64, 33, 33);
    else quad(b, 0, len, peak, top, 0, DARK);
    for (let f = 1; f < 14; f++) {
      const y = peak + f * .665;
      quad(d, 0, len, y, y + (k % 2 ? .174 : .096), .123, STEEL);
    }
    for (let j = 0; j < n; j++) {
      const x = j * len / n;
      bar(b, x, x + (k % 2 ? .68 : .87), peak, top, .02, .55, IVORY);
      quad(d, x + .1, x + .23, peak, top, .613, GRAY);
    }
    bar(b, 0, len, top - .53, top, 0, .39, IVORY);
    if (k % 2) light(b, face(p, .42, .94, top - .48, top, .47), 'red');
    else {
      light(b, face(p, len - 1.05, len - .29, top - .72, top - .09, .48), 'red');
      for (let j = 0; j < n; j++) {
        const y = top - .43, x = (j + .5) * len / n;
        light(d, face(p, x - .22, x + .22, y, y + .26, .57), 'pearl');
      }
    }
  });
  slab(b, penthouse, top - .07, STEEL);
  for (let j = -2; j <= 2; j++) {
    const [x, z] = rotate([5 * j, 8]);
    addBox(b, x - 1.25, x + 1.25, peak, peak + 1.35, z - 1.25, z + 1.25, STEEL);
    addBox(d, x - .98, x + .98, peak + 1.35, peak + 1.56, z - .98, z + .98, DARK);
  }
}

export function parkTower(site) {
  const { plan, phase, floors, top, x } = site;
  const rows = floors - 2, base = 7.24, peak = top - (phase === 2 ? 10 : 2);
  const L = glazing({ type: 'park' + phase, seed: x, rows });
  const levels = { rows, peak, base, pitch: (peak - base) / rows };
  let first = 0;
  walls(plan, (e, i) => {
    const n = Math.max(2, Math.round(e.len / 2.65));
    const door = e.len > 23 && (i === 2 || i === 0 || (i === 3 && plan.length === 6));
    street(L, e, i, { base, door, shade: STEEL });
    if (phase === 1) projecting(L, e, i, first, n, levels);
    else if (i === 2) undulating(L, e, first, n, levels);
    else sides(L, e, first, n, levels);
    e.quad(L.b, 0, e.len, peak, peak + 1, .025, STEEL);
    first += n;
  });
  if (first > 64) throw Error('Central Park atlas overflow');
  roof(L, { ...site, peak });
  return L;
}
