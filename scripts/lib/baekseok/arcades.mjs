import { walls, slab } from '../leveled-kit.mjs';
import { panel, brass, iron, cream, stone, brick, dark, roof, entrance, storefront } from './facade.mjs';

const shade = [0x8e3532, 0x683531, 0xaa6842, 0x3e574c];

// Elliptical brick reveal with spring blocks, a light stone keystone
// and a deep return to the glass at the back. The near layer carries
// the individual voussoirs and the ironwork.
function arch(L, e, a, c, up, pale) {
  const { b, d } = L, { p, quad } = e;
  const mid = (a + c) / 2, radius = (c - a) / 2;
  const tone = pale ? cream : 0xc68d69;
  const point = (k, j, depth) => {
    const angle = k * Math.PI / 8;
    return p(mid - Math.cos(angle) * (radius + j), up + Math.sin(angle) * (1.12 + j), depth);
  };
  for (let j = 0; j < 8; j++) {
    b.pushQuad(0, point(j, 0, .34), point(j, .27, .34), point(j + 1, .27, .34), point(j + 1, 0, .34), tone);
    d.pushQuad(0, point(j, 0, .08), point(j, 0, .34), point(j + 1, 0, .34), point(j + 1, 0, .08), dark);
    if (j) d.pushQuad(0, point(j - .027, 0, .4), point(j - .027, .27, .4),
      point(j + .027, .27, .4), point(j + .027, 0, .4), j === 4 ? cream : stone);
  }
  for (const x of [a, c]) {
    quad(b, x - .1, x + .1, up - 3.55, up + .04, .35, tone);
    quad(d, x - .2, x + .2, up - .26, up, .41, cream);
  }
}

function awning(L, e, a, c, high, seed) {
  const { b, d } = L, { quad, p } = e;
  const hue = shade[seed % shade.length];
  const cloth = (m, x, t, y, colour) => m.pushQuad(0, p(x, y, 1.65),
    p(x, y + .79, .14), p(t, y + .79, .14), p(t, y, 1.65), colour);
  cloth(b, a, c, high, hue);
  quad(b, a, c, high - .27, high, 1.65, hue);
  if (seed % 3) return;
  const n = Math.ceil((c - a) / .57);
  for (let j = 0; j < n; j++) {
    const x = a + j * (c - a) / n, t = x + .4 * (c - a) / n;
    cloth(d, x, t, high + .038, cream);
    quad(d, x, t, high - .27, high, 1.69, cream);
  }
}

function balcony(L, e, a, c, y) {
  const { b, d } = L, { quad, bar } = e;
  bar(b, a - .16, c + .16, y, y + .29, 0, .99, stone);
  for (const height of [.46, 1.31]) quad(b, a, c, y + height, y + height + .085, .94, iron);
  const n = Math.ceil((c - a) / .39);
  for (let j = 0; j <= n; j++) {
    const x = a + j * (c - a) / n;
    quad(d, x - .036, x + .036, y + .27, y + 1.34, .94, iron);
  }
}

// Shop units follow the slope to keep door bases at pavement height.
function shops(L, e, a, c, y, tone, seed, front, annexe) {
  const { b, d } = L, { quad, bar } = e;
  const w = c - a, left = a + .42, right = c - .42;
  const arched = front && (annexe || seed % 3 !== 1);
  const awn = front && (!arched || seed % 5 === 2);
  const offset = annexe ? .12 : .08;
  if (tone === brick) L.foyer(b, panel(e, a, c, y - .8, y + 5.6), 7);
  else quad(b, a, c, y - .8, y + 5.6, 0, tone);
  const slot = seed % 9 > 6 ? 6 : seed % 5;
  storefront(L, e, left, right, y - .37, y + (arched ? 3.8 : 4.02), slot, offset);
  if (arched) {
    arch(L, e, left, right, y + 2.89, tone !== brick);
    // Masonry over the two corners of the shop glass.
    for (const side of [-1, 1]) {
      const at = side < 0 ? left : right, mid = (a + c) / 2;
      const edge = (x, v) => e.p(x, y + v, .21);
      b.pushQuad(0, edge(at, 3), edge(at, 3.96), edge(mid, 3.96),
        edge(at - side * w * .099, 3.54), tone);
    }
  }
  if (awn) awning(L, e, left - .17, right + .17, y + 3.73, seed);
  if (front) {
    bar(d, a - .13, a + .13, y - .8, y + 5.48, 0, .39, tone);
    const cap = y + 4.62;
    quad(b, a + w * .23, c - w * .23, cap, cap + .47, .22, dark);
    L.light(d, panel(e, a + w * .32, c - w * .32, cap + .21, cap + .29, .27), 'lobby');
    if (seed % 2 === 0) {
      bar(d, a - .16, a + .16, y + 2.46, y + 3.35, .27, .71, iron);
      L.light(b, panel(e, a - .094, a + .094, y + 2.57, y + 3.16, .74), 'amber');
    }
  }
}

