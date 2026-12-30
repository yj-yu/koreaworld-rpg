// Paradise Hotel Busan: two separate buildings and their terrace plots
// (four records in KR 385,533 and KR 385,534). Keep the way between them.
import { addBox, tube } from '../leveled-kit.mjs';
import { pane, parapet, prism, rect, rib, wallFrame } from '../modern-kit.mjs';
import { lodging } from './hotel-glass.mjs';

const CORAL = 0xa17763, SAND = 0xd9bca7, WHITE = 0xe5d2b9, CAP = 0xebddca;
const INK = 0x382e2a, DARK = 0x50494b, RAIL = 0x939794, BRASS = 0xbf955d;
const WEST = [[-89.6, -13], [-6.8, -12.6], [-6.9, 19.2], [-41.3, 19.1], [-51.2, 22.5],
  [-63.1, 23.2], [-63.1, 24.6], [-89.6, 28.1]];
const EAST = [[10, -39], [62.2, -36.4], [63.7, -60.6], [87.8, -59.1], [88.5, -39],
  [83.8, 16.4], [51.8, 15], [52.6, 3.2], [29.3, .1], [25, .1], [23.7, 15.6], [6.2, 14.8]];

// The elevation raster puts part of the skyline on the promenade,
// rising to 38.7 m and dropping 28.3 m in a single 10 m step. Cap just
// those ridges between the clean north and south rows. Heights in dm
// from the game terrain with Terrarium, X = 192670 .. 192990 by 10 m.
function promenade() {
  const north = [85, 88, 90, 92, 95, 97, 99, 100, 101, 103, 103, 103, 103, 103, 103, 103, 103,
    103, 103, 103, 103, 103, 103, 103, 103, 103, 103, 103, 102, 102, 101, 100, 100];
  const south = [100, 100, 101, 102, 98, 94, 89, 85, 88, 90, 93, 95, 97, 99, 101, 102, 103,
    105, 105, 106, 106, 106, 106, 106, 105, 104, 103, 101, 100, 99, 97, 95, 93];
  const nodes = [];
  for (const [j, a, b] of [[1, 700, 820], [1, 690, 690], [2, 690, 830], [2, 950, 990],
    [3, 680, 840], [3, 910, 920], [4, 680, 920], [5, 670, 930]]) {
    for (let x = a; x <= b; x += 10) {
      const i = (x - 670) / 10;
      const h = Math.round((north[i] * (6 - j) + south[i] * j) / 6);
      nodes.push([192000 + x, 267010 + j * 10, h - 100]);
    }
  }
  // At the western end a second ridge crosses the walk to the sand.
  // Keep the aquarium's reference cell and run down to the beach in
  // two steps, between the intact rows at Z 267070 and 267100.
  for (const [i, h] of [85, 84, 86, 88, 88, 89, 91, 90, 86, 84].entries())
    nodes.push([192640 + i * 10, 267080, h - 100]);
  for (const [i, h] of [81, 81, 82, 83, 76, 75, 75, 77, 77, 78, 79, 79, 78, 78].entries())
    nodes.push([192600 + i * 10, 267090, h - 100]);
  return [{ needsDem: true, cutOnly: true, level: 10, nodes }];
}

