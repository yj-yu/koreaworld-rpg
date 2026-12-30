// A row of trees seen from afar as one body: a section pulled along the row, four to six triangles for each stretch, and for bare trees a few strokes of wood.
// ESTIMATED: all shapes.
import { hash, mix, tint } from '../../nature/kit.js';
import { sheet } from '../../countryside/hill/frame.js';
import { strip } from '../barriers/lay.js';
import { treesOf } from './format.js';

export const BARK = [.36, .31, .27];
const FILM = [.84, .86, .85];   // seen through its folds
const NETTING = [.36, .39, .4];
const REFLECT = [.8, .83, .85];
const LOOSE = .3;  // metres the ground may differ from a straight line below a stretch
const OPEN = .8;   // metres to the end of a patch within which a row ends there
const LEAST = 7;   // metres of the shortest stretch
const PLAIN = 4;   // metres from one stroke of wood to the next at least
const HUMPS = 4;   // crowns of a row that are told apart
const NET = 4.1;   // metres of height of a net

// half width as a share of the crown, height as a share of the tree: from the foot of one side to that of the other
const SECTIONS = {
  spindle: [[-.5, .12], [0, .98], [.5, .12]],
  trellis: [[-.5, .74], [-.43, 1], [.43, 1], [.5, .74]],
  vase: [[-.5, .32], [-.36, .97], [.36, .97], [.5, .32]],
  round: [[-.5, .02], [-.33, .95], [.33, .95], [.5, .02]],
  crown: [[-.5, .24], [-.3, .95], [.3, .95], [.5, .24]],
  roofed: [[-.5, .8], [-.02, 1], [.02, 1], [.5, .8]],
};
const HUMPED = { ...SECTIONS, round: [[-.5, .02], [0, 1.03], [.5, .02]] }; // bushes are many, a ridge does for them

/** Whether leaves or blossom hide the wood */
export const covered = now => now.cover || now.leaf > .22 || now.bloom > .25;

/** Colour of a crown as a whole: leaves, blossom over them, and from afar a breath of the fruit */
export function crownColour(kind, now, far = true) {
  const leafy = kind.bloom ? mix(now.colour, kind.bloom, now.bloom * (now.leaf < .3 ? .95 : .6)) : now.colour;
  if (now.cover) return FILM;
  return far && now.fruit ? mix(leafy, now.bags || now.fruitColour, .07 * now.fruit * (now.bags ? 1 : now.ripe)) : leafy;
}

/** Points along a row, few on even ground: [{ t, y }] */
export function along(f, { v, from, to }) {
  const span = to - from;
  const most = Math.max(1, Math.round(span / LEAST));
  // A trial uses each joint for both adjacent stretches and all three
  // slope checks. Keep the heights only for this row, never across visits.
  const first = from + 0; // Match the original interpolation at i = 0, including -0.
  const start = f.ground(first, v);
  const points = [{ t: first, y: start }];
  trial: for (let n = 1; ; n++) {
    let a = first, low = start;
    for (let i = 1; i <= n; i++) {
      const b = from + span * i / n;
      const high = f.ground(b, v);
      if (n < most) {
        for (let q = .25; q < 1; q += .25) {
          const y = f.ground(a + (b - a) * q, v);
          if (!(Math.abs(y - low * (1 - q) - high * q) < LOOSE)) continue trial;
        }
      }
      points[i] = { t: b, y: high };
      a = b;
      low = high;
    }
    return points;
  }
}

