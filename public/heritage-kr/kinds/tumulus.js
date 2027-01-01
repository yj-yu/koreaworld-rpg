// Ancient and royal burial mounds. Documented: name and place. The name gives the form:
//   Joseon royal tombs (Gyeonggi, Yeongwol): kerb and stone railing round a mound of about 6 m, table, lantern, officials, sheep and tigers,
//   a tiled wall behind; Goryeo royal tombs on Ganghwa: smaller, with a low railing; Silla kings at Gyeongju: a large mound with a ring of
//   stones, with pillars between them for the late kings; Oreung is five mounds, Samneung three, Ssangneung two;
//   groups (gobungun): several bowl shaped mounds of the Three Kingdoms; keyhole mounds (janggobun), square ones (bangdaehyeong), stone chambers
//   with an open entrance, stepped stone tombs (also the stone heaped ones of Ulleung), common graves of the righteous armies (uichong) and shell middens (paechong).
// The number of mounds in a group and all sizes are estimates, reduced to the open ground of about 18 m that the layer looks for.
// Names of the register that are no mound (the rock of King Munmu, a turtle base, a box tree) get the notice board only.
import { hash, tint } from '../../nature/kit.js';
import { DARK, GRANITE, PALE, worn } from '../stone.js';
import { arc, grass, mound, soil, square } from '../parts/mound.js';
import { drum, kerb, rubble } from '../parts/masonry.js';
import { beast, headstone, lantern, official, pillar, railing, table } from '../parts/grave-stones.js';
import { tiledWall } from '../parts/low-wall.js';
import { block, home, open, put } from '../parts/lay.js';
const { PI, cos, sin, hypot, max, min } = Math;

const LATE_SILLA = /성덕|경덕|헌덕|흥덕|원성|진덕|헌강|정강|신무/;

/** Form and number of mounds by the name. */
export function read(name = '', seed = 0) {
  const some = (a, b) => a + Math.floor(hash(seed, 1) * (b - a + 1)), is = (form, n = 1) => ({ form, n });
  if (/문무대왕릉|귀부|회양목/.test(name)) return is('none', 0);
  if (/패총/.test(name)) return is('midden');
  if (/구형왕릉/.test(name)) return is('pyramid');
  if (/적석총|울릉/.test(name)) return is('stones');
  if (/의총|의병총|의사총/.test(name)) return is('common');
  if (/의구총|의우총/.test(name)) return is('small');
  if (/장고|신덕|자라봉|명화동|월계동/.test(name)) return is('keyhole');
  if (/방대형|복암리/.test(name)) return is('square');
  if (/석실|벽화|쌍릉|고구려고분/.test(name)) return is('chamber', /쌍릉/.test(name) ? 2 : 1);
  if (/오릉/.test(name)) return is('silla', 5);
  if (/강화.*릉|공양왕릉|경순왕릉|왕후릉/.test(name)) return is('goryeo');
  if (/경주.*릉|명주군왕릉|실직군왕릉|가야왕릉|사벌왕릉/.test(name)) return is('silla');
  if (/릉$|릉과/.test(name)) return is('joseon', /삼릉|릉과/.test(name) ? 2 : 1);
  if (/고분군|군총|지산동|고분들/.test(name)) return is('group', some(3, 6));
  return is(name || seed % 4 ? 'single' : 'group', name || seed % 4 ? 1 : some(3, 6));
}

const FOOT = { none: [1, 1], midden: [11, 9], pyramid: [14, 11], stones: [12, 12], small: [6, 6], joseon: [13, 14], goryeo: [11, 12], common: [12, 13] };
export const foot = ({ name, seed }) => FOOT[read(name, seed).form] || [16, 16];

function* silla({ far, near, out, at, env, seed, name = '' }, n) {
  const turf = grass(env, seed), late = LATE_SILLA.test(name);
  const spots = n === 5 ? [[-5, -3.6, 3.2], [1.4, -4.6, 3.6], [6.2, .2, 2.7], [-3.6, 3.7, 2.8], [2.4, 3.6, 2.6]] : [[0, -.8, 6.2 + 1.1 * hash(seed, 2)]];
  for (const [i, [cx, cz, r]] of spots.entries()) {
    const low = late ? .85 : .4;
    home(far, at);
    kerb(far, at, { cx, cz, r: r + .12, h: low, n: n === 5 ? 14 : 24, col: late ? PALE : GRANITE, seed: seed + i, posts: late ? 2 : 0 });
    yield;
    mound(far, at, { cx, cz, rx: r, h: r * .56, lift: low * .8, col: turf, sides: n === 5 ? 18 : 28, rings: 6, full: .68 });
    block(out, at, cx, cz, r * .8, r * .5);
    yield;
  }
  if (n > 1) return;
  const [, cz, r] = spots[0];
  put(near, at, 0, cz + r + 1.1);
  table(near, GRANITE, seed, late ? 1.35 : 1.1);
  block(out, at, 0, cz + r + 1.1, .6, .5);
}