// A lip and a chamfer on the projecting western balconies. In the east
// gallery the paired rooms share a longer straight terrace, with an inset
// divider. Give both the depth to cast the right shadow across the glass.
function balconies({ b, d, rooms, reflected }, f, west, start, rows, step) {
  const n = 8, margin = west ? 3.1 : .66, w = (f.L - 2 * margin) / n;
  const top = start + step * rows;
  rooms(f, start, start + step * rows, west ? n : 2 * n, rows,
    { u0: margin, u1: f.L - margin, floor: west ? 1 : 3, tint: 0xb1a299 });
  for (let j = 0; j <= n; j++) {
    const u = margin + j * w;
    rib(b, f, u - .17, u + .17, start, start + step * rows, 0, 1.65, SAND);
    reflected(f.at(u - .17, 0, 1.672), f.at(u + .17, 0, 1.672), start, top, SAND, start, top);
    if (!west && j < n) pane(d, f, u + w * .5 - .07, u + w * .5 + .07, start, start + step * rows, .19, RAIL);
  }
  for (let i = 0; i < rows; i++) {
    const y = start + step * i;
    // The inside edge sits just below the balustrade, so no gaps into
    // the balcony void open up from a low angle or from the air.
    rib(b, f, margin - .34, f.L - margin + .34, y, y + .26, -.03, 1.74, WHITE);
    if (!west) reflected(f.at(margin, 0, 1.77), f.at(f.L - margin, 0, 1.77), y, y + .26, WHITE, start, top);
    pane(b, f, margin, f.L - margin, y + .26, y + 1.05, 1.53, 0x726860);
    pane(b, f, margin, f.L - margin, y + 1.03, y + 1.13, 1.59, RAIL);
    if (west) for (const a of [0, f.L - margin]) {
      pane(b, f, a, a + margin, y, y + .49, .19, WHITE);
      pane(d, f, a + .73, a + .82, y + .49, y + step, .12, RAIL);
    }
    for (let j = 0; j < n; j++) {
      const u = margin + j * w;
      if (west) {
        const rail = [[u, 1.67], [u + .48, 2.02], [u + w - .48, 2.02], [u + w, 1.67]];
        for (let k = 1; k < rail.length; k++) {
          const [a, r] = rail[k - 1], [c, s] = rail[k];
          reflected(f.at(a, 0, r), f.at(c, 0, s), y, y + .29, CAP, start, top);
          d.pushQuad(0, f.at(a, y + .28, r), f.at(a, y + .27, 1.59), f.at(c, y + .27, 1.59), f.at(c, y + .28, s), SAND);
        }
      }
      if (!west) pane(d, f, u + w / 2 - .12, u + w / 2 + .12, y + 1.08, y + step, 1.57, SAND);
      for (const m of [.24, .5, .76]) pane(d, f, u + m * w - .024, u + m * w + .024, y + .26, y + 1.09, 1.61, RAIL);
    }
  }
}

