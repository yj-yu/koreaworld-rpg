// The made walks of Seoul's hills: timber deck walks with rails (무장애숲길, 자락길), timber stairs, and what stands beside them at its mapped place:
//   rest pavilions (정자), springs (약수터) with their exercise corner, lookout decks, trail boards, benches. hill-trails.js calls it.
// Where: public/data/nature/hill-walks.json (scripts/nature/hill-walks.mjs; Overture Maps, OpenStreetMap contributors, ODbL). The road chunks draw 37 km of
//   mapped boardwalks as a sloping floor with posts and a hand rail (road-structs.js type 12): those get planks, steps and middle rails here, laid on the
//   floor the streamer hands out. Mapped stretches of 30 m and more that they leave out, 4 km, are built here whole. The deck rings of Baebongsan
//   and Bongsan are not mapped as decks and stay soil paths.
// Facts: Seoul city (news.seoul.go.kr/env/archives/992): timber deck 2 m wide, under 8 % steep, a wider place to pass (3 to 4.5 m) every 50 m, rest
//   places every 200 m. Names of pavilions and springs are the mapped ones.
// ESTIMATES: rail height and pattern, planks, colours, the height of a deck above the ground, which side is widened, form and roof of the
//   pavilions (most are mapped with one symbol), everything at the springs, board pictures, the direction of benches.
//   A deck stands on the highest ground under it: the slope of the real ones is kept by winding, the game's 10 m heights leave some stretches steeper.
import { hash, tint, mix } from './kit.js';
import { courseFile } from './mountain-courses.js';
const RAILS = globalThis.__koopRails ||= []; // the top rails, for the hands (lib/handrails.js): two ends in the world, and the way from the rail to the walk
const handrail = (s, by, q, r, nx, nz) => { if (RAILS.length > 6000) RAILS.splice(0, 3000); RAILS.push([s.x + q[0], by + q[1], s.z + q[2], s.x + r[0], by + r[1], s.z + r[2], nx, nz]); };
const TREADS = globalThis.__koopTreads ||= []; // each step built, for the feet of the player (people/treads.js takes them when it is there)
export const id = 'hill-walks', R = 42, FINE = 3;
const { hypot, abs, max, min, floor, ceil, sin, cos, PI, atan2, round, sign } = Math, T2 = PI * 2, G = () => globalThis.__game;
const HW = 1, RUN = 7, BAY = 1.35;
const DECK = [.55, .465, .37], AGED = [.52, .49, .44], RAIL = [.43, .325, .235], LEG = [.36, .28, .21], STONE = [.50, .485, .46], CONC = [.60, .59, .56], TILE = [.255, .265, .275], RED = [.45, .235, .165], GREEN = [.20, .335, .27], STEEL = [.60, .62, .62], BLUE = [.26, .43, .55], ROOFS = [[.30, .235, .185], [.255, .265, .275], [.33, .26, .20]];
// a site is drawn from R (far) or FINE (near) metres off its circle: r is chosen so that the parts come and go at these distances from its middle
const FAR = d => d - R, NEAR = d => d - FINE;

export async function load(env) {
  const d = await env.json('nature/hill-walks.json'), P = [];
  const put = (t, k, x, z, reach, o) => P.push({ k: t + k, t, x, z, r: FAR(reach), ...o });
  d.pav.forEach(([x, z, n, a, b, yaw, open, name], i) => { if (d.spring.some(q => q[2] && hypot(q[0] - x, q[1] - z) < 3.5)) return; /* the roof mapped over a spring is the spring's own */ const o = { n, a: a / 10, b: b / 10, yaw: yaw / 100, open, name, seed: i }; put('p', i, x, z, 100, o); P.push({ k: 'q' + i, t: 'q', x, z, r: NEAR(26), ...o }); });
  d.spring.forEach(([x, z, s, name], i) => put(s ? 'y' : 'w', i, x, z, s ? 60 : 32, { name, seed: i }));
  d.view.forEach(([x, z, dir], i) => put('v', i, x, z, 75, { dir, seed: i }));
  d.board.forEach(([x, z], i) => put('b', i, x, z, 48, { seed: i }));
  for (let i = 0; i < d.bench.length; i += 3) put('c', i / 3, d.bench[i], d.bench[i + 1], 36, { back: d.bench[i + 2], seed: i });
  const guide = []; for (let i = 0; i < d.guide.length; i += 2) guide.push([d.guide[i], d.guide[i + 1]]);
  // decks: line in metres, box; cut into runs when the player first comes near. SEG: every piece by 40 m cells, for whoever has to keep clear of them
  // the mapped stairs of the national park courses (mountain-courses.json) stand as stairs too
  const far = await courseFile(env).catch(() => null);
  const decks = d.decks.concat((far?.stairs || []).map(([st, ...l]) => [st + 2, ...l])).map(([st, x, z, ...r], i) => { const p = [[x / 10, z / 10]]; for (let k = 0; k < r.length; k += 2) p.push([(x += r[k]) / 10, (z += r[k + 1]) / 10]); const X = p.map(q => q[0]), Z = p.map(q => q[1]); return { i, st, pts: p, box: [min(...X), max(...X), min(...Z), max(...Z)], runs: null }; });
  SEG.clear(); known.clear(); decks.forEach(addSegs); return { P, guide, decks, demo: G() ? null : demo() };
}
// outside the game (tests, preview): a winding deck, a flight of stairs
function demo() {
  return [[[0, 0], [9, 3], [16, 10], [15, 22], [4, 26]], [[60, 0], [60, 20]]].flatMap((P, i) => { const d = { i: 'x' + i, pts: P.map(([x, z]) => [x - 13500, z + 15200]) }; addSegs(d); return runs(d); }).concat(((w) => pieces(w, 'x'))({ w: 2, pts: Array.from({ length: 25 }, (_, i) => [-13400 + i * .9, 15200 + i * .4]), ys: Array.from({ length: 25 }, (_, i) => 30.5 + max(0, i - 9) * .4) }));
}

