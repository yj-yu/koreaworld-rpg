// Small things at the trees of parks and hills: magpie nests, wooden supports with coir ties, surface roots, stumps, fallen logs, cut wood under a
//   green fumigation cover, name plates on a spring, stone rings and log edging, and three protected old trees with props, fence and notice board.
// Where from: the trees are the ones the game draws. The instance matrices of the loaded near tiles (chunk-streamer, 500 m) and streamer.boulevardTrees are
//   read once a tile, one tile a call, and cut into 31 m squares. Nests sit in forks of the drawn skeletons (public/data/nature/tree-details.json, made by
//   scripts/nature/tree-details.mjs). Everything is chosen by hash() of the tree's position, so it is the same on every visit.
//   Groups planted by other modules get no supports or edging here, those modules place their own things. Pines get no plate or support: their stems bend.
// Facts: Banghak-dong ginkgo: Banghak-dong 546, 25 m, girth 10.7 m, protected tree Seo 10-1 of 1968 (830 years then), natural heritage of Seoul since 2024 with a measured
//   age of about 550 years (namu.wiki, Seoul mediahub). Hwayang-dong zelkova: Hwayang-dong 110-34, 28 m, girth 7.5 m, about 700 years, monument of
//   Seoul 1973 (Encyclopedia of Korean Culture). Daechi-dong ginkgo: Samseong-ro 64-gil, about 580 years (Gangnam district, 2020).
// Estimates: which trees carry what, all sizes of the small things, the exact spot of the old trees (inside their park of OpenStreetMap, at Banghak-dong south of
//   the tomb of Yeonsangun), their branching, props, fence and board, height and girth of the Daechi-dong tree. The oak and pine wilt piles stand for the
//   real ones on Seoul's hills, their places are not surveyed.
import { hash, tint, mix } from './kit.js';
export const id = 'tree-details', R = 240, FINE = 42, follows = 'n'; // a nest goes with its tree: the list of street trees changes while the bus stops and the survey load
const { hypot, sin, cos, PI, floor, round, min, max, atan2 } = Math, SQ = 31.25, G = () => globalThis.__game;
const DENSE = 14; // trees in a square from which it counts as a wood
const BARK = [.38, .33, .28], CUT = [.74, .6, .42], POLE = [.55, .45, .33], COIR = [.45, .32, .2], RUBBER = [.13, .13, .13], IRON = [.13, .2, .17], TWIG = [.25, .2, .165];
const OLD = [
  { k: 'banghak', lat: 37.6607, lon: 127.02272, sp: 'gink', h: 25, girth: 10.7, words: ['방학동 은행나무', '서울특별시 자연유산', '수종 은행나무', '수령 약 550년', '높이 25m  둘레 10.7m', '도봉구 방학동 546'] },
  { k: 'hwayang', lat: 37.54647, lon: 127.07185, sp: 'zelk', h: 28, girth: 7.5, words: ['화양동 느티나무', '서울특별시 기념물', '수종 느티나무', '수령 약 700년', '높이 28m  둘레 7.5m', '광진구 화양동 110-34'] },
  { k: 'daechi', lat: 37.50182, lon: 127.05163, sp: 'gink', h: 18, girth: 5, words: ['대치동 은행나무', '보호수', '수종 은행나무', '수령 약 580년', '강남구 대치동'] },
  // Eunhaeng-ro in Jeonju Hanok Village: over 600 years old (jjan.kr/article/20180816647225); height and girth are estimates
  { k: 'eunhaeng', lat: 35.81698, lon: 127.1522, sp: 'gink', h: 16, girth: 4.8, words: ['은행로 은행나무', '보호수', '수종 은행나무', '수령 약 600년', '전주시 완산구 풍남동'] },
  // the two in the lecture yard of Jeonju Hyanggyo, places from OpenStreetMap; age, height and girth are estimates
  { k: 'hyanggyo-e', lat: 35.81252, lon: 127.15736, sp: 'gink', h: 17, girth: 4.4, words: ['전주향교 은행나무', '보호수', '수종 은행나무', '전주시 완산구 교동'] },
  { k: 'hyanggyo-w', lat: 35.8125, lon: 127.15702, sp: 'gink', h: 16, girth: 4, words: ['전주향교 은행나무', '보호수', '수종 은행나무', '전주시 완산구 교동'] },
];
const NAME = { gink: '은행나무', zelk: '느티나무' };

export async function load(env) {
  const d = await env.json('nature/tree-details.json'), old = OLD.map(o => { const [x, z] = env.xz(o.lat, o.lon); return { k: 'old-' + o.k, x, z, r: 14, old: o, limbs: d.limbs }; });
  // a sample square for the test and the preview, far outside the map
  const rows = Array.from({ length: 12 }, (_, i) => ({ x: -13990 + i % 4 * 9, z: 15000 + floor(i / 4) * 9, y: null, h: 7 + i % 4 * 2.2, sp: i % 5 ? 'zelk' : 'pine', a: null }));
  const demo = [['open', 0, 'zelk'], ['wood', 200, 'zelk'], ['pine', 400, 'pine']].map(([k, dx, sp]) => ({ k: 'demo-' + k, x: -13976 + dx, z: 15009, r: 22, all: 1, wood: k !== 'open', T: rows.map(t => ({ ...t, x: t.x + dx, sp })) }));
  demo.push({ k: 'demo-nest', x: -13200, z: 15000, r: 1, nest: [-13200, 1.2, 15000] });
  return { d, old, demo: G() ? [] : demo, tiles: new WeakMap(), root: null, street: new Map(), streetRef: null };
}

