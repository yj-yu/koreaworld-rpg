// Concrete and steel at the banks: landings, flights of steps, anchor blocks of the cables, piers of a long sea bridge, the board with the rules, and the
// barrier that closes the way. S: sculpt() in the frame of the bridge.
import { GATE } from './mesh.js';
import { TINT, rope } from './deck.js';
import { STAIR_RAIL, treads } from './stairs.js';

const { abs, max, min, sign } = Math;
const CONCRETE = [.64, .63, .6], EDGE = [.53, .52, .5], TREAD = [.42, .43, .44], BOARD = [.2, .34, .29], PAPER = [.9, .89, .84], WOOD = [.42, .29, .19], RED = [.75, .14, .1];
export const BOARD_AT = 1.5; // metres behind the end of the deck

function railing(S, x, p, col) {
  const [[t0, y0], [t1, y1]] = p, n = max(1, Math.round(abs(t1 - t0) / 1.6));
  S.quad([x, y0 + 1, t0], [x, y1 + 1, t1], [x, y1 + STAIR_RAIL, t1], [x, y0 + STAIR_RAIL, t0], col);
  S.quad([x, y0 + .5, t0], [x, y1 + .5, t1], [x, y1 + .53, t1], [x, y0 + .53, t0], col);
  for (let i = 0; i <= n; i++) { const t = t0 + (t1 - t0) * i / n, y = y0 + (y1 - y0) * i / n; S.quad([x, y, t - .025], [x, y, t + .025], [x, y + 1.05, t + .025], [x, y + 1.05, t - .025], col); }
}

function flight(S, f, col) {
  const { side, w, flat, p } = f, [[t0, y0], [t1, y1]] = p, a = side - w / 2, c = side + w / 2;
  if (flat) {
    S.box(side, y0 - .16, (t0 + t1) / 2, w, .16, abs(t1 - t0), TREAD, { bottom: true });
    for (const x of [a, c]) railing(S, x, p, col);
    if (f.wall != null) for (const h of [.5, 1]) S.quad([a, y0 + h, f.wall], [c, y0 + h, f.wall], [c, y0 + h + .07, f.wall], [a, y0 + h + .07, f.wall], col);
    return;
  }
  const n = treads(f);
  for (let i = 0; i < n; i++) {
    const t = t0 + (t1 - t0) * i / n, u = t0 + (t1 - t0) * (i + 1) / n, h = max(y0 + (y1 - y0) * i / n, y0 + (y1 - y0) * (i + 1) / n), l = min(y0 + (y1 - y0) * i / n, y0 + (y1 - y0) * (i + 1) / n), front = y1 < y0 ? u : t;
    S.quad([a, h, t], [a, h, u], [c, h, u], [c, h, t], TREAD);
    S.quad([a, l, front], [c, l, front], [c, h, front], [a, h, front], EDGE);
  }
  for (const x of [a, c]) { S.quad([x, y0 - .3, t0], [x, y1 - .3, t1], [x, y1 + .05, t1], [x, y0 + .05, t0], col); railing(S, x, p, col); }
}

/** The board: a map of the bridge, the rules and the hours. What it says is told at the E key; the drawing on it is only a plan of the bridge */
function board(S, x, y, t, e, plan) {
  for (const s of [-1, 1]) S.bar([x, y, t + s * .75], [x, y + 2.05, t + s * .75], .055, .055, 6, WOOD, 1);
  S.box(x, y + .85, t, .07, 1.1, 1.5, BOARD, { bottom: true });
  const side = x + sign(-x) * .045;
  S.quad([side, y + .95, t - .65], [side, y + .95, t + .65], [side, y + 1.85, t + .65], [side, y + 1.85, t - .65], PAPER);
  const f = side + sign(-x) * .01, u = k => t + e * (k - .5) * 1.1;
  const { half, deck } = plan, low = Math.min(deck(-half), deck(0), deck(half)), h = k => y + 1.3 + (deck((k * 2 - 1) * half) - low) / plan.b.len * 2.4;
  for (let i = 0; i < 6; i++) S.quad([f, h(i / 6), u(i / 6)], [f, h((i + 1) / 6), u((i + 1) / 6)], [f, h((i + 1) / 6) + .035, u((i + 1) / 6)], [f, h(i / 6) + .035, u(i / 6)], BOARD);
  for (let i = 0; i < 3; i++) S.quad([f, y + 1.02 + i * .07, t - .5], [f, y + 1.02 + i * .07, t + .5 - i * .12], [f, y + 1.045 + i * .07, t + .5 - i * .12], [f, y + 1.045 + i * .07, t - .5], [.35, .36, .36]);
}

export function* buildWorks(S, plan) {
  const { b, half, under, stairs, cables, piers, deck } = plan, col = TINT[b.tint] || TINT.steel, hw = max(.9, b.w / 2 + .15);
  for (const st of stairs) {
    const { e, y, land: [t0, t1] } = st, mid = (t0 + t1) / 2, foot = min(under(t0), under(t1), under(mid, -hw), under(mid, hw)) - .8;
    S.mark(0, 0).box(0, foot, mid, 2 * hw + .7, y - foot, abs(t1 - t0), CONCRETE);
    const first = st.flights[0];
    for (const s of [-1, 1]) railing(S, s * (hw + .25), [[t0, y], [t1, y]], col);
    if (first && first.side === 0) railing(S, hw + .25, [[t0, y], [t1, y]], col);
    for (const f of st.flights) flight(S, f, col);
    for (const [t, x, h] of st.posts) { const g = under(t, x) - .4; if (h - g > .4) S.bar([x, g, t], [x, h - .1, t], .1, .1, 6, col); }
    board(S, hw + .1, y, e * (half + BOARD_AT), e, plan);
    // the barrier: two posts always, a red and white bar and a chain only while the bridge is closed
    for (const s of [-1, 1]) S.bar([s * (hw - .05), y, e * (half + .4)], [s * (hw - .05), y + 1.15, e * (half + .4)], .06, .06, 6, col, 1);
    S.mark(GATE, 0);
    for (let i = 0; i < 6; i++) S.box((i - 2.5) * (2 * hw - .2) / 6, y + .95, e * (half + .4), (2 * hw - .2) / 6, .11, .07, i % 2 ? PAPER : RED, { bottom: true });
    rope(S, [-hw + .05, y + .72, e * (half + .4)], [hw - .05, y + .72, e * (half + .4)], .16, .014, EDGE);
    S.mark(0, 0);
    yield;
    if (cables.length && !b.side) for (const s of [-1, 1]) { const t = e * (half + 9), g = under(t, s * cables.off); S.box(s * (cables.off + .3), g - 1, t, 1.7, 2 + max(0, deck(e * half) - 6 - g), 2.6, CONCRETE, { taper: .85 }); }
  }
  for (const t of piers) {
    const y = deck(t) - .35, g = under(t) - 1.5;
    for (const s of [-1, 1]) S.bar([s * hw * .8, g, t], [s * hw * .7, y, t], .28, .24, 8, CONCRETE);
    S.box(0, y - .45, t, 2 * hw + .5, .45, .6, CONCRETE, { bottom: true });
    if (piers.indexOf(t) % 8 === 7) yield;
  }
}
