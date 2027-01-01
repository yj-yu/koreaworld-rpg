// Stone pagodas (seoktap). The number of storeys comes from the official name, three where it names none.
// Proportions after the common types: the Silla type (two tiered base, thick bodies, four or five cornice steps, gently raised corners), the
// Baekje type of the south west (low single base, thin wide roofs that flick up at the corners) and the slender Goryeo type (many storeys,
// thick roofs, three steps). Which one a site gets follows its number of storeys and a hash of its place: an estimate, like the size.
import { hash, tint } from '../../nature/kit.js';
import { GRANITE, DARK, PALE, slab, turned, worn } from '../stone.js';
const { max, min } = Math;

const TYPES = {
  silla: { width: 1.5, body: .58, fall: .8, roof: 1.62, thick: .34, lift: .09, steps: 5, base: 2 },
  baekje: { width: 1.55, body: .62, fall: .78, roof: 1.9, thick: .2, lift: .16, steps: 2, base: 1 },
  goryeo: { width: 1.15, body: .55, fall: .9, roof: 1.5, thick: .36, lift: .07, steps: 3, base: 1 },
};
const typeOf = (n, seed) => n > 5 ? TYPES.goryeo : hash(seed, 11) < .24 ? TYPES.baekje : n === 5 && hash(seed, 12) < .5 ? TYPES.goryeo : TYPES.silla;

export const foot = () => [3.4, 3.4];

// A roof stone: the stepped underside, a level eave that rises to the corners and a slope in two pitches.
function roof(S, y, w, eave, T, col, seed) {
  const h = T.steps * .045, half = eave / 2, lift = T.lift * eave / 2, up = y + h, lip = .1 + eave * .02, top = up + lip + T.thick * eave * .62;
  for (let i = 0; i < T.steps; i++) { const k = w + (eave * .82 - w) * (i + 1) / (T.steps + 1); S.box(0, y + i * .045, 0, k, .046, k, worn(col, seed, i + 20), { bottom: true, top: col }); }
  const N = 6, edge = (r, v, bend) => Array.from({ length: 4 * N }, (_, i) => {
    const side = i / N | 0, t = i % N / N * 2 - 1, a = [[t, 1], [1, -t], [-t, -1], [-1, t]][side], q = v + bend * Math.abs(t) ** 3;
    return [a[0] * r, q, a[1] * r];
  });
  const inner = w * .36, A = edge(half * .97, up, lift * .8), B = edge(half, up + lip, lift), C = edge(half * .55, up + lip + (top - up - lip) * .42, lift * .25), D = edge(inner, top, 0), m = 4 * N;
  for (let i = 0; i < m; i++) {
    const j = (i + 1) % m, c = worn(col, seed, i);
    S.quad(A[i], A[j], B[j], B[i], c); S.quad(B[i], B[j], C[j], C[i], tint(c, 1.05)); S.quad(C[i], C[j], D[j], D[i], tint(c, 1.02));
    if (i % 2 === 0) S.quad([0, up - .01, 0], A[(i + 2) % m], A[j], A[i], tint(c, .72)); // the underside, seen from below
  }
  return top;
}

// Body stone with a pilaster at each corner. A door is cut in the first storey of some.
function body(S, y, w, h, col, seed, door) {
  S.box(0, y, 0, w, h, w, worn(col, seed, 40));
  const p = w * .13, c = worn(col, seed, 41);
  for (const i of [-1, 1]) for (const j of [-1, 1]) S.box(i * (w - p) / 2, y, j * (w - p) / 2, p + .025, h, p + .025, c);
  if (door) { S.box(0, y + h * .18, w / 2 + .004, w * .34, h * .62, .02, tint(col, .8)); S.box(0, y + h * .24, w / 2 + .018, w * .26, h * .5, .012, tint(col, .55)); }
}

function base(S, y0, w, tiers, col, seed) {
  S.box(0, y0 - .5, 0, w * 2.05, .62, w * 2.05, worn(DARK, seed, 1)); let y = y0 + .12;
  for (let t = 0; t < tiers; t++) {
    const k = tiers === 2 ? [1.72, 1.34][t] : 1.42, h = tiers === 2 ? [.34, .82][t] * w * .62 : .42 * w, a = w * k;
    S.box(0, y, 0, a, h, a, worn(col, seed, 2 + t));
    const n = tiers === 2 ? 4 : 3; // posts: the corners and one or two false ones between
    for (let i = 0; i < n; i++) for (const e of [-1, 1]) { const u = (i / (n - 1) - .5) * (a - .1); S.box(u, y, e * a / 2, .11, h, .03, tint(col, 1.03)); S.box(e * a / 2, y, u, .03, h, .11, tint(col, 1.03)); }
    y += h; slabAt(S, y, .1, a + .2, col, seed, t); y += .1;
  }
  slabAt(S, y, .05, w * 1.12, col, seed, 9);
  return y + .05;
}
const slabAt = (S, y, h, a, col, seed, i) => slab(S, y, h, a, a, worn(col, seed, 60 + i), { bevel: h * .35 });

function finial(S, y, w, whole, col, seed) {
  slab(S, y, .16, w * .42, w * .42, worn(col, seed, 80)); y += .16;
  turned(S, [[w * .12, y], [w * .19, y + .09], [w * .17, y + .17], [w * .06, y + .23]], 8, col); y += .22;
  if (!whole) return y;
  S.bar([0, y, 0], [0, y + w * .9, 0], .018, .014, 5, [.24, .22, .2], 1);
  for (let i = 0; i < 4; i++) turned(S, [[.02, y + .06 + i * .13], [w * (.13 - i * .018), y + .1 + i * .13], [.02, y + .14 + i * .13]], 8, tint(col, .92));
  return y + w * .9;
}

export function* make({ far, near, out, at, seed, n }) {
  const storeys = min(13, n || 3), T = typeOf(storeys, seed), size = (.8 + .45 * hash(seed, 13)) * (storeys > 6 ? 1.15 : 1), w0 = T.width * size, col = hash(seed, 14) < .3 ? PALE : GRANITE;
  far.at(at.x, at.y, at.z, at.yaw); near.at(at.x, at.y, at.z, at.yaw);
  let y = base(far, max(0, at.ground(0, 0) - .15), w0, T.base, col, seed), w = w0, last = w0;
  yield;
  // what weather and theft have left: some lose their top storeys' finial, a few a corner of a roof
  for (let i = 0; i < storeys; i++) {
    const h = i ? w * T.body * .5 : w * T.body * 1.25;
    body(far, y, w, h, col, seed + i, !i && hash(seed, 15) < .5); y += h;
    y = roof(far, y, w, w * T.roof, T, col, seed + i * 7); last = w; w *= T.fall + (i > 2 ? .04 : 0);
    yield;
  }
  finial(near, y, last, hash(seed, 16) < .25, col, seed);
  out.solid(at.x, at.z, w0 * .95, at.y + y);
}
