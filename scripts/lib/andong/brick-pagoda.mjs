// Seven-storey brick pagoda at the Beopheungsa site. Corbel counts per storey follow
// the Encyclopedia of Korean Culture (E0034644); storey widths are estimated.
import { createLeveled, addBox, addPolyFrustum, mulberry32, tube } from '../leveled-kit.mjs';
import { C, masonry, outEdges, steps, tone, place, strip } from './hanok.mjs';

// Turned so that the niche side faces the old railway line, as in the aerial view.
export const RY = 0.55;
export function brickPagoda() {
  const L = createLeveled({ matte: { rough: .88, metal: 0 }, seed: 7 }), { b, d } = L, rng = mulberry32(5);
  const BR = 0x77787a, G = 0x9b968c, S = 3.875;
  // Granite base: upright slabs in low relief, six on each side.
  addBox(b, -S - .35, S + .35, -3, .12, -S - .35, S + .35, tone(G, .88));
  outEdges(-S, S, -S, S).forEach((e, i) => {
    e.quad(b, 0, e.len, .12, 1.02, 0, C.joint); const n = 6, w = e.len / n;
    for (let k = 0; k < n; k++) {
      if (i === 0 && (k === 2 || k === 3)) continue;
      const s = k * w, t = tone(G, .9 + rng() * .2); e.bar(b, s + .03, s + w - .03, .14, .98, 0, .06, t);
      // Seated guardian: halo, head, shoulders, knees and one raised arm.
      const m = s + w / 2, side = k % 2 ? 1 : -1, nrm = e.p(1, 0, 1).map((v, i) => v - e.p(1, 0, 0)[i]);
      const oval = (x, y, rx, ry, o, c, a0 = 0, a1 = Math.PI * 2, n = 8) => { for (let j = 0; j < n; j++) { const [u, v] = [j, j + 1].map(i => a0 + (a1 - a0) * i / n); d.pushTri(0, e.p(m + x, y, o), e.p(m + x + Math.cos(u) * rx, y + Math.sin(u) * ry, o - .025), e.p(m + x + Math.cos(v) * rx, y + Math.sin(v) * ry, o - .025), tone(t, c), nrm); } };
      const limb = (a, z, w0, w1, o, c) => { const l = Math.hypot(z[0] - a[0], z[1] - a[1]), nx = -(z[1] - a[1]) / l, ny = (z[0] - a[0]) / l; d.pushQuad(0, e.p(m + a[0] - nx * w0, a[1] - ny * w0, o), e.p(m + z[0] - nx * w1, z[1] - ny * w1, o), e.p(m + z[0] + nx * w1, z[1] + ny * w1, o), e.p(m + a[0] + nx * w0, a[1] + ny * w0, o), tone(t, c), nrm); };
      oval(0, .74, .2, .2, .09, .84); oval(0, .74, .085, .105, .13, 1.1); limb([0, .32], [0, .66], .13, .19, .105, 1);
      limb([side * .17, .62], [side * .3, .5], .05, .045, .115, 1.05); limb([side * .3, .48], [side * .24, .8], .045, .035, .115, 1.05); limb([-side * .17, .62], [-side * .25, .42], .05, .045, .115, 1.05);
      oval(-.16, .31, .22, .085, .125, 1.04); oval(.16, .31, .22, .085, .125, 1.0); oval(0, .22, .42, .06, .1, .9);
    }
    e.bar(b, -.12, e.len + .12, 1.02, 1.2, -.5, .12, tone(G, 1.06));
  });
  // Mortar slope laid over the base in the last century, up to the brick.
  const half = [2.36, 2.1, 1.92, 1.75, 1.58, 1.42, 1.27], hs = [2.95, .92, .86, .82, .78, .74, .7], under = [9, 8, 7, 6, 5, 4, 3], over = [12, 10, 9, 8, 7, 6, 5], st = .072;
  const fr = (r0, y0, r1, y1, c, B = b) => { for (const [x, z] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { const p = (r, s, y) => [x * r + z * r * s, y, z * r - x * r * s]; B.pushQuad(0, p(r0, -1, y0), p(r0, 1, y0), p(r1, 1, y1), p(r1, -1, y1), c, y1 > y0 && r0 === r1 ? [x, 0, z] : null); } };
  fr(S - .1, 1.2, 2.45, 1.72, 0xa7a297);
  let y = 1.66;
  for (let k = 0; k < 7; k++) {
    const r = half[k], h = hs[k], nx = half[k + 1] ?? 1.0;
    fr(r, y, r, y + h, tone(BR, .93));
    outEdges(-r, r, -r, r).forEach((e, i) => masonry(d, e, { y0: y, y1: y + h, course: k ? .125 : .15, len: k ? .5 : .55, hex: BR, vary: .13, gap: .009, joint: 0x5d5c59, seed: 100 + k * 5 + i, o: .004 }));
    y += h;
    let R = r;
    for (let j = 0; j < under[k]; j++) { const q = r + (j + 1) * .076; b.pushQuad; fr(R, y, q, y, tone(BR, .66)); fr(q, y, q, y + st, tone(BR, .86 + ((j * 5 + k) % 4) * .06)); y += st; R = q; }
    fr(R, y, R, y + st, tone(BR, 1.08)); y += st;
    const n = over[k], dr = (R - nx) / n;
    for (let j = 0; j < n; j++) { const q = R - dr; fr(R, y, q, y, tone(BR, 1.12)); if (j < n - 1) { fr(q, y, q, y + st, tone(BR, .9 + ((j * 3 + k) % 4) * .06)); y += st; } R = q; }
    // Tile courses that survive on parts of the lower roofs.
    if (k < 4) outEdges(-1, 1, -1, 1).forEach((e, i) => { if ((k + i) % 3 === 2) return; const from = -nx * .9 + rng() * .6, cnt = 3 + Math.floor(rng() * 5), y0 = y - (n - 1) * st, W = r + under[k] * .076;
      place(L, { ry: [0, Math.PI / 2, Math.PI, -Math.PI / 2][i] }, ({ b }) => { for (let j = 0; j < cnt; j++) { const x = from + j * .3; strip(b, [[x, y0 + .02, W - .02], [x, y - .1, nx + dr * 1.6]], .15, .08, tone(0x5a5c5f, .9 + rng() * .2), [1, 0]); } }); });
    if (k === 0) { // Niche on the south face with a granite frame.
      const z = r, q = (x0, x1, a, c, o0, o1, t) => addBox(b, x0, x1, a, c, z + o0, z + o1, tone(G, t), 0, { bottom: true });
      const g = 1.72; q(-.78, -.46, g, g + 1.5, -.1, .16, 1.02); q(.46, .78, g, g + 1.5, -.1, .16, .98); q(-.92, .92, g + 1.5, g + 1.8, -.1, .2, 1.06); q(-.92, .92, g - .3, g + .02, -.1, .24, 1);
      b.pushQuad(0, [-.46, g, z + .03], [.46, g, z + .03], [.46, g + 1.5, z + .03], [-.46, g + 1.5, z + .03], 0x262523, [0, 0, 1]);
      for (const x of [-.23, .23]) addBox(d, x - .21, x + .21, g + .03, g + 1.45, z + .04, z + .075, 0x54483b);
    }
  }
  // Only the finial base is left on top.
  addBox(b, -.62, .62, y - .02, y + .16, -.62, .62, tone(G, .92)); addBox(b, -.48, .48, y + .16, y + .42, -.48, .48, tone(G, 1.02)); addBox(b, -.6, .6, y + .42, y + .54, -.6, .6, tone(G, .96), 0, { bottom: true });
  // South stair up the base.
  steps(b, -1.05, 1.05, S + .02, S + 1.35, .1, 1.2, 5, tone(G, .98)); for (const s of [-1, 1]) { for (let i = 0; i < 1; i++) b.pushQuad(0, [s * 1.05, -.4, S + 1.45], [s * 1.05, -.4, S], [s * 1.05, 1.28, S], [s * 1.05, .3, S + 1.45], G); addBox(b, s * 1.17 - .12, s * 1.17 + .12, -.4, .42, S + .05, S + 1.5, tone(G, .94)); }
  // Low guard rail round the plot.
  const R = 6.3, post = 0x6c7073; for (const [x0, z0, x1, z1] of [[-R, R, -1.5, R], [1.5, R, R, R], [R, R, R, -R], [R, -R, -R, -R], [-R, -R, -R, R]]) { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.round(l / 1.8); for (const h of [.45, .85]) tube(h > .5 ? b : d, [[x0, h, z0], [x1, h, z1]], .03, post, { sides: 4 }); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; addBox(b, x - .04, x + .04, -1.2, .9, z - .04, z + .04, post); } }
  addBox(b, 3.4, 3.55, -1, 1.35, R + .6, R + .7, 0x5c4a3a); addBox(b, 4.65, 4.8, -1, 1.35, R + .6, R + .7, 0x5c4a3a); addBox(b, 3.3, 4.9, .75, 1.6, R + .55, R + .68, 0x5c4a3a, 0, { bottom: true }); d.pushQuad(0, [3.38, .82, R + .69], [4.82, .82, R + .69], [4.82, 1.53, R + .69], [3.38, 1.53, R + .69], 0xcfcabd, [0, 0, 1]);
  return { L: turn(L, RY) };
}
/** Turn everything built so far about the origin. */
function turn(L, ry) {
  const c = Math.cos(ry), s = Math.sin(ry);
  for (const k of [L.b, L.d]) for (const m of k.buckets) for (const a of [m.pos, m.norm]) for (let i = 0; i < a.length; i += 3) { const x = a[i], z = a[i + 2]; a[i] = x * c + z * s; a[i + 2] = z * c - x * s; }
  return L;
}
