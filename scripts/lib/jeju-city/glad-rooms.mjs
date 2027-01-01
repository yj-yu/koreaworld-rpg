// Two stone wings. The short return fronts the terraced garden,
// the taller block has eight windows either side of a dark lift shaft.
import { addBox, edge, slab, walls } from '../leveled-kit.mjs';
import { box, swatch, pane, porcelain, dark, silver } from './hotel-glass.mjs';
import { rim } from './nohyeong.mjs';

export const main = [[-32,-46.8],[55.5,-44.9],[55.5,-21.2],[-32,-22.9]];
export const west = [[-39.6,9],[-22.6,9.3],[-24.8,73.6],[-41.5,73.5]];
export const base = 8.32, cap = 43.84, side = 31.26;
const frame = 0x625e5b, offWhite = 0xc9c7bc;

function recess(L, e, x, w, y, h, seed, row) {
  const { b, d } = L, { p, quad } = e;
  const l = x - w / 2, r = x + w / 2, top = y + h;
  quad(b, l - .09, r + .09, y - .13, top + .13, .077, dark);
  // Dark returns on the head and jambs. The sill projects further
  // than the narrow metal frame, casting a low shadow in grazing light.
  L.pane(b, pane(e, l, r, y, top, .119), seed, seed + 1, row, row + 1);
  quad(d, x - .045, x + .045, y, top, .2, frame);
  d.pushQuad(0, p(l, y, .102), p(r, y, .102), p(r, y, .39), p(l, y, .39), offWhite, [0, 1, 0]);
  if (y < 19) d.pushQuad(0, p(l, top, .29), p(r, top, .29), p(r, top, .103), p(l, top, .103), frame, [0, -1, 0]);
  quad(d, l - .1, r + .1, y - .147, y + .011, .38, silver);
}

function slot(L, e) {
  const { b, d } = L, { len, bar, quad } = e;
  const x = len / 2;
  quad(b, x - 4.16, x + 4.16, base, 40.18, .1, dark);
  for (let i = 0; i < 5; i++) {
    const u = x - 3.95 + 1.58 * i;
    const w = u + 1.58;
    if (i === 2) {
      L.pane(b, pane(e, u, w, base, 39.91, .23), 17, 19, 0, 9, 0x80959f);
    } else {
      L.foyer(b, pane(e, u, w, base, 39.91, .23), i === 0 || i === 4 ? 5 : 6);
    }
    bar(b, u - .11, u + .09, base, 40, .1, .61, i ? 0x635959 : porcelain);
    for (let j = 1; j <= 8; j++) {
      const y = base + 3.48 * j;
      quad(d, u, w, y, y + .14, .32, dark);
      if ((i === 0 || i === 4) && (j + i) % 3)
        L.light(b, pane(e, u + .15, w - .31, y + .33, y + .64, .31), 'amber');
    }
  }
  for (const v of [x - 4.42, x + 3.94]) bar(b, v, v + .49, base, 40.33, 0, 1.33, offWhite);
  bar(b, x - 4.42, x + 4.43, 39.86, 40.38, -.12, 1.32, porcelain);
}

function rooms(L, plan, high) {
  const { b, d } = L;
  const roof = high ? cap : side;
  slab(b, plan, roof, 0x738476);
  walls(plan, (e, i) => {
    const { len, bar, quad } = e;
    const front = high ? i % 2 === 0 : i % 2 !== 0;
    const panels = front ? 6 : 2;
    for (let j = 0; j < panels; j++) {
      const a = j * len / panels, c = (j + 1) * len / panels;
      swatch(L, pane(e, a, c, base, roof), 0, 17.67);
    }
    quad(b, 0, len, base, base + .79, .078, silver);
    bar(b, 0, len, roof - .35, roof + .17, -.18, .28, offWhite);
    if (front && high) slot(L, e);
    const count = front ? high ? 16 : 14 : 3;
    const start = front ? high ? 3.39 : 1.86 : 2.32;
    const step = (len - start * 2 - (front && high ? 9.32 : 0)) / count;
    const rows = high ? 9 : 6, stride = high ? 3.42 : 3.34;
    for (let j = 0; j < rows; j++) {
      const y = 9.64 + j * stride;
      quad(d, 0, len, y - .48, y - .42, .055, 0xd4d1c9);
      for (let k = 0; k < count; k++) {
        const suite = high && front && j === 8 && k % 2 === 0;
        const dx = start + (k + (suite ? 1 : .5)) * step + (front && high && k >= 8 ? 9.32 : 0);
        const width = suite ? step * 1.65 : front ? step * .631 : 1.67;
        recess(L, e, dx, width, y, j === 8 ? 2.1 : 1.88, (21 * i + 3 * k + j) % 61, j);
        if (suite) k++;
      }
    }
    if (i % 2 && high) bar(b, 0, .36, base, roof, .12, .36, offWhite);
  });
}

function service({ b, d, light }) {
  addBox(b, 4, 16, cap - .1, 47, -39, -26, porcelain);
  for (let i = 0; i < 6; i++) {
    const u = 4.65 + i * 1.73;
    addBox(d, u, u + 1.52, 44.63, 46.57, -39.11, -38.98, frame);
  }
  for (const u of [-27,-20,-13]) {
    addBox(b, u, u + 6.3, cap, 45.87, -42, -33, silver);
    for (let i = 0; i < 3; i++) {
      const x = u + i * 1.82 + .83;
      for (const z of [-40.35, -36.41]) slab(d, rim(x, z, .77, 8), 45.94, dark);
    }
  }
  for (let j = 0; j < 8; j++) addBox(d, -36, -28, side, side + .83, 12 + j * 7, 17 + j * 7, silver);
  // Painted landing mark at the eastern end of the main block.
  slab(b, box(26.8, 43.2, -41.2, -24.8), cap + .07, 0xac644c);
  slab(b, rim(35, -33, 6.7, 32), cap + .12, 0xf4dcc6, { holes: [rim(35, -33, 6.31, 32)] });
  for (const x of [32.49, 36.61]) slab(b, box(x, x + .9, -36.5, -29.5), cap + .17, porcelain);
  slab(b, box(33.39, 36.61, -33.46, -32.54), cap + .17, porcelain);
  for (const x of [27, 42.5]) {
    const e = edge([x,-41], [x + .4,-41]);
    light(b, pane(e, 0, .33, cap + .17, cap + .49), 'red');
  }
}

export function wings(L) {
  rooms(L, main, true);
  rooms(L, west, false);
  service(L);
}