// Royal tombs with their stone figures. Two mounds of a couple stand side by side.
function* royal({ far, near, out, at, env, seed }, joseon, n) {
  const pick = k => hash(seed, k), r = (n > 1 ? 1.95 : joseon ? 2.7 : 2.2) * (.94 + .1 * pick(2)), cz = -2.4, turf = grass(env, seed), xs = n > 1 ? [-r - .75, r + .75] : [0];
  for (const cx of xs) {
    home(far, at);
    kerb(far, at, { cx, cz, r: r + .1, h: joseon ? .8 : .45, n: 12, col: PALE, seed, posts: joseon ? 1 : 0 });
    mound(far, at, { cx, cz, rx: r, h: r * .95, lift: joseon ? .65 : .35, col: turf, sides: 20, full: .56 });
    block(out, at, cx, cz, r * .85, r);
    yield;
    home(far, at);
    if (n === 1) railing(far, at, { cx, cz, r: r + .75, n: joseon ? 10 : 8, h: joseon ? 1 : .7, col: PALE, seed });
    yield;
    put(near, at, cx, cz + r + 1.6);
    table(near, PALE, seed, joseon ? 1.3 : 1);
    yield;
  }
  const wide = max(...xs) + r + 2;
  home(far, at);
  tiledWall(far, at, arc(0, cz + .4, wide + .3, PI * .54, PI * 1.46, 14), 1.15, seed);
  yield;
  if (joseon) for (const [i, e] of [-1, 1].entries()) for (const tiger of [false, true]) {
    const u = e * (wide - .75), v = tiger ? cz + 1.2 : cz - .7;
    put(near, at, u, v, e * PI / 2);
    beast(near, PALE, seed + i, tiger);
    yield;
  }
  const z = cz + r + 3.1, x = min(4.4, wide - .6);
  for (const e of [-1, 1]) {
    put(near, at, e * x, z - 1);
    pillar(near, PALE, seed + e, 2);
    put(far, at, e * (x - .3), z + .5, -e * PI / 2);
    official(far, PALE, seed + e, { h: joseon ? 2.1 : 1.6 });
    block(out, at, e * (x - .3), z + .5, .35, 2);
    yield;
    if (joseon && n === 1) { put(near, at, e * (x - .3), z + 2.3, -e * PI / 2); official(near, PALE, seed + e + 4, { h: 2.1, soldier: true }); }
  }
  put(near, at, 0, z + .6);
  lantern(near, PALE, seed, joseon ? 2.3 : 1.7);
  block(out, at, 0, z + .6, .4, 2);
}

function* group({ far, near, out, at, env, seed }, n) {
  const turf = grass(env, seed), placed = [];
  for (let i = 0; i < 40 && placed.length < n; i++) {
    const r = placed.length ? 1.9 + 2 * hash(seed, i, 3) : 3.6 + 1.2 * hash(seed, 3), a = hash(seed, i, 4) * 2 * PI, q = placed.length ? 4 + 6.5 * hash(seed, i, 5) : 2.5;
    const u = sin(a) * q, v = cos(a) * q;
    if (placed.some(p => hypot(p[0] - u, p[1] - v) < (p[2] + r) * .93)) continue;
    if (hypot(u, v) + r > 8.8 && !open(env, at, u, v, r + .4)) continue;
    placed.push([u, v, r]);
    yield;
  }
  home(far, at);
  for (const [i, [cx, cz, r]] of placed.entries()) {
    const h = r * (.5 + .16 * hash(seed, i, 6));
    mound(far, at, { cx, cz, rx: r, rz: r * (.92 + .16 * hash(seed, i, 7)), h, col: tint(turf, .96 + .08 * hash(seed, i, 8)), sides: 18, full: .74 });
    block(out, at, cx, cz, r * .75, h * .9);
    yield;
  }
  home(near, at);
  rubble(near, at, 0, 5, 4, 5, DARK, seed, .22); // cover stones that lie about
}

