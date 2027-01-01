// Samneung, the three royal tombs in the pine wood where the Namsan trail begins. Published
// (encykorea E0021864): three round grass mounds in one line without guard stones or figures,
// each with a stone table added later. Middles and widths of the mounds (16.4, 13.2 and 12.6 m):
// OpenStreetMap footprints (ODbL). Estimated: heights, tables, trail deck, gate posts, boards,
// place and shape of each pine. Ground heights: terrain model.
import { altar, both, groundOf, kit, place, shades, turfMound } from './stone.mjs';
import { addBlob, addBox, addTaperedBox, mulberry32, ribbon, tube } from '../leveled-kit.mjs';

export const ground = groundOf({ x0: -48, z0: -40, step: 8, rows: [
  [-3.9, -3.3, -2.6, -1.4, -.5, .1, .6, 1.1, 1.5, 1.9, 2.4, 3, 3.5], [-3.9, -3.3, -2.5, -1.1, 0, .6, 1.1, 1.6, 1.9, 2, 2.4, 3, 3.8], [-3.9, -3.3, -2.5, -1.2, -.1, .7, 1.2, 1.5, 1.7, 1.7, 2, 2.6, 3.5],
  [-3.9, -3.3, -2.5, -1.5, -.4, .5, 1, 1.1, 1.1, 1.2, 1.5, 2.1, 3], [-3.8, -3.1, -2.3, -1.5, -.7, .2, .6, .6, .6, .7, 1.1, 1.9, 2.7], [-3.7, -2.8, -2, -1.4, -.8, -.1, .1, .1, .1, .2, .9, 1.8, 2.5],
  [-3.7, -2.8, -1.9, -1.3, -.8, -.2, -.1, -.3, -.3, 0, .8, 1.8, 2.6], [-3.6, -2.7, -1.9, -1.3, -.8, -.3, -.3, -.7, -.6, -.1, .8, 1.8, 2.8], [-3.3, -2.6, -1.8, -1.3, -1, -.9, -.9, -.9, -.6, -.1, .8, 1.8, 2.9],
  [-3, -2.5, -1.9, -1.5, -1.4, -1.6, -1.6, -1.1, -.6, 0, .8, 1.8, 2.8], [-3, -2.7, -2.4, -2.2, -2, -2, -1.7, -1.2, -.5, .3, 1, 1.9, 2.7]] });
export const MOUNDS = [[-19.6, .6, 8.2, 5.4], [2.5, -8.2, 6.6, 4.5], [24.4, -13, 6.3, 4.3]]; // x, z, radius, height
/** x, z, height, lean direction, lean. */
export const PINES = [
  [-33, -8, 13, .6, .2], [-36, 11, 12, -.8, .24], [-28, -16, 14, 1.2, .14], [-11.5, -14, 13, 2.6, .18], [-5, -23, 14, 1.5, .1], [12, -21, 13, 2.2, .2], [13, -2, 11.5, 1.3, .26], [36, -6, 13, 2.9, .2],
  [33, -23, 14, 2.4, .12], [-7, 7.5, 12, 1.9, .22], [14, 19, 13, -1.8, .18], [0, 23, 13.5, -.9, .22], [-13, 29, 12.5, .3, .16], [-37, 24, 13, .2, .12]];
export const TRAIL = [[-30, 30], [-19, 21.5], [-6, 16.5], [7, 13], [19, 9], [31, 6.5]];
const NEEDLE = [0x4d6142, 0x566b47, 0x45583d], BARK = [0x6b5a4c, 0x8a6249, 0xa8714f];

