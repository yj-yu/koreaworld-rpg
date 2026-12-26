// The build of an old tree, without three.js: how thick the bole is, which way the limbs go, where the drawn trees of the streamer stand that carry its
// crown, which limbs rest on props. Lengths in metres round the foot of the tree, y up. ESTIMATED but for the measured numbers of heritage.json.
import { hash } from '../nature/kit.js';
import { SPECIES, measures } from './species.js';

const { cos, sin, min, max, PI } = Math;
/** A drawn tree of height 1 has half a metre of crown on each side, and the middle of its crown at .7 */
const HALF = .5;
const MIDDLE = .7;
const MOST_STEMS = 11; // about 840 triangles each

/** How far a stem of height h and width w has to lean so that its crown ends at reach */
const leanFor = (reach, h, w) => max(0, min(.95, (reach - HALF * h * w * .8) / (MIDDLE * h)));

/**
 * { r, top, bend, stems, limbs, tufts, props, hollow }
 * stems: { x, y, z foot, h, w, lx, lz lean in metres a metre, turn } drawn trees; limbs: [[x, y, z, r], ...]; tufts: { x, y, z, rx, ry, rz };
 * props: { x, y, z } points of limbs that need one
 */
export function formOf(tree) {
  const kind = SPECIES[tree.sp];
  const m = measures(tree);
  const roll = (i, k) => hash(tree.no, i, k);
  const F = { r: m.r, h: m.h, reach: [m.x, m.z], top: m.h * .22, bend: 0, stems: [], limbs: [], tufts: [], props: [], pool: kind.pool };
  const reach = a => 1 / Math.hypot(cos(a) / m.x, sin(a) / m.z);
  const turn = i => roll(i, 1) * 2 * PI;

  /** A drawn tree that grows out of the bole and leans towards a */
  const broad = kind.pool === 'gink' ? 1.3 : 1; // the drawn ginkgo is slender
  const stem = (i, a, h, wide, out, foot = m.r * .4) => {
    const w = wide * max(broad, min(1.6, out / (h * .62)));
    const lean = leanFor(out, h, w);
    F.stems.push({ x: cos(a) * foot, y: 0, z: sin(a) * foot, h, w, lx: cos(a) * lean, lz: sin(a) * lean, turn: turn(i) });
  };
  /** A limb from the fork outwards that carries a smaller crown at its end */
  const branch = (i, a, from, out, y, h, w, sag = 0) => {
    const thick = max(.12, m.r * (.3 + .12 * roll(i, 2)));
    const mid = out * .5;
    F.limbs.push([
      [cos(a) * m.r * .3, from - m.r * .6, sin(a) * m.r * .3, thick * 1.35],
      [cos(a) * mid * .45, from + (y - from) * .55, sin(a) * mid * .45, thick],
      [cos(a + .1) * mid, y + sag * .3, sin(a + .1) * mid, thick * .8],
      // thick enough to hide the flared foot of the drawn tree
      [cos(a) * out, y - h * .01, sin(a) * out, .058 * h * w],
      [cos(a) * (out + .012 * h), y + h * .1, sin(a) * (out + .012 * h), .034 * h * w],
      [cos(a) * (out + .024 * h), y + h * .2, sin(a) * (out + .024 * h), .022 * h * w],
    ]);
    F.stems.push({ x: cos(a) * out, y: y + h * .01, z: sin(a) * out, h, w, lx: cos(a) * .12, lz: sin(a) * .12, turn: turn(i) });
    if (out > 4 && y < 5) F.props.push({ x: cos(a + .06) * out * .72, y: y + sag * .12 - thick * .62, z: sin(a + .06) * out * .72 });
  };
  const ring = (n, k, f) => {
    for (let i = 0; i < n; i++) f(i, (i + .5 * roll(i, k)) / n * 2 * PI + roll(0, k) * 6);
  };

  if (!kind.pool) {
    cushions(F, tree, m, roll, reach);
    return F;
  }
  const fork = tree.fork ?? m.h * .16;
  F.top = max(1.6, min(m.h * .4, fork + 1.2));
  switch (tree.form) {
    case 'umbrella': { // no bole to speak of: every stem from the foot
      F.top = max(.5, fork + .4);
      const n = min(MOST_STEMS, max(5, tree.stems || 6));
      stem(0, 0, m.h, .8, 0);
      ring(n - 1, 3, (i, a) => stem(i + 1, a, m.h * (.8 + .14 * roll(i, 4)), .85, reach(a), m.r * .8));
      break;
    }
    case 'parasol':
    case 'droop':
    case 'flat': {
      const hang = tree.form === 'droop';
      const flat = tree.form === 'flat';
      F.bend = flat ? .5 : .16;
      const y = m.h * (hang ? .42 : flat ? .62 : .5);
      const own = m.h * (hang ? .5 : flat ? .6 : .52);
      const n = min(MOST_STEMS - 2, max(5, Math.round(3.2 * (m.x + m.z) / 2 / own)));
      const w = max(1.15, min(1.3, (m.x + m.z) / 2 / (own * 1.35))); // the gaps of a low wide crown are closed by cushions
      F.top = min(fork + .3, y * .8);
      stem(0, 0, m.h, flat ? 1.1 : .8, 0);
      ring(n, 5, (i, a) => {
        const out = max(m.r * 2, reach(a) - own * HALF * w * .85) * (i & 1 && n > 6 ? .6 : 1);
        const at = y * (.86 + .22 * roll(i, 6));
        branch(i, a, F.top, out, at, min(own * (.9 + .25 * roll(i, 7)), m.h * 1.02 - at), w, hang ? 1.2 : .35);
      });
      break;
    }
    case 'spire':
      F.top = m.h * .5;
      stem(0, 0, m.h, .42, 0);
      stem(1, 0, m.h * .8, .56, 0);
      stem(2, 0, m.h * .58, .8, 0);
      break;
    case 'tall':
      F.top = tree.fork ? min(tree.fork, m.h * .45) : m.h * .3;
      stem(0, 0, m.h, .8, 0);
      ring(5, 8, (i, a) => stem(i + 1, a, m.h * (.66 + .2 * roll(i, 9)), .75, reach(a)));
      break;
    case 'fan':
    case 'twin': {
      const n = tree.stems || 2;
      const a0 = roll(0, 10) * PI;
      F.top = max(.6, fork);
      for (let i = 0; i < n; i++) {
        const a = a0 + (n === 2 ? i * PI : (i - (n - 1) / 2) * .9);
        stem(i, a, m.h * (i ? .9 : 1), .85, reach(a) * .8, m.r * .75);
        stem(i + n, a + 1.2, m.h * .7, .8, reach(a + 1.2) * .9, m.r * .75);
      }
      break;
    }
    case 'lean':
      F.bend = .55;
      F.top = m.h * .3;
      for (let i = 0; i < 6; i++) stem(i, 1.57 + (i - 2.5) * .42, m.h * (.75 + .25 * roll(i, 11)), .85, reach(1.57) * (i < 1 || i > 4 ? .8 : 1.3));
      break;
    default: { // round, broken
      const n = min(MOST_STEMS - 1, max(6, tree.stems || 0));
      const gone = tree.form === 'broken' ? 1.9 : 0; // the angle of the crown that is missing
      stem(0, 0, m.h, .85, 0);
      ring(n, 12, (i, a) => {
        if (gone && ((a % (2 * PI)) + 2 * PI) % (2 * PI) < gone) return;
        stem(i + 1, a, m.h * (.7 + .16 * roll(i, 13)), .85, reach(a));
      });
      // a stump of the lost limb
      if (gone) F.limbs.push([[0, F.top * .8, 0, m.r * .5], [cos(gone / 2) * m.r * 1.4, F.top * 1.05, sin(gone / 2) * m.r * 1.4, m.r * .36], [cos(gone / 2) * m.r * 2, F.top * 1.25, sin(gone / 2) * m.r * 2, m.r * .3]]);
    }
  }
  if (kind.pool === 'pine' && tree.form !== 'spire') {
    // the drawn pine is airy: an old crown is dense inside
    const fill = (m.x + m.z) / 2 / Math.sqrt(F.stems.length);
    for (const [i, s] of F.stems.entries()) {
      const size = max(.34 * s.h * s.w, min(fill * .8, .9 * s.h * s.w));
      const at = { x: s.x + s.lx * s.h * MIDDLE, y: s.y + s.h * .66, z: s.z + s.lz * s.h * MIDDLE };
      F.tufts.push({ ...at, rx: size, ry: min(size * .5, s.h * .2), rz: size });
      const out = Math.hypot(at.x, at.z);
      if (out > size * 1.6) F.tufts.push({ x: at.x * .5, y: at.y + s.h * .1 * roll(i, 30), z: at.z * .5, rx: size * .8, ry: min(size * .4, s.h * .17), rz: size * .8 });
    }
  }
  if (tree.has.includes('props') && !F.props.length && tree.form !== 'umbrella') ring(4, 14, (i, a) => branch(i + 20, a, F.top, m.r + 3 + roll(i, 15) * 1.4, 3 + roll(i, 16), m.h * .3, 1.1));
  return F;
}

