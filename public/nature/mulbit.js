// Mulbit Square (물빛광장) with its wading basin and the water stairs down to the river, the timber deck, the floating stage with its glass dome, the
//   ball swing opposite and the piano water channel, Yeouido Hangang Park. What a visitor does here: public/sights/mulbit.js.
// Sourced: outlines of the basins (43 x 122 m and 45 x 58 m), deck, channel and stage from OpenStreetMap (public/data/nature/mulbit.json, ODbL). 196 x 40 m,
//   15 cm deep, water from April to October, lights in the floor of the basin (hangang.seoul.go.kr mid=622). Dome 24 m wide, 562 m2, on a barge, four turning
//   doors (designboom, kyungam architects). Shapes of the dome, the ball swing and the granite blocks in the water by eye off photos on Wikimedia Commons.
// White tent runs, deck edge and panelled sloping bank: Seoul Hangang Park, contents/669.do?mid=475 photos (2023),
// world.seoul.go.kr/service/amusement/hangang/8-yeouido/ and Etoday 2025-06-08, article 2476896. Tent spacing and framing estimated.
// ESTIMATES: all levels, number, places and size of the blocks, pale slopes, steps and stairs, colours, the paving of the channel, whether the ball swing still
//   hangs there (picture of about 2012). The sculpture from the film is left out: rights. The ground is levelled by scripts/fit-mulbit.mjs.
import { hash, tint, mix } from './kit.js';
export const id = 'mulbit', R = 330, FINE = 75;
const { sin, cos, PI, hypot, min, max, atan2, floor, round, abs } = Math;
export const WY = 3.55, DIR = [.788, -.6157], O = [-4391.3, 4016], SKEW = .4, YAW = atan2(-DIR[1], DIR[0]), BASE = 7.3, FL = BASE + .12, WATER = FL + .15, RIM = BASE + .32;
export const UP = { s0: 0, s1: 122, v0: -20.5, v1: 19.5 }, LOW = { s0: 130, s1: 150, v0: -27, v1: 18 }, FALL = { v0: -15, v1: 7, n: 13, run: 2.6, drop: .27, s: 150 };
/** place of (s, v): metres from the land end of the basin towards the river, and across it, + towards Mapo Bridge. The ends of the basin are slanted */
export const at = (s, v) => { const u = s + SKEW * v; return [O[0] + u * DIR[0] - v * DIR[1], O[1] + u * DIR[1] + v * DIR[0]]; };
export const local = (x, z) => { const a = x - O[0], b = z - O[1], v = -a * DIR[1] + b * DIR[0]; return [a * DIR[0] + b * DIR[1] - SKEW * v, v]; };
// granite blocks that rise out of the water: s, v, length, width, turn, height at the low and the high end
export const BLOCKS = [[13, 9, 8, .95, .12, .02, .42], [21, -8, 3.4, .9, -.2, .3, .42], [30, 3, 7.5, 1, .3, .02, .45], [38, -14, 3.2, .9, .1, .34, .4], [47, 12, 8.5, .95, -.15, .02, .45], [56, -5, 3.4, 1, .25, .32, .42], [64, 7, 3, .9, -.3, .34, .42], [71, -13, 8, .95, .2, .02, .42], [82, 2, 3.4, .95, -.1, .3, .44], [91, 13, 7, .9, .15, .02, .4], [99, -7, 8, 1, -.22, .02, .45], [110, 6, 3.4, .95, .2, .32, .42]];
export const stairY = s => (s < FALL.s ? RIM : RIM - FALL.drop * min(FALL.n, floor((s - FALL.s) / FALL.run) + 1));
/** the ground is as the square needs it; without the repair nothing can stand here */
export const level = H => [[4, -18], [30, 0], [60, 17], [90, -10], [120, 10], [140, 0]].every(p => abs(H(...at(...p)) - BASE) < .25);
export const korea = (t = Date.now()) => new Date(t + 324e5);
/** water stands in the basin: April to October, not on Mondays when it is emptied and cleaned, on Fridays from 18:00 */
export function filled(m, day, hour) { return m >= 4 && m <= 10 && day !== 1 && (day !== 5 || hour >= 18) && hour >= 10 && hour < 22; }
/** the fountain runs: half an hour from the full hour, 12, 17 to 20 o'clock, in July and August every hour from 12 to 21 */
export function running(m, day, hour) { const h = floor(hour); return filled(m, day, hour) && hour - h < .5 && (m === 7 || m === 8 ? h >= 12 && h <= 21 : h === 12 || h >= 17 && h <= 20); }
/** a show on the floating stage with the front doors open: Fridays and Saturdays from April to October, not in the rains of July and August; the hours are an estimate */
export const onStage = (m, day, hour) => m >= 4 && m <= 10 && m !== 7 && m !== 8 && (day === 5 || day === 6) && hour >= 19 && hour < 21;
export const STAGE = { x: -4411.5, z: 3792.4, n: [-.196, .9806], y: 4.3 };
export const SWING = { x: STAGE.x + STAGE.n[0] * 42 + .9806 * 2, z: STAGE.z + STAGE.n[1] * 42 + .196 * 2, yaw: atan2(-STAGE.n[0], -STAGE.n[1]), r: 1.55, pad: 5.2 }; // looks at the stage
export const BUSK = { s: 109.5, v: -28.3 }, BOARDS = [[-.18, 15], [123, -8]]; // where a street musician stands on the deck, facing the basin; the two boards with the hours
const CANAL = [[-4186.4, 4011.5], [-4206.4, 3994.5], [-4218.4, 3983.5], [-4230.4, 3974.5], [-4244.4, 3964.5]];

