// Gyeongcheonseom river island in Sangju: the long footbridge from the island to the Hoesang ferry site, with
// its landing on the island. Suspension footbridge of 345 m with two towers 37 m high, opened January 2020:
// https://view.asiae.co.kr/en/article/2020012113034985098 , https://kbmaeil.com/article/202001210269445 .
// See-through floor and night lighting: https://www.news-wa.com/article/travel/tour-korea/2026/08/26/20260826500056 .
// Wooden shelters, benches and rental bicycles: https://xn--ok0b236bp0a.com/place/24471 .
// Line of the bridge: OpenStreetMap (ODbL). Estimated: tower shape and places, width, camber, cables, colours.
import { createLeveled, tube, ribbon, addBox, addStrut, addTaperedBox, GLOW } from '../leveled-kit.mjs';
import { place, rail, plate, lamp, gable } from './common.mjs';

export const FRAME = { ry: .2166 }, LEN = 345, W = 1.5;
/** Deck height over the origin at s metres along the bridge. */
export const deckY = s => { const t = Math.min(1, Math.max(0, s / LEN)); return 2 + 1.7 * t + 10.4 * t * (1 - t); };
const WHITE = 0xcdcfcb, CABLE = 0xb9bdbb, STEEL = 0x8c9696, CONC = 0xaaa498, FLOOR = 0x8f8775, WOOD = 0x8a6b4c;
const T0 = 62, T1 = 283, TOP = 33;

