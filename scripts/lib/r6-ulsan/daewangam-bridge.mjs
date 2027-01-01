// Daewangam Park suspension footbridge, opened 2021 over the bay between two headlands.
// Sources: 303 m in one span without a middle support, between the Hatgaebi and Surubang shore paths:
// https://www.ktriptips.com/eng/tourspot/2990054 . Width 1.5 m and up to 42.55 m over the sea: public
// tour notes. The line joins the two headlands that lie 303 m apart in the terrain model; that line,
// the towers, cables, anchors, colours and the deck curve are estimated.
import { addBox, createLeveled, ribbon, slab, tube } from '../leveled-kit.mjs';
import { lerp, part, prism, range } from './shared.mjs';

export const SPAN = 303, ANGLE = Math.atan2(-185, 240), RISE = 8.2;
/** Deck height above the ground at the west tower, x metres along. */
export const deckY = x => .7 + RISE * x / SPAN - 5 * 4 * (x / SPAN) * (1 - x / SPAN);
const WHITE = 0xcfd3d4, CABLE = 0x7e878d, STEEL = 0x8f989d, DECK = 0x6f6a62, CONC = 0xb4b0a6, WOOD = 0x8a7257;
const TOP = 13.2, HALF = 1.9;                        // tower height over the deck, half cable spacing