// ---- decks -------------------------------------------------------------------------------------------------------------------------------------
const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return hypot(a[0] + dx * t - x, a[1] + dz * t - z); };
const SEG = new Map(), cell = (x, z) => floor(x / 40) * 65536 + floor(z / 40);
function addSegs(d) { for (let i = 1; i < d.pts.length; i++) { const a = d.pts[i - 1], b = d.pts[i], s = [a, b, 2 * HW, 7, true, d]; for (let x = floor(min(a[0], b[0]) / 40); x <= floor(max(a[0], b[0]) / 40); x++) for (let z = floor(min(a[1], b[1]) / 40); z <= floor(max(a[1], b[1]) / 40); z++) { const k = x * 65536 + z; SEG.get(k)?.push(s) || SEG.set(k, [s]); } } }
/** metres from the middle line of the nearest deck, at most r (r under 40) */
export function deckNear(x, z, r = 6) { let m = r; for (const k of new Set([cell(x - r, z - r), cell(x + r, z - r), cell(x - r, z + r), cell(x + r, z + r)])) for (const s of SEG.get(k) || []) m = min(m, segD(x, z, s[0], s[1])); return m; }
// stations every 1.9 m or less and at every bend: place, distance along, mitred side vector
function stations(pts) {
  const S = []; let s = 0;
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], l = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, ceil(l / 1.9)); if (l < .05) continue; for (let k = S.length ? 1 : 0; k <= n; k++) S.push({ x: a[0] + (b[0] - a[0]) * k / n, z: a[1] + (b[1] - a[1]) * k / n, s: s + l * k / n, v: k === n ? i : k ? -1 : 0 }); s += l; }
  S.forEach((p, i) => { const u = S[max(0, i - 1)], v = S[min(S.length - 1, i + 1)], d = (a, b) => { const l = hypot(b.x - a.x, b.z - a.z) || 1; return [-(b.z - a.z) / l, (b.x - a.x) / l]; }, m = i ? d(u, p) : d(p, v), n = i < S.length - 1 ? d(p, v) : m, q = [m[0] + n[0], m[1] + n[1]], l = hypot(...q); if (l < .35) { p.nx = n[0]; p.nz = n[1]; } else { const k = min(1.45, 2 / l) / l; p.nx = q[0] * k; p.nz = q[1] * k; } });
  return S;
}
function runs(w) {
  const out = [], S = stations(w.pts); if (S.length < 3) return out;
  for (let i = 0, k = 0; i < S.length - 1; k++) {
    const j = S.length - 1 - i < RUN * 1.5 ? S.length - 1 : i + RUN, m = S[(i + j) >> 1], half = (S[j].s - S[i].s) / 2, o = { x: m.x, z: m.z, w, S, i, j, own: {}, seed: round(w.pts[0][0] * 4) ^ round(w.pts[0][1] * 4) }; i = j;
    out.push({ k: `d${w.i}_${k}`, t: 'd', r: FAR(w.st > 1 ? 120 : 62) + half, ...o }, { k: `e${w.i}_${k}`, t: 'e', r: NEAR(30) + half, ...o }, { k: `f${w.i}_${k}`, t: 'f', r: NEAR(11) + half, ...o });
  }
  return out;
}
export function sites(D, x, z, r, env) {
  const out = [], put = s => { if (abs(s.x - x) < r + s.r && hypot(s.x - x, s.z - z) < r + s.r) out.push(s); }; D.P.forEach(put); D.demo?.forEach(put);
  let fresh = 0; for (const w of D.decks) { const b = w.box, q = r + 60; if (x < b[0] - q || x > b[1] + q || z < b[2] - q || z > b[3] + q || !w.runs && fresh++ > 2) continue; (w.runs ||= runs(w)).forEach(put); }
  const st = G()?.streamer; let near = 0;
  if (st) for (let tx = floor((x - 34) / 500); tx <= floor((x + 34) / 500); tx++) for (let tz = floor((z - 34) / 500); tz <= floor((z + 34) / 500); tz++) {
    const ways = st.roadsOfChunk(tx, tz, true); if (!ways?.length) continue; if (!laid.has(ways) && near++) continue; lay(ways, tx, tz).forEach(put);
  }
  return out;
}
// the boardwalks of the road chunks: a point each metre with the height of the floor, posts at every second one. 8 m to a site
const laid = new WeakMap(), known = new Set(), isBoards = w => w.c === 7 && w.ys?.length > 2 && w.w <= 2.1 && hypot(w.pts[1][0] - w.pts[0][0], w.pts[1][1] - w.pts[0][1]) < 1.02 && !(w.pts[0][0] > -8760 && w.pts[0][0] < -7560 && w.pts[0][1] > -1250 && w.pts[0][1] < 130);
/** the boardwalks of one chunk as sites; from then on deckNear() knows them too */
export function lay(ways, tx, tz) {
  let L = laid.get(ways); if (L) return L; const B = ways.filter(isBoards), id = tx * 65536 + tz; if (!known.has(id)) { known.add(id); for (const w of B) addSegs({ pts: w.pts, laid: true }); }
  laid.set(ways, L = B.flatMap((w, i) => pieces(w, `${tx}.${tz}.${i}`))); return L;
}
function pieces(w, id) {
  const out = [], N = w.pts.length - 1;
  for (let i = 0; i < N; i += 8) { const j = min(N, i + 8), m = w.pts[(i + j) >> 1], o = { x: m[0], z: m[1], w, i, j, seed: round(m[0] * 4) ^ round(m[1] * 4) }; out.push({ k: `k${id}_${i}`, t: 'k', r: NEAR(32), ...o }, { k: `n${id}_${i}`, t: 'n', r: NEAR(14), ...o }); }
  return out;
}
// pieces of the other ways round a run, of this chunk and its neighbours: [a, b, width, class, deck], found once for its three sites
function* around(s) {
  if (s.own.near) return s.own.near; const L = [], st = G()?.streamer; let n = 0;
  for (let x = s.x - 40; x < s.x + 41; x += 40) for (let z = s.z - 40; z < s.z + 41; z += 40) for (const q of SEG.get(cell(x, z)) || []) if (q[5] !== s.w && !q[5].laid && !L.includes(q)) L.push(q);
  for (const w of st ? st.roadWaysAround(s.x, s.z, 24) : []) { if (w.c > 7) continue; if (++n % 60 === 0) yield; for (let i = 1; i < w.pts.length; i++) { const a = w.pts[i - 1], b = w.pts[i]; if (min(a[0], b[0]) < s.x + 28 && max(a[0], b[0]) > s.x - 28 && min(a[1], b[1]) < s.z + 28 && max(a[1], b[1]) > s.z - 28) L.push([a, b, w.w, w.c, false, null, w.ys && w.c === 7 ? [w.ys[i - 1], w.ys[i]] : 0]); } }
  return s.own.near = L;
}

// ---- building ----------------------------------------------------------------------------------------------------------------------------------
export function* build(site, env, out) { yield* ({ d: deck, e: deck, f: deck, k: boards, n: boards, p: pavilion, q: pavilion, y: spring, w: tap, v: lookout, b: board, c: bench })[site.t](site, env, out); }
const kit = (o) => {
  const F = { face(a, b, c, d, col, to) { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = (u[1] * v[2] - u[2] * v[1]) * to[0] + (u[2] * v[0] - u[0] * v[2]) * to[1] + (u[0] * v[1] - u[1] * v[0]) * to[2]; n >= 0 ? o.quad(a, b, c, d, col) : o.quad(d, c, b, a, col); },
    // squared timber from a to b, w wide, h high (a, b: middle of its top); no ends, no underside
    beam(a, b, w, h, col, under = false) { const l = hypot(b[0] - a[0], b[2] - a[2]) || 1, x = -(b[2] - a[2]) / l * w / 2, z = (b[0] - a[0]) / l * w / 2, P = (p, e, d) => [p[0] + x * e, p[1] - d, p[2] + z * e]; F.face(P(a, -1, 0), P(a, 1, 0), P(b, 1, 0), P(b, -1, 0), tint(col, 1.08), [0, 1, 0]); for (const e of [-1, 1]) F.face(P(a, e, 0), P(b, e, 0), P(b, e, h), P(a, e, h), col, [x * e, 0, z * e]); if (under) F.face(P(a, -1, h), P(a, 1, h), P(b, 1, h), P(b, -1, h), tint(col, .8), [0, -1, 0]); return F; } };
  return F;
};
const up = (p, h) => [p[0], p[1] + h, p[2]], mid = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

