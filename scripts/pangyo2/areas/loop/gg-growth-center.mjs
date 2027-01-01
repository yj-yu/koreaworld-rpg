// Gyeonggi Growth Center, 42 Changeop-ro: 9 storeys above ground, 3 below, 70,628 m2.
// Plan: mapped outline (OpenStreetMap, ODbL). Glass wings framed two storeys at a time, the brick podium with its planted deck and
// sunken court, and the roof garden follow the official renderings (looked at, not copied). Levels, storey heights and the podium outline are estimated.
import { offset, along, groundSpan, parapet, fin, outline, addBlob, lathe, GLASS } from '../../site.mjs';
import { finned, prism, stairs, columns, solar, plant, shopfront, rail } from '../../facades.mjs';

const Q = 91.5, H = 4.3, ROOF = Q + 8 * H, WHITE = 0xe6e8e6, BRICK = 0x87604f, PATH = 0xc7b88f, GREEN = 0x5f7a3e, COURT = 86;
const RING = outline('공공지식산업센터');           // A north west, B its south end, C inner corner, D, E, F south end, G east, then the round north corner
const [A, B, C, D, E, F, G] = RING, N1 = RING[7], N2 = RING.at(-1);
const strip = [B, [10231.3, 17155.8], [10281.8, 17123.4], [10302.9, 17139], D, C];
const east = [[10302.9, 17139], [10281, 17163], [10262, 17176.5], [10304, 17206.5], [10313, 17198], [10330, 17169], G, D];
export const lot = [A, [10231.3, 17157.5], [10262, 17176.5], [10304, 17208], [10313, 17199], [10330, 17170], G, N1, N2];

