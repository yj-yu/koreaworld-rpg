// The wood of an old tree and what is set up round it: bole with grown together flutes, limbs, cushions of juniper, props and stone pillars, fence of
// field stones, notice board, golden rope (geumjul) and the table of a village rite. Everything goes into the shared mesh of public/nature (no draw call).
// Sizes of props, fence, board, rope and table are ESTIMATED.
import { hash, mix, tint } from '../nature/kit.js';
import { roots, tube } from '../nature/tree-details.js';
import { INNER, SPECIES } from './species.js';

const { cos, sin, min, max, round, hypot, atan2, PI } = Math;
const STEEL = [.36, .4, .35];
const GRANITE = [.56, .54, .5];
const STRAW = [.73, .62, .38];
const PAPER = [.93, .92, .88];
const UP = Array(4).fill([0, 1, 0]);

export function wood(far, tree, form, x, y, z) {
  const col = SPECIES[tree.sp].bark;
  const { r, top, bend } = form;
  const lean = hash(tree.no, 31) * 2 * PI;
  far.at(x, y, z);
  const rows = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const flare = 1 + .5 * (1 - min(1, t * 4)) ** 2 - .24 * t;
    const off = bend * top * t * t;
    rows.push([cos(lean) * off, (top + .45) * t - .45, sin(lean) * off, r * flare, 1.6 - t]);
  }
  tube(far, rows, r > .8 ? 18 : 12, col, { lobes: r > .5 ? .11 : .05 });
  const crown = rows.at(-1);
  far.rock(crown[0], top, crown[2], crown[3], r * .35, crown[3], col, { seed: tree.no, sides: 9, rows: 3, sunk: .5, rough: .15, smooth: true });
  for (const limb of form.limbs) tube(far, limb.map((p, i) => (i ? p : [p[0] + crown[0], p[1], p[2] + crown[2], p[3]])), 8, col, { lobes: .06 });
  // where a drawn trunk leaves the bole its foot is thickened
  for (const s of form.stems) {
    if (s.y || hypot(s.lx, s.lz) < .05) continue;
    const at = h => [s.x + s.lx * h, h, s.z + s.lz * h];
    const q = max(.05 * s.h * s.w, r * .34);
    tube(far, [[...at(-.3), q * 1.15], [...at(top * .7), q * .85], [...at(top * 1.1 + s.h * .05), q * .55], [...at(top * 1.1 + s.h * .16), .02 * s.h]], 8, col);
  }
}

export function cushions(far, near, tree, form, x, y, z) {
  const leaf = SPECIES[tree.sp].leaf || INNER;
  far.at(x, y, z);
  near.at(x, y, z);
  form.tufts.forEach((t, i) => {
    const c = tint(leaf, .85 + .3 * hash(tree.no, i, 33));
    far.rock(t.x, t.y, t.z, t.rx, t.ry, t.rz, tint(c, .85), { seed: tree.no + i, rough: .24, sunk: .5, sides: 9, rows: 3, top: tint(c, 1.25) });
    // sprays that break the outline
    for (let k = 0; k < 17; k++) {
      const a = hash(tree.no + i, k, 34) * 2 * PI;
      const up = hash(tree.no + i, k, 35);
      const q = Math.sqrt(1 - up * up) * .88;
      near.blade(t.x + cos(a) * t.rx * q, t.y + t.ry * up * .8, t.z + sin(a) * t.rz * q, .2 + .16 * up, .55, a, .3, tint(c, 1 + .3 * up));
    }
  });
}

/** White clusters all over the crown of a tree in blossom */
export function blossom(far, tree, form, x, y, z) {
  far.at(x, y, z).mark(.25);
  const n = 620;
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996;
    const up = 1 - (i + .5) / n * 1.45;
    const q = Math.sqrt(max(0, 1 - up * up)) * (.82 + .2 * hash(tree.no, i, 36));
    const s = .5 + .5 * hash(tree.no, i, 37);
    far.blade(cos(a) * q * form.reach[0], form.h * (.62 + .36 * up), sin(a) * q * form.reach[1], .5 * s, .85 * s, a * 1.7, .3, tint([.95, .95, .9], .9 + .12 * hash(tree.no, i, 38)));
  }
  far.mark();
}

