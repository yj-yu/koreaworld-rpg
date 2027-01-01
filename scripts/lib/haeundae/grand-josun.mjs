// Grand Josun Busan. Follow the jog along the NW street, then turn
// towards the long beach elevation. +z faces south.
import { addBox, tube } from '../leveled-kit.mjs';
import { inset, pane, parapet, prism, rect, rib, wallFrame } from '../modern-kit.mjs';
import { lodging } from './hotel-glass.mjs';

const PORCELAIN = 0xe4dfd5, TRIM = 0xb6b3ad, SHADE = 0x807e78, LINER = 0x434855;
const GRAPHITE = 0x2d3640, COPPER = 0x947659, SILVER = 0xb6c3c2;
const DECK = 19.4, SILL = 48.2, TOP = 54.5;

// Five floors to the water terrace. Outdoor pool length and storey are
// from the hotel's facilities guide. Width and setbacks are estimates.
function terrace({ b, d, pool, light }) {
  const x = 2.1, z = 23.18, y = DECK, w = 17.5;
  pool(x, y + .08, z, w, 4.15);
  for (const r of [z, z + 4.15]) addBox(b, x - .14, x + w + .14, y, y + .13, r - .17, r + .17, PORCELAIN);
  for (const u of [x, x + w]) addBox(b, u - .14, u + .14, y, y + .13, z, z + 4.15, PORCELAIN);
  for (const u of [1.5, 20.8]) {
    addBox(b, u, u + .12, y, y + 2.6, 21, 28.3, 0x67818c);
    for (let j = 0; j < 6; j++) addBox(d, u - .04, u + .16, y, y + 2.61, 21 + j * 1.44, 21.08 + j * 1.44, SILVER);
  }
  for (const u of [5.2, 5.73]) {
    tube(d, [[u, y, z + .33], [u, y + .83, z + .33], [u, y + .98, z + .14],
      [u, y + .97, z - .23], [u, y + .61, z - .46], [u, y, z - .46]], .034, SILVER, { sides: 4 });
  }
  for (const i of [0, 1, 2, 3, 4, 5]) {
    const u = x + 1.5 + i * 2.38;
    addBox(d, u, u + 1.7, y, y + .19, 28.07, 28.94, COPPER);
    addBox(d, u, u + 1.7, y + .19, y + .39, 28.1, 28.9, PORCELAIN);
    addBox(d, u, u + .48, y + .39, y + .63, 28.1, 28.9, TRIM);
  }
  const f = wallFrame([24.9, 29], [-.34, 32.48]);
  rib(b, f, 0, f.L, y, y + .4, -.38, .16, PORCELAIN);
  pane(b, f, 0, f.L, y + .4, y + 1.26, .08, 0x698692);
  rib(d, f, 0, f.L, y + 1.26, y + 1.35, -.12, .19, SILVER);
  for (let j = 0; j < 14; j++) pane(d, f, j * 1.84, j * 1.84 + .085, y + .4, y + 1.26, .12, TRIM);
  light(b, f, 0, f.L, y + .32, y + .4, .19, 0xc5deea, 1);
}

