// Large offices at the west end of Geumto-ro.
// Ten X Tower, Geumto-ro 70: 14 storeys above ground, 4 below, 64,032 m2. Station J (lot G2): 9 to 15 above, 4 below, 114,675 m2. Daou Digital Square, Geumto-ro 69: 10 above, 7 below, 46,378 m2.
// PSK Campus: 10 above, 7 below, 41,627 m2. Daou and PSK stand on mapped outlines (OpenStreetMap, ODbL), the others on plans read from the official layout map.
// Ten X, Daou and PSK follow published photographs, Station J a rendering (looked at, not copied). Which sides carry the glass corners, which end of Station J
// is the tall one, storey heights and levels are estimated. The two small blocks have no picture of their own: walls and height are estimates.
import { offset, groundSpan } from '../../site.mjs';
import { office, ribbons, uprights, beds, roof } from '../west/parts.mjs';

const high = (ring, top) => top + 1.2 - groundSpan(ring)[1];
/** Low part shared by the towers of one lot. */
const podium = (a, rings, base, floors, spec) => { for (const r of rings) office(a, r, { base, floors, core: null, back: 1.4, ...spec }); };

export const tenx = { lot: [[9549, 17893], [9576, 17878], [9596, 17865], [9631, 17862], [9674, 17859], [9686, 17886], [9628, 17903], [9552, 17912]], build(a) {
  const west = [[9556.6, 17907.8], [9566, 17909.2], [9606, 17902.4], [9604, 17874.4], [9594.1, 17870.6], [9563.4, 17888.1], [9555, 17897]], east = [[9606, 17902.4], [9678.8, 17888.3], [9681.8, 17885.5], [9671.4, 17863.9], [9632.2, 17867.2], [9604, 17874.4]];
  podium(a, [west, east], 68.1, 3, { h: 4.6, lobby: 6, skin: uprights, spec: { bay: 1.75, post: .3, out: .5, group: 0, wall: 0xe8eae8, glass: 0x48626f }, hex: 0xdcdedc, roofing: { green: offset(west, -5) } });
  const y = 68.1 + 6 + 3 * 4.6, t = [[9609, 17899], [9675, 17886.4], [9668.4, 17867], [9632.4, 17870], [9607, 17876.8]];
  // White fins, one brown panelled strip a side, clear glass round the corners and a shadow gap above the low part.
  const fins = { bay: 1.75, post: .3, out: .5, group: 0, wall: 0xe8eae8, glass: 0x48626f }, c = 3.2;
  a.walls(offset(t, -1), e => e.quad(a.b, 0, e.len, a.up(y), a.up(y + 1.6), 0, 0x3c4a51));
  a.walls(t, (e, i) => {
    const y0 = y + 1.6, w = e.len - 2 * c;
    for (const s of [0, e.len - c]) ribbons(a, e, { s0: s, s1: s + c, y0, floors: 10, h: 4.04, band: .5, out: .06, wall: 0xaebbbd, glass: 0x5f7f88 });
    uprights(a, e, { s0: c, s1: e.len - c, y0, floors: 10, h: 4.04, ...fins });
    if (w > 12) { const s = c + w * .25; e.quad(a.b, s, s + 4, a.up(y0), a.up(y0 + 40.4), .3, 0x6d5f56); }
  });
  a.slab(t, y + 1.6, 0x9ba3a5, { down: true });
  const top = y + 42; roof(a, t, top, { hex: 0xdfe3e5, green: offset(t, -7), core: [[9624, 17878], [9626, 17890], [9640, 17887.6], [9638, 17875.6]] }); a.mass(t, y, top + 1.2, 0xb4bdc0, { open: true });
  beds(a, east, 1, 3.4); return { h: high(east, top) };
} };
export const stationJ = { lot: [[9537, 17807], [9651, 17792], [9663, 17796], [9665, 17822], [9636, 17834], [9583, 17837], [9538, 17833]], build(a) {
  const W = [[9541, 17811], [9601, 17804], [9603, 17827.5], [9582.2, 17832.4], [9543, 17830]], E = [[9601, 17804], [9650.7, 17797.2], [9658.3, 17799], [9660.1, 17819.5], [9635.3, 17829.3], [9603, 17827.5]];
  podium(a, [W, E], 70.1, 2, { h: 4.6, lobby: 5.6, skin: ribbons, spec: { band: .5, wall: 0x545d64, glass: 0x6d858e, lit: .4 }, hex: 0x6d757a, roofing: { floor: 0x9d8a70 } });
  // A tall glass slab over an open terrace storey, and two lower blocks in pale floor bands.
  const y = 70.1 + 5.6 + 9.2, slab = [[9543, 17813], [9592, 17807.4], [9594, 17827], [9582, 17829.6], [9545, 17828]], top = y + 4 + 11 * 4.15;
  a.walls(offset(slab, -3), e => ribbons(a, e, { y0: y, floors: 1, h: 4, band: .3, out: .1, wall: 0x545d64, glass: 0x6d858e, lit: .5 })); a.slab(slab, y + 4, 0x8f989c, { down: true });
  a.walls(slab, e => uprights(a, e, { y0: y + 4, floors: 11, h: 4.15, bay: 1.7, post: .12, out: .3, group: 0, wall: 0x9fb2bf, glass: 0x46657c }));
  roof(a, slab, top, { hex: 0x8fa3b0, h: 2.4, core: [[9556, 17814], [9557, 17824], [9580, 17822], [9579, 17811.6]] }); a.mass(slab, y, top + 2.4, 0x6f8798, { open: true });
  for (const r of [[[9604, 17806], [9625, 17803], [9627, 17826], [9606, 17825]], [[9634, 17801.6], [9655, 17799.4], [9657, 17818.4], [9636, 17826]]]) {
    a.walls(r, e => ribbons(a, e, { y0: y, floors: 6, h: 4.15, band: .9, out: .5, wall: 0xe3e5e4, glass: 0x5a7482, lit: .25 }));
    roof(a, offset(r, .4), y + 24.9, { hex: 0xe0e2e1, green: offset(r, -5) }); a.mass(r, y, y + 26.1, 0xaab6bb, { open: true });
  }
  beds(a, W, 0, 3.2); return { h: high(W, top + 1.2) };
} };
export const daou = { lot: [[9593, 17938], [9654, 17923], [9666, 17976], [9657, 17988], [9604, 17997]], build(a) {
  const R = [[9643.9, 17934.3], [9598.1, 17942.2], [9606.8, 17992.5], [9652.6, 17984.5]], wing = [[9643.9, 17934.3], [9651.5, 17927.3], [9658.5, 17968.7], [9650, 17970.1]], court = [[9637.9, 17949.1], [9607.9, 17954.4], [9612, 17977.8], [9642, 17972.6]];
  // A grey-green glass cube in slim mullions over two set-back storeys.
  const base = 70.2, top = base + 9.8 + 8 * 4.2;
  office(a, wing, { base, floors: 6, h: 4.2, back: .6, core: null, skin: ribbons, spec: { band: .35, out: .08, wall: 0x9fb0b2, glass: 0x6f8c90, bay: 3 }, hex: 0x9aabad });
  office(a, R, { base, lobby: 9.8, floors: 8, h: 4.2, back: 3, skin: uprights, core: null, spec: { bay: 1.5, post: .16, out: .4, group: 0, wall: 0xc3cecd, line: 0x6f8285, glass: 0x566f75 }, hex: 0xb9c5c5 });
  // The mapped plan shows a hall in the middle, drawn as a raised glass roof.
  a.walls(court, e => ribbons(a, e, { y0: top, floors: 1, h: 2.4, band: .3, out: .1, wall: 0xb9bec0, glass: 0x6d8b96 })); a.slab(court, top + 2.4, 0x7f9ca6);
  a.cap(court, top, top + 2.4);
  beds(a, R, 1, 3.2); return { h: high(R, top) };
} };
export const psk = { lot: [[9521, 17972], [9537, 17947], [9588, 17939], [9595, 17990], [9525, 18000]], build(a) {
  const R = [[9526.5, 17973.4], [9529.7, 17994.9], [9589.9, 17985.8], [9583.8, 17945.2], [9540.1, 17951.8]], H = 4.4;
  // White fins over blue glass, a louvred crown, and clear glass that steps up towards the north-west corner.
  const skin = (a, e, { y0, floors, i }) => {
    const fins = { h: H, bay: 1.5, post: .22, out: .55, group: 0, wall: 0xf0f2f0, glass: 0x3f6f97, line: 0x5d84a3 }, clear = { h: H, band: .5, out: .7, wall: 0xdfe5e4, glass: 0x7da0ab, bay: 2.6, lit: .3 };
    const step = i === 3 ? [.42, .42, .62, .5] : i === 4 ? [1, 1, 1, 1] : [0, 0, 0, 0];
    step.forEach((t, f) => { const cut = i === 3 ? e.len * (1 - t) : e.len * t, y = y0 + f * H; if (i === 3) { uprights(a, e, { ...fins, s1: cut, y0: y, floors: 1 }); ribbons(a, e, { ...clear, s0: cut, y0: y, floors: 1 }); } else if (t) ribbons(a, e, { ...clear, y0: y, floors: 1 }); });
    const from = i === 3 || i === 4 ? 4 : 0, n = floors - from; uprights(a, e, { ...fins, y0: y0 + from * H, floors: n });
    for (let k = 0; k < 4; k++) e.quad(a.b, 0, e.len, a.up(y0 + floors * H - 3.4 + k * .9), a.up(y0 + floors * H - 3 + k * .9), .57, 0xe7eae8);
  };
  const top = office(a, R, { base: 68.4, floors: 9, h: H, lobby: 6, skin, hex: 0xe6e9e7, core: null, roofing: { core: [[9541.4, 17966], [9543, 17977.3], [9571.6, 17973.1], [9570, 17961.8]] } });
  beds(a, R, 3, 3.2); return { h: high(R, top) };
} };
const small = (ring, spec) => ({ lot: offset(ring, 5), build(a) { const top = office(a, ring, spec); beds(a, ring, 0, 3.2); return { h: high(ring, top) }; } });
export const side1 = small([[9672.5, 17922.2], [9686.5, 17945.5], [9712.3, 17934.8], [9704.5, 17914]], { floors: 9, h: 4.1, skin: ribbons, spec: { band: .6, out: 1.1, wall: 0xf0f1ef, glass: 0x57717f, lit: .25 }, hex: 0xe9ebe9 });
export const side2 = small([[9726.8, 17915.6], [9737.7, 17928.8], [9765.7, 17916.6], [9757.9, 17899], [9724.5, 17907.7]], { floors: 8, h: 4.1, skin: ribbons, spec: { band: .6, out: 1.1, wall: 0xf0f1ef, glass: 0x57717f, lit: .25 }, hex: 0xe9ebe9 });