/** Props under the limbs: stone pillars where the village set them up, steel forks elsewhere */
export function props(far, out, env, tree, form, x, y, z) {
  form.props.forEach((p, i) => {
    const px = x + p.x;
    const pz = z + p.z;
    const foot = env.H(px, pz) - y;
    if (p.y - foot < .5) return;
    far.at(px, y, pz, -atan2(p.z, p.x));
    if (tree.has.includes('pillars') && i % 2 === 0) {
      far.box(0, foot - .2, 0, .34, p.y - foot + .2, .34, GRANITE, { taper: .86 });
      far.box(0, p.y - .02, 0, .42, .1, .6, tint(GRANITE, 1.08), { bottom: true });
    } else {
      far.box(0, foot - .1, 0, .4, .2, .4, [.6, .59, .56], { taper: .9 });
      far.bar([0, foot, 0], [0, p.y - .1, 0], .055, .055, 6, STEEL);
      far.box(0, p.y - .1, 0, .2, .06, .5, STEEL, { bottom: true });
    }
    out.solid(px, pz, .2, y + p.y);
  });
}

/** Roots on the ground, bare soil under the tree; stones or shoots at the foot where the description has them */
export function ground(near, env, tree, form, x, y, z, reach) {
  roots(near, env, { x, y, z, h: form.r / .0139 * .8, sp: 'zelk' }, tree.no, SPECIES[tree.sp].bark);
  near.at(0, 0, 0).mark(1);
  const at = (i, j) => {
    const a = i / 20 * 2 * PI;
    const e = form.r * .8 + (reach - form.r * .8) * j / 3;
    const u = x + cos(a) * e;
    const v = z + sin(a) * e;
    return [u, env.H(u, v) + (j > 2 ? 0 : .07), v];
  };
  for (let i = 0; i < 20; i++) {
    for (let j = 0; j < 3; j++) near.quad(at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), tint([.38, .31, .23], .84 + .3 * hash(tree.no, i * 3 + j, 41)), UP);
  }
  near.mark();
  if (tree.has.includes('cairn')) {
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4;
      const q = form.r * 1.5 + (i % 5) * .13;
      const u = x + cos(a) * q;
      const v = z + sin(a) * q;
      near.rock(u, env.H(u, v) + .22 * (4 - i % 5) * .5, v, .17, .12, .15, tint(GRANITE, .8 + .4 * hash(i, 42)), { seed: i, sides: 5, rows: 2, sunk: .2 });
    }
  }
  if (tree.has.includes('shoots')) {
    for (let i = 0; i < 24; i++) {
      const a = hash(tree.no, i, 43) * 2 * PI;
      const q = form.r * (1.2 + .5 * hash(tree.no, i, 44));
      const h = 1.6 + 1.4 * hash(tree.no, i, 45);
      const g = env.H(x + cos(a) * q, z + sin(a) * q);
      near.bar([x + cos(a) * q, g - .1, z + sin(a) * q], [x + cos(a) * (q + .3), g + h, z + sin(a) * (q + .3)], .025, .008, 4, SPECIES[tree.sp].bark);
    }
  }
}

/** Low wall of field stones, two courses, open towards the board and wherever something stands or runs. free: (x, z, r) */
export function* fence(near, out, env, tree, x, z, reach, gate) {
  const high = tree.has.includes('wall') ? 4 : 2;
  const n = round(2 * PI * reach / .52);
  for (let i = 0; i < n; i++) {
    const a = i / n * 2 * PI;
    if (Math.abs(atan2(sin(a - gate), cos(a - gate))) < 1.1 / reach) continue;
    const u = x + cos(a) * reach;
    const v = z + sin(a) * reach;
    if (!env.free(u, v, .3)) continue;
    const g = env.H(u, v);
    for (let k = 0; k < high; k++) {
      const s = hash(tree.no * 7 + i, k, 46);
      near.at(u, g - .12 + k * .25, v, -a + (s - .5) * .25);
      near.box(0, 0, (k & 1) * .2, .34 + .1 * s, .27, .5, tint(GRANITE, .72 + .4 * s), { taper: .86 });
    }
    if (i % 2 === 0) out.solid(u, v, .3, g + high * .25);
    if (i % 6 === 5) yield;
  }
}

/** Notice board of dark stone. lines: the first one is the name */
export function board(near, out, env, x, z, angle, lines) {
  const y = env.H(x, z);
  const nx = cos(angle);
  const nz = sin(angle);
  near.at(x, y, z, atan2(nx, nz));
  near.box(0, -.15, 0, 1.24, .3, .44, [.6, .59, .57], { taper: .94 });
  for (const e of [-.46, .46]) near.box(e, .1, 0, .1, .45, .14, [.5, .49, .47]);
  near.box(0, .52, 0, 1.2, .82, .14, [.56, .55, .53], { bottom: true });
  near.box(0, .57, .06, 1.1, .72, .03, [.13, .14, .15], { bottom: true, top: [.13, .14, .15] });
  lines.forEach((words, i) => {
    const h = i ? .062 : .1;
    out.text(words, x + nx * .078, z + nz * .078, nx, nz, min(.5, words.length * h * .46), y + (i ? 1.08 - i * .105 : 1.13), h, i ? [.86, .86, .82] : [.97, .95, .86]);
  });
  out.solid(x, z, .42, y + 1.35);
}