export function grandJosun() {
  const hotel = lodging({ seed: 20201007, glass: [87, 104, 116], occupied: .29 });
  const { b, d, rooms, lobby, light } = hotel;
  const base = [[-38.9, 27.8], [-28.8, 17.9], [-13.8, .5], [2.6, -2.7], [14.8, -14.4],
    [14.9, -26.5], [25.3, -36.7], [32.9, -28.7], [27.8, 28.7], [-34.7, 37.4]];
  const tower = [[-36.2, 27.8], [-12.9, 2.2], [3.6, -.7], [16.6, -13.2], [16.6, -25.6],
    [25.3, -34], [31, -28], [27, 19.2], [.2, 20.8], [.2, 30.6], [-32.8, 35.18]];
  const posts = [];
  prism(b, base, -5, DECK, LINER, { roofHex: 0xc3b8a7 });
  for (let i = 0; i < base.length; i++) {
    const f = wallFrame(base[i], base[(i + 1) % base.length]), podium = i === 8;
    const n = Math.max(2, Math.round(f.L / 4));
    lobby(f, -1.08, 4.83, n, { doors: i === 1 ? [2, 3] : podium ? [4, 11] : [], grade: 0, seed: i, trim: COPPER });
    rooms(f, 5, DECK, n, 4, { floor: 11, tint: 0xd0d9e1 });
    for (const y of [4.82, 8.43, 12.05, 15.64]) rib(b, f, 0, f.L, y, y + .31, -.06, .3, GRAPHITE);
    rib(b, f, 0, f.L, DECK - .61, DECK, 0, .52, TRIM);
    for (let j = 0; j < n; j++) {
      const u = j * f.L / n;
      if (j % 2 === 0) {
        rib(b, f, u, u + .7, -1.13, DECK + .07, -.01, .79, PORCELAIN);
        light(b, f, u + .08, u + .62, .1, DECK - .7, .81, PORCELAIN, 0, true);
      } else pane(d, f, u, u + .18, -.14, DECK, .46, TRIM);
    }
    if (podium || i === 7 || i === 1) {
      rib(b, f, 0, f.L, 4.3, 4.52, .24, 1.33, COPPER);
      light(b, f, 0, f.L, 4.32, 4.39, 1.35, 0xffe1ad);
      rib(b, f, 0, f.L, 4.52, 4.98, .24, 1.21, PORCELAIN);
      for (let j = 0; j < n; j++) {
        const u = j * f.L / n;
        for (const a of [.86, 1.1, 1.34]) rib(d, f, u + a, u + a + .06, .08, 4.3, .04, .4, COPPER);
      }
    }
    if (i === 1) {
      rib(b, f, 1.4, f.L - 1.4, 4.58, 5.06, 1.1, 7, COPPER);
      light(b, f, 1.46, f.L - 1.46, 4.69, 4.79, 7.01, 0xd5c7b7);
      for (const u of [2.5, f.L - 3]) {
        rib(b, f, u, u + .4, -.25, 4.58, 5.7, 6.1, LINER);
        const [x, , z] = f.at(u + .2, 0, 5.9);
        posts.push([x - .21, x + .21, z - .21, z + .21, 4.58]);
      }
    }
  }
  terrace(hotel);
  // The white grid spans two storeys. A darker rail cuts each bay in
  // half behind it. Above, a deeper, unlit screen hides the plant.
  prism(b, tower, DECK, TOP - .9, GRAPHITE, { roofHex: 0x919697 });
  for (let i = 0; i < tower.length; i++) {
    const f = wallFrame(tower[i], tower[(i + 1) % tower.length]);
    const n = Math.max(1, Math.round(f.L / 5.28)), w = f.L / n;
    rooms(f, DECK, SILL, n, 9, { column: i % 5, floor: i % 7 });
    for (let j = 0; j < n; j++) {
      const u = w * j;
      rib(b, f, u, u + .68, DECK, TOP, -.06, .92, PORCELAIN);
      if (i === 7 || i >= 9) hotel.reflected(f.at(u, 0, .95), f.at(u + .68, 0, .95),
        DECK, SILL, PORCELAIN, DECK - 8, SILL);
      pane(d, f, u + .68, u + .82, DECK, TOP, .74, COPPER);
      for (const v of [.33, .66]) pane(d, f, u + w * v, u + w * v + .12, DECK, SILL, .14, LINER);
      light(b, f, u + .04, u + .63, SILL + .1, SILL + 2.48, .95, PORCELAIN, 0, true);
      for (let k = 1; k < 7; k++) pane(d, f, u + k * w / 7, u + k * w / 7 + .13, SILL, TOP - .4, .4, SHADE);
    }
    for (let k = 0; k < 9; k++) {
      const y = DECK + k * 3.2;
      if (k % 2 === 1) rib(b, f, 0, f.L, y - .24, y + .33, 0, .72, PORCELAIN);
      else pane(b, f, 0, f.L, y, y + .4, .18, LINER);
      if (i === 10) for (let j = 0; j < n; j++) {
        const a = w * j + .76, end = (j + 1) * w - .12;
        pane(b, f, a, end, y + .35, y + 2.84, .42, 0xc5bbaa);
        pane(d, f, a, end, y + 1.81, y + 1.88, .46, SHADE);
      }
    }
    for (const y of [SILL, TOP - .41]) rib(b, f, 0, f.L, y - .14, y + .41, .04, .86, PORCELAIN);
  }
  parapet(b, inset(tower, .04), TOP - .9, .9, PORCELAIN, { copeHex: TRIM });
  for (const [x, z, w] of [[-10, 17, 13], [17, 4, 11], [23, -14, 5]]) {
    prism(b, rect(x - w / 2, x + w / 2, z - 4, z + 4), TOP - .9, TOP, SHADE);
    for (const dz of [-2, 1]) addBox(d, x - w * .43, x + w * .43, TOP - .02, TOP + .15, z + dz - 1, z + dz + 1, LINER);
  }
  return { ...hotel, site: {
    id: 'haeundae-grand-josun', name: '그랜드 조선 부산', en: 'Grand Josun Busan',
    lat: 35.160155, lon: 129.16306, footprint: base,
    // Low canopy along the lot edge. Keep the two sea entrances and
    // the parking area clear. Shared deciduous instances, height in m.
    treePts: [[-31, 43, 4.3], [-25, 45, 3.7], [-9, 41, 4.4], [-4, 44, 3.3], [19, 39, 4]],
    treeCircles: [[9, 10, 31], [-18, 22, 23], [21, -14, 24]],
    coll: [{ pts: base, h: DECK }, { pts: tower, h: TOP }, ...posts],
    notes: 'Haeundae beachfront hotel with a folded street elevation, two-storey stone grid, louvred roof and 17.5 m outdoor swimming pool on floor six (hotel facilities guide). Public photos and KR outline (OpenStreetMap contributors, ODbL). Heights, pool setback and rear details estimated. No branding or photographs in the GLB.'
  } };
}
