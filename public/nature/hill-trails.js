// Hiking paths on Seoul's hills: log and sleeper steps with stakes, rough granite steps, coir matting (야자매트), rope rails, signposts to the next
//   summit, national point number plates, split log benches, air dust guns at trail heads, path side stones and bare roots.
//   Where: every c 7 way (OpenStreetMap path, drawn 2.6 m wide) of the loaded chunks is cut into runs of 12 m; a run is dressed only on forest or
//   rock ground above 35 m that really slopes. Its grade picks the work: steep runs get steps, gentle ones matting or roots and stones.
//   Everything lies on the drawn path (rows() repeats the 3 m rows and the 0.065 m lift of src/chunk-worker.js), so pieces follow the slope.
//   ESTIMATES: which path has which steps, all sizes and looks, the spots of benches, plates, dust guns and signposts (no survey is in the repo).
//   Facts: summit names and spots are the manifest `places` of kind "peak"; the distance on a board is the straight line and says so (직선).
//   Signposts stand first of all at the 886 mapped guide posts of the hills (public/data/nature/hill-walks.json), then at other forks.
//   A national point number (국가지점번호) is worked out for the very spot of the plate: Korea 2000 unified TM (EPSG:5179), a letter for each 100 km
//   (다사 is Seoul), four digits each of 10 m. The plate itself is an estimate, the number is not a survey reading.
import { hash, tint, mix } from './kit.js';
import * as walks from './hill-walks.js'; // deck walks, pavilions, springs, lookouts: drawn by this module's sites
export const load = env => walks.load(env); // c 7 ways carry a bridge flag also where only a few metres are one, so it is not asked here: walks.deckNear() knows the decks and the boardwalks of the chunk
export const id = 'hill-trails', R = 42, FINE = 3;
const { hypot, abs, max, min, floor, ceil, sin, cos, PI, atan2, sign, round } = Math;
const RUN = 12, HALF = 1.3, LIFT = .065;
const LOG = [.43, .34, .25], OLD = [.45, .41, .36], TAR = [.27, .22, .18], SOIL = [.47, .385, .285], STONE = [.585, .575, .555], CUT = [.52, .44, .34], COIR = [.415, .345, .25], ROOT = [.36, .285, .215], ROPE = [.66, .60, .47], STEEL = [.50, .52, .53], BROWN = [.39, .29, .21], CREAM = [.93, .90, .80];

// ---- the national grid --------------------------------------------------------------------------------------------------------------------
const A = 6378137, F = 1 / 298.257222101, E2 = F * (2 - F), K0 = .9996, RAD = PI / 180;
const arcOf = p => A * ((1 - E2 / 4 - 3 * E2 ** 2 / 64 - 5 * E2 ** 3 / 256) * p - (3 * E2 / 8 + 3 * E2 ** 2 / 32 + 45 * E2 ** 3 / 1024) * sin(2 * p) + (15 * E2 ** 2 / 256 + 45 * E2 ** 3 / 1024) * sin(4 * p) - 35 * E2 ** 3 / 3072 * sin(6 * p));
export function utmk(lat, lon) {
  const p = lat * RAD, s = sin(p), c = cos(p), n = A / Math.sqrt(1 - E2 * s * s), t = (s / c) ** 2, e = E2 / (1 - E2), g = e * c * c, a = (lon - 127.5) * RAD * c;
  return [1e6 + K0 * n * (a + (1 - t + g) * a ** 3 / 6 + (5 - 18 * t + t * t + 72 * g - 58 * e) * a ** 5 / 120), 2e6 + K0 * (arcOf(p) - arcOf(38 * RAD) + n * s / c * (a * a / 2 + (5 - t + 9 * g + 4 * g * g) * a ** 4 / 24 + (61 - 58 * t + t * t + 600 * g - 330 * e) * a ** 6 / 720))];
}
export function pointNumber(lat, lon) {
  const [e, n] = utmk(lat, lon), L = '가나다라마바사아자차카타파하', d = v => String(floor(v % 1e5 / 10)).padStart(4, '0');
  return `${L[floor(e / 1e5) - 7]}${L[floor(n / 1e5) - 13]} ${d(e)} ${d(n)}`;
}

