// Neighbourhood nurseries and kindergartens (어린이집, 유치원) as seen from the street. They were ordinary houses and small public buildings
//   with nothing to tell them apart. Each now has a coloured dado and piers between its windows, a band over them with a cream board on it
//   whose round letters stand off one by one in faded colours, a glazed door in a coloured frame under a small canopy, guard rails before
//   the upper windows, and where there is ground before the wall a yard: poured rubber floor in two colours, a low picket fence of coloured
//   boards with a gate, a play house with a slide, a shade sail on four poles, a yellow waiting line and a yellow children sign at the gate.
//   Where: real places of the map (nurseries-data.js, scripts/build-nurseries.mjs). Only the kind of place is written, never a name.
//   Estimates (추정): the front wall, everything on it and in the yard, sizes, colours. The building too where the row says so.
//   Kept clear: the windows of the wall, real signs, roads and pavements, other buildings, poles, trees, parked cars, garden walls of
//   neighbours. A yard that is not free or falls more than SLOPE m is left out, and so is a front without free ground before it.
//   Frame of a front: x to the right as seen from the street, y up from the highest ground, z out of the wall.
//   Drawing: the shared street box pool (box-pool.js), +0 draw calls, 12 triangles a box. All of it within 45 m, no pickets, rails or
//   small things beyond, only the large shapes past 90 m. Fence, posts and play house are solid, the gate stands open.
import { boxPool } from './box-pool.js';
import { hash, isBldg, pip, parkedIn, swapExtra } from './alley-life.js';
import { bayLines, DOORS, DOORS_LIT } from './civic-fronts.js';
import { wallReader } from './house-gates.js';
import { clockHour } from '../props/shop-hours.js';
import { behind, nurseriesNear } from './nursery-places.js';
import { dropTurn, nextTurn } from '../lib/build-turn.js';

const { PI, sin, cos, abs, min, max, hypot, atan2, floor, ceil, round } = Math;
const FAR = 170, FAR_LOW = 100, MID = 90, NEAR = 45, MAX = 2600, SLOPE = .75;
const lin = a => a.map(v => v ** 2.2), tint = (c, k) => c.map(v => min(.9, v * k));
const CREAM = lin([.88, .85, .76]), WHITE = lin([.86, .86, .83]), STEEL = lin([.62, .63, .63]), KERB = lin([.62, .61, .58]), DARK = lin([.22, .23, .25]), YELLOW = lin([.88, .69, .16]), GLOW = [5.2, 0, 0];
// Faded after some summers: [dado, piers, door frame and canopy], fence and letters, floor, second floor colour. dull: share of grey in them.
const dull = (a, k) => { const g = a[0] * .35 + a[1] * .5 + a[2] * .15; return a.map(v => v + (g - v) * k); };
const LOOK = [
  { wall: [[.86, .75, .45], [.62, .74, .55], [.83, .55, .30]], set: [[.80, .42, .28], [.86, .69, .28], [.42, .62, .40], [.34, .53, .66]], fl: [.60, .36, .29], f2: [.42, .55, .40] },
  { wall: [[.64, .76, .60], [.87, .80, .56], [.40, .60, .44]], set: [[.38, .60, .42], [.87, .73, .34], [.82, .50, .30], [.45, .60, .70]], fl: [.40, .52, .39], f2: [.78, .66, .42] },
  { wall: [[.88, .72, .52], [.90, .84, .62], [.82, .50, .30]], set: [[.83, .50, .29], [.52, .66, .42], [.87, .72, .32], [.70, .40, .38]], fl: [.62, .42, .32], f2: [.75, .62, .42] },
  { wall: [[.66, .77, .80], [.89, .82, .58], [.36, .55, .68]], set: [[.35, .54, .68], [.87, .72, .33], [.80, .46, .32], [.48, .64, .44]], fl: [.36, .47, .56], f2: [.63, .42, .33] },
].map(o => ({ wall: o.wall.map(a => lin(dull(a, .22))), set: o.set.map(a => lin(dull(a, .3))), fl: lin(dull(o.fl, .3)), f2: lin(dull(o.f2, .3)) }));

