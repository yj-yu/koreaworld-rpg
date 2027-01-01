import { GLASS, addBox, addPolyFrustum, edge, slab } from '../leveled-kit.mjs';
import { deck, pane, core, white } from './dream-glass.mjs';
import { jets, rim } from './nohyeong.mjs';

const bronze = 0xc29a63, stone = 0x998778;
const disk = (b, cx, cz, y0, y1, r0, r1, hex, sides = 10) =>
  addPolyFrustum(b, { cx, cz, y0, y1, r0, r1, sides, hex });

function bowl(L, x, z, r, y, jets) {
  const { b, d } = L, count = r > 6 ? 48 : 16;
  const ring = rim(x, z, r, count);
  const lip = rim(x, z, r * .898, count);
  const colour = jets ? bronze : 0x9c8d78;
  // The lip and outer edge have matching stations. Join them in order
  // so the packed rim never crosses itself at a shallow diagonal.
  const top = ([u, v]) => [u, y + .58, v];
  for (let i = 0; i < count; i++) {
    const next = (i + 1) % count;
    b.pushQuad(0, top(ring[i]), top(lip[i]), top(lip[next]), top(ring[next]), colour, [0, 1, 0]);
  }
  if (jets) slab(b, lip, y + .51, 0x876744);
  else {
    const surface = b.buckets[GLASS];
    const uv = ([u, v]) => [(240 + 14 * (u - x) / (.898 * r)) / 256, (14 + 8 * (v - z) / (.898 * r)) / 256];
    for (let i = 0; i < count; i++) {
      const a = lip[i], c = lip[(i + 1) % count], h = y + .51;
      b.pushTri(GLASS, [x, h, z], [c[0], h, c[1]], [a[0], h, a[1]], 0xffffff);
      (surface.uv ??= []).push(...uv([x, z]), ...uv(c), ...uv(a));
    }
  }
  for (let i = 0; i < count; i++) {
    const next = (i + 1) % count;
    const e = edge(ring[i], ring[next]), inside = edge(lip[next], lip[i]);
    e.quad(b, 0, e.len, jets ? y - 1.03 : deck, y + .58, 0, stone);
    inside.quad(d, 0, inside.len, y + .44, y + .6, 0, bronze);
    if (jets) L.light(b, pane(e, 0, e.len, y + .32, y + .45, .064), 'amber');
  }
}

function cascade(L, x, z, y, r) {
  const { b, d } = L;
  bowl(L, x, z, r, y, true);
  for (let i = 0; i < 3; i++) {
    const h = y + .53 + i * .51, s = r * (.78 - .21 * i);
    disk(b, x, z, h - .04, h + .54, s, s * .81, i % 2 ? 0xb28550 : 0x979389);
    disk(d, x, z, h + .43, h + .59, s * .85, s * .85, bronze);
    const ring = rim(x, z, s * .89, 10);
    for (let j = 0; j < ring.length; j++) {
      const e = edge(ring[j], ring[(j + 1) % ring.length]);
      L.light(d, pane(e, .014, e.len - .014, h + .37, h + .52, .041), 'amber');
    }
  }
}

// The warm round infinity pool lies on the northwest corner. Raised
// tubs, two lawn pockets and the sun beds surround it. It is scenery.
export function terrace(L) {
  const { b, d } = L;
  for (const jet of jets) cascade(L, ...jet);
  const x = -40.5, z = -29.1;
  disk(b, x, z, deck, deck + .16, 20.8, 20.69, 0xab9b88, 30);
  bowl(L, x, z, 15.4, deck + .14, false);
  bowl(L, -7.5, -26, 5.43, deck + .038, false);
  bowl(L, -12.2, -40, 3.8, deck + .08, false);
  for (const [u, v] of [[-41, -1], [-26, -7]]) {
    const patch = rim(u, v, 4.4, 18).map(([a, c]) => [a, v + (c - v) * 1.36]);
    slab(b, patch, deck + .28, 0x55854d);
  }
  for (let i = 0; i < 18; i++) {
    const t = i * Math.PI / 12, c = Math.cos(t), s = Math.sin(t);
    const at = (u, radius, h) => [x + c * radius - s * u, deck + h, z + s * radius + c * u];
    const strip = (r0, r1, lo, hi, w, hex) => {
      d.pushQuad(0, at(-w, r0, lo), at(w, r0, lo), at(w, r1, hi), at(-w, r1, hi), hex, [0, 1, 0]);
    };
    strip(16.64, 18.14, .48, .54, .66, white);
    strip(18.14, 19.1, .54, 1.19, .66, i % 4 === 0 ? bronze : 0xede7e3);
    strip(16.64, 16.72, .47, .18, .63, core);
    if (i % 3 === 0) {
      const [a, , h] = at(1.81, 19.22, 0);
      disk(b, a, h, deck + .12, deck + 3.15, .083, .064, core, 5);
      disk(b, a, h, deck + 2.71, deck + 3.34, 1.89, .11, white, 8);
    }
    if (i % 4 === 2) {
      const [a, , h] = at(1.73, 20.73, 0);
      disk(b, a, h, deck, deck + 1.47, .77, 1.01, bronze);
      disk(d, a, h, deck + .93, deck + 4.1, .16, .08, 0x765a34, 6);
      disk(d, a, h, deck + 3.3, deck + 4.52, 1.69, .93, 0x426547, 8);
      disk(d, a + .98, h + .41, deck + 3.1, deck + 4.73, .98, .26, 0x638247, 6);
      disk(d, a - .82, h - .35, deck + 3.6, deck + 5.08, .83, .31, 0x73925d, 6);
    }
  }
  for (let i = 0; i < 5; i++) {
    const u = -12 + i * 5.86;
    addBox(b, u, u + 5, deck + 2.68, deck + 3.07, -11, -6.13, white);
    addBox(d, u, u + 5, deck, deck + .56, -10, -8.18, stone);
    for (const a of [u, u + 4.72]) addBox(b, a, a + .28, deck, deck + 2.74, -10, -9.54, core);
    const e = edge([u, -11], [u + 5, -11]);
    L.light(b, pane(e, .14, 4.86, deck + 2.76, deck + 2.86, .03), 'lobby');
  }
}
