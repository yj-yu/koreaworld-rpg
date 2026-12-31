import { edge, walls, slab, addStrut } from '../leveled-kit.mjs';
import { panel, stone, metal, ash, shadow } from './glass.mjs';

const pearl = 0xf0ede5, denim = 0x50779a;
const sides = 24, tau = Math.PI * 2;

function crown(L, cx, cz, axis, base, top) {
  const { b, d } = L, { dx, dz } = axis;
  const pos = (u, v) => [cx + dx * u - dz * v, cz + dz * u + dx * v];
  const ring = (a, f) => Array.from({ length: sides }, (_, i) => {
    const t = i * tau / sides;
    return pos(a * Math.cos(t), f * Math.sin(t));
  });
  // Separate, open steel rim. Leave sky between the web members
  // instead of sealing the ellipse with a silver lid.
  const shaft = ring(10.1, 7.5), lip = ring(18.3, 12.4), inner = ring(15.7, 10.2);
  slab(b, shaft, top - 3.45, ash);
  walls(shaft, (e, i) => {
    L.screen(b, panel(e, 0, e.len, base, top - 3.45), i * 64 / sides, (i + 1) * 64 / sides,
      22, 22, i > 14 && i < 20 ? 0x899aaf : 0xffffff);
    e.quad(b, 0, .21, base, top - 3.44, .11, metal);
    e.quad(d, 0, e.len, base, base + 1.23, .17, shadow);
  });
  const point = (v, h, i) => [v[i % sides][0], h, v[i % sides][1]];
  const band = (a, c, y, h, tone) => {
    for (let i = 0; i < sides; i++)
      b.pushQuad(0, point(a, y, i), point(c, h, i), point(c, h, i + 1), point(a, y, i + 1), tone);
  };
  band(lip, inner, top, top, metal);
  band(lip, inner, top - .76, top - .76, ash);
  band(inner, inner, top - .76, top, stone);
  walls(lip, (e, i) => {
    e.quad(b, 0, e.len, top - .76, top, 0, pearl);
    L.light(b, panel(e, 0, e.len, top - .59, top - .39, .04), 'white');
    if (!(i % 6)) L.lamp(b, panel(e, 0, .5, top - .42, top, .11), false);
    // Each Warren truss touches the roof and supports the underside
    // of the annular canopy. The underside has its own amber spots.
    const p = point(inner, top - .74, i), q = point(shaft, top - 5.44, i);
    addStrut(b, p, q, .22, metal);
    addStrut(b, p, point(shaft, top - 5.44, i + 1), .16, ash);
    L.light(d, [point(lip, top - .80, i), point(inner, top - .80, i),
      point(inner, top - .80, i + 1), point(lip, top - .80, i + 1)], i % 2 ? 'white' : 'lobby', 0x89847f);
  });
  for (const side of [-1, 1]) {
    const [x, z] = pos(0, side * 12.6);
    const vent = edge([x - dx * 5, z - dz * 5], [x + dx * 5, z + dz * 5]);
    vent.bar(b, 0, 10, base, base + 1.68, -1.5, 1.5, metal);
    vent.quad(b, 0, 10, base, base + 1.68, -1.5, ash);
    for (let i = 0; i < 6; i++) {
      const s = .23 + i * 1.62;
      d.pushQuad(0, ...[[-1, s], [1, s], [1, s + 1.3], [-1, s + 1.3]].map(
        ([o, u]) => vent.p(u, base + 1.74, o)), shadow);
    }
  }
}

function recess(e, length) {
  // The two broad faces bow inward between the corner stacks.
  const { len, p } = e;
  const v = s => {
    const [x, , z] = p(len * s, 0, -length * Math.sin(Math.PI * s));
    return [x, z];
  };
  return [0, .15, .32, .5, .68, .85, 1].map(v);
}