const GREY = [.5, .5, .48], DARK = [.36, .365, .36], WET = [.24, .28, .29], PALE = [.7, .69, .65], CREAM = [.77, .76, .72], JOINT = [.3, .3, .29], WOOD = [.45, .34, .25], GAP = [.2, .16, .13], BRICK = [.36, .2, .16], ZINC = [.6, .6, .57], WHITE = [.84, .86, .85], RIB = [.74, .83, .8], IRON = [.17, .19, .21], OAK = [.66, .33, .16], KEY = [.82, .82, .79], EBONY = [.09, .09, .1], LAMP = [.75, .9, 1];
const now = () => { const k = korea(), g = globalThis.__game, h = g?.hour ?? g?.clockH?.(); return { m: k.getUTCMonth() + 1, day: k.getUTCDay(), h: Number.isFinite(h) ? h : (Date.now() / 36e5 + 9) % 24 }; };

export async function load() {
  const S = [], add = (k, s, v, r, o) => { const [x, z] = at(s, v); S.push({ k, x, z, r, ...o }); };
  add('steps', -16, 0, 26); for (let i = 0; i < 3; i++) add('basin' + i, 20.5 + i * 41, -3, 30, { a: i * 41, b: i === 2 ? 122 : (i + 1) * 41 });
  add('stairs', 157, -4, 38); S.push({ k: 'stage', x: STAGE.x, z: STAGE.z, r: 32 /* wider than it is, so that the dome is among the first things drawn on low settings */ }, { k: 'ball', x: SWING.x, z: SWING.z, r: 9 }, { k: 'channel', x: -4215, z: 3987, r: 38 });
  return S;
}
export function sites(D, x, z, r, env) {
  // the floor is dark and wet in the months with water (the water itself: public/sights/mulbit.js). The open stage replaces the closed one only where the caller can take
  //   the old one away again (env.swap, `was`: name of the other version)
  const t = now(), wet = t.m > 3 && t.m < 11 ? 1 : 0, show = env?.swap && onStage(t.m, t.day, t.h) ? 1 : 0, sun = t.m > 2 && t.m < 12 ? 1 : 0;
  return D.filter(s => hypot(s.x - x, s.z - z) < r + s.r).map(s => (/basin|stairs|channel/.test(s.k) ? { ...s, k: s.k + (wet ? '~' : '') + (sun ? '*' : ''), wet, sun } : s.k === 'stage' ? { ...s, k: show ? 'stage!' : 'stage', was: show ? 'stage' : 'stage!', show } : s));
}

// 윗면과 밑면은 각각 판이나 천막과 바닥에 닿는다. 사각 기둥의 네 면만 남긴다.
function post(S, x, z, y, top, w, d, c) {
  const a = x - w / 2, b = x + w / 2, p = z - d / 2, q = z + d / 2;
  S.quad([a, y, q], [b, y, q], [b, top, q], [a, top, q], c);
  S.quad([b, y, p], [a, y, p], [a, top, p], [b, top, p], c);
  S.quad([a, y, p], [a, y, q], [a, top, q], [a, top, p], c);
  S.quad([b, y, q], [b, y, p], [b, top, p], [b, top, q], c);
}