/** Old red pine: bent trunk, bare below, with flat layered crowns. */
function pine(L, [x, z, h, dir, lean], i) {
  const r = mulberry32(700 + i * 31), { b, d } = L, y = ground(x, z), c = Math.cos(dir), s = Math.sin(dir), w = .19 + h * .012;
  const bend = (r() < .5 ? -1 : 1) * (.45 + r() * .5), P = t => { const o = lean * h * (t + .22 * Math.sin(t * 5 + i) * (1 - t * .4)), q = bend * Math.sin(t * 6.3); return [x + c * o - s * q, y - .5 + (h + .5) * t, z + s * o + c * q]; };
  const seg = [0, .16, .34, .52, .7, .88];
  for (let k = 0; k + 1 < seg.length; k++) tube(b, [P(seg[k]), P(seg[k + 1] + .01)], t => w * (1 - (seg[k] + (seg[k + 1] - seg[k]) * t) * .72) * (k || t ? 1 : 1.35), BARK[Math.min(2, k >> 1)], { sides: 5 });
  const crown = (p, R, sub, k) => addBlob(b, { x: p[0], y: p[1], z: p[2], rx: R, ry: R * (.5 + r() * .12), rz: R * (.8 + r() * .3), midHex: NEEDLE[k % 3], shadeHex: 0x33422e, sunHex: 0x6d8054, jit: .2, sub, flattenBottom: .5, skyBias: .25, seed: 90 + i * 7 + k });
  const top = P(.97); crown(top, h * .19, 1, i);
  const n = 4 + i % 2;
  for (let k = 0; k < n; k++) {
    const t = .6 + .3 * k / n + r() * .04, p = P(t), a = i + k * 2.4 + r(), l = h * (.2 - .08 * k / n), e = [p[0] + Math.cos(a) * l, p[1] + h * .055, p[2] + Math.sin(a) * l], m = [p[0] + Math.cos(a) * l * .5, p[1] + h * .012, p[2] + Math.sin(a) * l * .5];
    tube(b, [p, e], w * .2, BARK[2], { sides: 3 }); crown(e, h * (.135 + r() * .04), 0, k + i);
    for (const v of [-1, 1]) { const R = h * (.06 + r() * .025), g = a + v * (.7 + r() * .5); addBlob(d, { x: e[0] + Math.cos(g) * h * .1, y: e[1] + h * (.015 + r() * .03), z: e[2] + Math.sin(g) * h * .1, rx: R, ry: R * .6, rz: R, midHex: NEEDLE[(k + 1) % 3], shadeHex: 0x33422e, sunHex: 0x6d8054, jit: .2, sub: 0, flattenBottom: .5, skyBias: .25, seed: 300 + i * 11 + k * 3 + v }); }
    tube(d, [m, [m[0] + Math.cos(a + .9) * l * .45, m[1] + h * .05, m[2] + Math.sin(a + .9) * l * .45]], w * .12, BARK[2], { sides: 3 });
  }
}