export function tower(L, { shape, floors, top, last }, index, deck) {
  const { b, d } = L, rows = floors - 5;
  const xz = [0, 1].map(k => shape.reduce((s, v) => s + v[k] / shape.length, 0));
  const step = (last - deck) / (rows - 1), base = last + step;
  const run = [];
  walls(shape, (e, i) => {
    if (e.len > 24) run.push(...recess(e, 1.68).slice(0, -1));
    else run.push(shape[i]);
  });
  slab(b, run, base, ash);
  let perimeter = 0;
  walls(run, e => { perimeter += e.len; });
  let along = 0;
  walls(run, (e, i) => {
    const l = Math.round(along * 64 / perimeter);
    along += e.len;
    const r = Math.round(along * 64 / perimeter);
    const wide = e.len > 12, bay = e.len < 5.8 && i < 6;
    const blue = i === 7 || i === 9 || i === 17 || e.len > 10;
    const start = index ? 64 - r : l, end = index ? 64 - l : r;
    L.pane(b, panel(e, 0, e.len, deck, base), start, end, 0, rows, blue ? 0xacc8df : 0xffffff);
    const width = wide ? 1.27 : bay ? .42 : .64;
    e.quad(b, 0, width, deck, base, .14, stone);
    // Broad white strips between windows in the re-entrant corners.
    if (i === 1 || i === 4 || e.len < 4.1) {
      const r = e.len * (i === 1 || i === 4 ? .46 : .63);
      e.quad(b, .01, r, deck, base, .24, pearl);
      e.quad(d, r - .1, r, deck, base, .3, metal);
    }
    if (wide || i === 5 || i === 6 || i === 0 || i === 10) {
      e.bar(b, .05, width, deck, base, -.11, .5, pearl);
      e.quad(d, width, width + .22, deck, base, .09, ash);
    }
    if (wide) {
      for (const s of [e.len * .36, e.len * .68, e.len - 1]) {
        e.quad(b, s, s + .58, deck, base, .19, stone);
        e.quad(d, s, s + .1, deck, base, .23, metal);
      }
    }
    const mid = Math.round(rows * .5);
    for (const j of [mid, rows - 2]) {
      const bottom = deck + step * j;
      e.quad(b, 0, e.len, bottom, bottom + .93, .32, pearl);
      if (blue) {
        // The blue service windows run through the horizontal belt
        // below the middle of each tower, also visible at a distance.
        if (j === mid) {
          e.quad(b, width, e.len, bottom - step * 2.1, bottom + .96, .24, 0x47688b);
          for (let k = 0; k < 2; k++)
            e.quad(d, width, e.len, bottom - k * step - .35, bottom - k * step, .36, stone);
        }
        L.pane(b, panel(e, width, e.len, bottom + .96, Math.min(base - .98, bottom + step * 2.8), .23),
          start, end, j, Math.min(rows, j + 3), denim);
        for (const i of [1, 2]) e.quad(d, width, e.len, bottom + step * i, bottom + step * i + .27, .34, metal);
      }
    }
    e.quad(b, 0, e.len, base - .91, base, .38, pearl);
    // Project the sill on the side stacks. The central bays rely on
    // the horizontal bands already painted in the window image.
    if (wide || i === 7 || i === 9) {
      for (let j = 0; j < rows; j++) {
        const y = deck + j * step;
        if (j === mid || j === rows - 2) continue;
        e.quad(d, 0, e.len, y, y + .62, .37, stone);
        if (j < 15 || j > rows - 8)
          d.pushQuad(0, e.p(0, y + .62), e.p(0, y + .62, .38), e.p(e.len, y + .62, .38), e.p(e.len, y + .62), ash);
      }
    }
    if (i % 6 === 0) for (let j = rows - 1; j >= 0; j -= 15) {
      const y = deck + step * j;
      L.lamp(b, panel(e, .08, .52, y, y + .5, .57), false);
    }
  });
  crown(L, ...xz, edge(shape[0], shape[1]), base, top);
  return [['f', xz[0], -8, xz[1], 21, 27, 21, 27, base + 8, 4, .41, 0x9eaab0],
    ['f', xz[0], base, xz[1], 13, 10, 15, 11, top - base, 12, .36, metal]];
}