export function* build(site, env, out) {
  const F = out.far, N = out.near, H = env.H, kind = site.k.replace(/[^a-z]/g, ''), wet = site.wet;
  if (kind === 'stage') return yield* stage(site, out);
  if (kind === 'ball') return yield* ball(H, out);
  if (kind === 'channel') return yield* channel(H, out, wet);
  if (!level(H)) return;
  F.at(O[0], 0, O[1], YAW); N.at(O[0], 0, O[1], YAW);
  const p = (s, y, v) => [s + SKEW * v, y, v], h = (i, j, k = 1) => .93 + .1 * hash(round(i * 7), round(j * 7), k);
  const top = (S, s0, s1, v0, v1, h0, h1, c) => S.quad(p(s0, h0, v1), p(s1, h1, v1), p(s1, h1, v0), p(s0, h0, v0), c);
  const river = (S, s, v0, v1, lo, hi, c) => S.quad(p(s, lo, v1), p(s, lo, v0), p(s, hi, v0), p(s, hi, v1), c), land = (S, s, v0, v1, lo, hi, c) => S.quad(p(s, lo, v0), p(s, lo, v1), p(s, hi, v1), p(s, hi, v0), c);
  const right = (S, v, s0, s1, l0, l1, h0, h1, c) => S.quad(p(s0, l0, v), p(s1, l1, v), p(s1, h1, v), p(s0, h0, v), c), left = (S, v, s0, s1, l0, l1, h0, h1, c) => S.quad(p(s1, l1, v), p(s0, l0, v), p(s0, h0, v), p(s1, h1, v), c);
  // Project the tread onto the normal of its skew edge. Rounding down to .464 left slits
  // all the way to bare ground at the water stairs. Carry 3 mm across each seam.
  const across = (s0, s1, v0, v1, y, farY = y) => {
    const [x, z] = at((s0 + s1) / 2, v0), w = hypot(1, SKEW), L = (v1 - v0) * w, n = max(1, Math.ceil(L / 6));
    const row = Array.from({ length: n + 1 }, (_, i) => [L * i / n, (farY - y) * i / n]);
    out.path(x, z, y, atan2(-(DIR[1] * SKEW + DIR[0]), DIR[0] * SKEW - DIR[1]), row, (s1 - s0) / (2 * w) + .003, 0, SKEW);
  };
  const along = (s0, s1, v0, v1, y0, y1 = y0) => { const [x, z] = at(s0, (v0 + v1) / 2), L = s1 - s0, n = max(1, Math.ceil(L / 6)); out.path(x, z, 0, YAW, Array.from({ length: n + 1 }, (_, i) => [L * i / n, y0 + (y1 - y0) * i / n]), (v1 - v0) / 2 + .003, 0, -SKEW); };
  const stars = (s0, s1, v0, v1, n, y) => { N.mark(0, .75); for (let i = 0; i < n; i++) { const s = s0 + (s1 - s0) * hash(i, s0, 3), v = v0 + (v1 - v0) * hash(i, s0, 4), q = .05 + .04 * hash(i, s0, 5); top(N, s - q, s + q, v - q, v + q, y, y, LAMP); } N.mark(); };

  const board = ([s, v]) => { const [x, z] = at(s, v), u = s + SKEW * v, nx = DIR[1], nz = -DIR[0]; F.box(u, RIM, v, 1, 1.5, .1, IRON); N.box(u, RIM + .55, v - .056, .88, .84, .02, [.16, .36, .44]); out.text('물빛광장', x + nx * .075, z + nz * .075, nx, nz, .38, RIM + 1.1, .17, [.95, .97, .95]); out.text('분수 운영 시간', x + nx * .075, z + nz * .075, nx, nz, .36, RIM + .82, .1, [.95, .97, .95]); for (const e of [-.35, 0, .35]) out.solid(x + DIR[0] * e, z + DIR[1] * e, .14, RIM + 1.5); };
  // At the metre grid the two parallel paths are on the upper bank.
  // The landing heights are fitted estimates. Each tread follows the
  // cross slope at the top and joins the same level rim at the bottom.
  const raised = () => H(...at(-6, 0)) > BASE + 1;
  if (kind === 'steps' && raised()) {
    const edge = [-20.5, -11.5, 19.5], cap = [9.36, 9.38, 11.6];
    const ledge = i => i ? -3.8 + (i - 1) * (3.8 - .36) / 14 : -5.5;
    for (let i = 0; i < 15; i++) {
      const s = ledge(i), e = ledge(i + 1);
      const height = (j, k) => RIM + (cap[j] - RIM) * (15 - k) / 15;
      for (let j = 0; j < 2; j++) {
        const a = edge[j], b = edge[j + 1], l = height(j, i), r = height(j + 1, i);
        F.quad(p(s, r, b), p(e, r, b), p(e, l, a), p(s, l, a), tint(GREY, h(i, j)));
        F.quad(p(e, height(j + 1, i + 1), b), p(e, height(j, i + 1), a), p(e, l, a), p(e, r, b), DARK);
        // Keep the long landing as accurate as one short tread when
        // projecting a cross slope onto the normal of its skew edge.
        const spans = i ? 1 : 7;
        for (let k = 0; k < spans; k++) across(s + (e - s) * k / spans, s + (e - s) * (k + 1) / spans, a, b, l, r);
        if (!(i & 1)) N.quad(p(e - .08, r + .006, b), p(e - .025, r + .006, b), p(e - .025, l + .006, a), p(e - .08, l + .006, a), PALE);
      }
      const l = height(0, i), r = height(2, i);
      left(F, edge[0], s, e, BASE - .2, BASE - .2, l, l, DARK);
      right(F, edge[2], s, e, BASE - .2, BASE - .2, r, r, DARK);
      yield;
    }
    for (let j = 0; j < 2; j++)
      F.quad(p(-5.5, BASE, edge[j]), p(-5.5, BASE, edge[j + 1]), p(-5.5, cap[j + 1], edge[j + 1]), p(-5.5, cap[j], edge[j]), DARK);
    // The upper approach is a 2.6 m path. Keep it open from the
    // intersection and follow its gradient with two lines of handrail.
    for (const side of [-1, 1]) {
      let prev;
      for (let i = 0; i <= 5; i++) {
        const s = -18 - i * 4.8, v = 16.1 - .24 * (s + 27.1) + side * 1.56;
        const y = H(...at(s, v)), foot = p(s, y - .18, v), rail = p(s, y + .98, v);
        N.bar(foot, rail, .032, .032, 4, ZINC);
        if (prev) {
          N.bar(prev.rail, rail, .028, .028, env.low ? 4 : 5, ZINC);
          F.bar(prev.low, p(s, y + .09, v), .055, .055, 4, DARK);
        }
        prev = { rail, low: p(s, y + .09, v) };
      }
      yield;
    }
    return;
  }
  if (kind === 'steps') { // older, level ground between the steps and the basin
    for (let i = 0; i < 8; i++) {
      const s = -12 - i * 1.05, y = BASE + .34 + i * .3, c = tint(GREY, .86 + .07 * (i & 1)); river(F, s, -20.5, 19.5, y - .5, y, tint(DARK, 1.05));
      for (let v = -20.5; v < 19; v += 10) top(F, s - 1.05 - (i === 7 ? 1.6 : 0), s, v, v + 10, y, y, tint(c, h(s, v))); across(s - 1.05 - (i === 7 ? 1.6 : 0), s, -20.5, 19.5, y);
      if (i & 1) { N.quad(p(s - .1, y + .006, 19.5), p(s - .03, y + .006, 19.5), p(s - .03, y + .006, -20.5), p(s - .1, y + .006, -20.5), PALE); } yield;
    }
    for (const v of [-20.5, 19.5]) for (let i = 0; i < 8; i++) (v < 0 ? left : right)(F, v, -13.05 - i * 1.05, -12 - i * 1.05, BASE - .3, BASE - .3, BASE + .34 + i * .3, BASE + .34 + i * .3, DARK);
    for (let s = -22, y = BASE + 2.5; s > -44; s -= .95) { const g = max(H(...at(s, 12)), H(...at(s - .95, 12)), H(...at(s - .95, 20)), H(...at(s, 20))) + .06; y = max(y, g); river(F, s, 12, 20, y - .7, y, DARK); top(F, s - .95, s, 12, 20, y, y, tint(GREY, h(s, 1))); }
    yield; for (const v of [11.8, 20.2]) { let q = null; for (let s = -22; s >= -44; s -= 5.5) { const y = H(...at(s, v)) + .1, a = p(s, y + .95, v); N.bar(p(s, y - .2, v), a, .025, .025, 4, ZINC); if (q) N.bar(q, a, .025, .025, 5, ZINC); q = a; } }
    return;
  }

  // Pick once at construction. On a phone, leave room in the shared pool for the dome and ball.
  const compact = env.low;
  if (kind.startsWith('basin')) {
    const { a, b } = site, { v0, v1 } = UP, floorC = wet ? WET : GREY;
    // Streaks of pale stone running down the length of the basin, also visible in the dry square.
    const strip = [v0, -18, -17.1, -13, -11.4, -8, -6, -3.4, -2.6, 1, 3, 7, 8.3, 10.5, 13.5, 14.5, v1];
    const joint = tint(JOINT, wet ? .5 : 1), spans = compact ? 1 : 3;
    for (let j = 1; j < strip.length; j++) {
      const l = strip[j - 1], r = strip[j], c = mix(floorC, PALE, r - l < 1.7 ? .35 : .04);
      for (let i = 0; i < spans; i++) {
        const s = a + (b - a) * i / spans;
        top(F, s, s + (b - a) / spans, l, r, FL, FL, tint(c, h(s, l)));
      }
      if (j > 1) top(N, a, b, l - .019, l + .019, FL + .004, FL + .004, joint);
    }
    yield;
    for (let v = v0; v < v1; v += 5) along(a, b, v, v + 5, FL);
    for (let i = 1; i < 9; i++) {
      const s = a + (b - a) * i / 9;
      top(N, s - .014, s + .014, v0, v1, FL + .006, FL + .006, joint);
    }
    yield;
    stars(a + 1, b - 1, v0 + 1, v1 - 1, 46, FL + .012);
    // blocks of granite: one end lies under the water, the other is a seat
    for (const [s, v, L, W, turn, lo, hi] of BLOCKS) if (s >= a && s < b) {
      const [x, z] = at(s, v), y = q => FL + lo + (hi - lo) * q, w = W / 2; {
        const S = F; S.at(x, 0, z, YAW + turn); const P = (q, hh, e) => [(q - .5) * L, hh, e * w], c = tint(PALE, .92 + .1 * hash(s, v));
        S.quad(P(0, y(0), 1), P(1, y(1), 1), P(1, y(1), -1), P(0, y(0), -1), c); S.quad(P(0, FL - .05, 1), P(1, FL - .05, 1), P(1, y(1), 1), P(0, y(0), 1), tint(c, .74)); S.quad(P(1, FL - .05, -1), P(0, FL - .05, -1), P(0, y(0), -1), P(1, y(1), -1), tint(c, .74)); S.quad(P(1, FL - .05, 1), P(1, FL - .05, -1), P(1, y(1), -1), P(1, y(1), 1), tint(c, .68)); S.quad(P(0, FL - .05, -1), P(0, FL - .05, 1), P(0, y(0), 1), P(0, y(0), -1), tint(c, .68)); S.at(O[0], 0, O[1], YAW);
      }
      const ex = L / 2 * cos(turn), ez = -L / 2 * sin(turn), [q0, w0] = [x - ex * DIR[0] + ez * DIR[1], z - ex * DIR[1] - ez * DIR[0]]; out.path(q0, w0, 0, YAW + turn, [[0, y(0)], [L / 2, y(.5)], [L, y(1)]], w); yield;
    }
    // land side of Mapo Bridge: pale concrete planes that dip into the water, with grass between them
    const n = 3, D = (b - a) / n; for (let i = 0; i < n; i++) {
      const s0 = a + i * D + .6, s1 = a + (i + 1) * D - (i & 1 ? 3.6 : .6), hi = .75 + .75 * hash(i, a, 8), c = tint(CREAM, h(i, a)), y0 = FL - .05, y1 = RIM + hi, y2 = RIM + hi * .55;
      F.tri(p(s0, y0 + .02, v1 - 1.2), p(s0, y1, 27.5), p(s1, y2, 27.5), c); F.tri(p(s0, y0 + .02, v1 - 1.2), p(s1, y2, 27.5), p(s1, y0 + .02, v1 - 1.2), tint(c, .965));
      right(F, 27.5, s0, s1, BASE - .3, BASE - .3, y1, y2, tint(c, .8)); F.quad(p(s0, BASE - .3, v1 - 1.2), p(s0, BASE - .3, 27.5), p(s0, y1, 27.5), p(s0, y0 + .02, v1 - 1.2), tint(c, .76)); F.quad(p(s1, BASE - .3, 27.5), p(s1, BASE - .3, v1 - 1.2), p(s1, y0 + .02, v1 - 1.2), p(s1, y2, 27.5), tint(c, .84));
      const [x, z] = at((s0 + s1) / 2, v1 - 1.2), L = 28.7 - v1; out.path(x + DIR[0] * SKEW * L / 2, z + DIR[1] * SKEW * L / 2, 0, YAW - PI / 2, [[0, y0 + .02], [L / 2, (y0 + (y1 + y2) / 2) / 2], [L, (y1 + y2) / 2]], (s1 - s0) / 2 - 1.2);
      // The two stone planes meet on a diagonal. Split the joints there too, or their middles hover above the stone.
      for (let k = compact ? 2 : 1; k < 6; k += compact ? 2 : 1) {
        const q = k / 6, u = s0 + (s1 - s0) * q, foot = y0 + .02;
        const seam = (f, side) => p(u + side * .018, foot + .012 + f * (y2 - foot) + max(0, f - q) * (y1 - y2), v1 - 1.2 + f * L);
        for (const [lo, hi] of [[0, q], [q, 1]]) N.quad(seam(lo, -1), seam(hi, -1), seam(hi, 1), seam(lo, 1), tint(JOINT, 1.28));
      }
      if (i & 1) for (let k = 0; k < 5; k++) {
        const w = v1 + .2 + k * 1.5, y = RIM + k * .15, l = s1 + .1, r = s1 + 3.2;
        top(F, l, r, w, w + 1.5, y, y, tint(GREY, 1.05)); left(F, w, l, r, y - .4, y - .4, y, y, DARK);
        land(F, l, w, w + 1.5, BASE - .2, y, DARK); river(F, r, w, w + 1.5, BASE - .2, y, DARK);
        if (k === 4) right(F, w + 1.5, l, r, BASE - .2, BASE - .2, y, y, DARK);
        along(l, r, w, w + 1.5, y);
      }
      yield;
    }
    // timber deck on the other side, with a kerb to sit on
    const panel = (b - a) / (compact ? 1 : 6);
    for (let s = a; s < b - .1; s += panel) { const e = min(b, s + panel); for (let v = -30; v < -21; v += 2.375) top(F, s, e, v, v + 2.375, RIM, RIM, tint(WOOD, .88 + .2 * hash(s * 3, v * 3, 2))); }
    right(F, v0, a, b, FL - .05, FL - .05, RIM, RIM, tint(WOOD, .6)); left(F, -30, a, b, BASE - .4, BASE - .4, RIM, RIM, tint(WOOD, .55)); along(a, b, -30, v0, RIM);
    // 강 쪽 마지막 줄눈은 마감판 아래에 가려진다.
    for (let j = 1; j < 39; j++) {
      const v = -30 + j * .2375;
      top(N, a, b, v - .008, v + .008, RIM + .004, RIM + .004, GAP);
    }
    yield;
    // Stagger the short plank joints. Leave the cap next to the water a little lighter.
    for (let i = 1; i < 6; i++) {
      const u = a + (b - a) * i / 6;
      top(N, u - .012, u + .012, -30, -25.25, RIM + .006, RIM + .006, GAP);
      top(N, u + 2.988, u + 3.012, -25.25, v0, RIM + .006, RIM + .006, GAP);
    }
    top(N, a, b, v0 - .26, v0, RIM + .008, RIM + .008, tint(WOOD, 1.23));
    // The feeder path in -9,7 meets the deck at s=46.4. Keep the whole 2.6 m entrance open.
    for (let i = 0; i < 3; i++) {
      const s = a + 7 + i * 13.7 + (a === 41 && !i ? 1.65 : 0), u = s - 28.6 * SKEW;
      const q = at(s, -28.6);
      for (const e of [-.9, 0, .9]) {
        out.solid(q[0] + DIR[0] * e, q[1] + DIR[1] * e, .36, RIM + .44);
        if (e && !compact) post(F, u + e, -28.6, RIM, RIM + .32, .26, .47, DARK);
      }
      const gap = compact ? 0 : .32;
      F.box(u, RIM + gap, -28.6, 2.6, .44 - gap, .55, tint(WOOD, 1.15), { top: tint(WOOD, 1.3), bottom: !compact });
      if (compact) continue;
      for (const dz of [-.135, 0, .135]) {
        const v = -28.6 + dz, y = RIM + .444;
        N.quad([u - 1.3, y, v + .008], [u + 1.3, y, v + .008], [u + 1.3, y, v - .008], [u - 1.3, y, v - .008], GAP);
      }
      yield;
    }
    if (site.sun) {
      // The gap in the last run faces the street musician and the note lanes. People walk down the deck under the eaves.
      if (b === UP.s1) { yield* shade(out, compact, 84.5, 4, 5); yield* shade(out, compact, 112.2, 2, 4.3); }
      else yield* shade(out, compact, a + 2.3, 7, 5.2);
    }
    yield; if (!a || b === 122) { const s = a ? 122 : raised() ? -.36 : -2.4, e = a ? 124 : 0; top(F, s, e, v0 - 9.5, v1 + 1, RIM, RIM, PALE); river(F, e, a ? v0 - 9.5 : v0, a ? v1 + 1 : v1, (a ? BASE : FL) - .3, RIM, tint(PALE, .7)); land(F, s, a ? v0 : v0 - 9.5, a ? v1 : v1 + 1, (a ? FL : BASE) - .3, RIM, tint(PALE, .7)); across(s, e, v0 - 9.5, v1 + 1, RIM); for (let v = -28; v < 20; v += 3) top(N, s, e, v - .015, v + .015, RIM + .005, RIM + .005, JOINT); board(BOARDS[a ? 1 : 0]); }
    return;
  }

  // ---- the second basin and the stairs over which the water runs to the river
  const { v0, v1 } = LOW; for (let s = LOW.s0; s < LOW.s1 - .1; s += 5) for (let v = v0; v < v1; v += 5.625) top(F, s, s + 5, v, v + 5.625, FL, FL, tint(wet ? WET : GREY, h(s, v)));
  // Slanted ends let the entire strip stop at the first riser.
  for (let v = v0; v < v1; v += 5.625) along(LOW.s0, LOW.s1, v, v + 5.625, FL);
  stars(131, 149, v0 + 1, v1 - 1, 30, FL + .012); yield;
  top(F, 128, 130, v0 - 1, v1 + 1, RIM, RIM, PALE); land(F, 128, v0 - 1, v1 + 1, BASE - .3, RIM, tint(PALE, .7)); river(F, 130, v0, v1, FL - .1, RIM, tint(PALE, .7)); across(128, 130, v0 - 1, v1 + 1, RIM);
  const stone = tint(PALE, .965), first = RIM - FALL.drop;
  // 넓은 횡단부가 s=130까지 이어진다. 모서리에서 두 번 포개지던 1m 폭의 윗면을 잘라낸다.
  for (const [w0, w1, e] of [[v0 - 1, v0, -1], [v1, v1 + 1, 1]]) {
    top(F, LOW.s0, FALL.s, w0, w1, RIM, RIM, PALE);
    (e < 0 ? left : right)(F, e < 0 ? w0 : w1, 128, FALL.s, BASE - .4, first - 1, RIM, RIM, stone);
    (e < 0 ? right : left)(F, e < 0 ? w1 : w0, LOW.s0, FALL.s, FL, FL, RIM, RIM, stone);
    river(F, FALL.s, w0, w1, FL, RIM, stone);
    along(128, FALL.s, w0, w1, RIM);
  }
  yield;
  const banks = [[v0 - 1, FALL.v0 - .5], [FALL.v1 + .5, v1 + 1]];
  const walls = [[FALL.v0 - .5, FALL.v0], [FALL.v1, FALL.v1 + .5]];
  const channelFace = mix(wet ? WET : DARK, stone, wet ? .48 : .62);
  for (let i = 0; i < FALL.n; i++) {
    const s = FALL.s + i * FALL.run, y = RIM - (i + 1) * FALL.drop, w = y - .16, e = s + FALL.run;
    // 첫 관람 단은 수조 바닥에서 7cm만 내려간다. 밝은 돌의 끝단은 윗판과 한 평면에서 이어진다.
    const high = i ? y + FALL.drop : FL;
    for (const [a, b] of banks) {
      top(F, s, e - .095, a, b, y, y, tint(GREY, h(i, a) * 1.08));
      top(F, e - .095, e, a, b, y, y, PALE);
      river(F, s, a, b, y, high, tint(stone, h(i, a)));
      across(s, e, a, b, y);
    }
    if (!compact) for (const m of [-22, 13]) {
      top(N, s, e, m - .025, m + .025, y + .008, y + .008, JOINT);
      river(N, s + .008, m - .025, m + .025, y, high, tint(JOINT, 1.4));
    }
    top(F, s, e, FALL.v0, FALL.v1, w, w, tint(wet ? WET : DARK, h(i, 5)));
    river(F, s, FALL.v0, FALL.v1, w, i ? w + FALL.drop : FL, channelFace);
    across(s, e, FALL.v0, FALL.v1, w);
    for (const [k, m] of walls) {
      // 양쪽 칸막이 안쪽은 같은 낮은 수로 바닥에, 바깥쪽은 높은 관람 단에 닿는다.
      const t = y + .32, l = k < FALL.v0 ? y : w, r = k < FALL.v0 ? w : y;
      top(F, s, e, k, m, t, t, PALE);
      left(F, k, s, e, l, l, t, t, stone);
      right(F, m, s, e, r, r, t, t, stone);
      if (i) river(F, s, k, m, t, t + FALL.drop, stone);
      else land(F, s, k, m, FL, t, stone);
      across(s, e, k, m, t);
    }
    // 양 측면은 연속된 경사 기단 위에 단마다 삼각형 하나만 얹는다.
    F.tri(p(s, y, v0 - 1), p(e, y, v0 - 1), p(e, y - FALL.drop, v0 - 1), stone);
    F.tri(p(s, y, v1 + 1), p(e, y - FALL.drop, v1 + 1), p(e, y, v1 + 1), stone);
    yield;
  }
  const s = FALL.s + FALL.n * FALL.run, y = RIM - FALL.n * FALL.drop, end = y - FALL.drop;
  left(F, v0 - 1, FALL.s, s, first - 1, end - 1, first, end, stone);
  right(F, v1 + 1, FALL.s, s, first - 1, end - 1, first, end, stone);
  // 마지막 단의 가운데는 물길을 막지 않고 칸막이 끝과 관람석을 각각 닫는다.
  river(F, s, v0 - 1, v1 + 1, y - 1.4, y - .16, stone);
  for (const [a, b] of banks) river(F, s, a, b, y - .16, y, stone);
  for (const [k, m] of walls) river(F, s, k, m, y - .16, y + .32, stone);
}

