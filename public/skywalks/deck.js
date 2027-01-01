// The walkway: floor, edge girders, cross beams, rails and, where the bridge has no towers, the cables that it lies on. Shapes go to a sculpt() of
// nature/kit.js whose frame is the line of the bridge: [side, height, along].
import { tint } from '../nature/kit.js';
import { catenary } from './cable.js';
import { FLOOR } from './mesh.js';

const { abs, max, min, round } = Math;
export const TINT = { steel: [.62, .65, .67], blue: [.17, .39, .68], yellow: [.87, .68, .16], red: [.66, .17, .13] };
const PLANK = [.46, .31, .2], GRATE = [.5, .52, .53], GLASS = [.6, .77, .8], WIRE = [.78, .8, .8], DARK = [.24, .25, .26];
export const RAIL = 1.2, EDGE = .07; // height and width of the flat handrail in metres
const bay = len => max(2.5, len / 200); // metres between two posts
export const deckBays = len => round(len / bay(len));

/** What the floor is made of at t. Glass is a stretch in the middle, as long as the sources that name one show: a tenth of the bridge (estimate) */
export function floorAt(b, t) {
  if (b.deck.includes('glass') && abs(t) < min(20, b.len * .06)) return 'glass';
  return b.deck[0];
}

const FLOORS = { grating: GRATE, glass: GLASS, wood: PLANK };

export function* buildDeck(S, plan) {
  const { b, deck, half, swing } = plan, hw = b.w / 2, steel = TINT[b.tint] || TINT.steel, low = tint(steel, .72);
  const n = deckBays(b.len), move = p => swing(p[2]), T = i => -half + b.len * i / n;
  // lamps under the hand rail burn where the sources tell of lights
  const lamp = b.night ? .9 : 0;
  for (let i = 0; i < n; i++) {
    const a = T(i), c = T(i + 1), ya = deck(a), yc = deck(c), kind = floorAt(b, (a + c) / 2);
    S.mark(FLOOR[kind], 0, move).quad([-hw, ya, c < a ? c : a], [-hw, yc, c], [hw, yc, c], [hw, ya, a], FLOORS[kind]);
    S.mark(0, 0, move);
    for (const s of [-1, 1]) {
      const x = s * hw, X = s * (hw + EDGE);
      S.quad([X, ya - .3, a], [X, yc - .3, c], [X, yc + .06, c], [X, ya + .06, a], steel);
      S.quad([x, ya - .3, a], [x, yc - .3, c], [X, yc - .3, c], [X, ya - .3, a], low);
      // hand rail: a flat bar, seen from the side and from above
      S.quad([X, ya + RAIL - .07, a], [X, yc + RAIL - .07, c], [X, yc + RAIL, c], [X, ya + RAIL, a], steel);
      S.quad([x, ya + RAIL, a], [x, yc + RAIL, c], [X, yc + RAIL, c], [X, ya + RAIL, a], steel);
      for (const h of [.35, .7]) S.quad([X, ya + h - .012, a], [X, yc + h - .012, c], [X, yc + h + .012, c], [X, ya + h + .012, a], WIRE);
      if (lamp) S.mark(0, lamp, move).quad([X - s * .02, ya + RAIL - .1, a], [X - s * .02, yc + RAIL - .1, c], [X - s * .02, yc + RAIL - .07, c], [X - s * .02, ya + RAIL - .07, a], [.95, .95, .9]).mark(0, 0, move);
      S.quad([X, ya - .3, a - .035], [X, ya - .3, a + .035], [X, ya + RAIL, a + .035], [X, ya + RAIL, a - .035], steel);
    }
    S.quad([-hw - .25, ya - .34, a - .06], [-hw - .25, ya - .34, a + .06], [hw + .25, ya - .34, a + .06], [hw + .25, ya - .34, a - .06], DARK);
    S.quad([-hw - .25, ya - .34, a], [hw + .25, ya - .34, a], [hw + .25, ya - .1, a], [-hw - .25, ya - .1, a], DARK);
    if (i % 12 === 11) yield;
  }
  if (b.form === 'none') yield* lyingCables(S, plan, n, T);
}

/** Two carrying cables under each edge, and the wind cables: bows on both sides, tied to the deck, that hold it against gusts */
function* lyingCables(S, { b, deck, half, swing }, n, T) {
  const hw = b.w / 2, move = p => swing(p[2]);
  S.mark(0, 0, move);
  for (const s of [-1, 1]) for (const x of [hw - .1, hw + .2]) {
    for (let i = 0; i < n; i += 2) { const a = T(i), c = T(min(n, i + 2)); S.bar([s * x, deck(a) - .38, a], [s * x, deck(c) - .38, c], .045, .045, 3, DARK); }
    yield;
  }
  if (b.len < 90) return;
  const wide = b.len * .06 + 4, m = round(b.len / 10), P = Array.from({ length: m + 1 }, (_, i) => -half + b.len * i / m);
  const bow = t => hw + .9 + wide * (t / half) ** 2, down = t => deck(t) - .9 - b.len * .03 * (t / half) ** 2;
  for (const s of [-1, 1]) {
    for (let i = 0; i < m; i++) {
      const [a, c] = [P[i], P[i + 1]];
      S.bar([s * bow(a), down(a), a], [s * bow(c), down(c), c], .035, .035, 3, WIRE);
      if (i && abs(a) < half * .85) S.bar([s * hw, deck(a) - .3, a], [s * bow(a), down(a), a], .014, .014, 3, WIRE);
    }
    yield;
  }
}

/** Main cables over the towers and the hangers that carry the deck */
export function* buildCables(S, { cables, deck, swing, b }) {
  const move = p => swing(p[2]) * .8, thick = max(.05, min(.11, b.len / 4000));
  for (const { t0, t1, y } of cables) for (const s of [-1, 1]) {
    const x = s * cables.off, n = max(6, round((t1 - t0) / 9)), T = i => t0 + (t1 - t0) * i / n;
    S.mark(0, 0, move);
    for (let i = 0; i < n; i++) S.bar([x, y(T(i)), T(i)], [x, y(T(i + 1)), T(i + 1)], thick, thick, 4, WIRE);
    S.mark(0, 0, p => swing(p[2]));
    const m = round((t1 - t0) / bay(b.len));
    for (let i = 1; i < m; i++) {
      const t = t0 + (t1 - t0) * i / m, foot = deck(t), top = y(t);
      if (abs(t) > b.len / 2 || top < foot + RAIL + .15) continue;
      S.quad([x, foot - .3, t - .018], [x, foot - .3, t + .018], [x, top, t + .018], [x, top, t - .018], WIRE);
    }
    yield;
  }
}

/** A sagging rope between two points of the frame, for barriers */
export function rope(S, [x0, y0, t0], [x1, y1, t1], sag, r, col, n = 5) {
  const f = catenary(0, y0, 1, y1, sag), at = i => { const k = i / n; return [x0 + (x1 - x0) * k, f(k), t0 + (t1 - t0) * k]; };
  for (let i = 0; i < n; i++) S.bar(at(i), at(i + 1), r, r, 3, col);
}