// Letters in a unit cell, y up: 'o' x y r is a ring, the rest strokes x0 y0 x1 y1.
const GLYPH = {
  어: [['o', .3, .5, .2], [.8, .04, .8, .96], [.56, .5, .8, .5]],
  린: [[.12, .92, .56, .92], [.56, .92, .56, .73], [.12, .73, .56, .73], [.12, .73, .12, .53], [.12, .53, .6, .53], [.83, .4, .83, .97], [.22, .34, .22, .08], [.22, .08, .88, .08]],
  이: [['o', .32, .5, .22], [.83, .04, .83, .96]],
  집: [[.1, .9, .62, .9], [.36, .9, .1, .52], [.3, .74, .6, .52], [.83, .48, .83, .97], [.22, .38, .22, .06], [.83, .38, .83, .06], [.22, .23, .83, .23], [.22, .06, .83, .06]],
  유: [['o', .5, .74, .18], [.05, .4, .95, .4], [.34, .4, .34, .04], [.66, .4, .66, .04]],
  치: [[.26, .95, .46, .95], [.08, .77, .64, .77], [.36, .77, .08, .16], [.3, .52, .64, .16], [.84, .04, .84, .96]],
  원: [['o', .36, .8, .13], [.06, .53, .68, .53], [.36, .53, .36, .36], [.62, .42, .86, .42], [.86, .27, .86, .97], [.2, .27, .2, .07], [.2, .07, .88, .07]],
};
export const WORDS = ['어린이집', '유치원'];

// Boxes [x, y, z, sx, sy, sz, colour, level, tilt about x, roll, turn], level 0 always, 1 within MID, 2 within NEAR
export function maker(B = [], S = []) {
  const m = {
    B, S,
    box(x, y, z, sx, sy, sz, c, level = 0, tilt = 0, roll = 0, turn = 0) { B.push([x, y, z, sx, sy, sz, c, level, tilt, roll, turn]); },
    span(x, y0, y1, z0, z1, w, c, level = 0) { m.box(x, (y0 + y1) / 2, (z0 + z1) / 2, w, y1 - y0, z1 - z0, c, level); },
    // bar in the plane x, y
    bar(x0, y0, x1, y1, z, t, deep, c, level) { const L = hypot(x1 - x0, y1 - y0) + t, a = atan2(y1 - y0, x1 - x0); if (abs(sin(a)) > abs(cos(a))) m.box((x0 + x1) / 2, (y0 + y1) / 2, z, t, L, deep, c, level, 0, a - PI / 2); else m.box((x0 + x1) / 2, (y0 + y1) / 2, z, L, t, deep, c, level, 0, a); },
    solid(x, z, hx, hz, top, more) { S.push([x, z, hx, hz, top, more]); },
  };
  return m;
}
// A word around x, y (middle) in letters of height h, each in its own colour
export function word(m, text, x, y, z, h, cols, level = 1) {
  const step = h * 1.1, T = h * .135;
  [...text].forEach((ch, i) => {
    const x0 = x + (i - (text.length - 1) / 2) * step - h / 2, y0 = y - h / 2, c = cols[i % cols.length];
    for (const g of GLYPH[ch]) {
      if (g[0] !== 'o') { m.bar(x0 + g[0] * h, y0 + g[1] * h, x0 + g[2] * h, y0 + g[3] * h, z, T, .044, c, level); continue; }
      for (let k = 0; k < 8; k++) { const a = k * PI / 4, r = g[3] * h, l = 2 * (r + T / 2) * Math.tan(PI / 8), flat = k % 4 === 2; m.box(x0 + g[1] * h + r * cos(a), y0 + g[2] * h + r * sin(a), z, flat ? l : T, flat ? T : l, .044, c, level, 0, flat ? 0 : a); }
    }
  });
}