// Tent runs from March to November share uprights. Keep the front and end posts at roof range even on a phone.
function* shade(out, compact, start, count, pitch) {
  const F = out.far, N = out.near, mid = -25.15, rear = mid - 2.55, front = mid + 2.55;
  const lo = RIM + 2.28, hi = lo + .23, pole = tint(WHITE, .88), cloth = [.93, .93, .9], edge = [.83, .85, .84];
  const x = i => start + SKEW * mid + pitch * i;
  for (let i = 0; i <= count; i++) {
    const u = x(i);
    for (const v of [rear, front]) {
      const foot = at(u - SKEW * v, v);
      const upright = compact && v === rear && i && i < count ? N : F;
      if (compact) upright.bar([u, RIM, v], [u, hi, v], .045, .045, 3, pole);
      else post(F, u, v, RIM, hi, .074, .074, pole);
      out.solid(...foot, .07, hi);
      // Small knee braces under the hem. The corners of adjacent bays meet at a single post.
      if (compact) continue;
      const e = i === 0 ? 1 : i === count ? -1 : v === front ? -1 : 1;
      N.bar([u, lo - .33, v], [u + .46 * e, lo + .06, v], .025, .025, 3, WHITE);
    }
    if (!compact) N.bar([u, lo + .04, rear], [u, lo + .04, front], .055, .055, 3, ZINC);
    if (i === count) break;
    const peak = [x(i + .5), hi + 1.28, mid], corners = [[u, hi, rear], [x(i + 1), hi, rear], [x(i + 1), hi, front], [u, hi, front]];
    for (let j = 0; j < 4; j++) {
      const a = corners[j], b = corners[(j + 1) % 4], c = [(a[0] + b[0]) / 2, hi - .08, (a[2] + b[2]) / 2];
      const outer = !compact && (!(j & 1) || (j === 1 ? i === count - 1 : !i));
      for (const [p, q] of outer ? [[a, c], [c, b]] : [[a, b]]) {
        F.tri(q, p, peak, p === a ? cloth : WHITE); F.tri(p, q, peak, tint(edge, [1.04, .82, .97, .88][j]));
        if (!outer) continue;
        const l = [p[0], lo, p[2]], r = [q[0], lo, q[2]];
        F.quad(p, q, r, l, edge); N.quad(l, r, q, p, ZINC);
      }
    }
    yield;
  }
}

