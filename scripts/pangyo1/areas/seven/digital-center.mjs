// Pangyo Digital Center, Pangyo-ro 242: 10 storeys above ground, 3 below, 79,735 m2 on 6,634 m2, 2013 (building register).
// Three glass towers on two mapped outlines (OpenStreetMap, ODbL): A in the west, B on Pangyo-ro, C south of it. The site plan of the register splits B from C.
// After photographs: flush blue glass, round steel columns two storeys high under the ends, greenish glass with white floor bands at the east end of B,
// and its north wall standing in front of the building with a slanting edge. After an aerial picture: roof gardens, white service blocks, the open frames at the roof ends.
// Storey height, the walls away from Pangyo-ro, the low link and the lights are estimates. Which name belongs to B and which to C is not known.
import { groundSpan, GLASS, GLOW } from '../../site.mjs';
import { office, ribbons } from '../../../lib/district/offices.mjs';
import { columns, shopfront } from '../../../lib/district/facades.mjs';
import { clear, pergola, machines, part, offset, roof, high } from './parts.mjs';

const H = 4.7, LOBBY = 9.2, F = 8, BLUE = { glass: 0x2c6786, strip: 0x1f4a64 }, GREEN = { band: .4, out: .1, wall: 0xdde4e2, glass: 0x4f7d80, bay: 2.8, lit: .1 };
/** Column centres along both long sides of one end of a tower. */
const feet = (ring, spots) => { const r = offset(ring, -1.6); return spots.map(([i, t]) => { const p = r[i], q = r[(i + 1) % r.length]; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; }); };

export const west = { lot: [[10757, 18233], [10769, 18225], [10788, 18216], [10787, 18213], [10808, 18203], [10807, 18199], [10835, 18186], [10849, 18218], [10801, 18243], [10806, 18260], [10784, 18272]], build(a) {
  const R = [[10761, 18234], [10769, 18229], [10811, 18206], [10837, 18195], [10846, 18218], [10793, 18242], [10802, 18259], [10785, 18268]], base = 45.3, y0 = base + LOBBY;
  const top = office(a, R, { base, lobby: LOBBY, floors: F, h: H, back: 2.6, posts: 1e9, front: { lit: .3, bay: 3.8 }, solid: false, skin: clear, spec: BLUE, hex: 0xe3e5e3, soffit: 0xa9b0b2, core: null });
  columns(a, feet(R, [[0, .2], [1, .06], [1, .3], [1, .55], [1, .8], [2, .3], [2, .9], [4, .1], [4, .35], [4, .6], [6, .1], [6, .9], [7, .3], [7, .6]]), groundSpan(R)[0] - 1, y0, .85, 0x9aa1a4);
  const lo = groundSpan(R)[0] - 2, bar = [[10769, 18229], [10811, 18206], [10837, 18195], [10846, 18218], [10793, 18242], [10777, 18249]];
  a.mass(bar, lo, top + 1.2, 0x55808f); a.mass([[10761, 18234], [10777, 18227], [10802, 18259], [10785, 18268]], lo, top + 1.2, 0x55808f);
  // Roof: a frame with four openings over the west end, lawns, a brick terrace and the white service block.
  const P = [[10762.5, 18234.5], [10768, 18231.5], [10791, 18263.5], [10785.5, 18266.5]]; pergola(a, P, top + 2.4, 3); columns(a, P, top, top + 2.4, .3, 0xd9dcdb);
  const deck = [[10771, 18231], [10837, 18198.5], [10843.5, 18215.5], [10780, 18244]];
  a.slab(part(deck, .1, .5, .35, .95), top + .1, 0xb0705a); a.slab(part(deck, .52, .92, .25, .95), top + .1, 0x6d8050); a.slab([[10783, 18246], [10791, 18243], [10799, 18258], [10791, 18262]], top + .1, 0x66794a);
  const block = part(deck, .22, .45, .06, .32); a.walls(block, e => e.quad(a.b, 0, e.len, a.up(top), a.up(top + 4), 0, 0xe4e5e3)); a.slab(block, top + 4, 0xeceded); a.mass(block, top, top + 4, 0xdfe1df, { wall: 10, open: true });
  machines(a, part(deck, .08, .2, .1, .3), top, 3); machines(a, part(deck, .55, .85, .05, .2), top, 5, { size: 1.8, h: 1.3 });
  // The lower part towards the gap: seven storeys, and two along the street front.
  const step = [[10811, 18206], [10837, 18195], [10834, 18190], [10809, 18201]], low = [[10770, 18222], [10769, 18229], [10811, 18206], [10809, 18201]];
  const t7 = office(a, step, { base, lobby: 5.4, floors: 5, h: H, back: .7, skin: clear, spec: BLUE, hex: 0xc9cecf, core: null }); pergola(a, offset(step, -.4), t7 + 2.2, 7, { w: .35, rim: .5 });
  office(a, low, { base, lobby: 4.6, floors: 1, h: 3.8, back: .7, skin: ribbons, spec: GREEN, hex: 0xc9cecf, core: null });
  return { h: high(a, R, top + 1.2) };
} };

