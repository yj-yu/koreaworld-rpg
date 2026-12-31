// Pale de CZ. The KR outline describes the plot, not the split in
// the upper floors. The wave along its sides and the two canopies are
// estimated from the operator's photo looking west along the beach.
import { addBox, addStrut } from '../leveled-kit.mjs';
import { pane, parapet, prism, rect, rib, wallFrame } from '../modern-kit.mjs';
import { lodging } from './hotel-glass.mjs';

const CREAM = 0xccc8b9, METAL = 0x90979b, EDGE = 0x363e49, VENT = 0x7c6c6b;
const STONE = 0xb19f95, BRONZE = 0x927e63, SILL = 8.7, FLOORS = 16, H = 2.97;
const TOP = SILL + H * FLOORS;

function trellis({ b, d, light }, x, z, w) {
  const y = TOP + 2.19;
  addBox(b, x - w * .31, x + w * .31, TOP, y, z - 6.3, z + 1.2, VENT);
  // The top is open steel on one side, with a pair of cantilevered
  // shades. Keep the purlins and triangular cross braces at street LOD.
  for (const r of [-7, -3, .4, 4.6]) addBox(b, x - w / 2, x + w / 2, y, y + .31, z + r, z + r + .2, EDGE);
  for (let i = 0; i <= 8; i++) {
    const u = x + w * (i / 8 - .5);
    addBox(b, u - .12, u + .12, y + .27, y + .48, z - 8, z + 6.5, METAL);
    for (const s of [-1, 1]) addStrut(d, [u, y + .46, z - .7], [u, y + 1.41, z - .7 + s * 5.7], .095, CREAM);
    if (i === 0 || i === 8 || i === 4) {
      addBox(b, u - .1, u + .1, TOP, y, z - 3.22, z - 2.95, EDGE);
      addStrut(d, [u, TOP + .3, z - 3], [u, y + .23, z + 4.59], .125, METAL);
    }
  }
  const face = wallFrame([x + w / 2, z + 4.9], [x - w / 2, z + 4.9]);
  light(b, face, .3, w - .3, y + .06, y + .23, .02, 0xede5cc, 1);
  addBox(b, x - w * .48, x + .84, y + 1.32, y + 1.68, z - 6.8, z + 5.45, EDGE);
  addBox(d, x - w * .48, x + .84, y + 1.67, y + 1.72, z - 6.8, z + 5.45, METAL);
}