function* deck(s, env, out) {
  const { H } = env, { S, i: i0, j: i1 } = s, N = S.length - 1, others = yield* around(s), o = s.t === 'd' ? out.far : out.near, F = kit(o), by = H(s.x, s.z), cd = (x, z) => [x - s.x, z - s.z];
  o.at(s.x, by, s.z); const h = (i, k) => hash(s.seed + i, k, 21), old = .25 + .65 * hash(s.seed, 1, 22), steel = s.w.st === 3, plank = steel ? tint(STEEL, .78 + .08 * old) : mix(DECK, AGED, old), rail = steel ? tint(STEEL, .86) : mix(RAIL, AGED, old * .35); // st 3: stairs of steel grating on bare rock
  // highest ground under the deck at a station and half way to the next ones (the drawn soil band lies 6 cm above the ground)
  const base = i => { if (i < 0 || i > N) return base(max(0, min(N, i))); const p = S[i]; if (p.g !== undefined) return p.g; let m = -1e9; for (const q of [S[max(0, i - 1)], S[min(N, i + 1)], p]) for (const e of [-1.05, 0, 1.05]) m = max(m, H((p.x + q.x) / 2 + p.nx * e, (p.z + q.z) / 2 + p.nz * e)); return p.g = m + .065; };
  // the soil band under the deck is a way too: only a way that leads off the line of the deck counts
  const C = s.w.pts, leaves = (q, o) => { const l = hypot(o[0] - q[0], o[1] - q[1]) || 1, t = min(1, 2 / l), x = q[0] + (o[0] - q[0]) * t, z = q[1] + (o[1] - q[1]) * t; return l > .3 && !C.some((c, k) => k && segD(x, z, C[k - 1], c) < .5); };
  const along = (w, x, z, i) => { if (segD(x, z, w[0], w[1]) > .6) return false; const u = w[1][0] - w[0][0], v = w[1][1] - w[0][1], dx = S[i + 1].x - S[i].x, dz = S[i + 1].z - S[i].z; return abs(u * dx + v * dz) > .9 * hypot(u, v) * hypot(dx, dz); };
  // where another way meets this one: 3 a boardwalk of the road chunks (same height), 2 a deck, 1 a plain path (the deck comes down to it), an open end counts as a path
  const touch = i => { const p = S[i]; if (p.m !== undefined) return p.m; if (p.v < 0) return p.m = 0; let m = i === 0 || i === N ? 1 : 0; for (const w of others) for (const e of [0, 1]) { const q = w[e]; if (abs(q[0] - p.x) < .35 && abs(q[1] - p.z) < .35 && leaves(q, w[1 - e])) { m = max(m, w[6] ? 3 : w[4] ? 2 : 1); if (w[6]) p.l = w[6][e]; } } return p.m = m; };
  const ring = i => { const p = S[i]; let m = H(p.x, p.z); for (let a = 0; a < 8; a++) m = max(m, H(p.x + cos(a * PI / 4) * 1.05, p.z + sin(a * PI / 4) * 1.05)); return m + .065; };
  const top = i => {
    const p = S[i]; if (p.y !== undefined) return p.y; let y = max((base(i - 2) + 2 * base(i - 1) + 3 * base(i) + 2 * base(i + 1) + base(i + 2)) / 9 + .2, base(i) + .1), best = 5;
    for (let j = max(0, i - 4); j <= min(N, i + 4); j++) if (touch(j)) { const d = abs(S[j].s - p.s); if (d >= best || d > 4.5) continue; best = d; }
    if (best < 5) for (let j = max(0, i - 4); j <= min(N, i + 4); j++) if (touch(j) && abs(S[j].s - p.s) === best) { const t = min(1, best / 4.5), q = touch(j) > 2 ? S[j].l : touch(j) > 1 ? ring(j) + .16 : ring(j) - (best < .1 ? .03 : -.03); y = max(q + (y - q) * t, best < .1 ? q : base(i) + .03); break; }
    return p.y = y;
  };
  // the place to pass: three spans wide, on the side that falls away, every 50 m, not at a bend or a joint
  const bay = i => {
    const p = S[i]; if (p.w !== undefined) return p.w; p.w = 0;
    const n = floor((p.s + 25) / 50), at = n * 50 - .95; if (n < 1) return 0; const c = p.s >= at && S[i - 1]?.s < at ? i : i > 0 && S[i - 1].s >= at && S[i - 2]?.s < at ? i - 1 : 0; if (c < 3 || c > N - 4) return 0;
    for (let j = c - 2; j <= c + 2; j++) if (touch(j) || abs(S[j].nx * S[j + 1].nx + S[j].nz * S[j + 1].nz) < .985 || abs(top(j + 1) - top(j)) / (S[j + 1].s - S[j].s) > .13) return 0;
    const q = S[c], e = H(q.x + q.nx * 2, q.z + q.nz * 2) < H(q.x - q.nx * 2, q.z - q.nz * 2) ? 1 : -1;
    for (const j of [c, c + 1]) for (const d of [1.4, 2.3]) { const x = S[j].x + S[j].nx * e * d, z = S[j].z + S[j].nz * e * d; if (env.cover(x, z) === 3 || G()?.streamer?.collider?.kindAt?.(x, z) || H(x, z) > top(j) - .06 || others.some(w => segD(x, z, w[0], w[1]) < w[2] / 2 + .3 && (w[4] || w[3] < 7))) return 0; }
    return p.w = e;
  };
  const wide = (i, e) => HW + (bay(i) === e ? BAY : 0), P = (i, d, y = 0) => { const p = S[i]; return [p.x + p.nx * d - s.x, top(i) - by + y, p.z + p.nz * d - s.z]; }, E = (i, e, inn = 0, y = 0) => P(i, e * (wide(i, e) - inn), y);
  // nothing over a street, no rail where another way joins
  const street = i => { const x = (S[i].x + S[i + 1].x) / 2, z = (S[i].z + S[i + 1].z) / 2; return others.some(w => w[3] <= 5 && segD(x, z, w[0], w[1]) < w[2] / 2 + 1.2); };
  const open = (i, e) => { const f = t => { const a = E(i, e), b = E(i + 1, e), x = a[0] + (b[0] - a[0]) * t + s.x, z = a[2] + (b[2] - a[2]) * t + s.z; return arms.some(w => segD(x, z, w[0], w[1]) < (w[4] ? .88 : 1)); }, mx = (S[i].x + S[i + 1].x) / 2, mz = (S[i].z + S[i + 1].z) / 2, arms = others.filter(w => w[3] === 7 && !along(w, mx, mz, i) && !along(w, S[i].x, S[i].z, i) && !along(w, S[i + 1].x, S[i + 1].z, i)); return f(.15) || f(.5) || f(.85); };
  const shut = [[], []], skip = []; for (let i = i0; i < i1; i++) { yield; skip[i] = street(i); for (const e of [0, 1]) shut[e][i] = !skip[i] && !open(i, e ? 1 : -1); }
  const steps = i => { const d = top(i + 1) - top(i), l = S[i + 1].s - S[i].s; return abs(d) / l > .19 ? max(1, round(abs(d) / .165)) : 0; };
  if (s.t === 'd') {
    for (let i = i0; i < i1; i++) {
      yield; if (skip[i]) continue; const n = steps(i), A = [E(i, -1), E(i, 1)], B = [E(i + 1, -1), E(i + 1, 1)], col = tint(plank, .8 + .1 * h(i, 2));
      if (n) for (let k = 0; k < n; k++) { // treads run level and cross the walked slope in their middle: a foot is never more than half a step off
        const rise = B[0][1] > A[0][1], y = A[0][1] + (B[0][1] - A[0][1]) * (k + .5) / n, a = [0, 1].map(e => mid(A[e], B[e], k / n)), b = [0, 1].map(e => mid(A[e], B[e], (k + 1) / n)), q = p => [p[0], y, p[2]], lo = rise ? a : b, up = rise ? -1 : 1, dx = (B[0][0] - A[0][0]) * up, dz = (B[0][2] - A[0][2]) * up, r = abs(B[0][1] - A[0][1]) / n;
        const u = b[0][0] - a[0][0] + b[1][0] - a[1][0], v = b[0][2] - a[0][2] + b[1][2] - a[1][2], l = hypot(u, v) || 1; if (TREADS.length > 6000) TREADS.splice(0, 3000); TREADS.push([s.x + (a[0][0] + a[1][0] + b[0][0] + b[1][0]) / 4, s.z + (a[0][2] + a[1][2] + b[0][2] + b[1][2]) / 4, u / l, v / l, l / 4, hypot(a[1][0] - a[0][0], a[1][2] - a[0][2]) / 2, by + y]);
        F.face(q(a[0]), q(a[1]), q(b[1]), q(b[0]), tint(col, 1.12), [0, 1, 0]); F.face(q(lo[0]), q(lo[1]), [lo[1][0], y - r, lo[1][2]], [lo[0][0], y - r, lo[0][2]], tint(col, .74), [dx, 0, dz]);
      } else F.face(A[0], A[1], B[1], B[0], col, [0, 1, 0]);
      for (const e of [0, 1]) {
        const sg = e ? 1 : -1, a = A[e], b = B[e], to = [S[i].nx * sg, 0, S[i].nz * sg], d = n ? .34 : .24; F.face(up(a, .01), up(b, .01), up(b, -d), up(a, -d), tint(LEG, .95 + .1 * h(i, 3 + e)), to);
        if (shut[e][i]) { const q = E(i, sg, .05, 1.06), r = E(i + 1, sg, .05, 1.06); handrail(s, by, q, r, -S[i].nx * sg, -S[i].nz * sg); }
        if (shut[e][i]) F.beam(E(i, sg, .05, 1.06), E(i + 1, sg, .05, 1.06), .1, .05, tint(rail, .96 + .12 * h(i, 5 + e)));
      }
    }
    for (let i = i0; i <= i1; i++) for (const e of [0, 1]) { // posts carry the rail and stand in the ground; the last one of a run belongs to the next run
      yield; const sg = e ? 1 : -1, r = shut[e][i] || shut[e][i - 1], own = i < i1 || i1 === N; if (!own || skip[i] && skip[i - 1] !== false) continue;
      const p = E(i, sg, .05), g = H(p[0] + s.x, p[2] + s.z) - by - .15, y = r ? p[1] + 1.01 : p[1] - .03; if (y - g < .1 || !r && p[1] - g < .5) continue;
      o.at(s.x, by, s.z); const yaw = atan2(S[i].nx, S[i].nz), c = cos(yaw) * .045, q = sin(yaw) * .045, Q = [[-c - q, q - c], [c - q, -q - c], [c + q, c - q], [q - c, c + q]].map(([a, b]) => [p[0] + a, p[2] + b]);
      for (let k = 0; k < 4; k++) { const a = Q[k], b = Q[(k + 1) % 4]; F.face([a[0], g, a[1]], [b[0], g, b[1]], [b[0], y, b[1]], [a[0], y, a[1]], tint(rail, .84 + .06 * (k & 1)), [a[0] + b[0] - 2 * p[0], 0, a[1] + b[1] - 2 * p[2]]); }
    }
    return;
  }
  if (s.t === 'e') {
    // walking floor and rails that hold, one body per straight stretch; two middle rails, kerb board
    for (let i = i0; i < i1;) {
      if (skip[i]) { i++; continue; } let j = i + 1; const both = k => shut[0][k] && shut[1][k], st = both(i), hd = k => atan2(-(S[k + 1].z - S[k].z), S[k + 1].x - S[k].x), a0 = hd(i);
      while (j < i1 && !skip[j] && both(j) === st && abs(sin(hd(j) - a0)) < .035 && j - i < 8) j++;
      const L = S[j].s - S[i].s, mx = (S[i].x + S[j].x) / 2, mz = (S[i].z + S[j].z) / 2, y0 = top(i), Q = []; for (let k = i; k <= j; k++) Q.push([S[k].s - S[i].s - L / 2, top(k) - y0]);
      const ex = (a, b, d) => [a[0] + d, a[1] + (b[1] - a[1]) / (b[0] - a[0] || 1) * d]; Q[0] = ex(Q[0], Q[1], -.14); Q[Q.length - 1] = ex(Q.at(-1), Q.at(-2), .14);
      out.path?.(mx, mz, y0, a0, Q, HW, st ? 1 : 0); for (let k = i; k <= j; k++) { const e = bay(k); if (e && k === i | bay(k - 1) !== e && k < j) out.path?.((S[k].x + S[k + 1].x) / 2 + S[k].nx * e * 1.7, (S[k].z + S[k + 1].z) / 2 + S[k].nz * e * 1.7, top(k), hd(k), [[-1, 0], [1, top(k + 1) - top(k)]], .65, 0); }
      yield; i = j;
    }
    for (let i = i0; i < i1; i++) for (const e of [0, 1]) {
      yield; if (!shut[e][i]) continue; const sg = e ? 1 : -1;
      for (const y of [.36, .7]) F.beam(E(i, sg, .05, y), E(i + 1, sg, .05, y), .04, .09, tint(rail, .9 + .14 * h(i, 7 + e + y * 10)));
      if (bay(i) === sg && bay(i + 1) === sg) { // bench at the outer rail of the wide place
        const a = E(i, sg, .42), b = E(i + 1, sg, .42), q = tint(mix(RAIL, DECK, .5), 1.05); for (const d of [-.13, 0, .13]) { const m = p => [p[0] + S[i].nx * d, p[1] + .45, p[2] + S[i].nz * d]; F.beam(mid(m(a), m(b), .1), mid(m(a), m(b), .9), .11, .045, q); }
        for (const t of [.2, .8]) { const p = mid(a, b, t); o.at(p[0] + s.x, p[1] + by, p[2] + s.z, atan2(S[i].nx, S[i].nz)).box(0, 0, 0, .07, .41, .36, tint(LEG, .9)).at(s.x, by, s.z); }
      }
    }
    return;
  }
  // planks with open joints, screws, post caps
    for (let i = i0; i < i1; i++) {
    if (skip[i]) continue; const n = steps(i), m = n ? n : round((S[i + 1].s - S[i].s) / .148), A = [E(i, -1, .02), E(i, 1, .02)], B = [E(i + 1, -1, .02), E(i + 1, 1, .02)];
    for (let k = 0; k < m; k++) {
      if (k % 3 === 0) yield; const t0 = k / m, t1 = (k + (n ? .86 : .945)) / m, r = h(i * 41 + k, 11), col = tint(mix(plank, AGED, .3 * h(i * 41 + k, 12)), .84 + .26 * r), q = (e, t) => { const p = mid(A[e], B[e], t); return n ? [p[0], A[0][1] + (B[0][1] - A[0][1]) * (k + .5) / n + .012, p[2]] : up(p, .013); };
      if (n) { const f = B[0][1] > A[0][1] ? [0, .16] : [.84, 1]; F.face(q(0, t0), q(1, t0), q(1, (k + 1) / m), q(0, (k + 1) / m), col, [0, 1, 0]); F.face(up(q(0, (k + f[0]) / m), .004), up(q(1, (k + f[0]) / m), .004), up(q(1, (k + f[1]) / m), .004), up(q(0, (k + f[1]) / m), .004), [.30, .27, .24], [0, 1, 0]); } // dark nosing strip against slipping
      else F.face(q(0, t0), q(1, t0), q(1, t1), q(0, t1), col, [0, 1, 0]);
    }
  }
  for (let i = i0; i < i1; i++) for (const e of [0, 1]) if (shut[e][i] || shut[e][i - 1]) {
    yield; const sg = e ? 1 : -1, p = E(i, sg, .05), yaw = atan2(S[i].nx, S[i].nz); o.at(p[0] + s.x, p[1] + by, p[2] + s.z, yaw).box(0, 1.06, 0, .115, .035, .115, tint(rail, .82), { taper: .45 });
    for (const y of [.31, .65]) o.box(0, y, -.048, .012, .012, .006, STEEL); o.at(s.x, by, s.z);
  }
}