export function riverIsland() {
  const L = createLeveled({ flat: true, matte: { rough: .6, metal: .1 }, emissive: [.72, .88, 1] }), { b, d } = L;
  place(L, FRAME, () => {
    // Deck: walkway with a see-through strip, edge girders, cross beams.
    const n = 46, S = i => LEN * i / n;
    for (let i = 0; i < n; i++) {
      const [s, t] = [S(i), S(i + 1)], [y, v] = [deckY(s), deckY(t)];
      for (const [p, q, hex] of [[-W, -.55, FLOOR], [-.55, .55, 0x71878c], [.55, W, FLOOR]]) b.pushQuad(0, [p, y, s], [q, y, s], [q, v, t], [p, v, t], hex, [0, 1, 0]);
      for (const k of [-1, 1]) {
        b.pushQuad(0, [k * (W + .12), y - .5, s], [k * (W + .12), y + .12, s], [k * (W + .12), v + .12, t], [k * (W + .12), v - .5, t], WHITE, [k, 0, 0]);
        b.pushQuad(0, [k * W, y, s], [k * W, y + .12, s], [k * W, v + .12, t], [k * W, v, t], WHITE, [-k, 0, 0]);
        b.pushQuad(0, [k * W, y + .12, s], [k * (W + .12), y + .12, s], [k * (W + .12), v + .12, t], [k * W, v + .12, t], WHITE, [0, 1, 0]);
        ribbon(b, [[k * (W + .14), y - .2, s], [k * (W + .14), v - .2, t]], .09, 0xa8bcc6, { bucket: GLOW });
      }
      b.pushQuad(0, [-W - .12, y - .5, s], [W + .12, y - .5, s], [W + .12, v - .5, t], [-W - .12, v - .5, t], 0x7f8686, [0, -1, 0]);
      for (let c = 0; c < 3; c++) { const z = s + (t - s) * c / 3, h = deckY(z); ribbon(d, [[-W, h + .012, z], [W, h + .012, z]], .1, STEEL, { across: [0, 0, 1] }); }
    }
    for (const k of [-1, 1]) {
      const at = (o, h) => Array.from({ length: n + 1 }, (_, i) => [k * o, deckY(S(i)) + h, S(i)]);
      ribbon(b, at(W + .06, 1.25), .08, STEEL); ribbon(b, at(W + .06, .7), .045, STEEL);
      ribbon(d, at(W + .06, 1.25), .1, STEEL, { across: [1, 0, 0] }); ribbon(d, at(W + .06, .42), .035, STEEL); ribbon(d, at(W + .06, .98), .035, STEEL);
      for (let i = 0; i <= 172; i++) { const s = i * 2 + .5, y = deckY(s); ribbon(i % 2 ? d : b, [[k * (W + .06), y, s], [k * (W + .06), y + 1.25, s]], .07, STEEL, { across: [0, 0, 1] }); }
    }

    // Main cables, side spans and hangers.
    const mid = (T0 + T1) / 2, low = deckY(mid) + 2.1, X = s => s >= T0 && s <= T1 ? W + .25 + 1.3 * ((s - mid) / (T1 - mid)) ** 2 : W + 1.55 - .5 * Math.min(1, (s < T0 ? T0 - s : s - T1) / 68);
    const cable = s => {
      if (s >= T0 && s <= T1) return low + (TOP - low) * ((s - mid) / (T1 - mid)) ** 2;
      const [y0, t] = s < T0 ? [1.2, (s + 8) / (T0 + 8)] : [4.5, (LEN + 8 - s) / (LEN + 8 - T1)];
      return y0 + (TOP - y0) * t - 9 * t * (1 - t);
    };
    const cs = []; for (let s = -8; s < T0; s += 10) cs.push(s); for (let i = 0; i <= 26; i++) cs.push(T0 + (T1 - T0) * i / 26); for (let i = 1; i <= 7; i++) cs.push(T1 + (LEN + 8 - T1) * i / 7);
    for (const k of [-1, 1]) {
      const p = cs.map(s => [k * X(s), cable(s), s]);
      ribbon(b, p, .17, CABLE); ribbon(b, p, .17, CABLE, { across: [1, 0, 0] });
      for (let s = 6; s < LEN - 4; s += 4.6) {
        if (Math.abs(s - T0) < 2 || Math.abs(s - T1) < 2) continue;
        const y = deckY(s), c = cable(s); if (c < y + 1.4) continue;
        const l = [[k * (W + .16), y - .1, s], [k * X(s), c, s]]; ribbon(b, l, .055, CABLE, { across: [0, 0, 1] }); ribbon(d, l, .05, CABLE, { across: [1, 0, 0] });
        addBox(d, k * X(s) - .1, k * X(s) + .1, c - .22, c + .1, s - .12, s + .12, STEEL);
      }
    }

    // Towers: two white legs that lean together, tied by beams, on round-nosed river piers.
    for (const s of [T0, T1]) {
      const y = deckY(s), foot = -4.2, leg = v => 4.1 - (4.1 - 3.05) * (v - foot) / (TOP - foot);
      addTaperedBox(b, -5.8, 5.8, s - 2.3, s + 2.3, -5.4, 5.4, s - 1.9, s + 1.9, -9, -1.8, CONC);
      plate(b, -5.7, 5.7, -1.8, -1.3, s - 2.2, s + 2.2, 0xb7b1a5);
      for (const k of [-1, 1]) {
        const lv = [-1.3, 7, 15, 24, TOP + .3], w = v => 1.02 - .4 * (v + 1.3) / 34.6;
        for (let i = 0; i < 4; i++) {
          const [p, q] = [lv[i], lv[i + 1]], [a, c, u, r] = [leg(p) * k, leg(q) * k, w(p) / 2, w(q) / 2];
          addTaperedBox(b, a - u, a + u, s - u * 1.35, s + u * 1.35, c - r, c + r, s - r * 1.35, s + r * 1.35, p, q, WHITE, i === 3);
          for (const e of [-1, 1]) ribbon(d, [[a, p, s + e * (u * 1.35 + .02)], [c, q, s + e * (r * 1.35 + .02)]], .1, 0xa9afae, { across: [1, 0, 0] });
        }
        const g = lv.slice(1).map(v => [k * (leg(v) + w(v) / 2 + .02), v, s]); ribbon(b, g, .1, 0xa8bcc6, { across: [0, 0, 1], bucket: GLOW });
        // Saddle where the cable passes over.
        addBox(b, k * 3.05 - .4, k * 3.05 + .4, TOP - .35, TOP + .55, s - .9, s + .9, STEEL);
        // Bracket under the deck.
        addStrut(b, [k * (W + .1), y - .45, s], [k * leg(y - 1.7), y - 1.7, s], .13, WHITE);
      }
      plate(b, -leg(y - 1), leg(y - 1), y - 1.35, y - .62, s - .4, s + .4, WHITE);
      for (const [v, h] of [[17.5, .8], [30.6, 1.1]]) plate(b, -leg(v) + .3, leg(v) - .3, v, v + h, s - .38, s + .38, WHITE);
      // Arched head between the legs.
      for (let i = 0; i < 8; i++) { const f = u => [-2.9 + 5.8 * u, TOP + .3 + 3.1 * Math.sin(u * Math.PI) - .3, s]; addStrut(b, f(i / 8), f((i + 1) / 8), .24, WHITE); }
      for (const k of [-1, 1]) for (const e of [-1, 1]) for (let i = 0; i < 10; i++) d.pushQuad(0, [k * 4.1 - .2, -1.1 + i * .5, s + e * .73], [k * 4.1 + .2, -1.1 + i * .5, s + e * .73], [k * 4.1 + .2, -1.05 + i * .5, s + e * .73], [k * 4.1 - .2, -1.05 + i * .5, s + e * .73], STEEL, [0, 0, e]);
      lamp(b, 0, TOP + 3.3, s, 0xc0ccd2, .16);
    }

    // Abutments, ramps and cable anchor blocks.
    const south = LEN + 9, ends = [[-15, .8, 0, 2, -1], [south, 4.05, LEN, deckY(LEN), 1]];
    for (const [a, ya, z, yz, k] of ends) {
      const [p, q] = a < z ? [a, z] : [z, a], [yp, yq] = a < z ? [ya, yz] : [yz, ya];
      b.pushQuad(0, [-W - .3, yp, p], [W + .3, yp, p], [W + .3, yq, q], [-W - .3, yq, q], 0x9b958a, [0, 1, 0]);
      for (const x of [-W - .3, W + .3]) b.pushQuad(0, [x, -7, p], [x, yp, p], [x, yq, q], [x, -7, q], CONC, [Math.sign(x), 0, 0]);
      b.pushQuad(0, [-W - .3, -7, a], [W + .3, -7, a], [W + .3, ya, a], [-W - .3, ya, a], CONC, [0, 0, k]);
      b.pushQuad(0, [-W - .3, -7, z], [W + .3, -7, z], [W + .3, yz, z], [-W - .3, yz, z], CONC, [0, 0, -k]);
      for (const e of [-1, 1]) {
        rail(L, [[e * (W + .15), ya, a], [e * (W + .15), yz, z]], { h: 1.2, gap: 2, hex: STEEL, mid: 2, wide: .07 });
        const g = k < 0 ? 1.3 : 4.6; addTaperedBox(b, e * 2.75 - .95, e * 2.75 + .95, z + k * 8 - 1.9, z + k * 8 + 1.9, e * 2.6 - .5, e * 2.6 + .5, z + k * 8 - 1, z + k * 8 + 1, -6, g, CONC);
      }
      // Entry portal: two slim posts with a blank name board.
      const h = yz; for (const e of [-1, 1]) addBox(b, e * (W + .55) - .16, e * (W + .55) + .16, h - 1.5, h + 3.6, z - .16, z + .16, WHITE);
      plate(b, -W - .9, W + .9, h + 2.9, h + 3.7, z - .1, z + .1, 0x4f6d78);
      for (const e of [-1, 1]) d.pushQuad(0, [-1.6, h + 3.05, z + e * .11], [1.6, h + 3.05, z + e * .11], [1.6, h + 3.55, z + e * .11], [-1.6, h + 3.55, z + e * .11], 0xc9ccc4, [0, 0, e]);
    }

    // Island landing: two wooden shelters with benches, a rack of rental bicycles, a guide board.
    for (const [x, z] of [[7.4, -19], [-7.6, -23]]) place(L, { x, y: x > 0 ? .75 : 1.45, z, ry: x > 0 ? 0 : .5 }, () => {
      for (const u of [-1.5, 1.5]) for (const v of [-1.3, 1.3]) addBox(b, u - .09, u + .09, -1.6, 2.4, v - .09, v + .09, WOOD);
      plate(b, -1.8, 1.8, .38, .5, -1.6, 1.6, 0x9d7d59); gable(b, -1.6, 1.6, -1.4, 1.4, 2.4, 1.1, .6, 0x6d5c4a, { wall: WOOD, soffit: 0x7f6448 });
      for (const v of [-1.3, 1.3]) ribbon(b, [[-1.5, .95, v], [1.5, .95, v]], .09, WOOD);
      for (let i = 1; i < 12; i++) ribbon(d, [[-1.8 + i * .3, .505, -1.6], [-1.8 + i * .3, .505, 1.6]], .025, 0x6f553c, { across: [1, 0, 0] });
      plate(b, -1.2, 1.2, .1, .2, 1.65, 2, 0x9d7d59); for (const u of [-1, 1]) addBox(b, u - .06, u + .06, -.8, .1, 1.7, 1.95, 0x75797a);
    });
    place(L, { x: 5.6, y: .55, z: -11 }, () => {
      for (let i = 0; i < 5; i++) {
        const z = i * .7 - 1.4, hex = [0x4d7f93, 0xb0894a, 0x7f9a63][i % 3], ring = (cx, r) => Array.from({ length: 11 }, (_, j) => { const a = j / 10 * 6.283; return [cx + Math.cos(a) * r, .33 + Math.sin(a) * r, z]; });
        for (const c of [-.5, .5]) { const o = ring(c, .32); for (let j = 0; j < 10; j += 1) { const f = p => [c + (p[0] - c) * .84, .33 + (p[1] - .33) * .84, z]; b.pushQuad(0, o[j], o[j + 1], f(o[j + 1]), f(o[j]), 0x35393a, [0, 0, 1]); } }
        const st = (p, q, r = .025, h = hex) => ribbon(b, [[...p, z], [...q, z]], r * 2, h);
        st([-.5, .33], [-.18, .78]); st([-.5, .33], [-.1, .33]); st([-.1, .33], [-.18, .88]); st([-.18, .76], [.32, .8]); st([-.1, .33], [.32, .76]); st([.5, .33], [.3, .98]);
        addBox(b, -.3, -.06, .88, .94, z - .07, z + .07, 0x35393a); ribbon(b, [[.28, .99, z - .24], [.28, .99, z + .24]], .04, 0x35393a);
        ribbon(d, [[.62, 0, z + .2], [.62, .5, z + .2], [.3, .5, z + .2], [.3, 0, z + .2]], .04, STEEL, { across: [.7, .7, 0] });
      }
      addBox(b, -.9, .9, -1, .02, -1.8, 1.8, 0x9b958a);
    });
    for (const x of [-4.9, -3.3]) addStrut(b, [x, -.5, -16], [x, 2.7, -16], .06, STEEL);
    plate(b, -5, -3.2, 1.3, 2.6, -16.06, -15.94, 0x4f6d78);
    for (const e of [-1, 1]) { b.pushQuad(0, [-4.9, 1.4, -16 + e * .07], [-3.3, 1.4, -16 + e * .07], [-3.3, 2.5, -16 + e * .07], [-4.9, 2.5, -16 + e * .07], 0xc3c8bd, [0, 0, e]); ribbon(d, [[-4.6, 1.6, -16 + e * .08], [-4.2, 2.2, -16 + e * .08], [-3.6, 2.3, -16 + e * .08]], .16, 0x7f9aa0); }
  });
  return L;
}