/** Leafy row. humps: crowns stand out one by one */
export function hedge(S, f, kind, now, site, row, humps) {
  const seed = site.seed + Math.round(row.v);
  const humped = humps && ['vase', 'round', 'crown'].includes(kind.form);
  const section = (humped ? HUMPED : SECTIONS)[kind.form];
  const full = now.cover ? 1 : .72 + .28 * Math.max(now.leaf, now.bloom);
  let P;
  if (humped) {
    const n = 2 * Math.max(1, Math.min(HUMPS, Math.round((row.to - row.from) / kind.step)));
    P = Array.from({ length: n + 1 }, (_, i) => {
      const t = row.from + (row.to - row.from) * i / n;
      return { t, y: f.ground(t, row.v), low: i % 2 ? 1 : .7 };
    });
  } else P = along(f, row);
  const colour = crownColour(kind, now);
  const rows = P.map(({ t, y, low = 1 }, i) => {
    const size = low * (now.cover ? 1 : .93 + .14 * hash(seed, i, 201));
    return section.map(([a, h]) => [t, y + h * kind.tall * (h > .5 ? size : 1), row.v + a * kind.wide * full * (humped ? .25 + .75 * size : 1)]);
  });
  f.zero(S);
  sheet(S, rows, (i, k) => tint(colour, .92 + .16 * hash(seed + i, k, 202)));
  if (humped) return;
  // the end of a row is closed only where it does not go on in the next patch
  for (const [R, turn] of [[row.from > OPEN - site.long / 2 && rows[0], 0], [row.to < site.long / 2 - OPEN && rows.at(-1), 1]]) {
    if (!R) continue;
    const Q = turn ? [...R].reverse() : R;
    for (let k = 2; k < Q.length; k++) S.tri(Q[0], Q[k - 1], Q[k], tint(colour, .85));
  }
}

/** Bare row: limbs that lean out of a trunk, one tree for every `apart` metres at least. limbs: how many */
export function wood(S, f, kind, site, row, limbs, apart = PLAIN) {
  f.zero(S);
  let last = -Infinity;
  for (const u of treesOf(site, row, kind.step)) {
    if (u - last < apart) continue;
    last = u;
    const y = f.ground(u, row.v);
    const q = hash(site.seed, Math.round(u * 10), Math.round(row.v) + 203);
    const flat = kind.form === 'trellis';
    const [foot, high] = flat ? [kind.tall * .7, kind.tall * .3] : [0, kind.tall * (.85 + .2 * q)];
    if (flat) S.blade(u, y, row.v, kind.tall, .2, q * 3, 0, BARK);
    for (let k = 0; k < limbs; k++) {
      const a = q * 6 + k * 2 * Math.PI / limbs;
      S.blade(u, y + foot, row.v, high * (k ? .85 : 1), flat ? .16 : .2, a, kind.wide * (kind.form === 'spindle' ? .2 : .42), tint(BARK, .9 + .3 * hash(k, site.seed, 204)));
    }
  }
}

/** Reflecting film on both sides of a row of apples, for the colour of the fruit that hangs in the shade */
export function film(S, f, kind, row) {
  const P = along(f, row);
  f.zero(S).mark(1);
  for (const side of [-1, 1]) {
    const edge = (t, w) => [t, f.ground(t, row.v + side * w) + .09, row.v + side * w];
    const [a, b] = side > 0 ? [.45, 1.35] : [1.35, .45];
    let left = edge(P[0].t, a), right = edge(P[0].t, b);
    for (let i = 1; i < P.length; i++) {
      const nextRight = edge(P[i].t, b), nextLeft = edge(P[i].t, a);
      S.quad(left, right, nextRight, nextLeft, REFLECT);
      left = nextLeft;
      right = nextRight;
    }
  }
  S.mark();
}

/** Net against hail and birds: strips of it with room between them, since a closed sheet would look like a roof. Out of season it is rolled up along the ridge */
export function net(S, f, row, pitch, spread) {
  const P = [row.from, row.to].map(t => ({ t, y: f.ground(t, row.v) }));
  f.zero(S);
  const line = (w, half) => strip(S, ...P.map(({ t, y }) => [t, y + NET - Math.abs(w) * .22, row.v + w]), half, [0, 0, 1], NETTING);
  if (!spread) return line(0, .07);
  for (const w of [-.25, .25]) line(w * pitch, pitch * .08);
}
export const NET_HIGH = NET;