const STEP = .16, FLOOR = [.655, .555, .46], POST = [.56, .465, .38]; // the colours of the chunk's own boardwalk
function* boards(s, env, out) {
  const o = out.near, F = kit(o), P = s.w.pts, Y = s.w.ys, N = P.length - 1, hw = s.w.w / 2, by = Y[(s.i + s.j) >> 1], h = (i, k) => hash(s.seed + i, k, 23); o.at(s.x, by, s.z);
  const nor = i => { const a = P[max(0, i - 1)], b = P[min(N, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }, E = (i, d, y) => { const n = nor(i); return [P[i][0] + n[0] * d - s.x, Y[i] - by + y, P[i][1] + n[1] * d - s.z]; };
  const steps = i => abs(Y[i + 1] - Y[i]) > .19 * hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]) ? ceil(abs(Y[i + 1] - Y[i]) / STEP) : 0;
  if (s.t === 'k') { // two middle rails from post to post; treads and risers where the walk is a stair
    for (let i = s.i; i < s.j; i++) for (const e of [-1, 1]) { const q = E(i, e * (hw - .05), 1.08), r = E(i + 1, e * (hw - .05), 1.08), n = nor(i); handrail(s, by, q, r, -n[0] * e, -n[1] * e); }
    for (let i = s.i; i < s.j; i += 2) for (const e of [-1, 1]) { yield; const j = min(N, i + 2); for (const y of [.36, .7]) F.beam(E(i, e * (hw - .05), y), E(j, e * (hw - .05), y), .035, .09, tint(POST, .84 + .16 * h(i, 3 + e + y * 10))); }
    for (let i = s.i; i < s.j; i++) {
      const n = steps(i); yield; if (!n) continue; const A = [E(i, -hw, 0), E(i, hw, 0)], B = [E(i + 1, -hw, 0), E(i + 1, hw, 0)], rise = B[0][1] > A[0][1], up1 = rise ? -1 : 1, dx = (B[0][0] - A[0][0]) * up1, dz = (B[0][2] - A[0][2]) * up1, r = abs(B[0][1] - A[0][1]) / n;
      for (let k = 0; k < n; k++) {
        const t0 = k / n, t1 = (k + 1) / n, y = A[0][1] + (B[0][1] - A[0][1]) * (t0 + t1) / 2 + .01, q = (e, t) => { const p = mid(A[e], B[e], t); return [p[0], y, p[2]]; }, lo = rise ? t0 : t1, c = tint(FLOOR, .92 + .16 * h(i * 9 + k, 5)), a = q(0, lo), b = q(1, lo), lip = rise ? min(t1, t0 + .05) : max(t0, t1 - .05);
        F.face(q(0, t0), q(1, t0), q(1, t1), q(0, t1), c, [0, 1, 0]); F.face(a, b, [b[0], y - r, b[2]], [a[0], y - r, a[2]], tint(FLOOR, .62), [dx, 0, dz]);
        F.face(up(q(0, lo), .004), up(q(1, lo), .004), up(q(1, lip), .004), up(q(0, lip), .004), [.30, .27, .24], [0, 1, 0]); // dark strip against slipping
        for (const e of [0, 1]) { const u = q(e, t0), v = q(e, t1), f = rise ? u : v, g = [f[0], y - r, f[2]]; (rise === (e === 1)) ? o.tri(u, v, g, tint(FLOOR, .7)) : o.tri(v, u, g, tint(FLOOR, .7)); } // the side of the step
      }
    }
    return;
  }
  for (let i = s.i; i < s.j; i++) { // planks with open joints
    if (steps(i)) continue; const A = [E(i, -hw, .014), E(i, hw, .014)], B = [E(i + 1, -hw, .014), E(i + 1, hw, .014)], m = 7;
    for (let k = 0; k < m; k++) { if (k % 3 === 0) yield; const t0 = k / m, t1 = (k + .94) / m; F.face(mid(A[0], B[0], t0), mid(A[1], B[1], t0), mid(A[1], B[1], t1), mid(A[0], B[0], t1), tint(mix(FLOOR, AGED, .35 * h(i * 7 + k, 12)), .82 + .26 * h(i * 7 + k, 11)), [0, 1, 0]); }
  }
  for (let i = s.i + (s.i & 1); i < s.j; i += 2) for (const e of [-1, 1]) { yield; const p = E(i, e * (hw - .05), 0), n = nor(i); o.at(p[0] + s.x, p[1] + by, p[2] + s.z, atan2(n[0], n[1])); o.box(0, 1.05, 0, .13, .035, .13, tint(POST, .85), { taper: .45 }); for (const y of [.31, .65]) o.box(0, y, -.055 * e, .02, .02, .012, STEEL); o.at(s.x, by, s.z); }
}

