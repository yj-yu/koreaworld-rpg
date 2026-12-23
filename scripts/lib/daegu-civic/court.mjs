// Daegu High and District Court, Beomeo-dong: a long white office bar with green flat roofs and dense window rows,
// a wing at each end around the car park and a lower east block. Outline, roofs and window grid read on an aerial view
// (roofs lean 0.12 m west and 0.37 m north per metre of height there); floors, porch and joints are estimated.
import { createLeveled, addStrut, lathe, slab, walls } from '../leveled-kit.mjs';
import { curtain, steps } from '../daegu/shapes.mjs';
import { frame, hash, pane, GLOW } from './kit.mjs';

// x0, x1, z0, z1, floors, roof colour (0 green, 1 grey, 2 terrace).
const PART = { west: [-51.5, -33.4, -12.8, 44, 5, 1], bar: [-33.4, -6.8, -12.8, 4.2, 5, 0], mid: [-6.8, 24.4, -13.7, 4.2, 5.25, 0], east: [24.4, 44.2, -12.8, 4.2, 5, 0], north: [29.1, 54.7, -40.6, -12.8, 5, 0], link: [44.2, 62.8, -6.9, 4.7, 3.5, 1], side: [62.8, 78.3, -42.7, 4.7, 3.5, 2] };

export function build() {
  const L = createLeveled({ seed: 31, flat: true, emissive: [1, .88, .66] }), { b, d } = L;
  const C = { wall: 0xd6d3ca, pier: 0xe0ddd5, band: 0xb3aa9b, base: 0x928b80, baseD: 0x7c766c, joint: 0xa9a192, glass: 0x4a5d68, sash: 0xb9bdbb, dark: 0x4b5357, green: 0x3d8566, roof: 0x92938b, terr: 0x9a7660, gran: 0xb9b3a8, annex: 0xc4b9a8, annexD: 0x9c9182, steel: 0xaeb4b5 };
  const Y0 = .6, FH = 3.8;
  const face = (e, y0, floors, fh, seed, { bay = 4, s0 = 0, s1 = e.len, pier = true, wall = C.wall, foot = -10, from = 0, fine = true, sill = 1.05 } = {}) => {
    const n = Math.max(1, Math.round((s1 - s0) / bay)), w = (s1 - s0) / n, top = y0 + floors * fh;
    if (foot < y0) { e.quad(b, s0, s1, foot, y0, .14, C.base); b.pushQuad(0, e.p(s0, y0, .14), e.p(s1, y0, .14), e.p(s1, y0, 0), e.p(s0, y0, 0), C.band, [0, 1, 0]); if (fine) for (let y = y0 - 1; y > y0 - 6; y -= 1) e.quad(d, s0, s1, y, y + .05, .152, C.baseD); }
    e.quad(b, s0, s1, y0, top, 0, wall);
    for (let f = from; f < floors; f++) { const y = y0 + f * fh; if (fine) e.quad(d, s0, s1, y - .06, y + .1, .04, C.band);
      for (let i = 0; i < n; i++) { const a = s0 + i * w, lit = hash(seed, i, f) < .13; pane(L, e, a + .5, a + w - .5, y + sill, y + fh - .55, { lit, trim: 0, sill: null, cols: fine ? 2 : 1, rows: 1, sash: C.sash, glass: hash(seed, i, f + 9) < .25 ? 0x74858c : C.glass }); if (fine) { e.quad(d, a + .5, a + w - .5, y + sill - .12, y + sill, .1, C.band); e.quad(d, a + .5, a + w - .5, y + fh - 1.2, y + fh - 1.15, .06, C.sash); }
        if (fine && hash(seed, i, f + 3) < .14) { e.bar(d, a + .8, a + 1.6, y + .2, y + .8, .02, .4, 0xc6c8c3); } } }
    if (pier) for (let i = 0; i <= n; i++) { const s = s0 + i * w, h = .26; e.quad(b, s - h, s + h, y0, top, .5, C.pier); for (const k of [-h, h]) b.pushQuad(0, e.p(s + k, y0, 0), e.p(s + k, top, 0), e.p(s + k, top, .5), e.p(s + k, y0, .5), C.pier, [e.dx * Math.sign(k), 0, e.dz * Math.sign(k)]); }
  };
  const crown = (e, y, up = 1.1, o = .75) => { e.bar(b, -.2, e.len + .2, y - .35, y + up, 0, o, C.pier); e.quad(d, 0, e.len, y + .1, y + .18, o + .01, C.joint); };
  const F = frame([1, 0]), box = (B, x0, x1, y0, y1, z0, z1, hex, k = 0, no = 'b') => F.box(B, x0, x1, y0, y1, z0, z1, hex, k, no);
  // Which sides stand free: n, e, s, w; the rest touch the neighbour part and only show above its roof.
  const OPEN = { west: 'nsw', bar: 'ns', mid: 'ns', east: 'ns', north: 'new', link: 'ns', side: 'nesw' }, inner = { west: 'e' };
  Object.entries(PART).forEach(([id, [x0, x1, z0, z1, fl, roof]], q) => {
    const top = Y0 + fl * FH, ring = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    walls(ring, (e, i) => { const out = e.p(0, 0, 1).map((v, k) => v - e.p(0, 0, 0)[k]), k = out[2] < -.5 ? 'n' : out[2] > .5 ? 's' : out[0] > .5 ? 'e' : 'w', n = Math.floor(fl);
      if (OPEN[id].includes(k) || inner[id] === k) { face(e, Y0, n, FH, q * 10 + i, { bay: e.len > 40 ? 3.6 : 3.3, pier: k === 's' || k === 'w' || k === 'e', fine: k !== 'w' || id === 'west', sill: 1.1 }); if (fl > n) e.quad(b, 0, e.len, Y0 + n * FH, top, 0, C.wall); }
      else e.quad(b, 0, e.len, id === 'north' || id === 'bar' || id === 'east' ? top - 1 : Y0 - 10, top, 0, C.wall);
      crown(e, top, 1, .3); });
    slab(b, ring, top + .4, [C.green, C.roof, C.terr][roof]); });
  const TOP = Y0 + 5 * FH;
  // Stair heads and plant rooms where the roof shows them.
  for (const [x0, x1, z0, z1, y, h] of [[37, 44.6, -13.8, -9, TOP, 3], [17, 19.5, -11.5, -8.5, TOP + .9, 2.4], [-49, -44, -10, -4, TOP, 3], [-47, -41, 32, 40, TOP, 3], [45, 48, -5.5, -.5, Y0 + 3.5 * FH, 2.6], [64, 77.2, -41.8, -34.5, Y0 + 3.5 * FH, 3.4]]) { box(b, x0, x1, y, y + h, z0, z1, C.wall); box(b, x0 - .25, x1 + .25, y + h, y + h + .25, z0 - .25, z1 + .25, C.band, 0, ''); }
  for (const z of [-28, -20, -12]) { box(b, 65, 68.5, Y0 + 3.5 * FH, Y0 + 3.5 * FH + .9, z, z + 3, 0x5d7a52); }
  // Entrance porch toward the car park: six square columns, a thick slab, glass doors, low steps.
  { const e = F.E([24.4, -13.7], [-6.8, -13.7], -1), ok = e.p(0, 0, 1)[2] < -13.7 ? e : F.E([24.4, -13.7], [-6.8, -13.7], 1), a = 7, c = 24.2, D = 5.5, H = Y0 + 4.6;
    curtain(L, ok, { s0: a, s1: c, y0: Y0 + .1, y1: H, bay: 2.15, rows: 2, glass: 0x4f6672, frame: C.sash, o: .1, lit: (k, r) => r === 0, glow: 0xdcc793 });
    ok.bar(b, a - .5, c + .5, -5, Y0, .1, D + 1, C.gran); ok.bar(b, a - 1, c + 1, H, H + 1.3, .1, D + .8, C.pier);
    for (let k = 0; k < 6; k++) { const s = a + .4 + (c - a - .8) * k / 5; ok.bar(b, s - .4, s + .4, Y0, H, D - .4, D + .4, C.pier); if (k < 5) { const t = s + 1.64; b.pushQuad(GLOW, ok.p(t - .5, H - .06, 2.6), ok.p(t + .5, H - .06, 2.6), ok.p(t + .5, H - .06, 3.4), ok.p(t - .5, H - .06, 3.4), 0xffe9c6, [0, -1, 0]); } }
    steps(b, ok, a, c, Y0 - .01, 10, { rise: .16, run: .36, hex: 0xbdb7ac, o: D + 1 }); }
  // Flag poles without flags and yard lamps.
  for (let k = 0; k < 3; k++) { const x = -4 + k * 1.8; box(b, x - .3, x + .3, -4, .5, -28.3, -27.7, C.gran); addStrut(b, [x, .5, -28], [x, 12 + (k === 1 ? 1 : 0), -28], .07, C.steel); lathe(d, x, -28, [[.02, 12 + (k === 1)], [.12, 12.12 + (k === 1)], [.02, 12.25 + (k === 1)]], 0xb79a55, { sides: 6 }); }
  for (const [x, z, y] of [[-22, -26, -.8], [22, -30, -.6], [-20, 16, 2]]) { addStrut(b, [x, y - 4, z], [x, y + 4.4, z], .07, C.dark); lathe(b, x, z, [[.06, y + 4.4], [.3, y + 4.55], [.3, y + 4.9], [.06, y + 5.1]], 0xffe9c6, { sides: 8, bucket: GLOW }); }
  L.coll = Object.values(PART).map(([x0, x1, z0, z1, f]) => ({ pts: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], h: +(Y0 + f * FH + 1).toFixed(1) }));
  L.plat = [{ pts: [[-.3, -20.2], [17.9, -20.2], [17.9, -13.7], [-.3, -13.7]], h: Y0 }];
  L.site = [[-53, -15], [-2, -15.5], [-2, -24.5], [19, -24.5], [19, -15.5], [27.5, -15.5], [27.5, -42.5], [61, -42.5], [61, -44.5], [80, -44.5], [80, 6.5], [-31.5, 6.5], [-31.5, 46], [-53, 46]];
  return L;
}
