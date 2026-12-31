import { edge, walls, slab, addBox, addStrut } from '../leveled-kit.mjs';
import { panel, stone, shadow, bronze, oak, ash, metal } from './glass.mjs';
import { doors } from './shopfronts.mjs';
import { screens, veil, portal, atrium } from './station-screens.mjs';
import { garden } from './station-terrace.mjs';

function storefront(L, e, s, t, y, height, index) {
  const { b, d } = L;
  const n = Math.ceil((t - s) / 5.1), size = (t - s) / n;
  for (let i = 0; i < n; i++) {
    const x = s + i * size;
    L.foyer(b, panel(e, x, x + size, y + .07, y + height - .12, .08), (index + i * 3) % 8,
      index % 2 ? 0xbfced5 : 0xe4d9cf);
    e.quad(b, x, x + .27, y, y + height, .18, index % 2 ? metal : shadow);
    for (let j = 1; j < 4; j++) {
      const u = x + size * j / 4;
      e.quad(d, u, u + .09, y, y + height, .16, shadow);
    }
    e.quad(d, x, x + size, y + 2.96, y + 3.07, .19, shadow);
  }
}

export function departmentStore(L, site, coll) {
  const { b, d } = L, { deck, plan } = site;
  const terrace = 11.74;
  const upper = [plan[10], plan[7], [81.11, 46], [61.5, 46], [61.5, 32.6], [-78.72, 32.6]];
  coll.push({ pts: plan, h: terrace }, { pts: upper, h: deck });
  screens(L);
  garden(L, plan, terrace);
  slab(b, upper, deck, 0xafa794);
  portal(L, edge(upper[2], upper[1], -1), deck, true);
  portal(L, edge(upper[1], upper[0], -1), deck, false);
  atrium(L, deck);
  const left = edge([-28, 32.6], upper[5]);
  veil(L, left, 0, left.len, terrace, deck);
  for (const e of [edge(upper[2], upper[3]), edge(upper[3], upper[4])]) {
    e.quad(b, 0, e.len, terrace, deck, 0, ash);
    veil(L, e, 0, e.len, terrace, deck);
  }
  const west = edge(upper[5], upper[0]);
  const south = edge(plan[6], upper[2], -1);
  veil(L, west, 0, west.len, terrace, deck);
  for (let i = 0; i < 12; i++)
    west.quad(d, 47 + 2.65 * i, 48 + 2.65 * i, terrace + 1, deck - 2, 1, 0x808888);
  walls(plan, (e, i) => {
    if (i >= 6 && i < 10) return;
    const w = e.len;
    e.quad(b, 0, w, -10, terrace, 0, shadow);
    const y = i === 10 || i === 11 ? -4.4 : 0;
    storefront(L, e, 0, w, y, 4.91, i);
    e.quad(b, 0, w, y + 4.78, terrace, .026, bronze);
    storefront(L, e, 0, w, 5.22, 5.44, 5);
    // A taller upper band is set back above the garden. The rounded
    // shop windows at the corner follow the surveyed series of chords.
    e.quad(b, 0, w, terrace - .9, terrace, .4, metal);
    e.quad(b, 0, w, y + 4.72, 5.2, .44, 0xa99582);
    L.light(d, panel(e, 0, w, 4.91, 5.06, .5), 'lobby');
    if (w >= 20) doors(L, e, w / 2 - 5, w / 2 + 5, y, 4.59, 3.56, bronze);
  });
  south.quad(b, 0, south.len, -9, terrace, 0, ash);
  storefront(L, south, 0, south.len, .12, 4.97, 3);
  storefront(L, south, 0, south.len, 5.34, 5.47, 6);
  // Raised roof monitors and ventilation rows stop short of both
  // residential towers on the northwest corner.
  for (const x of [-18, 4, 26, 48]) {
    const y = deck + 2.73;
    addBox(b, x, x + 14, deck, y, -38, 18, metal);
    for (let i = 0; i < 9; i++) {
      const z = i * 6.05 - 36;
      d.pushQuad(0, [x + 1, y + .05, z], [x + 1, y + .05, z + 4.7],
        [x + 13, y + .05, z + 4.7], [x + 13, y + .05, z], i % 3 ? 0x738794 : 0x536b78);
    }
  }
}

export function arcade(L, { plan, deck }, coll) {
  const { b, d } = L;
  coll.push({ pts: plan, h: deck });
  slab(b, plan, deck, 0x939487);
  walls(plan, (e, i) => {
    const w = e.len, courtyard = i >= 18 && i < 25;
    const gate = i === 0 || i === 15 || i === 25;
    e.quad(b, 0, w, -9, deck, 0, courtyard ? ash : 0xb8aa9b);
    if (w < 4.9) return;
    const y = i === 17 || i === 25 ? -1.63 : 0;
    for (let j = 0; j < 2; j++) {
      const h = y + j * 5.4;
      storefront(L, e, 0, w, h, 4.75, i + j);
      e.quad(b, 0, w, h + 4.7, h + 5.4, .39, courtyard ? bronze : stone);
    }
    e.quad(b, 0, w, deck - 1, deck, .4, stone);
    if (gate) {
      const c = i === 0 ? w * .64 : w * .44;
      e.bar(b, c - 11.2, c + 11.2, 5.7, 6.46, .1, 3.21, ash);
      L.light(b, panel(e, c - 11, c + 11, 5.73, 5.92, 3.28), 'amber');
      for (let s = c - 10; s < c + 11; s += 5) {
        e.bar(b, s - .54, s + .52, 6.46, deck, 0, 2.7, stone);
        e.quad(d, s + .05, s + .48, 6.47, deck - .03, 2.75, 0xc36639);
      }
      doors(L, e, c - 5.6, c + 5.6, y, 4.43, 3.82, shadow);
    }
    const n = Math.ceil(w / 9);
    for (let j = 0; j < n; j++) {
      const x = w * j / n;
      e.quad(b, x, x + .55, -4.2, deck, .49, j % 3 ? stone : oak);
      if (!courtyard) e.quad(d, x, x + .088, y, deck, .56, ash);
    }
    if (i < 16 && w >= 9.6) {
      e.bar(b, .26, w - .26, 4.12, 4.49, 0, 1.75, metal);
      L.light(d, panel(e, .3, w - .3, 4.13, 4.25, 1.82), 'lobby');
    }
    // A recessed railing separates the roof gardens from the shops.
    e.quad(b, 0, w, deck + .84, deck + 1, -.3, metal);
    for (let j = 0; j < n * 2; j++) {
      const s = j * w / (2 * n);
      e.quad(d, s, s + .13, deck, deck + .98, -.32, ash);
    }
  });
  for (const x of [-73, 55]) {
    const e = edge([x, -21], [x, 13]);
    e.bar(b, 0, e.len, deck, deck + .88, -4.7, 5.5, 0x668254);
    for (let i = 0; i < 7; i++) {
      const t = 1.6 + i * 4.71;
      for (const side of [-1, 1])
        addStrut(d, e.p(t, deck + .86, side * 2.2), e.p(t, deck + 3.1, side * 2.2), .13, bronze);
      addStrut(d, e.p(t, deck + 3, -2.7), e.p(t, deck + 3, 2.7), .16, oak);
    }
  }
}