export const east = { lot: [[10843, 18203], [10847, 18199], [10868, 18188], [10872, 18180], [10882, 18168], [10923, 18158], [10964, 18151], [10966, 18188], [10933, 18193], [10917, 18197], [10921, 18212], [10862, 18233], [10848, 18238], [10844, 18222], [10849, 18216]], build(a) {
  const B = [[10884, 18172], [10924, 18162], [10961, 18155], [10962, 18185], [10932, 18190], [10889, 18197]], C = [[10853, 18208.5], [10907, 18190.5], [10916, 18210], [10862, 18229]], base = 44.6, y0 = base + LOBBY, lo = groundSpan([...B, ...C])[0] - 2;
  const plain = (a, e, o) => { if (o.i === 2) ribbons(a, e, { ...o, ...GREEN, band: .5 }); else clear(a, e, o); };
  const top = office(a, B, { base, lobby: LOBBY, floors: F, h: H, back: 3, posts: 1e9, front: { lit: .3, bay: 3.8 }, skin: plain, spec: BLUE, hex: 0x6f7b80, soffit: 0x9aa3a6, core: null });
  columns(a, feet(B, [[0, .3], [0, .7], [1, .1], [1, .4], [1, .7], [2, .12], [2, .38], [2, .63], [2, .88], [3, .3], [3, .7], [4, .2], [4, .5], [4, .8]]), lo + 1, y0, .9, 0x9aa1a4);
  // North wall in front of the building: from the fourth storey to above the roof, its east edge slanting outward to the top.
  a.walls(B, (e, i) => {
    if (i > 1) return; const y1 = a.up(y0 + H), y2 = a.up(top + 2.2), [s1, s2] = i ? [e.len - 9, e.len - 2.4] : [e.len, e.len], o = .85, n = Math.round(s1 / 1.5);
    a.b.pushQuad(GLASS, e.p(0, y1, o), e.p(0, y2, o), e.p(s2, y2, o), e.p(s1, y1, o), 0x2a7199, e.p(1, 0, 1).map((v, k) => v - e.p(1, 0, 0)[k]));
    for (const [y, m] of [[y1, -1], [y2, 1]]) a.b.pushQuad(0, e.p(0, y, 0), e.p(0, y, o), e.p(m < 0 ? s1 : s2, y, o), e.p(m < 0 ? s1 : s2, y, 0), 0x54646c, [0, m, 0]);
    if (i) a.b.pushQuad(0, e.p(s1, y1, -.1), e.p(s2, y2, -.1), e.p(s2, y2, o), e.p(s1, y1, o), 0x54646c, [e.dx, 0, e.dz]);
    for (let f = 1; f <= F; f++) { const y = y1 + (f - 1) * H, s = s1 + (s2 - s1) * (y - y1) / (y2 - y1); if (f > 1) e.quad(a.b, 0, s, y - .05, y + .05, o + .03, 0x86a6b4); e.quad(a.b, 0, s, y, Math.min(y2, y + .95), o + .02, 0x215a7c, GLASS); for (let c = 0; c + 2 < s / 1.5 - 1; c++) if (a.rnd() < .07) { e.quad(a.b, c * 1.5 + .06, c * 1.5 + 2.94, y + 1, y + H - .1, o + .02, 0x3c6478, GLOW); c += 2; } }
    for (let c = 0; c <= n; c++) e.quad(c % 4 ? a.d : a.b, Math.max(.03, c * s1 / n) - .03, Math.max(.03, c * s1 / n) + .03, y1, y2, o + .05, 0x86a6b4);
  });
  const E = [[10949, 18157.6], [10962.6, 18154.8], [10963.6, 18185.4], [10951, 18187]]; pergola(a, E, top + 2.4, 9, { hex: 0xc9cdcd, w: .4 }); columns(a, part(E, .1, .9, .04, .96), top, top + 2.4, .3, 0xc9cdcd);
  const r = [[10888, 18174], [10948, 18160], [10949.5, 18185.5], [10892, 18194]], white = part(r, .32, .75, .42, .68);
  a.walls(white, e => e.quad(a.b, 0, e.len, a.up(top), a.up(top + 4), 0, 0xe4e5e3)); a.slab(white, top + 4, 0xeceded); a.mass(white, top, top + 4, 0xdfe1df, { wall: 10, open: true });
  machines(a, part(r, .12, .85, .1, .3), top, 9, { size: 2.4 }); a.slab(part(r, .3, .97, .74, .95), top + .1, 0xb0705a); a.slab(part(r, 0, .12, .1, .9), top + .1, 0x66794a);
  // Tower C.
  const tc = office(a, C, { base, lobby: LOBBY, floors: F, h: H, back: 2.4, posts: 1e9, front: { lit: .3, bay: 3.8 }, skin: clear, spec: { ...BLUE, glass: 0x37708a }, hex: 0xdfe2e0, soffit: 0xa9b0b2, core: null });
  columns(a, feet(C, [[0, .06], [0, .3], [0, .5], [1, .1], [1, .5], [1, .9], [2, .25], [2, .5], [2, .75], [3, .1], [3, .5], [3, .9]]), lo + 1, y0, .85, 0x9aa1a4);
  const wc = part(C, .42, .82, .04, .24); a.walls(wc, e => e.quad(a.b, 0, e.len, a.up(tc), a.up(tc + 3.6), 0, 0xe4e5e3)); a.slab(wc, tc + 3.6, 0xeceded); a.cap(wc, tc, tc + 3.6);
  machines(a, part(C, .06, .38, .08, .3), tc, 5); a.slab(part(C, .4, .96, .36, .92), tc + .1, 0xb0705a); a.slab(part(C, .05, .38, .4, .9), tc + .1, 0x66794a);
  const G = [[10904.5, 18191.5], [10913, 18188.6], [10920, 18208.6], [10913.5, 18211]]; pergola(a, G, tc + .5, 6, { w: .35, rim: .5 });
  // Two-storey halls between the towers, and the brick terrace over the car park ramp west of them.
  const mid = [[10850, 18202], [10870, 18192], [10876, 18182], [10884.5, 18174], [10888.5, 18196.5], [10853, 18208.4]], link = [[10840, 18203], [10849.6, 18202.6], [10861, 18229], [10848, 18234]];
  for (const [ring, y, floor] of [[mid, y0 - .4, 0x7f888b], [link, base + 5, 0xb0705a]]) {
    a.walls(ring, e => {
      shopfront(a, e, { low: lo, top: y + .3, bay: 3 });
      a.lip(e, y - .2, y + .3, -.01, .1);
    });
    a.slab(ring, y, floor);
  }
  for (const [r, y] of [[[mid[0], mid[1], mid[4], mid[5]], y0 - .4], [[mid[1], mid[3], mid[4]], y0 - .4], [link, base + 5]]) a.mass(r, lo, y + .3, 0x7f9196, { roof: y });
  return { h: high(a, B, top + 2.2) };
} };
