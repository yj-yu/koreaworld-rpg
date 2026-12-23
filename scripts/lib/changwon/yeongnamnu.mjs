// Yeongnamnu: five by four bay raised hall, with a side pavilion to its east and a lower one down a stepped corridor.
// Colours, yellow walled rooms with green lattice windows, brown field stone terrace and the pierced stone
// parapet along the river path follow tourism photographs (korean.visitkorea.or.kr, viewed only).
import { addBox, addStrut, edge, GLOW } from '../leveled-kit.mjs';
import { paljak, matbae, column, gyeja, turn } from './giwa.mjs';

const RED = 0x662d28, GREEN = 0x4b675d, BLUE = 0x3f5a68, WOOD = 0x877868, CREAM = 0x68736a, STONE = [0xa39179, 0x8f8778, 0xb09a7c, 0x9a9389, 0x8a7a66], YELLOW = 0xc39d52, TEAL = 0x5e8278;

const span = (a, c, n) => Array.from({ length: n + 1 }, (_, i) => a + (c - a) * i / n);
const rim = (xs, zs) => xs.flatMap((x, i) => zs.map((z, j) => [x, z, i === 0 || j === 0 || i === xs.length - 1 || j === zs.length - 1])).filter(p => p[2]);

/** Lintel, bracket blocks and wall plate above a ring of columns, painted. */
function frieze({ b, d }, cx, cz, hx, hz, xs, zs, y, h, cream = CREAM) {
  const a = y + h * .3, c = y + h * .78, t = y + h;
  for (const s of [-1, 1]) {
    addBox(b, cx - hx, cx + hx, y, a, cz + s * hz - .13, cz + s * hz + .13, GREEN, 0, { bottom: true });
    addBox(b, cx - hx, cx + hx, a, c, cz + s * hz - .05, cz + s * hz + .05, cream);
    addBox(b, cx - hx, cx + hx, c, t, cz + s * hz - .16, cz + s * hz + .16, RED);
    addBox(b, cx + s * hx - .13, cx + s * hx + .13, y, a, cz - hz, cz + hz, GREEN, 0, { bottom: true });
    addBox(b, cx + s * hx - .05, cx + s * hx + .05, a, c, cz - hz, cz + hz, cream);
    addBox(b, cx + s * hx - .16, cx + s * hx + .16, c, t, cz - hz, cz + hz, RED);
    // Wing brackets on the columns, small painted props between them.
    const wing = (x, z, ox, oz, big) => {
      const w = big ? .13 : .3, o = big ? .85 : .16;
      for (const [k, y0, y1, hex] of big ? [[1, a - .2, a + .16, BLUE], [.72, a + .16, c, RED]] : [[1, a, c - .02, BLUE]]) {
        const L = o * k; addBox(big ? b : d, x + (ox ? (ox > 0 ? .05 : -L) : -w), x + (ox ? (ox > 0 ? L : -.05) : w), y0, y1, z + (oz ? (oz > 0 ? .05 : -L) : -w), z + (oz ? (oz > 0 ? L : -.05) : w), hex, 0, { bottom: true });
      }
    };
    xs.forEach((x, i) => { wing(x, cz + s * hz, 0, s, 1); if (i) wing((x + xs[i - 1]) / 2, cz + s * hz, 0, s, 0); });
    zs.forEach((z, i) => { wing(cx + s * hx, z, s, 0, 1); if (i) wing(cx + s * hx, (z + zs[i - 1]) / 2, s, 0, 0); });
  }
}

/** Rough coursed granite face with a flat top. */
function terrace(L, x0, x1, z0, z1, top, low) {
  addBox(L.b, x0, x1, top - .28, top, z0, z1, 0xa89b86);
  let y = top - .28, k = 0;
  while (y > low) {
    const h = k > 3 ? 9 : .7, o = .12 + k * .04, lo = Math.max(low, y - h);
    for (const [p, q, out] of [[[x0 - o, z1 + o], [x1 + o, z1 + o], 1], [[x1 + o, z1 + o], [x1 + o, z0 - o], 1], [[x1 + o, z0 - o], [x0 - o, z0 - o], 1], [[x0 - o, z0 - o], [x0 - o, z1 + o], 1]]) {
      const e = edge(p, q, -1), n = k > 3 ? 1 : Math.max(3, Math.round(e.len / 1.3));
      for (let i = 0; i < n; i++) e.quad(L.b, i * e.len / n, (i + 1) * e.len / n, lo, y, 0, STONE[(i * 7 + k * 3 + (i ^ k)) % 5]);
      e.quad(L.d, 0, e.len, y - .05, y, .02, 0x7f7a70);
    }
    addBox(L.d, x0 - o - .02, x1 + o + .02, y - .02, y, z0 - o - .02, z1 + o + .02, 0x9c968b);
    y = lo; k++;
  }
}