// ---- pavilions (the red roof of 고구려정 and its size are those of the satellite picture) ----------------------------------------------------------------------------------------------------------------------------------
const free = (env, x, z, r, roof) => { const c = G()?.streamer?.collider; for (let i = 0; i < 9; i++) { const q = i ? r : 0, a = x + cos(i * PI / 4) * q, b = z + sin(i * PI / 4) * q; if (!roof && env.cover(a, b) === 3 || c?.kindAt?.(a, b)) return false; } return true; }; // roof: the satellite's 10 m square of roofs may be the pavilion itself (고구려정)
const onWay = (x, z, r) => { if (deckNear(x, z, HW + r) < HW + r) return true; const st = G()?.streamer; if (!st) return false; for (const w of st.roadWaysAround(x, z, r + 20)) if (w.c < 8 && w.pts.some((p, i) => i && segD(x, z, w.pts[i - 1], p) < w.w / 2 + r)) return true; return false; };
// direction to the nearest foot path (or any way), and how far
const toWay = (x, z) => { let b = null, bd = 30; const st = G()?.streamer; if (st) for (const w of st.roadWaysAround(x, z, 40)) if (w.c < 8) for (let i = 1; i < w.pts.length; i++) { const p = w.pts[i - 1], q = w.pts[i], dx = q[0] - p[0], dz = q[1] - p[1], t = max(0, min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz || 1))), u = p[0] + dx * t - x, v = p[1] + dz * t - z, d = hypot(u, v); if (d < bd) { bd = d; b = [u, v, d, dx, dz, w]; } } return b; };
// a wall faced with stone from a to b [x, z], down to y1: courses of 32 cm at most, joints that do not line up, every stone in its own grey
function courses(F, a, b, y0, y1, to, seed) {
  if (y1 > y0 - .05) return;
  const r = max(1, min(6, round((y0 - y1) / .32))), n = max(2, min(6, round(hypot(b[0] - a[0], b[1] - a[1]) / .62))), P = (t, y) => [a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t];
  for (let j = 0; j < r; j++) for (let k = 0, m = n + (j & 1); k < m; k++) { const u = v => j & 1 ? max(0, min(1, (v - .5) / n)) : v / n, t = y0 + (y1 - y0) * j / r, d = y0 + (y1 - y0) * (j + 1) / r; F.face(P(u(k), t), P(u(k + 1), t), P(u(k + 1), d), P(u(k), d), tint(mix(STONE, [.47, .44, .39], hash(seed + j * 7, k, 24)), .74 + .3 * hash(seed + j * 7, k, 25)), to); }
}
function* pavilion(m, env, out) {
  // a path that rings the pavilion keeps its ground: the floor is drawn smaller, down to a radius of 2 m.
  // 고구려정: the mapped outline is its roof of 14.6 m (satellite picture), and the paths over the bare rock are drawn up to its steps, partly under its foot
  const full = m.n === 4 ? hypot(m.a, m.b) : m.a, fit = m.name === '고구려정' ? .77 : [1, .85, .7, .56, .42].find(k => (k === 1 || full * k > 2) && free(env, m.x, m.z, full * k * .7, true)); if (!fit) return; const s = { ...m, a: m.a * fit, b: m.b * fit };
  const { H } = env, near = s.t === 'q', o = near ? out.near : out.far, F = kit(o), n = s.n, R0 = n === 4 ? hypot(s.a, s.b) : s.a, big = R0 > 4.2;
  yield;
  // corners [side, ahead]; a rectangle keeps its two half sides
  const V = k => n === 4 ? [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [a * s.a * k, b * s.b * k]) : Array.from({ length: n }, (_, i) => [sin(i / n * T2) * s.a * k, cos(i / n * T2) * s.a * k]);
  const c = cos(s.yaw), q = sin(s.yaw), W = ([a, b]) => [s.x + c * a + q * b, s.z - q * a + c * b], hs = V(1).map(p => H(...W(p))); hs.push(H(s.x, s.z)); const lo = min(...hs), hi = max(...hs); if (hi - lo > 3.6) return;
  const way = toWay(s.x, s.z), fl = s.open ? .06 : big ? .75 : .45, y = hi + fl, post = big ? 2.75 : 2.3, tone = hash(s.seed, 1, 31), wood = s.open ? RAIL : big ? RED : mix([.47, .345, .24], [.40, .30, .22], tone), roof = s.name === '고구려정' ? [.55, .27, .19] : big ? TILE : ROOFS[floor(tone * 3)];
  o.at(s.x, y, s.z, s.yaw); const D = V(1), PO = V(big ? .86 : .88), EV = V(s.open ? 1.14 : big ? 1.3 : 1.25), t3 = (p, h) => [p[0], h, p[1]], out3 = (a, b) => [a[0] + b[0], 0, a[1] + b[1]];
  // the side people come in by looks at the path and not over a drop, its steps keep off a deck beside it
  let door = 0, best = -99; for (let i = 0; i < n; i++) { const a = D[i], b = D[(i + 1) % n], m = W([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]), v = (way ? ((m[0] - s.x) * way[0] + (m[1] - s.z) * way[1]) / (hypot(m[0] - s.x, m[1] - s.z) * way[2] || 1) : 0) - (deckNear(m[0] + (m[0] - s.x) * .35, m[1] + (m[1] - s.z) * .35, 5) < 2.4 ? 3 : 0) - max(0, y - H(m[0], m[1]) - .8) * 2; if (v > best) { best = v; door = i; } }
  const eave = post + (big ? .42 : .28), peak = eave + R0 * (big ? .62 : .55), S3 = big ? 3 : 2;
  if (!near) {
    // stone foot down to the lowest ground, timber floor on it
    // where the ground falls more than a metre a timber floor stands on posts with footings instead, a brace in every second side
    const T = V(big ? 1.06 : 1), tall = !s.open && !big && y - lo > .95; for (let i = 0; i < n; i++) {
      const a = T[i], b = T[(i + 1) % n], gy = p => H(...W(p)) - y, l = hypot(b[0] - a[0], b[1] - a[1]);
      if (tall) {
        const m = l > 3.4 ? 2 : 1, lg = tint(LEG, 1.05), f = t => [(a[0] + (b[0] - a[0]) * t) * .95, (a[1] + (b[1] - a[1]) * t) * .95]; F.beam(t3(f(0), -.1), t3(f(1), -.1), .12, .2, tint(wood, .8), true);
        for (let k = 0; k < m; k++) { const p = f(k / m), g = gy(p); if (g < -.35) { o.box(p[0], g - .15, p[1], .14, -.15 - g, .14, lg); o.box(p[0], g - .2, p[1], .34, .3, .34, tint(STONE, .9)); } }
        if (i % 2 === 0) { const p = f(0), q = f(1 / m), g = gy(p), h = gy(q), d = -.22; for (const [u, v, w, e] of [[p, q, g, d], [p, q, d, h]]) if (min(g, h) < -.9) F.beam(t3(u, w + (w < d ? .15 : 0)), t3(v, e + (e < d ? .15 : 0)), .05, .1, tint(lg, .92)); }
      } else courses(F, [a[0], a[1]], [b[0], b[1]], -.1, min(gy(a), gy(b), gy([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2])) - .25, out3(a, b), s.seed * 9 + i);
      F.face(t3(a, 0), t3(b, 0), t3(b, -.1), t3(a, -.1), tint(s.open ? CONC : wood, .85), out3(a, b)); }
    o.slab(T, -.02, 0, s.open ? CONC : tint(DECK, .92));
    yield;
    PO.forEach(p => { o.bar(t3(p, 0), t3(p, post), big ? .15 : .085, big ? .14 : .08, big ? 10 : 8, tint(wood, .95)); });
    for (let i = 0; i < n; i++) { const a = PO[i], b = PO[(i + 1) % n]; F.beam(t3(a, post + .06), t3(b, post + .06), .12, .2, tint(wood, big ? .9 : 1.02), true); if (big) F.beam(t3(a, post + .24), t3(b, post + .24), .16, .12, [.22, .40, .36], true); }
    yield;
    // hipped roof: every face hollow like a tiled one, its corners lifted a little
    const rows = [...Array(S3 + 1).keys()].map(k => k / S3), lift = big ? .34 : .12, Y = t => eave + (peak - eave) * (t * (.72 + .28 * t));
    for (let i = 0; i < n; i++) {
      const a = EV[i], b = EV[(i + 1) % n], at = (t, u) => { const e = n === 4 && !s.open ? .06 : .03, k = 1 - t * (1 - e), p = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; return [p[0] * k, Y(t) + lift * (1 - t) ** 2 * abs(u * 2 - 1) ** 2, p[1] * k]; };
      for (let k = 0; k < S3; k++) for (let u = 0; u < (big ? 4 : 2); u++) { const m = big ? 4 : 2; F.face(at(rows[k], u / m), at(rows[k], (u + 1) / m), at(rows[k + 1], (u + 1) / m), at(rows[k + 1], u / m), tint(roof, .9 + .16 * hash(i * 8 + u, k, s.seed)), [a[0] + b[0], 2 * R0, a[1] + b[1]]); }
      const m = big ? 4 : 2; for (let u = 0; u < m; u++) { const p = at(0, u / m), r = at(0, (u + 1) / m); F.face(p, r, up(r, -.1), up(p, -.1), tint(wood, .8), out3(a, b)); F.face(up(p, -.1), up(r, -.1), [r[0] * .55, eave + .1, r[2] * .55], [p[0] * .55, eave + .1, p[2] * .55], tint(wood, .72), [0, -1, 0]); F.face([p[0] * .55, eave + .1, p[2] * .55], [r[0] * .55, eave + .1, r[2] * .55], [0, eave + .34, 0], [0, eave + .34, 0], tint(wood, .66), [0, -1, 0]); }
      for (let k = 0; k < S3; k++) o.bar(up(at(rows[k], 0), .03), up(at(rows[k + 1], 0), .03), big ? .09 : .05, big ? .08 : .045, 5, tint(roof, .85));
    }
    o.bar([0, peak - .08, 0], [0, peak + .22, 0], big ? .2 : .11, big ? .13 : .07, 7, tint(roof, 1.1), 1).bar([0, peak + .2, 0], [0, peak + (big ? .62 : .4), 0], big ? .13 : .075, .02, 7, tint(roof, 1.2));
    yield;
    // steps on the side of the path
    if (!s.open) { const a = D[door], b = D[(door + 1) % n], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, l = hypot(mx, mz), ux = mx / l, uz = mz / l, foot = p => H(...W(p)) - y, k = min(6, max(1, ceil(-foot([mx + ux * .5, mz + uz * .5]) / .19) - 1)), yw = atan2(ux, uz); for (let j = 0; j < k; j++) o.box(mx + ux * (.17 + j * .3), -(j + 1) * .185 - .8, mz + uz * (.17 + j * .3), min(1.5, hypot(b[0] - a[0], b[1] - a[1]) * .7), .8, .32, tint(STONE, .96 + .1 * (j & 1)), { yaw: yw }); }
    PO.forEach(p => { const w = W(p); out.solid(w[0], w[1], big ? .15 : .09, y + post); });
    // a floor to stand on
    const wd = n === 4 ? s.b : s.a * .88, ln = n === 4 ? s.a : s.a * .88; out.path?.(s.x, s.z, y, s.yaw, [[-ln, 0], [ln, 0]], wd, 0); return;
  }
  // near: floor boards, bench round the posts with a low back, rafters under the eaves, name board
  const depth = x => { let z = 0; for (let i = 0; i < n; i++) { const a = D[i], b = D[(i + 1) % n], t = (x - a[0]) / (b[0] - a[0] || 1e-9); if (t >= 0 && t <= 1) z = max(z, a[1] + (b[1] - a[1]) * t - .03); } return z; };
  if (!s.open) for (let k = 0, m = round(R0 * 2 / .24); k < m; k++) { yield; const x = -R0 + (k + .5) * R0 * 2 / m, h = R0 / m - .008, u = depth(x - h), v = depth(x + h); if (min(u, v) < .1) continue; o.quad([x - h, .012, u], [x + h, .012, v], [x + h, .012, -v], [x - h, .012, -u], tint(DECK, .82 + .24 * hash(k, s.seed, 5))); }
  const BI = V(.7), BO = V(.86);
  if (!s.open) for (let i = 0; i < n; i++) {
    yield; if (i === door) continue; const a = BI[i], b = BI[(i + 1) % n], d = BO[i], e = BO[(i + 1) % n], L = [t3(a, .42), t3(b, .42), t3(e, .42), t3(d, .42)], cl = tint(wood, 1.12);
    F.face(...L, cl, [0, 1, 0]); F.face(L[0], L[1], up(L[1], -.09), up(L[0], -.09), tint(cl, .85), [-a[0] - b[0], 0, -a[1] - b[1]]); for (const y1 of [.62, .84]) F.beam(t3(d, y1), t3(e, y1), .045, .1, tint(wood, 1.05)); for (const t of [.25, .5, .75]) { const p = mid(t3(d, 0), t3(e, 0), t); o.bar(p, up(p, .8), .022, .022, 5, wood); } for (const t of [.2, .8]) { const p = mid(t3(a, 0), t3(b, 0), t); o.box(p[0] * 1.06, 0, p[2] * 1.06, .08, .34, .08, tint(wood, .85)); }
  }
  for (let i = 0; i < n; i++) { yield; const a = EV[i], b = EV[(i + 1) % n], m = max(3, round(hypot(b[0] - a[0], b[1] - a[1]) / (big ? .34 : .42))); for (let k = 1; k < m; k++) { const u = k / m, p = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], l = (big ? .34 : .12) * (u * 2 - 1) ** 2; o.bar([p[0] * .62, eave + .03, p[1] * .62], [p[0] * .985, eave - .13 + l, p[1] * .985], .035, .03, 4, tint(wood, 1.1)); } }
  PO.forEach(p => { o.box(p[0], 0, p[1], big ? .46 : .24, big ? .16 : .07, big ? .46 : .24, STONE, { taper: .8 }); });
  if (s.name) { const a = PO[door], b = PO[(door + 1) % n], mx = (a[0] + b[0]) / 2 * 1.06, mz = (a[1] + b[1]) / 2 * 1.06, yw = atan2(mx, mz), w = .24 * s.name.length + .16; o.box(mx, post - .1, mz, w, .4, .05, [.16, .13, .11], { yaw: yw, bottom: true }); const f = W([mx * (1 + .035 / hypot(mx, mz)), mz * (1 + .035 / hypot(mx, mz))]), t = yw + s.yaw; out.text(s.name, f[0], f[1], sin(t), cos(t), w / 2 - .08, y + post - .02, .24, [.93, .90, .80]); }
}

