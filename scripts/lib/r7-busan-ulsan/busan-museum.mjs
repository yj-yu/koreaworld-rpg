// Busan Museum in Daeyeon-dong: the first hall of 1978 with its colonnade under a deep copper-edged roof round
// a court, and the paler second hall with its lantern roof, joined by a short bridge.
// Sources: OSM footprints (ODbL) for the two squares of 56 by 58 m; aerial view for roofs, court and glass pyramid;
// a visitor photo (Korea Tourism Organization), looked at only, for the west front: nine bays, stair, canopy, rail.
// Estimated: heights scaled from that photo, the other three sides of hall 1, the walls of hall 2.
import { createLeveled, addBox, ribbon, slab, GLASS, GLOW } from '../leveled-kit.mjs';
import { doors, letters, rect, steps, tone, plant } from './kit.mjs';
import { part, place, prism, range } from './shared.mjs';
import { box4 } from './temple.mjs';

const CONC = 0xb7aea0, WALL = 0x524d48, SOF = 0xd6d2c7, COPPER = 0x7a9c8f, PALE = 0xcfccc3, STONE = 0xb3aea2;

function hall1(L) {
  const { b, d } = L, H = 28, HZ = 29, cx = 20.4, cz = 21.4, F = 2.6, C = 10.9, E = 11.4, T = 13.7;
  prism(b, rect(-cx - 1.2, cx + 1.2, -cz - 1.2, cz + 1.2), -3, F, STONE);
  // Wall behind the colonnade: dark stone with one tall window a bay.
  for (const [k, e] of box4(-cx + 3.6, cx - 3.6, -cz + 3.6, cz - 3.6).entries()) {
    e.quad(b, 0, e.len, F, C, 0, WALL); const n = 9, w = e.len / n;
    for (let i = 0; i < n; i++) { const m = (i + .5) * w; const lo = !k && Math.abs(i - 4) < 2 ? F + 4 : F + 1.7;
      e.bar(b, m - 1.02, m + 1.02, lo, C - 1, 0, .16, 0xaaa396); e.quad(b, m - .7, m + .7, lo + .4, C - 1.4, .18, 0x6e7774, i % 4 ? GLASS : GLOW); e.quad(d, m - .7, m + .7, F + 5.1, F + 5.25, .2, 0x8f8a80); e.quad(d, m - .04, m + .04, lo + .4, C - 1.4, .2, 0x8f8a80); }
    for (let i = 1; i < n * 2; i++) e.quad(d, i * w / 2 - .02, i * w / 2 + .02, F, C, .01, tone(WALL, .75)); for (const y of [4.6, 6.6, 8.6]) e.quad(d, 0, e.len, F + y - 2.6 + .2, F + y - 2.36, .01, tone(WALL, .8));
  }
  // Columns, tapered to the top, and the white rail between them.
  for (const [k, e] of box4(-cx, cx, -cz, cz).entries()) {
    const n = 9, w = e.len / n;
    for (let i = 0; i < n; i++) { const [x, , z] = e.p(i * w, 0, 0), r = .5, t = .42; for (const q of box4(x - r, x + r, z - r, z + r)) { const c = [x, z], g = p => [c[0] + (p[0] - c[0]) * t / r, C, c[1] + (p[2] - c[1]) * t / r], p0 = q.p(0, F, 0), p1 = q.p(q.len, F, 0); b.pushQuad(0, p0, p1, g(p1), g(p0), CONC, [q.dz, 0, -q.dx].map(v => v)); } addBox(d, x - .62, x + .62, F, F + .3, z - .62, z + .62, tone(CONC, .92)); }
    for (let i = 0; i < n; i++) { if (!k && Math.abs(i - 4) < 2) continue; const a = i * w + .5, c = a + w - 1; ribbon(b, [e.p(a, F + .95, .35), e.p(c, F + .95, .35)], .18, PALE); ribbon(b, [e.p(a, F + .1, .35), e.p(c, F + .1, .35)], .2, PALE); for (let s = a + .25; s < c; s += .48) ribbon(d, [e.p(s, F + .2, .35), e.p(s, F + .88, .35)], .2, PALE, { across: e.p(1, 0).map((v, j) => v - e.p(0, 0)[j]) }); }
    // Dirt line and joints of the plinth.
    e.quad(d, -1.2, e.len + 1.2, F - .28, F - .2, 1.215, tone(STONE, .75)); e.quad(b, -1.2, e.len + 1.2, -.1, .35, 1.21, tone(STONE, .82));
  }
  // Roof: deep pale soffit, leaning copper edge with seams, brick-red low slopes, open court.
  const O = box4(-H, H, -HZ, HZ), I = box4(-cx + 3.6, cx - 3.6, -cz + 3.6, cz - 3.6), U = .75, CX = 13.4, CZ = 12.4;
  for (let k = 0; k < 4; k++) {
    const o = O[k], i = I[k], n = o.p(0, 0, 1).map((v, j) => v - o.p(0, 0, 0)[j]);
    b.pushQuad(0, o.p(0, E, 0), o.p(o.len, E, 0), i.p(i.len, C, 0), i.p(0, C, 0), SOF, [0, -1, 0]);
    b.pushQuad(0, o.p(0, E, 0), o.p(o.len, E, 0), o.p(o.len, E + .22, 0), o.p(0, E + .22, 0), PALE, n);
    b.pushQuad(0, o.p(0, E + .22, .12), o.p(o.len, E + .22, .12), o.p(o.len - U, T, -U), o.p(U, T, -U), COPPER, [n[0], .3, n[2]]);
    for (let s = 1; s < o.len; s += 1.1) ribbon(d, [o.p(s, E + .24, .15), o.p(Math.min(o.len - U, Math.max(U, s)), T + .02, -U + .03)], .09, tone(COPPER, .78), { across: [o.dx, 0, o.dz] });
    b.pushQuad(0, o.p(U, T, -U), o.p(o.len - U, T, -U), o.p(o.len - U - .4, T + .03, -U - .4), o.p(U + .4, T + .03, -U - .4), 0x8fae9f, [0, 1, 0]);
    // Slope up to the court rim, and the court walls.
    const c = box4(-CX, CX, -CZ, CZ)[k]; b.pushQuad(0, o.p(U + .4, T - .25, -U - .4), o.p(o.len - U - .4, T - .25, -U - .4), c.p(c.len, T + .75, 0), c.p(0, T + .75, 0), 0x8b5c52, [n[0] * .1, 1, n[2] * .1]);
    c.quad(b, 0, c.len, T + .75, T + 1.15, 0, 0x8d8a83); b.pushQuad(0, c.p(0, T + 1.15, 0), c.p(c.len, T + 1.15, 0), c.p(c.len - .4, T + 1.15, -.4), c.p(.4, T + 1.15, -.4), 0xb5b2aa, [0, 1, 0]);
    const g = [c.p(.4, 0, -.4), c.p(c.len - .4, 0, -.4)], Y = (p, y) => [p[0], y, p[2]], m = n.map(v => -v); b.pushQuad(0, Y(g[0], F), Y(g[1], F), Y(g[1], T + 1.15), Y(g[0], T + 1.15), 0xaaa498, m); b.pushQuad(0, Y(g[0], F + .6).map((v, j) => v + m[j] * .03), Y(g[1], F + .6).map((v, j) => v + m[j] * .03), Y(g[1], F + 4.6).map((v, j) => v + m[j] * .03), Y(g[0], F + 4.6).map((v, j) => v + m[j] * .03), 0x5d6b70, m);
  }
  slab(b, rect(-CX, CX, -CZ, CZ), F + .05, 0x7f8064);
  addBox(b, 3.5, 6, F, F + 1, -2, 3, 0x6b6f58); 
  // West front: broad stair with white cheeks, glass lobby and canopy with the name board.
  part(L, l => { const q = l.b; steps(q, -6.4, 6.4, 0, 0, F, 14, 0xb4aea2, .4); for (const s of [-1, 1]) { const x0 = s * 6.4, x1 = s * 7.5; for (const x of [x0, x1]) q.pushQuad(0, [x, -1, 0], [x, F + .95, 0], [x, .9, 5.9], [x, -1, 5.9], PALE, [x === x1 ? s : -s, 0, 0]); q.pushQuad(0, [x0, F + .95, 0], [x1, F + .95, 0], [x1, .9, 5.9], [x0, .9, 5.9], tone(PALE, 1.03), [0, 1, .4]); q.pushQuad(0, [x0, -1, 5.9], [x1, -1, 5.9], [x1, .9, 5.9], [x0, .9, 5.9], tone(PALE, .95), [0, 0, 1]); } q.pushQuad(0, [-.8, F + .06, 0], [.8, F + .06, 0], [.8, .12, 5.9], [-.8, .12, 5.9], tone(PALE, .88), [0, 1, .4]); }, 0, 0, cz + 1.2);
  addBox(b, -6.3, 6.3, F + 2.9, F + 3.9, cz - 3.4, cz + 1, PALE, 0, { bottom: true });
  const f = box4(-6, 6, 0, cz - 3.3)[0]; f.quad(b, 0, 12, F, F + 2.9, 0, 0x7a8a8e, GLASS); for (let i = 0; i <= 6; i++) f.quad(b, i * 2 - .07, i * 2 + .07, F, F + 2.9, .03, 0xcac7bf); f.quad(b, 4.1, 7.9, F + .1, F + 2.4, .02, 0xc9bb93, GLOW); f.quad(d, 0, 12, F + 2.4, F + 2.5, .05, 0xcac7bf);
  const sg = box4(-2.6, 2.6, 0, cz + 1.12)[0]; addBox(b, -2.5, 2.5, F + 3, F + 3.85, cz + 1, cz + 1.12, 0x322e2b); letters(d, sg, '부산박물관', .55, F + 3.13, .6, .02, 0xe6dfcf, { weight: .13, gap: 1.45 });
}