/** Junipers: limbs that turn round each other under flat dark cushions */
function cushions(F, tree, m, roll, reach) {
  const flat = tree.form === 'flat';
  const n = max(4, tree.stems || (flat ? 9 : 5));
  F.top = max(.5, tree.fork ?? 1.2);
  F.bend = flat ? .35 : .12;
  for (let i = 0; i < n; i++) {
    const a = (i + .4 * roll(i, 20)) / n * 2 * PI;
    const out = reach(a) * (flat ? .62 : .45);
    const y = m.h * (flat ? .6 : .62 + .2 * roll(i, 21));
    const thick = max(.07, m.r * .42);
    F.limbs.push([
      [0, F.top - .3, 0, thick],
      [cos(a + .5) * out * .35, F.top + (y - F.top) * .45, sin(a + .5) * out * .35, thick * .8],
      [cos(a - .1) * out * .7, y * .95, sin(a - .1) * out * .7, thick * .6],
      [cos(a) * out, y, sin(a) * out, thick * .35],
    ]);
    if (flat) F.props.push({ x: cos(a - .06) * out * .8, y: y * .93, z: sin(a - .06) * out * .8 });
  }
  // cushions in rings, the lower ones wider
  const rings = flat ? [[.78, .72, 11], [.4, .84, 7], [0, .9, 1]] : [[.62, .42, 8], [.6, .62, 8], [.36, .82, 5], [0, .92, 1]];
  rings.forEach(([out, up, count], k) => {
    for (let i = 0; i < count; i++) {
      const a = (i + .5 * (k & 1) + .3 * roll(i, 22 + k)) / count * 2 * PI;
      const q = reach(a) * out;
      const size = (flat ? .24 : .34) * (m.x + m.z) / 2 * (.85 + .3 * roll(i, 26 + k));
      F.tufts.push({ x: cos(a) * q, y: m.h * up, z: sin(a) * q, rx: size, ry: flat ? m.h * .13 : m.h * .15, rz: size });
    }
  });
}

/** Instance matrices of the stems for streamer.addTrees, 16 numbers each. A stem is sheared, not turned, so its foot stays level */
export function matrices(form, x, y, z) {
  const M = new Float32Array(form.stems.length * 16);
  form.stems.forEach((s, i) => {
    const c = cos(s.turn) * s.h * s.w;
    const n = sin(s.turn) * s.h * s.w;
    M.set([c, 0, -n, 0, s.lx * s.h, s.h, s.lz * s.h, 0, n, 0, c, 0, x + s.x, y + s.y, z + s.z, 1], i * 16);
  });
  return M;
}
