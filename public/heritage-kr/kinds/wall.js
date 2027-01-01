// A stretch of fortress wall along the contour. Documented: name and place. Typical, chosen by the name:
//   mountain fortress (sanseong): outer face of coursed blocks, packed with earth behind, broken down to a few courses with fallen stone;
//   restored town wall (eupseong): even courses, a walk on the earth behind and battlements with three loopholes each;
//   garrison (jinseong) and remains: lower, more fallen; Jeju and its sea wall (hwanhae jangseong): rough basalt, faced on both sides;
//   Japanese castle of the 1590s (waeseong): high base that leans far back, long corner stones, level platform on top;
//   earth wall (toseong): broad grass bank; the timber palisade of Seokhwari: a row of posts.
// The length (12 to 26 m), height and state are estimates; the wall ends where a road, house or water begins.
// The register also files churches, houses and trees under names that contain a fortress: only the notice board stands there.
import { hash, tint } from '../../nature/kit.js';
import { BASALT, DARK, GRANITE, PALE, worn } from '../stone.js';
import { bank, grass, soil } from '../parts/mound.js';
import { behind, face, filling, onFace, rubble, run } from '../parts/masonry.js';
import { block, contour, home, open } from '../parts/lay.js';
const { PI, abs, atan2, min, max, sin, floor } = Math;

const OTHER = /성당$|순교|배론|종택|집$|댁$|노거수|성모|승장인|우주석|쌍수정|광복루|진남루|연지$|행궁지|사지$|응회암|용아장성|세마대/;
const BASALT_WALL = /환해장성|제주성|명월성|대정성|수산진성|고내상성/;

const FORMS = {
  mountain: { high: 3.4, rise: .4, size: .75, ruin: .75, col: GRANITE },
  garrison: { high: 2.2, rise: .42, size: .8, ruin: .85, col: DARK },
  town: { high: 3.3, rise: .46, size: .85, ruin: 0, col: PALE, battlements: true },
  sea: { high: 2, rise: .4, size: .6, ruin: .5, col: BASALT, faces: 2 },
  japanese: { high: 4.4, rise: .56, size: 1, ruin: .15, col: GRANITE },
  earth: { high: 2.6 },
  palisade: { high: 2.6 },
  none: {},
};

/** Form of the wall by its name. */
export function formOf(name = '', seed = 0) {
  if (OTHER.test(name)) return 'none';
  if (/목책성/.test(name)) return 'palisade';
  if (/왜성/.test(name)) return 'japanese';
  if (/토성|경주 월성|대구 달성|신금성|은대리성|처인성/.test(name)) return 'earth';
  if (BASALT_WALL.test(name)) return 'sea';
  if (/읍성$|진주성$|병영성$/.test(name)) return 'town';
  if (/산성/.test(name)) return 'mountain';
  if (/진성|만호성|포성|수영성|목장성|읍성|성지$/.test(name)) return 'garrison';
  return name || seed % 5 ? 'mountain' : 'garrison';
}

export const foot = ({ name, seed }) => ({ none: [1, 1], japanese: [13, 11], earth: [14, 10] })[formOf(name, seed)] || [14, 6];

// Height of the stone work over its foot at s: stepped down at both ends, with breaches where it is ruined.
function outline(R, F, seed) {
  const gap = R.length * (.3 + .4 * hash(seed, 2)), wide = 2 + 2.5 * hash(seed, 3), deep = F.ruin * (.45 + .5 * hash(seed, 4));
  return s => {
    const end = min(1, (min(s, R.length - s) + .5) / (F.ruin > .3 ? 2.8 : 2.2)), hole = max(0, 1 - abs(s - gap) / wide) * deep;
    const wear = F.ruin * .3 * hash(seed, floor(s / 1.4), 5);
    return .45 + F.high * max(.12, end * (1 - hole) - wear);
  };
}