// The sea front is almost flat. The returns undulate and the roof
// sets back at the notch, leaving a slit between the highest suites.
function wing(hotel, x, west) {
  const { b, d, rooms, light } = hotel;
  const end = west ? 34.82 : 35.18;
  const side = dx => [x + dx, end];
  const plan = [[x - 21.3, -32.5], [x + 21.3, -32.5], [x + 22, -17.3],
    [x + 21.48, -6.7], [x + 22.7, 3.3], [x + 23.38, 15.4], [x + 22.85, 23.8],
    [x + 23, 32.82], side(17.86), side(-17.86), [x - 22.6, 32.55], [x - 23.5, 22.6],
    [x - 23.12, 10.9], [x - 21.5, 1.55], [x - 21.68, -8.45], [x - 22.67, -17.3]];
  const neck = TOP - 2 * H;
  const notch = (j, p) => j === 3 || j === 13 ? [p, [x + (j === 3 ? 13 : -13), p[1]],
    [x + (j === 3 ? 13 : -13), plan[j + 1][1]]] : [p];
  const cap = plan.flatMap((p, i) => notch(i, p));
  prism(b, plan, SILL, neck, 0x476677, { roofHex: 0xa4a6a3 });
  prism(b, cap, neck, TOP, VENT, { roofHex: 0x848c89 });
  for (let j = 0; j < plan.length; j++) {
    const f = wallFrame(plan[j], plan[(j + 1) % plan.length]);
    const sea = j === 8, endWall = sea || j === 0;
    const cut = j === 3 || j === 13, rows = cut ? FLOORS - 2 : FLOORS;
    const bays = Math.max(1, Math.round(f.L / 3.67));
    const col = (j + (west ? 3 : 0)) % (17 - bays);
    if (!sea) rooms(f, SILL, cut ? neck : TOP, bays, rows, { column: col, tint: j % 3 ? 0xf1faff : 0xc5dbe9 });
    if (cut) {
      const g = notch(j, plan[j]);
      rooms(wallFrame(g[1], g[2]), neck + .42, TOP - .26, 3, 2, { column: col });
      for (const y of [neck, neck + H]) rib(b, f, 0, f.L, y, y + .3, -8, .17, METAL);
      pane(b, f, 0, f.L, neck, neck + .98, .19, 0x607883);
    }
    for (let r = 0; r < rows; r++) {
      const y = SILL + r * H;
      if (r % 2 === 0) {
        // Narrow shadow at the stacked balcony sill. It is visible
        // from the sand and must not disappear at the detail boundary.
        const dir = endWall || (j + r) % 3 === 0;
        pane(b, f, 0, f.L, y + .03, y + .19, .31, EDGE);
        if (dir) pane(b, f, 0, f.L, y + .21, y + (sea ? 1.34 : .82), .15, 0x819ba2);
        if (endWall) rib(d, f, 0, f.L, y, y + .13, 0, .49, METAL, { ends: false });
      } else {
        pane(d, f, 0, f.L, y, y + (sea ? .79 : .11), .22, 0x6d8891);
      }
    }
    if (endWall) {
      if (sea) {
        for (let k = 0; k < 3; k++) {
          const u = k * 12.12;
          pane(b, f, u, u + 11.47, SILL, TOP - .33, .088, 0x80a6af);
          for (let l = 0; l < FLOORS; l += 2) {
            const y = SILL + l * H;
            rooms(f, y + 1.34, y + 1.84 * H, 3, 2, { column: k * 4 + (west ? 1 : 3), floor: l, u0: u, u1: u + 11.47, depth: .11 });
          }
        }
      }
      for (let k = 1; k < bays * 2; k++)
        pane(d, f, k * f.L / (bays * 2) - .044, k * f.L / (bays * 2) + .044, SILL, TOP, .125, METAL);
    } else if ([2, 4, 7, 10, 13, 15].includes(j)) {
      rib(b, f, 0, 1.52, SILL, TOP, 0, .23, STONE);
      for (let i = 0; i < FLOORS; i++) {
        const y = SILL + H * i;
        pane(b, f, .18, 1.34, y + .33, y + 2.34, .26, VENT);
        for (const s of [.42, 1.26, 2.11]) pane(d, f, .14, 1.4, y + s, y + s + .14, .31, CREAM);
      }
    }
    rib(b, f, 0, f.L, TOP - .27, TOP + .58, -.56, .27, METAL);
    if (sea) {
      light(b, f, 0, f.L, TOP - .22, TOP - .13, .3, CREAM, 1);
      for (const u of [2.4, 13.2, 27.65, 33.4])
        rib(d, f, u, u + .28, TOP, TOP + 1.66, -.29, -.06, CREAM);
    }
  }
  trellis(hotel, x, 22.95, 33.5);
  trellis(hotel, x + (west ? -2 : 2), -20.2, 22);
  for (const sign of [-1, 1]) {
    const u = x + sign * 7.3;
    addBox(b, u - 3, u + 3, TOP, TOP + .83, -7.6, 5.6, METAL);
    for (let j = 0; j < 3; j++) {
      const z = -6.7 + 4.1 * j;
      addBox(d, u - 2.49, u + 2.49, TOP + .83, TOP + .99, z, z + 3.54, EDGE);
    }
  }
  return { pts: plan, h: TOP };
}

function arcade({ b, d, light, lobby }, west) {
  const x0 = west ? -59.6 : 9.2, x1 = west ? -9.2 : 59;
  const plan = rect(x0, x1, -32.1, 35.7);
  prism(b, plan, -4, SILL, EDGE, { roofHex: METAL });
  for (let i = 0; i < plan.length; i++) {
    const f = wallFrame(plan[i], plan[(i + 1) % plan.length]);
    const n = i % 2 ? 14 : 10;
    // On the raster-only walk the east half is almost two metres
    // below the anchor. With the beach profile it drops less than
    // a metre, but slopes upward on the north. Fit both profiles.
    const sill = u => {
      const [x, , z] = f.at(u, 0);
      const east = -.23 - .045 * Math.max(0, x - 22) - .022 * Math.max(0, z - 18);
      return Math.min(east, -.25 - .022 * Math.max(0, z));
    };
    const grade = u => {
      const [x, , z] = f.at(u, 0);
      return Math.max(.2 - .047 * Math.max(0, x - 20) - .014 * Math.max(0, z - 16), .18 - .029 * z);
    };
    const outside = i === 2 || i === (west ? 3 : 1);
    const doors = i === 2 ? [1, 4, 7] : [2, n - 3];
    lobby(f, sill, 4.31, n, { seed: i, doors, grade, trim: CREAM, tint: 0xbfb1aa });
    lobby(f, 4.42, SILL, n, { seed: i + 2, trim: METAL, tint: 0xd7c0b3 });
    rib(b, f, 0, f.L, 4.3, 4.53, 0, .63, BRONZE);
    light(b, f, 0, f.L, 4.34, 4.45, .65, 0xf5dec1);
    rib(b, f, 0, f.L, SILL - .36, SILL + .08, 0, 1.07, CREAM);
    if (!outside) continue;
    for (let j = 0; j < n; j++) {
      const u = j * f.L / n, v = u + f.L / n, mid = (u + v) * .5, low = sill(mid), y = grade(mid);
      const trim = [BRONZE, 0x415351, EDGE][j % 3];
      rib(d, f, u, u + .23, low, 4.3, 0, .36, trim);
      pane(b, f, u, v, y + 2.97, Math.min(4.31, y + 3.52), .21, trim);
      pane(d, f, u, v, y + 2.88, y + 2.96, .39, METAL);
      for (const a of [.33, .67]) {
        const t = u + (v - u) * a;
        pane(d, f, t, t + .09, y + 2.94, 4.31, .33, BRONZE);
      }
      if (!doors.includes(j)) {
        pane(b, f, u + .05, v - .04, low - .34, y + .46, .19, STONE);
        rib(d, f, u, v, y + .42, y + .58, .09, .42, CREAM);
        pane(d, f, mid - .05, mid + .05, y + .59, y + 2.88, .22, METAL);
        // Interior display bands and a short menu board under glass.
        if (j % 2) {
          pane(d, f, u + .55, u + 1.31, y + 1.07, y + 2.28, .12, 0xc9bea7);
          for (let k = 0; k < 4; k++) pane(d, f, u + .62, u + 1.23, y + 1.33 + k * .15, y + 1.37 + k * .15, .15, trim);
        }
      } else {
        for (const a of [u + .46, v - .7]) {
          rib(b, f, a, a + .24, low - .16, y + 3, 0, .44, trim);
          light(d, f, a + .065, a + .17, y + 1.56, y + 2.48, .47, CREAM, 0);
        }
      }
    }
    // The diagonal lattice starts above the doors.
    for (let j = 0; j < n; j++) {
      const u = j * f.L / n, v = u + f.L / n;
      for (const [a, c] of [[u, v], [v, u]]) addStrut(b, f.at(a, 2.87, .81), f.at(c, SILL - .25, .81), .14, CREAM);
    }
  }
  return { pts: plan, h: SILL };
}

