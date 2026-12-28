// What stands beside the body of a dam and can be seen from the public road: the power house at the foot with its transformers and line gantry, and the intake
//   tower in the lake with its footbridge and staff gauge. Control rooms, galleries and fences are left out on purpose.
// ESTIMATED: all places, sizes and colours. The size of the power house follows the documented capacity.
import { tint } from '../nature/kit.js';
import { CONC, GLASS, LAMP, PALE, RAIL, ROOF, STEEL } from './palette.js';

const { max, min, sqrt, round, abs } = Math;

/** Stretch of the valley floor at the foot of the dam that is level enough for a hall of w by l, away from the outlets: { s, d, y } or null. toe(s): the foot of the body */
export function hallPlace(fit, axis, w, l, taken, toe) {
  let best = null;
  for (let q = .12; q <= .88; q += .04) for (const out of [6, 20, 40, 65]) {
    const s = q * axis.L;
    const d = max(toe(s - w / 2), toe(s), toe(s + w / 2)) + out;
    if (taken.some(([a, b]) => s + w / 2 > a && s - w / 2 < b)) continue;
    const Y = [[-w / 2, 0], [w / 2, 0], [-w / 2, l], [w / 2, l], [0, l / 2]].map(([a, b]) => fit.ground(s + a, d + b));
    const rough = max(...Y) - min(...Y) + abs(max(...Y) - fit.down) * .4 + out * .05;
    if (!best || rough < best.rough) best = { s, d, y: max(...Y), rough };
  }
  return best;
}

/** Hall with a row of tall windows, lit at night, and draft tube arches towards the river */
export function powerHouse(S, axis, { s, d, y }, w, l, h) {
  const [x, z] = axis.local(s, d + l / 2);
  S.at(x, y, z, axis.yaw(s));
  S.box(0, -8, 0, w, h + 8, l, tint(CONC, 1.08), { top: ROOF });
  S.box(0, h, 0, w + .8, .7, l + .8, PALE, { bottom: true, top: ROOF });
  const n = max(3, round(w / 7));
  for (let i = 0; i < n; i++) {
    const a = (i + .5) / n * w - w / 2;
    S.mark(0, .35).box(a, h * .35, l / 2, w / n * .5, h * .42, .12, GLASS).mark();
    if (i % 2) S.box(a, -8, l / 2 + .3, w / n * .7, 7.4, .8, tint(CONC, .55));
  }
  S.box(w / 2 + 5, -4, -l * .1, 10, h * .55 + 4, l * .7, tint(CONC, 1.02), { top: PALE });
}
/** Transformers and the first gantry of the line, on the side of the hall away from the river */
export function switchyard(S, axis, { s, d, y }, w, units) {
  const [x, z] = axis.local(s - w / 2 - 16, d + 6);
  S.at(x, y, z, axis.yaw(s));
  S.box(0, -3, 0, 24, 3.15, 18, tint(CONC, .92));
  for (let i = 0; i < units; i++) {
    const a = (i - (units - 1) / 2) * 7;
    S.box(a, .15, -4, 3.6, 3, 2.6, STEEL).box(a, .5, -2.2, 3, 2.2, .8, tint(STEEL, .8));
    for (const k of [-1, 0, 1]) S.bar([a + k, 3.1, -4], [a + k, 4.6, -4], .16, .1, 5, [.44, .28, .2]);
  }
  for (const e of [-10, 10]) S.bar([e, 0, 5], [e, 12, 5], .32, .2, 4, RAIL);
  S.box(0, 11.6, 5, 20.6, .4, .4, RAIL, { bottom: true });
  for (const k of [-6, 0, 6]) S.bar([k, 11.6, 5], [k, 10.1, 5], .1, .1, 4, PALE);
  S.mark(0, 1).box(0, 11.2, 5, .5, .25, .3, LAMP, { bottom: true }).mark();
}

/** Round tower with a hut on top and a gauge down its side, joined to the crest by a narrow bridge */
export function intakeTower(S, axis, fit, s, out) {
  const r = 3.6;
  const [x, z] = axis.local(s, -out);
  const y0 = fit.up - 4;
  S.at(x, 0, z, axis.yaw(s));
  S.bar([0, y0, 0], [0, fit.crest, 0], r + .5, r, 12, tint(CONC, 1.03));
  S.box(0, fit.crest, 0, 9, .5, 9, PALE, { bottom: true }).box(0, fit.crest + .5, 0, 5.4, 3.4, 5.4, tint(CONC, 1.12), { top: ROOF });
  S.mark(0, .4).box(0, fit.crest + 1.6, 2.72, 2.6, 1.2, .06, GLASS).mark();
  for (const e of [-4.4, 4.4]) S.box(e, fit.crest + 1.5, 0, .06, .06, 9, RAIL).box(0, fit.crest + 1.5, e, 9, .06, .06, RAIL);
  const long = out - 9;
  S.box(0, fit.crest - .5, 4.5 + long / 2, 2.2, .5, long, STEEL, { bottom: true, top: PALE });
  for (const e of [-1.05, 1.05]) S.box(e, fit.crest + 1, 4.5 + long / 2, .06, .06, long, RAIL);
  for (let i = 0; y0 + 3 + i < fit.crest - .6; i++) { // staff gauge: a mark for every metre
    S.box(i % 2 ? -.18 : .18, y0 + 3 + i, r + .35, .36, .5, .1, i % 5 ? [.1, .1, .1] : [.75, .12, .1]);
  }
}

/** Length, depth and height of the hall for a capacity in MW */
export const hallSize = mw => { const k = sqrt(max(.4, mw)); return [min(90, 11 + 4.6 * k), min(26, 9 + 1.3 * k), min(20, 6 + .9 * k)]; };