// ---- springs, exercise corner ------------------------------------------------------------------------------------------------------------------
const flatSpot = (env, s, list, r, maxRise) => { for (const [a, d] of list) { const x = s.x + sin(a) * d, z = s.z + cos(a) * d, h = [[r, r], [-r, r], [r, -r], [-r, -r], [0, 0]].map(([u, v]) => env.H(x + u, z + v)); if (max(...h) - min(...h) > maxRise || !free(env, x, z, r) || onWay(x, z, r)) continue; return [x, z, max(...h), max(...h) - min(...h)]; } return null; };
function* spring(s, env, out) {
  const { H } = env, o = out.far, m = out.near; if (!free(env, s.x, s.z, .6)) return;
  // the water comes out of the slope: its back wall stands uphill
  const gx = H(s.x + 3, s.z) - H(s.x - 3, s.z), gz = H(s.x, s.z + 3) - H(s.x, s.z - 3), way = toWay(s.x, s.z), yaw = hypot(gx, gz) > .4 ? atan2(-gx, -gz) : way ? atan2(way[0], way[1]) : 0, c = cos(yaw), q = sin(yaw), W = (a, b) => [s.x + c * a + q * b, s.z - q * a + c * b], hs = [[-1.3, -.6], [1.3, -.6], [-1.3, 1.5], [1.3, 1.5]].map(p => H(...W(...p))), y = min(max(hs[2], hs[3], H(s.x, s.z)), H(s.x, s.z) + .5) + .05, lo = min(...hs) - y;
  if (onWay(s.x, s.z, 1.3)) return; yield; o.at(s.x, y, s.z, yaw); m.at(s.x, y, s.z, yaw); const h = k => hash(s.seed, k, 41);
  // a paved stand no larger than the shelter, faced with stone; steps down where its front stands high
  { const F = kit(o), X = 1.48, Z = [-.8, 1.46], g = (a, b) => H(...W(a, b)) - y, C = [[-X, Z[0]], [X, Z[0]], [X, Z[1]], [-X, Z[1]]]; o.slab(C, -.02, .01, tint(CONC, .96));
    for (const [i, j, to] of [[3, 2, [0, 0, 1]], [0, 3, [-1, 0, 0]], [1, 2, [1, 0, 0]]]) courses(F, C[i], C[j], .01, min(g(...C[i]), g(...C[j])) - .2, to, s.seed * 5 + i);
    const k = min(6, ceil(-g(0, 1.8) / .19) - 1); for (let i = 0; i < k; i++) o.box(0, -(i + 1) * .185 - .75, 1.62 + i * .3, 1.25, .76, .32, tint(STONE, .96 + .1 * (i & 1))); }
  for (let r = 0; r < 4; r++) for (let i = 0; i < 5; i++) { const w = 2.7 / 5, x = -1.35 + (i + .5 + (r & 1) * .24 - .12) * w, hh = .33; o.box(x, r * hh - .02, -.62 + h(r * 5 + i) * .04, w * (.94 + .1 * h(r * 7 + i)), hh * .96, .42, tint(mix(STONE, [.50, .48, .44], h(r * 5 + i + 30)), .78 + .26 * h(r * 5 + i + 60))); }
  yield; o.box(0, 1.3, -.62, 2.9, .11, .54, tint(STONE, 1.04), { bottom: true });
  // spout and the hollowed trough
  o.bar([0, .86, -.42], [0, .82, -.14], .05, .045, 8, tint(STONE, .85), 1); m.bar([0, .83, -.15], [0, .8, -.1], .022, .022, 6, [.28, .30, .28], 1); m.bar([0, .8, -.11], [.01, .43, -.06], .011, .017, 5, [.74, .80, .82]);
  const gr = tint(STONE, .93); o.box(0, 0, .33, 1.25, .34, .1, gr); o.box(0, 0, -.38, 1.25, .5, .1, gr); for (const e of [-1, 1]) o.box(e * .575, 0, -.03, .1, .46, .66, gr); o.quad([-.53, .29, .28], [.53, .29, .28], [.53, .29, -.33], [-.53, .29, -.33], [.21, .28, .27]);
  for (let i = 0; i < 3; i++) { const x = .62 + i * .16; m.bar([.72 + i * .15, 1.03, -.39], [.72 + i * .15, 1.03, -.33], .008, .008, 4, STEEL); m.rock(.72 + i * .15, .74, -.34, .055, .05, .05, [[.70, .22, .18], [.24, .42, .62], [.80, .68, .22]][i], { rough: 0, sunk: 0, sides: 8, rows: 3, smooth: true }); m.bar([.72 + i * .15, .82, -.35], [.72 + i * .15, 1.03, -.345], .009, .009, 4, [.75, .72, .66]); } // ladles on their hooks
  yield;
  // roof on four posts, and the water notice
  for (const [a, b] of [[-1.3, -.3], [1.3, -.3], [-1.3, 1.25], [1.3, 1.25]]) o.box(a, 0, b, .1, 2.15, .1, RAIL);
  for (const b of [-.3, 1.25]) o.box(0, 2.13, b, 2.95, .13, .1, RAIL, { bottom: true });
  const E = [[-1.65, -.75], [1.65, -.75], [1.65, 1.7], [-1.65, 1.7]].map(([a, b]) => [a, 2.24, b]), r0 = [-1.65, 2.95, .47], r1 = [1.65, 2.95, .47], F = kit(o), rf = [.30, .235, .185]; F.face(E[0], E[1], r1, r0, rf, [0, 1, -1]); F.face(E[3], E[2], r1, r0, tint(rf, 1.1), [0, 1, 1]); F.face(up(E[0], -.05), up(E[1], -.05), up(r1, -.06), up(r0, -.06), tint(RAIL, .8), [0, -1, 1]); F.face(up(E[3], -.05), up(E[2], -.05), up(r1, -.06), up(r0, -.06), tint(RAIL, .8), [0, -1, -1]); for (const [a, b, d, e] of [[E[0], E[3], r0, -1], [E[1], E[2], r1, 1]]) { F.face(a, b, d, d, tint(RAIL, 1.05), [e, 0, 0]); F.face(a, b, d, d, tint(RAIL, .9), [-e, 0, 0]); }
  const at = (a, b) => W(a, b), [tx, tz] = at(0, 1.33); o.box(0, 1.84, 1.3, 1.5, .3, .045, [.24, .19, .15], { bottom: true }); out.text(s.name || '약수터', tx, tz, q, c, min(.68, .11 * (s.name || '약수터').length), y + 1.89, .2, [.93, .9, .8]);
  o.box(-1.3, 1.0, 1.32, .5, .62, .03, [.88, .88, .85], { bottom: true }); const [ux, uz] = at(-1.3, 1.34); out.text('먹는물', ux, uz, q, c, .14, y + 1.47, .09, [.1, .25, .5]); out.text('수질검사 안내', ux, uz, q, c, .2, y + 1.36, .065, [.1, .1, .1]); for (let i = 0; i < 4; i++) m.box(-1.3, 1.06 + i * .06, 1.337, .4, .012, .003, [.5, .52, .55]);
  for (const a of [-1, 0, 1]) out.solid(...at(a, -.6), .28, y + 1.4); out.solid(...at(0, -.03), .4, y + .45); for (const a of [-1.3, 1.3]) out.solid(...at(a, 1.25), .08, y + 2.2);
  // exercise corner on the nearest level ground: pull up bars, waist turner, sit up bench
  const list = []; for (const d of [5.5, 7.5, 10]) for (let i = 0; i < 8; i++) list.push([yaw + (i & 1 ? -1 : 1) * (i + 1 >> 1) * .7, d]); yield; const p = flatSpot(env, s, list, 2.2, .75); if (!p) return; yield;
  const [px, pz, py] = p, B = (a, b) => [px + c * a + q * b, pz - q * a + c * b], g = (a, b) => H(...B(a, b)) - py; o.at(px, py, pz, yaw); m.at(px, py, pz, yaw);
  for (const [a, t] of [[-2, 1.75], [-.95, 2.1], [.1, 2.1]]) { o.bar([a, g(a, -1.3) - .1, -1.3], [a, t, -1.3], .04, .04, 8, GREEN, 1); out.solid(...B(a, -1.3), .06, py + t); } o.bar([-2, 1.7, -1.3], [-.95, 1.7, -1.3], .019, .019, 6, STEEL).bar([-.95, 2.05, -1.3], [.1, 2.05, -1.3], .019, .019, 6, STEEL);
  yield; const t = [1.5, -.9], ty = g(...t); o.bar([t[0], ty - .1, t[1]], [t[0], ty + 1.35, t[1]], .05, .045, 8, BLUE, 1); for (const e of [0, T2 / 3, T2 * 2 / 3]) { const x = t[0] + sin(e) * .52, z = t[1] + cos(e) * .52; o.bar([x, ty + .1, z], [x, ty + .16, z], .17, .17, 10, [.24, .25, .26], 1); m.bar([t[0], ty + .13, t[1]], [x, ty + .1, z], .025, .025, 5, BLUE); m.bar([t[0], ty + 1.2, t[1]], [t[0] + sin(e) * .3, ty + 1.25, t[1] + cos(e) * .3], .016, .016, 5, STEEL, 1); } out.solid(...B(...t), .3, py + ty + 1.3);
  const b0 = [-1.2, .7], gy = g(...b0); o.box(b0[0], gy + .36, b0[1], 1.45, .06, .36, [.50, .37, .25], { bottom: true }); for (const e of [-.6, .6]) o.box(b0[0] + e, gy - .1, b0[1], .06, .47, .3, GREEN); m.bar([b0[0] + .72, gy + .3, b0[1]], [b0[0] + .72, gy + .62, b0[1]], .02, .02, 5, GREEN).bar([b0[0] + .72, gy + .62, b0[1] - .2], [b0[0] + .72, gy + .62, b0[1] + .2], .035, .035, 6, [.15, .15, .15], 2); out.solid(...B(...b0), .4, py + gy + .42);
}
// a drinking tap on a stone post
function* tap(s, env, out) {
  if (!free(env, s.x, s.z, .3) || onWay(s.x, s.z, .4)) return; yield; const y = env.H(s.x, s.z), w = toWay(s.x, s.z), yaw = w ? atan2(w[0], w[1]) : 0, o = out.far.at(s.x, y, s.z, yaw);
  o.box(0, -.2, .12, .8, .24, .85, tint(CONC, .95)).box(0, .04, -.05, .34, .84, .3, tint(STONE, 1.02), { taper: .94 }).box(0, .88, .02, .42, .08, .46, tint(STONE, .9), { bottom: true }); o.quad([-.15, .962, .19], [.15, .962, .19], [.15, .962, -.09], [-.15, .962, -.09], [.33, .36, .36]);
  out.near.at(s.x, y, s.z, yaw).bar([0, .95, -.14], [0, 1.09, -.14], .016, .016, 6, STEEL).bar([0, 1.09, -.14], [0, 1.1, -.02], .014, .012, 6, STEEL, 1).bar([0, .5, .1], [0, .5, .17], .018, .018, 6, STEEL, 1).box(0, .1, .27, .36, .02, .3, [.3, .32, .32]); out.solid(s.x, s.z, .22, y + .95);
}