const nestAt = (d, sp, t, seed) => { const F = d.forks[sp]; if (!F) return null; const p = F[floor(hash(seed, 3) * F.length)], [x, y, z] = p, m = t.m; return [m[0] * x + m[8] * z + t.x, t.y + y * t.h, m[2] * x + m[10] * z + t.z]; };
const seedOf = (x, z) => round(x * 4) * 31 + round(z * 4);
function index(D, h, planted) {
  const a = h.a, sp = h.p.im.treeSlot.slice(0, 4), sq = new Map(), out = [];
  for (let i = 0; i < a.length; i += 16) { if (a[i + 4] || a[i + 6]) continue; /* a leaning stem of an old tree below */ const k = floor(a[i + 12] / SQ) * 4096 + floor(a[i + 14] / SQ), c = sq.get(k); if (c) c.push(i); else sq.set(k, [i]); }
  for (const [k, L] of sq) {
    const wood = L.length >= DENSE, rate = wood ? 1 / 500 : 1 / 60, i0 = L[0];
    out.push({ k: `t${round(a[i0 + 12] * 4)}:${round(a[i0 + 14] * 4)}${sp[0]}`, x: (floor(k / 4096 + 1e-6) + .5) * SQ, z: 0, r: 18, wood, a, L, sp, planted });
    const s = out[out.length - 1]; s.z = (floor(a[i0 + 14] / SQ) + .5) * SQ; s.x = (floor(a[i0 + 12] / SQ) + .5) * SQ;
    if (sp !== 'pine') for (const i of L) { const x = a[i + 12], z = a[i + 14], H = a[i + 5], e = seedOf(x, z); if (H < 8.4 || hash(e, 71) > rate) continue; const n = nestAt(D.d, sp, { x, z, y: a[i + 13], h: H, m: a.subarray(i, i + 12) }, e); if (n) out.push({ k: 'n' + round(x * 4) + ':' + round(z * 4), x, z, r: 2, nest: n }); }
  }
  return out;
}
const list = [];
export function sites(D, x, z, R) {
  list.length = 0;
  const put = s => { if (hypot(s.x - x, s.z - z) - s.r < (s.L ? min(R, FINE + 50) : R)) list.push(s); }; // squares hold near parts only
  D.old.forEach(put); D.demo.forEach(put);
  const g = G(); if (!g?.scene) return list;
  D.root ||= g.scene.children.find(o => o.name === 'chunk-streamer'); if (!D.root) return list;
  let next = null, own, nd = 1e9;
  for (const o of D.root.children) for (const h of o.userData.shell || []) {
    const b = h.b, slot = h.lod && h.p?.im?.treeSlot; if (!slot || !slot.endsWith('C') || slot[0] === 'f' || !b) continue;
    const d = hypot(b[0] - x, b[2] - z) - b[3]; if (d > R) continue;
    const t = D.tiles.get(h.a); if (t) t.forEach(put); else if (d < nd) { nd = d; next = h; own = o; }
  }
  if (next) D.tiles.set(next.a, index(D, next, next.a.length < 6400 && own.userData.shell.every(h => h.p?.im?.treeSlot))); // one tile a call: about 1 ms
  // street trees: nests only, the pits, guards and braces there are drawn elsewhere
  const B = g.streamer.boulevardTrees;
  if (B && B !== D.streetRef) {
    D.streetRef = B; D.street.clear();
    for (const t of B) { const sp = ['gink', 'zelk', 'pine', 'plan', 'chry'][t.k], e = seedOf(t.x, t.z); if (t.h < 8.4 || hash(e, 71) > 1 / 60) continue; const w = t.h * [.92, .84, 1, 1, .85][t.k] * (t.w || 1), c = cos(t.rot) * w, s = sin(t.rot) * w, n = nestAt(D.d, sp, { ...t, m: [c, 0, -s, 0, 0, 0, 0, 0, s, 0, c] }, e); if (n) D.street.set(e, { k: 'n' + round(t.x * 4) + ':' + round(t.z * 4) + sp[0] + round(t.h * 10), x: t.x, z: t.z, r: 2, nest: n }); }
  }
  D.street.forEach(put);
  return list;
}

