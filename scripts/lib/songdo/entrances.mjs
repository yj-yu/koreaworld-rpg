// A narrow storefront keeps the corners of the Y plan and the setbacks
// of First World clear. The entrance roofs hang from the wall.
import { tube } from '../leveled-kit.mjs';

export const STEEL = 0x80919a, STONE = 0xc1b7a7, IVORY = 0xd9d2c0;
export const DARK = 0x24394a, GRAY = 0x546977, BRASS = 0xb09261;
export const face = (p, a, c, y, h, d = 0) => [p(a, y, d), p(a, h, d), p(c, h, d), p(c, y, d)];

function doors({ b, d, light, foyer }, { p, quad, bar, len }, { hotel, warm, shade }) {
  const mid = len * .5, half = hotel ? 4.22 : 2.28;
  const left = mid - half, right = mid + half, trim = warm ? BRASS : STEEL;
  const width = hotel ? 7.4 : Math.min(len * .43, 5.35);
  const depth = hotel ? 4.56 : 2.93, y = hotel ? 4.92 : 4.42;
  quad(b, left, right, -.65, y, .45, DARK);
  for (let j = 0; j < 4; j++) {
    const l = left + half * j * .5;
    foyer(b, face(p, l + .044, l + half * .5, -.49, 3.19, .52), j % 2);
    quad(d, l, l + .069, -.4, 3.32, .6, trim);
  }
  for (const x of [left - .21, right]) bar(b, x, x + .21, -.63, y, .1, .74, shade);
  // Narrow glazed returns face into the vestibule. Viewed obliquely,
  // the light behind the jamb is visible past the brush-metal stiles.
  for (const x of [left + .074, right - .074]) {
    foyer(d, [p(x, .17, .52), p(x, 3.14, .52), p(x, 3.14, .735), p(x, .17, .735)], 1);
    quad(d, x - .032, x + .032, .17, 3.18, .742, trim);
  }
  for (const h of [1.09, 1.19]) quad(d, left, right, h, h + .046, .575, IVORY);
  for (const h of [.07, 3.15]) quad(d, left, right, h, h + .164, .62, trim);
  for (const x of [mid - .19, mid + .14]) bar(d, x, x + .05, .88, 1.79, .56, .74, trim);
  light(b, face(p, left, right, 3.42, y - .26, .58), 'lobby', 0x916c50);
  for (let x = left + .5; x < right; x += .57) quad(d, x, x + .047, 3.32, y - .19, .61, DARK);

  const a = mid - width, c = mid + width;
  bar(b, a, c, y, y + .34, 0, depth, trim);
  quad(b, a, c, y + .09, y + .29, depth + .03, GRAY);
  for (const x of [a + .68, c - .68]) {
    tube(d, [p(x, y + .34, depth - .14), p(x, y + 2.02, .2)], .061, STEEL, { sides: 5 });
  }
  const pt = (x, z) => p(x, y - .052, z);
  for (let x = a + .3; x < c - .17; x += .65)
    d.pushQuad(0, pt(x, .41), pt(x, depth - .1), pt(x + .11, depth - .1), pt(x + .11, .41), DARK);
  light(b, [pt(a + .15, depth - .28), pt(a + .15, depth - .42),
    pt(c - .15, depth - .42), pt(c - .15, depth - .28)], 'white', 0xf0ceb0);
  light(d, face(p, a + .23, c - .23, y + .11, y + .168, depth + .07), 'white', 0xc2ad94);
}

export function street(L, edge, index, { base, door, warm = false, hotel = false, shade = STONE }) {
  const { b, d, foyer, light } = L;
  const { len, p, quad, bar } = edge;
  const n = Math.max(1, Math.round(len / (hotel ? 2.12 : 2.74)));
  const h = hotel ? 5.36 : 4.79;
  quad(b, 0, len, -7, base, 0, DARK);
  quad(b, 0, len, -7, .24, .14, GRAY);
  quad(b, 0, len, h - .32, h + .02, .24, warm ? BRASS : STEEL);
  quad(b, 0, len, base - .49, base, .35, shade);
  for (let j = 0; j < n; j++) {
    const t = len * j / n, c = len * (j + 1) / n;
    const wide = c - t > 1.3;
    const pier = wide && j % 3 === 0;
    const a = t + (pier ? .42 : .112);
    const k = (j + index * 5) % 11;
    if (a >= c) continue;
    const lit = k % 5 < (hotel ? 4 : 3);
    foyer(b, face(p, a, c, .24, h - .34, .12), (lit ? 2 : 5) + k % 3);
    if (pier) {
      quad(b, t, a, -.66, base, .46, shade);
      d.pushQuad(0, p(a, -.2), p(a, base), p(a, base, .46), p(a, -.2, .46), GRAY);
    } else quad(b, t, a, .2, base - .48, .22, STEEL);
    const fan = face(p, a, c, h + .12, base - .59, .115);
    if (base > 9) {
      const slot = (k === 0 || k === 7 || k === 9) ? 2 : 5 + k % 3;
      foyer(b, fan, slot, 0x89999d);
    } else if (wide && k % 4 === 0) light(b, fan, warm ? 'lobby' : 'white', 0x988471);
    else b.pushQuad(0, ...fan, 0x485f69);
    if (wide) {
      const x = (a + c) * .5;
      quad(d, x, x + .073, .18, base - .48, .21, DARK);
      quad(d, a, c, 3.31, 3.41, .25, STEEL);
      if (k % 3) quad(d, a, c, .83, .96, .25, warm ? BRASS : GRAY);
    }
  }
  if (base > 9) for (const y of [h + 1.11, base - 1.46]) bar(d, 0, len, y, y + .16, 0, .35, STEEL);
  if (door && len > (hotel ? 16 : 7)) doors(L, edge, { hotel, warm, shade });
}