/** Left-twisted straw rope with strips of white paper round a trunk of radius r */
export function goldenRope(S, x, y, z, r, seed) {
  S.at(x, y, z);
  const n = 18;
  const ring = i => {
    const a = i / n * 2 * PI;
    return [cos(a) * (r + .04), .07 * sin(a * 2 + seed), sin(a) * (r + .04)];
  };
  for (let i = 0; i < n; i++) {
    S.bar(ring(i), ring(i + 1), .036, .036, 5, tint(STRAW, i & 1 ? .85 : 1.05));
    if (i % 2) continue;
    const a = i / n * 2 * PI;
    const [u, v, w] = ring(i);
    const long = .28 + .14 * hash(seed, i, 47);
    S.at(x + u, y + v - long, z + w, PI / 2 - a);
    S.quad([-.035, 0, .05], [.035, 0, .05], [.03, long, .03], [-.03, long, .03], PAPER);
    S.at(x, y, z);
  }
}

/** The thick rope of the tug of war, wound round trunk or pillar after the contest */
export function tugRope(S, x, y, z, r, seed) {
  S.at(x, y, z);
  const n = 16;
  const ring = i => {
    const a = i / n * 2 * PI;
    return [cos(a) * (r + .1), i / n * .25, sin(a) * (r + .1)];
  };
  for (let i = 0; i < n * 3; i++) S.bar(ring(i), ring(i + 1), .115, .115, 6, tint(STRAW, .78 + .3 * hash(seed, i, 48)));
}

/** Straw mat and low table with the food of the rite: rice cake, pig's head, fruit, dried pollack, rice wine, two candles */
export function offerings(S, x, y, z, yaw) {
  S.at(x, y, z, yaw);
  S.mark(1).box(0, .01, 1.15, 1.9, .03, 1.5, tint(STRAW, .92)).mark();
  const wood = [.33, .2, .12];
  S.box(0, .3, 0, 1.4, .05, .75, wood, { bottom: true });
  for (const u of [-.6, .6]) for (const v of [-.3, .3]) S.box(u, 0, v, .07, .3, .07, wood);
  const dish = (u, v, r) => S.bar([u, .35, v], [u, .4, v], r * .7, r, 8, [.9, .9, .87], 1);
  S.bar([-.42, .35, -.12], [-.42, .53, -.12], .17, .18, 9, [.5, .33, .22], 0); // steamer with layered rice cake
  S.bar([-.42, .53, -.12], [-.42, .57, -.12], .165, .16, 9, mix([.9, .87, .8], [.6, .25, .2], .35), 1);
  S.rock(.02, .4, -.1, .15, .12, .18, [.83, .63, .54], { seed: 3, smooth: true, rough: .1, sunk: .2 });
  for (const e of [-.1, .14]) S.rock(e, .52, -.04, .05, .05, .02, [.8, .58, .5], { seed: 4, rough: .1 });
  [[.38, -.16, [.72, .16, .12]], [.38, .12, [.86, .74, .42]], [-.12, .22, [.6, .3, .12]]].forEach(([u, v, c], k) => {
    dish(u, v, .12);
    for (let i = 0; i < 4; i++) S.rock(u + cos(i * 2.1) * (i ? .055 : 0), .43 + (i ? 0 : .06), v + sin(i * 2.1) * (i ? .055 : 0), .045, .045, .045, c, { seed: i + k, rough: .05, sides: 6, rows: 2, sunk: 0, smooth: true });
  });
  S.bar([.12, .36, .28], [.5, .38, .3], .035, .012, 5, [.72, .62, .44], 2);
  S.bar([-.36, .35, .24], [-.36, .5, .24], .07, .045, 8, [.6, .56, .48], 1); // kettle of rice wine
  for (const e of [-.62, .62]) {
    S.bar([e, .35, .02], [e, .56, .02], .018, .018, 5, [.95, .93, .86]);
    S.mark(0, 1).rock(e, .59, .02, .014, .03, .014, [1, .72, .3], { rough: 0, sides: 5, rows: 2, sunk: 0 }).mark();
  }
}
