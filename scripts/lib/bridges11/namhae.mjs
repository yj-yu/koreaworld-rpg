// Namhae Bridge (1973), 128 + 404 + 128 m suspension bridge with orange steel towers 60.7 m high.
// Spans, tower height: https://encykorea.aks.ac.kr/Article/E0012279. Forms and colours from a photograph on
// tong.visitkorea.or.kr (looked at only). Estimated: pier tops, sag, widths of the parts, hanger spacing.
import { RECIPES, hull, frame, loft, rect, cut, block, crossBeam, sweep, cable, rope, shade } from './kit.mjs';

const ORANGE = 0xd9632f, DARK = 0xb04a22, CONC = 0xb9b4a6, WET = 0x6f5f4e, ROPE = 0xa9a69c;
const TOWER = 202, END = 328, PIER = 7.3, TOP = PIER + 60.7, SIDE = 6.5;

function build(L, sign) {
  const F = frame('namhae', sign * TOWER), P = F.post(sign * TOWER), { b, d } = L, yd = F.deck(sign * TOWER);
  // pier: a dark tidal block with a paler cap
  loft(b, P, [{ y: -6, pts: cut(0, 0, 6.6, 13.4, .8) }, { y: 3.6, pts: cut(0, 0, 6.6, 13.4, .8) }], WET, { top: true });
  loft(b, P, [{ y: 3.6, pts: cut(0, 0, 5.4, 11.9, .6) }, { y: PIER, pts: cut(0, 0, 5.4, 11.9, .6) }], CONC, { top: true });
  // legs lean in towards the top
  const leg = y => 8.7 + (6.9 - 8.7) * (y - PIER) / (TOP - PIER), lifts = 7;
  for (const m of [-1, 1]) {
    const ring = (y, g = 0) => ({ y, pts: rect(0, m * leg(y), 1.55 + g, 1.05 + g) });
    loft(b, P, Array.from({ length: lifts + 1 }, (_, i) => ring(PIER + .5 + (TOP - PIER - .5) * i / lifts)), [ORANGE, shade(ORANGE, .955)], { top: true });
    loft(b, P, [ring(PIER, .35), ring(PIER + .9, .35)], DARK, { top: true });
    for (let i = 1; i < lifts; i++) loft(d, P, [ring(PIER + (TOP - PIER) * i / lifts - .12, .07), ring(PIER + (TOP - PIER) * i / lifts + .12, .07)], DARK, { top: true, bottom: true });
    // saddle and its platform on the leg
    block(b, P, 0, m * leg(TOP), 2.1, 1.5, TOP, TOP + .35, DARK);
    block(b, P, 0, m * SIDE, 1.4, .55, TOP + .35, TOP + 1.5, ORANGE);
  }
  const beam = (y0, y1, hl) => crossBeam(b, P, -leg(y0) + 1, leg(y0) - 1, hl, y0, y1, ORANGE);
  beam(TOP - 3.4, TOP - .4, 1.25); beam(yd + 20.5, yd + 23.2, 1.2); beam(yd - 6.3, yd - 3.3, 1.3);
  // walkway round the legs at deck level
  for (const m of [-1, 1]) {
    block(b, P, 0, m * (leg(yd) + 2), 3.4, .95, yd - 1.5, yd - 1.25, DARK);
    for (const [l, s, hl, hs] of [[0, m * (leg(yd) + 2.9), 3.4, .04], [-3.4, m * (leg(yd) + 2), .04, .9], [3.4, m * (leg(yd) + 2), .04, .9]]) for (const h of [.15, .65]) block(d, P, l, s, hl, hs, yd - 1.25 + h, yd - 1.17 + h, ORANGE, {});
  }
  // streamlined steel box round the road slab
  const [lo, hi] = sign < 0 ? [-END, 0] : [0, END];
  sweep(b, F, lo, hi, [[5.25, -.04, 0x8f8d86], [6.95, -.04, ORANGE], [7.2, -.55, DARK], [4.7, -2.3, shade(ORANGE, .8)], [0, -2.3]], ORANGE, { step: 30 });
  sweep(d, F, lo, hi, [[6.8, 1.0, ORANGE], [6.8, .88, ORANGE]], ORANGE, { step: 40 });
  sweep(d, F, lo, hi, [[6.8, .55, ORANGE], [6.8, .47, ORANGE]], ORANGE, { step: 40 });
  // main cables: a parabola over the main span, a flatter one down to the anchor block
  const yTop = TOP + 1.3, yMid = F.deck(0) + 2.6, yEnd = F.deck(sign * END) + 1.4;
  const cy = a => a <= TOWER ? yMid + (yTop - yMid) * (a / TOWER) ** 2 : (t => yTop + (yEnd - yTop) * t - 13.4 * t * (1 - t))((a - TOWER) / (END - TOWER));
  for (const m of [-1, 1]) {
    const line = (a0, a1, n, up = 0, o = 0) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return F.at(sign * a, m * (SIDE + o), cy(a) + up); });
    cable(b, line(0, TOWER, 14), .24, ROPE, 4); cable(b, line(TOWER, END, 7), .24, ROPE, 4);
    // hand ropes of the inspection walk on the cable
    for (const o of [-.35, .35]) { cable(d, line(0, TOWER, 14, 1.1, o), .035, ROPE); cable(d, line(TOWER, END, 7, 1.1, o), .035, ROPE); }
    for (let a = 6.3; a < END - 8; a += 12.6) if (Math.abs(a - TOWER) > 5) {
      const y = F.deck(sign * a); if (cy(a) < y + .8) continue;
      rope(b, F, sign * a, F.at(sign * a, m * SIDE, y - .1), F.at(sign * a, m * SIDE, cy(a)), .13, ROPE);
      block(d, F.post(sign * a), 0, m * SIDE, .28, .28, cy(a) - .4, cy(a) + .32, ORANGE);
    }
    // anchor block beside the road
    const E = F.post(sign * END), ye = F.deck(sign * END);
    loft(b, E, [{ y: Math.max(-6, ye - 24), pts: rect(0, m * 8.6, 5, 2.9) }, { y: ye - .1, pts: rect(0, m * 8.6, 5, 2.9) }, { y: ye + 2.1, pts: rect(sign * 1.4, m * 8.6, 3.2, 2.4) }], [CONC, shade(CONC, .93)], { top: true });
  }
}
const coll = sign => { const F = frame('namhae', sign * TOWER), D = sign * TOWER; return [hull(F, D, cut(0, 0, 6.6, 13.4, .8), 7.3), ...[-1, 1].map(m => hull(F, D, rect(0, m * 7.8, 1.7, 1.45), 69, 7))]; };
RECIPES['namhae-bridge-north'] = { coll: coll(-1), build: L => build(L, -1), at: ['namhae', -TOWER] };
RECIPES['namhae-bridge-south'] = { coll: coll(1), build: L => build(L, 1), at: ['namhae', TOWER] };