function* stage(site, out) {
  const F = out.far, N = out.near, y = STAGE.y, yaw = atan2(STAGE.n[0], STAGE.n[1]), Y = y + .3; F.at(STAGE.x, 0, STAGE.z, yaw); N.at(STAGE.x, 0, STAGE.z, yaw);
  const ring = (a, b, n = 28) => Array.from({ length: n }, (_, i) => { const t = i / n * 2 * PI; return [a * cos(t), b * sin(t)]; });
  F.slab(ring(13, 11.9), y - .05, Y, BRICK, { top: tint(BRICK, 1.35) }); yield;
  // the shell: an arch 24 m wide over the middle, and on both sides a ribbed face that leans in to the opening
  const M = 18, arc = (a, b, z) => i => { const t = i / M * PI; return [a * cos(t), Y + b * sin(t), z]; }, OUT = [12, 11.2], IN = [9.6, 8.9], Z = 2.6, z1 = 4.9, bands = 7;
  for (let i = 0; i < M; i++) { const A = arc(...OUT, Z), B = arc(...OUT, -Z), n = k => { const t = k / M * PI, v = [cos(t) / OUT[0], sin(t) / OUT[1], 0], l = hypot(...v); return [v[0] / l, v[1] / l, 0]; }; F.quad(A(i), B(i), B(i + 1), A(i + 1), ZINC, [n(i), n(i), n(i + 1), n(i + 1)]); }
  for (const e of [1, -1]) {
    for (let b = 0; b < bands; b++) { const m = k => arc(OUT[0] + (IN[0] - OUT[0]) * k, OUT[1] + (IN[1] - OUT[1]) * k, e * (Z + (z1 - Z) * k)), A = m(b / bands), B = m((b + 1) / bands), c = tint(ZINC, b & 1 ? .8 : 1.06); for (let i = 0; i < M; i++) (e > 0 ? F.quad(A(i), A(i + 1), B(i + 1), B(i), c) : F.quad(A(i + 1), A(i), B(i), B(i + 1), c)); }
    yield; for (const [q, z] of [[OUT, Z], [IN, z1]]) { const A = arc(q[0] + .04, q[1] + .04, e * z); for (let i = 0; i < M; i++) (e > 0 ? F : N).bar(A(i), A(i + 1), .13, .13, 4, WHITE); }
    // glass doors: a quarter of a ball with pale steel ribs. During a show the two front ones are turned away
    const open = e > 0 && site.show, U = 12, V = 5, P = (i, j, k = 1) => { const t = i / U * PI, g = j / V * PI / 2, r = cos(g); return [IN[0] * k * cos(t) * r, Y + IN[1] * k * sin(g) * .985, e * (z1 + 5.6 * k * sin(t) * r)]; };
    for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) {
      if (open && i > 1 && i < U - 2) continue; const mid = i > 3 && i < U - 4 && j > 0 && j < 3, c = tint(mid ? [.5, .57, .6] : mix([.2, .25, .29], [.5, .58, .63], j / V), .9 + .2 * hash(i, j, e + 3)), a = P(i, j), b = P(i + 1, j), d = P(i + 1, j + 1), g = P(i, j + 1);
      F.mark(0, .1); e > 0 ? F.quad(b, a, g, d, c) : F.quad(a, b, d, g, c); F.mark();
    }
    yield; const S = e > 0 ? F : N; for (let i = 0; i <= U; i++) { if (open && i > 2 && i < U - 2) continue; for (let j = 0; j < V; j++) { S.bar(P(i, j, 1.006), P(i, j + 1, 1.006), .075, .06, 3, i === U / 2 ? IRON : RIB); if (i < U && e > 0 && j < V - 1 && !(open && i > 1 && i < U - 2)) S.bar(P(i + (i + j & 1), j, 1.006), P(i + 1 - (i + j & 1), j + 1, 1.006), .05, .05, 3, RIB); } } yield;
    if (open) { // the lit stage: back wall with a screen, boards, amplifiers
      F.mark(0, .5).quad([-9, Y, .6], [9, Y, .6], [7.4, Y + 6.2, .6], [-7.4, Y + 6.2, .6], [.26, .2, .36]); F.mark(0, 1).quad([-4.4, Y + 1.5, .66], [4.4, Y + 1.5, .66], [4.4, Y + 5.2, .66], [-4.4, Y + 5.2, .66], [.35, .5, .85]); F.mark(0, .35).box(0, Y, 4.6, 14, .5, 6.4, [.42, .3, .22]); F.mark();
      for (const x of [-6, 6]) F.box(x, Y + .5, 6.4, .8, 1.6, .7, [.08, .08, .09]); F.mark(0, 1); for (let i = -3; i <= 3; i++) F.box(i * 1.5, Y + 6.4, 4.4, .26, .2, .3, i & 1 ? [1, .6, .3] : [.5, .7, 1], { bottom: true }); F.mark();
    }
  }
  F.slab(ring(3.4, 3, 14), Y + 11.15, Y + 11.45, WHITE); F.bar([0, Y + 11.4, 0], [0, Y + 15, 0], .06, .03, 4, ZINC); // the disc on top with its mast
  for (const [x, z, r] of [[0, 0, 7], [8.4, 0, 3], [-8.4, 0, 3], [0, 8, 2.2], [0, -8, 2.2], [5, 6.5, 2.2], [-5, 6.5, 2.2], [5, -6.5, 2.2], [-5, -6.5, 2.2]]) out.solid(STAGE.x + cos(yaw) * x + sin(yaw) * z, STAGE.z - sin(yaw) * x + cos(yaw) * z, r, Y + 5);
}