export function pale() {
  const hotel = lodging({ seed: 200907, glass: [96, 147, 169], occupied: .21 });
  const { b, d, lobby } = hotel;
  const court = rect(-9.2, 9.2, -32.1, -9.6);
  prism(b, court, -4, SILL, VENT, { roofHex: METAL });
  parapet(d, court, SILL, .73, METAL);
  const entrance = wallFrame([9.2, -9.6], [-9.2, -9.6]);
  lobby(entrance, -.21, 4.44, 5, { doors: [2], trim: METAL });
  lobby(entrance, 4.5, 8.3, 5);
  rib(b, entrance, 0, entrance.L, 4.34, 4.83, 0, 9.7, BRONZE);
  hotel.light(b, entrance, .04, entrance.L - .04, 4.33, 4.47, 9.72, 0xf5dec1);
  const posts = [];
  for (const s of [-1, 1]) {
    const x = 6.26 * s;
    addBox(b, x - .28, x + .28, -.6, 4.34, -1.43, -.91, STONE);
    posts.push([x - .28, x + .28, -1.43, -.91, 4.34]);
    for (let i = 0; i < 8; i++) {
      const z = 4.26 * i + 2;
      addBox(b, x - .19, x + .19, -.41, 4.08, z, z + .41, METAL);
      posts.push([x - .19, x + .19, z, z + .41, 4.08]);
      addBox(b, Math.min(9.2 * s, x) - .24, Math.max(9.2 * s, x) + .24, 4.07, 4.26, z - .22, z + 3.79, i % 2 ? CREAM : BRONZE);
    }
  }
  const coll = [arcade(hotel, true), arcade(hotel, false), { pts: court, h: SILL },
    wing(hotel, -34.7, true), wing(hotel, 34.4, false), ...posts];
  return { ...hotel, site: {
    id: 'haeundae-pale-de-cz', name: '팔레드시즈 콘도', en: 'Palé de CZ',
    lat: 35.160209, lon: 129.166574, ry: -.0485, footprint: rect(-60.1, 59.4, -32.9, 36.9),
    coll, preserveRelief: true,
    // A narrow DEM ridge between the east end and the LCT return.
    // Interpolate only the isolated row, preserving marine cells and
    // the lower sand profile supplied by map tiles.
    pads: [{ level: 5, cutOnly: true, needsDem: true,
      nodes: [-1, -1, -1, -1, 0, 1, 3, 5].map((rise, i) => [193180 + 10 * i, 267060, rise]) }],
    treeCircles: [[-34, -13, 32], [-34, 15, 33], [34, -13, 32], [34, 15, 33], [0, -18, 16]],
    notes: 'Two glazed wings over a diagonal shopfront lattice, open central forecourt, staggered screen walls and canopy trusses. Footprint fitted to the local KR map (OpenStreetMap contributors, ODbL). Operator imagery used for observation only. Dimensions, rear wing layout and window lighting estimated.'
  } };
}
