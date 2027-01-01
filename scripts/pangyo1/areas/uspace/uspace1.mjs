// Uspace 1, two office buildings of 12 storeys over a shopping street of 2 and 3 storeys. Mapped outlines, heights and storeys (OpenStreetMap, ODbL).
// Silver frames round grey blue glass after an earlier wall note from a photograph. The rhythm of the frames, the shop fronts, storey heights and levels are estimated.
import { offset, groundSpan, along } from '../../site.mjs';
import { lattice, shopfront, planter, prism } from '../../../lib/district/facades.mjs';
import { office, ribbons, roof } from '../../../lib/district/offices.mjs';

const SILVER = 0xb0b5b7, FRAME = { bay: 3.1, post: .5, band: .95, out: .1, depth: .38, wall: SILVER, glass: 0x4a6072, lit: .14, major: 4, wide: .85 };
const H = 4.2;
// Building A: a slab that follows the slanting street and turns east along the south side.
const A1 = [[11319, 18366.2], [11353.1, 18366.3], [11378.1, 18432.1], [11418.1, 18432.1], [11418.1, 18466.6], [11362, 18466], [11356.9, 18472.4]];
const STAIR = [[11418.1, 18443.9], [11422.6, 18443.8], [11429.8, 18466.8], [11418.1, 18466.6]];
const NOSE = [[11313.7, 18351.3], [11333.6, 18351.3], [11341, 18359.5], [11344.3, 18366.2], [11319, 18366.2]];
const COURT = [[11365.9, 18400.9], [11391, 18401], [11399.8, 18407.3], [11399.7, 18432.1], [11378.1, 18432.1]];
// Building B and the low block between the two.
const B1 = [[11394.1, 18330.4], [11431.2, 18330.5], [11430.9, 18387.6], [11393.8, 18389.9]];
const LINK = [[11394.1, 18334], [11394, 18359.6], [11361.2, 18370], [11361.9, 18351.4], [11381.5, 18339.3]];

/** Low block of shops: a glass street storey and ribbon windows above, planting on the roof. */
function shops(a, ring, floors, skip = []) {
  const [lo, hi] = groundSpan(ring), y0 = hi + 4.6, top = y0 + (floors - 1) * 3.8;
  a.walls(ring, (e, i) => {
    if (skip.includes(i) || e.len < 1) return;
    shopfront(a, e, { low: lo - 2, top: y0, bay: 3, lit: .75, o: -.3 });
    ribbons(a, e, { y0, floors: floors - 1, h: 3.8, band: 1, out: .2, wall: 0xc4c6c4, glass: 0x4c6470, lit: .35 });
  });
  roof(a, offset(ring, .1), top, { hex: 0xc4c6c4, h: 1.1, core: null, green: offset(ring, -3) });
  return top;
}
export const A = {
  lot: [[11311, 18348], [11335, 18348.5], [11347, 18362.5], [11355.5, 18363], [11369, 18398], [11392, 18398], [11402.5, 18406], [11402.5, 18429], [11421, 18429], [11425, 18441], [11433.5, 18469.5], [11364, 18469.5], [11356, 18476.5]],
  build(a) {
    const base = groundSpan(A1)[1] + .15, top = office(a, A1, { base, floors: 11, h: H, back: 1.6, skin: lattice, spec: FRAME, hex: 0x9aa0a3, solid: false, posts: 9.3, core: null, front: { lit: .7 }, roofing: { hex: SILVER } });
    for (const c of [[[11339, 18382], [11350, 18382], [11362, 18413], [11351, 18413]], [[11382, 18443], [11408, 18443], [11408, 18456], [11382, 18456]]]) { prism(a, c, top, top + 4.2, 0xa3a7a8, { roof: 0x8f918e }); a.mass(c, top, top + 4.2, 0xa3a7a8, { box: false, open: true }); }
    const lo = groundSpan(A1)[0] - 2;
    a.mass([[11319, 18366.2], [11353.1, 18366.3], [11378.1, 18432.1], [11380, 18466], [11354.6, 18466]], lo, top + 1.2, 0x7f8c95);
    a.mass([[11354.6, 18466], [11362, 18466], [11356.9, 18472.4]], lo, top + 1.2, 0x7f8c95, { box: false });
    a.mass([[11378.1, 18432.1], [11418.1, 18432.1], [11418.1, 18466.6], [11380, 18466]], lo, top + 1.2, 0x7f8c95);
    // Stair and lift tower at the east end, two storeys lower.
    const s = base + 40; a.walls(STAIR, (e, i) => { if (i === 3) return; e.quad(a.b, 0, e.len, a.up(lo), a.up(s), 0, 0xa7acae); if (i) for (let y = base + 5; y < s - 3; y += H) e.quad(a.b, 3, e.len - 3, a.up(y), a.up(y) + 2, .03, 0x43586a, 1); for (let y = base + 5; y < s; y += H) e.quad(a.d, 0, e.len, a.up(y), a.up(y) + .06, .03, 0x84898b); });
    roof(a, STAIR, s, { hex: 0xa7acae, core: null }); a.mass(STAIR, lo, s + 1.2, 0xa7acae);
    a.mass(NOSE, groundSpan(NOSE)[0] - 2, shops(a, NOSE, 3, [3]) + 1.1, 0xb4b6b4); a.mass(COURT, groundSpan(COURT)[0] - 2, shops(a, COURT, 2, [3, 4]) + 1.1, 0xb4b6b4);
    for (const [t, u] of [[.12, .3], [.42, .6], [.7, .88]]) { const p = along(A1[6], A1[0], t, 4), q = along(A1[6], A1[0], u, 4); planter(a, p, q, Math.max(a.ground(...p), a.ground(...q)) + .02); }
    return { h: top + 1.2 - base };
  },
};
export const B = {
  lot: [[11391.5, 18327], [11434.5, 18327], [11434, 18391], [11412, 18391.5], [11391, 18393.5], [11391, 18363.5], [11382, 18366], [11358, 18374.5], [11358.5, 18349.5], [11380, 18336]],
  build(a) {
    const [lo, base] = groundSpan(B1), top = office(a, B1, { base: base + .15, floors: 11, h: 4.05, back: 1.6, skin: lattice, spec: FRAME, hex: 0x9aa0a3, posts: 9.3, core: [.45, .5], front: { lit: .7 }, roofing: { hex: SILVER }, solid: false });
    a.mass(B1, lo - 2, top + 1.2, 0x7f8c95); a.mass(LINK, groundSpan(LINK)[0] - 2, shops(a, LINK, 3, [0]) + 1.1, 0xb4b6b4);
    return { h: top + 1.2 - base };
  },
};