function bridge(L) {
  const { b, d } = L, n = 60, xs = range(n + 1).map(i => i * SPAN / n);
  const cable = x => { const t = x / SPAN, y0 = deckY(0) + TOP, y1 = deckY(SPAN) + TOP; return lerp(y0, y1, t) - 4 * t * (1 - t) * (lerp(y0, y1, .5) - deckY(SPAN / 2) - 1.7); };
  for (let i = 0; i < n; i++) {
    const [p, q] = [xs[i], xs[i + 1]], [u, v] = [deckY(p), deckY(q)];
    b.pushQuad(0, [p, u, .75], [q, v, .75], [q, v, -.75], [p, u, -.75], i % 2 ? DECK : 0x746f67, [0, 1, 0]);
    b.pushQuad(0, [p, u - .16, .8], [q, v - .16, .8], [q, v - .16, -.8], [p, u - .16, -.8], 0x5b5f61, [0, -1, 0]);
    for (const s of [-1, 1]) b.pushQuad(0, [p, u - .16, s * .8], [q, v - .16, s * .8], [q, v + .08, s * .8], [p, u + .08, s * .8], STEEL, [0, 0, s]);
  }
  const line = (f, z, h, hex, k = b, pts = xs) => ribbon(k, pts.map(x => [x, f(x), typeof z === 'function' ? z(x) : z]), h, hex);
  for (const s of [-1, 1]) {
    tube(b, xs.filter((_, i) => i % 2 === 0).map(x => [x, cable(x), s * HALF]), .075, CABLE, { sides: 4 });
    line(x => deckY(x) + 1.25, s * .82, .09, WHITE);
    for (const h of [.35, .65, .95]) line(x => deckY(x) + h, s * .82, .035, STEEL, d);
    // Hangers lean from the cable to a cross beam wider than the deck.
    const m = 100;
    for (let i = 1; i < m; i++) {
      const x = i * SPAN / m, y = deckY(x), k = i % 2 ? d : b;
      ribbon(k, [[x, y - .1, s * 1.15], [x, cable(x), s * HALF]], .05, CABLE, { across: [1, 0, 0] });
      ribbon(d, [[x, y, s * .82], [x, y + 1.25, s * .82]], .06, WHITE, { across: [1, 0, 0] });
      ribbon(d, [[x, y - .2, 0], [x, y - .12, s * 1.2]], .12, STEEL, { across: [1, 0, 0] });
    }
    // Side stay cable, bowed outward against the wind.
    const bow = x => s * (1.2 + 5 * 4 * (x / SPAN) * (1 - x / SPAN) + 4 * Math.abs(1 - 2 * x / SPAN));
    const low = x => deckY(x) - .3 - 2.4 * Math.abs(1 - 2 * x / SPAN) ;
    line(low, bow, .09, CABLE, b, xs.filter((_, i) => i % 3 === 0));
    for (let i = 1; i < 24; i++) { const x = i * SPAN / 24; ribbon(d, [[x, deckY(x) - .15, s * .8], [x, low(x), bow(x)]], .04, CABLE, { across: [1, 0, 0] }); }
  }
  for (const [x, e] of [[0, -1], [SPAN, 1]]) {
    const y = deckY(x);
    // Portal tower: two tapered legs on a footing, three cross beams, saddles.
    prism(b, [[x - 1.7, -4.2], [x + 1.7, -4.2], [x + 1.7, 4.2], [x - 1.7, 4.2]], y - 9, y - .25, CONC);
    for (const s of [-1, 1]) {
      const leg = (q, k) => [[x - q, y + k, s * lerp(2.9, HALF, k / TOP) - q * .8], [x + q, y + k, s * lerp(2.9, HALF, k / TOP) - q * .8], [x + q, y + k, s * lerp(2.9, HALF, k / TOP) + q * .8], [x - q, y + k, s * lerp(2.9, HALF, k / TOP) + q * .8]];
      const [p, q] = [leg(.55, -.3), leg(.34, TOP)];
      for (let i = 0; i < 4; i++) b.pushQuad(0, p[i], p[(i + 1) % 4], q[(i + 1) % 4], q[i], i % 2 ? WHITE : 0xc3c8ca);
      addBox(b, x - .55, x + .55, y + TOP, y + TOP + .3, s * HALF - .4, s * HALF + .4, STEEL, 0, { bottom: true });
      addBox(d, x - .75, x + .75, y - .25, y - .05, s * 2.9 - .7, s * 2.9 + .7, STEEL);
      // Back stays to a concrete anchor on the headland.
      const g = e < 0 ? -.4 : deckY(SPAN) + 1.6, ax = x + e * 24;
      tube(b, [[x, y + TOP + .2, s * HALF], [ax, g + 1.3, s * 3.1]], .075, CABLE, { sides: 4 });
      addBox(b, ax - (e < 0 ? 3.2 : .2), ax + (e < 0 ? .2 : 3.2), g - 6, g + 1.7, s * 3.1 - 1.2, s * 3.1 + 1.2, CONC);
      ribbon(d, [[ax, g + 1.3, s * 3.1], [ax + e * .25, g + .9, s * 3.1]], .5, 0x5f676c, { across: [0, 0, 1] });
    }
    for (const k of [4.4, 8.6, TOP - .5]) { const w = lerp(2.9, HALF, k / TOP); addBox(b, x - .26, x + .26, y + k - .3, y + k + .3, -w, w, WHITE, 0, { bottom: true }); }
    for (const k of [4.7, 8.9]) for (const s of [-1, 1]) ribbon(d, [[x, y + k, s * lerp(2.9, HALF, k / TOP)], [x, y + k + 3.6, -s * lerp(2.9, HALF, (k + 3.6) / TOP)]], .14, WHITE);
    // Timber landing with rails and an information board.
    const xa = x + e * .1, xb = x + e * 11, lo = Math.min(xa, xb), hi = Math.max(xa, xb);
    addBox(b, lo, hi, y - 5, y, -2.3, 2.3, WOOD);
    for (let i = 1; i < 18; i++) ribbon(d, [[lo + i * .6, y + .012, -2.3], [lo + i * .6, y + .012, 2.3]], .05, 0x6f5b45, { across: [1, 0, 0] });
    for (const s of [-1, 1]) {
      for (const h of [.5, .85, 1.2]) ribbon(h > 1 ? b : d, [[lo, y + h, s * 2.2], [hi, y + h, s * 2.2]], h > 1 ? .1 : .05, WHITE);
      for (let i = 0; i <= 7; i++) ribbon(b, [[lerp(lo, hi, i / 7), y, s * 2.2], [lerp(lo, hi, i / 7), y + 1.2, s * 2.2]], .08, WHITE, { across: [1, 0, 0] });
      ribbon(b, [[x, y + .65, s * .85], [x, y + .65, s * 2.6]], 1.2, STEEL);
    }
    addBox(b, x + e * 8.9, x + e * 9, y + .8, y + 2, 1.2, 2.1, 0x35586b, 0, { bottom: true });
    addBox(b, x + e * 8.92, x + e * 8.98, y, y + .8, 1.6, 1.7, STEEL);
  }
}

export function build() {
  const L = createLeveled({ flat: true, seed: 66, matte: { rough: .6 } });
  part(L, bridge, ANGLE, 0, 0);
  return L;
}