export function yeongnamnu(L) {
  const { b, d } = L, F = 3.7, T = 7.05, hx = 9.4, hz = 6.4, xs = span(-hx, hx, 5), zs = span(-hz, hz, 4);
  terrace(L, -11.2, 11.2, -8, 8.6, .15, -5.2);
  // Under storey: every column on a base stone, tie beams, floor.
  for (const x of xs) for (const z of zs) { column(b, x, z, .4, F - .3, .33, RED, Math.abs(z) > 6 ? 8 : 5); addBox(b, x - .5, x + .5, .1, .42, z - .5, z + .5, 0xaca69b); }
  for (const z of zs) addBox(b, -hx, hx, F - .75, F - .3, z - .14, z + .14, 0x55302a, 0, { bottom: true });
  addBox(b, -hx - 1, hx + 1, F - .3, F, -hz - 1, hz + 1, WOOD, 0, { bottom: true });
  for (let x = -hx - .7; x < hx + 1; x += .75) for (const s of [-1, 1]) addBox(d, x - .08, x + .08, F - .5, F - .3, s * (hz + .1), s * (hz + .96), 0x55302a);
  gyeja(L, [[-hx - .9, hz + .9], [hx + .9, hz + .9], [hx + .9, -4.3]], F);
  gyeja(L, [[-hx - .9, hz + .9], [-hx - .9, 7]], F); gyeja(L, [[-hx - .9, 3.6], [-hx - .9, -hz - .9], [hx + .9, -hz - .9]], F);
  for (const [x, z] of rim(xs, zs)) column(b, x, z, F, T, .27, RED);
  for (const x of xs.slice(1, -1)) for (const z of [zs[1], zs[3]]) column(b, x, z, F, T + 1.2, .27, RED, 6);
  for (const x of xs.slice(1, -1)) addBox(b, x - .2, x + .2, T + .55, T + 1.05, -hz, hz, GREEN, 0, { bottom: true });
  b.pushQuad(0, [-hx, T + 1.35, -hz], [hx, T + 1.35, -hz], [hx, T + 1.35, hz], [-hx, T + 1.35, hz], 0x7d4a3b, [0, -1, 0]);
  frieze(L, 0, 0, hx, hz, xs, zs, T - .15, 1.5);
  paljak(L, { ex: 12.1, ez: 9.2, gx: 8.6, y0: T + .75, y1: T + 5.3, lift: .85, bx: hx + .15, bz: hz + .15, yb: T + 1.4, nu: 12, step: .7, tile: 0x66635f, rib: 0x827e78, soffit: 0x4b4038, rafter: 0x4f6b60, gable: 0x6e3a30, ridgeW: .5, ridgeH: .7 });
  // Three blank name boards on the river front, more under the beams inside.
  for (const [x, w, h] of [[0, 1.5, 1.05], [-5.6, 1.15, .75], [5.6, 1.15, .75]]) {
    addBox(b, x - w, x + w, T - .1, T - .1 + h, hz + .95, hz + 1.05, 0x6b5a48); addBox(b, x - w + .12, x + w - .12, T + .02, T - .22 + h, hz + 1, hz + 1.08, 0x2f3236);
  }
  for (const x of xs.slice(1, -1)) addBox(d, x - .9, x + .9, T - .2, T + .45, zs[1] + .3, zs[1] + .36, 0x6b4a36);
  for (const x of [-5.6, 0, 5.6]) for (const z of [-3.2, 3.2]) { addBox(b, x - .2, x + .2, T - .35, T + .05, z - .2, z + .2, 0xffe2b0, GLOW, { bottom: true }); addBox(d, x - .02, x + .02, T + .05, T + 1.3, z - .02, z + .02, 0x4a4038); }

  for (const s of [-1, 1]) { for (const [a, c] of [[-hx, hx]]) addBox(b, a + .3, c - .3, T - .24, T - .18, s * (hz + .2) - .05, s * (hz + .2) + .05, 0xffe2b0, GLOW, { bottom: true }); addBox(b, s * (hx + .2) - .05, s * (hx + .2) + .05, T - .24, T - .18, -hz + .3, hz - .3, 0xffe2b0, GLOW, { bottom: true }); }

  // Rear east pavilion (Neungpa) on tall posts, half of it closed rooms.
  const nx = 18, nz = -6.2, Nx = span(nx - 4, nx + 4, 3), Nz = span(nz - 3.4, nz + 3.4, 2);
  addBox(b, nx - 4.9, nx + 4.9, -4, .55, nz - 4.3, nz + 4.3, 0xaea89d);
  for (const x of Nx) for (const z of Nz) column(b, x, z, .55, F - .25, .25, RED);
  addBox(b, nx - 4.7, nx + 4.7, F - .25, F, nz - 4.1, nz + 4.1, WOOD, 0, { bottom: true });
  for (const [x, z] of rim(Nx, Nz)) column(b, x, z, F, F + 2.55, .2, RED);
  frieze(L, nx, nz, 4, 3.4, Nx, Nz, F + 2.45, 1);
  doors(L, nx + 1.333 - 2.667, nx + 4, nz - 3.4, nz + 3.4, F, F + 2.45);
  gyeja(L, [[nx - 4.6, nz + 1.9], [nx - 4.6, nz + 4], [nx + 4.6, nz + 4], [nx + 4.6, nz - 4], [nx - 4.6, nz - 4], [nx - 4.6, nz - 2]], F, { h: .8 });
  paljak(L, { cx: nx, cz: nz, ex: 5.7, ez: 5.1, gx: 3.4, y0: F + 3, y1: F + 5.9, lift: .5, bx: 4.1, bz: 3.5, yb: F + 3.45, nu: 8, tile: 0x54575b, soffit: 0x4b4038, rafter: 0x4f6b60, gable: 0x6e3a30 });
  // Covered link from the hall to that pavilion.
  addBox(b, hx + .8, nx - 4.6, F - .25, F - .02, -8.2, -4.4, WOOD, 0, { bottom: true });
  for (const x of [11.6]) for (const z of [-7.8, -4.8]) { column(b, x, z, -3, F + 2.1, .19, RED, 6); addBox(b, x - .35, x + .35, -4, .3, z - .35, z + .35, 0xaca69b); }
  for (const z of [-4.5, -8.1]) gyeja(L, [[hx + 1, z], [nx - 4.6, z]], F, { h: .8 });
  for (const z of [-7.8, -4.8]) addBox(b, 9.6, 14, F + 2.1, F + 2.4, z - .1, z + .1, GREEN, 0, { bottom: true });
  matbae(L, { x0: 9.7, x1: 13.8, cz: -6.3, ez: 2.4, y0: F + 2.1, y1: F + 3.5, bz: 1.8 });

  // Lower west pavilion (Chimnyu) at the end of the stepped corridor.
  const cx = -21.2, cz = 5.6, G = -3.6, f = -.7, Cx = span(cx - 3.7, cx + 3.7, 3), Cz = span(cz - 3, cz + 3, 2);
  // Closed end bays of the lower pavilion, the middle one open.
  for (const s of [-1, 1]) doors(L, cx + (s < 0 ? -3.7 : 1.233), cx + (s < 0 ? -1.233 : 3.7), cz - 3, cz + 3, f, f + 2.4, [1, 2, 1, 2]);
  terrace(L, cx - 4.8, cx + 4.6, cz - 4, cz + 4.2, G, -7.4);
  for (const x of Cx) for (const z of Cz) column(b, x, z, G, f - .25, .24, RED);
  addBox(b, cx - 4.5, cx + 4.5, f - .25, f, cz - 3.8, cz + 3.8, WOOD, 0, { bottom: true });
  for (const [x, z] of rim(Cx, Cz)) column(b, x, z, f, f + 2.5, .19, RED);
  frieze(L, cx, cz, 3.7, 3, Cx, Cz, f + 2.4, .95);
  gyeja(L, [[cx + 4.4, cz + 1.7], [cx + 4.4, cz + 3.7], [cx - 4.4, cz + 3.7], [cx - 4.4, cz - 3.7], [cx + 4.4, cz - 3.7], [cx + 4.4, cz - 1.9]], f, { h: .8 });
  paljak(L, { cx, cz, ex: 5.4, ez: 4.7, gx: 3.2, y0: f + 2.9, y1: f + 5.7, lift: .5, bx: 3.85, bz: 3.15, yb: f + 3.35, nu: 8, tile: 0x54575b, soffit: 0x4b4038, rafter: 0x4f6b60, gable: 0x6e3a30 });
  // Three roofs stepping down over the stair.
  const X0 = -10.2, X1 = -16.9, n = 15, w = (X0 - X1) / n, r = (F - f) / n;
  for (let i = 0; i < n; i++) addBox(b, X0 - w * (i + 1), X0 - w * i, F - r * (i + 1) - .3, F - r * i, cz - 1.7, cz + 1.7, WOOD, 0, { bottom: true });
  for (let i = 0; i < 3; i++) {
    const a = X0 + .4 - i * 2.35, c = a - 2.55, y = F - i * 1.45 + 1.95;
    for (const s of [-1, 1]) {
      column(b, c + .3, cz + s * 1.7, G - .4 + (2 - i) * .9, y + .2, .17, RED, 6); addBox(b, c, c + .62, G - 1.6, G - .3 + (2 - i) * .9, cz + s * 1.7 - .32, cz + s * 1.7 + .32, 0xaca69b);
      addBox(b, c, a, y, y + .28, cz + s * 1.7 - .1, cz + s * 1.7 + .1, GREEN, 0, { bottom: true });
      const y0 = F - (i * 2.35 - .4) / w * r, y1 = F - (i * 2.35 + 2.15) / w * r;
      for (const o of [.85, .3]) addStrut(o > .5 ? b : d, [a, Math.min(F, y0) + o, cz + s * 1.7], [c, y1 + o, cz + s * 1.7], .05, RED);
    }
    matbae(L, { x0: c - .1, x1: a + .2, cz, ez: 2.75, y0: y + .05, y1: y + 1.55, bz: 1.8 });
  }
  // River path and its parapet, stepping down to the lower pavilion.
  const way = [[-29, 13.2, -3.7], [-16.6, 11.9, -3.5], [-13.2, 11.6, -1.9], [-11, 11.5, -.95], [12.6, 11.3, -.95], [16, 7.2, -.6], [20.4, 2.7, .1], [26.4, -.6, .6]];
  parapet(L, way);
  b.pushQuad(0, [-12.4, -.95, 8.4], [-12.4, -.95, 11.4], [12.6, -.95, 11.2], [12.6, -.95, 8.4], 0xb09a78, [0, 1, 0]);
  b.pushQuad(0, [11, -.94, 8.4], [12.6, -.95, 11.2], [16, -.6, 7.1], [12.4, -.6, 4], 0xb09a78, [0, 1, 0]);
  turn(L, -1.5);
}