function block(hotel, west) {
  const { b, d, light, rooms } = hotel;
  const [left, right, back, sea, floor, count, top] = west
    ? [-56.2, -11.9, -9, 14.78, 16.62, 13, 57.3]
    : [11.6, 83.3, -34.6, -6.4, 15.38, 12, 54.8];
  const step = (top - floor) / count;
  const plan = rect(left, right, back, sea);
  prism(b, plan, west ? 12.7 : 11.4, top, SAND, { roofHex: 0x99877f });
  const f = wallFrame([right, sea], [left, sea]);
  balconies(hotel, f, west, floor, count, step);
  if (west) for (const l of [0, f.L - 2.8]) rooms(f, floor, top, 1, count, { u0: l, u1: l + 2.8, column: 12, floor: 2 });
  // Deep lobby shadow and the columns under the guest room block.
  rooms(f, floor - 3.65, floor, 10, 1, { floor: 15, tint: 0x989898 });
  for (let j = 0; j <= 8; j++) rib(b, f, j * (f.L - .46) / 8, .46 + j * (f.L - .46) / 8, floor - 3.65, floor, .01, .67, WHITE);
  for (const y of [floor - .5, top - .12]) rib(b, f, 0, f.L, y, y + .47, .03, 1.88, WHITE);
  light(b, f, 0, f.L, floor - .47, floor - .14, 1.91, WHITE);
  hotel.reflected(f.at(0, 0, 1.91), f.at(f.L, 0, 1.91), top - .12, top + .35, WHITE, floor, top);
  for (const [i, wall] of [wallFrame([left, sea], [left, back]),
    wallFrame([right, back], [right, sea]), wallFrame([left, back], [right, back])].entries()) {
    const bays = i === 2 ? (west ? 9 : 14) : 4;
    const a = i === 0 ? 8 : .34, end = i === 1 ? wall.L - 8 : wall.L - .34;
    rooms(wall, floor, top, bays, count, { u0: a, u1: end, column: i, floor: west ? 0 : 4 });
    for (let j = 0; j <= bays; j++) {
      const u = a + (end - a) * j / bays;
      rib(b, wall, u - .23, u + .23, floor, top, 0, .6, WHITE);
      if (j < bays) pane(d, wall, u + .3, u + .49, floor, top, .16, DARK);
    }
    for (let j = 0; j < count; j++) {
      const y = floor + j * step;
      pane(b, wall, a, end, y, y + .48, .22, WHITE);
      pane(d, wall, 0, wall.L, y - .04, y + .06, .26, 0xb49b87);
    }
    if (i < 2) {
      const u = i ? end + .49 : a - 2.18;
      rooms(wall, floor, top, 1, count, { u0: u, u1: u + 1.38, column: 13, floor: 2 });
      const lo = i ? end + 1.98 : .33;
      light(b, wall, lo, lo + 5.11, floor, top, .064, SAND, 2, true);
    }
    rib(b, wall, 0, wall.L, top - .12, top + .47, 0, .65, WHITE);
  }
  const roof = rect(left + 3.4, right - 3.4, back + 4, sea - 2.5);
  const y = west ? 60.55 : 58.1;
  prism(b, roof, top, y, SAND, { roofHex: 0x8c8a81 });
  for (const g of [wallFrame(roof[2], roof[3]), wallFrame(roof[0], roof[1])]) {
    if (west) rooms(g, top + .49, y - .46, 8, 1, { floor: 11, tint: 0xd0b9a0 });
    else pane(b, g, 2, g.L - 2, top + .72, y - .67, .06, DARK);
    for (let h = 0; h < 7; h++) pane(d, g, .42, g.L - .42, top + .57 + h * .315, top + .66 + h * .315, .1, BRASS);
    for (let j = 0; j <= 8; j++) {
      const u = .08 + (g.L - .5) * j / 8;
      rib(b, g, u, u + .36, top + .46, y + .19, 0, .36, WHITE);
    }
  }
  parapet(d, roof, y, .28, CAP);
  for (let u = left + 7; u < right - 7; u += 7.1) {
    addBox(b, u, u + 4.45, y, y + .62, back + 8, back + 14, RAIL);
    for (const z of [back + 9, back + 11.54]) addBox(d, u + .36, u + 4, y + .62, y + .72, z, z + 1.9, DARK);
  }
  for (const x of [left + 5, right - 5]) {
    tube(d, [[x, y, back + 6], [x, y + 2.45, back + 6]], .072, RAIL, { sides: 4 });
    addBox(d, x - .4, x + .4, y, y + .47, back + 5.6, back + 6.4, INK);
  }
  return { pts: plan, h: top };
}

function spa({ b, d, pool, light }, west, y) {
  const x = west ? -82 : 52.9, z = west ? -5 : 3.85;
  pool(x, y + .1, z, 21.8, 6.9);
  for (const u of [x, x + 21.8]) addBox(b, u - .14, u + .14, y, y + .21, z, z + 6.9, CAP);
  for (const v of [z, z + 6.9]) addBox(b, x - .14, x + 21.94, y, y + .21, v - .14, v + .14, CAP);
  for (let i = 0; i < 9; i++) {
    const u = x + 1.6 + i * 2.31;
    addBox(d, u, u + .87, y, y + .27, z + 7.29, z + 9.23, BRASS);
    d.pushQuad(0, [u, y + .73, z + 9.2], [u + .87, y + .73, z + 9.2], [u + .87, y + .28, z + 8.47], [u, y + .28, z + 8.47], CAP);
  }
  const edge = wallFrame([x + 23.5, z + 10], [x - .5, z + 10]);
  rib(b, edge, 0, 24, y, y + .77, -.5, .08, CORAL);
  light(d, edge, .25, 23.75, y + .53, y + .59, .12, 0xffce9e);
  for (let j = 0; j < 12; j++) {
    const u = x + j * 1.99 + .13;
    addBox(d, u, u + 1.72, y + .77, y + 1.31 + (j % 3) * .12, z + 9.54, z + 10.03, j % 3 ? 0x445341 : 0x3c4e42);
  }
  if (west) {
    // Screen the end of the low wing with planting and open shade bays.
    for (let j = 0; j < 5; j++) {
      const X = -86 + j * 5.45;
      addBox(b, X, X + 4.4, y, y + .74, 16, 17.7, SAND);
      addBox(b, X - .08, X + 4.49, y + .74, y + 1.45 + (j % 2) * .38, 15.8, 17.9, 0x455639);
      for (const z0 of [8.2, 13.6]) for (const x0 of [X, X + 4.2])
        addBox(d, x0, x0 + .16, y, y + 2.73, z0, z0 + .16, DARK);
      for (const k of [0, 1, 2]) {
        const a = 7.8 + k * 2.15;
        addBox(d, X - .08, X + 4.46, y + 2.73, y + 2.91, a, a + 1.94, k === 1 ? 0x9d7e60 : 0xd8cbb8);
      }
    }
  }
}