export function build() {
  const L = kit({ matte: { rough: .95, metal: 0 }, seed: 31 }), S = shades(17), { b, d } = L;
  MOUNDS.forEach(([x, z, r, h], i) => {
    // The mound skirt follows the slope: each ring point starts at its own ground.
    const g = ground(x, z), M = place(b, { x, z });
    const bent = { ...M, pushIndexedMesh: (k, pos, n, c, idx) => M.pushIndexedMesh(k, pos.map(p => { const q = Math.hypot(p[0], p[2]) / r, e = ground(x + p[0], z + p[2]) - g; return [p[0], p[1] + g + e * q - (q > .98 ? .3 : 0), p[2]]; }), n, c, idx) };
    turfMound(bent, r, 0, h, { nu: 28, nv: 6, pow: 1.9, seed: 5 + i * 3 });
    const q = z + r + 2.1; altar(both(L, { y: ground(x, q) }), x, q, 0, S);
  });
  PINES.forEach((p, i) => pine(L, p, i));
  // Timber trail deck with rope rail, rising past the tombs.
  const W = 1.1, wood = [0x8d7a62, 0x9a876d, 0x837059];
  for (let i = 0; i + 1 < TRAIL.length; i++) {
    const [p, q] = [TRAIL[i], TRAIL[i + 1]], len = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / len, (q[1] - p[1]) / len], n = [-u[1], u[0]];
    const A = (s, o, y) => { const x = p[0] + u[0] * s + n[0] * o, z = p[1] + u[1] * s + n[1] * o; return [x, ground(p[0] + u[0] * s, p[1] + u[1] * s) + y, z]; }, N = 3;
    for (let k = 0; k < N; k++) { const a = len * k / N - .02, e = len * (k + 1) / N + .02; b.pushQuad(0, A(a, -W, .32), A(e, -W, .32), A(e, W, .32), A(a, W, .32), wood[(i + k) % 3], [0, 1, 0]); for (const o of [-W, W]) b.pushQuad(0, A(a, o, -.5), A(e, o, -.5), A(e, o, .32), A(a, o, .32), 0x6d5c49, [n[0] * o, 0, n[1] * o]); }
    for (let s = .3; s < len; s += .62) d.pushQuad(0, A(s, -W, .327), A(s + .03, -W, .327), A(s + .03, W, .327), A(s, W, .327), 0x574a3c, [0, 1, 0]);
    const m = Math.round(len / 2.3);
    for (const o of [-W + .08, W - .08]) { for (let k = 0; k < m; k++) { const a = A(len * k / m, o, .3); addBox(k % 2 ? d : b, a[0] - .055, a[0] + .055, a[1], a[1] + .95, a[2] - .055, a[2] + .055, 0x7a6751); const e = A(len * (k + 1) / m, o, .3), c = [0, .5, 1].map(t => a.map((v, j) => v + (e[j] - v) * t + (j === 1 ? .82 - .28 * t * (1 - t) : 0))); ribbon(d, c, .035, 0xb3a684); } }
  }
  // Trail gate at the lower end: two posts, a beam, a blank name board.
  { const [p, q] = TRAIL, a = Math.atan2(q[0] - p[0], q[1] - p[1]) + Math.PI, y = ground(...p), G = both(L, { x: p[0], z: p[1], y, ry: a }), H = 3.3;
    for (const s of [-1, 1]) { addTaperedBox(G.b, s * 1.75 - .2, s * 1.75 + .2, -.2, .2, s * 1.75 - .15, s * 1.75 + .15, -.15, .15, -.8, H, 0x6f5b46); addBox(G.b, s * 1.75 - .32, s * 1.75 + .32, -.8, .35, -.32, .32, 0x9d968a); }
    addBox(G.b, -2.4, 2.4, H - .5, H - .26, -.13, .13, 0x65523f, 0, { bottom: true }); addBox(G.b, -1.35, 1.35, H - 1.12, H - .5, -.06, .06, 0xb09a77, 0, { bottom: true });
    for (const s of [-1, 1]) G.b.pushQuad(0, [-2.6, H - .08, s * .75], [2.6, H - .08, s * .75], [2.6, H + .5, 0], [-2.6, H + .5, 0], 0x57514a, [0, .8, s]); G.b.pushQuad(0, [-2.6, H - .1, -.75], [2.6, H - .1, -.75], [2.6, H - .1, .75], [-2.6, H - .1, .75], 0x6b5845, [0, -1, 0]); for (const s of [-1, 1]) G.b.pushTri(0, [s * 2.6, H - .1, -.75], [s * 2.6, H - .1, .75], [s * 2.6, H + .5, 0], 0x7d6850, [s, 0, 0]);
    for (const s of [-1, 1]) G.d.pushQuad(0, [-1.28, H - 1.05, s * .066], [1.28, H - 1.05, s * .066], [1.28, H - .57, s * .066], [-1.28, H - .57, s * .066], 0x4d5a45, [0, 0, s]); }
  // Trail map board and a tomb board.
  for (const [x, z, w, ry] of [[-24.5, 30.5, 1.25, .5], [-9.5, 11.2, .75, 0]]) { const G = both(L, { x, z, y: ground(x, z), ry }); for (const s of [-1, 1]) addBox(G.b, s * w - .07, s * w + .07, -.6, 2, -.07, .07, 0x6a5844); addBox(G.b, -w, w, .75, 1.9, -.045, .045, 0x7c6951); G.d.pushQuad(0, [-w + .1, .83, .055], [w - .1, .83, .055], [w - .1, 1.82, .055], [-w + .1, 1.82, .055], 0xcdc9ba, [0, 0, 1]); G.d.pushQuad(0, [-w + .2, .95, .061], [w * .2, .95, .061], [w * .2, 1.7, .061], [-w + .2, 1.7, .061], 0x93a07f, [0, 0, 1]); for (let i = 0; i < 6; i++) G.d.pushQuad(0, [w * .32, 1.62 - i * .1, .061], [w - .2, 1.62 - i * .1, .061], [w - .2, 1.65 - i * .1, .061], [w * .32, 1.65 - i * .1, .061], 0x6e6a60, [0, 0, 1]); }
  return L;
}