export function galleries(L, site) {
  const { b, d } = L, annexe = site.number === 2;
  const roofLine = annexe ? 14.86 : 12.32;
  walls(site.plan, (e, index) => {
    const { len, quad, bar } = e;
    const front = annexe || index <= 10 || index >= 33;
    const door = index === (annexe ? 1 : 8);
    const width = door ? 7.4 : 0;
    const colour = annexe || index < 1 || index >= 8 && index <= 11 ? brick : front ? cream : stone;
    const v0 = site.site[index][1], v1 = site.site[(index + 1) % site.site.length][1];
    const floor = t => (annexe ? -.12 : 0) - ((1 - t) * v0 + t * v1) * .016;
    const side = (a, c) => {
      const n = Math.max(1, Math.round((c - a) / (front ? 5.27 : 7.8)));
      for (let j = 0; j < n; j++) {
        const u = a + j * (c - a) / n, v = u + (c - a) / n;
        const y = floor((u + v) / (2 * len)), seed = j + 7 * index + Math.round(a);
        quad(b, u, v, -6, y - .8, 0, dark);
        shops(L, e, u, v, y, colour, seed, front, annexe);
        quad(b, u, v, y + 5.6, roofLine, 0, colour);
        const sill = y + 5.74;
        quad(b, u, v, sill - .41, sill, .39, stone);
        const at = u + .72, end = v - .72;
        if (end - at < .88) continue;
        if (front) {
          storefront(L, e, at, end, sill + .14, sill + 3.04, seed % 7, .12);
          if (seed % 3 !== 1) balcony(L, e, at, end, sill);
          if (annexe) {
            storefront(L, e, at + .22, end - .22, sill + 4.16, sill + 6.98, (seed + 3) % 7, .11);
            if (seed % 2) awning(L, e, at, end, sill + 6.51, seed);
          }
        } else L.panes(b, e, seed, at, end, sill + .3, sill + 3.62, 3, 1, 0xc5ced3, .12);
      }
    };
    if (door) {
      const a = (len - width) / 2, c = a + width;
      side(0, a);
      side(c, len);
      const y = floor(.5);
      entrance(L, e, len / 2, width, y, colour, brass);
      quad(b, a, c, y + 4.64, roofLine, 0, colour);
      storefront(L, e, a + .39, c - .39, y + 5.35, y + 9.4, 1, .19);
      if (annexe) storefront(L, e, a + .56, c - .56, y + 10.32, y + 13.39, 4, .17);
      else L.light(b, panel(e, a, c, y + 9.63, y + 9.79, .27), 'amber');
    } else side(0, len);
    quad(b, 0, len, roofLine - .82, roofLine, .22, stone);
    if (front) {
      if (!annexe && Math.min(v0, v1) > 28) {
        const count = Math.round(len / 4.3);
        for (let j = 0; j < count; j++) {
          const s = len / count * (j + .5);
          quad(d, s - .76, s + .76, 9.55, 10.56, .21, dark);
          for (const y of [9.69, 10, 10.31]) quad(d, s - .72, s + .72, y, y + .11, .27, stone);
        }
        quad(b, 0, len, 9.18, 9.44, .28, stone);
      }
      bar(d, 0, len, roofLine - .33, roofLine + .07, 0, .57, cream);
      quad(d, 0, len, roofLine - .9, roofLine - .78, .31, dark);
    }
    quad(b, 0, len, roofLine, roofLine + .48, 0, stone);
  });
  slab(b, site.plan, roofLine, roof);
}