function base(hotel, west) {
  const { b, d, rooms, lobby, light } = hotel;
  const plan = west ? WEST : EAST, y = west ? 12.7 : 11.4;
  prism(b, plan, -4.2, y, CORAL, { roofHex: 0xab9582 });
  for (let i = 0; i < plan.length; i++) {
    const f = wallFrame(plan[i], plan[(i + 1) % plan.length]);
    if (f.L < 5.2) continue;
    const n = Math.max(2, Math.round(f.L / 5.28));
    const doors = i === 0 ? [Math.floor(n / 2)] : i === 1 ? [2] : [];
    lobby(f, -.75, 3.86, n, { seed: i, doors, grade: west ? .52 : 1.21, trim: DARK });
    rib(b, f, 0, f.L, 3.84, 4.43, -.05, .76, INK);
    if (doors.length) {
      const u = f.L * (doors[0] + .5) / n;
      rib(b, f, u - 5.2, u + 5.2, 4.43, 4.92, 0, 3.6, BRASS);
      light(b, f, u - 5.2, u + 5.2, 4.51, 4.64, 3.63, 0xffdfb9);
    }
    const split = i === 0 || west && i === 2;
    for (const h of [5.1, 8.39]) {
      rooms(f, h, h + 2.23, n, 1, { u0: 1.36, u1: f.L - 1.36, floor: split ? 13 : 6, tint: 0x756760 });
      rib(b, f, 1.25, f.L - 1.25, h + 2.18, h + 2.43, 0, .87, DARK);
    }
    if (split) for (let j = 0; j <= n; j++) {
      const u = (f.L - .69) * j / n;
      rib(b, f, u, u + .69, 4.42, y + .23, -.04, .58, CORAL);
      light(d, f, u + .03, u + .65, 4.78, y + .04, .59, CORAL, 0, true);
    }
  }
  parapet(d, plan, y, .47, SAND);
  spa(hotel, west, y);
  return { pts: plan, h: y };
}

export function paradise() {
  const hotel = lodging({ seed: 198111, glass: [92, 102, 107], occupied: .32 });
  const coll = [base(hotel, true), base(hotel, false), block(hotel, true), block(hotel, false)];
  return { ...hotel, site: {
    id: 'haeundae-paradise-busan', name: '파라다이스 호텔 부산', en: 'Paradise Hotel Busan',
    lat: 35.160047, lon: 129.164681,
    footprint: [WEST[0], WEST[1], EAST[0], ...EAST.slice(1, 6), EAST[11], ...WEST.slice(2)],
    coll, pads: promenade(), preserveRelief: true,
    // Two garden edges inside the beach walk. Split at the pedestrian
    // link (x = 2) and again at the terrace approaches. Estimated layout.
    treePts: [[-82, 35, 4.7], [-75, 33, 5.2], [-67, 34, 4.1], [-59, 31, 5.8],
      [-51, 32, 4.6], [-43, 28, 5.6], [-36, 27, 4.1], [-24, 29, 5.6], [-15, 26, 4.5],
      [13, 25, 5.3], [21, 27, 4.2], [28, 20, 6.1], [36, 22, 4.5], [44, 24, 5.4],
      [62, 25, 4.6], [71, 23, 5.6], [79, 25, 4.7]],
    treeCircles: [[-27, 3, 26], [-67, 7, 31], [27, -11, 33], [66, -11, 34], [74, -44, 20]],
    notes: 'Two guest room blocks above distinct lower terraces, chamfered and straight balcony stacks, roof screens and open air bathing. Four local KR records (OpenStreetMap contributors, ODbL). Heights, terrace layout, rear facade and night occupancy estimated from beach photographs. No lettering or photo textures.'
  } };
}
