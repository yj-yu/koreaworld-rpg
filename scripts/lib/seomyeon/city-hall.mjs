// Busan City Hall complex, Yeonsan-dong (1998): 26 floor tower, council hall and police agency.
// From general knowledge, not checked against a source: 26 floors above ground, and which block is which.
// Place, axis and roof heights of the police block and the tower (95 m): the game map (OpenStreetMap, ODbL).
// Compared by eye with public aerial imagery (nothing stored): the tower stands about 33 m further back than its map
//   outline, all three blocks rise from one long low podium, the lobby has three ridged roof lights,
//   a round court lies between tower and police, and the flat roofs carry open beam grids with helipads.
// Estimated: podium, council and court heights, facade layout, entrances, colours, lit rooms.
import { createLeveled, GLASS, GLOW, addStrut, edge, slab, walls, railing } from '../leveled-kit.mjs';
import { blend, doors, hash, offset, rect, roof, steps, turn } from './common.mjs';

const STONE = 0xcbc5b8, STONE2 = 0xb7b0a3, DARK = 0x8e8a82, STEEL = 0xb3babd, BROWN = 0x957a62, PAVE = 0xa7a49b;
const A = -59 * Math.PI / 180, T = turn(A);
const TOWER = [7.8, -32.7], COUNCIL = [65.2, -3.2], POLICE = [-129.9, -8.9], COURT = [-62.6, -8.9, 20.5], PH = 10;
const PODIUM = [[-154, -46], [-15.5, -42], [100, -38], [100, 32], [79.5, 32], [79.5, 28], [-59.7, 28], [-59.7, 15], [-69.5, 15], [-69.5, 25.5], [-154, 25.5]];

