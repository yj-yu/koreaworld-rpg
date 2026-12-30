// West end, looking along the beach. The hotel bar is set above the
// lower dining rooms. Model +X runs north along the long axis (KR 383,534).
import { addBox, addStrut } from '../leveled-kit.mjs';
import { inset, pane, parapet, prism, rect, rib, wallFrame } from '../modern-kit.mjs';
import { lodging } from './hotel-glass.mjs';

const IVORY = 0xe2d7c6, PEACH = 0xcda58e, RED = 0x814437, SCARLET = 0xa75142;
const RECESS = 0x4a4140, ALLOY = 0x88969a, SLATE = 0x465359, COPING = 0xede7d7;
const floor = i => 11.4 + 3.02 * i;

export function westin() {
  const hotel = lodging({ seed: 1978, glass: [101, 137, 142], occupied: .41 });
  const { b, d, rooms, light, lobby } = hotel;
  // Lobby, low south terrace reaching the rocks, banquet hall at the
  // back and the recessed drive on the north. Keep the road behind free.
  const base = [[-80, 24], [-65, 11.4], [-39, 11.4], [-34, -26.2], [-7, -26.2],
    [-3.4, .4], [0, -10.5], [22, -10.5], [28, 9.8], [34, 9.8], [32.7, -28.7],
    [56, -28.7], [63.2, -6.2], [48, 37.4], [46, 39.1], [-55, 39.1], [-58, 35], [-80, 35]];
  const south = [[-80, 24], [-65, 11.4], [-52, 11.4], [-52, 35], [-80, 35]];
  const low = [[-56, 11.4], [57, 11.4], [48, 37.4], [46, 39.1], [-55, 39.1]];
  const roomsPlan = rect(-55.3, 43.6, 14.3, 34.4);
  const rearHall = [[-39, 11.4], [-34, -26.2], [-7, -26.2], [-3.4, .4], [-3.4, 13]];
  prism(b, base, -5, 8.3, IVORY, { roofHex: ALLOY });
  prism(b, low, 8.3, 11.4, SLATE, { roofHex: 0x798182 });
  prism(b, rearHall, 8.3, 17.8, 0xb49581, { roofHex: 0x828480 });
  parapet(d, rearHall, 17.8, .54, IVORY);
  const dining = wallFrame([46, 39.1], [-55, 39.1]);
  for (const [i, f] of [dining, wallFrame([-58, 35], [-80, 35]), wallFrame([63.2, -6.2], [48, 37.4]),
    wallFrame([32.7, -28.7], [56, -28.7]), wallFrame([0, -10.5], [22, -10.5])].entries()) {
    const n = Math.round(f.L / 4.7);
    // The short wing against the rocks has dining glass, no street
    // entrance. The rear drive rises above the beach-facing doorways.
    const side = i >= 3, cap = side ? 4.26 : 3.28;
    const doors = [[4, 9, 10, 17], [], [2], [2], [2]][i];
    lobby(f, side ? .02 : -1.22, cap, n, { seed: 2 * i, doors, grade: side ? 1.35 : .31 });
    rib(b, f, 0, f.L, cap, cap + .72, -.1, .87, IVORY);
    light(b, f, 0, f.L, cap, cap + .1, .89, 0xf2dec1);
    lobby(f, cap + .75, 7.62, n, { seed: 3 + i });
    for (let j = 0; j <= n; j++) {
      const u = (f.L - .42) * j / n;
      rib(b, f, u, u + .42, -1.23, cap, 0, .46, PEACH);
      if (j % 3 === 0 || j === n) rib(b, f, u, u + .42, cap + .72, 7.82, 0, .41, IVORY);
    }
    rib(b, f, 0, f.L, 7.65, 8.34, 0, .54, COPING);
  }
  rooms(dining, 8.34, 11.15, 16, 1, { floor: 6, tint: 0xc0c9c8 });
  rib(b, dining, 0, dining.L, 11.15, 11.44, 0, .51, ALLOY);
  for (let j = 0; j < 39; j++) {
    const u = j * 2.59;
    pane(d, dining, u, u + .09, 8.32, 11.18, .13, SLATE);
  }
  parapet(d, south, 8.31, .72, ALLOY, { t: .16, copeHex: IVORY });

  // A drive under a shallow porte cochere, below the forest road.
  // The rear wing steps into the slope towards Dongbaekseom.
  const door = wallFrame([0, -10.5], [22, -10.5]);
  rib(b, door, 1.3, 20.7, 5.75, 6.25, .26, 8, SLATE);
  rib(d, door, 1.1, 20.9, 6.24, 6.45, .25, 8.24, ALLOY);
  light(b, door, 1.4, 20.6, 5.78, 5.94, 8.03, 0xffe0b7);
  for (const u of [2.32, 19.3]) rib(b, door, u, u + .45, -.4, 5.76, 6.8, 7.25, IVORY);
  for (const [i, f] of [wallFrame([56, -28.7], [63.2, -6.2]), wallFrame([-34, -26.2], [-7, -26.2]),
    wallFrame([-7, -26.2], [-3.4, .4]), wallFrame([-80, 24], [-65, 11.4])].entries()) {
    const y = i === 1 || i === 2 ? 12.4 : 3.5;
    rooms(f, y, y + 3.24, 6, 1, { u0: 1.6, u1: f.L - 1.6, column: 6, floor: 7 + i });
    for (const h of [y - .32, y + 3.24]) rib(b, f, 1, f.L - 1, h, h + .31, 0, .54, IVORY);
    for (let j = 0; j < 6; j++) {
      const u = 1.6 + (f.L - 3.2) * j / 6;
      pane(d, f, u, u + .17, y, y + 3.24, .11, SLATE);
    }
  }
  for (const [x, z, h] of [[-21, -8, 17.8], [42, -14, 8.3], [7, 3, 8.3]]) {
    addBox(b, x - 4.1, x + 4.1, h, h + 1.25, z - 2, z + 2, ALLOY);
    for (const dx of [-2.7, 0, 2.7]) addBox(d, x + dx - 1, x + dx + 1, h + 1.25, h + 1.36, z - 1.4, z + 1.4, SLATE);
  }
  parapet(d, [[34, 9.8], [32.7, -28.7], [56, -28.7], [63.2, -6.2], [57.5, 9.8]], 8.31, .41, IVORY);

  // Twelve paired window bays on the sea side. The thin lips cast their
  // own shadows. The heavier uprights reach through all eight floors.
  prism(b, roomsPlan, floor(0), floor(8), PEACH, { roofHex: ALLOY });
  for (const [side, f] of [wallFrame([43.6, 34.4], [-55.3, 34.4]), wallFrame([-55.3, 14.3], [43.6, 14.3]),
    wallFrame([43.6, 26.2], [43.6, 34.4]), wallFrame([-55.3, 34.4], [-55.3, 26.2])].entries()) {
    const n = side < 2 ? 12 : 1;
    for (let i = 0; i < 8; i++) {
      const h = floor(i);
      rooms(f, h + .57, h + 2.79, n, 1, { column: side, floor: side % 2 ? 15 - i : i });
      rib(b, f, 0, f.L, h, h + .46, -.03, .68, IVORY);
      pane(b, f, 0, f.L, h + 2.79, h + 3, .06, RECESS);
      pane(d, f, 0, f.L, h + .5, h + 1.03, .61, 0xd3b7a3);
      pane(d, f, 0, f.L, h + 1.02, h + 1.1, .63, COPING);
      for (let j = 0; j < n; j++) {
        const u = (j + .5) * f.L / n;
        pane(d, f, u - .092, u + .092, h + .48, h + 2.8, .17, ALLOY);
        if (!side) light(d, f, u - .46, u + .46, h + 2.78, h + 2.87, .11, 0xffddba);
      }
    }
    for (let j = 0; j <= n; j++) {
      const u = .46 + (f.L - .92) * j / n;
      rib(b, f, u - .46, u + .46, floor(0), floor(8), -.05, .62, IVORY);
      pane(d, f, u - .28, u + .28, floor(0), floor(8), .65, PEACH);
    }
  }
  for (const x of [-55.2, 43.5]) {
    addBox(b, x - .44, x + .44, 11.39, 36.9, 13.5, 26.5, IVORY);
    for (const z of [15.6, 19, 22.4, 25.8]) addBox(d, x - .5, x + .5, 11.41, 36.9, z, z + .11, PEACH);
  }
  // Red hipped visor with a dark soffit and a thin turned-up hem.
  const roof = rect(-57.2, 45.5, 12.9, 36.2), ridge = inset(roof, -1.54);
  prism(b, roof, 35.47, 35.86, RECESS, { top: false, bottom: true });
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, f = wallFrame(roof[i], roof[j]);
    const edge = (p, y) => [p[0], y, p[1]];
    b.pushQuad(0, edge(roof[j], 35.86), edge(roof[i], 35.86), edge(ridge[i], 37.7), edge(ridge[j], 37.7), RED);
    pane(b, f, 0, f.L, 35.67, 35.89, .035, SCARLET);
    if (i % 2 === 0) light(b, f, 0, f.L, 35.47, 35.54, .06, 0xf5cca7, 0);
  }
  prism(b, ridge, 37.38, 37.7, SCARLET, { roofHex: 0x848983 });
  const plant = rect(-29, 18, 17.3, 32.4);
  prism(b, plant, 37.7, 40.65, IVORY, { roofHex: ALLOY });
  prism(b, rect(-19.8, 8.8, 19.2, 32.78), 37.71, 42.95, COPING, { roofHex: 0x788083 });
  const fascia = wallFrame([8.8, 32.78], [-19.8, 32.78]);
  rib(b, fascia, .9, fascia.L - .9, 38.81, 43.24, -.09, .26, RED);
  light(b, fascia, 1.1, fascia.L - 1.1, 38.84, 39, .31, 0xeecbb0);
  for (let i = 0; i < 7; i++) pane(d, fascia, 1.1, fascia.L - 1.1, 39 + i * .63, 39.04 + i * .63, .28, SCARLET);
  for (const x of [-28, -23, 11, 15]) {
    for (let dx = 0; dx < 4; dx++) addStrut(d, [x + dx, 37.7, 32.48], [x + dx + .62, 40.6, 32.48], .15, COPING);
  }
  for (const x of [-25.6, 13.5]) addBox(d, x - 2.25, x + 2.25, 40.65, 41.42, 21, 26, SLATE);

  return { ...hotel, site: {
    id: 'haeundae-westin-josun', name: '웨스틴 조선 부산', en: 'The Westin Josun Busan',
    lat: 35.155991, lon: 129.153915, ry: 1.7465, footprint: base,
    treeCircles: [[0, 16, 29], [-67, 24, 18], [-40, 23, 24], [-21, -6, 26], [35, 18, 28], [46, -11, 23]],
    coll: [{ pts: base, h: 8.3 }, { pts: low, h: 11.4 }, { pts: rearHall, h: 17.8 },
      [-55.3, 43.6, 14.3, 34.4, 37.7], [-19.8, 8.8, 19.2, 32.78, 42.95],
      [2.32, 2.77, -17.75, -17.3, 5.76], [19.3, 19.75, -17.75, -17.3, 5.76]],
    notes: 'Dongbaekseom hotel at real map scale. Low waterside dining terraces, paired bays, red hipped visor and stepped roof plant. Outline from the local KR map (OpenStreetMap contributors, ODbL). Heights, rear elevation and lighting estimated from public photographs. No lettering or image assets.'
  } };
}