// Battlements: long blocks with a coping and three loopholes, a gap between one and the next.
function* battlements(far, near, R, top, lean, col, seed) {
  const long = 2.7, step = long + .45, n = floor((R.length - 4.4) / step), from = (R.length - n * step + .45) / 2;
  for (let i = 0; i < n; i++) {
    const s = from + i * step + long / 2, y = floor(top(s) / FORMS.town.rise) * FORMS.town.rise, p = onFace(R, s, y, lean, .42), w = R.where(s), yaw = atan2(w.nu, w.nv);
    const c = worn(col, seed, i + 700), cos = Math.cos(yaw), sn = sin(yaw), at = (u, v) => [p[0] + cos * u + sn * v, p[2] - sn * u + cos * v];
    far.box(p[0], p[1] - .3, p[2], long, 1.2, .62, c, { yaw });
    far.box(p[0], p[1] + .9, p[2], long + .14, .2, .8, tint(c, .84), { yaw, taper: .82, bottom: true });
    for (const k of [-1, 0, 1]) for (const e of [1, -1]) { const [x, z] = at(k * .85, e * .312); near.box(x, p[1] + .28, z, .22, .26, .02, [.12, .11, .1], { yaw }); }
    yield;
  }
}

function* stoneWall({ far, near, out, at, env, seed }, form) {
  const F = { ...FORMS[form] }, half = form === 'town' ? 12 : 7 + 5.5 * hash(seed, 1);
  F.high *= .85 + .35 * hash(seed, 6);
  const points = contour(at, env, half, { bend: (hash(seed, 7) - .5) * .06, clear: 2.2 });
  yield;
  const R = run(at, points), top = outline(R, F, seed), lean = h => h * (F.faces ? .12 : .09);
  home(far, at); home(near, at);
  const o = { top, lean, rise: F.rise, size: F.size, col: F.col, seed, moss: form === 'town' ? .15 : .5 };
  face(far, R, o);
  yield;
  if (F.faces) {
    const back = behind(at, R, 1.7);
    face(far, back, { ...o, top: s => top(R.length - s), seed: seed + 5 });
    yield;
    filling(far, at, R, { top, lean, col: tint(BASALT, .9), walk: 1.45, drop: .3, fall: 0 });
  } else filling(far, at, R, { top, lean, col: form === 'town' ? grass(env, seed) : soil(env, seed), walk: form === 'town' ? 2.6 : 1.5, drop: F.battlements ? .1 : .42 });
  yield;
  if (F.battlements) yield* battlements(far, near, R, top, lean, F.col, seed);
  if (F.ruin) {
    const p = R.where(R.length * (.3 + .4 * hash(seed, 2)));
    rubble(near, at, p.u + p.nu * 1.1, p.v + p.nv * 1.1, 14, 2.8, F.col, seed, F.size * .5);
    yield;
    rubble(near, at, 0, .9, 8, R.length * .42, F.col, seed + 1, F.size * .42);
  }
  for (let s = .8; s < R.length; s += 1.5) { const p = R.where(s); block(out, at, p.u - p.nu * .8, p.v - p.nv * .8, .8, max(.3, p.y + top(s) - p.ground)); }
}

