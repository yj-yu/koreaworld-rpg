// Geoga Bridge, the part with three pylons (2010): 108 + 230 + 230 + 108 m, pylons 103 m high.
// https://www.roadsbridges.com/bridges/article/10584973/: spans, pylon height, curved legs that taper in towards the caisson,
// outer steel girders 2 m deep. Deck 20.5 m wide: https://knnews.co.kr/news/articleView.php?idxno=930250.
// Forms and colours from photographs on tong.visitkorea.or.kr (looked at only). Estimated: leg sizes, beam levels, stay count.
import { RECIPES, hull, frame, loft, rect, cut, block, crossBeam, sweep, cable, shade } from './kit.mjs';

const CONC = 0xd2c5a6, CAP = 0xc9c3b2, STEEL = 0x8b9ba6, STAY = 0xe0e0dc, UNDER = 0xb5b2a9;
const END = 338, TOP = 103, WIDE = 10.6;

function pylon({ b, d }, F, d0) {
  const P = F.post(d0), yd = F.deck(d0), knee = yd - 3.2;
  loft(b, P, [{ y: -8, pts: cut(0, 0, 9, 14.5, 2.5) }, { y: 3.2, pts: cut(0, 0, 9, 14.5, 2.5) }], CAP, { top: true });
  // centre line of a leg: out to the deck, then in on a curve that ends upright
  const mid = y => y < knee ? 5.6 + 7.9 * (y - 3.2) / (knee - 3.2) : 4.7 + 8.8 * (1 - (y - knee) / (TOP - knee)) ** 1.45;
  const half = y => y < knee ? 2.05 : 2.05 - .45 * (y - knee) / (TOP - knee), long = y => y < knee ? 3.4 - .5 * (y - 3.2) / knee : 2.9 - .5 * (y - knee) / (TOP - knee);
  const Y = [3.2, 14, 25, knee, knee + 8, knee + 17, knee + 27, knee + 38, knee + 49, TOP];
  for (const m of [-1, 1]) {
    const leg = (y, g = 0) => ({ y, pts: cut(0, m * mid(y), long(y) + g, half(y) + g, .55) });
    loft(b, P, Y.map(y => leg(y)), [CONC, shade(CONC, .965)], { top: true });
    loft(b, P, [{ y: TOP, pts: rect(0, m * mid(TOP), 1.5, .9) }, { y: TOP + 1.3, pts: rect(0, m * mid(TOP), 1, .6) }], 0xe4e4e0, { top: true });
    for (let y = 7; y < TOP - 2; y += 4) loft(d, P, [leg(y, .02), leg(y + .1, .02)], shade(CONC, .8));
  }
  crossBeam(b, P, -mid(knee) + .5, mid(knee) - .5, 2.3, knee - 3, knee + .2, CONC);
  crossBeam(b, P, -mid(85) + .5, mid(85) - .5, 2, 82.5, 87.5, CONC);
  return { P, mid, long };
}
function build(L, pylons, lo, hi) {
  const F = frame('geoga', pylons[0]), { b, d } = L;
  for (const d0 of pylons) {
    const { P, mid, long } = pylon(L, F, d0);
    for (const m of [-1, 1]) for (const s of [-1, 1]) for (let i = 1; i <= 9; i++) {
      const x = d0 + s * (6 + 11.2 * i), ya = 52 + 45 * i / 9, y = F.deck(x);
      cable(b, [P(s * (long(ya) - .1), m * mid(ya), ya), F.at(x, m * (WIDE - .25), y - .2)], .11, STAY);
      block(d, F.post(x), 0, m * (WIDE - .25), .45, .3, y - .1, y + .5, STEEL);
    }
  }
  // the map gives one carriageway of 13.6 m, the real deck is wider: shoulders carry the stays
  sweep(b, F, lo, hi, [[6.7, -.05, 0x8d8b85], [WIDE - .5, -.05, 0xb9b6ac], [WIDE - .5, .3, 0xb9b6ac], [WIDE, .3, 0xb9b6ac], [WIDE, -.35, STEEL], [WIDE, -2.25, shade(STEEL, .7)], [WIDE - .6, -2.25, UNDER], [0, -2.25]], STEEL, { step: 28 });
  for (let x = lo + 4; x < hi; x += 12) { const y = F.deck(x); block(d, F.post(x), 0, 0, .2, WIDE - .7, y - 2.5, y - 2.24, shade(UNDER, .8), { bottom: true }); }
  for (const k of [.75, 1.15]) sweep(d, F, lo, hi, [[WIDE - .2, k, 0xc4c8ca], [WIDE - .2, k - .08, 0xc4c8ca]], 0xc4c8ca, { step: 40 });
  for (const e of [lo, hi]) if (Math.abs(e) === END) {
    // end pier and the face that closes the wider deck
    const E = F.post(e), y = F.deck(e);
    block(b, E, 0, 0, .3, WIDE, y - 3.8, y - .06, shade(CONC, .9));
    loft(b, E, [{ y: -8, pts: rect(0, 0, 4.2, 8) }, { y: 3, pts: rect(0, 0, 4.2, 8) }], CAP, { top: true });
    loft(b, E, [{ y: 3, pts: cut(0, 0, 1.9, 5, .5) }, { y: y - 5.6, pts: cut(0, 0, 1.7, 5, .5) }, { y: y - 3.8, pts: cut(0, 0, 1.9, 8.6, .5) }], CONC, { top: true });
  }
}
const coll = pylons => { const F = frame('geoga', pylons[0]); return pylons.flatMap(D => [hull(F, D, cut(0, 0, 9, 14.5, 2.5), 3.2),
  ...[-1, 1].flatMap(m => [[7.5, 3.2, 14], [11, 14, 28], [13.2, 28, 50], [10.2, 50, 66], [6.6, 66, 103]].map(([s, y0, y1]) => hull(F, D, rect(0, m * s, 2.9, 1.9), y1, y0)))]); };
RECIPES['geoga-bridge-west'] = { coll: coll([-230, 0]), build: L => build(L, [-230, 0], -END, 115), at: ['geoga', -230] };
RECIPES['geoga-bridge-east'] = { coll: coll([230]), build: L => build(L, [230], 115, END), at: ['geoga', 230] };
