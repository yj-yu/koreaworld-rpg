// A weir of the four great rivers or the gate line of an estuary barrage: a low fixed sill, gates between piers, a small power house on one bank, fishways and the
//   bridge people cross by. Numbers and sizes of the gates, length of the bridge and banks of the fishways are documented.
//   The game knows one level for a river, so the drop of 2 to 10 m between the two sides is not there: sill and closed gates rise SHOW m out of the water.
// ESTIMATED: which gates stand where, piers 3.5 m (barrage 5 m) thick, hoist towers and houses, the steps of the fishway, the power house.
//   Where the map has a road over the weir the game draws that bridge, and the piers end under it. Elsewhere the documented bridge is built here.
import { tint } from '../nature/kit.js';
import { CONC, DARK, GLASS, LAMP, PALE, RAIL, ROOF, WET, face, pour } from './palette.js';
import { gateRow } from './gravity.js';

const { max, min, ceil } = Math;
export const SHOW = 1.1;
const DECK = 8.5; // metres of a bridge of ours over the water. ESTIMATED

/** Where everything stands along the crest */
export function layout(work, L) {
  const sea = work.type === 'barrage';
  const row = gateRow(work.gates, L, sea ? .5 : .36, () => (sea ? 5 : 3.5));
  const hall = work.kw ? 34 : 0;
  return { ...row, sea, hall: hall && { s: max(hall / 2, row.from - hall / 2 - 2), w: hall }, fixed: [[0, row.from], [row.to, L]].filter(([a, b]) => b - a > 6) };
}

function sill(S, axis, y, a, b, k) {
  const L = [[-7, -2.5], [-3, SHOW - .5], [-.6, SHOW - .15], [.8, SHOW - .3], [5, -.4], [13, -1.4]];
  for (let j = 0; j + 1 < L.length; j++) {
    const p = (s, [d, h]) => { const [x, z] = axis.local(s, d); return [x, y + h, z]; };
    face(S, [p(a, L[j]), p(b, L[j]), p(b, L[j + 1]), p(a, L[j + 1])], [0, 1, 0], j < 1 || j > 3 ? WET : tint(DARK, 1.05 + .1 * (k % 2)));
  }
}
function* fixedSill(S, axis, y, stretches) {
  let k = 0;
  for (const [a, b] of stretches) {
    const n = ceil((b - a) / 24);
    for (let i = 0; i < n; i++) sill(S, axis, y, a + (b - a) * i / n, a + (b - a) * (i + 1) / n, k++);
    yield;
  }
}
function pier(S, axis, y, s, thick, deck, { kind, sea, egg }, i) {
  const [x, z] = axis.local(s);
  const long = sea ? 26 : 19;
  const top = (deck ?? y + DECK) - (deck === null ? .5 : 1.5);
  S.at(x, 0, z, axis.yaw(s));
  S.box(0, y - 4, 0, thick, top - y + 4, long * .72, pour(i, 11), { top: PALE });
  for (const e of [-1, 1]) S.bar([0, y - 4, e * long * .36], [0, y + (sea ? 5 : 3.4), e * long * .36], thick / 2, thick / 2, 8, pour(i, 12), 1); // round noses
  if (kind === 'flap' || kind === 'sector') {
    S.box(0, top, -5.4, thick * .9, 3, 4, tint(CONC, 1.1), { top: ROOF });
    return top;
  }
  if (egg) { // the hoists of the Ipo weir hide in round metal shells
    S.rock(0, top + 5.2, -6, 4.2, 5.4, 4.2, [.82, .84, .85], { rough: 0, sunk: .5, sides: 12, rows: 6, smooth: true }).box(0, top - 4, -6, thick * .8, 5.6, 4, pour(i, 13));
    return top + 5;
  }
  // tower for the hoist, beside the bridge on the upstream side
  const up = top + (sea ? 10 : 8.5);
  for (const e of [-1, 1]) S.box(e * thick * .28, top - 4, -7.4, thick * .3, up - top + 4, 2.4, pour(i, 13));
  S.box(0, up, -7.4, thick + 5, 3.4, 6, tint(CONC, 1.14), { bottom: true, top: ROOF, taper: .96 });
  S.box(0, up + 3.4, -7.4, thick + 6, .4, 7, ROOF, { bottom: true });
  S.mark(0, .5).box(0, up + 1.2, -4.36, thick + 1, 1.2, .08, GLASS).mark();
  return up;
}
function hoistBridge(S, axis, y, a, b) {
  const [p, q] = [axis.local(a, -7.4), axis.local(b, -7.4)];
  S.at((p[0] + q[0]) / 2, y, (p[1] + q[1]) / 2, axis.yaw((a + b) / 2));
  const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
  S.box(0, 0, 0, long, .8, 1.6, tint(CONC, .92), { bottom: true });
  for (const e of [-.75, .75]) S.box(0, 1.8, e, long, .06, .06, RAIL);
}

