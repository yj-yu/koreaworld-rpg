import { slab, walls } from '../leveled-kit.mjs';
import { tower, terrace, wings } from './sites.mjs';
import { dark, roof, dove, cream, iron, stone, panel, shell, storefront, entrance } from './facade.mjs';

function vents(L, plan, y, high, cladding) {
  const { b, d } = L;
  walls(plan, (e, i) => {
    const { len, quad } = e;
    quad(b, 0, len, y, high, 0, cladding);
    const n = Math.ceil(len / 3);
    for (let j = 0; j < n; j++) {
      const a = (j + .05) * len / n, c = (j + .95) * len / n;
      quad(b, a, c, y + .46, high - .49, .14, iron);
      for (let k = y + .72; k < high - .57; k += .43) quad(d, a, c, k, k + .11, .2, stone);
    }
    if (i % 2) L.light(d, panel(e, .22, .52, high - .37, high - .1, .11), 'red');
  });
  slab(b, plan, high, roof);
}

export function terraceAndTower(L, site) {
  const { b, d } = L, { ring, top, farBox } = site;
  const curve = ring(terrace), high = ring(tower);
  // The upper housing steps around the curve. Shallow reveals and
  // green roof bays follow the shorter wall, away from the tower.
  walls(curve, (e, i) => {
    const { len, quad, bar } = e;
    const count = Math.ceil(len / 4.8), face = i < 5;
    quad(b, 0, len, 12.24, 26.9, 0, cream);
    for (let j = 0; j < count; j++) {
      const x = len / count * j, t = x + len / count;
      L.panes(b, e, 7 * i + j, x + .39, t - .39, 12.81, 25.95, 2, 4, 0xffecd2, .11);
      if (!face) continue;
      for (let k = 0; k < 4; k++) {
        const y = 12.67 + k * 3.31;
        bar(d, x + .16, t - .16, y, y + .24, 0, .84, stone);
        quad(d, x + .21, t - .21, y + 1, y + 1.14, .81, iron);
      }
      const mid = (x + t) / 2;
      b.pushQuad(0, e.p(x, 26.51, .28), e.p(mid, 28.34, .28),
        e.p(mid, 28.34, -3), e.p(x, 26.51, -3), 0x43867a);
      b.pushQuad(0, e.p(mid, 28.34, .28), e.p(t, 26.51, .28),
        e.p(t, 26.51, -3), e.p(mid, 28.34, -3), 0x356c63);
      b.pushTri(0, e.p(x, 26.54, .18), e.p(mid, 28.25, .18), e.p(t, 26.54, .18), cream);
    }
    quad(b, 0, len, 26.24, 26.88, .38, stone);
  });
  slab(b, curve, 26.86, roof);
  walls(high, (e, i) => {
    const { len, quad, bar } = e;
    const core = i === 4 || i === 5;
    const count = Math.round(len / (core ? 4.5 : 3.65));
    quad(b, 0, len, 11.88, top - 2, 0, core ? 0x898783 : 0xb29c89);
    for (let j = 0; j < count; j++) {
      const x = j * len / count, c = x + len / count;
      const band = !core && (j < 2 || j === count - 1);
      if (!core || j % 2) {
        L.panes(b, e, 11 * i + j, x + .34, c - .34, 12.86, 68.6,
          core ? 1 : 2, 16, band ? 0x9ababd : 0xffede3, .1);
        bar(b, x, x + .29, 12.41, 69.77, 0, .54, band ? 0x7e8583 : cream);
      }
      if (core) continue;
      for (let k = 0; k < 16; k++) {
        const y = 12.86 + k * (68.6 - 12.86) / 16;
        quad(d, x + .26, c, y, y + .54, .24, band ? iron : 0xb9a58f);
      }
    }
    quad(b, 0, len, top - 3.12, top - 1.3, .19, 0x96887f);
    if (i === 0 || i === 2) L.light(b, panel(e, 0, len, top - 2.53, top - 2.34, .23), 'white');
  });
  slab(b, high, top - 2, roof);
  vents(L, ring([[23, 97], [42, 97], [42, 110], [23, 110]]), top - 2.1, top, iron);
  return [
    farBox(27, 101, 37, 37, -3, 75, 0xab9d93),
    farBox(24, 56, 17, 54, -3, 30, cream, -.49),
    farBox(55, -2, 31, 84, -3, 16, stone),
    farBox(32, -63, 94, 21, -3, 16, dark, -.34),
  ];
}