export function build(a) {
  const frame = (e, floors, y) => { let f = 0; for (const n of floors) { finned(a, e, { y0: y + f * H, floors: n, h: H, bay: 1.5, band: .22, proud: .3, lit: .17, fins: false }); fin(a.b, e, 0, e.len, a.up(y + f * H) - .45, a.up(y + f * H) + .45, 0, .75, WHITE); f += n; }
    // Uprights run through behind the white frames.
    for (let s = .05, k = (e.len - .1) / Math.round(e.len / 2.6); s < e.len; s += k) fin(a.b, e, s - .05, s + .05, a.up(y), a.up(ROOF), 0, .3, 0x2d363c);
  };
  a.walls(RING, (e, i) => {
    if (i === 0) { // The end of the west wing: half pale bands, half framed glass.
      const s = e.len * .52;
      finned(a, e, { s1: s, y0: Q, floors: 8, h: H, bay: 3, band: 1.15, fins: false, glass: 0x6f8894, lit: .2 });
      for (let k = 0; k < 9; k++) fin(a.b, e, k * s / 9, k * s / 9 + .25, a.up(ROOF) - 2.4, a.up(ROOF) + 1, 0, .5, 0xc3c8c9);
      finned(a, e, { s0: s, y0: Q, floors: 4, h: H, bay: 3, band: .9, fins: false, lit: .2 });
      for (const f of [4, 6]) { finned(a, e, { s0: s, y0: Q + f * H, floors: 2, h: H, bay: 1.5, band: .22 }); fin(a.b, e, s, e.len, a.up(Q + f * H) - .45, a.up(Q + f * H) + .45, 0, .75, WHITE); }
    } else if (i === 1 || i === 2) {
      finned(a, e, { y0: Q, floors: 4, h: H, bay: 3, band: .9, fins: false, lit: .22 });
      frame(e, [2, 2], Q + 4 * H);
    } else if (i <= 5) frame(e, [1, 2, 2, 2], Q + H);
    else { // Road side: closer ribs, storeys below the deck where the ground allows.
      finned(a, e, { y0: Q, floors: 8, h: H, bay: 2.8, band: .8, proud: .45, dark: 0x8b9498, lit: .15 });
    }
    if (i > 5 || i === 0) e.quad(a.b, 0, e.len, a.up(Q - 8), a.up(Q), 0, 0xb7b9b6);
    fin(a.b, e, 0, e.len, a.up(ROOF) - .4, a.up(ROOF) + 1.2, 0, .8, WHITE);
    // Leave one centimetre for rounding on the outer face above the plaza.
    a.lip(e, ROOF - .4, ROOF + 1.2, 0, .79);
  });
  parapet(a.b, a.ring(RING), a.up(ROOF), 1.2, WHITE, 0x9a9b97, .4);
  // The east wing stands on columns over the podium.
  const wing = [D, E, F, G];
  a.slab(wing, Q + H - .4, 0xcfcfca, { down: true });
  const inner = [along(D, G, .02), along(D, E, .86, -3), along(G, F, .92, 3), along(G, D, .02, 0)];
  a.walls(inner, e => shopfront(a, e, { low: Q, top: Q + H - .4, lit: .5, bay: 2.4 }));
  const posts = []; a.walls(offset(wing, -.9), e => { for (let s = .4; s < e.len - 3; s += 8.4) { const p = e.p(s, 0); posts.push([p[0] + a.X, p[2] + a.Z]); } });
  columns(a, posts, Q, Q + H - .4, .5, 0xd6d6d2);

  // Brick podium: planted edges, a pale path, shop fronts between brick piers toward the court, the lane and the road.
  const brick = (ring, skip) => a.walls(ring, (e, i) => {
    if (skip.includes(i)) return;
    const m = e.p(e.len / 2, 0), court = ring === strip ? i < 3 : i < 2, low = court ? COURT - 1 : a.ground(m[0] + a.X, m[2] + a.Z) - 3, top = a.up(Q), n = Math.max(1, Math.round(e.len / 6.5)), w = e.len / n, g = court ? COURT : low + 3;
    fin(a.b, e, 0, e.len, top - 1.1, top + .5, 0, .2, BRICK);
    if (Q - g > 2.9) {
      e.quad(a.b, 0, e.len, a.up(low), top - 1.1, -.9, 0x5b6d74, GLASS);
      for (let c = 0; c < n; c++) if (a.rnd() < .7) e.quad(a.b, c * w + 1, (c + 1) * w - 1, a.up(g) + .3, top - 1.3, -.86, 0x7d7663, 2);
      for (let c = 0; c <= n; c++) { const s = Math.min(e.len - .6, Math.max(.6, c * w)); fin(a.b, e, s - .6, s + .6, a.up(low), top - 1.1, -.9, .1, BRICK); }
      if (Q - g > 6.5) fin(a.b, e, 0, e.len, a.up(Q - 5.2), a.up(Q - 4.4), -.9, .05, BRICK);
      for (let s = 1; s < e.len; s += 2.2) e.quad(a.d, s - .04, s + .04, a.up(low), top - 1.1, -.82, 0x384248);
    } else e.quad(a.b, 0, e.len, a.up(low), top - 1.1, 0, BRICK);
    for (let y = -1.2; y < .4; y += .5) e.quad(a.d, 0, e.len, top + y, top + y + .03, .22, 0x65463a);
    rail(a, [e.p(.2, top + .5, -.2), e.p(e.len - .2, top + .5, -.2)], { h: 1, bars: 2 });
  });
  a.slab(strip, Q, PATH); a.slab(east, Q, PATH); a.floor(strip, Q); a.floor(east, Q);
  brick(strip, [3, 4, 5]); brick(east, [6, 7]);
  const bed = ring => { a.cap(ring, Q, Q + .45); prism(a, ring, Q - .1, Q + .45, 0xb9b09c, { roof: GREEN }); const n = 3; for (let i = 0; i < n * 2; i++) { const t = (i + .5) / (n * 2), p = along(ring[0], ring[1], t), q = along(ring[3], ring[2], t), [x, z] = a.at(along(p, q, .25 + a.rnd() * .5)); addBlob(a.d, { x, y: a.up(Q + .6), z, rx: 1 + a.rnd(), ry: .7 + a.rnd() * .5, rz: 1 + a.rnd() * .6, hex: [0x64803f, 0x7a8b3c, 0x55713b][i % 3], sub: 0, seed: i + 3 }); } };
  bed([[10233, 17153.6], [10279, 17124.2], [10276.6, 17120.6], [10230.8, 17150]]);
  bed([[10266, 17177.4], [10301, 17202.5], [10303.6, 17197.6], [10270.5, 17173.8]]);
  bed([[10283, 17164.6], [10301, 17146], [10297.6, 17143.4], [10280, 17161.5]].map(p => [p[0] + 4, p[1] + 2.4]));
  bed([[10307, 17181], [10318, 17188], [10322, 17181.5], [10311, 17176.5]]);
  // Sunken court level with the lower end of the lane.
  prism(a, [[10231.3, 17155.8], [10281.8, 17123.4], [10302.9, 17139], [10281, 17163], [10262, 17176.5]], COURT - 2, COURT, 0xbdb9ae);
  stairs(a, [10270, 17169], [10279.5, 17160.5], COURT, Q, 2.6);
  for (const [x, z] of [[10272, 17141], [10283, 17140], [10266, 17148]]) { const p = a.at([x, z]); lathe(a.b, ...p, [[2.1, a.up(COURT)], [2.1, a.up(COURT) + .5], [0, a.up(COURT) + .5]], 0x9a7048, { sides: 10 }); }

  // Roof garden on the road side, solar rows and machine rooms on the court side.
  const Y = ROOF + .08, turf = (ring, hex, h = 0) => a.slab(ring, Y + h, hex);
  const g1 = [along(A, N2, .04, -2), along(A, N2, .97, -2), along(A, N2, .97, -16), along(A, N2, .04, -16)], g2 = [along(N1, G, .04, -2), along(N1, G, .97, -2), along(N1, G, .97, -15), along(N1, G, .04, -15)];
  for (const [g, hexes] of [[g1, [0x5a9cc0, 0x9ab03f, 0x5a9cc0, 0x7f9a3f]], [g2, [0xa9788f, 0x7f9a3f, 0x5a9cc0, 0xb4bb52]]]) {
    turf(g, 0x67803f);
    hexes.forEach((hex, i) => { const t = .1 + i * .22, m = along(along(g[0], g[1], t), along(g[3], g[2], t), .5), p = a.at(m), pts = Array.from({ length: 12 }, (_, k) => { const u = k / 12 * Math.PI * 2, r = 4.4 + Math.sin(u * 3 + i) * .9; return [m[0] + Math.cos(u) * r * 1.15, m[1] + Math.sin(u) * r]; }); a.slab(pts, Y + .06, hex); });
  }
  solar(a, along(C, B, .1, 3), along(C, B, .72, 3), ROOF, { rows: 3 }); solar(a, along(E, D, .1, -16), along(E, D, 1.3, -16), ROOF, { rows: 5, pitch: 3.1 });
  for (const [x, z, w, l, h] of [[10279, 17100, 11, 9, 3.4], [10226, 17132, 9, 9, 3.2], [10318, 17127, 12, 10, 3.6], [10303, 17157, 8, 8, 2.8]]) { const [u, v] = a.at([x, z]); plant(a.L, u, v, a.up(ROOF), w, l, h, 0xc6cacb); }

  a.mass([A, B, C, N2], groundSpan(RING)[0] - 2, ROOF + 1.2, 0x8c9ba2); a.mass([C, D, G, N1, N2], groundSpan(RING)[0] - 2, ROOF + 1.2, 0x8c9ba2);
  a.mass(wing, Q + H - .4, ROOF + 1.2, 0x8c9ba2, { open: true }); a.mass(inner, Q, Q + H, 0x6f8391, { box: false });
  a.mass([B, strip[1], strip[2], C], 80, Q, BRICK, { box: false }); a.mass([C, strip[2], strip[3], D], 80, Q, BRICK, { box: false });
  a.mass([east[1], east[2], east[3], east[4], east[5]], 78, Q, BRICK); a.mass([east[0], east[1], east[5], G], 78, Q, BRICK, { box: false }); a.mass([east[0], G, D], 78, Q, BRICK, { box: false });
  return { h: ROOF - 84 };
}