// smooth tube through [x, y, z, r] points
export function tube(S, P, sides, col, { lobes = 0, cap = false } = {}) {
  let px, pr;
  P.forEach((p, i) => {
    const a = P[max(0, i - 1)], b = P[min(P.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l];
    let u = Math.abs(d[1]) > .8 ? [1 - d[0] * d[0], -d[0] * d[1], -d[0] * d[2]] : [d[2], 0, -d[0]]; const m = hypot(...u); u = u.map(v => v / m);
    const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
    const ring = Array.from({ length: sides }, (_, j) => { const t = j / sides * 2 * PI, n = [0, 1, 2].map(k => u[k] * cos(t) + v[k] * sin(t)), q = p[3] * (1 + lobes * (p[4] ?? 1) * (.6 * sin(t * 3 + 1) + .5 * sin(t * 5 + 2 + p[1] * .5) + .3 * sin(t * 7 + p[1]))); return [[p[0] + n[0] * q, p[1] + n[1] * q, p[2] + n[2] * q], n]; });
    const flip = Math.abs(d[1]) > .8 && d[1] < 0;
    if (pr) for (let j = 0; j < sides; j++) { const k = (j + 1) % sides, c = lobes ? tint(col, .88 + .2 * hash(j, 1, 9) + .06 * hash(j, i, 9)) : col; if (!flip) S.quad(pr[j][0], pr[k][0], ring[k][0], ring[j][0], c, [pr[j][1], pr[k][1], ring[k][1], ring[j][1]]); else S.quad(pr[j][0], pr[k][0], ring[k][0], ring[j][0], c, [pr[j][1], pr[k][1], ring[k][1], ring[j][1]]); }
    pr = ring; px = p;
  });
  if (cap) for (let j = 0; j < sides; j++) S.tri(pr[j][0], pr[(j + 1) % sides][0], px.slice(0, 3), CUT);
  return S;
}
// cut face with rings of growth: centre c, normal along d (unit), radius r
function cutFace(S, c, d, r, seed, sides = 9) {
  const u = Math.abs(d[1]) > .9 ? [1, 0, 0] : [d[2] / hypot(d[0], d[2]), 0, -d[0] / hypot(d[0], d[2])], v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
  const T = [1, .9, .62, .56, .3, .25], C = [tint(BARK, .7), CUT, tint(CUT, .72), tint(CUT, .97), tint(CUT, .66), tint(CUT, .8)], ox = (hash(seed, 1) - .5) * .25 * r, oy = (hash(seed, 2) - .5) * .25 * r;
  const at = (q, j) => { const t = j / sides * 2 * PI, k = r * q * (q === 1 ? 1 : 1 + .05 * sin(t * 3 + seed)), f = 1 - q; return [0, 1, 2].map(i => c[i] + u[i] * (cos(t) * k + ox * f) + v[i] * (sin(t) * k + oy * f)); };
  for (let i = 0; i < T.length; i++) for (let j = 0; j < sides; j++) { const a = at(T[i], j), b = at(T[i], j + 1); if (i < T.length - 1) S.quad(a, b, at(T[i + 1], j + 1), at(T[i + 1], j), C[i]); else S.tri(a, b, at(0, 0), C[i]); }
}

function nest(far, near, [x, y, z], seed) {
  const k = .85 + .35 * hash(seed, 1), rx = .33 * k, ry = .4 * k, cy = y + ry * .7;
  far.at(x, cy, z, hash(seed, 2) * 6); near.at(x, cy, z, hash(seed, 2) * 6);
  far.rock(0, 0, 0, rx, ry, rx * .93, tint(TWIG, .62), { seed, rough: .3, sunk: .5, sides: 7, rows: 3, top: tint(TWIG, .75) });
  // sticks lie across the ball, their ends stand out on every side
  const stick = (S, i, len, r) => {
    const t = hash(seed, i, 1) * 2 * PI, h = hash(seed, i, 2) * 1.75 - .95, q = Math.sqrt(max(0, 1 - h * h)) * (.86 + .16 * hash(seed, i, 3)), p = [cos(t) * q * rx, h * ry, sin(t) * q * rx], e = (hash(seed, i, 4) - .5) * 1.1, o = (hash(seed, i, 5) - .3) * .5;
    const d = [-sin(t) * cos(e) + cos(t) * o, sin(e), cos(t) * cos(e) + sin(t) * o], a = p.map((v, j) => v - d[j] * len * .5), b = p.map((v, j) => v + d[j] * len * .5); S.bar(a, b, r, r * .55, 3, tint(mix(TWIG, [.42, .36, .3], hash(seed, i, 6)), .75 + .6 * hash(seed, i, 7)));
  };
  for (let i = 0; i < 9; i++) stick(far, i, (.5 + .35 * hash(seed, i, 8)) * k, .008);
  for (let i = 9; i < 58; i++) stick(near, i, (.3 + .4 * hash(seed, i, 8)) * k, .006);
}

// trunk radius of a drawn tree at breast height
const girth = t => t.h * (t.sp === 'zelk' ? .0139 : .0125) * 1.08;
function supports(S, env, t, legs, seed) {
  const r = girth(t), y0 = t.y, top = legs === 3 ? min(2.1, t.h * .26) : 1.05, yaw = hash(seed, 11) * 6; S.at(t.x, y0, t.z, 0);
  const G0 = (x, z) => env.H(t.x + x, t.z + z) - y0;
  if (legs === 3) for (let i = 0; i < 3; i++) {
    const a = yaw + i * 2.094 + (hash(seed, i, 12) - .5) * .2, L = 1 + .2 * hash(seed, i, 13), c = cos(a), s = sin(a), e = r + .035, q = .16, col = tint(POLE, .8 + .3 * hash(seed, i, 14)), gx = c * L, gz = s * L;
    // the pole leans on the tie and stands a little past it
    S.bar([gx, G0(gx, gz) - .15, gz], [c * e - s * .05 - c * q * .3, top + q, s * e + c * .05 - s * q * .3], .032, .027, 6, col, 1);
  } else {
    const w = .42 + r, P = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => { const x = (cos(yaw) * a - sin(yaw) * b) * w, z = (sin(yaw) * a + cos(yaw) * b) * w; return [x, z]; });
    P.forEach(([x, z], i) => { const [u, v] = P[(i + 1) % 4], col = tint(POLE, .8 + .3 * hash(seed, i, 14)), ex = (u - x) * .1, ez = (v - z) * .1, y = top - .12 + (i & 1) * .065; S.bar([x, G0(x, z) - .1, z], [x, top + .04 + hash(seed, i, 15) * .05, z], .033, .03, 6, col, 1); S.bar([x - ex, y, z - ez], [u + ex, y, v + ez], .025, .023, 5, tint(col, .93), 2); });
    for (const k of [0, 1]) { const m = (a, b) => [(P[a][0] + P[b][0]) / 2, (P[a][1] + P[b][1]) / 2], a = m(k, k + 1), b = m(k + 2, (k + 3) % 4), n = hypot(b[0] - a[0], b[1] - a[1]), o = r + .03, sx = -(b[1] - a[1]) / n * o, sz = (b[0] - a[0]) / n * o; if (k) continue; S.bar([a[0] + sx, top - .05, a[1] + sz], [b[0] + sx, top - .05, b[1] + sz], .024, .024, 5, POLE, 2); S.bar([a[0] - sx, top - .05, a[1] - sz], [b[0] - sx, top - .05, b[1] - sz], .024, .024, 5, POLE, 2); }
  }
  // coir mat round the bark, held by two turns of black rubber
  const y = legs === 3 ? top : top - .05; S.bar([0, y - .17, 0], [0, y + .17, 0], r + .02, r + .017, 9, COIR); for (const o of [-.06, .05]) S.bar([0, y + o - .018, 0], [0, y + o + .018, 0], r + .032, r + .032, 9, RUBBER);
}
function plate(S, out, t, seed) {
  const r = girth(t), a = hash(seed, 21) * 2 * PI, nx = sin(a), nz = cos(a), y = t.y + 1.55, wood = hash(seed, 22) < .4, face = wood ? [.5, .34, .2] : [.1, .3, .2];
  S.at(t.x, y, t.z, a); S.box(0, 0, r + .03, .24, .15, .012, face, { bottom: true, top: tint(face, 1.2) });
  S.box(0, .008, r + .034, .222, .134, .008, tint(face, 1.15)); S.box(0, .012, r + .036, .21, .126, .008, face);
  for (const o of [.02, .13]) for (let i = 0; i < 10; i++) { const u = i / 10 * 2 * PI, v = u + .63, q = r + .012; S.bar([sin(u) * q, o + (i & 1) * .006, cos(u) * q], [sin(v) * q, o + (~i & 1) * .006, cos(v) * q], .0055, .0055, 3, [.62, .63, .64]); }
  const o = r + .042; out.text(NAME[t.sp] || NAME.zelk, t.x + nx * o, t.z + nz * o, nx, nz, .085, y + .05, .05, [.93, .92, .84]);
}
export function roots(S, env, t, seed, col = BARK) {
  const r = girth(t), n = 6 + floor(hash(seed, 31) * 3);
  S.at(0, 0, 0);
  for (let i = 0; i < n; i++) {
    let a = i / n * 2 * PI + hash(seed, i, 32) * .7, x = t.x + cos(a) * r * .6, z = t.z + sin(a) * r * .6; const L = .9 + 1.5 * hash(seed, i, 33), w = r * (.34 + .22 * hash(seed, i, 34)), P = [[x, t.y + r * 1.05, z, w * .35]];
    for (let j = 1; j < 6; j++) { a += (hash(seed, i * 9 + j, 35) - .5) * .75; x += cos(a) * L / 5; z += sin(a) * L / 5; const q = w * (1 - j * .17); P.push([x, env.H(x, z) + q * (j === 5 ? -1.2 : j === 1 ? .5 : .25 - .5 * hash(seed, j, i)), z, q]); }
    tube(S, P, 7, tint(col, .85 + .25 * hash(seed, i, 36)));
  }
}
function edging(S, env, t, seed) {
  const stone = hash(seed, 41) < .55, q = girth(t) + (stone ? .75 : .65), n = round(2 * PI * q / (stone ? .3 : .115)); S.at(0, 0, 0);
  for (let i = 0; i < n; i++) {
    const a = i / n * 2 * PI + (hash(seed, i, 42) - .5) * .05, k = q * (1 + (stone ? .06 : .02) * (hash(seed, i, 43) - .5)), x = t.x + cos(a) * k, z = t.z + sin(a) * k, y = env.H(x, z);
    if (stone) S.rock(x, y, z, .13 + .05 * hash(seed, i, 44), .1 + .05 * hash(seed, i, 45), .12 + .04 * hash(seed, i, 47), tint([.44, .42, .39], .75 + .35 * hash(seed, i, 46)), { seed: seed + i, sides: 5, rows: 2, sunk: .25 });
    else S.bar([x, y - .1, z], [x, y + .14 + .05 * hash(seed, i, 44), z], .056, .053, 5, tint([.42, .31, .21], .8 + .4 * hash(seed, i, 46)), 1);
  }
  // mulch or bare soil inside
  S.mark(1); for (let i = 0; i < 10; i++) { const p = j => { const a = j / 10 * 2 * PI, k = q * .93, x = t.x + cos(a) * k, z = t.z + sin(a) * k; return [x, env.H(x, z) + .035, z]; }; S.tri(p(i + 1), p(i), [t.x, max(t.y, env.H(t.x, t.z)) + .06, t.z], tint(stone ? [.36, .29, .22] : [.33, .22, .15], .9 + .2 * hash(seed, i, 48))); } S.mark();
}
function stump(S, env, x, z, seed) {
  const r = .15 + .17 * hash(seed, 51), h = .14 + .24 * hash(seed, 52), y = env.H(x, z), t = [(hash(seed, 53) - .5) * .12, 1, (hash(seed, 54) - .5) * .12], C = [t[0] * h, h, t[2] * h], l = hypot(...t);
  S.at(x, y, z); tube(S, [[0, -.12, 0, r * 1.5], [0, .05, 0, r * 1.22], [C[0] * .6, h * .55, C[2] * .6, r * 1.03], [C[0], C[1], C[2], r]], 9, tint(BARK, .9), { lobes: .08 });
  // the saw cut follows the tilt of the last ring
  cutFace(S, [C[0], C[1] + .004, C[2]], t.map(v => v / l), r * 1.04, seed);
  for (let i = 0; i < 4; i++) { const a = i * 1.6 + hash(seed, i, 55), L = r * 2.3; S.bar([cos(a) * r, .06, sin(a) * r], [cos(a) * L, env.H(x + cos(a) * L, z + sin(a) * L) - y - .05, sin(a) * L], r * .3, r * .12, 5, tint(BARK, .8)); }
}
function log(S, env, x, z, seed) {
  const a = hash(seed, 61) * 2 * PI, L = 2.6 + 3 * hash(seed, 62), r = .1 + .08 * hash(seed, 63), P = [], moss = mix(BARK, [.33, .36, .2], .35), n = 6; S.at(0, 0, 0);
  for (let i = 0; i <= n; i++) { const t = i / n, w = (hash(seed, i, 64) - .5) * .1, u = x + cos(a) * L * (t - .5) - sin(a) * w, v = z + sin(a) * L * (t - .5) + cos(a) * w; P.push([u, 0, v, r * (1 - .35 * t)]); }
  // a stiff trunk: straight between its ends, lifted where the ground bulges
  const h = P.map(p => env.H(p[0], p[2])), lift = max(...h.map((v, i) => v - (h[0] + (h[n] - h[0]) * i / n))); P.forEach((p, i) => { p[1] = h[0] + (h[n] - h[0]) * i / n + lift + p[3] * .7; });
  tube(S, P, 8, moss, { lobes: .05 });
  const d = [0, 1, 2].map(i => P[0][i] - P[1][i]), l = hypot(...d); cutFace(S, P[0].slice(0, 3), d.map(v => v / l), P[0][3] * 1.02, seed, 8);
  const e = P[n]; for (let i = 0; i < 5; i++) { const q = i * 1.3, k = e[3] * .55; S.bar([e[0] + cos(q) * k * sin(a), e[1] + sin(q) * k, e[2] - cos(q) * k * cos(a)], [e[0] + cos(a) * (.12 + .2 * hash(seed, i, 65)), e[1] + sin(q) * k, e[2] + sin(a) * (.12 + .2 * hash(seed, i, 65))], e[3] * .45, .004, 4, tint(CUT, .8)); }
  for (let i = 0; i < 4; i++) { const p = P[1 + i], b = a + (i & 1 ? 1 : -1) * (.6 + .5 * hash(seed, i, 66)), q = .2 + .5 * hash(seed, i, 67); S.bar([p[0], p[1], p[2]], [p[0] + cos(b) * q, p[1] + .15 + .25 * hash(seed, i, 68), p[2] + sin(b) * q], r * .3, r * .16, 5, moss, 1); }
}
// logs of about 1 m piled between stakes, across the slope
function woodPile(S, env, x, z, yaw, seed) {
  const y = env.H(x, z); S.at(x, y, z, yaw); let n = 0;
  for (let row = 0; row < 4; row++) for (let i = 0; i < 9 - row; i++) {
    const r = .068 + .028 * hash(seed, n, 71), u = -.72 + (i + row * .5) * .18, v = .07 + row * .155, o = (hash(seed, n, 72) - .5) * .14, g = env.H(x + cos(yaw) * u, z - sin(yaw) * u) - y, c = tint(BARK, .8 + .35 * hash(seed, n, 73)); n++;
    S.bar([u, g + v, o - .5], [u, g + v, o + .5], r, r * .93, 7, c, 0); for (const e of [-1, 1]) { const f = tint(CUT, .62 + .4 * hash(seed, n, e + 75)); for (const [q, k] of [[1, 1], [.55, .82]]) for (let j = 1; j < 6; j++) { const P = w => { const t = w / 7 * 2 * PI; return [u + cos(t) * r * q, g + v + sin(t) * r * q, o + e * (.5 + (1 - q) * .012)]; }; e > 0 ? S.tri(P(0), P(j), P(j + 1), tint(f, k)) : S.tri(P(0), P(j + 1), P(j), tint(f, k)); } }
  }
  for (const u of [-.86, .88]) for (const v of [-.3, .3]) S.bar([u, -.4, v], [u * 1.02, .82 + .1 * hash(seed, u > 0, v > 0), v], .026, .022, 5, POLE, 1);
}
// infested wood sealed under a green PVC sheet for fumigation, its hem buried in soil
function fumigation(S, out, env, x, z, yaw, seed) {
  const y = env.H(x, z), green = [.23, .35, .27], W = .78 + .15 * hash(seed, 81), D = .56, H = .72 + .12 * hash(seed, 82), nu = 10, nv = 8, c = cos(yaw), s = sin(yaw), P = [];
  const hg = (u, v) => env.H(x + c * u + s * v, z - s * u + c * v) - y;
  // each row runs over the pile from hem to hem: flat top, sagging between the logs, steep sides with folds
  for (let i = 0; i <= nu; i++) { const a = i / nu * 2 - 1, L = []; for (let j = 0; j <= nv; j++) { const b = j / nv * 2 - 1, q = max(Math.abs(a), Math.abs(b)), t = q > .72 ? 1 - ((q - .72) / .28) ** 1.35 : 1, spread = q > .72 ? 1 + .22 * (1 - t) : 1, f = q > .7 ? .05 * sin((a * 9 + b * 11) + seed) : 0; const u = a * W * spread * (1 + f * .6), v = b * D * spread * (1 + f); L.push([u, hg(u, v) + H * t * (.94 + .1 * hash(seed, i * 11 + j, 83)) - (t < .01 ? .03 : 0), v]); } P.push(L); }
  S.at(x, y, z, yaw);
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) S.quad(P[i][j], P[i][j + 1], P[i + 1][j + 1], P[i + 1][j], tint(green, .85 + .3 * hash(seed, i * 13 + j, 84)));
  for (let i = 0; i < 18; i++) { const a = i / 18 * 2 * PI, k = 1 / max(Math.abs(cos(a)), Math.abs(sin(a))), u = cos(a) * min(k, 1.22) * W * 1.22, v = sin(a) * min(k, 1.22) * D * 1.25; S.rock(u, hg(u, v), v, .2, .09, .17, tint([.4, .31, .22], .8 + .35 * hash(seed, i, 85)), { seed: seed + i, sides: 5, rows: 2, sunk: .4 }); }
  // two turns of rope over the pile
  for (const i of [3, 7]) for (let j = 1; j < nv - 1; j++) { const a = P[i][j], b = P[i][j + 1]; S.bar([a[0], a[1] + .02, a[2]], [b[0], b[1] + .02, b[2]], .008, .008, 3, [.75, .72, .6]); }
  const o = D * 1.12, ly = H * .4; S.box(0, ly, o - .012, .44, .24, .03, [.86, .85, .8], { bottom: true });
  const nx = s, nz = c, tx = x + nx * (o + .006), tz = z + nz * (o + .006); out.text('훈증처리목', tx, tz, nx, nz, .17, y + ly + .125, .075, [.62, .1, .08]); out.text('이동금지', tx, tz, nx, nz, .12, y + ly + .035, .06, [.12, .12, .12]);
}