export function annex(L, site) {
  const ring = site.ring([[-4, -26], [4, -26], [4, 3], [-4, 3]]);
  shell(L.b, ring, 14.85, site.top - .17, roof, stone);
  // Long clerestory over the detached gallery.
  for (let i = 0; i < 8; i++) {
    const v = -25.4 + 3.46 * i;
    const pane = site.ring([[-3.55, v], [3.55, v], [3.55, v + 3.17], [-3.55, v + 3.17]]);
    shell(L.b, pane, site.top - .18, site.top, 0x776e60, 0x7f989f);
  }
  return [site.farBox(0, -10, 14, 55, -3, 18.6, 0xac7c5c),
    site.farBox(-4, 28, 6, 23, -3, 18.6, cream)];
}

const white = 0xeeeae1, silver = 0xc0c3c5, graphite = 0x434b57;

function hall(L, e, side, x0, x1) {
  const { b, d } = L, { bar, quad } = e;
  const n = Math.max(1, Math.round((x1 - x0) / 6.2));
  const depth = .94;
  quad(b, x0, x1, -5, 10.95, 0, graphite);
  for (let j = 0; j < n; j++) {
    const a = x0 + j * (x1 - x0) / n, c = x0 + (j + 1) * (x1 - x0) / n;
    storefront(L, e, a + .12, c - .12, -.23, 5.72, (3 * side + j) % 7, .13);
    L.foyer(b, panel(e, a + .09, c - .09, 5.74, 10.91, .14), 4 + j % 3, 0x91b4bc);
    const panes = 4;
    for (let p = 1; p < panes; p++) {
      const s = a + p * (c - a) / panes;
      quad(d, s - .043, s + .043, .05, 10.9, .28, iron);
    }
    for (const y of [3.47, 5.62, 8.25]) quad(d, a, c, y, y + .14, .29, iron);
    bar(b, a, a + .6, -.91, 11, 0, depth, silver);
    quad(d, a, a + .6, -.91, 10.92, depth + .03, white);
  }
  bar(b, x1 - .6, x1, -.91, 11, 0, depth, silver);
}

// The glass hall is three storeys high beneath the larger tower.
// Expose the deep piers and slim window rails at street level.
function portico(L, e, i, height) {
  const { b, d } = L, { len, quad, bar } = e;
  const bays = len > 45 ? 6 : 4, depth = i === 0 ? 1.64 : .94;
  const bottom = i === 2 ? 10.94 : -.05;
  const footing = i === 2 ? bottom : -1.23;
  quad(b, 0, len, bottom - 5, height, 0, graphite);
  for (let j = 0; j < bays; j++) {
    const a = len * j / bays, z = len * (j + 1) / bays;
    const slot = (j + i) % 6;
    const windows = (lo, hi, variant) => {
      L.foyer(b, panel(e, a, z, lo, hi, .13), variant);
    };
    if (bottom < 0) {
      windows(bottom, 5.6, [5, 7, 5, 6, 5, 6][slot]);
      windows(5.6, 10.97, [6, 7, 5, 6, 7, 7][slot]);
      for (const y of [3.18, 5.6, 8.23]) quad(d, a, z, y, y + .13, .25, iron);
    }
    windows(10.97, height, [7, 6, 5, 7, 7, 7][slot]);
    bar(b, a, a + .6, footing, height, 0, depth, silver);
    quad(d, a, a + .6, footing, height, depth + .03, white);
    const panes = i === 0 ? 8 : 5;
    for (let k = 1; k < panes; k++) {
      const x = a + k * (z - a) / panes;
      quad(d, x - .047, x + .047, bottom, height, .23, iron);
    }
    for (const y of [10.95, 13.78, 15.91]) quad(d, a, z, y, y + .12, .25, iron);
  }
  bar(b, len - .6, len, footing, height, 0, depth, silver);
  bar(b, 0, len, height - .51, height, 0, depth + .16, white);
}