/** the ball swing without its seat (that one moves: public/sights/mulbit.js). An open ball of steel hoops and bent wood; the front looks along +z */
function* ball(H, out) {
  const F = out.far, N = out.near, { x, z, yaw, r } = SWING, g = [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4], [3, 3], [-3, 3], [3, -3], [-3, -3]].map(([a, b]) => H(x + a, z + b)), Y = swingY(H); if (!swingFits(H)) return; F.at(x, 0, z, yaw); N.at(x, 0, z, yaw);
  const n = 16; F.slab(Array.from({ length: n }, (_, i) => [SWING.pad * cos(i / n * 2 * PI), SWING.pad * sin(i / n * 2 * PI)]), min(...g) - .3, Y, tint(PALE, .8), { top: PALE }); out.path(x - SWING.pad * .8 * cos(yaw), z + SWING.pad * .8 * sin(yaw), Y, yaw, [[0, 0], [SWING.pad * 1.6, 0]], SWING.pad * .8);
  const c = Y + r * .93, P = (a, h, k = 1) => [r * k * cos(h) * sin(a), c + r * k * sin(h), r * k * cos(h) * cos(a)], K = 10;
  for (const a of [.62, PI - .62, PI + .62, -.62, PI, PI / 2, -PI / 2]) for (let i = 0; i < K; i++) { const q = j => -1.2 + (PI / 2 + 1.2) * j / K; F.bar(P(a, q(i)), P(a, q(i + 1)), a === PI ? .045 : .06, a === PI ? .045 : .06, 4, IRON); } yield;
  for (let j = 0; j < 11; j++) { const h = -.95 + j * .2; for (const e of [1, -1]) for (let i = 0; i < 4; i++) { const a = k => e * (.72 + (PI - 1.44) * k / 4); (j & 1 ? N : F).bar(P(a(i), h, 1.02), P(a(i + 1), h, 1.02), .035, .035, 4, OAK); } } yield;
  for (let j = 0; j < 12; j++) { const h = -.8 + j * .15; for (let i = 0; i < 4; i++) { const a = k => PI - .62 + 1.24 * k / 4; N.bar(P(a(i), h), P(a(i + 1), h), .014, .014, 3, IRON); } }
  F.slab(Array.from({ length: 10 }, (_, i) => [.7 * cos(i / 5 * PI), .7 * sin(i / 5 * PI)]), Y, Y + .1, IRON); N.bar([-.95, c + r * .72, 0], [.95, c + r * .72, 0], .045, .045, 5, IRON);
  N.box(0, c + r * .9, r * .36, .8, .22, .04, tint(OAK, .5)); out.text('강바람 그네', x + sin(yaw) * r * .4, z + cos(yaw) * r * .4, sin(yaw), cos(yaw), .34, c + r * .93, .14, [.9, .85, .7]);
  const s = (a, k, w) => out.solid(x + sin(yaw + a) * r * k, z + cos(yaw + a) * r * k, w, c + r); for (const a of [PI, PI / 2, -PI / 2, PI - .8, PI + .8]) s(a, .95, .28);
  // two benches of the promenade beside it
  for (const e of [-1, 1]) { N.box(e * 3.6, Y, 1.2, 1.7, .42, .45, tint(WOOD, 1.1)); const q = [e * 3.6, 1.2]; for (const k of [-.55, 0, .55]) out.solid(x + cos(yaw) * (q[0] + k) + sin(yaw) * q[1], z - sin(yaw) * (q[0] + k) + cos(yaw) * q[1], .3, Y + .42); }
}
/** the pad evens out a gentle slope; where the bank is steeper there is no swing */
export const swingFits = H => { const g = [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]].map(([a, b]) => H(SWING.x + a, SWING.z + b)); return max(...g) - min(...g) < 2 && min(...g) > WY + 1; };
export const swingY = H => max(...[[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2], [4, 0], [-4, 0], [0, 4], [0, -4]].map(([a, b]) => H(SWING.x + a, SWING.z + b))) + .08;