const planted = new Map(); // old trees given to the streamer's tree pools, once a visit
function* oldTree(s, env, out) {
  const o = s.old, F = out.far, S = out.near, seed = round(s.x); let x = s.x, z = s.z;
  // the nearest free ground inside the park
  if (!env.free(x, z, 3)) find: for (let q = 3; q < 24; q += 3) for (let i = 0; i < 12; i++) { const u = s.x + cos(i * .5236) * q, v = s.z + sin(i * .5236) * q; yield; if (env.free(u, v, 3)) { x = u; z = v; break find; } }
  const y = env.H(x, z), r = o.girth / 2 / PI, gink = o.sp === 'gink', col = gink ? [.39, .355, .31] : [.37, .335, .29], M = [], L = s.limbs[o.sp];
  // an old tree is several stems grown into one bole: each stem is a drawn tree leaning outwards
  const stem = (a, off, h, lean, w, by = 0) => { const t = hash(seed, M.length, 92) * 6, c = cos(t) * h * w, n = sin(t) * h * w; M.push([c, 0, -n, 0, cos(a) * lean * h, h, sin(a) * lean * h, 0, n, 0, c, 0, x + cos(a) * off, y + by, z + sin(a) * off, 1]); };
  if (gink) { stem(0, 0, o.h, .02, 1.05); for (let i = 0; i < 5; i++) stem(i * 1.257 + hash(seed, i, 93) * .5, r * .45, o.h * (.7 + .2 * hash(seed, i, 94)), .2 + .16 * hash(seed, i, 95), 1); }
  else { stem(0, 0, o.h, .03, 1.02); for (let i = 0; i < 3; i++) stem(i * 2.1 + .6, r * .4, o.h * (.72 + .12 * hash(seed, i, 94)), .22, .85); }
  const arms = []; for (let i = 0; i < 4; i++) { const a = i * 1.571 + .4 + hash(seed, i, 96) * .6, q = r + 2.6 + 1.1 * hash(seed, i, 97), h = 3.1 + 1.1 * hash(seed, i, 98); arms.push([a, q, h]); stem(a, q, o.h * .36, .45, 1.15, h); }
  F.at(x, y, z);
  // bole with grown together flutes
  const top = gink ? 3.4 : 4.6, B = []; for (let i = 0; i <= 9; i++) { const t = i / 9; B.push([0, -.4 + (top + .4) * t, 0, r * (1 + .42 * (1 - min(1, t * 4)) ** 2 - .3 * t - .28 * max(0, t - .7) / .3), 1.5 - t]); } tube(F, B, 20, col, { lobes: .1 }); F.rock(0, top, 0, r * .45, r * .3, r * .45, col, { seed, sides: 9, rows: 3, sunk: .5, rough: .12, smooth: true });
  yield;
  M.forEach((m, i) => { if (i >= M.length - 4) return; for (const l of i ? L.slice(0, 3) : L) { const P = []; for (let j = 0; j < l.length; j += 4) { const [a, b, c, q] = l.slice(j, j + 4), f = max(0, 1 - b * 1.7), yy = m[5] * b; if (yy < 1 && i) continue; P.push([m[0] * a + m[4] * b + m[8] * c + m[12] - x, yy, m[2] * a + m[6] * b + m[10] * c + m[14] - z, q * m[5] * (1.05 + (i ? .9 : 1.3) * f)]); } if (P.length > 1) tube(F, P, i ? 6 : 8, col); } });
  yield;
  for (const [a, q, h] of arms) {
    const c = cos(a), n = sin(a), k = (e, v, w) => [c * e, v, n * e, w]; tube(F, [k(r * .5, 2, .34 * r + .12), k(r + .5, 2.55, .24 + r * .06), k(r + 1.5, h - .35, .2 + r * .05), k(q - .35, h, .175 + r * .04), k(q, h + .22, .15 + r * .035), k(q + .22, h + .6, .13), k(q + .5, h + 1.15, .11)], 9, col, { lobes: .05 });
    // steel prop with a padded saddle on a concrete foot
    const d = r + 1.7, ly = h - .3 + (.45 * (1.7 - 1.5) / max(.3, q - r - 1.5)) - (.2 + r * .05), px = c * d, pz = n * d, g = env.H(x + px, z + pz) - y; F.bar([px, g, pz], [px, ly - .06, pz], .06, .06, 8, [.36, .4, .35]); S.at(x + px, y + g, z + pz, -a).box(0, -.1, 0, .42, .2, .42, [.6, .59, .56], { taper: .9 }); S.box(0, .1, 0, .2, .02, .2, [.3, .33, .3]);
    S.at(x + px, y + ly, z + pz, -a); S.box(0, -.08, 0, .34, .03, .4, [.33, .37, .33], { bottom: true }); S.box(0, -.05, 0, .32, .05, .36, RUBBER); for (const e of [-1, 1]) S.box(0, -.06, e * .2, .3, .22, .02, [.33, .37, .33]); out.solid(x + px, z + pz, .14, y + ly);
  }
  // aerial roots hang from the old ginkgo's limbs
  if (o.girth > 9) { F.at(x, y, z); for (let i = 0; i < 7; i++) { const a = arms[i % 4][0] + (hash(seed, i, 99) - .5) * .3, d = r + .3 + .5 * hash(seed, i, 100), L = .25 + .4 * hash(seed, i, 101); F.bar([cos(a) * d, 2.35, sin(a) * d], [cos(a) * d, 2.35 - L, sin(a) * d], .09, .025, 6, tint(col, .9), 1); } }
  yield; roots(S, env, { x, y, z, h: r / .0139 * .85, sp: 'zelk' }, seed, col);
  // bare soil and leaf litter inside the fence
  S.at(0, 0, 0).mark(1); for (let i = 0; i < 24; i++) for (let j = 0; j < 3; j++) { const p = (i, j) => { const a = i / 24 * 2 * PI, e = r * .8 + (2.95 + .1 * sin(i * 2.6) - r * 0 + r * .2) * j / 3, u = x + cos(a) * e, v = z + sin(a) * e; return [u, env.H(u, v) + (j > 2 ? 0 : .15), v]; }; S.quad(p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), tint([.37, .3, .22], .84 + .3 * hash(seed, i * 3 + j, 105)), Array(4).fill([0, 1, 0])); } S.mark();
  out.solid(x, z, r * .95, y + 6);
  // low iron fence that steps with the ground, open where something stands in the way
  const n = 12, q = r + 3.1, C = Array.from({ length: n }, (_, i) => { const a = (i + .5) / n * 2 * PI, u = x + cos(a) * q, v = z + sin(a) * q; return [u, env.H(u, v), v]; }), ok = []; for (const p of C) { yield; ok.push(env.free(p[0], p[2], .1)); }
  F.at(0, 0, 0); S.at(0, 0, 0);
  for (let i = 0; i < n; i++) {
    const a = C[i], b = C[(i + 1) % n]; if (ok[i]) { F.bar([a[0], a[1] - .1, a[2]], [a[0], a[1] + .98, a[2]], .032, .032, 6, IRON, 1); S.rock(a[0], a[1] + 1.01, a[2], .045, .045, .045, IRON, { rough: 0, sides: 6, rows: 2, sunk: 0, smooth: true }); }
    if (!ok[i] || !ok[(i + 1) % n]) continue; const P = (t, h) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + h, a[2] + (b[2] - a[2]) * t], len = hypot(b[0] - a[0], b[2] - a[2]), m = round(len / .2);
    F.bar(P(0, .18), P(1, .18), .015, .015, 4, IRON); F.bar(P(0, .84), P(1, .84), .018, .018, 4, IRON); for (let j = 1; j < m; j++) S.bar(P(j / m, .08), P(j / m, .93), .0075, .0075, 3, IRON); for (let t = .5 / len; t < 1; t += .8 / len) { const p = P(t, 0); out.solid(p[0], p[2], .12, p[1] + .95); }
    yield;
  }
  // notice board outside the fence, facing away from the tree
  let ba = null; for (let i = 0; i < 12 && ba === null; i++) { const a = hash(seed, 7) * 6 + i * .5236; yield; if (env.free(x + cos(a) * (q + .7), z + sin(a) * (q + .7), .8)) ba = a; } ba ??= 0;
  const bx = x + cos(ba) * (q + .7), bz = z + sin(ba) * (q + .7), by = env.H(bx, bz), nx = cos(ba), nz = sin(ba), face = [.09, .22, .16]; S.at(bx, by, bz, atan2(nx, nz));
  S.box(0, -.15, 0, 1.1, .3, .42, [.6, .59, .57], { taper: .94 }); for (const e of [-.42, .42]) S.box(e, .1, 0, .09, .5, .13, [.5, .49, .47]); S.box(0, .55, 0, 1.06, .86, .13, [.56, .55, .53], { bottom: true }); S.box(0, .6, .056, .96, .76, .03, face, { bottom: true, top: face });
  o.words.forEach((w, i) => { const h = i ? .056 : .095, Y = by + (i ? 1.12 - i * .095 : 1.2); out.text(w, bx + nx * .078, bz + nz * .078, nx, nz, min(.44, w.length * h * (i ? .44 : .47)), Y, h, i ? [.9, .9, .84] : [.96, .94, .82]); }); out.solid(bx, bz, .4, by + 1.4);
  const st = G()?.streamer; if (st?.addTrees && !planted.has(s.k)) planted.set(s.k, st.addTrees(gink ? 'gink' : 'zelk', new Float32Array(M.flat()), [x, y + o.h / 2, z, o.h * .9]));
}