/** Rooms with yellow plaster, a pair of green lattice windows in every bay and a red frame. */
function doors({ b, d }, x0, x1, z0, z1, y0, y1, count = [2, 2, 2, 2]) {
  [[[x0, z1], [x1, z1]], [[x1, z1], [x1, z0]], [[x1, z0], [x0, z0]], [[x0, z0], [x0, z1]]].forEach(([p, q], side) => {
    const e = edge(p, q, -1), n = count[side], w = e.len / n, a = y0 + .42, m = y1 - .72;
    e.quad(b, 0, e.len, y0, y1, 0, 0x5c2a25);
    for (let i = 0; i < n; i++) {
      const s = i * w, lit = (i * 5 + side) % 4 === 1, u = s + w * .31, v = s + w * .69;
      e.quad(b, s + .14, s + w - .14, m + .1, y1 - .14, .03, YELLOW); e.quad(b, s + .14, u - .1, a, m, .03, YELLOW); e.quad(b, v + .1, s + w - .14, a, m, .03, YELLOW);
      e.quad(b, u, v, a, m, .03, lit ? 0xd0c4a0 : TEAL, lit ? GLOW : 0);
      for (let k = 0; k <= 6; k++) e.quad(d, u + k * (v - u) / 6 - (k % 3 ? .014 : .035), u + k * (v - u) / 6 + (k % 3 ? .014 : .035), a, m, .05, k % 3 ? 0x46635b : 0x3e5850);
      for (const k of [.13, .5, .87]) e.quad(d, u, v, a + (m - a) * k, a + (m - a) * k + .025, .052, 0x46635b);
    }
  });
}