// ---- one way as a line you can ask for places on the drawn surface ---------------------------------------------------------------------------
const lengthOf = p => { let L = 0; for (let i = 1; i < p.length; i++) L += hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return L; };
export function lineOf(pts, H) {
  const S = [0], P = [pts[0]];
  for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], l = hypot(bx - ax, bz - az), m = max(1, ceil(l / 3)); if (l > .01) for (let k = 1; k <= m; k++) { P.push([ax + (bx - ax) * k / m, az + (bz - az) * k / m]); S.push(S.at(-1) + l / m); } }
  const E = [], edge = i => E[i] ||= (() => { const a = P[max(0, i - 1)], b = P[min(P.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * HALF, nz = (b[0] - a[0]) / l * HALF; return [H(P[i][0] + nx, P[i][1] + nz) + LIFT, H(P[i][0] - nx, P[i][1] - nz) + LIFT]; })();
  let c = 1; const seg = s => { while (c > 1 && S[c - 1] > s) c--; while (c < S.length - 1 && S[c] < s) c++; return c; };
  return {
    len: S.at(-1),
    // [x, y, z, tx, tz]: s along, d to the side (n = (-tz, tx)), y on the path surface inside its edges and on the ground outside
    at(s, d = 0) {
      const i = seg(s), a = P[i - 1], b = P[i], L = S[i] - S[i - 1] || 1, t = (s - S[i - 1]) / L, tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L, x = a[0] + (b[0] - a[0]) * t - tz * d, z = a[1] + (b[1] - a[1]) * t + tx * d;
      let y = H(x, z); if (abs(d) <= HALF) { const p = edge(i - 1), q = edge(i), u = (d / HALF + 1) / 2; y = max(y, (p[1] + (p[0] - p[1]) * u) * (1 - t) + (q[1] + (q[0] - q[1]) * u) * t); }
      return [x, y, z, tx, tz];
    },
  };
}

// ---- sites -------------------------------------------------------------------------------------------------------------------------------------
const cache = new WeakMap(), G = () => globalThis.__game, cell = (x, z) => round(x * 2) + ',' + round(z * 2);
// wood; bare ground of the high ridges; grass and scrub of a low hill with wood close by (Baebongsan, Eungbongsan, Ujangsan)
const wood = (env, x, z) => { const c = env.cover(x, z); return c % 6 === 1 || ((c === 0 || c === 6) && env.H(x, z) > 180) || c === 2 && env.H(x, z) > 40 && [[25, 0], [-25, 0], [0, 25], [0, -25]].some(([a, b]) => env.cover(x + a, z + b) % 6 === 1); };
const wayPick = (pts, k) => hash(round(pts[0][0] * 4), round(pts[0][1] * 4), k);
function plan(ways, tx, tz, env, guide) {
  const out = [], heads = [], posts = [], K = `${tx}_${tz}_`, { H } = env, node = new Map(), done = [];
  walks.lay(ways, tx, tz);
  ways.forEach((w, wi) => {
    if (w.c !== 7 || w.ys) return;
    const { pts } = w, len = lengthOf(pts); if (len < 5) return;
    pts.forEach((p, i) => { const k = cell(...p), a = node.get(k) || node.set(k, { x: p[0], z: p[1], arms: [], first: wi, at: i }).get(k); for (const j of [i - 1, i + 1]) if (pts[j]) { const l = hypot(pts[j][0] - p[0], pts[j][1] - p[1]) || 1; a.arms.push([(pts[j][0] - p[0]) / l, (pts[j][1] - p[1]) / l]); } });
    if (len < 9) return;
    const L = lineOf(pts, H), n = max(1, round(len / RUN)), st = len / n;
    for (let k = 0; k < n; k++) {
      const a = k * st, m = L.at(a + st / 2), [x, y, z, ux, uz] = m; if (y < 35 || !wood(env, x, z) || walks.deckNear(x, z, 4) < 1.7) continue;
      const near = done.some(o => o[2] !== wi && abs(o[0] - x) < 11 && abs(o[1] - z) < 11); if (near || done.filter(o => hypot(o[0] - x, o[1] - z) < 27).length > 3) continue; // a knot of paths stays partly bare; paths drawn twice side by side are dressed once
      const a0 = max(0, a - 5), a1 = min(len, a + st + 5); let g = 0; for (let q = 0; q < 4; q++) g += abs(L.at(a0 + (a1 - a0) * (q + 1) / 4)[1] - L.at(a0 + (a1 - a0) * q / 4)[1]) / (a1 - a0);
      const cr = (H(x - uz * 5, z + ux * 5) - H(x + uz * 5, z - ux * 5)) / 10; if (g < .05 && abs(cr) < .07) continue;
      const h1 = wayPick(pts, 1), h2 = hash(wi + tx * 97, k + tz * 89, 2), h3 = hash(wi + tx * 97, (k >> 1) + tz * 89, 4), rocky = g > .46 || (y > 320 ? h1 < .75 : h1 < .28);
      const t = g > .165 ? (h3 < .1 ? 'r' : rocky ? 'g' : h1 < .66 ? 's' : 't') : g < .115 && abs(cr) < .2 && wayPick(pts, 3) < .55 ? 'm' : 'r';
      done.push([x, z, wi]); out.push({ k: t + K + wi + '_' + k, t, x, z, r: st / 2 + 2, ways, wi, a, b: a + st, g, cr, seed: floor(h2 * 1e6), bench: t !== 's' && g < .13 && hash(wi, k, tx * 31 + tz) < .07, plate: hash(wi + 7, k, tx * 37 + tz) < .02 });
    }
  });
  const peaks = G()?.manifest?.places?.filter(p => p.kind === 'peak') || [];
  const G0 = guide.filter(g => floor(g[0] / 500) === tx && floor(g[1] / 500) === tz); for (const n of node.values()) n.real = n.arms.length > 1 && G0.some(g => hypot(g[0] - n.x, g[1] - n.z) < 9);
  for (const n of [...node.values()].sort((a, b) => b.real - a.real)) {
    if (H(n.x, n.z) < 40 || !wood(env, n.x, n.z)) continue;
    if ((n.real || n.arms.length >= 3) && !posts.some(p => hypot(p.x - n.x, p.z - n.z) < (n.real ? 30 : 110))) {
      const boards = []; for (const p of peaks.map(p => ({ p, d: hypot(p.x - n.x, p.z - n.z) })).sort((a, b) => a.d - b.d)) {
        if (p.d < 120 || p.d > 2600 || boards.length > 1 || (p.p.ele || 1e9) < H(n.x, n.z)) continue;
        const f = q => (q[0] * (p.p.x - n.x) + q[1] * (p.p.z - n.z)) / p.d, arm = n.arms.filter(q => !boards.some(b => b.arm[0] * q[0] + b.arm[1] * q[1] > .5)).sort((a, b) => f(b) - f(a))[0];
        if (arm && f(arm) > .45) boards.push({ arm, name: p.p.name.replace(/\(.*/, '').trim(), d: p.d });
      }
      if (boards.length) { const s = { k: `j${K}${n.first}_${n.at}`, t: 'j', x: n.x, z: n.z, r: 3, arms: n.arms, boards, ways }; posts.push(s); out.push(s); }
    }
  }
  // trail heads: a path end that touches a street, with woods 30 m up the path
  ways.forEach((w, wi) => {
    if (w.c !== 7 || w.ys) return; const len = lengthOf(w.pts); if (len < 34) return;
    for (const e of [0, 1]) {
      const [x, z] = e ? w.pts.at(-1) : w.pts[0]; if (heads.some(p => hypot(p.x - x, p.z - z) < 90) || H(x, z) < 30 || wayPick(w.pts, 5 + e) < .35 || !ways.some(r => r.c <= 5 && r.pts.some((p, i) => i && segD(x, z, r.pts[i - 1], p) < r.w / 2 + 3))) continue;
      const L = lineOf(w.pts, H), q = L.at(e ? len - 32 : 32); if (!wood(env, q[0], q[2]) || q[1] < H(x, z) + 1) continue;
      const s = { k: `h${K}${wi}_${e}`, t: 'h', x, z, r: 9, ways, wi, end: e }; heads.push(s); out.push(s);
    }
  });
  return out;
}
const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return hypot(a[0] + dx * t - x, a[1] + dz * t - z); };
// outside the game (tests, the stand) one run of each kind, 40 m apart
const SAMPLE = [...'gstmrjh'].map((t, i) => { const x = i * 40, w = { c: 7, w: 2.6, pts: [[x, 14], [x + 1, 2], [x, -12]] }; return { k: t + 'sample', t, x, z: 1, r: 14, ways: [w], wi: 0, a: 1, b: 25, g: .3, cr: 0, seed: 77 + i, bench: t === 'm', plate: t === 'r', end: 0, arms: [[0, 1], [0, -1], [1, 0]], boards: [{ arm: [0, -1], name: '관악산', d: 1234 }, { arm: [1, 0], name: '삼성산', d: 2210 }] }; });
export function sites(D, x, z, r, env) {
  const st = G()?.streamer, out = walks.sites(D, x, z, r, env); let fresh = 0;
  if (!st) return SAMPLE.filter(s => hypot(s.x - x, s.z - z) < r + s.r);
  for (let tx = floor((x - r) / 500); tx <= floor((x + r) / 500); tx++) for (let tz = floor((z - r) / 500); tz <= floor((z + r) / 500); tz++) {
    const ways = st.roadsOfChunk(tx, tz, true); if (!ways?.length) continue;
    let L = cache.get(ways); if (!L) { if (fresh++) continue; cache.set(ways, L = plan(ways, tx, tz, env, D.guide)); }
    for (const s of L) if (hypot(s.x - x, s.z - z) < r + s.r) out.push(s);
  }
  return out;
}

// ---- building ----------------------------------------------------------------------------------------------------------------------------------
export function* build(site, env, out) {
  if ('defknpqywvbc'.includes(site.t)) return yield* walks.build(site, env, out);
  const { H } = env, by = H(site.x, site.z), rel = p => [p[0] - site.x, p[1] - by, p[2] - site.z], coll = G()?.streamer?.collider;
  const { far, near } = out; far.at(site.x, by, site.z); near.at(site.x, by, site.z);
  const blocked = (x, z, r) => env.cover(x, z) === 3 || !!coll?.hits({ x, z }, r);
  // four corners in any turning direction, made to look towards `to`
  const face = (o, a, b, c, d, col, to) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = (u[1] * v[2] - u[2] * v[1]) * to[0] + (u[2] * v[0] - u[0] * v[2]) * to[1] + (u[0] * v[1] - u[1] * v[0]) * to[2]; return n >= 0 ? o.quad(a, b, c, d, col) : o.quad(d, c, b, a, col); };
  // block from its four top corners, sides dropping by `deep`; skip: side numbers left out
  const block = (o, T, deep, col, top = col, skip = '') => {
    const cx = (T[0][0] + T[2][0]) / 2, cz = (T[0][2] + T[2][2]) / 2, dn = p => [p[0], p[1] - deep, p[2]];
    face(o, ...T, top, [0, 1, 0]); for (let i = 0; i < 4; i++) if (!skip.includes(i)) { const a = T[i], b = T[(i + 1) % 4]; face(o, a, b, dn(b), dn(a), col, [(a[0] + b[0]) / 2 - cx, 0, (a[2] + b[2]) / 2 - cz]); }
  };
  const up = (p, h) => [p[0], p[1] + h, p[2]];
  // y part and side part of a triangle's normal, to pick its turning direction
  const nrm = (a, b, c) => { const u = [0, 1, 2].map(i => b[i] - a[i]), v = [0, 1, 2].map(i => c[i] - a[i]); return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; }, turn = (a, b, c) => nrm(a, b, c)[1], turn3 = (a, b, c, x, z) => { const n = nrm(a, b, c); return n[0] * x + n[2] * z > 0; }, sideOf = (a, b, c, t) => { const n = nrm(a, b, c); return n[2] * t[3] - n[0] * t[4]; };
  if (site.t === 'j') return yield* signpost();
  // Regional ridge paths supply their own unpaved ground profile.
  const way = site.ways[site.wi], L = (way.ridgeLine || lineOf)(way.pts, H), P = (s, d, h = 0) => up(rel(L.at(max(0, min(L.len, s)), d)), h);
  const rnd = (i, k) => hash(site.seed + i, k, 11);
  if (site.t === 'h') return yield* dustGun();
  // other ways that were there first keep the ground where two cross
  const others = site.ways.filter((w, i) => w !== way && (w.c < 7 || i < site.wi) && w.c < 8 && w.pts.some((p, j) => j && segD(site.x, site.z, w.pts[j - 1], p) < site.r + w.w));
  const clear = s => { const [x, , z] = L.at(s); if (walks.deckNear(x, z, 3) < 1.7) return false; for (const w of others) for (let j = 1; j < w.pts.length; j++) if (segD(x, z, w.pts[j - 1], w.pts[j]) < w.w / 2 + .75) return false; return !blocked(x, z, .5); };
  const ok = []; for (let s = site.a; s < site.b + 1; s++) { ok.push(clear(min(s, site.b))); yield; }
  const free = s => ok[max(0, min(ok.length - 1, floor(s - site.a)))] && ok[max(0, min(ok.length - 1, ceil(s - site.a)))];
  const grade = s => { const a = max(0, s - .7), b = min(L.len, s + .7); return (L.at(b)[1] - L.at(a)[1]) / (b - a || 1); }, crossAt = s => (L.at(s, .8)[1] - L.at(s, -.8)[1]) / 1.6;

  // -- steps: the front of each stands out of the slope and its tread runs back into it
  const steps = [];
  if ('gst'.includes(site.t)) for (let s = site.a, i = 0; s < site.b - .2; i++) {
    yield; const g = grade(s), rise = site.t === 'g' ? .205 : .175, d = max(.44, min(1.15, rise / max(.01, abs(g)))) * (.92 + .16 * rnd(i, 1)), e = s + d;
    const gap = rnd(floor(s / 5), 2) < .1; // a stretch the rain has worn bare
    if (abs(g) < .13 || abs(crossAt(s)) > (site.t === 'g' ? .4 : .34) || !free(s) || !free(min(site.b, e)) || e > site.b || gap) { s += .8; continue; }
    steps.push({ s, e, g, i }); s = e;
  }
  // no lone step or two in the middle of a slope: at least four in a row
  const flights = []; for (const q of steps) { const l = flights.at(-1); l && abs(l.at(-1).e - q.s) < .01 ? l.push(q) : flights.push([q]); }
  for (const { s, e, g, i } of flights.filter(l => l.length > 3).flat()) {
    yield;
    const lo = g > 0 ? s : e, hi = g > 0 ? e : s, f = sign(hi - lo), off = (rnd(i, 3) - .5) * .12;
    if (site.t === 'g') {
      // from afar one block a step; up close it hides inside the single stones
      const sl = tint(mix(STONE, [.51, .50, .48], rnd(i, 23)), .82 + .2 * rnd(i, 24)), F0 = P(lo + f * .09, off - .66, .07), F1 = P(lo + f * .09, off + .66, .07), B0 = P(hi + f * .06, off - .66, .005), B1 = P(hi + f * .06, off + .66, .005), fr = [F0[0] - B0[0], 0, F0[2] - B0[2]];
      face(far, F0, F1, B1, B0, sl, [0, 1, 0]); face(far, up(F0, -.2), up(F1, -.2), F1, F0, tint(sl, .8), fr);
      const n = [1, 1, 2, 2, 2, 3][floor(rnd(i, 5) * 6)], W = 1.3 + .3 * rnd(i, 4), cut = Array.from({ length: n - 1 }, (_, j) => (j + 1) / n + (rnd(i * 5 + j, 6) - .5) * .5 / n); let x = off - W / 2;
      for (let j = 0; j < n; j++) {
        const x1 = off - W / 2 + W * (cut[j] ?? 1) - .02, q = k => rnd(i * 5 + j, 7 + k) - .5, top = .105 + q(0) * .05, col = tint(mix(mix(STONE, [.50, .50, .49], rnd(i * 5 + j, 20)), [.56, .54, .51], .8 * rnd(i * 5 + j, 22)), .8 + .3 * rnd(i * 5 + j, 21));
        // a rough hewn front: bulging in the middle, its upper edge knocked off
        const xm = (x + x1) / 2 + q(9) * .12, front = [[x + .02, q(1) * .11], [xm, -.05 + q(10) * .09], [x1 - .02, q(3) * .11]].map(([d, k], m) => { const b = P(lo + f * k, d, top - .045 + q(2) * .02 * (m - 1)), t = P(lo + f * (k + .035 + .03 * rnd(i * 5 + j, 30 + m)), d + (m - 1) * -.015, top + q(4) * .025 * (m - 1)); return [b, t]; });
        const back = [P(hi + f * .05, x + .02 + q(6) * .06, .025), P(hi + f * .05, x1 - .02 + q(5) * .06, .025)], ux = front[0][0][0] - back[0][0], uz = front[0][0][2] - back[0][2], mid = front[1][1];
        for (let m = 0; m < 2; m++) { const [a, ta] = front[m], [b, tb] = front[m + 1]; face(near, a, b, tb, ta, tint(col, 1.07 - .06 * m), [ux, .3, uz]); face(near, up(a, -.22), up(b, -.22), b, a, tint(col, .84 - .05 * m), [ux, 0, uz]); }
        face(near, front[0][1], mid, back[1], back[0], col, [0, 1, 0]); near.tri(...(turn(mid, front[2][1], back[1]) > 0 ? [mid, front[2][1], back[1]] : [mid, back[1], front[2][1]]), tint(col, .97));
        for (const [a, b, c, m] of [[front[0][0], front[0][1], back[0], -1], [front[2][0], front[2][1], back[1], 1]]) { const t = L.at(s); face(near, a, b, c, up(c, -.2), tint(col, .78), [-t[4] * m, 0, t[3] * m]); near.tri(...(m * sideOf(up(a, -.22), a, up(c, -.2), t) > 0 ? [up(a, -.22), a, up(c, -.2)] : [up(a, -.22), up(c, -.2), a]), tint(col, .78)); }
        x = x1 + .04;
      }
    } else {
      const tar = site.t === 't', w = (tar ? .68 : .66) + rnd(i, 4) * .08, sk = (rnd(i, 5) - .5) * .09, col = tint(tar ? mix(TAR, OLD, .3 * rnd(i, 6)) : mix(LOG, OLD, .35 + .5 * rnd(i, 6)), .85 + .22 * rnd(i, 7)), soil = tint(SOIL, .88 + .2 * rnd(i, 8));
      if (tar) { const T = [P(lo + sk, off - w, .125), P(lo - sk, off + w, .125), P(lo - sk + f * .17, off + w, .125 - .17 * abs(g) + .02), P(lo + sk + f * .17, off - w, .125 - .17 * abs(g) + .02)], D = tint(col, .85); block(far, T, .2, D, col, '123'); for (const [p, q, m] of [[0, 3, -1], [1, 2, 1]]) { const t = L.at(s); face(near, T[p], T[q], up(T[q], -.2), up(T[p], -.2), D, [-t[4] * m, 0, t[3] * m]); } }
      else { const r = .066 + .016 * rnd(i, 9), a = P(lo + sk, off - w, .052), b = P(lo - sk, off + w, .052); near.bar(a, b, r, r * (.86 + .2 * rnd(i, 10)), 5, col); const A0 = P(lo + sk * .92, off - w * .93, .052), B0 = P(lo - sk * .92, off + w * .93, .052); face(far, up(A0, -.05), up(B0, -.05), up(B0, .055), up(A0, .055), col, [f * -L.at(s)[3], 0, f * -L.at(s)[4]]); const l = hypot(b[0] - a[0], b[2] - a[2]), vx = -(b[2] - a[2]) / l, vz = (b[0] - a[0]) / l; for (const [p, k, m] of [[a, r, -1], [b, r * .9, 1]]) { const Q = [18, 90, 162, 234, 306].map(t => [p[0] + vx * cos(t * RAD) * k + vz * m * .004, p[1] + sin(t * RAD) * k, p[2] + vz * cos(t * RAD) * k - vx * m * .004]); face(near, Q[0], Q[1], Q[2], Q[3], CUT, [vz * m, 0, -vx * m]); const e = turn3(Q[0], Q[3], Q[4], vz * m, -vx * m); near.tri(Q[0], e ? Q[3] : Q[4], e ? Q[4] : Q[3], CUT); } }
      // trodden soil behind the log, open at the sides where the earth has run off
      const T = [P(lo + sk + f * .05, off - w + .04, .085), P(lo - sk + f * .05, off + w - .04, .085), P(hi, off + w - .1, .012), P(hi, off - w + .1, .012)];
      face(far, ...T, soil, [0, 1, 0]); for (const [p, q, m] of [[0, 3, -1], [1, 2, 1]]) { const a = T[p], b = T[q], t = L.at(s); face(near, a, b, up(b, -.05), up(a, -.13), tint(soil, .8), [-t[4] * m, 0, t[3] * m]); }
      for (const m of [-1, 1]) { const d0 = off + m * (w - .16 - .1 * rnd(i, 12 + m)), q = P(lo - f * (tar ? .03 : .095), d0, 0); if (tar) near.bar(up(q, .06), up(q, .15), .012, .012, 4, [.33, .25, .2], 1); else near.bar(up(q, -.1), [q[0], q[1] + .13 + .05 * rnd(i, 14 + m), q[2]], .027, .025, 4, tint(col, .9), 1); }
    }
  }

  // -- coir matting: 1.2 m wide, laid to the end of the run so that neighbouring runs join; pins hold its edges
  if (site.t === 'm') {
    const n = ceil((site.b - site.a) / 1.2), st = (site.b - site.a) / n, seedW = wayPick(way.pts, 8) * 40;
    for (let i = 0; i < n; i++) {
      yield; const a = site.a + i * st, b = a + st; if (!free(a) || !free(b) || abs(crossAt(a)) > .28) continue;
      const wob = s => .07 * sin(s * .23 + seedW), hem = .6, tone = .97 + .06 * rnd(i, 1), T = [-hem, -.2, .2, hem];
      const lap = i % 9 === 4 ? .012 : 0; // the next roll overlaps
      face(far, P(a, wob(a) - hem, .025), P(a, wob(a) + hem, .025), P(b, wob(b) + hem, .025), P(b, wob(b) - hem, .025), tint(COIR, tone), [0, 1, 0]);
      for (let j = 0; j < 3; j++) face(near, P(a, wob(a) + T[j], .037 + lap), P(a, wob(a) + T[j + 1], .037 + lap), P(b, wob(b) + T[j + 1], .037), P(b, wob(b) + T[j], .037), tint(COIR, tone * (j === 1 ? 1.05 : .98 - .03 * rnd(i, j + 2))), [0, 1, 0]);
      for (const m of [-1, 1]) { const q = P(a, wob(a) + m * hem, .037 + lap), r = P(b, wob(b) + m * hem, .037), t = L.at(a); face(far, q, r, P(b, wob(b) + m * (hem + .06), -.02), P(a, wob(a) + m * (hem + .06), -.02), tint(COIR, .9), [-t[4] * m, 1, t[3] * m]); }
      // the cords of the net that run along it, and stray fibres at the hem
      for (let k = 0; k < 9; k++) { const u = -hem + .06 + k * .135, w = .011, h = .042 + lap; face(near, P(a, wob(a) + u - w, h), P(a, wob(a) + u + w, h), P(b, wob(b) + u + w, .042), P(b, wob(b) + u - w, .042), tint(COIR, (k % 2 ? 1.1 : .84) * tone), [0, 1, 0]); }
      for (let k = 0; k < 4; k++) for (const m of [-1, 1]) { const s = a + (k + rnd(i * 4 + k, 30 + m)) * st / 4, t = L.at(s), q = P(s, wob(s) + m * hem, 0), yaw = atan2(-t[4] * m, t[3] * m) + (rnd(i * 4 + k, 33 + m) - .5); near.blade(...q, .02, .05, yaw, .05 + .05 * rnd(i * 4 + k, 36), tint(COIR, .95)); }
      if (i % 2) for (const m of [-1, 1]) { const q = P(a, wob(a) + m * (hem - .07), .042), r = P(a + .13, wob(a) + m * (hem - .07), .042); near.bar(up(q, .008), up(r, .008), .007, .007, 3, [.42, .38, .34]); }
    }
  }

  // -- rope rail: steep rock steps on the open side, log steps on some ways, traverses above a drop
  const down = crossAt((site.a + site.b) / 2) > 0 ? -1 : 1, steep = abs(site.cr) > .34, rail = site.t === 'g' ? site.g > .3 || steep : steep || 'st'.includes(site.t) && wayPick(way.pts, 4) < .4;
  if (rail) for (const m of site.t === 'g' && site.g > .62 ? [-1, 1] : [down]) {
    const n = round((site.b - site.a) / 2.4), st = (site.b - site.a) / n, iron = site.t === 'g', d = m * 1.12; let last = null;
    for (let i = 0; i <= n; i++) {
      yield; const s = site.a + i * st, q = free(s) && P(s, d); if (!q) { last = null; continue; }
      const h = iron ? 1 : .92, lean = [(rnd(i, 40 + m) - .5) * .06, (rnd(i, 42 + m) - .5) * .06], top = [q[0] + lean[0], q[1] + h, q[2] + lean[1]], w = tint(mix(LOG, OLD, .4 + .6 * rnd(i, 44)), .85 + .2 * rnd(i, 45));
      if (i < n || site.b > L.len - .1) { // the next run brings the post at the joint
        if (iron) { far.bar(up(q, -.15), top, .024, .024, 4, STEEL); near.bar(up(q, -.02), up(q, .03), .06, .035, 5, tint(STEEL, .8)); near.bar([top[0], top[1] - .04, top[2]], up(top, .005), .032, .012, 5, tint(STEEL, 1.1)); }
        else { far.bar(up(q, -.15), top, .055, .05, 5, w); near.bar(top, up(top, .035), .052, .022, 7, tint(w, 1.12)).bar(up(top, .03), up(top, .036), .026, .022, 6, tint(w, 1.12), 1); near.bar(up(top, -.13), up(top, -.09), .058, .058, 7, tint(w, .7)); }
        out.solid(q[0] + site.x, q[2] + site.z, .06, q[1] + by + h);
      }
      const eye = [up(top, -.11), up(top, -.48)];
      if (last) eye.forEach((b, k) => { const a = last[k], sag = p => { const x = a.map((v, j) => v + (b[j] - v) * p); x[1] -= (.07 + .05 * rnd(i, 46 + k)) * 4 * p * (1 - p); return x; }, o = k ? near : far, N = 2; for (let j = 0; j < N; j++) o.bar(sag(j / N), sag((j + 1) / N), iron ? .011 : .015, iron ? .011 : .015, 3, iron ? tint(STEEL, .85) : tint(ROPE, .85 + .15 * (j % 2))); });
      last = eye;
    }
  }

  // -- stones pushed to the edge of the path, bare roots across it
  for (let i = 0; i < 4; i++) {
    yield; const s = site.a + rnd(i, 60) * (site.b - site.a), m = rnd(i, 61) < .5 ? -1 : 1, big = rnd(i, 62), r = .07 + .2 * big ** 3 + (site.t === 'g' ? .05 : 0), q = P(s, m * (1.22 + r + .3 * rnd(i, 63)), 0), [x, , z] = L.at(s, m * 1.6);
    if (!free(s) || blocked(x, z, .2)) continue; const c = tint(mix(STONE, [.47, .45, .40], rnd(i, 64)), .78 + .28 * rnd(i, 65));
    near.rock(...q, r * 1.15, r * .75, r * (.75 + .4 * rnd(i, 66)), c, { seed: site.seed % 991 + i, rough: .34, sunk: .42, sides: r > .16 ? 7 : 5, rows: r > .16 ? 3 : 2, top: tint(c, 1.08) });
  }
  if (site.t === 'r' && !env.low) for (let i = 0; i < 2; i++) {
    if (rnd(i, 70) < .45) continue; const s0 = site.a + 3 + rnd(i, 71) * (site.b - site.a - 6), m = rnd(i, 72) < .5 ? -1 : 1; if (!free(s0)) continue;
    // a fan from the tree side: each root wanders, thins and dips under
    const n = 2 + floor(rnd(i, 73) * 3); for (let j = 0; j < n; j++) {
      yield; let s = s0 + (j - n / 2) * .28, d = m * 1.45, a = (rnd(i * 9 + j, 74) - .5) * 1.5, r = .03 + .028 * rnd(i * 9 + j, 75), p = P(s, d, -.045); const N = 4 + floor(rnd(i * 9 + j, 76) * 4), c = tint(ROOT, .8 + .35 * rnd(i * 9 + j, 77));
      for (let k = 1; k <= N; k++) { a += (rnd(i * 81 + j * 9 + k, 78) - .5) * 1; s += sin(a) * .3; d -= m * cos(a) * .3; if (s < 0 || s > L.len) break; const q = P(s, d, k === N ? -.03 : -.012 + .022 * rnd(i * 81 + j * 9 + k, 79)); near.bar(p, q, r, r *= .8, 5, c); p = q; }
    }
  }
  const spot = (s, d, r) => { const p = L.at(s, d); return walks.deckNear(p[0], p[2], 3) > 1.05 + r && !blocked(p[0], p[2], r) && !others.some(w => w.pts.some((q, j) => j && segD(p[0], p[2], w.pts[j - 1], q) < w.w / 2 + r)) && env.free(p[0], p[2], .15); };
  yield; if (site.bench) splitBench(); yield; if (site.plate) plate();

  // half a trunk, flat side up, on two short stubs
  function splitBench() {
    for (let q = 0; q < 4; q++) {
      const s = site.a + (site.b - site.a) * (.2 + .2 * q), m = down * (q % 2 ? 1 : -1), D = m * 1.95; if (!spot(s, D, .5)) continue;
      const a = P(s - .8, D), b = P(s + .8, D), l = hypot(b[0] - a[0], b[2] - a[2]), tilt = abs(a[1] - b[1]); if (tilt > .3 || l < 1.3) continue;
      const y = max(a[1], b[1], P(s, D)[1]) + .41, ux = (b[0] - a[0]) / l, uz = (b[2] - a[2]) / l, c = tint(OLD, .95), bark = [.33, .265, .2], cut = [.55, .45, .33], cr = 6, W = .175, E = [-.02, l + .03].map((k, e) => Array.from({ length: cr + 1 }, (_, i) => { const t = i / cr * PI; return [a[0] + ux * k - uz * cos(t) * W, y - sin(t) * .15 - (e ? .008 : 0), a[2] + uz * k + ux * cos(t) * W]; }));
      face(far, E[0][0], E[0][cr], E[1][cr], E[1][0], c, [0, 1, 0]);
      for (let i = 0; i < cr; i++) { const t = (i + .5) / cr * PI; face(far, E[0][i], E[0][i + 1], E[1][i + 1], E[1][i], tint(bark, .9 + .2 * rnd(i, 90)), [-uz * cos(t), -sin(t), ux * cos(t)]); }
      for (const [e, v] of [[E[0], -1], [E[1], 1]]) for (let i = 1; i < cr; i++) v < 0 ? face(far, e[0], e[i], e[i + 1], e[i + 1], cut, [-ux, 0, -uz]) : face(far, e[0], e[i], e[i + 1], e[i + 1], cut, [ux, 0, uz]);
      for (const x of [-.04, .06]) face(near, ...[[.05, x], [l - .1, x + .02], [l - .1, x + .026], [.05, x + .006]].map(([k, w]) => [a[0] + ux * k - uz * w, y + .003, a[2] + uz * k + ux * w]), [.27, .22, .18], [0, 1, 0]); // drying cracks
      for (const k of [.32, l - .32]) { const x = a[0] + ux * k, z = a[2] + uz * k, g = H(x + site.x, z + site.z) - by; far.bar([x, g - .1, z], [x, y - .12, z], .13, .12, 8, tint(bark, 1.05)); }
      for (const k of [.3, .8, 1.3]) out.solid(a[0] + ux * k + site.x, a[2] + uz * k + site.z, .2, y + by); return;
    }
  }
  // number plate on a steel post
  function plate() {
    for (let q = 0; q < 4; q++) {
      const s = site.a + (site.b - site.a) * (.3 + .15 * q), m = q % 2 ? 1 : -1, D = m * 1.6; if (!spot(s, D, .2)) continue;
      const w = L.at(s, D), p = rel(w), yaw = atan2(w[4] * m, -w[3] * m), nx = sin(yaw), nz = cos(yaw), O = G()?.manifest?.origin || { lat: 37.5665, lon: 126.978, kx: 88237.38, kz: 110950 }, y = w[1];
      far.bar(up(p, -.2), up(p, 2.02), .03, .03, 8, tint(STEEL, 1.05), 1); far.at(w[0], y, w[2], yaw); near.at(w[0], y, w[2], yaw);
      far.box(0, 1.5, .042, .5, .42, .012, [.90, .74, .12], { bottom: true }); far.box(0, 1.81, .0445, .5, .11, .012, [.10, .22, .42], { bottom: true });
      for (const v of [1.58, 1.84]) near.box(0, v, .02, .09, .03, .045, tint(STEEL, .8), { bottom: true }); for (const x of [-.225, .225]) for (const v of [1.525, 1.78]) near.box(x, v, .05, .014, .014, .006, STEEL);
      const X = w[0] + nx * .055, Z = w[2] + nz * .055, tag = pointNumber(O.lat - w[2] / O.kz, O.lon + w[0] / O.kx), [k, ...n] = tag.split(' ');
      out.text('국가지점번호', X, Z, nx, nz, .19, y + 1.832, .062, [.96, .96, .94]); out.text(k, X, Z, nx, nz, .075, y + 1.685, .085); out.text(n.join(' '), X, Z, nx, nz, .215, y + 1.58, .08); out.text('119 신고', X, Z, nx, nz, .085, y + 1.516, .04, [.70, .10, .08]);
      out.solid(w[0], w[2], .06, y + 2); far.at(site.x, by, site.z); near.at(site.x, by, site.z); return;
    }
  }
  // square timber post with pointed boards; each board lies along the arm of the path it names
  function* signpost() {
    const an = site.arms.map(a => atan2(a[1], a[0])).sort((a, b) => a - b); let best = 0, dir = 0; an.forEach((a, i) => { const g = (i + 1 < an.length ? an[i + 1] : an[0] + 2 * PI) - a; if (g > best) { best = g; dir = a + g / 2; } });
    let x, z, hit = true; for (const [r, t] of [[1.8, 0], [2.3, 0], [2, .4], [2, -.4], [2.9, 0]]) { yield; x = site.x + cos(dir + t) * r; z = site.z + sin(dir + t) * r; if (!site.ways.some(w => w.c < 8 && w.pts.some((q, j) => j && segD(x, z, w.pts[j - 1], q) < w.w / 2 + .15)) && !blocked(x, z, .15) && walks.deckNear(x, z, 3) > 1.25 && env.free(x, z, .05)) { hit = false; break; } }
    if (hit) return; const y = H(x, z), w = tint(BROWN, 1.05), yaw = atan2(site.boards[0].arm[0], site.boards[0].arm[1]) + PI / 2;
    far.at(x, y, z, yaw).box(0, -.3, 0, .125, 2.62, .125, w).box(0, 2.32, 0, .15, .07, .15, tint(w, .8), { taper: .35, bottom: true });
    near.at(x, y, z, yaw); for (const [a, b] of [[-.03, .9], [.025, 1.2]]) for (const m of [1, -1]) near.box(a * m, .15, m * .0625, .005, b, .002, tint(w, .6)); near.box(0, -.35, 0, .3, .37, .27, [.52, .51, .49], { taper: .8 });
    site.boards.forEach(({ arm, name, d }, i) => {
      const f = atan2(arm[0], arm[1]) - PI / 2, km = `직선 ${(d / 1000).toFixed(1)}km`, hy = 1.94 - i * .27, h = .2, l = 1.02, col = tint(BROWN, .92 + .16 * i); // local +x runs along the arm
      // the board is fixed to one side of the post
      far.at(x, y, z, f); near.at(x, y, z, f);
      const Q = [[-.2, 0], [l - .16, 0], [l - .02, h / 2], [l - .16, h], [-.2, h]], za = .064, zb = .099, F = (q, k) => [q[0], hy + q[1], k];
      far.quad(F(Q[0], zb), F(Q[1], zb), F(Q[3], zb), F(Q[4], zb), col).tri(F(Q[1], zb), F(Q[2], zb), F(Q[3], zb), col).quad(F(Q[1], za), F(Q[0], za), F(Q[4], za), F(Q[3], za), col).tri(F(Q[2], za), F(Q[1], za), F(Q[3], za), col);
      Q.forEach((q, j) => { const r = Q[(j + 1) % 5]; far.quad(F(q, za), F(r, za), F(r, zb), F(q, zb), tint(col, j > 1 && j < 4 ? 1.25 : .75)); });
      for (const k of [.04, h - .05]) near.box(0, hy + k, zb, .016, .016, .006, STEEL);
      // a pale line inside the edge, as on routed boards
      for (const k of [.014, h - .02]) near.box((l - .36) / 2, hy + k, zb, l - .1, .006, .001, CREAM);
      const ax = cos(f), az = -sin(f), nx = sin(f), nz = cos(f), nw = name.replace(/ /g, '').length * .039 + (name.includes(' ') ? .015 : 0);
      const put = (t, u, side, hw, v, hh) => out.text(t, x + ax * u + nx * (side > 0 ? zb + .003 : za - .003), z + az * u + nz * (side > 0 ? zb + .003 : za - .003), nx * side, nz * side, hw, y + hy + v, hh, CREAM);
      put(name, .36, 1, nw, .092, .075); put(km, .36, 1, .145, .032, .042); put(name, .46, -1, min(.34, nw), .092, .075); put(km, .46, -1, .145, .032, .042);
    });
    out.solid(x, z, .09, y + 2.3);
  }
  // cabinet with two coiled air hoses and blow guns, on a concrete pad beside the way up
  function* dustGun() {
    for (let q = 0; q < 8; q++) {
      yield; const s = 4 + (q >> 1) * 1.6, S = site.end ? L.len - s : s, m = q % 2 ? 1 : -1, D = m * 1.95; const w = L.at(S, D); if (!site.ways.every(r => r.c > 7 || r.pts.every((p, j) => !j || segD(w[0], w[2], r.pts[j - 1], p) > r.w / 2 + .3)) || blocked(w[0], w[2], .5) || !env.free(w[0], w[2], .2)) continue;
      const yaw = atan2(w[4] * m, -w[3] * m), c = cos(yaw), si = sin(yaw), hs = [[-.45, -.3], [.45, -.3], [.45, .35], [-.45, .35]].map(([a, b]) => H(w[0] + c * a + si * b, w[2] - si * a + c * b)), y = max(...hs) + .03, drop = y - min(...hs); if (drop > .5) continue;
      const g = [.23, .325, .275], pan = [.80, .81, .77], X = [.13, .13, .13]; far.at(w[0], y, w[2], yaw); near.at(w[0], y, w[2], yaw);
      far.box(0, -drop - .1, .02, .95, drop + .1, .7, [.56, .555, .53]).box(0, .05, -.06, .66, 1.2, .34, g);
      far.quad([-.36, 1.25, .17], [.36, 1.25, .17], [.36, 1.36, -.26], [-.36, 1.36, -.26], tint(g, 1.25)).quad([-.36, 1.21, .17], [.36, 1.21, .17], [.36, 1.25, .17], [-.36, 1.25, .17], tint(g, .8)); for (const e of [-1, 1]) { const a = [e * .36, 1.21, .17], b = [e * .36, 1.25, .17], d = [e * .36, 1.36, -.26], k = [e * .36, 1.21, -.26]; face(far, a, b, d, k, tint(g, .9), [e, 0, 0]); } far.quad([.36, 1.21, -.26], [-.36, 1.21, -.26], [-.36, 1.36, -.26], [.36, 1.36, -.26], tint(g, .8));
      near.box(0, .98, .11, .56, .18, .012, pan).box(0, .3, .11, .54, .6, .01, tint(g, 1.18)); for (let i = 0; i < 5; i++) near.box(0, .1 + i * .035, .11, .4, .012, .008, tint(g, .55)); for (const x of [-.3, .3]) for (const v of [.12, 1.16]) near.box(x, v, .11, .016, .016, .006, STEEL);
      for (const [e, hose] of [[-1, [.78, .60, .12]], [1, [.16, .33, .60]]]) {
        const x = e * .15; near.bar([x - .05, .9, .11], [x - .05, .9, .17], .018, .016, 6, STEEL, 1); // tap, then a slack coil hanging in turns
        let p = [x - .05, .885, .165]; const N = 34; for (let i = 1; i <= N; i++) { yield; const t = i / N, a = t * 2 * PI * 5.5, q = i === N ? [x + .075, .80, .16] : [x - .05 + .125 * t + cos(a) * .035 * min(1, (1 - t) * 6), .885 - sin(t * PI) * .52, .165 + sin(a) * .035]; near.bar(p, q, .008, .008, 3, hose); p = q; }
        near.bar([x + .075, .74, .165], [x + .07, .845, .165], .014, .017, 6, X, 2).bar([x + .07, .845, .15], [x + .07, .86, .26], .015, .011, 6, tint([.62, .14, .10], 1), 2).bar([x + .07, .86, .26], [x + .07, .868, .36], .005, .004, 4, STEEL, 1).box(x + .075, .79, .185, .008, .05, .008, STEEL).box(x + .07, .83, .125, .02, .02, .04, STEEL, { bottom: true });
      }
      out.text('먼지털이', w[0] + si * .1185, w[2] + c * .1185, si, c, .19, y + 1.035, .085, [.10, .25, .17]);
      out.solid(w[0], w[2], .36, y + 1.36); return;
    }
  }
}
