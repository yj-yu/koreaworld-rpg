// Haengnam (Dodong) lighthouse, Ulleungdo. Published: round white concrete tower of about 15 m with lantern and
// gallery, 2006, light 108 m above the sea, attached to a modern station building
// (https://ibiblio.org/lighthouse/krulle.htm). Plan, bearing and the 14 m height: OpenStreetMap footprint in the
// map tiles (ODbL). Estimated: storeys, windows, colours, tower width and taper, viewing deck, yard, rails.
import { createLeveled, lathe, slab, walls, addBox, addStrut, ribbon, GLASS, GLOW } from '../leveled-kit.mjs';
import { win, rail, lantern, cyl, lampBox, band } from './common.mjs';

const W = 0xd8d6d0, SH = 0xbdbeb9, TR = 0x9aa4a6, CON = 0xa7a49b, BRICK = 0xa49687, G = 0x33454f, F = 0x8b969a, ST = 0x6a767b, WOOD = 0x93765a;
// Footprint in metres from the origin (x east, z south), without the round bulge of the tower.
export const RING = [[9.9, -7.8], [8.7, -.8], [7.6, -.9], [7.1, 6], [4.3, 5.6], [4.4, 4.8], [-9.7, 2.2], [-9, -2.3], [-8.1, -2.2], [-7.2, -7.8], [.5, -6.7]];
export const TOWER = [3, -6.6];
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .7 }, emissive: [1, .87, .6], seed: 5 }), { b, d } = L;
  const [tx, tz] = TOWER, H1 = 3.9, H2 = 7.3;
  // Paved yard, kept on the ridge, with a skirt.
  const pad = [[-11.5, -9.8], [1, -10.8], [12, -10], [10.8, 1], [9.4, 9.2], [-11.5, 5.2]];
  walls(pad, e => e.quad(b, 0, e.len, -7, .1, 0, CON)); slab(b, pad, .1, 0xb1aea4);
  rail(L, [[-11.4, .1, 5.1], [-11.4, .1, -9.7], [1, .1, -10.65], [11.8, .1, -9.9], [10.65, .1, 1], [9.3, .1, 9]], { gap: 2, fine: .3 });
  // West block one storey, east block two storeys, split along the footprint's short axis.
  const cut = [[.5, -6.7], [-.98, 3.8]];
  const west = [[-9.7, 2.2], [-9, -2.3], [-8.1, -2.2], [-7.2, -7.8], cut[0], cut[1]], east = [[9.9, -7.8], [8.7, -.8], [7.6, -.9], [7.1, 6], [4.3, 5.6], [4.4, 4.8], cut[1], cut[0]];
  const storey = (e, y0, y1, n, o = {}) => { const m = Math.max(1, Math.round(e.len / n)), w = Math.min(1.7, e.len / m - .7); if (e.len > 2) for (let i = 0; i < m; i++) win(L, e, (i + .5) * e.len / m - w / 2, y0 + 1, w, y1 - y0 - 1.75, { frame: F, bars: [1, 0], ...o, glow: o.lit === i }); };
  walls(west, (e, i) => {
    const wall = i !== 4; if (!wall) return;
    e.quad(b, 0, e.len, 0, .75, 0, 0x8d877d); e.quad(b, 0, e.len, .75, H1, 0, BRICK);
    for (let y = 1.2; y < H1 - .3; y += .4) e.quad(d, 0, e.len, y, y + .03, .012, 0x8a7d70);
    if (i === 5) { win(L, e, 1, .95, 1.8, 1.9, { frame: F, glow: true }); win(L, e, 6, .95, 1.8, 1.9, { frame: F }); e.bar(b, 3.6, 5.2, .1, 2.5, 0, .05, 0x4d5a60, GLASS); e.quad(d, 4.38, 4.42, .1, 2.5, .07, F); e.bar(b, 3.1, 5.7, 2.75, 2.9, 0, 1.3, W); }
    else storey(e, 0, H1, 3.2);
  });
  slab(b, west, H1, 0x9c9a92);
  walls(west, (e, i) => { if (i !== 4) { e.bar(b, 0, e.len, H1 - .12, H1 + .32, -.22, .16, W); } });
  walls(east, (e, i) => {
    if (i === 6) { e.quad(b, 0, e.len, H1, H2, 0, W); storey(e, H1, H2, 3.4); return; }
    e.quad(b, 0, e.len, 0, .75, 0, 0x8d877d); e.quad(b, 0, e.len, .75, H2, 0, W); e.quad(b, 0, e.len, H1 - .16, H1 + .06, .03, SH);
    if (i === 7) { for (const y of [0, H1]) for (const q of [5.3, 7.4]) win(L, e, q, y + 1, 1.3, H1 - 1.9, { frame: F }); return; }
    storey(e, 0, H1, 3.2, { lit: i === 0 ? 1 : -1 });
    // The front rooms look over the harbour through wide glass.
    if (i === 0 || i === 2) { e.quad(b, .5, e.len - .5, H1 + .8, H2 - .55, .03, F); e.quad(b, .6, e.len - .6, H1 + .9, H2 - .65, .05, G, GLASS); const n = Math.round(e.len / 1.3); for (let k = 1; k < n; k++) { const s = .6 + (e.len - 1.2) * k / n; e.quad(d, s - .035, s + .035, H1 + .9, H2 - .65, .07, F); } }
    else storey(e, H1, H2, 3);
  });
  slab(b, east, H2, 0x9c9a92);
  walls(east, e => e.bar(b, 0, e.len, H2 - .14, H2 + .22, -.25, .3, W));
  // Roof deck for the view, reached by an outside stair on the south side of the low roof.
  const deck = [[8.9, -7], [7.8, -1.5], [6.9, -1.6], [6.4, 5.2], [-.2, 3.4], [.7, -3.4], [5.4, -3.6], [5.9, -7.3]];
  slab(b, deck, H2 + .1, WOOD); band(b, deck, H2, H2 + .1, 0x74593f, 0);
  rail(L, deck.map(([x, z]) => [x, H2 + .1, z]), { gap: 1.6, closed: true, hex: ST });
  for (const [x, z] of [[-6.5, -4.6], [-4.6, -4.35], [-6, -1.6], [-4.1, -1.35]]) { addBox(d, x - .5, x + .5, H1, H1 + .85, z - .35, z + .35, 0xb9bcb8); }
  // Solar panels on the low roof.
  for (let i = 0; i < 3; i++) { const x = -7.4 + i * 2.1, z = .6 + i * .35; b.pushQuad(GLASS, [x, H1 + .35, z + .7], [x + 1.8, H1 + .35, z + 1], [x + 1.95, H1 + 1.05, z - .1], [x + .15, H1 + 1.05, z - .4], 0x26364c, [0, 1, .5]); addStrut(d, [x + 1, H1, z], [x + 1, H1 + .85, z], .04, ST); }
  // Tower: slender, flared below the gallery.
  const r0 = 2.15, r1 = 1.75, GY = 11.1;
  lathe(b, tx, tz, [[r0 + .14, .1], [r0 + .14, .8], [r0, .9], [r1, 9.9], [r1 + .1, 10.35], [2.45, 10.75], [2.62, 10.8], [2.62, GY], [0, GY]], W, { sides: 28 });
  lathe(b, tx, tz, [[r1 + .06, 9.55], [r1 + .06, 9.72]], TR, { sides: 28 }); lathe(b, tx, tz, [[2.66, GY - .1], [2.66, GY + .03], [2.5, GY + .03]], SH, { sides: 28 });
  const rr = y => r0 + (r1 - r0) * (y - .9) / 9;
  const face = (a, y0, y1, w, o, hex, k = 0, q = b) => { const p = (s, y) => cyl(tx, tz, a + s * w / 2 / rr(y), rr(y) + o, y); for (const s of [-1, 0]) q.pushQuad(k, p(s, y0), p(s, y1), p(s + 1, y1), p(s + 1, y0), hex, [Math.cos(a), 0, Math.sin(a)]); };
  for (const [a, y] of [[-1.9, 2.4], [-1.9, 5.3], [-1.9, 8], [-.55, 5.3], [-.55, 8]]) { face(a, y - .09, y + 1.19, .78, .03, F); face(a, y, y + 1.1, .6, .055, G, GLASS); face(a, y + .53, y + .58, .6, .07, F, 0, d); face(a, y - .2, y - .09, .95, .1, SH, 0, d); }
  // Fog horn and lamp on the seaward side.
  { const p = cyl(tx, tz, -.55, rr(3) + .02, 3.2), q = cyl(tx, tz, -.55, rr(3) + .7, 3.2); addStrut(d, p, q, .16, TR); }
  { const p = cyl(tx, tz, -1.9, rr(4) + .15, 4.1); lampBox(b, ...p, .1); }
  const top = lantern(L, tx, tz, GY, { rail: 2.5, r: 1.38, curb: .75, pane: 1.35, dome: .95, vent: .6, top: 15.9 });
  // Weather mast and a flagpole in the yard.
  addStrut(b, [-10.4, .1, -8.4], [-10.4, 7.6, -8.4], .055, ST); ribbon(b, [[-11, 7.1, -8.4], [-9.8, 7.1, -8.4]], .06, ST);
  L.note = `top ${top.toFixed(2)}`; return L;
}