export function* build(s, env, out) {
  if (s.nest) { nest(out.far, out.near, s.nest, seedOf(s.x, s.z)); return; }
  if (s.old) { yield* oldTree(s, env, out); return; }
  const S = out.near, T = s.T || s.L.map(i => ({ x: s.a[i + 12], z: s.a[i + 14], y: s.a[i + 13], h: s.a[i + 5], sp: s.sp })), q = seedOf(s.x, s.z) + s.sp?.charCodeAt(0) | 0, all = s.all, cap = all ? 2600 : 300;
  const room = () => S.tris + out.far.tris < cap;
  const flat = t => !s.planted && Math.abs(env.H(t.x + 2, t.z) - env.H(t.x - 2, t.z)) + Math.abs(env.H(t.x, t.z + 2) - env.H(t.x, t.z - 2)) < .5;
  if (!s.wood) {
    // a planting of one year keeps its supports together, so whole squares have them; the other things are strewn
    const young = all || hash(q, 101) < .2, legs = hash(q, 102) < .6 ? 3 : 4;
    for (const [n, t] of T.entries()) {
      const e = seedOf(t.x, t.z), h = hash(e, 103); t.y ??= env.H(t.x, t.z); if (!room()) break;
      if (t.h < 8.4) { if (young && h < .7 && !s.planted && t.sp !== 'pine') supports(S, env, t, all ? 3 + (n & 1) : legs, e); else if (h > .965 && flat(t)) edging(S, env, t, e); }
      else { if (t.sp === 'zelk' && (h < .08 || all)) roots(S, env, t, e); if (t.sp !== 'pine' && (h > .94 || all)) plate(S, out, t, e); if (h > .4 && h < .425 && flat(t) || all && n % 4 === 2) edging(S, env, t, e); }
      yield;
    }
  }
  // clear ground between the trees, away from every trunk
  const spot = (n, r) => { for (let i = 0; i < 6; i++) { const x = s.x + (hash(q, n * 7 + i, 111) - .5) * (all ? 26 : 28), z = s.z + (hash(q, n * 7 + i, 112) - .5) * (all ? 26 : 28); if (T.some(t => hypot(t.x - x, t.z - z) < r + .5) || !env.free(x, z, r)) continue; return [x, z]; } };
  const across = (x, z) => atan2(env.H(x - 1, z) - env.H(x + 1, z), env.H(x, z - 1) - env.H(x, z + 1)); // faces downhill
  const hill = all || s.wood && env.H(s.x, s.z) > 45 && hypot(env.H(s.x + 6, s.z) - env.H(s.x - 6, s.z), env.H(s.x, s.z + 6) - env.H(s.x, s.z - 6)) > 1.6; // piles of cut wood lie on wooded slopes, not on park lawns
  const near = (p, x, z) => p && hypot(p[0] - x, p[1] - z) < 3; let p, used = [];
  const take = (n, r, f) => { p = spot(n, r); if (p && !used.some(u => near(u, ...p))) { used.push(p); f(...p); } };
  if (all || hash(q, 121) < (s.wood ? .1 : .035)) { take(1, .6, (x, z) => stump(S, env, x, z, q + 1)); yield; }
  if (all || s.wood && hash(q, 122) < .08) { take(2, 1.2, (x, z) => log(S, env, x, z, q + 2)); yield; }
  if (all || hill && hash(q, 123) < .05) { take(3, 1.3, (x, z) => { woodPile(S, env, x, z, across(x, z), q + 3); out.solid(x, z, .7, env.H(x, z) + .7); }); yield; }
  if (all || hill && hash(q, 124) < .05) { take(4, 1.4, (x, z) => { fumigation(S, out, env, x, z, across(x, z), q + 4); out.solid(x, z, .75, env.H(x, z) + .75); }); yield; }
}
