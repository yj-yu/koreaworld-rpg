// Machang Bridge (2008), 170 + 400 + 170 m cable stayed bridge with two concrete H pylons.
// https://www.afgc.asso.fr/app/uploads/2009/12/22-Pont-de-Masan.pdf: pylon 164 m over the sea, outer face tapered over the
// top 50 m, cross beams 6.5 m deep, three steel struts of 2.2 m 18 m apart, 120 stays, 12.45 m between anchors, side
// girders 2.15 m deep. Forms and colours from photographs on tong.visitkorea.or.kr (looked at only).
// Estimated: leg widths, pile cap, stay heights. The road is drawn 26 m wide, so the pylon stands 5 m wider than the real one.
import { RECIPES, hull, frame, loft, rect, cut, block, crossBeam, sweep, cable, shade } from './kit.mjs';

const CONC = 0xc6c7c0, CAP = 0xb4b2a8, RUST = 0xb8683c, STEEL = 0xd8dad8, STAY = 0xdcdedd, UNDER = 0xb5b2a9;
const PYLON = 200, END = 370, TOP = 164, IN = 14.9, WIDE = 13.95;

function build(L, sign) {
  const F = frame('machang', sign * PYLON), P = F.post(sign * PYLON), { b, d } = L, yd = F.deck(sign * PYLON);
  loft(b, P, [{ y: -8, pts: cut(0, 0, 12, 27, 5) }, { y: 4.4, pts: cut(0, 0, 12, 27, 5) }], CAP, { top: true });
  loft(b, P, [{ y: 4.4, pts: cut(0, 0, 9, 24, 4) }, { y: 6.2, pts: cut(0, 0, 9, 24, 4) }], CONC, { top: true });
  // fender piles round the cap
  const ring = cut(0, 0, 12.35, 27.35, 5.1);
  ring.forEach((p, i) => { const q = ring[(i + 1) % 8], len = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(len / 2.4); for (let k = 0; k < n; k++) { const t = (k + .5) / n; block(d, P, p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, .4, .4, -1, 3.4, 0x3a3b3b, { top: true }); } });
  const out = y => y > TOP - 50 ? 5.6 - 1.5 * (y - TOP + 50) / 50 : y < 30 ? 5.6 + 1.5 * (30 - y) / 24 : 5.6;
  const long = y => y > TOP - 50 ? 3.1 : 3.1 + .9 * (TOP - 50 - y) / 108;
  const Y = [6.2, 18, 30, 46, 62, 78, 96, TOP - 50, 126, 139, 152, TOP];
  for (const m of [-1, 1]) {
    const leg = (y, g = 0) => ({ y, pts: cut(0, m * (IN + out(y) / 2), long(y) + g, out(y) / 2 + g, .7) });
    loft(b, P, Y.map(y => leg(y)), [CONC, shade(CONC, .965)], { top: true });
    for (let y = 10; y < TOP; y += 4) loft(d, P, [leg(y, .02), leg(y + .1, .02)], shade(CONC, .82));
    block(d, P, 0, m * (IN + out(TOP) / 2), .1, .1, TOP, TOP + 3, STEEL);
    block(d, P, 0, m * (IN + out(TOP) / 2), 1.6, 1.4, TOP, TOP + .25, CAP);
  }
  // two hollow beams: one low between the legs, one under the deck with haunches
  crossBeam(b, P, -IN - .2, IN + .2, 2.6, 6.2, 12.7, CONC);
  const y1 = yd - 2.6;
  crossBeam(b, P, -IN - .2, IN + .2, 2.5, y1 - 6.5, y1, CONC);
  for (const m of [-1, 1]) loft(b, (l, s, y) => P(l, s, y), [{ y: y1 - 12.5, pts: rect(0, m * (IN + .3), 2.4, .4) }, { y: y1 - 6.4, pts: rect(0, m * (IN - 2.4), 2.4, 3) }], CONC);
  for (const k of [0, 1, 2]) cable(b, [P(0, -IN - .3, TOP - 9 - 18 * k), P(0, IN + .3, TOP - 9 - 18 * k)], 1.1, STEEL, 8);
  // deck: side girders, floor and shoulders beyond the drawn lanes
  const [lo, hi] = sign < 0 ? [-END, 0] : [0, END];
  sweep(b, F, lo, hi, [[12.9, -.05, 0x97958e], [WIDE, -.05, RUST], [WIDE, -2.35, shade(RUST, .7)], [WIDE - .7, -2.35, UNDER], [0, -2.35]], RUST, { step: 28 });
  for (let x = lo + 6.2; x < hi; x += 12.45) { const Q = F.post(x), y = F.deck(x); block(d, Q, 0, 0, .25, WIDE - .8, y - 2.6, y - 2.34, shade(UNDER, .8), { bottom: true }); }
  sweep(b, F, sign < 0 ? -END - .6 : END - 1.6, sign < 0 ? -END + 1.6 : END + .6, [[0, -2, UNDER], [WIDE, -2, UNDER], [WIDE, -3.6, UNDER], [0, -3.6]], UNDER);
  // pier under the end of the stayed part
  const E = F.post(sign * END), ye = F.deck(sign * END) - 3.6;
  for (const m of [-1, 1]) loft(b, E, [{ y: -8, pts: cut(0, m * 8.6, 2.6, 2.4, .6) }, { y: ye - 3, pts: cut(0, m * 8.6, 1.9, 2.1, .6) }], CONC);
  block(b, E, 0, 0, 2.3, 12, ye - 3, ye, CONC);
  // 15 stays a plane, fanned over the top 46 m
  for (const m of [-1, 1]) for (const s of [-1, 1]) for (let i = 1; i <= 15; i++) {
    const a = s * sign < 0 ? PYLON - 12.45 * i - 6 : PYLON + 11 * i + 4, x = sign * a, ya = TOP - 50.5 + 46 * i / 15;
    cable(b, [P(s * (long(ya) - .1), m * (IN + 1.1), ya), F.at(x, m * (WIDE - .2), F.deck(x) - .3)], .13, STAY);
    block(d, F.post(x), 0, m * (WIDE - .2), .5, .35, F.deck(x) - .2, F.deck(x) + .45, RUST);
  }
}
const coll = sign => { const F = frame('machang', sign * PYLON), D = sign * PYLON; return [hull(F, D, cut(0, 0, 12, 27, 5), 6), ...[-1, 1].map(m => hull(F, D, rect(0, m * (IN + 2.8), 3.4, 2.8), 164)), hull(F, sign * END, rect(0, 0, 2.6, 11), 60)]; };
RECIPES['machang-bridge-west'] = { coll: coll(-1), build: L => build(L, -1), at: ['machang', -PYLON] };
RECIPES['machang-bridge-east'] = { coll: coll(1), build: L => build(L, 1), at: ['machang', PYLON] };
