// Guryongpo north breakwater light and Jukbyeon lighthouse.
// Guryongpo, published: round red concrete tower, 10 m, light 14 m above the sea,
// red flash. Estimated: proportions, door, gallery, base (common Korean harbour type).
// Jukbyeon, published: white octagonal concrete, about 16 m,
// lantern and gallery (1910 is the usual date). Estimated: window places, mouldings, porch, yard.
import { lathe, addPolyFrustum, addBox, tube, surface, GLASS, GLOW } from '../leveled-kit.mjs';
import { createLeveled, add, post, rbox, lerp, fence } from './common.mjs';

const cyl = (deg, r, y) => [Math.cos(deg * Math.PI / 180) * r, y, Math.sin(deg * Math.PI / 180) * r];
const ring = (r, y, n, off = 0) => Array.from({ length: n }, (_, i) => cyl(off + i / n * 360, r, y));

/** Lens and glazed lantern from y up: lit lens, panes, bars, dome, vane. */
function lantern(L, y, r, h, n, { wall, dome, bars = 0xd0d2d0, off = 0, low = .5 }) {
  const { b, d } = L;
  lathe(b, 0, 0, [[r, y], [r, y + low]], wall, { sides: n, hard: n < 13, from: off * Math.PI / 180, to: off * Math.PI / 180 + Math.PI * 2 });
  lathe(b, 0, 0, [[r - .03, y + low], [r - .03, y + h]], 0x5b7480, { sides: n, bucket: GLASS, hard: true, from: off * Math.PI / 180, to: off * Math.PI / 180 + Math.PI * 2 });
  // The lit lens shows as a drum just outside the dark glass line.
  lathe(b, 0, 0, [[r - .015, y + low + (h - low) * .28], [r - .015, y + low + (h - low) * .72]], 0xf0e2c0, { sides: n, bucket: GLOW, hard: true, from: off * Math.PI / 180, to: off * Math.PI / 180 + Math.PI * 2 });
  for (const p of ring(r, y + low, n, off)) post(b, p, h - low, .035, bars);
  for (const k of [.28, .72]) lathe(d, 0, 0, [[r + .02, y + low + (h - low) * k - .02], [r + .02, y + low + (h - low) * k + .02]], bars, { sides: n });
  const Y = y + h, R = r + .16;
  lathe(b, 0, 0, [[r, Y - .02], [R, Y], [R, Y + .1], [R * .92, Y + .22], [R * .7, Y + R * .5], [R * .38, Y + R * .74], [.12, Y + R * .84], [.1, Y + R * .84 + .12], [.17, Y + R * .84 + .25], [.1, Y + R * .84 + .4], [.02, Y + R * .84 + .42]], dome, { sides: 24 });
  tube(b, [[0, Y + R * .84 + .4, 0], [0, Y + R * .84 + 1.5, 0]], .025, 0xb8bcbc, { sides: 4 });
  return Y + R * .84 + 1.5;
}
function gallery(L, y, r, hex, n = 20, off = 0, h = 1.05) {
  const { b, d } = L;
  for (const p of ring(r, y, n, off)) post(b, p, h, .022, hex);
  for (const [k, t, w] of [[1, b, .035], [.66, d, .016], [.33, d, .016]]) tube(t, ring(r, y + h * k, n, off), w, hex, { sides: 4, closed: true });
}
/** Ladder with safety hoops on the side deg. */
function ladder(L, deg, r0, r1, y0, y1, hex) {
  const at = (y, o, s) => { const p = cyl(deg, lerp(r0, r1, (y - y0) / (y1 - y0)) + o, y), a = deg * Math.PI / 180; return [p[0] - Math.sin(a) * s, y, p[2] + Math.cos(a) * s]; };
  for (const s of [-.22, .22]) tube(L.b, [at(y0, .2, s), at(y1, .2, s)], .025, hex, { sides: 4 });
  for (let y = y0 + .3; y < y1; y += .3) tube(L.d, [at(y, .2, -.22), at(y, .2, .22)], .014, hex, { sides: 3 });
  for (let y = y0 + 2.2; y < y1; y += .9) tube(L.d, [-1, -.8, -.3, .3, .8, 1].map((k, i) => at(y, .2 + [0, .32, .62, .62, .32, 0][i], k * .36)), .016, hex, { sides: 3 });
}