// What hangs on the wall. w: half width, rows: window openings [y0, y1] of the storeys, lines: x of the lines between two windows, gap: wall
//   beside such a line up to the glass, bay: from line to line, tall: height of the wall, drop: how far the ground falls. Returns the door as { x, half }.
export function wallParts(m, { w, rows = [], lines = [], gap = .3, bay = 0, tall, drop = 0, kind = 0, seed = 1, room = 1.4 }) {
  const L = LOOK[floor(hash(seed, 3) * LOOK.length) % LOOK.length], r = q => hash(seed, 20 + q), [dado, pier, frame] = L.wall, foot = -drop - .3;
  // the storey at the street: the lowest row whose head is above a man
  let low = rows.findIndex(q => q[1] > 1.7);
  const win = low < 0 ? null : rows[low], up = low < 0 ? [] : rows.slice(low + 1), head = win ? win[1] : 2.45, next = up[0]?.[0] ?? tall - .1;
  // whole bays inside the front
  const xs = lines.filter(x => x > -w - .02 && x < w + .02).sort((a, b) => a - b), glazed = win && xs.length > 1;
  // band over the windows, the board on it
  const y0 = max(2.3, head + .04), y1 = min(next - .06, y0 + .86, tall - .05), high = y1 - y0;
  if (high < .3) return null;
  // door: on whole bays, not in the middle of a long front, so that the yard keeps one large part
  const spots = [];
  if (glazed) for (let i = 0; i < xs.length; i++) for (let j = i + 1; j < xs.length; j++) { const half = (xs[j] - xs[i]) / 2; if (half >= .95 && half <= 2.3) spots.push([(xs[i] + xs[j]) / 2, half]); }
  if (!spots.length) { if (glazed) return null; for (const e of [-1, 1]) spots.push([e * (w - 1.7), 1.25]); }
  const side = r(1) < .5 ? -1 : 1, want = side * max(0, w - 2.2);
  spots.sort((a, b) => abs(a[0] - want) + abs(a[1] - 1.3) - abs(b[0] - want) - abs(b[1] - 1.3));
  const [dx, half] = spots[0], pw = .24, clear = half * 2 - pw * 2, dh = min(2.5, y0 - .08);
  // painted dado under the windows and piers between them. Lines carry a pier as wide as the wall there.
  const cuts = [[-w, dx - half], [dx + half, w]].filter(q => q[1] - q[0] > .12);
  const sill = win ? max(.35, win[0] - .03) : .95;
  const q = dx - side * (half + .55);
  for (const [a, b] of cuts) m.span((a + b) / 2, foot, sill, 0, .036, b - a, dado);
  if (glazed) for (const [i, x] of xs.entries()) { const a = max(-w, x - gap + .05), b = min(w, x + gap - .05); if (b - a > .1 && (b < dx - half + .03 || a > dx + half - .03)) m.span((a + b) / 2, sill, y0, 0, .03, b - a, i % 2 ? pier : dado, 1); }
  // a plain wall: a row of painted squares at a child's height
  else for (const [a, b] of cuts) for (let x = a + .55, i = 0; x < b - .4; x += .9, i++) if (abs(x - q) > .62) m.box(x, 1.32 + (i % 2) * .16, .012, .42, .43, .024, L.set[i % 4], 1, 0, i % 2 ? PI / 4 : 0);
  m.span(0, y0, y1, 0, .05, w * 2, CREAM);
  m.span(0, y0 - .05, y0 + .03, 0, .09, w * 2, frame, 1);
  m.span(0, y1 - .03, y1 + .04, 0, .09, w * 2, frame, 1);
  // board: over the door if it fits there, else moved in from the end
  const text = WORDS[kind], h = min(.62, high - .16), long = text.length * h * 1.1 + .3, bx = max(-w + long / 2 + .1, min(w - long / 2 - .1, dx));
  word(m, text, bx, (y0 + y1) / 2 + .02, .1, h, L.set, 0);
  // the rest of the band carries a few painted dots
  for (let i = 0, x = -w + .5; x < w - .3; x += 1.15, i++) if (abs(x - bx) > long / 2 + .3) { const s = min(.24, high * .34); m.box(x, (y0 + y1) / 2 + (i % 2 ? .1 : -.08), .056, s, s + .01, .014, L.set[(i + 1) % 4], 1); m.box(x, (y0 + y1) / 2 + (i % 2 ? .1 : -.08), .058, s, s + .01, .014, L.set[(i + 1) % 4], 1, 0, PI / 4); }
  // door: dark hall, glazed leaves, frame, panel over it, canopy, step
  m.span(dx, -.02, dh, 0, .06, clear, DARK);
  m.B.push([dx, dh / 2, .1, clear + .02, dh, 'door', WHITE, 0, 0, 0, 0]);
  for (const e of [-1, 1]) m.span(dx + e * (half - pw / 2), foot, y0 - .02, 0, .3, pw, frame);
  m.span(dx, dh, y0 - .02, 0, .26, clear + .02, pier);
  const out = min(1.15, room - .1);
  m.span(dx, y0 - .12, y0 - .02, 0, out, half * 2 + .3, frame);
  for (const e of [-1, 1]) m.box(dx + e * (half - .05), y0 - .32, out * .36, .035, .035, out * .8, STEEL, 2, .5);
  m.box(dx, y0 - .15, out * .55, .3, .05, .3, GLOW, 1);
  m.span(dx, foot, .025, 0, min(.95, out), half * 2 + .1, KERB);
  // notice board and bell
  if (abs(q) < w - .4 && !glazed) { m.box(q, 1.5, .05, .62, .46, .03, WHITE, 1); m.box(q, 1.5, .068, .54, .38, .012, lin([.45, .55, .45]), 2); }
  m.box(dx + side * (half - pw / 2), 1.25, .312, .09, .15, .03, STEEL, 2);
  // guard rails before the windows of the upper storeys (falls of children: 추정 for the kind of rail)
  if (glazed) for (const [a, b] of up.slice(0, 2)) for (let i = 1; i < xs.length; i++) {
    const wide = xs[i] - xs[i - 1] - gap * 2 + .1, x = (xs[i] + xs[i - 1]) / 2;
    if (xs[i] - xs[i - 1] > bay * 1.1 || wide < .5 || b > tall) continue;
    const t = min(b - .08, a + .95);
    m.box(x, t, .11, wide, .038, .038, WHITE, 1);
    for (let k = 1; k < 5; k++) m.box(x, a + (t - a) * k / 5, .11, wide, .022, .022, WHITE, 2);
    for (const e of [-1, 1]) m.box(x + e * (wide / 2 - .02), (a + t) / 2, .08, .035, t - a, .09, WHITE, 2);
  }
  return { x: dx, half, side, look: L, y0 };
}