function offices(L, plan, top, main) {
  const { b, d } = L;
  const sill = main ? 18.2 : 11.4;
  const band = top - (main ? 5.4 : 2.1);
  walls(plan, (e, i) => {
    const { len, quad, bar } = e;
    const long = len > 45;
    quad(b, 0, len, main ? sill : 10.89, top, 0, white);
    if (main) {
      portico(L, e, i, sill);
      // Six texels per atlas unit. Two units make one full storey.
      const count = long ? 8 : 4, rise = (band - sill) / 16;
      for (let j = 0; j < count; j++) {
        const a = j * len / count, z = (j + 1) * len / count;
        for (let row = 0; row < 16; row += 8) {
          const u = ((j + i * 5 + (row ? 3 : 0)) % 8) * 6;
          const y = sill + row * rise;
          L.pane(b, panel(e, a, z, y, y + 8 * rise, .18), u, u + 6, 4 / 6, 100 / 6);
        }
        // Near the pavement the stepped openings also have projecting sills.
        for (let row = 0; row < 3; row++) for (const [u, v, h] of [[2, 10, 5], [14, 19, 5], [19, 22, 3]]) {
          const y = sill + (row + h / 12) * rise;
          const x = a + (z - a) * u / 24, t = a + (z - a) * v / 24;
          quad(d, x, t, y - .094, y, .31, silver);
          d.pushQuad(0, e.p(x, y, .18), e.p(x, y, .31), e.p(t, y, .31), e.p(t, y, .18), white, [0, 1, 0]);
        }
      }
      // A dark ribbon rounds the two corners at the top of the long street wall.
      const a = i === 3 ? len * .63 : 0, z = i === 1 ? len * .37 : len;
      if (i !== 2) {
        quad(b, a, z, band, top - 2.04, .14, 0x394e68);
        const n = Math.round((z - a) / 1.13);
        for (let j = 1; j < n; j++) {
          const s = a + j * (z - a) / n;
          quad(d, s - .05, s + .05, band, top - 2.04, .19, graphite);
        }
      }
    } else {
      const count = len > 33 ? 16 : 12;
      for (let j = 0; j < count; j += 4) {
        const a = j * len / count, z = (j + 4) * len / count, u = 48 + ((i * 3 + j) % 5) * 2;
        L.pane(b, panel(e, a, z, sill, band, .12), u, u + 8, 4 / 6, 100 / 6);
      }
    }
    quad(b, 0, len, top - .62, top, .16, silver);
    if (main && i % 2) for (const x of [.49, len - .49])
      L.light(b, panel(e, x - .21, x + .21, top - .62, top - .29, .24), 'red');
  });
  slab(b, plan, top, silver);
}

export function cityHall(L, site) {
  const { b, d } = L, { plan, top, ring, farBox } = site;
  walls(plan, (e, i) => {
    const { len, bar, quad } = e;
    // The portico wraps the long wall and 25 m of each return.
    // The short end facing the inner court has a 1 m stone pier.
    if (i === 0) return;
    if (i === 1) {
      bar(b, len - 1, len, -5, 11, 0, .43, white);
      return;
    }
    const side = (x, z) => hall(L, e, i, x, z);
    if (i === 5) {
      const m = len * 19 / 63;
      side(0, m - 5);
      side(m + 5, len - 25);
      entrance(L, e, m, 10, 0, graphite, silver);
      quad(b, m - 5, m + 5, 4.65, 11, 0, graphite);
      storefront(L, e, m - 4.87, m + 4.87, 4.93, 10.78, 4, .14);
    } else side(0, len);
    bar(b, 0, i === 5 ? len - 25 : len, 10.93, 11.14, 0, .84, silver);
  });
  slab(b, plan, 11, graphite);
  offices(L, ring(wings[0]), top - .64, true);
  offices(L, ring(wings[1]), 64.36, false);
  for (const [wing, h] of [[wings[0], top], [wings[1], 65]]) {
    walls(ring(wing), e => {
      e.bar(b, 0, e.len, h - .69, h, -.42, .11, white);
    });
  }
  for (const [u, v, h] of [[-91, -55, top], [-91, -31, top], [-62, -33, 65]]) {
    shell(b, ring([[u, v], [u + 9, v], [u + 9, v + 12], [u, v + 12]]),
      h - .69, h - .09, graphite, 0x81909b);
    for (let j = 0; j < 6; j++) {
      const z = v + .75 + j * 2;
      slab(d, ring([[u, z], [u + 9, z], [u + 9, z + .16], [u, z + .16]]), h - .02, silver);
    }
  }
  return [farBox(-85.5, -42.5, 25, 57, -3, top + 3, white),
    farBox(-53.5, -27, 37, 28, -3, 68, silver)];
}