function hall2(L) {
  const { b, d } = L, H = 28, HZ = 29, F = 4.4, W = 23.4, E = 13.3, r = 13;
  prism(b, rect(-W - .8, W + .8, -W - .8, W + .8), -2, F, STONE);
  for (const [k, e] of box4(-W, W, -W, W).entries()) {
    const n = 10, w = e.len / n; e.quad(b, 0, e.len, F, E, 0, 0xa79f93);
    for (let i = 0; i < n; i++) { e.quad(b, i * w + 1.4, i * w + w - 1.4, F + 1, E - 1.6, .02, 0x5b686d, (i + k) % 4 ? GLASS : GLOW); e.quad(d, i * w + 1.4, i * w + w - 1.4, F + 4.6, F + 4.8, .05, PALE); e.quad(d, i * w + w / 2 - .05, i * w + w / 2 + .05, F + 1, E - 1.6, .05, PALE); }
    for (let i = 0; i <= n; i++) e.bar(b, Math.max(0, i * w - .4), Math.min(e.len, i * w + .4), F, E, 0, .6, PALE);
    for (const y of [2.6, 5.2, 7.6]) e.quad(d, 0, e.len, F + y, F + y + .04, .012, 0x8c857a);
  }
  const O = box4(-H, H, -HZ, HZ), I = box4(-W, W, -W, W), M = box4(-r, r, -r - .5, r + .5), G = box4(-5, 5, -5, 5), T = 14.6;
  for (let k = 0; k < 4; k++) { const [o, i, m, g] = [O[k], I[k], M[k], G[k]], n = o.p(0, 0, 1).map((v, j) => v - o.p(0, 0, 0)[j]), q = (e0, y0, e1, y1, hex, nn, bk = 0) => b.pushQuad(bk, e0.p(0, y0), e0.p(e0.len, y0), e1.p(e1.len, y1), e1.p(0, y1), hex, nn), up = [n[0] * .3, 1, n[2] * .3];
    q(o, E, i, E - .1, SOF, [0, -1, 0]); q(o, E, o, T, PALE, n); q(o, T, m, T + 2.2, 0xc3b9ae, up); q(m, T + 2.2, m, T + 3.5, 0xa9a39a, n);
    m.quad(b, 1, m.len - 1, T + 2.45, T + 3.2, .02, 0x5f6d72); q(m, T + 3.5, g, T + 5.2, 0xc6bdb2, up); b.pushTri(GLASS, g.p(0, T + 5.2), g.p(g.len, T + 5.2), [0, T + 7.6, 0], 0x90a594, up);
    ribbon(b, [o.p(0, T + .06), m.p(0, T + 2.26)], .3, PALE, { across: [Math.SQRT1_2 * Math.sign(o.dz || 1), 0, -Math.SQRT1_2] }); for (let s = 3; s < o.len; s += 3) ribbon(d, [o.p(s, T + .03), m.p(Math.max(0, Math.min(m.len, s - (o.len - m.len) / 2)), T + 2.23)], .1, 0xaea498, { across: [o.dx, 0, o.dz] });
    for (let s = 0; s <= 4; s++) ribbon(d, [g.p(s * 2.5, T + 5.24), [0, T + 7.64, 0]], .1, 0xd0d2cc, { across: [o.dx, 0, o.dz] }); }
}

export function build() {
  const L = createLeveled({ flat: true, seed: 71, emissive: [1, .82, .55], matte: { rough: .84, metal: 0 } }), { b } = L;
  part(L, hall1, Math.PI / 2, 0, 0); part(L, hall2, 0, 60.4, -7);
  // Bridge between the halls.
  addBox(b, 28, 37.2, 5, 9, -2.2, 2, 0xb98a7c, 0, { bottom: true }); for (const s of [-1, 1]) b.pushQuad(GLASS, [21.6, 5.8, s < 0 ? -2.22 : 2.02], [37.2, 5.8, s < 0 ? -2.22 : 2.02], [37.2, 8.2, s < 0 ? -2.22 : 2.02], [21.6, 8.2, s < 0 ? -2.22 : 2.02], 0x5f6d72, [0, 0, s]);
  addBox(b, 21.6, 28, 5, 9, -2.2, 2, 0xb98a7c, 0, { bottom: true }); addBox(b, 31, 32.4, -2, 5, -1.4, 1.2, 0x9d978b);
  place(L, .0125);
  return L;
}