const gateAt = (w, x) => max(-w + 1.05, min(w - 1.05, x));
const TREAD = .28, steps = rise => rise > .16 ? ceil(rise / .17) : 1;
// The yard before the wall, D deep. step: how far the pavement before the gate lies below its floor. The floor lies level just above the highest ground.
export function yardParts(m, { w, D, drop = 0, step = 0, seed = 1, door }) {
  const { look: L } = door, foot = -drop - .25, r = q => hash(seed, 60 + q), top = .03;
  m.span(0, foot, top, .02, D - .02, w * 2 - .04, L.fl);
  // way from the gate to the door
  const gx = gateAt(w, door.x), gate = .72, big = door.x > 0 ? -1 : 1, z1 = D - .1;
  m.span(gx, top, top + .008, .95, z1, 1.5, tint(L.f2, 1.12), 1);
  // second colour: a round field under the slide and a smaller one
  const x0 = big > 0 ? gx + .95 : -w + .15, x1 = big > 0 ? w - .15 : gx - .95, room = x1 - x0, mid = (x0 + x1) / 2, R = min(room / 2 - .05, D / 2 - .15);
  const disc = (x, z, a, c, l) => { for (let i = 0; i < 5; i++) m.box(x, top + .004 + i * .003 + l, z, 2 * a * cos(PI / 10), .012, 2 * a * sin(PI / 10), c, 1, 0, 0, i * PI / 5); };
  if (R > .7) { disc(mid + (room / 2 - R) * .8, D / 2, R, L.f2, 0); if (room / 2 - R > .5) disc(mid - (room / 2 - .8) * .9, D * .62, .72, tint(L.set[1], .9), .018); }
  // kerb
  m.span(0, foot, top + .05, D - .12, D, w * 2, KERB, 1);
  for (const e of [-1, 1]) m.span(e * (w - .06), foot, top + .05, .02, D - .12, .12, KERB, 1);
  // fence: posts and two rails, boards of four colours. The gate posts are a little taller.
  const H = 1.06, line = (a, b, z, along) => { // from a to b along x at z, or along z at x = z
    const len = b - a; if (len < .3) return;
    const n = max(1, ceil(len / 1.7)), put = (s, y, d, l, h, t, c, level) => along ? m.box(z + d, y, s, t, h, l, c, level) : m.box(s, y, z + d, l, h, t, c, level);
    for (let i = 0; i <= n; i++) put(a + len * i / n, (H + top) / 2, 0, .055, H - top, .055, STEEL, 0);
    for (const y of [.24, .86]) put((a + b) / 2, y, 0, len, .048, .03, WHITE, 0);
    const k = floor(len / .23), g = along ? -.032 * Math.sign(z) * -1 : .032;
    for (let i = 0; i < k; i++) { const s = a + len * (i + .5) / k, tall = .82 + (i % 2) * .1; put(s, .13 + tall / 2, g, .115, tall, .022, L.set[i % 4], i % 3 ? 2 : i % 2 ? 1 : 0); }
    if (along) m.solid(z, (a + b) / 2, .06, len / 2, H); else m.solid((a + b) / 2, z, len / 2, .06, H);
  };
  const zf = D - .06;
  line(-w + .06, gx - gate - .1, zf, false); line(gx + gate + .1, w - .06, zf, false);
  for (const e of [-1, 1]) line(.12, D - .1, e * (w - .06), true);
  const frame = L.wall[2], GH = 1.32;
  for (const [i, e] of [-1, 1].entries()) { const x = gx + e * (gate + .06); m.span(x, foot, GH, zf - .07, zf + .07, .14, frame); m.box(x, GH + .07, zf, .2, .14, .21, L.set[i], 1); m.solid(x, zf, .08, .08, GH); }
  // steps where the pavement lies lower than the floor
  for (let i = 1, n = steps(step); i < n; i++) m.span(gx, foot - .1, top - step * i / n, D - .02, D + i * TREAD, gate * 2 + .2, i % 2 ? KERB : tint(KERB, .93));
  // the leaf stands open against the inside of the fence
  const lx = gx - big * -1 * (gate + .02);
  m.box(lx, .62, zf - .78, .035, .06, 1.36, WHITE, 1); m.box(lx, 1.02, zf - .78, .035, .06, 1.36, WHITE, 1); m.box(lx, .2, zf - .78, .035, .06, 1.36, WHITE, 1);
  for (let i = 0; i < 7; i++) m.box(lx, .62, zf - .16 - i * .207, .03, .9, .06, L.set[i % 4], i % 3 ? 2 : 1);
  m.solid(lx, zf - .78, .04, .68, 1.05);
  // yellow line to wait behind, inside the gate
  m.span(gx, top + .008, top + .016, zf - .52, zf - .4, 1.5, YELLOW, 1);
  // children sign on the fence: a yellow board stood on its corner, two dark figures. No words.
  const sx = gx + big * (gate + .75);
  if (abs(sx) < w - .4) {
    m.box(sx, 1.02, zf + .075, .44, .45, .02, YELLOW, 1, 0, PI / 4); m.box(sx, 1.02, zf + .066, .49, .5, .02, DARK, 2, 0, PI / 4);
    for (const [e, s] of [[-1, 1], [1, .82]]) { const x = sx + e * .075, y = .92; m.box(x, y + .235 * s, zf + .088, .055, .055, .01, DARK, 2, 0, PI / 4); m.box(x, y + .125 * s, zf + .088, .07, .13 * s, .01, DARK, 2); for (const q of [-1, 1]) m.box(x + q * .022, y, zf + .088, .022, .12 * s, .01, DARK, 2, 0, q * .25); }
  }
  const back = 1.25; // nothing right before the wall
  // play house with a slide along the wall, its end away from the way in
  if (room > 3.3 && D > 3.6) {
    const c = L.set, k = -big, cx = mid + (room / 2 - 1.0) * big, z = max(back + .55, min(D - 1.1, D * .56)), deck = .72, a = .44;
    for (const p of [-1, 1]) for (const q of [-1, 1]) m.box(cx + p * a, .98, z + q * a, .085, 1.9, .085, c[0]);
    m.box(cx, deck, z, .98, .07, .98, tint(L.f2, .9));
    for (const q of [-1, 1]) { m.box(cx, 2.1, z + q * .3, 1.2, .05, .78, c[1], 0, q * .62); m.box(cx, 1.02, z + q * a, .82, .52, .04, c[2], 0); m.box(cx, 1.06, z + q * (a + .024), .26, .26, .014, CREAM, 2, 0, PI / 4); m.box(cx, .36, z + q * a, .82, .5, .035, c[3], 1); }
    m.box(cx + big * a, 1.02, z, .04, .52, .82, c[3], 1);
    // slide: bed and two cheeks, a level end
    const s0 = cx + k * (a + .04), s1 = s0 + k * 1.25, ang = atan2(deck - .2, 1.25), len = hypot(1.25, deck - .2);
    m.box((s0 + s1) / 2, (deck + .2) / 2 + .02, z, len, .035, .44, c[1], 0, 0, -k * ang);
    for (const q of [-1, 1]) m.box((s0 + s1) / 2, (deck + .2) / 2 + .09, z + q * .23, len, .17, .035, tint(c[1], .88), 1, 0, -k * ang);
    m.box(s1 + k * .16, .2, z, .36, .035, .44, c[1], 1); m.box(s1 + k * .2, .1, z, .05, .2, .34, STEEL, 2);
    m.solid(cx, z, .52, .52, 2.2); m.solid((s0 + s1) / 2, z, .7, .27, .5);
    // shade sail over the slide: three cloths that sag between four poles
    const hw = min(room / 2 - .15, 1.75), zc = (back + D - .5) / 2, hz = (D - .5 - back) / 2, y = 2.85, sag = .16;
    if (hz > .8) {
      const cloth = tint(r(4) < .5 ? CREAM : lin([.80, .80, .70]), .95);
      for (let i = -1; i < 2; i++) m.box(mid, y + .12 - (i ? .06 : sag) , zc + i * hz * .66, hw * 2, .018, hz * .68, tint(cloth, 1 - (i + 1) * .04), 0, i * -.13);
      for (const p of [-1, 1]) for (const q of [-1, 1]) { m.box(mid + p * (hw + .06), 1.52, zc + q * (hz + .04), .075, 3.0, .075, STEEL); m.solid(mid + p * (hw + .06), zc + q * (hz + .04), .05, .05, 3); }
    }
  } else if (room > 1.7) {
    // too small for a slide: a sand box with a lid and a low bench
    const z = D - .95, c = L.set;
    m.box(mid, .16, z, min(1.5, room - .3), .3, .9, c[2]); m.box(mid, .325, z, min(1.6, room - .2), .05, 1, c[1]); m.solid(mid, z, .75, .45, .35);
  }
  // planter boxes by the wall
  const px = big * (w - .75);
  if (abs(px - door.x) > door.half + .7) { m.box(px, .2, .42, .9, .34, .34, L.set[0], 1); m.box(px, .42, .42, .82, .16, .26, lin([.33, .42, .24]), 1); }
  return { gate: gx };
}