function* single({ far, near, out, at, env, seed }, { chamber = false, n = 1 } = {}) {
  const r = n > 1 ? 3.7 : chamber ? 4.4 + 1.2 * hash(seed, 2) : 5 + 1.8 * hash(seed, 2), h = r * (.52 + .14 * hash(seed, 3)), turf = grass(env, seed);
  for (const cx of n > 1 ? [-r - .5, r + .5] : [0]) {
    home(far, at);
    mound(far, at, { cx, cz: -.6, rx: r, h, col: turf, sides: 24, rings: 6, full: .72 });
    block(out, at, cx, -.6, r * .78, h * .9);
    yield;
    if (!chamber) continue;
    // passage of upright slabs with a lintel, dark inside, set into the front of the mound
    const v = -.6 + r - .1;
    put(far, at, cx, v);
    const c = i => worn(GRANITE, seed, i + 30);
    for (const e of [-1, 1]) { far.box(e * .75, -.4, 0, .34, 1.75, 2, c(e)); far.box(e * 1.35, -.4, .35, .9, 1.15, .4, c(e + 3), { taper: .85 }); }
    far.box(0, 1.35, 0, 2.2, .36, 1.9, c(7), { bottom: true });
    far.box(0, -.4, .1, 1.16, 1.75, .5, [.1, .09, .08]);
    block(out, at, cx, v + .2, .9, 1.7);
    yield;
  }
  home(near, at);
  rubble(near, at, 0, r + .9, 5, 3, GRANITE, seed, .24);
}

// Keyhole mound: a round one behind, a lower one before it that widens to a straight front.
function* keyhole({ far, out, at, env, seed }) {
  const turf = grass(env, seed), k = .92 + .12 * hash(seed, 2), flare = a => 1 / max(Math.abs(sin(a)) / (.62 + .38 * cos(a) ** 3 * Math.sign(cos(a)) + .1), Math.abs(cos(a)), .55);
  home(far, at);
  mound(far, at, { cx: 0, cz: -3.4 * k, rx: 4.6 * k, h: 3.1 * k, col: turf, sides: 24, rings: 6, full: .7, flat: .12 });
  yield;
  mound(far, at, { cx: 0, cz: 3.1 * k, rx: 4.3 * k, rz: 4.9 * k, h: 2.2 * k, col: turf, sides: 28, full: .85, flat: .22, plan: a => min(1.3, flare(a)) });
  block(out, at, 0, -3.4 * k, 3.6 * k, 2.8 * k);
  block(out, at, 0, 3 * k, 2.8 * k, 2 * k);
}

function* squareMound({ far, out, at, env, seed }) {
  const r = 5.4 + 1.2 * hash(seed, 2), h = 2.9 + .8 * hash(seed, 3);
  home(far, at);
  mound(far, at, { rx: r, rz: r * .9, h, col: grass(env, seed), sides: 32, rings: 6, full: .95, flat: .42, plan: square });
  yield;
  for (const u of [-.5, .5]) for (const v of [-.5, .5]) block(out, at, u * r, v * r, r * .42, h * .85);
}

// Terraces of field stone, square or round, each set back from the one below.
function* terraces({ far, near, out, at, seed }, { tiers, r, step, set, sz = 1, sides = 4, grey = DARK }) {
  home(far, at); home(near, at);
  const g = at.ground(0, 0), low = min(...[0, 1, 2, 3, 4, 5, 6, 7].map(i => at.ground(sin(i * PI / 4) * r, cos(i * PI / 4) * r * sz))) - .4;
  for (let i = 0; i < tiers; i++) {
    const q = r - i * set, y0 = i ? g + i * step - .1 : low, y1 = g + (i + 1) * step;
    const outline = Array.from({ length: sides }, (_, k) => { const a = (k + .5) / sides * 2 * PI, w = sides === 4 ? q * 1.414 : q; return [sin(a) * w, cos(a) * w * sz]; });
    if (sides === 4) squareCourses(far, outline, y0, y1, seed + i, grey);
    else drum(far, { y0, y1, r0: q + .1, r1: q, sz, sides, rise: .4, col: grey, seed: seed + i });
    const c = tint(grey, 1.06 + .05 * (i & 1));
    for (let k = 1; k < sides - 1; k++) { const p = j => sides === 4 ? [outline[j][0], y1, outline[j][1]] : [sin(j / sides * 2 * PI) * q, y1, cos(j / sides * 2 * PI) * q * sz]; far.tri(p(0), p(k), p(k + 1), c); }
    yield;
  }
  rubble(near, at, 0, r * sz + .7, 10, r * .8, grey, seed, .3);
  block(out, at, 0, 0, r * .85, step * tiers * .7);
}