/** Waist high stone parapet in stepped lengths with square loopholes, on the bluff side of the path. */
function parapet({ b, d }, pts) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [p, q] = [pts[i], pts[i + 1]], e = edge([p[0], p[1]], [q[0], q[1]], 1), n = Math.max(1, Math.round(e.len / 2.4)), w = e.len / n;
    for (let k = 0; k < n; k++) {
      const s = k * w + .02, t = s + w - .04, y = p[2] + (q[2] - p[2]) * (k + .5) / n, c = [0xa19e97, 0x99968f, 0xa8a59d][(k + i) % 3];
      for (const o of [-.26, .26]) { e.quad(b, s, t, o > 0 ? y - 7 : y - .3, y + .92, o, c); }
      for (const v of [s, t]) b.pushQuad(0, e.p(v, y - .3, -.26), e.p(v, y + .92, -.26), e.p(v, y + .92, .26), e.p(v, y - .3, .26), 0x8d8a83);
      e.bar(b, s - .02, t + .02, y + .92, y + 1.12, -.36, .36, 0xb5b2aa); e.quad(d, s, t, y + .92, y + 1.12, -.36, 0xb5b2aa);
      for (const f of [.2, .5, .8]) for (const o of [-.27, .27]) e.quad(d, s + (t - s) * f - .11, s + (t - s) * f + .11, y + .42, y + .64, o, 0x2b2a28);
      for (const v of [.3, .62]) e.quad(d, s, t, y + v, y + v + .02, .265, 0x827f78);
    }
  }
}