// Free ground? at(x, z) -> [world x, world z]; bad(x, z, r) -> true where something stands. Checks every half metre.
export function clearGround(at, w, D, bad) {
  for (let x = -w; x <= w + 1e-6; x += w * 2 / ceil(w * 4)) for (let z = .55; z <= D + .06; z += .5) if (bad(...at(x, min(z, D)), .12)) return false;
  return true;
}

export function createNurseries({ THREE }, scene, relief) {
  const G = () => globalThis.__game, made = new Map(), PM = new Float32Array(MAX * 16), PC = new Float32Array(MAX * 3);
  const M = new THREE.Matrix4(), T = new THREE.Matrix4(), Q = new THREE.Matrix4(), S = new THREE.Vector3(), E = new THREE.Euler();
  // rects: the fronts as boards of wall-signs.js, so that no outdoor unit hangs over them
  const stats = globalThis.__nurseries = { list: [], left: [], boxes: 0, ms: 0, rects: [], rev: 0, off: false }; // off: for comparisons
  const low = new URLSearchParams(globalThis.location?.search).get('lowspec') === '1', parked = new Map();
  let pool = null, dead = false, key = '', job = null, raf = 0, colls = [];

  const cars = (tx, tz) => { const k = tx + ',' + tz; if (!parked.has(k)) { parked.set(k, null); parkedIn(tx, tz).then(a => parked.set(k, a || []), () => parked.set(k, [])); } return parked.get(k); };
  function* compute(row) {
    const [ax, az, ux, uz, W, D, kind] = row, g = G(), st = g.streamer, H = g.heightAt, nx = uz, nz = -ux, w = W / 2;
    const tx = floor(ax / 500), tz = floor(az / 500), [ix, iz] = behind(row);
    let own = null, home = '';
    for (const [k, list] of st.collider.byChunk) { const [a, b] = k.split(','); if (abs(a - tx) < 2 && abs(b - tz) < 2) own ||= list.find(b => isBldg(b) && ix > b.x0 && ix < b.x1 && iz > b.z0 && iz < b.z1 && pip(ix, iz, b.pts) && (home = k)); }
    if (!own) return 'no building';
    const F = relief.faces(home); if (!F) return null; // walls not read yet
    const [hx, hz] = home.split(',').map(Number), { faceAt, free } = yield* wallReader(F, st.collider, hx, hz);
    // local x, seen from the street, runs against u
    const at = (x, z) => [ax - ux * x + nx * z, az - uz * x + nz * z], P = own.pts, n = P.length / 2;
    let B = null, face = false;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, x = P[i * 2], z = P[i * 2 + 1], dx = P[j * 2] - x, dz = P[j * 2 + 1] - z, L = hypot(dx, dz), t = L ? ((ax - x) * dx + (az - z) * dz) / L : 0;
      if (L < 5 || t < 0 || t > L || abs((ax - x) * dz - (az - z) * dx) / L > .3) continue;
      const f = faceAt(x + dx / 2, z + dz / 2);
      if (!f) break;
      if (f[0][f[1] + 10] > .8) return 'another front';
      face = true; B = bayLines(...f, x, z, dx / L, dz / L, L);
      B.x = B.lines.map(s => -((x + dx / L * s - ax) * ux + (z + dz / L * s - az) * uz));
      break;
    }
    if (!face && F.length === 0) return null;
    const lots = []; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (abs(ax - (tx + i + .5) * 500) < 270 && abs(az - (tz + j + .5) * 500) < 270) { const a = cars(tx + i, tz + j); if (!a) return null; lots.push(...a); }
    yield;
    // what stands around: poles, lamps, trees, garden walls of the neighbours, cars that are parked for good
    const spots = [];
    const spot = (x, z, r) => { if (hypot(x - ax, z - az) < 24) spots.push([x, z, r]); };
    for (const q of g.streetPoles?.items || []) spot(q.x, q.z, .35);
    for (const q of g.streetlights?.lamps || []) spot(q.x, q.z, .35);
    for (const q of st.boulevardTrees || []) spot(q.x, q.z, .7);
    for (const q of g.busStops?.stops || []) spot(q.x, q.z, 3);
    for (const q of g.civicProps?.items || []) if (q.s?.[1] === 2.1 && q.s[2] === .19) for (const e of [-.5, -.25, 0, .25, .5]) spot(q.x + cos(q.yaw) * q.s[0] * e, q.z - sin(q.yaw) * q.s[0] * e, .5);
    for (const [x, z, a, b] of lots) for (const e of [-1.7, -.6, .6, 1.7]) spot(x + a * e, z + b * e, 1);
    yield;
    const solid = { x: 0, z: 0 }, bad = (x, z, r) => {
      if (!free(x, z) || st.collider.kindAt(x, z) || spots.some(q => hypot(q[0] - x, q[1] - z) < q[2] + r)) return true;
      solid.x = x; solid.z = z;
      for (const q of st.collider.nearbyProps?.(solid) || []) if (!q.nursery && x > q.x0 - r && x < q.x1 + r && z > q.z0 - r && z < q.z1 + r) return true;
      return false;
    };
    const fall = d => { let lo = 1e9, hi = -1e9; for (const x of [-w, -w / 2, 0, w / 2, w]) for (const z of d ? [.3, d / 2, d] : [.3, 1.2]) { const y = H(...at(x, z)); lo = min(lo, y); hi = max(hi, y); } return [hi, hi - lo]; };
    let deep = D && clearGround(at, w, D, bad) ? D : 0, [y, drop] = fall(deep);
    // the steps before the gate take from the yard what they need beyond the free strip of .3 m
    const rise = () => { let q = 1e9; for (const x of [-w * .85, 0, w * .85]) q = min(q, H(...at(x, deep + .3))); return y + .05 - q; };
    if (deep) { deep -= max(0, steps(rise()) - 2) * TREAD; [y, drop] = fall(deep); if (deep < 3.2) deep = 0; }
    if (deep && (drop > SLOPE || rise() > .85)) { deep = 0; [y, drop] = fall(0); }
    if (!deep && (drop > .6 || !clearGround(at, w, 1.2, bad))) return 'not free';
    yield;
    y += .02;
    const tall = own.top - (own.ridge ? own.ridge[4] : 0) - y, seed = round(ax * 4) * 7919 + round(az * 4), m = maker();
    const door = wallParts(m, { w, rows: B?.rows.map(q => q.map(v => v - y)), lines: B?.x, gap: B?.gap, bay: B?.bay, tall, drop, kind, seed, room: deep || 1.4 });
    if (!door) return 'no room on the wall';
    if (deep) yardParts(m, { w, D: deep, drop, step: y + .03 - H(...at(gateAt(w, door.x), deep + .3)), seed, door });
    const solids = m.S.map(([x, z, a, b, top]) => {
      const pts = new Float32Array([[-a, -b], [a, -b], [a, b], [-a, b]].flatMap(q => at(x + q[0], z + q[1]))), X = [0, 2, 4, 6].map(i => pts[i]), Z = [1, 3, 5, 7].map(i => pts[i]);
      return { pts, x0: min(...X), x1: max(...X), z0: min(...Z), z1: max(...Z), top: y + top, spark: 1, nursery: 1 };
    });
    if (deep) { const pts = new Float32Array([[-w, .02], [w, .02], [w, deep], [-w, deep]].flatMap(q => at(...q))), X = [0, 2, 4, 6].map(i => pts[i]), Z = [1, 3, 5, 7].map(i => pts[i]); solids.push({ pts, x0: min(...X), x1: max(...X), z0: min(...Z), z1: max(...Z), top: y + .03, walkableRoof: true, ledge: 1, lb: y + .03, nursery: 1 }); }
    return { row, x: ax, y, z: az, yaw: atan2(nx, nz), W, D: deep, B: m.B, solids, top: door.y0 + .9, nx, nz };
  }

  function draw(px, pz) {
    const R = low || G().mobile?.lowSpecActive ? FAR_LOW : FAR, near = [], hour = clockHour() ?? 12, open = hour > 7 && hour < 19.6, now = [];
    for (const t of made.values()) if (t.r?.B) { const d = hypot(t.r.x - px, t.r.z - pz); now.push(...t.r.solids); if (d < R) near.push([d, t.r]); }
    near.sort((a, b) => a[0] - b[0]);
    let n = 0;
    for (const [d, q] of stats.off ? [] : near) {
      const level = d < NEAR ? 2 : d < MID ? 1 : 0;
      T.makeRotationY(q.yaw).setPosition(q.x, q.y, q.z);
      for (const [x, y, z, sx, sy, sz, c, l, tilt, roll, turn] of q.B) {
        if (l > level || n >= MAX) continue;
        // turned half round: smooth paint, without the chips and rust of street furniture (box-surface.js)
        M.makeRotationFromEuler(E.set(tilt, turn, 0)).multiply(Q.makeRotationZ(roll + (cos(roll) > 0 ? PI : 0))).setPosition(x, y, z).premultiply(T).scale(S.set(sx, sy, sz === 'door' ? open ? DOORS_LIT : DOORS : sz)).toArray(PM, n * 16);
        PC.set(c[0] > 4 && !open ? STEEL : c, n * 3); n++;
      }
    }
    const ex = G().streamer.collider;
    swapExtra(ex, colls, now); colls = now;
    stats.boxes = n; stats.list = near.map(a => a[1]);
    if (n || pool) (pool ||= boxPool(THREE, scene)).set('nurseries', PM, PC, n);
  }
  // the counts of things that arrive late: a front is laid out again when they change
  const around = g => (g.streetPoles?.items?.length || 0) + ',' + (g.streetlights?.lamps?.length || 0) + ',' + (g.civicProps?.items?.length || 0) + ',' + (g.streamer.boulevardTrees?.length || 0);
  function pump() {
    raf = 0;
    const g = G(), st = g?.streamer, P = g?.camera?.position;
    if (dead || !P || !st?.collider?.byChunk || !g.heightAt) return;
    const t0 = performance.now(), sum = around(g);
    let changed = false;
    if (!job) {
      const rows = nurseriesNear(P.x, P.z, FAR + 30);
      for (const [row] of made) if (!rows.includes(row)) { made.delete(row); changed = true; }
      for (const row of rows) {
        const F = relief.faces(floor(row[0] / 500) + ',' + floor(row[1] / 500)), own = st.collider.byChunk.get(floor(row[0] / 500) + ',' + floor(row[1] / 500)), t = made.get(row);
        if (F && own && (!t || t.F !== F || t.own !== own || t.sum !== sum || t.r === null && t0 > t.at + 2000)) { job = { row, F, own, sum, gen: compute(row) }; break; }
      }
    }
    while (job) {
      const r = job.gen.next();
      if (r.done) { made.set(job.row, { ...job, gen: null, r: r.value, at: t0 }); job = null; changed = true; }
      if (performance.now() - t0 > 1.5) break;
    }
    if (changed) {
      stats.left = [...made].filter(([, t]) => typeof t.r === 'string').map(([row, t]) => [t.r, row]);
      const rects = [...made.values()].filter(t => t.r?.B).flatMap(({ r }) => [r.x, r.z, r.y - .5, r.y + r.top, r.W / 2, r.nx, r.nz]);
      if (rects.join() !== stats.rects.join()) { stats.rects = rects; stats.rev++; }
    }
    if (made.size || pool) {
      const next = round(P.x / 6) + ',' + round(P.z / 6) + ',' + floor((clockHour() ?? 12) * 10) + stats.off;
      if (changed || next !== key) { key = next; draw(P.x, P.z); }
    }
    stats.ms = max(stats.ms, performance.now() - t0);
    if (job) raf = nextTurn(pump);
  }
  const timer = setInterval(() => { if (!raf && !dead) raf = nextTurn(pump); }, 500);
  return { dispose() {
    dead = true; clearInterval(timer); dropTurn(raf); made.clear();
    const ex = G()?.streamer?.collider; if (ex) swapExtra(ex, colls, []); colls = [];
    if (pool) { pool.clear('nurseries'); pool.release(); pool = null; }
    delete globalThis.__nurseries;
  } };
}