// Corner of a Japanese castle: two leaning faces meet in a line of long stones laid crosswise, a level grass platform behind them.
function* castle({ far, near, out, at, env, seed }) {
  const F = FORMS.japanese, left = -7.5 - 4 * hash(seed, 1), side = 4.6, z = 2.6, room = u => open(env, at, u, 1, 2);
  let start = left;
  while (start < -5 && !room(start)) start++;
  const line = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]);
  const front = line([start, z], [side, z], 10), flank = line([side, z], [side, z - 8], 7);
  const y0 = min(...front.map(p => at.ground(...p)), at.ground(side, z)) - .45, corner = [1, 1];
  const A = run(at, front, { level: true, y0, ends: [null, corner] }), B = run(at, flank, { level: true, y0, ends: [corner, null] });
  const high = F.high * (.85 + .4 * hash(seed, 6)) + .45, lean = h => h * .5 - h * h * .028;
  const worn1 = s => high - F.rise * floor(hash(seed, floor(s / 2), 8) * 1.4) * (s < A.length - 2 ? 1 : 0);
  const topA = s => max(.6, min(worn1(s), .5 + s * 1.1)), topB = s => max(.6, min(high, .5 + (B.length - s) * 1.6));
  const o = { lean, rise: F.rise, size: F.size, col: F.col, seed, moss: .35, deep: 1.1 };
  home(far, at); home(near, at);
  face(far, A, { ...o, top: topA });
  yield;
  face(far, B, { ...o, top: topB, seed: seed + 3 });
  yield;
  // corner stones: long to the front, then long to the side, a little proud of the faces
  for (let r = 0; (r + 1) * F.rise <= high + .02; r++) {
    const h0 = r * F.rise, h1 = h0 + F.rise, [a, b] = r % 2 ? [1.9, .8] : [.8, 1.9], c = worn(PALE, seed, r + 90);
    const patch = (R, s0, s1) => far.quad(...[[s0, h0], [s1, h0], [s1, h1], [s0, h1]].map(([s, h]) => onFace(R, s, h, lean, -.03)), c);
    patch(A, A.length - a, A.length);
    patch(B, 0, b);
  }
  yield;
  const deck = run(at, line([start, z], [side - lean(high) - .1, z], 10), { level: true, y0 }); // without the mitre of the corner
  filling(far, at, deck, { top: topA, lean, col: grass(env, seed), walk: 6.4, drop: .7, fall: .55 });
  filling(far, at, B, { top: topB, lean, col: grass(env, seed), walk: 5, drop: .76, fall: .55 });
  rubble(near, at, start + 2, z + 1, 9, 2, F.col, seed, .42);
  for (let s = 1; s < A.length; s += 1.6) for (const d of [1.2, 3.4, 5.6]) { const p = A.where(s); block(out, at, p.u, p.v - d, 1, max(.4, p.y + topA(s) - p.ground)); }
}

function* earthWall({ far, near, out, at, env, seed }) {
  const points = contour(at, env, 9 + 5 * hash(seed, 1), { step: 1.5, bend: .05 * (hash(seed, 7) < .5 ? -1 : 1), clear: 4, sure: 4 }), n = points.length - 1;
  const high = FORMS.earth.high * (.8 + .5 * hash(seed, 6)), dip = n * (.3 + .4 * hash(seed, 2));
  const height = i => high * sin(min(1, (i + .35) / 3, (n - i + .35) / 3) * PI / 2) * (1 - .3 * max(0, 1 - abs(i - dip) / 2));
  yield;
  home(far, at);
  bank(far, at, points, [[4.4, 0], [2.6, .42], [1.2, .94], [0, 1.02], [-1.1, .94], [-2.6, .4], [-4.2, 0]], height, grass(env, seed));
  home(near, at);
  rubble(near, at, points[floor(n / 2)][0], points[floor(n / 2)][1] + 4.2, 5, 4, DARK, seed, .24); // stones that held the foot of the bank
  points.forEach(([u, v], i) => block(out, at, u, v, 1.5, height(i)));
}

function* palisade({ far, near, out, at, env, seed }) {
  const points = contour(at, env, 8, { step: .5, clear: 1.5 }), wood = [.42, .32, .23];
  yield;
  home(far, at); home(near, at);
  for (const [i, [u, v]] of points.entries()) {
    const g = at.ground(u, v), h = 2.35 + .35 * hash(seed, i, 2), lean = (hash(seed, i, 3) - .5) * .1, c = tint(wood, .85 + .3 * hash(seed, i, 4));
    far.bar([u, g - .4, v], [u + lean, g + h, v], .15, .13, 6, c);
    far.bar([u + lean, g + h, v], [u + lean, g + h + .3, v], .13, .01, 6, tint(c, 1.2));
    if (i % 3 === 0) block(out, at, u, v, .75, h);
  }
  yield;
  for (const h of [.8, 1.8]) for (let i = 0; i + 4 < points.length; i += 4) {
    const a = points[i], b = points[i + 4];
    near.bar([a[0], at.ground(...a) + h, a[1] - .2], [b[0], at.ground(...b) + h, b[1] - .2], .07, .07, 5, tint(wood, .8), 2);
  }
}

export function* make(site) {
  const form = formOf(site.name, site.seed);
  if (form === 'none') return;
  if (form === 'japanese') yield* castle(site);
  else if (form === 'earth') yield* earthWall(site);
  else if (form === 'palisade') yield* palisade(site);
  else yield* stoneWall(site, form);
}