/** The bridge of the weir where the map has none: girder, slab, railings and lamps from bank to bank */
function* bridge(S, axis, y, width, from, to) {
  const n = ceil((to - from) / 24);
  for (let i = 0; i < n; i++) {
    const [a, b] = [from + (to - from) * i / n, from + (to - from) * (i + 1) / n];
    const [p, q] = [axis.local(a), axis.local(b)];
    const long = Math.hypot(q[0] - p[0], q[1] - p[1]) + .1;
    S.at((p[0] + q[0]) / 2, y, (p[1] + q[1]) / 2, axis.yaw((a + b) / 2));
    S.box(0, -1.5, 0, long, 1.1, width * .6, tint(DARK, 1.1), { bottom: true }).box(0, -.4, 0, long, .4, width, PALE, { bottom: true, top: [.46, .4, .38] });
    for (const e of [-1, 1]) {
      for (const h of [.55, 1.2]) S.box(0, h, e * (width / 2 - .1), long, .07, .07, RAIL);
      for (let k = -2; k < 2; k++) S.box((k + .5) * long / 4, 0, e * (width / 2 - .1), .08, 1.2, .08, RAIL);
    }
    S.box(0, -8, 0, 1.6, 7, width * .5, CONC);
    if (i % 2) {
      S.bar([0, 0, width / 2 - .3], [0, 5.5, width / 2 - .3], .09, .06, 5, RAIL);
      S.mark(0, 1).box(0, 5.4, width / 2 - .7, .3, .12, .9, LAMP, { bottom: true }).mark();
    }
    if (i % 5 === 4) yield;
  }
}
/** Ice harbour fishway along the bank: cross walls with a notch, every pool a little lower than the one before */
function fishway(S, axis, y, s) {
  const [x, z] = axis.local(s);
  const pools = 12;
  S.at(x, y, z, axis.yaw(s));
  for (const e of [-3.2, 3.2]) S.box(e, -2.5, 8, .5, SHOW + 3, pools * 2.6 + 4, CONC, { top: PALE });
  for (let i = 0; i < pools; i++) {
    const h = SHOW - .1 - i * .11;
    for (const e of [-1.9, 1.9]) S.box(e, -2.5, -6 + i * 2.6, 2.2, 2.5 + h, .3, tint(CONC, .94));
    S.box(0, -2.5, -6 + i * 2.6, 1.7, 2.5 + h - .45, .3, tint(CONC, .85));
  }
}

/** Builds the work on the water level y. Returns { outlets, deck, plan }; deck: { y, from, to, width } of a bridge of ours or null */
export function* weir(S, { fit, axis, work, y }) {
  const plan = layout(work, axis.L);
  const { list } = plan;
  yield* fixedSill(S, axis, y, plan.fixed);
  let before = null;
  for (let i = 0; i <= list.length; i++) {
    const g = list[min(i, list.length - 1)];
    const s = g.s + (i < list.length ? -1 : 1) * (g.w / 2 + plan.pier / 2);
    const egg = work.hoist === 'egg';
    const top = pier(S, axis, y, s, plan.pier, fit.road, { kind: g.kind, sea: plan.sea, egg }, i);
    const tower = !egg && g.kind !== 'flap' && g.kind !== 'sector' && top;
    if (tower && before) hoistBridge(S, axis, tower, before.s, s);
    before = tower ? { s } : null;
    if (i % 4 === 3) yield;
  }
  yield;
  if (plan.hall) {
    const [x, z] = axis.local(plan.hall.s, 4);
    S.at(x, y, z, axis.yaw(plan.hall.s));
    S.box(0, -5, 0, plan.hall.w, 9.5, 24, tint(CONC, 1.05), { top: ROOF });
    for (let i = 0; i < 4; i++) S.mark(0, .4).box((i - 1.5) * 7.6, 1.6, 12, 4, 1.6, .1, GLASS).mark();
    for (let i = 0; i < 3; i++) S.box((i - 1) * 10, -5, -12.3, 7, 6.2, .5, DARK); // racks in front of the turbines
  }
  for (const bank of work.fish || []) fishway(S, axis, y, bank === 'left' ? axis.L - 6 : 6);
  yield;
  let deck = null;
  if (fit.road === null && work.deck) {
    const spare = (work.deck[0] - axis.L) / 2;
    deck = { y: y + DECK, from: -spare, to: axis.L + spare, width: work.deck[1] };
    yield* bridge(S, axis, deck.y, deck.width, deck.from, deck.to);
  }
  const outlets = list.map(g => {
    const seen = SHOW + (plan.sea ? 1.6 : 0);
    const h = min(g.h, seen + 1.5);
    return { ...g, full: g.h, h, sill: y + seen - h, d: plan.sea ? -2 : 0, path: [[-6, y + .06], [-1, y + .3], [2, y + .16], [7, y + .1]] };
  });
  return { outlets, deck, plan };
}