function guryongpo() {
  const L = createLeveled({ matte: { rough: .5 }, emissive: [1, .25, .16] }), { b, d } = L;
  const RED = 0xbd392c, DEEP = 0x9a2d23, CON = 0xa9a69e;
  // Breakwater head: round concrete base on a square block.
  addBox(b, -3.6, 3.6, -4, .25, -3.6, 3.6, CON);
  for (const s of [-1.2, 1.2]) { d.pushQuad(0, [s - .02, .256, -3.6], [s - .02, .256, 3.6], [s + .02, .256, 3.6], [s + .02, .256, -3.6], 0x86837b, [0, 1, 0]); d.pushQuad(0, [-3.6, .256, s - .02], [-3.6, .256, s + .02], [3.6, .256, s + .02], [3.6, .256, s - .02], 0x86837b, [0, 1, 0]); }
  lathe(b, 0, 0, [[2.45, .25], [2.45, .95], [2.3, 1.05], [1.7, 1.06]], 0xc9c6be, { sides: 32 });
  lathe(b, 0, 0, [[1.72, 1.05], [1.62, 1.35], [1.38, 4.2], [1.28, 8.2], [1.34, 8.6], [1.95, 9.05], [2.02, 9.2], [2.02, 9.5], [.9, 9.52]], RED, { sides: 32 });
  // Shallow formwork joints read as thin darker rings up close.
  for (const [y, r] of [[2.4, 1.545], [3.6, 1.44], [4.8, 1.37], [6, 1.34], [7.2, 1.31]]) lathe(d, 0, 0, [[r, y - .02], [r, y + .02]], DEEP, { sides: 32 });
  gallery(L, 9.5, 1.92, 0xd6d6d2);
  const top = lantern(L, 9.52, .88, 1.75, 12, { wall: RED, dome: RED, bars: DEEP, low: .55 });
  // Door with steel leaf, canopy and steps on the land side (north west).
  const a = Math.PI / 2 * 0; for (const [i, y] of [[0, .95], [1, .72], [2, .49]]) rbox(b, 0, -(2.35 + i * .3), a, 1.5, .32, .2, y, 0xb9b6ae);
  rbox(b, 0, -1.55, a, 1.25, .42, 1.05, 3.15, RED); rbox(b, 0, -1.72, a, 1.5, .9, 3.15, 3.27, DEEP);
  b.pushQuad(0, [-.42, 1.07, -1.772], [-.42, 2.95, -1.772], [.42, 2.95, -1.772], [.42, 1.07, -1.772], 0xd2d1cc);
  d.pushQuad(0, [-.36, 1.13, -1.78], [-.36, 2.89, -1.78], [.36, 2.89, -1.78], [.36, 1.13, -1.78], 0xbfc0bc);
  addBox(d, .2, .3, 1.95, 2.02, -1.86, -1.78, 0x565a5c);
  for (const y of [3.9, 6.4]) { const r = y < 4.2 ? 1.41 : 1.33; for (const [w, h, o, c, k, t] of [[.27, .47, .025, 0xd8d6cf, 0, b], [.2, .4, .045, 0x35444c, GLASS, b]]) b.pushQuad(k, [-w, y - h, -(r + o)], [-w, y + h, -(r + o)], [w, y + h, -(r + o)], [w, y - h, -(r + o)], c); }
  ladder(L, 0, 1.6, 1.3, 1.2, 8.6, 0xd0d0cc);
  tube(L.b, [cyl(0, 1.5, 8.6), cyl(0, 1.95, 9.5)], .025, 0xd0d0cc, { sides: 4 });
  // Mooring bollards and a solar panel box on the gallery.
  for (const [x, z] of [[-2.9, 2.9], [2.9, 2.9], [-2.9, -2.9], [2.9, -2.9]]) lathe(b, x, z, [[.2, .25], [.17, .6], [.26, .66], [.26, .76], [.01, .8]], 0x4b4a47, { sides: 10 });
  b.pushQuad(GLASS, [-.55, 9.75, 1.98], [-.55, 10.45, 1.72], [.55, 10.45, 1.72], [.55, 9.75, 1.98], 0x27364a);
  L.note = `top ${top.toFixed(1)}`; return L;
}