// ---- lookouts, boards, benches -----------------------------------------------------------------------------------------------------------------
function* lookout(s, env, out) {
  const { H } = env, A = 2.3, B = 1.7; let yaw; // +z looks out over the fall of the ground
  if (s.dir >= 0) { const a = s.dir * PI / 180; yaw = atan2(sin(a), -cos(a)); } else { let b = 1e9; for (let i = 0; i < 16; i++) { const a = i * PI / 8, v = H(s.x + sin(a) * 9, s.z + cos(a) * 9); if (v < b) { b = v; yaw = a; } } } yield;
  const c = cos(yaw), q = sin(yaw), W = (a, b) => [s.x + c * a + q * b, s.z - q * a + c * b]; let hi = -1e9, lo = 1e9; for (const a of [-A, 0, A]) for (const b of [-B, 0, B]) { const v = H(...W(a, b)); hi = max(hi, v); lo = min(lo, v); }
  if (hi - lo > 2.8 || !free(env, s.x, s.z, 1.9)) return; const w = toWay(s.x, s.z); if (deckNear(s.x, s.z, 3.4) < 3.4) return; // on a deck already
  const hit = onWay(s.x, s.z, 1.2); if (hit && w && w[5].c < 6) return; yield;
  const y = hi + .16, o = out.far.at(s.x, y, s.z, yaw), m = out.near.at(s.x, y, s.z, yaw), F = kit(o), old = hash(s.seed, 1, 51), pl = mix(DECK, AGED, old), rl = mix(RAIL, AGED, old * .35), g = (a, b) => H(...W(a, b)) - y;
  for (let k = 0, n = 26; k < n; k++) { const x = -A + (k + .5) * 2 * A / n, h = A / n - .006; o.quad([x - h, 0, B], [x + h, 0, B], [x + h, 0, -B], [x - h, 0, -B], tint(pl, .84 + .24 * hash(k, s.seed, 6))); } o.quad([-A, -.03, B], [A, -.03, B], [A, -.03, -B], [-A, -.03, -B], tint(LEG, .6));
  for (const e of [-1, 1]) { F.face([e * A, .01, -B], [e * A, .01, B], [e * A, -.22, B], [e * A, -.22, -B], LEG, [e, 0, 0]); F.face([-A, .01, e * B], [A, .01, e * B], [A, -.22, e * B], [-A, -.22, e * B], LEG, [0, 0, e]); }
  yield; const L = [[-A + .05, -B + .05], [-A + .05, 0], [-A + .05, B - .05], [-A / 3, B - .05], [A / 3, B - .05], [A - .05, B - .05], [A - .05, 0], [A - .05, -B + .05]];
  L.forEach(([a, b], i) => { const d = g(a, b) - .2; o.box(a, d, b, .09, 1.06 - d, .09, tint(rl, .9)); m.box(a, 1.1, b, .12, .035, .12, tint(rl, .8), { taper: .45 }); if (i) { const [u, v] = L[i - 1]; F.beam([u, 1.1, v], [a, 1.1, b], .11, .05, rl); for (const h of [.25, .5, .76]) F.beam([u, h, v], [a, h, b], .035, .07, tint(rl, .95)); } });
  for (let k = 0; k + 1 < L.length; k++) for (let t = .1; t < 1; t += .2) { const p = W(L[k][0] + (L[k + 1][0] - L[k][0]) * t, L[k][1] + (L[k + 1][1] - L[k][1]) * t); out.solid(p[0], p[1], .1, y + 1.08); }
  yield; // a sloping panel that names what is seen, two benches
  o.box(0, 0, B - .38, .08, .82, .08, STEEL); F.face([-.62, .8, B - .62], [.62, .8, B - .62], [.62, 1.02, B - .2], [-.62, 1.02, B - .2], [.2, .29, .27], [0, 1, -1]); F.face([-.62, .78, B - .62], [.62, .78, B - .62], [.62, 1, B - .2], [-.62, 1, B - .2], STEEL, [0, -1, 0]); kit(m).face([-.57, .835, B - .57], [.57, .835, B - .57], [.57, 1.01, B - .236], [-.57, 1.01, B - .236], [.66, .76, .82], [0, 1, -1]); for (let k = 0; k < 7; k++) { const x = -.5 + k * .165, h = .25 + .45 * hash(k, s.seed, 8), P = (u, t) => [u, .84 + t * .165, B - .57 + t * .32]; m.tri(P(x + .11, .1), P(x - .11, .1), P(x, h + .1), tint([.36, .47, .40], .8 + .3 * hash(k, 3))); }
  if (!hit) for (const e of [-1, 1]) { const x = e * (A - .45); for (const d of [-.13, 0, .13]) o.box(x + d, .4, -.5, .115, .045, 1.5, tint(DECK, 1.05), { bottom: true }); for (const z of [-1.05, .05]) o.box(x, 0, z, .36, .4, .07, LEG); out.solid(...W(x, -.5), .25, y + .45); }
  out.path?.(s.x, s.z, y, yaw, [[-A, 0], [A, 0]], B, 0); const st = g(0, -B - .4); if (st < -.28) { o.box(0, st - .1, -B - .18, 1.3, -st / 2 + .1, .34, tint(pl, .8)); }
}
function* board(s, env, out) {
  const w = toWay(s.x, s.z); let { x, z } = s; const yaw = w && w[2] > .05 ? atan2(w[0], w[1]) : 0, c = cos(yaw), q = sin(yaw); if (onWay(x, z, .3)) { if (!w) return; const d = HW + .9 - w[2]; x -= q * d; z -= c * d; if (onWay(x, z, .25)) return; } yield; if (!free(env, x, z, .7)) return;
  const y = max(env.H(x - c * .8, z + q * .8), env.H(x + c * .8, z - q * .8)), lo = min(env.H(x - c * .8, z + q * .8), env.H(x + c * .8, z - q * .8)) - y - .2, o = out.far.at(x, y, z, yaw), m = out.near.at(x, y, z, yaw), F = kit(o), wd = tint(RAIL, .9 + .2 * hash(s.seed, 1, 61));
  for (const e of [-.78, .78]) { o.box(e, lo, 0, .12, 2.25 - lo, .12, wd); out.solid(x + c * e, z - q * e, .08, y + 2.2); }
  o.box(0, .78, 0, 1.46, 1.22, .06, tint(wd, .8), { bottom: true }).box(0, .84, .035, 1.36, 1.1, .015, [.90, .89, .83], { bottom: true });
  const E = [[-1.05, 2.18, -.36], [1.05, 2.18, -.36], [1.05, 2.46, 0], [-1.05, 2.46, 0]], f = E.map(p => [p[0], p[1], -p[2]]), r = [.30, .235, .185]; F.face(...E, r, [0, 1, -1]); F.face(...f, tint(r, 1.1), [0, 1, 1]); F.face(...E.map(p => up(p, -.04)), tint(wd, .8), [0, -1, 1]); F.face(...f.map(p => up(p, -.04)), tint(wd, .8), [0, -1, -1]); for (const e of [-1.0, 1.0]) for (const k of [1, -1]) F.face([e, 2.14, -.34], [e, 2.14, .34], [e, 2.44, 0], [e, 2.44, 0], tint(wd, 1.05), [k, 0, 0]);
  yield; // the map: green hill, contour bands, paths in three colours, the spot you stand on
  const P = (u, v, k = 0) => [-.62 + u * 1.24, .9 + v * .82, .054 + k * .0015], blob = (cu, cv, ru, rv, col, k) => { const n = 11, p = i => { const a = i / n * T2, e = .8 + .35 * hash(i % n, s.seed, 62); return P(max(0, min(1, cu + cos(a) * ru * e)), max(0, min(1, cv + sin(a) * rv * e)), k); }; for (let i = 0; i < n; i++) m.tri(P(cu, cv, k), p(i), p(i + 1), col); };
  m.quad(P(0, 0), P(1, 0), P(1, 1), P(0, 1), [.80, .83, .72]); blob(.5, .5, .44, .44, [.60, .72, .48], 1); blob(.52, .55, .3, .28, [.47, .62, .38], 2); blob(.55, .58, .14, .14, [.38, .52, .32], 3);
  [[.80, .25, .18], [.18, .35, .62], [.86, .60, .15]].forEach((col, k) => { let a = [.08 + .25 * k, .12 + .1 * hash(k, s.seed, 63)]; for (let i = 1; i <= 7; i++) { const b = [min(.95, a[0] + .1 + (hash(i + k * 9, s.seed, 64) - .4) * .06), max(.06, min(.92, a[1] + (hash(i + k * 9, s.seed, 65) - .38) * .24))], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * .008, nz = (b[0] - a[0]) / l * .012; m.quad(P(a[0] - nx, a[1] - nz, 4), P(b[0] - nx, b[1] - nz, 4), P(b[0] + nx, b[1] + nz, 4), P(a[0] + nx, a[1] + nz, 4), col); a = b; } });
  const t = (v, u, h, hw, col) => out.text(v, x + c * u + q * .058, z - q * u + c * .058, q, c, hw, y + h, .11, col); t('등산로 안내도', 0, 1.77, .42, [.14, .26, .18]);
}
function* bench(s, env, out) {
  let { x, z } = s; const w = toWay(x, z), yaw = w && w[2] > .3 ? atan2(w[0], w[1]) : w ? atan2(-w[4], w[3]) : hash(s.seed, 1, 71) * 6, c = cos(yaw), q = sin(yaw);
  if (deckNear(x, z, 2.2) < 2.2) return; // the wide places of the decks bring their own
  if (onWay(x, z, .35)) { if (!w) return; const d = w[5].w / 2 + .55 - w[2]; x -= q * d; z -= c * d; if (onWay(x, z, .2)) return; } yield; if (!free(env, x, z, .7)) return;
  const a = env.H(x - c * .7, z + q * .7), b = env.H(x + c * .7, z - q * .7), y = max(a, b, env.H(x, z)); if (abs(a - b) > .45) return;
  const o = out.far.at(x, y, z, yaw), col = tint(mix([.50, .36, .24], AGED, .5 * hash(s.seed, 2, 71)), 1.02);
  for (const d of [-.14, 0, .14]) o.box(0, .41, d, 1.5, .045, .125, col, { bottom: true }); for (const e of [-.58, .58]) o.box(e, min(a, b) - y - .15, 0, .09, .57 + y - min(a, b), .36, [.20, .21, .21]);
  if (s.back) { for (const h of [.6, .75]) o.box(0, h, -.235, 1.5, .11, .035, col, { bottom: true }); for (const e of [-.58, .58]) o.box(e, .3, -.2, .06, .55, .04, [.20, .21, .21]); }
  for (const e of [-.5, 0, .5]) out.solid(x + c * e, z - q * e, .22, y + .45);
}
