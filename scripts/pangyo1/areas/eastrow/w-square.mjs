// W Square, 8 storeys, 32 m, and the small filling station on its south side. Mapped outlines, height and storeys (OpenStreetMap, ODbL).
// After a photograph on Wikimedia Commons (looked at, not copied): a bronze metal box, smooth to the west, with rows of narrow slots to the south, an open slatted
// storey at the top, a white strip and columns at the foot; a white house and a canopy with pumps before it. The canopy is drawn plain, without a brand.
// North and east walls, storey heights, levels and the size of the canopy are estimated.
import { roofSurface, offset, groundSpan, fin, GLASS, GLOW } from '../../site.mjs';
import { shopfront, columns, prism } from '../../../lib/district/facades.mjs';
import { roof } from '../../../lib/district/offices.mjs';

const R = [[11760.3, 18382.5], [11791.2, 18382.5], [11791.2, 18452.7], [11760.3, 18452.7]], HOUSE = [[11769.4, 18454.7], [11783.6, 18454.7], [11783.6, 18461.5], [11769.4, 18461.5]], TOWER = [[11779.6, 18454.7], [11783.6, 18454.7], [11783.6, 18459], [11779.6, 18459]], ROOF = [[11770, 18462.5], [11787, 18462.5], [11787, 18472], [11770, 18472]];
export const lot = [[11757, 18379.5], [11794, 18379.5], [11794, 18474], [11757, 18474]];
const BRONZE = 0x755f45, DARK = 0x3a2f22, WHITE = 0xe2e1dc;
export function build(a) {
  const [lo, base] = groundSpan(R), foot = base + 4.8, H = 3.75, F = 6, top = foot + (F + 1) * H, Y = a.up(foot);
  a.walls(R, (e, i) => {
    const west = i === 3, solid = Y + F * H; fin(a.b, e, 0, e.len, Y - .7, Y, -.4, .15, WHITE);
    if (west) { // smooth sheets, hairline joints, one white pylon near the south end
      e.quad(a.b, 0, e.len, Y, a.up(top), 0, BRONZE); for (let f = 1; f <= F; f++) e.quad(a.b, 0, e.len, Y + f * H - .03, Y + f * H + .03, .012, 0x5c4a34);
      for (let s = 2.9; s < e.len; s += 2.9) e.quad(a.d, s - .02, s + .02, Y, a.up(top), .012, 0x64513a); fin(a.b, e, 6.5, 7.7, a.up(lo - 2), Y + 2.4 * H, 0, .7, WHITE); return;
    }
    e.quad(a.b, 0, e.len, Y, solid, 0, BRONZE); const n = Math.round(e.len / 1.15), w = e.len / n;
    for (let f = 0; f < F; f++) for (let c = 0; c < n; c++) { if ((c * 7 + f * 3) % 11 === 0) continue; const lit = a.rnd() < .12; e.quad(a.b, c * w + .4, c * w + .75, Y + f * H + .7, Y + (f + 1) * H - .7, .015, lit ? 0x8a7a58 : DARK, lit ? GLOW : 0); }
    for (let f = 0; f <= F; f++) e.quad(a.d, 0, e.len, Y + f * H - .03, Y + f * H + .03, .012, 0x5c4a34);
    // Slats before the roof terrace. Land on the narrow bronze top rail.
    const rail = [e.p(0, 0, -.25), e.p(e.len, 0, -.25), e.p(e.len, 0, .02), e.p(0, 0, .02)];
    roofSurface(a.b, rail.map(([x, , z]) => [x, z]), a.up(top) - .45, a.up(top));
    for (let c = 0; c <= n / 1.5; c++) { const s = Math.min(e.len - .16, Math.max(.16, c * w * 1.5)); fin(a.b, e, s - .16, s + .16, solid, a.up(top), -.25, 0, BRONZE); } fin(a.b, e, 0, e.len, a.up(top) - .45, a.up(top), -.25, .02, BRONZE);
  });
  const deckY = foot + F * H, inner = offset(R, -6); a.slab(R, deckY, 0xb0a48e); a.walls(offset(R, -.3), (e, i) => { if (i === 3) e.quad(a.b, 0, e.len, a.up(deckY), a.up(top), 0, 0x695540); });
  a.walls(inner, e => { e.quad(a.b, 0, e.len, a.up(deckY), a.up(top - .6), 0, 0xcdbf9f); e.quad(a.b, 1.5, e.len - 1.5, a.up(deckY + .9), a.up(top - 1.2), .02, 0x4a5a60, GLASS); });
  roof(a, inner, top - .6, { hex: 0xd9ccae, h: .5, core: [[11769, 18396], [11783, 18396], [11783, 18424], [11769, 18424]], coreH: 3.2, coreHex: 0xd2c29c });
  a.slab(R, foot - .4, 0xcfccc4, { down: true }); a.walls(offset(R, -2.6), e => shopfront(a, e, { low: lo - 2, top: foot, bay: 2.8, lit: .65, wall: WHITE }));
  const P = []; for (let z = 18384; z < 18453; z += 7.45) P.push([11761.2, z], [11790.3, z]); P.push([11771, 18451.8], [11780.5, 18451.8], [11771, 18383.4], [11780.5, 18383.4]); columns(a, P, lo - 2, foot, .42, WHITE);
  a.mass(R, lo - 2, top, 0x755f45, { wall: 10, roof: deckY });
  a.cap(inner, deckY, top - .6);
  // Filling station.
  const g = groundSpan(HOUSE), h = g[1] + 6.6; prism(a, HOUSE, g[0] - 2, h, 0xd5d6d2, { roof: 0x9b9a94 }); prism(a, TOWER, h, h + 2.8, 0xd5d6d2, { roof: 0x9b9a94 });
  a.walls(HOUSE, (e, i) => { if (i !== 2) return; e.quad(a.b, 1, e.len - 1, a.up(g[1] + .1), a.up(g[1] + 2.9), .03, 0x50636c, GLASS); e.quad(a.b, 1.4, 8, a.up(g[1] + .3), a.up(g[1] + 2.7), .05, 0x7d7663, GLOW); for (const s of [2, 5, 8]) e.quad(a.b, s, s + 1.2, a.up(g[1] + 4.1), a.up(g[1] + 5.3), .03, 0x3f5f5a, GLASS); });
  const q = a.ground(11778, 18467), c = q + 5.6; a.slab(ROOF, c, 0xe4e4e0); a.slab(ROOF, c - .9, 0xeeeeea, { down: true }); a.walls(ROOF, e => { e.quad(a.b, 0, e.len, a.up(c - .9), a.up(c), 0, WHITE); e.quad(a.b, 0, e.len, a.up(c - .35), a.up(c - .15), .02, 0x5b7f8c); e.quad(a.b, 0, e.len, a.up(c - .9), a.up(c - .8), .02, 0x8a8f90); });
  for (const s of [3.5, 8.5, 13.5]) a.slab([[11770 + s - .7, 18466.6], [11770 + s + .7, 18466.6], [11770 + s + .7, 18467.9], [11770 + s - .7, 18467.9]], c - .92, 0x8a8468, { down: true });
  for (const x of [11774, 11783]) { const isle = [[x - 2.4, 18466.7], [x + 2.4, 18466.7], [x + 2.4, 18467.9], [x - 2.4, 18467.9]]; prism(a, isle, q - .5, q + .18, 0xc9c8c2); for (const o of [-1.5, 1.5]) { const p = [[x + o - .45, 18467], [x + o + .45, 18467], [x + o + .45, 18467.6], [x + o - .45, 18467.6]]; prism(a, p, q, q + 1.8, 0xd9dbda); a.walls(p, (e, i) => { if (!(i % 2)) { e.quad(a.b, .1, e.len - .1, a.up(q + 1), a.up(q + 1.6), .01, 0x2b3338); e.quad(a.d, .1, .3, a.up(q + .4), a.up(q + .95), .02, 0x3d4a50); } }); } a.mass(isle, q - .5, q + 1.8, 0xd9dbda, { box: false }); columns(a, [[x, 18467.3]], q - 1, c - .9, .2, WHITE); }
  a.mass(HOUSE, g[0] - 2, h, 0xd5d6d2, { wall: 10 }); a.mass(ROOF, c - .9, c, 0xe4e4e0, { open: true, wall: 10 });
  return { h: top - base };
}