function* channel(H, out, wet) { // the piano water channel: a shallow runnel between granite kerbs, slabs like the keys of a piano along it
  const F = out.far, N = out.near; let n = 0;
  for (let i = 0; i + 1 < CANAL.length; i++) {
    const [a, b] = [CANAL[i], CANAL[i + 1]], L = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], K = round(L / 4), W = (q, o) => [a[0] + t[0] * L * q / K - t[1] * o, a[1] + t[1] * L * q / K + t[0] * o]; F.at(0, 0, 0); N.at(0, 0, 0);
    const y = q => max(...[-1.4, -.5, .5, 1.4, 2.6].map(o => H(...W(q, o)))) + .1, V = (q, o, h) => { const w = W(q, o); return [w[0], y(q) + h, w[1]]; }, up = (S, q0, q1, o0, o1, h, c) => S.quad(V(q0, o1, h), V(q1, o1, h), V(q1, o0, h), V(q0, o0, h), c), side = (S, q0, q1, o, h0, h1, e, c) => (e > 0 ? S.quad(V(q0, o, h0), V(q1, o, h0), V(q1, o, h1), V(q0, o, h1), c) : S.quad(V(q1, o, h0), V(q0, o, h0), V(q0, o, h1), V(q1, o, h1), c));
    for (let q = 0; q < K; q++) {
      up(F, q, q + 1, -.6, .6, 0, wet ? [.2, .29, .31] : tint(DARK, .95 + .1 * hash(q, i))); for (const [o0, o1] of [[-1, -.6], [.6, 1]]) { up(F, q, q + 1, o0, o1, .22, PALE); side(F, q, q + 1, o0, -.5, .22, -1, tint(PALE, .7)); side(F, q, q + 1, o1, o1 > 0 ? .1 : -.05, .22, 1, tint(PALE, .7)); }
      up(F, q, q + 1, 1, 2.6, .12, KEY); side(F, q, q + 1, 2.6, -.5, .12, 1, tint(KEY, .7));
      for (let k = 0; k < 7; k++, n++) { const c = q + k / 7; up(N, c - .006, c + .006, 1, 2.6, .126, JOINT); if (n % 7 !== 0 && n % 7 !== 3) { const d = .036; up(F, c - d, c + d, 1, 2, .16, EBONY); side(N, c - d, c + d, 2, .12, .16, 1, EBONY); } }
    }
    yield; for (let q = 0; q < K; q++) { const w = W(q, 1.8), dy = y(q + 1) - y(q); out.path(w[0], w[1], y(q), atan2(-t[1], t[0]), [[0, .13], [L / K, dy + .13]], .8); }
  }
}