function squareCourses(S, outline, y0, y1, seed, col) {
  const rows = max(1, Math.round((y1 - y0) / .36));
  for (let k = 0; k < 4; k++) {
    const a = outline[k], b = outline[(k + 1) % 4], n = max(3, Math.round(hypot(b[0] - a[0], b[1] - a[1]) / 1.1));
    for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) {
      const p = (t, h) => [a[0] + (b[0] - a[0]) * t, y0 + (y1 - y0) * h / rows, a[1] + (b[1] - a[1]) * t], s = v => min(1, max(0, (v + (r & 1) * .5) / n)), t0 = i ? s(i) : 0, t1 = i === n - 1 ? 1 : s(i + 1);
      S.quad(p(t0, r), p(t1, r), p(t1, r + 1), p(t0, r + 1), worn(col, seed, k * 97 + r * 17 + i));
    }
  }
}

// One great mound for the many dead of a battle, with a kerb, a tall memorial and a table.
function* common({ far, near, out, at, env, seed }) {
  const r = 3.9 + .7 * hash(seed, 2);
  home(far, at);
  kerb(far, at, { cz: -1.4, r: r + .1, h: .6, n: 20, col: PALE, seed });
  mound(far, at, { cz: -1.4, rx: r, h: r * .68, lift: .5, col: grass(env, seed), sides: 24, full: .62 });
  block(out, at, 0, -1.4, r * .82, r * .6);
  yield;
  put(near, at, 0, r - .3); table(near, PALE, seed, 1.3);
  put(far, at, -2.6, r + .1); headstone(far, GRANITE, seed, { h: 2.1, w: .75, roof: true, face: PALE });
  block(out, at, -2.6, r + .1, .5, 2.3);
  yield;
  for (const e of [-1, 1]) { put(near, at, e * 3.6, r - 1); pillar(near, PALE, seed + e, 1.9); }
}

function small({ far, near, out, at, env, seed }) {
  home(far, at);
  mound(far, at, { cz: -.8, rx: 1.5, h: 1.05, col: grass(env, seed), sides: 16, full: .6 });
  block(out, at, 0, -.8, 1.1, 1);
  put(near, at, 1.7, .8); headstone(near, GRANITE, seed, { h: 1.3 });
  put(near, at, 0, 1.35); table(near, GRANITE, seed, .7);
}

// Shell midden: a low long swell with patches of white shell where the soil has washed off.
function* midden({ far, near, out, at, env, seed }) {
  home(far, at); home(near, at);
  const h = 1.1 + .4 * hash(seed, 2);
  mound(far, at, { rx: 5.2, rz: 3.6, h, col: soil(env, seed), sides: 20, full: .95, flat: .2 });
  yield;
  for (let i = 0; i < 64; i++) {
    const u = (hash(seed, i, 2) - .5) * 7.6, v = .5 + 2.7 * hash(seed, i, 3), t = min(1, hypot(u / 5.2, v / 3.6)), q = max(0, (t - .2) / .8), g0 = at.ground(0, 0);
    if (t > .96) continue;
    const y = g0 + (at.ground(u, v) - g0) * q * q + h * (1 - q * q) ** .95 + .03, k = .1 + .1 * hash(seed, i, 4), a = hash(seed, i, 5) * 6, white = tint([.86, .84, .78], .8 + .25 * hash(seed, i, 6));
    const p = b => [u + sin(a + b) * k, y + .02 - cos(a + b) * k * .4, v + cos(a + b) * k];
    near.tri(p(0), p(2.1), p(4.2), white); near.tri(p(1), p(3.1), p(5.2), tint(white, .9));
  }
  block(out, at, 0, 0, 2.4, h);
}

export function* make(site) {
  const { form, n } = read(site.name, site.seed);
  if (form === 'silla') yield* silla(site, n);
  else if (form === 'joseon' || form === 'goryeo') yield* royal(site, form === 'joseon', n);
  else if (form === 'group') yield* group(site, n);
  else if (form === 'single') yield* single(site);
  else if (form === 'chamber') yield* single(site, { chamber: true, n });
  else if (form === 'keyhole') yield* keyhole(site);
  else if (form === 'square') yield* squareMound(site);
  else if (form === 'pyramid') yield* terraces(site, { tiers: 7, r: 6.6, step: .78, set: .82, sz: .8, grey: [.5, .48, .44] });
  else if (form === 'stones') yield* terraces(site, { tiers: 3, r: 5, step: .75, set: 1.15, sides: hash(site.seed, 2) < .5 ? 4 : 16 });
  else if (form === 'common') yield* common(site);
  else if (form === 'small') small(site);
  else if (form === 'midden') yield* midden(site);
}