function jukbyeon() {
  const L = createLeveled({ matte: { rough: .62 }, emissive: [1, .88, .62] }), { b, d } = L;
  const W = 0xdcdad3, SH = 0xc6c4bc, CON = 0xaeaba2, off = 22.5, H = Math.cos(Math.PI / 8);
  const oct = (r0, r1, y0, y1, hex, cap = false, to = b) => addPolyFrustum(to, { y0, y1, r0, r1, sides: 8, hex, capTop: cap, angleOff: Math.PI / 8 });
  // Two broad octagonal steps, plinth, shaft in three tapering stages, corbelled gallery.
  oct(3.5, 3.5, -3.5, .16, CON, true); oct(3.05, 3.05, .16, .34, 0xbab7ad, true);
  oct(2.55, 2.5, .34, 1.25, W, true); oct(2.6, 2.6, 1.25, 1.42, SH, true);
  oct(2.36, 1.9, 1.42, 8.9, W); oct(2.02, 2.02, 8.9, 9.08, SH, true); oct(1.86, 1.72, 9.08, 11.1, W);
  oct(1.72, 1.84, 11.1, 11.25, SH); oct(1.84, 1.84, 11.25, 11.4, SH); oct(1.84, 2.4, 11.4, 11.95, W); oct(2.48, 2.48, 11.95, 12.18, SH, true);
  for (let i = 0; i < 8; i++) {
    // Pilaster strips on the corners and a recessed panel line per face.
    const a = i * 45 + 22.5, f = i * 45, corner = (r, y, s) => { const p = cyl(a, r, y), q = (a + 90 * Math.sign(s)) * Math.PI / 180; return [p[0] + Math.cos(q) * Math.abs(s), y, p[2] + Math.sin(q) * Math.abs(s)]; };
    b.pushQuad(0, corner(2.38, 1.42, -.14), corner(1.93, 8.9, -.12), corner(1.93, 8.9, .12), corner(2.38, 1.42, .14), 0xcfcdc5);
    // Little brackets under the gallery.
    const g = f * Math.PI / 180, c = cyl(f, 1.95, 0); rbox(d, c[0], c[2], g, .62, .16, 11.55, 11.95, SH);
  }
  gallery(L, 12.18, 2.33, 0xd3d4d0, 16, 22.5);
  oct(1.3, 1.3, 12.18, 12.75, W, true);
  const top = lantern(L, 12.75, 1.18, 1.75, 8, { wall: W, dome: 0xd3d2cc, bars: 0xdad9d3, off, low: .12 });
  // Faces: the flat of face k points at k * 45 degrees. Windows with hood and sill.
  const rad = y => lerp(2.36, 1.9, (y - 1.42) / 7.48) * H;
  const win = (face, y, w, h) => {
    const g = face * Math.PI / 180, P = (s, yy, o) => { const r = rad(yy) + o; return [Math.cos(g) * r - Math.sin(g) * s, yy, Math.sin(g) * r + Math.cos(g) * s]; };
    const q = (to, x0, x1, y0, y1, o, c, k = 0) => to.pushQuad(k, P(x0, y0, o), P(x0, y1, o), P(x1, y1, o), P(x1, y0, o), c);
    q(b, -w - .11, w + .11, y - .1, y + h + .1, .03, SH); q(b, -w, w, y, y + h, .05, 0x3b4a52, GLASS);
    q(d, -.025, .025, y, y + h, .07, W); q(d, -w, w, y + h * .5 - .02, y + h * .5 + .02, .07, W);
    const m = cyl(face, rad(y + h) + .1, 0), n = cyl(face, rad(y) + .08, 0);
    rbox(b, m[0], m[2], g, .3, w * 2 + .4, y + h + .1, y + h + .2, W); rbox(d, n[0], n[2], g, .26, w * 2 + .3, y - .18, y - .08, W);
  };
  win(180, 5.4, .3, 1); win(0, 3.4, .3, 1); win(0, 7.2, .28, .9); win(90, 4.6, .3, 1); win(270, 6.5, .3, 1);
  // Entrance porch on the west with a small gable, as on early concrete lights.
  addBox(b, -3.05, -2, .34, 3.05, -.85, .85, W, 0, { top: false });
  const e = 3.05, r = 3.65, z0 = 1.02;
  for (const s of [-1, 1]) { b.pushQuad(0, [-3.2, e, s * z0], [-1.8, e, s * z0], [-1.8, r, 0], [-3.2, r, 0], SH); b.pushQuad(0, [-3.2, e - .1, s * z0], [-1.8, e - .1, s * z0], [-1.8, e, s * z0], [-3.2, e, s * z0], SH); }
  b.pushTri(0, [-3.05, e, -.98], [-3.05, r - .02, 0], [-3.05, e, .98], W);
  b.pushQuad(0, [-3.2, e - .1, -z0], [-3.2, e, -z0], [-3.2, r, 0], [-3.2, r - .12, 0], W); b.pushQuad(0, [-3.2, e - .1, z0], [-3.2, e, z0], [-3.2, r, 0], [-3.2, r - .12, 0], W);
  b.pushQuad(0, [-3.07, .36, -.5], [-3.07, 2.5, -.5], [-3.07, 2.5, .5], [-3.07, .36, .5], 0x4e6670);
  d.pushQuad(0, [-3.08, .36, -.012], [-3.08, 2.5, -.012], [-3.08, 2.5, .012], [-3.08, .36, .012], 0x2f4049);
  for (const s of [-1, 1]) { addBox(d, -3.12, -3.05, .34, 2.6, s * .56 - .06, s * .56 + .06, SH); d.pushQuad(GLASS, [-3.085, 1.5, s * .25 - .15], [-3.085, 2.25, s * .25 - .15], [-3.085, 2.25, s * .25 + .15], [-3.085, 1.5, s * .25 + .15], 0x2f3f49); }
  addBox(d, -3.12, -3.05, 2.55, 2.68, -.62, .62, SH);
  addBox(b, -3.9, -3.05, -.6, .18, -.8, .8, CON);
  addBox(b, -3.16, -3.05, 2.75, 2.9, -.07, .07, 0xf2e2b8, GLOW);
  // Lightning conductor down the shaft.
  tube(d, [cyl(67.5, 2.42, 1.4), cyl(67.5, 1.97, 8.9), cyl(67.5, 1.95, 11.2)], .02, 0x7d7f7c, { sides: 3 });
  L.note = `top ${top.toFixed(1)}`; return L;
}
export const build = id => id === 'uljin-jukbyeon-lighthouse' ? jukbyeon() : guryongpo();
