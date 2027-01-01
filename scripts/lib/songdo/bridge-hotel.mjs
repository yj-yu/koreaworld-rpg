// Stepped event podium, a blue curtain wall with a deep vertical
// recess, and the narrower stair wing behind the open steel truss.
import { addBox, walls, slab, tube } from '../leveled-kit.mjs';
import { face, GRAY, STEEL, IVORY, DARK } from './entrances.mjs';
import { bays, cornice, gallery, plant, rect } from './hotel-kit.mjs';

const METAL = 0xb3c0c7, SILVER = 0xd5d4d3, BLUE = 0x364e63;
function podium(L, plan, base) {
  const { b, d, light, foyer } = L;
  gallery(L, plan, 8.35, [1,5], SILVER);
  walls(plan, ({ len, p, quad, bar }, i) => {
    quad(b, 0, len, 8.21, base, .027, DARK);
    const n = Math.ceil(len / 2.34);
    for (let j = 0; j < n; j++) {
      const a = j * len / n, c = a + len / n;
      for (let r = 0; r < 2; r++) {
        const y = 9.34 + r * 4.07;
        foyer(b, face(p, a + .24, c, y, y + 3.7, .28), 4 + (j + i + r) % 4, 0x96b7c9);
        quad(d, a + .21, c, y + 2.53, y + 2.62, .361, STEEL);
      }
      quad(b, a, a + (j % 3 === 0 ? .256 : .152), 9, base, .36, METAL);
    }
    for (const [y,h] of [[8.23,1.13],[13.06,.41],[17.03,base - 17.02]])
      bar(b, 0, len, y, y + h, 0, .51, y === 13.06 ? STEEL : SILVER);
    if (len > 11) light(b, face(p, .37, len - .37, 8.29, 8.46, .59), 'white');
  });
  slab(b, plan, base - .036, STEEL);
}

function mainSlab(L, ring, base, roof, rows) {
  const { b, d, light, pane } = L;
  const pitch = (roof - base) / rows;
  bays(ring, ({ len, p, quad, bar }, i, left, n) => {
    const first = i === 0, side = !!(i % 2);
    const w = len / n, lip = .84;
    const low = 5, high = 12, start = Math.round(n * .31), end = n - 1;
    // Divide at the inset so no bright window remains over the cavity.
    for (let j = 0; j < n; j++) {
      const cut = first && j >= start && j < end;
      const a = j * w, c = a + w;
      const ranges = cut ? [[0,low,lip],[low,high,-1.11],[high,rows,lip]] : [[0,rows,lip]];
      for (const [r,s,offset] of ranges) {
        const y = base + pitch * r, h = base + pitch * s;
        const shade = offset < 0 ? 0x798491 : side ? 0xb4c3cc : 0xffffff;
        pane(b, face(p, a, c, y, h, offset), left + j, left + j + 1, r, s, shade);
        quad(b, a, a + .183, y, h, offset + .17, j % 3 === 0 ? STEEL : BLUE);
        for (const m of [.3,.59,.79]) quad(d, a + w * m, a + w * m + .071, y, h, offset + .085, GRAY);
      }
    }
    if (first) {
      const y = base + low * pitch, h = base + high * pitch, a = start * w, c = end * w;
      for (const u of [a, c]) b.pushQuad(0, p(u, y, -1.11), p(u, y, lip), p(u, h, lip), p(u, h, -1.11), DARK);
      for (const v of [y,h]) b.pushQuad(0, p(a, v, -1.11), p(a, v, lip), p(c, v, lip), p(c, v, -1.11), BLUE);
      light(b, face(p, a, c, y + .19, y + .31, -.88), 'blue');
    }
    for (let j = 0; j < rows; j++) {
      const y = base + pitch * j;
      const bands = first && j >= low && j < high ? [[0,start*w,lip],[start*w,end*w,-1.11],[end*w,len,lip]] : [[0,len,lip]];
      for (const [a,c,o] of bands) {
        quad(b, a, c, y, y + .23, o + .145, STEEL);
        quad(d, a, c, y + 1.24, y + 1.32, o + .082, BLUE);
      }
    }
    // Wrap the projecting corner glass around the screen wall.
    bar(b, -.87, .12, base, roof, -.03, .97, side ? STEEL : BLUE);
    bar(b, len - .12, len + .87, base, roof, -.03, .97, side ? BLUE : STEEL);
    if (side) light(b, face(p, 0, len, roof - 1.03, roof - .79, 1.04), 'blue');
  });
  const [[x,z],,[a,c]] = ring;
  cornice(L, rect(x - .86, z - .86, a + .86, c + .86), roof, roof + .89, METAL);
}

function stairs(L, plan, base, top) {
  const { b, d, light, pane } = L;
  const pitch = (top - base) / 14;
  bays(plan, ({ p, len, quad, bar }, i, first, n) => {
    const shaft = i === 0 || i === 2;
    pane(b, face(p, 0, len, base, top), first + 25, first + 25 + n, 0, 14);
    if (shaft) bar(b, len * .16, len * .72, base, top, .05, .29, IVORY);
    for (let j = 0; j < 14; j++) {
      const y = base + j * pitch;
      quad(b, 0, len, y, y + .29, .15, METAL);
      if (shaft) quad(d, len * .16, len * .72, y, y + .053, .35, GRAY);
    }
    for (let j = 0; j < n; j++) {
      const x = j * len / n;
      quad(b, x, x + .16, base, top, .195, STEEL);
      quad(d, x + .79, x + .87, base, top, .19, STEEL);
    }
    if (i === 1) light(b, face(p, .36, len - .36, top - 1, top - .65, .245), 'white');
  });
  cornice(L, plan, top, top + .61, METAL);
  // The two zigzags face the street and the rear deck. Leave daylight
  // between the individual landings.
  for (const z of [-17.66, -5.63]) {
    const pt = (h, r) => [r ? -6.15 : -9.96, h, z];
    for (let i = 0; i < 7; i++) {
      const y = base + 2 * i * pitch;
      tube(b, [pt(y, i%2), pt(y + 2*pitch, !(i%2))], .189, METAL, { sides: 5 });
      tube(d, [pt(y, 0), pt(y, 1)], .145, GRAY, { sides: 5 });
      tube(d, [pt(y, !(i%2)), pt(y + 2*pitch, i%2)], .097, STEEL, { sides: 5 });
    }
    for (const x of [-9.93, -6.47]) addBox(b, x, x + .24, base, top, z - .18, z + .17, STEEL);
  }
  for (let j = 0; j <= 7; j++) {
    const y = base + 2 * j * pitch;
    addBox(b, -10.28, -5.66, y, y + .39, -17.8, -5.48, GRAY);
    const pt = (x, v) => [x, y + v, -17.91];
    light(d, [pt(-9.8,.21),pt(-9.8,.32),pt(-6.56,.32),pt(-6.56,.21)], 'pearl');
  }
}

export function bridge(L, { plan, top }) {
  const base = 18.08, roof = 73.69;
  const main = rect(-5.31, -19.07, 28.49, -4.94);
  const stair = rect(-18.95, -17.85, -10.13, -3.08);
  podium(L, plan, base);
  mainSlab(L, main, base, roof, 14);
  stairs(L, stair, base, 66.33);
  plant(L, rect(.15, -17.72, 21.94, -6.31), roof + .79, top, SILVER);
  return [{ pts: plan, h: base }, { pts: main, h: top }, { pts: stair, h: 66.94 }];
}