export function build() {
  const L = createLeveled({ emissive: [1, .88, .68] }), { b, d } = L;
  // Local x runs north-north-east along the axis, local z faces the plaza (east-south-east).
  const ring = (x0, x1, z0, z1) => rect(x0, x1, z0, z1).map(p => T(...p));
  const P = (x, y, z) => { const [u, v] = T(x, z); return [u, y, v]; };
  const box = (B, x0, x1, y0, y1, z0, z1, hex, { bucket = 0, bottom = false, top = true } = {}) => {
    const r = ring(x0, x1, z0, z1); walls(r, e => e.quad(B, 0, e.len, y0, y1, 0, hex, bucket));
    if (top) slab(B, r, y1, hex, { bucket }); if (bottom) slab(B, r, y0, hex, { bucket, down: true });
  };
  // Flat bar on a roof: top and both long sides.
  const beam = (x0, z0, x1, z1, y0, y1, w, hex, B = b) => {
    const l = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / l * w / 2, nz = (x1 - x0) / l * w / 2, n = T(nx, nz), u = [n[0] / w * 2, 0, n[1] / w * 2];
    B.pushQuad(0, P(x0 + nx, y1, z0 + nz), P(x1 + nx, y1, z1 + nz), P(x1 - nx, y1, z1 - nz), P(x0 - nx, y1, z0 - nz), hex, [0, 1, 0]);
    for (const s of [1, -1]) B.pushQuad(0, P(x0 + nx * s, y0, z0 + nz * s), P(x1 + nx * s, y0, z1 + nz * s), P(x1 + nx * s, y1, z1 + nz * s), P(x0 + nx * s, y1, z0 + nz * s), hex, u.map(v => v * s));
  };
  // Square stone grid: glass behind floor bands and full height piers.
  const block = ([cx, cz], [w, l], y0, top, floors, cols, seed) => {
    const r = ring(cx - w / 2, cx + w / 2, cz - l / 2, cz + l / 2), fh = (top - y0) / floors;
    walls(r, (e, i) => {
      const n = cols[i % 2], c = e.len / n;
      for (let f = 0; f < floors; f++) {
        const y = y0 + f * fh, parts = 3;
        for (let k = 0; k < parts; k++) { const h = hash(seed, i, f, k), on = h < .12; e.quad(b, k * e.len / parts, (k + 1) * e.len / parts, y + fh * .3, y + fh, 0, on ? 0x7f969f : blend(0x44596a, h > .6 ? 0x6f8794 : 0x2f3e49, hash(f, k, seed + i) * .5), on ? GLOW : GLASS); }
        e.quad(b, 0, e.len, y, y + fh * .3, .22, STONE); b.pushQuad(0, e.p(0, y, 0), e.p(e.len, y, 0), e.p(e.len, y, .22), e.p(0, y, .22), STONE2, [0, -1, 0]);
      }
      for (let k = 0; k <= n; k++) { const s = Math.min(e.len - .45, Math.max(.45, k * c)), t = k % n ? .32 : .5; for (const m of [-1, 1]) b.pushQuad(0, e.p(s + m * t, y0, 0), e.p(s + m * t, top, 0), e.p(s + m * t, top, .45), e.p(s + m * t, y0, .45), STONE2, [e.dx * m, 0, e.dz * m]); e.quad(b, s - t, s + t, y0, top, .45, STONE); }
      for (let k = 0; k < n; k++) for (const q of [1 / 3, 2 / 3]) e.quad(d, (k + q) * c - .05, (k + q) * c + .05, y0, top, .08, STEEL);
    });
    return r;
  };
  // Open beam grid around the roof edge, with plant and helipad in the middle.
  const grid = ([cx, cz], [w, l], y, up, cell, deep, inner) => {
    const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - l / 2, z1 = cz + l / 2, t = y + up;
    slab(b, ring(x0, x1, z0, z1), y, 0x8f8b80);
    walls(offset(ring(x0, x1, z0, z1), .7), e => { e.quad(b, 0, e.len, t - 1.9, t, 0, STONE); b.pushQuad(0, e.p(0, t, 0), e.p(e.len, t, 0), e.p(e.len, t, -1.5), e.p(0, t, -1.5), STONE, [0, 1, 0]); b.pushQuad(0, e.p(0, t - 1.9, 0), e.p(e.len, t - 1.9, 0), e.p(e.len, t - 1.9, -1.5), e.p(0, t - 1.9, -1.5), STONE2, [0, -1, 0]); e.quad(b, 1, e.len - 1, t - 1.9, t, -1.5, STONE2); });
    const nx = Math.round(w / cell), nz = Math.round(l / cell), sx = w / nx, sz = l / nz;
    for (let k = 1; k < nx; k++) { const x = x0 + k * sx; if (k <= deep || nx - k <= deep) beam(x, z0, x, z1, t - 1, t - .1, .7, STONE); else for (const [a, c] of [[z0, z0 + deep * sz], [z1 - deep * sz, z1]]) beam(x, a, x, c, t - 1, t - .1, .7, STONE); }
    for (let k = 1; k < nz; k++) { const z = z0 + k * sz; if (k <= deep || nz - k <= deep) beam(x0, z, x1, z, t - 1, t - .15, .7, STONE); else for (const [a, c] of [[x0, x0 + deep * sx], [x1 - deep * sx, x1]]) beam(a, z, c, z, t - 1, t - .15, .7, STONE); }
    const [ix, iz] = [w / 2 - deep * sx - 1, l / 2 - deep * sz - 1];
    if (!inner) return [ix, iz];
    box(b, cx - ix, cx + ix, y, t - .5, cz - iz, cz + iz, 0xa39c8b); roof(b, ring(cx - ix, cx + ix, cz - iz, cz + iz), t - .5, { up: .6, wall: STONE2, top: 0x99917f });
    const ringAt = (rr, n = 24) => Array.from({ length: n }, (_, k) => T(cx + Math.cos(k / n * Math.PI * 2) * rr, cz + Math.sin(k / n * Math.PI * 2) * rr));
    slab(b, ringAt(4.6), t - .42, 0xdad8d0, { holes: [ringAt(3.9)] }); for (const s of [-1.3, 1.3]) beam(cx + s, cz - 2, cx + s, cz + 2, t - .5, t - .42, .5, 0xdad8d0); beam(cx - 1.3, cz, cx + 1.3, cz, t - .5, t - .42, .5, 0xdad8d0);
    return [ix, iz];
  };
  // Podium under all three blocks, with the round court cut out.
  const court = (r, n = 28) => Array.from({ length: n }, (_, k) => T(COURT[0] + Math.cos(k / n * Math.PI * 2) * r, COURT[1] + Math.sin(k / n * Math.PI * 2) * r));
  const pod = PODIUM.map(p => T(...p)), inn = offset(pod, -.5), cut = court(COURT[2]);
  slab(b, inn, PH, PAVE, { holes: [cut] }); slab(b, pod, PH + 1.1, STONE, { holes: [inn] }); walls(inn, e => e.quad(b, 0, e.len, PH, PH + 1.1, 0, STONE2));
  walls(pod, (e, i) => {
    e.quad(b, 0, e.len, -9, .6, 0, DARK); e.quad(b, 0, e.len, PH - 1.2, PH + 1.1, .15, STONE); e.quad(b, 0, e.len, 4.6, 5.5, .1, STONE);
    if (e.len < 9) { e.quad(b, 0, e.len, .6, PH - 1.2, 0, STONE); return; }
    const n = Math.round(e.len / 7), w = e.len / n;
    for (let k = 0; k < n; k++) for (const [y0, y1] of [[.6, 4.6], [5.5, PH - 1.2]]) { const h = hash(i, k, y0), on = h < .2; e.quad(b, k * w, (k + 1) * w, y0, y1, -.1, on ? 0x7f969f : blend(0x4a6170, 0x74909e, h * .6), on ? GLOW : GLASS); }
    for (let k = 0; k <= n; k++) { const s = Math.min(e.len - .5, Math.max(.5, k * w)); e.bar(b, s - .5, s + .5, -9, PH - 1.2, -.1, .3, STONE); } for (let k = 1; k < n * 3; k++) if (k % 3) e.quad(d, k * w / 3 - .05, k * w / 3 + .05, .6, PH - 1.2, -.04, STEEL);
  });
  // Brown garden terraces on the podium roof.
  for (const [x0, x1, z0, z1] of [[84, 98.5, -30, 30.5], [42, 78, 21, 26.8], [-40, -16, 2, 26.8], [-107, -71, 8, 24], [-60, -40, 14, 26.8]]) slab(b, ring(x0, x1, z0, z1), PH + .08, BROWN);
  for (const [x, z, w, l] of [[-32, 8, 9, 1.4], [-29, 13, 11, 1.4], [-24, 19, 9, 1.4], [91, -18, 5, 9], [90, 6, 5, 11], [62, 24, 22, 2], [-85, 15, 14, 3], [-50, 21, 9, 3]]) { box(b, x - w / 2, x + w / 2, PH, PH + .6, z - l / 2, z + l / 2, STONE2); box(b, x - w / 2 + .3, x + w / 2 - .3, PH + .6, PH + 1.3, z - l / 2 + .3, z + l / 2 - .3, 0x6f7a52); }
  // Round court: pale rim, dark paved floor a storey down.
  slab(b, court(COURT[2] + .2), PH - 3.6, 0x6f7270); slab(b, court(COURT[2] + 1.1), PH + 1.6, 0xd3cec2, { holes: [cut] });
  walls(cut, e => { e.quad(b, 0, e.len, PH - 3.6, PH + 1.6, 0, 0xbdb7aa); e.quad(d, .4, e.len - .4, PH - 3.2, PH - .4, -.06, 0x55707f, GLASS); }); walls(court(COURT[2] + 1.1), e => e.quad(b, 0, e.len, PH, PH + 1.6, 0, STONE));
  slab(b, court(6, 14).map(p => [p[0], p[1]]), PH - 3.5, 0x8d8f86); for (const [x, z] of [[-69, -16], [-55, -14], [-60, 3]]) { box(b, x - 1.6, x + 1.6, PH - 3.6, PH - 2.9, z - 1.6, z + 1.6, STONE2); box(b, x - 1.2, x + 1.2, PH - 2.9, PH - 1.6, z - 1.2, z + 1.2, 0x66724c); }
  // Three ridged roof lights over the lobby, joined by a white glazed strip.
  for (const [c, g] of [[18.8, 0], [5.7, 1], [-8.9, 2]]) {
    const w = 4, z0 = -7.5, z1 = 23.5 - g * .4, y0 = PH + 1.6, y1 = PH + 5;
    box(b, c - w, c + w, PH, y0, z0, z1, STONE, { top: false });
    for (const s of [-1, 1]) { b.pushQuad(0, P(c + s * (w + .3), y0, z0), P(c + s * (w + .3), y0, z1), P(c, y1, z1), P(c, y1, z0), 0x74828a); for (let k = 0; k <= 8; k++) { const z = z0 + .3 + k * (z1 - z0 - .6) / 8; d.pushQuad(0, P(c + s * w, y0 + .16, z - .1), P(c + s * w, y0 + .16, z + .1), P(c, y1 + .06, z + .1), P(c, y1 + .06, z - .1), 0xaeb6b9); } }
    for (const z of [z0, z1]) b.pushQuad(0, P(c - w, y0, z), P(c + w, y0, z), P(c, y1, z), P(c, y1, z), 0xd6d3cb);
  }
  for (const c of [12.2, -1.6]) { slab(b, ring(c - 2.6, c + 2.6, -4, 21), PH + 1.2, 0xc9cfcc, { bucket: GLOW }); for (let k = 0; k < 7; k++) beam(c - 2.6, -3 + k * 3.6, c + 2.6, -3 + (k + (c < 0 ? 1 : 0)) * 3.6, PH + 1.1, PH + 1.5, .45, 0xd8d6d0); }
  for (const z of [6]) { b.pushQuad(0, P(-103, PH + 1, z - 4), P(-90, PH + 1, z - 4), P(-90, PH + 4, z), P(-103, PH + 4, z), 0x7c8b92); b.pushQuad(0, P(-103, PH + 1, z + 4), P(-90, PH + 1, z + 4), P(-90, PH + 4, z), P(-103, PH + 4, z), 0x7c8b92); }
  // Entrance on the plaza side: broad steps, glazed doors and a canopy.
  const F0 = edge(T(-13, 28), T(24, 28), 1), F = F0.p(0, 0, 1)[0] * T(0, 1)[0] + F0.p(0, 0, 1)[2] * T(0, 1)[1] > F0.p(0, 0, 0)[0] * T(0, 1)[0] + F0.p(0, 0, 0)[2] * T(0, 1)[1] ? F0 : edge(T(-13, 28), T(24, 28), -1);
  F.quad(b, 6, 31, .6, PH - 1.2, .35, 0x5d7c8b, GLASS); for (let k = 0; k <= 10; k++) F.bar(b, 5.9 + k * 2.5, 6.1 + k * 2.5, .6, PH - 1.2, .35, .55, STEEL); F.quad(b, 6, 31, 4.7, 5, .5, STEEL);
  doors(L, F, 18.5, { w: 9, h: 2.9, y: .6, n: 6, o: .6 }); F.bar(b, 4, 33, .2, .6, 0, 5, STONE2); steps(b, F, 4, 33, .3, 2, .4, STONE2, 5);
  F.bar(b, 5, 32, 5.6, 6.3, .3, 8.5, 0xd2cfc6); b.pushQuad(0, F.p(5, 5.6, .3), F.p(32, 5.6, .3), F.p(32, 5.6, 8.5), F.p(5, 5.6, 8.5), STONE2, [0, -1, 0]); for (const s of [6.5, 14.5, 22.5, 30.5]) F.bar(b, s - .45, s + .45, -3, 5.6, 6.8, 7.7, STONE);
  // Tower on the rear edge of the podium: glazed foot, then 23 upper floors.
  const TW = [45, 45], TOP = 90.5;
  const foot = ring(TOWER[0] - 21.5, TOWER[0] + 21.5, TOWER[1] - 21.5, TOWER[1] + 21.5); walls(foot, e => { e.quad(b, 0, e.len, -6, .5, 0, DARK); for (let k = 0; k < 8; k++) e.quad(b, k * e.len / 8, (k + 1) * e.len / 8, .5, 10.5, 0, k % 3 ? 0x4b6473 : 0x7f969f, k % 3 ? GLASS : GLOW); for (let k = 0; k <= 8; k++) { const s = Math.min(e.len - .6, Math.max(.6, k * e.len / 8)); e.bar(b, s - .6, s + .6, -6, 10.5, 0, 1.4, STONE); } });
  slab(b, ring(TOWER[0] - 22.5, TOWER[0] + 22.5, TOWER[1] - 22.5, TOWER[1] + 22.5), 10.5, STONE2, { down: true });
  block(TOWER, TW, 10.5, TOP, 23, [9, 9], 3); grid(TOWER, TW, TOP, 4.5, 5.1, 2, true);
  for (const s of [-1, 1]) for (let k = 0; k < 7; k++) box(d, TOWER[0] + s * 17.5 - 2.6, TOWER[0] + s * 17.5 + 2.6, TOP, TOP + 2.6, TOWER[1] - 15 + k * 4.6, TOWER[1] - 12.6 + k * 4.6, 0xb4b7b5);
  addStrut(b, P(TOWER[0] - 9, TOP + 4, TOWER[1] - 9), P(TOWER[0] - 9, TOP + 13, TOWER[1] - 9), .16, STEEL);
  // Council hall: low wide block with a single row of roof beams and long roof lights.
  block(COUNCIL, [43, 45], PH, 25.5, 4, [8, 8], 40); const [cx, cz] = COUNCIL; grid(COUNCIL, [43, 45], 25.5, 2.6, 4.8, 1, false); slab(b, ring(cx - 15.6, cx + 15.6, cz - 16.6, cz + 16.6), 25.62, 0x8d8169);
  for (const [x, w] of [[12, 3.2], [3.5, 3.6]]) { box(b, cx + x - w, cx + x + w, 25.6, 27.2, cz - 14, cz + 14, 0x7d8588); for (let k = 1; k < 14; k++) box(d, cx + x - w, cx + x + w, 27.2, 27.32, cz - 14 + k * 2 - .1, cz - 14 + k * 2 + .1, 0xa6adaf); }
  // Police agency: twelve floor block at the south-west end.
  block(POLICE, [44, 45], PH, 43.2, 9, [9, 9], 70); grid(POLICE, [44, 45], 43.2, 4.3, 5, 2, true);
  const [px, pz] = POLICE; for (const z of [-15, -5, 5, 15]) box(d, px + 13, px + 17, 43.2, 45.4, pz + z - 2, pz + z + 2, 0xb0b4b2);
  railing(d, [P(-15, PH + 1.1, 27.6), P(24, PH + 1.1, 27.6)], { gap: 3, bars: 1 });
  // Main door of the police block on the podium front.
  const pf = edge(T(-138, 25.5), T(-120, 25.5), F === F0 ? 1 : -1);
  pf.bar(b, 0, 18, 4.4, 5, 0, 5, 0xd2cfc6); for (const s of [1.5, 16.5]) pf.bar(b, s - .4, s + .4, -6, 4.4, 3.6, 4.4, STONE); doors(L, pf, 9, { w: 7, h: 2.8, y: .6, n: 4, o: .4 });
  return L;
}
/** Plan outline and block footprints in model axes, for collisions and the map outline. */
export const plan = () => ({ podium: PODIUM.map(p => T(...p)), tower: rect(TOWER[0] - 22.5, TOWER[0] + 22.5, TOWER[1] - 22.5, TOWER[1] + 22.5).map(p => T(...p)) });
