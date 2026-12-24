// The 29 wall sections of Suwon Hwaseong: public/models/heroes/kr-hwaseong-wall-N.glb, their collision, walkable tops, far shapes and
// datums, and the walk along the top (public/props-ext/wall-walks.json is baked from the same line).
//   node scripts/gen-hwaseong-walls.mjs            rebuild everything from data/palaces/hwaseong-wall-line.json (no network)
//   MVT_DIR=dir node scripts/gen-hwaseong-walls.mjs --survey    read ground, roads and buildings again (scripts/lib/korea-ground.mjs) first
// Line: data/palaces/hwaseong-wall.json (Overture Maps, OpenStreetMap contributors, ODbL). Form, from the outside in: a leaning face of
// large stones below and small ones above, a thin projecting course, a parapet of 5.6 m units with three loopholes under a brick capping,
// a trodden walk behind it, and the earth bank that carries the walk down to the town (naetak: stone outside, earth inside). Where a road or
// a house leaves no room for the bank it becomes steeper, then a stone retaining face. Where a carriageway passes, the wall crosses it on
// a stone faced beam. ESTIMATES: every height, thickness, slope and colour, the openings, and which joints are of which age.
import fs from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import { markHeritageGlb } from './lib/heritage-watermark.mjs';
import { parseExact } from './lib/json-merge.mjs';

const { hypot, max, min, round, abs, sign, floor, ceil, exp } = Math;
export const LINE = 'data/palaces/hwaseong-wall-line.json';
// metres across the wall, + outside: face, parapet back, walk edge; TOP: walk above the ground of the line
export const VO = 1.2, VP = .5, VI = -1.35, TOP = 5, PARA = 1.25, CAP = .24, UNIT = 5.6, GAP = .26, CLEAR = 4.3, BANK = 1.55, STEEP = .85;
const J = f => JSON.parse(fs.readFileSync(f, 'utf8')), r2 = v => round(v * 100) / 100, O = J('public/chunks/manifest.json').origin;
const X = lo => (lo - O.lon) * O.kx, Z = la => (O.lat - la) * O.kz, d2 = (a, b) => hypot(a[0] - b[0], a[1] - b[1]);
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => max(a, min(b, v)), id = k => 'kr-hwaseong-wall-' + k;

// Runs of the source lines (index, first and last metre of the line, sections in order with the metre where each begins). The metres were
// measured on the 2026-09 models, so that every section keeps its place, its anchor and its neighbours; gates and towers fill the breaks.
// level: height of the neighbour's own walk above its anchor, met over the last 14 m
const JOINS = { janganmun: ['palace-kr-gate-janganmun', 5.13], hwaseomun: ['palace-kr-gate-hwaseomun', 4], changnyongmun: ['palace-kr-gate-changnyongmun', 4.75],
  seobukE: ['suwon-seobuk-gongsimdon', 5.02], seobukW: ['suwon-seobuk-gongsimdon', 5.46], banghwa: ['suwon-banghwasuryujeong', 4.97], bongdon: ['suwon-bongdon', 4.86], hwahong: ['suwon-hwahongmun', 4.4], nodae: ['suwon-dongbuk-nodae', 5.71] };

function polyline(line) {
  const p = []; for (const [la, lo] of line) { const q = [X(lo), Z(la)]; if (!p.length || d2(q, p.at(-1)) > .05) p.push(q); }
  const s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + d2(p[i], p[i - 1]));
  const at = t => { let i = 1; while (i < p.length - 1 && s[i] < t) i++; const k = clamp((t - s[i - 1]) / (s[i] - s[i - 1]), 0, 1); return [lerp(p[i - 1][0], p[i][0], k), lerp(p[i - 1][1], p[i][1], k)]; };
  const near = q => { let b = [1e9, 0]; for (let i = 1; i < p.length; i++) { const L = s[i] - s[i - 1], t = clamp(((q[0] - p[i - 1][0]) * (p[i][0] - p[i - 1][0]) + (q[1] - p[i - 1][1]) * (p[i][1] - p[i - 1][1])) / L / L, 0, 1), d = hypot(lerp(p[i - 1][0], p[i][0], t) - q[0], lerp(p[i - 1][1], p[i][1], t) - q[1]); if (d < b[0]) b = [d, s[i - 1] + L * t]; } return b; };
  return { p, s, at, near, L: s.at(-1) };
}
// corners that matter: Douglas and Peucker at 0.2 m, returned as metres along the line
function corners(P, a, b) {
  const q = [[...P.at(a), a], ...P.p.map((v, i) => [...v, P.s[i]]).filter(v => v[2] > a + .3 && v[2] < b - .3), [...P.at(b), b]], keep = new Set([0, q.length - 1]);
  (function cut(i, j) { let m = .2, k = -1; const L = d2(q[i], q[j]) || 1; for (let n = i + 1; n < j; n++) { const d = abs((q[j][0] - q[i][0]) * (q[n][1] - q[i][1]) - (q[j][1] - q[i][1]) * (q[n][0] - q[i][0])) / L; if (d > m) { m = d; k = n; } } if (k > 0) { keep.add(k); cut(i, k); cut(k, j); } })(0, q.length - 1);
  return [...keep].sort((x, y) => x - y).map(i => q[i][2]);
}

export async function survey(runs) {
  const { koreaGround } = await import('./lib/korea-ground.mjs');
  const G = await koreaGround(X(127.006), Z(37.2915), X(127.029), Z(37.2735), { chunks: true }), { H } = G, src = J('data/palaces/hwaseong-wall.json').lines.map(l => polyline(l.line)), ws = J('public/data/world-static.json'), LM = J('public/data/landmarks-meta.json').meta;
  const hero = i => ws.heroLandmarks.find(q => q.id === i), pos = i => { const h = hero(i); return [X(h.lon), Z(h.lat)]; };
  const level = ([i, h]) => { const p = pos(i), off = LM.find(m => m.id === i).groundOffset || [0, 0, 0]; return H(p[0] + off[0], p[1] + off[1]) - off[2] + h; };
  const cars = G.chunks.roads.filter(r => r.c <= 5), ways = G.chunks.roads, segs = r => r.pts.slice(1).map((b, i) => [r.pts[i], b, r.w / 2]);
  // a mapped way that keeps to the line of the wall is the walk on its top, not a street
  const all = src.flatMap(P => { const o = []; for (let t = 0; t < P.L; t += 2) o.push(P.at(t)); return o; });
  const onWall = ([a, b]) =>  { const n = max(1, ceil(d2(a, b) / 3)); let c = 0; for (let i = 0; i <= n; i++) { const q = [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)]; if (all.some(w => d2(w, q) < 7)) c++; } return c > n * .7; };
  const street = ways.flatMap(segs).filter(s => !onWall(s)), carS = cars.flatMap(r => segs(r).map(s => [...s, r.c])).filter(s => !onWall(s));
  const walls = G.chunks.buildings.flatMap(b => b.pts.map((p, i) => [p, b.pts[(i + 1) % b.pts.length], 0]));
  const hit = (o, u, [a, b, w], reach) => { // metres along the ray from o until the strip a..b of half width w
    let best = reach; const L = d2(a, b) || 1, e = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-e[1], e[0]], c = u[0] * n[0] + u[1] * n[1], h = (o[0] - a[0]) * n[0] + (o[1] - a[1]) * n[1];
    for (let t = 0; t <= reach; t += .5) { const q = [o[0] + u[0] * t, o[1] + u[1] * t], k = clamp((q[0] - a[0]) * e[0] + (q[1] - a[1]) * e[1], 0, L); if (hypot(a[0] + e[0] * k - q[0], a[1] + e[1] * k - q[1]) < w + .35) { best = t; break; } if (abs(c) < 1e-6 && abs(h) > w + reach) break; }
    return best;
  };
  const near = (S, q, r) => S.filter(([a, b, w]) => { const L = d2(a, b) || 1, k = clamp(((q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1])) / L / L, 0, 1); return hypot(lerp(a[0], b[0], k) - q[0], lerp(a[1], b[1], k) - q[1]) < r + w; });
  const out = { v: 1, est: 1, sections: {} };
  for (const run of runs) {
    const P = src[run.line], [a, b] = run.span, C = corners(P, a, b), T = [];
    // where carriageways cross
    const holes = [];
    for (let t = a; t < b; t += .5) { const q = P.at(t); for (const s of near(carS, q, .3)) { const last = holes.at(-1); if (last && t - last[1] < 1.6) last[1] = t; else holes.push([t, t]); break; } }
    const H1 = holes.map(([u, v]) => [max(a, u - .9), min(b, v + .9)]).filter(([u, v]) => v - u > 3.2);
    const marks = [...new Set([...C, ...H1.flat(), ...run.at.slice(1).map(q => q[1]), ...run.skip || []].map(r2))].sort((x, y) => x - y).filter((v, i, q) => !i || v - q[i - 1] > .4 || [...H1.flat(), ...run.skip || []].map(r2).includes(v) || i === q.length - 1);
    marks.forEach((m, i) => { if (!i) return T.push(m); const n = max(1, round((m - marks[i - 1]) / 7)); for (let k = 1; k <= n; k++) T.push(lerp(marks[i - 1], m, k / n)); });
    // level of the walk: ground of the line, smoothed, and level with the neighbours at the ends
    const fine = []; for (let t = a - 0; t <= b + .01; t += 2) { const q = P.at(t); fine.push(max(H(...q), max(...[[0, 3], [0, -3], [3, 0], [-3, 0]].map(([x, z]) => H(q[0] + x, q[1] + z))) - 1)); }
    const lev = t => { let s = 0, w = 0; for (let i = 0; i < fine.length; i++) { const k = exp(-(((a + i * 2 - t) / 11) ** 2)); s += fine[i] * k; w += k; } let y = s / w + TOP; for (const [e, j] of [[a, run.from], [b, run.to], ...(run.skip || []).map((e, q) => [e, [run.skipJoin].flat().at(q ? -1 : 0)]), ...run.via || []]) if (j) { const k = clamp(1 - abs(t - e) / 16, 0, 1); y = lerp(y, level(JOINS[j]), k * k * (3 - 2 * k)); } return y; };
    const D = T.map((t, i) => { const p = P.at(max(a, t - .4)), q = P.at(min(b, t + .4)), dir = (u, v) => { const l = d2(u, v) || 1; return [(v[0] - u[0]) / l, (v[1] - u[1]) / l]; }, o = P.at(t), e0 = i ? dir(P.at(T[i - 1]), o) : dir(o, P.at(T[1])), e1 = i < T.length - 1 ? dir(o, P.at(T[i + 1])) : e0; return { t, o, e0, e1, p, q }; });
    // left of the walking direction is the town. Room for the bank along the inner normal: roads, houses, and half the way to the wall itself (bastions, the southern corridor)
    const st = D.map(({ t, o, e0, e1 }) => {
      let nx = -(e0[1] + e1[1]), nz = e0[0] + e1[0]; const l = hypot(nx, nz); if (l < .5) { nx = -e1[1]; nz = e1[0]; } else { nx /= l; nz /= l; }
      const k = 1 / max(.6, nx * -e1[1] + nz * e1[0]), u = [-nx, -nz], from = [o[0] + u[0] * -VI, o[1] + u[1] * -VI];
      const S = near(street, o, 18), B = near(walls, o, 18); let room = 16; for (const s of [...S, ...B]) room = min(room, hit(from, u, s, room));
      let self = 16; for (let i = 1; i < P.p.length; i++) { const m = (P.s[i] + P.s[i - 1]) / 2; if (abs(m - t) < 6) continue; const s = [P.p[i - 1], P.p[i], 0]; if (near([s], o, 16).length) self = min(self, hit(from, u, s, self)); }
      const y = lev(t), go = min(H(o[0] - u[0] * 1.6, o[1] - u[1] * 1.6), H(o[0] - u[0] * 4, o[1] - u[1] * 4));
      return { t, x: o[0], z: o[1], mx: nx * k, mz: nz * k, y, go, u, room, self };
    });
    st.forEach((s, i) => {
      const near3 = f => min(...[-1, 0, 1].map(k => st[i + k]?.[f] ?? 16)); s.flat = s.self < 13 ? r2(min(s.self / 2, 6)) : 0;
      let w = run.bare ? 0 : min(s.flat ? s.self / 2 : 16, near3('room') - .3), b0 = -VI; if (w < 1) w = 0;
      let foot = w, fy = H(s.x + s.u[0] * (b0 + w), s.z + s.u[1] * (b0 + w));
      for (let t = 0; t <= w; t += .5) { const g = H(s.x + s.u[0] * (b0 + t), s.z + s.u[1] * (b0 + t)); if (s.y - t / BANK <= g) { foot = t; fy = g; break; } }
      if (s.flat) { foot = w; } s.foot = foot; s.fy = fy;
    });
    for (let i = 0; i < st.length; i++) { const s = st[i]; s.sec = run.at.findLastIndex(q => s.t >= q[1] - .3); s.gap = i + 1 < st.length && H1.some(([u, v]) => (s.t + st[i + 1].t) / 2 > u && (s.t + st[i + 1].t) / 2 < v) ? 1 : 0; if (run.bare) s.flat = 0; if (run.skip && i + 1 < st.length && (s.t + st[i + 1].t) / 2 > run.skip[0] && (s.t + st[i + 1].t) / 2 < run.skip[1]) s.gap = 2; }
    run.at.forEach(([k], n) => {
      const i0 = st.findIndex(s => s.sec === n), i1 = n + 1 < run.at.length ? st.findIndex(s => s.sec === n + 1) : st.length - 1, h = hero(id(k)), c = [X(h.lon), Z(h.lat)];
      if (i0 < 0 || i1 <= i0) throw Error('empty section ' + k);
      out.sections[k] = { dem: r2(H(...c)), start: n === 0, end: n === run.at.length - 1, st: st.slice(i0, i1 + 1).map(s => [s.x - c[0], s.z - c[1], s.mx, s.mz, s.y - H(...c), s.go - H(...c), s.foot, s.fy - H(...c), s.flat, s.gap].map(r2)), at: r2(st[i0].t) };
    });
    console.log('line', run.line, 'stations', st.length, 'openings', H1.map(([u, v]) => (v - u).toFixed(1)).join(' '), 'bank widths', [0, .25, .5, .75, 1].map(q => st.map(s => s.foot).sort((x, y) => x - y)[floor(q * (st.length - 1))].toFixed(1)).join(' '), 'face heights', [0, .25, .5, .75, 1].map(q => st.map(s => s.y - s.go).sort((x, y) => x - y)[floor(q * (st.length - 1))].toFixed(1)).join(' '));
  }
  fs.writeFileSync(LINE, '{"v":1,"est":1,"source":"Overture Maps city_wall (OpenStreetMap contributors, ODbL), ground of the game (Terrarium, SRTM)","columns":"x z mx mz walk outside foot footY flat gap","sections":{\n' + Object.entries(out.sections).map(([k, s]) => JSON.stringify(k) + ':' + JSON.stringify(s)).join(',\n') + '\n}}\n');
}

// ---- model ---------------------------------------------------------------------------------------------------------------------------
const STRIP = { K: [2, 30], P: [34, 134], C: [138, 214], B: [218, 318], A: [322, 454], W: [458, 510] }, TS = 512, PXM = 128;
const V = (k, t) => { const [a, b] = STRIP[k]; return (b - .5 - (b - a - 1) * t) / TS; }; // t 0 foot, 1 top of the band
const lin = h => [16, 8, 0].map(s => (((h >> s) & 255) / 255) ** 2.2), GV = h => (119.5 - 115 * clamp(h, 0, 1)) / 128, DARK = [.5, .012], PATH = [.5, .97];
function rand(seed) { let a = seed >>> 0; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export function wall(k, sec) {
  const S = sec.st.map(([x, z, mx, mz, y, go, foot, fy, flat, gap]) => ({ x, z, mx, mz, y, go, foot, fy, flat, gap })), n = S.length - 1, rnd = rand(k * 7919);
  const Pp = [], Nn = [], Cc = [], U0 = [], U1 = [], I = [];
  const at = (s, v, y) => [s.x + s.mx * v, y, s.z + s.mz * v];
  // corners counter clockwise or not: the winding follows the hint (outward direction)
  const quad = (p, c, uv, gl, hint) => {
    const e = (a, b) => [b[0] - a[0], b[1] - a[1], b[2] - a[2]], u = e(p[0], p[1]), w = e(p[0], p[2]), x = p[3] ? e(p[0], p[3]) : w, cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const A = cr(u, w), B = p[3] ? cr(w, x) : [0, 0, 0], m = [A[0] + B[0], A[1] + B[1], A[2] + B[2]], l = hypot(...m); if (l < 1e-5) return;
    const f = m[0] * hint[0] + m[1] * hint[1] + m[2] * hint[2] < 0 ? -1 : 1, b0 = Pp.length / 3;
    p.forEach((q, i) => { Pp.push(...q); Nn.push(...m.map(v => v / l * f)); const cc = Array.isArray(c[0]) ? c[i] : c; Cc.push(...cc.map(v => clamp(v, 0, 1)), 1); U0.push(...uv[i]); U1.push(...(Array.isArray(gl[0]) ? gl[i] : gl)); });
    const T = p[3] ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 2]]; for (const [a, b, d] of T) f > 0 ? I.push(b0 + a, b0 + b, b0 + d) : I.push(b0 + a, b0 + d, b0 + b);
  };
  const mul = (h, f) => lin(h).map(v => v * f), tone = S.map(() => .9 + .16 * rnd()), hue = S.map(() => rnd()), D = [], L = [0];
  for (let i = 0; i < n; i++) { const l = hypot(S[i + 1].x - S[i].x, S[i + 1].z - S[i].z); D.push([(S[i + 1].x - S[i].x) / l, (S[i + 1].z - S[i].z) / l, l]); L.push(L[i] + l); }
  const at0 = sec.at % 8, u4 = i => (at0 + L[i]) / 4, u8 = i => (at0 + L[i]) / 8, lean = h => .055 * max(0, h); // the face leans back: 5.5 cm for each metre down
  const turf = (i, f) => { const a = .85 + .3 * hue[i]; return [.2 * a * f, .27 * a * f, .085 * a * f]; };
  for (let i = 0; i < n; i++) {
    if (S[i].gap === 2) continue; const a = S[i], b = S[i + 1], [dx, dz, len] = D[i], out = [-dz, 0, dx], inn = [dz, 0, -dx], up = [0, 1, 0], uA = u4(i), uB = u4(i + 1), gA = u8(i), gB = u8(i + 1);
    const band = (key, va, ya0, yb0, vb, ya1, yb1, c0, c1, g0, g1, hint, t0 = 0, t1 = 1, sh = 0, S0 = a, S1 = b) => quad([at(S0, va[0], ya0), at(S1, va[1], yb0), at(S1, vb[1], yb1), at(S0, vb[0], ya1)], [c0[0], c0[1], c1[1], c1[0]], [[uA + sh, V(key, t0)], [uB + sh, V(key, t0)], [uB + sh, V(key, t1)], [uA + sh, V(key, t1)]], [[gA, g0], [gB, g0], [gB, g1], [gA, g1]], hint);
    const pair = (h, f) => [mul(h, f * tone[i]), mul(h, f * tone[i + 1])], foot = s => min(s.go, s.y - 2.6) - .9;
    // outer face, from the top down: small stones, middle stones, then large ones to the ground. Over a carriageway only a beam
    const beam = a.gap, bot = beam ? [a.y - 1.0, b.y - 1.0] : [foot(a), foot(b)], ht = [a.y - bot[0], b.y - bot[1]]; let ya = [a.y - .14, b.y - .14], r = 0;
    const rows = beam ? [['C', .6], ['B', .4]] : [['C', .6], ['B', .8], ...Array(9).fill(['A', 1.05])];
    for (const [key, h] of rows) {
      const room = max(ya[0] - bot[0], ya[1] - bot[1]); if (room < .05) break;
      const last = room < h * 1.45 || key === 'B' && beam, yb = last ? bot : [max(bot[0], ya[0] - h), max(bot[1], ya[1] - h)], q = (y, s, j) => (y - s.go) / max(2, s.y - s.go), f = y => .74 + .26 * clamp((y - min(a.go, b.go)) / 2.2, 0, 1), sh = [.13, .52, .31, .77, .05, .64, .9, .4, .22, .7, .5][r];
      const vv = (s, y) => VO + lean(s.y - y), t0 = last ? clamp(1 - room / h, 0, 1) : 0;
      quad([at(a, vv(a, yb[0]), yb[0]), at(b, vv(b, yb[1]), yb[1]), at(b, vv(b, ya[1]), ya[1]), at(a, vv(a, ya[0]), ya[0])],
        [mul(0xd9d2c4, f(yb[0]) * tone[i]), mul(0xd9d2c4, f(yb[1]) * tone[i + 1]), mul(0xd9d2c4, f(ya[1]) * tone[i + 1] * (r ? 1 : .86)), mul(0xd9d2c4, f(ya[0]) * tone[i] * (r ? 1 : .86))],
        [[uA + sh, V(key, t0)], [uB + sh, V(key, t0)], [uB + sh, V(key, 1)], [uA + sh, V(key, 1)]], [[gA, GV(q(yb[0], a))], [gB, GV(q(yb[1], b))], [gB, GV(q(ya[1], b))], [gA, GV(q(ya[0], a))]], out);
      ya = yb; r++; if (last) break;
    }
    // thin course that sticks out under the parapet
    const e = VO + .12, g1 = GV(1);
    band('B', [VO, VO], a.y - .14, b.y - .14, [e, e], a.y - .14, b.y - .14, pair(0x8d8578, .7), pair(0x8d8578, .7), g1, g1, [0, -1, 0], .55, .6);
    band('B', [e, e], a.y - .14, b.y - .14, [e, e], a.y + .02, b.y + .02, pair(0xd8d2c6, .95), pair(0xd8d2c6, 1), g1, g1, out, .7, .85);
    band('B', [e, e], a.y + .02, b.y + .02, [VO, VO], a.y + .02, b.y + .02, pair(0xd8d2c6, 1), pair(0xd8d2c6, .85), g1, g1, up, .7, .8);
    // walk
    const w0 = -VI + 0, fl = s => s.flat ? min(s.foot, s.flat) : 0, wi = [VI - fl(a), VI - fl(b)];
    quad([at(a, wi[0], a.y), at(b, wi[1], b.y), at(b, VO, b.y), at(a, VO, a.y)], [mul(0xe6dcc8, .97 * tone[i]), mul(0xe6dcc8, .97 * tone[i + 1]), mul(0xe6dcc8, .72), mul(0xe6dcc8, .72)],
      [[uA, V('W', 0)], [uB, V('W', 0)], [uB, V('W', 1)], [uA, V('W', 1)]], PATH, up);
    // bank to the town, or a retaining face
    const lo = s => s.flat ? s.y : s.fy - .35, bw = s => s.flat ? 0 : s.foot;
    if (beam) { band('C', [wi[0], wi[1]], bot[0], bot[1], [wi[0], wi[1]], a.y, b.y, pair(0xcfc8ba, .9), pair(0xcfc8ba, 1), GV(.9), GV(1), inn);
      quad([at(a, VO, bot[0]), at(b, VO, bot[1]), at(b, wi[1], bot[1]), at(a, wi[0], bot[0])], mul(0xa9a294, .6), [[uA, V('W', 0)], [uB, V('W', 0)], [uB, V('W', 1)], [uA, V('W', 1)]], PATH, [0, -1, 0]); }
    else if (!(a.flat && b.flat)) {
      const wide = s => bw(s) > max(.8, (s.y - s.fy) * STEEP), W2 = [wide(a) || a.flat ? bw(a) : .25, wide(b) || b.flat ? bw(b) : .25], stone = !wide(a) && !wide(b);
      if (stone) { const h = max(a.y - lo(a), b.y - lo(b)); let y1 = [a.y, b.y]; for (const key of ['C', 'B', 'A', 'A', 'A']) { const hh = key === 'C' ? .6 : key === 'B' ? .8 : 1.05, y0 = [max(lo(a), y1[0] - hh), max(lo(b), y1[1] - hh)]; if (max(y1[0] - y0[0], y1[1] - y0[1]) < .05) break; const v = (s, y) => VI - .05 * (s.y - y) - fl(s); quad([at(a, v(a, y0[0]), y0[0]), at(b, v(b, y0[1]), y0[1]), at(b, v(b, y1[1]), y1[1]), at(a, v(a, y1[0]), y1[0])], [mul(0xcdc5b6, .8 * tone[i]), mul(0xcdc5b6, .8 * tone[i + 1]), mul(0xcdc5b6, .95 * tone[i + 1]), mul(0xcdc5b6, .95 * tone[i])], [[uA + .3, V(key, 0)], [uB + .3, V(key, 0)], [uB + .3, V(key, 1)], [uA + .3, V(key, 1)]], DARK, inn); y1 = y0; } }
      else {
        // a rounded crest, then the slope: two strips, each blade tone changes along the way
        const m = [.34, .34].map((t, j) => { const s = j ? b : a; return [wi[j] - W2[j] * t, lerp(s.y, lo(s), t * .82)]; }), f = [wi[0] - W2[0], wi[1] - W2[1]], tq = (i0, y) => [u4(i0) * .06, V('W', .3 + y * .3)];
        quad([at(a, m[0][0], m[0][1]), at(b, m[1][0], m[1][1]), at(b, wi[1], b.y), at(a, wi[0], a.y)], [turf(i, 1), turf(i + 1, 1), turf(i + 1, .84), turf(i, .84)], [tq(i, .4), tq(i + 1, .4), tq(i + 1, .95), tq(i, .95)], DARK, [inn[0], 1.4, inn[2]]);
        quad([at(a, f[0], lo(a)), at(b, f[1], lo(b)), at(b, m[1][0], m[1][1]), at(a, m[0][0], m[0][1])], [turf(i, .82), turf(i + 1, .82), turf(i + 1, 1), turf(i, 1)], [tq(i, .02), tq(i + 1, .02), tq(i + 1, .4), tq(i, .4)], DARK, [inn[0], 1.4, inn[2]]);
      }
    }
  }
  // cheeks beside an opening and at the ends that no gate or tower covers
  const cheek = (i, s) => { const p = S[i], d = D[min(n - 1, max(0, s > 0 ? i - 1 : i))], hint = [d[0] * s, 0, d[1] * s], fl = p.flat ? min(p.foot, p.flat) : 0, y0 = min(p.go, p.fy, p.y - 2.6) - .9, ft = p.flat ? p.y : p.fy - .35, w = p.flat ? 0 : p.foot, u = v => v / 4, c = mul(0xcfc7b8, .86), gl = [.5, GV(.4)];
    const hs = [[y0, y0 + 1.05, 'A'], [y0 + 1.05, y0 + 2.1, 'A'], [y0 + 2.1, y0 + 3.15, 'A'], [y0 + 3.15, y0 + 4.2, 'A'], [y0 + 4.2, y0 + 5.25, 'A'], [y0 + 5.25, y0 + 6.3, 'B'], [y0 + 6.3, 99, 'C']];
    for (const [a, b, k2] of hs) { const y1 = min(b, p.y); if (y1 - a < .02) break; const o = y => VO + lean(p.y - y); quad([at(p, VI - fl, a), at(p, o(a), a), at(p, o(y1), y1), at(p, VI - fl, y1)], c, [[u(VI - fl), V(k2, 0)], [u(VO), V(k2, 0)], [u(VO), V(k2, 1)], [u(VI - fl), V(k2, 1)]], gl, hint); }
    if (w > .8) quad([at(p, VI - w, ft), at(p, VI, ft), at(p, VI, p.y)], c, [[0, V('A', 0)], [w / 4, V('A', 0)], [w / 4, V('A', 1)]], gl, hint); };
  for (let i = 0; i <= n; i++) { const L0 = i ? S[i - 1].gap : null, R0 = i < n ? S[i].gap : null; if (L0 === 0 && R0 > 0) cheek(i, 1); if (L0 > 0 && R0 === 0) cheek(i, -1); }
  if (sec.start && !S[0].gap) cheek(0, -1); if (sec.end && !S[n - 1].gap) cheek(n, 1);
  // parapet units, shared out over each straight stretch
  const runs = []; for (let i = 0; i < n;) { if (S[i].gap === 2) { i++; continue; } let j = i + 1; while (j < n && S[j].gap !== 2 && D[j][0] * D[i][0] + D[j][1] * D[i][1] > .9995) j++; runs.push([i, j]); i = j; }
  for (const [i0, i1] of runs) {
    const LL = L[i1] - L[i0], m = max(1, round(LL / UNIT)), pt = u => { let i = i0; while (i < i1 - 1 && L[i + 1] - L[i0] < u) i++; const t = clamp((u - L[i] + L[i0]) / D[i][2], -.1, 1.1); return { x: lerp(S[i].x, S[i + 1].x, t), z: lerp(S[i].z, S[i + 1].z, t), y: lerp(S[i].y, S[i + 1].y, t), mx: -D[i][1], mz: D[i][0], i }; };
    const M = S[i0], N = S[i1], ends = (s, u) => u <= 0 ? { ...pt(0), mx: M.mx, mz: M.mz } : u >= LL ? { ...pt(LL), mx: N.mx, mz: N.mz } : pt(u);
    for (let k0 = 0; k0 < m; k0++) {
      const ua = LL * k0 / m + (k0 ? GAP / 2 : 0), ub = LL * (k0 + 1) / m - (k0 < m - 1 ? GAP / 2 : 0); if (ub - ua < .6) continue;
      const a = ends(0, ua), b = ends(0, ub), hl = (ub - ua) / 2, sl = (b.y - a.y) / (2 * hl), s2 = sign(sl) * max(0, abs(sl) - .22 / hl), ym = (a.y + b.y) / 2 + PARA, ta = ym - s2 * hl, tb = ym + s2 * hl, f = .92 + .14 * rnd(), c = mul(0xe9e4da, f), c0 = mul(0xe9e4da, f * .82), cap = mul(0xe4e6ea, .9 + .2 * rnd()), dir = D[a.i], out = [-dir[1], 0, dir[0]], inn = [dir[1], 0, -dir[0]], short = (ub - ua) / UNIT;
      const uu = short < .55 ? [0, short] : [0, 1], vt = V('P', 1), vb = V('P', 0), g = [.5, GV(1)];
      for (const [v, h] of [[VO, out], [VP, inn]]) quad([at(a, v, a.y), at(b, v, b.y), at(b, v, tb), at(a, v, ta)], [c0, c0, c, c], [[uu[0], vb], [uu[1], vb], [uu[1], vt], [uu[0], vt]], h === out ? g : DARK, h);
      for (const [p, t, s] of [[a, ta, -1], [b, tb, 1]]) quad([at(p, VP, p.y), at(p, VO, p.y), at(p, VO, t), at(p, VP, t)], c0, [[.28, vb], [.45, vb], [.45, vt], [.28, vt]], DARK, [dir[0] * s, 0, dir[1] * s]);
      const o1 = VO + .1, o2 = VP - .1, mid = (VO + VP) / 2, kk = (ub - ua) / 4;
      for (const [v, h] of [[o1, out], [o2, inn]]) { quad([at(a, v, ta - .02), at(b, v, tb - .02), at(b, v, tb + .07), at(a, v, ta + .07)], mul(0xe4e6ea, .8), [[0, V('K', 0)], [kk, V('K', 0)], [kk, V('K', .3)], [0, V('K', .3)]], h === out ? g : DARK, h);
        quad([at(a, v, ta + .07), at(b, v, tb + .07), at(b, mid, tb + CAP), at(a, mid, ta + CAP)], cap, [[0, V('K', 0)], [kk, V('K', 0)], [kk, V('K', 1)], [0, V('K', 1)]], DARK, [h[0], 2, h[2]]); }
      for (const [p, t, s] of [[a, ta, -1], [b, tb, 1]]) quad([at(p, o2, t), at(p, o1, t), at(p, mid, t + CAP)], cap, [[0, V('K', 0)], [.25, V('K', 0)], [.12, V('K', .9)]], DARK, [dir[0] * s, 0, dir[1] * s]);
    }
  }
  // collision, walkable tops, distant boxes
  const coll = [], plat = [], far = [], P2 = (s, v) => [r2(s.x + s.mx * v), r2(s.z + s.mz * v)];
  const flat = s => s.flat ? min(s.foot, s.flat) : 0, wide = s => !s.flat && s.foot > max(.8, (s.y - s.fy) * STEEP);
  const same = (i, j) => { for (let q = i + 1; q < j; q++) { const t = (L[q] - L[i]) / (L[j] - L[i]); if (abs(lerp(S[i].y, S[j].y, t) - S[q].y) > .1 || hypot(lerp(S[i].x, S[j].x, t) - S[q].x, lerp(S[i].z, S[j].z, t) - S[q].z) > .12) return false; } return L[j] - L[i] < 32; };
  for (let i = 0; i < n;) { let j = i + 1; while (j < n && S[j].gap === S[i].gap && same(i, j + 1)) j++;
    if (S[i].gap === 2) { i = j; continue; } const a = S[i], b = S[j], g = a.gap, top = max(a.y, b.y) + PARA + CAP, l = L[j] - L[i], k = (b.y - a.y) / l, u = [(b.x - a.x) / l, (b.z - a.z) / l], up = [...Array(j - i + 1).keys()].map(q => S[i + q]);
    coll.push({ pts: [P2(a, VP - .02), P2(b, VP - .02), P2(b, VO + (g ? .05 : .14)), P2(a, VO + (g ? .05 : .14))], h: r2(top), ...(g ? { low: r2(min(a.y, b.y) - 1) } : {}) });
    const pl = (y0, m, pts, wx) => { const nx = -u[1], nz = u[0]; plat.push({ pts, slope: [y0, k * u[1] + m * nz, -a.z, k * u[0] + m * nx, -a.x].map((v, q) => round(v * 1e4) / 1e4) }); };
    pl(a.y, 0, [P2(a, VI - flat(a)), P2(b, VI - flat(b)), P2(b, VO), P2(a, VO)]);
    if (!g) far.push(['b', r2((a.x + b.x) / 2), r2(min(a.go, b.go) - .6), r2((a.z + b.z) / 2), r2(l), r2(max(a.y, b.y) + 1 - min(a.go, b.go) + .6), 2.4, round(-Math.atan2(b.z - a.z, b.x - a.x) * 1e4) / 1e4, 0xb8b0a2]);
    i = j; }
  for (let i = 0; i < n; i++) { const a = S[i], b = S[i + 1]; if (a.gap || a.flat && b.flat) continue; const l = D[i][2], k = (b.y - a.y) / l, u = D[i], nx = -u[1], nz = u[0];
    if (wide(a) || wide(b)) { const m = [a, b].filter(wide).reduce((s, q, _, r) => s + (q.y - q.fy) / q.foot / r.length, 0), w = [a, b].map(s => VI - (wide(s) ? s.foot : .25)); // plane: down by m for each metre from the edge of the walk
      plat.push({ pts: [P2(a, w[0]), P2(b, w[1]), P2(b, VI), P2(a, VI)], slope: [a.y - VI * m, k * u[1] + m * nz, -a.z, k * u[0] + m * nx, -a.x].map(v => round(v * 1e4) / 1e4) }); }
    else coll.push({ pts: [P2(a, VI - .15), P2(b, VI - .15), P2(b, VI + .15), P2(a, VI + .15)], h: r2(min(a.y, b.y) - .35) }); }
  return { Pp, Nn, Cc, U0, U1, I, coll, plat, far, top: max(...S.map(s => s.y)) + PARA + CAP, L: L.at(-1), r: ceil(max(...Pp.reduce((q, v, i) => (i % 3 === 0 ? q.push(hypot(v, Pp[i + 2])) : 0, q), []))) + 1 };
}

const TEX = [['hwaseong-wall', 'jpeg', 'jpg'], ['hwaseong-wall-glow', 'png', 'png']];
async function glb(k, w) {
  const doc = new Document(), buf = doc.createBuffer(), A = (t, a) => doc.createAccessor().setType(t).setArray(a).setBuffer(buf), io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
  // u squeezed into 0..1 for 16 bits; the texture transform of the material brings it back
  const span = [w.U0, w.U1].map(U => { let a = 1e9, b = -1e9; for (let i = 0; i < U.length; i += 2) { a = min(a, U[i]); b = max(b, U[i]); } a = floor(a); for (let i = 0; i < U.length; i += 2) U[i] = (U[i] - a) / (b - a); return b - a; });
  const mat = doc.createMaterial('Hwaseong_Wall_Stone').setRoughnessFactor(.9).setMetallicFactor(0).setEmissiveFactor([.62, .45, .25]).setExtras({ receiveShadow: true });
  const prim = doc.createPrimitive().setMaterial(mat).setIndices(A('SCALAR', w.Pp.length / 3 > 65535 ? new Uint32Array(w.I) : new Uint16Array(w.I))).setAttribute('POSITION', A('VEC3', new Float32Array(w.Pp))).setAttribute('NORMAL', A('VEC3', new Float32Array(w.Nn))).setAttribute('COLOR_0', A('VEC4', new Float32Array(w.Cc))).setAttribute('TEXCOORD_0', A('VEC2', new Float32Array(w.U0))).setAttribute('TEXCOORD_1', A('VEC2', new Float32Array(w.U1)));
  // pictures stay outside the file: placeholders keep both uv sets and their transforms alive through quantizing
  for (const [i, [name]] of TEX.entries()) { const t = doc.createTexture(name).setMimeType('image/png').setImage(new Uint8Array(4)); if (i) { mat.setEmissiveTexture(t); mat.getEmissiveTextureInfo().setTexCoord(1); } else mat.setBaseColorTexture(t); }
  doc.createScene().addChild(doc.createNode('hwaseong_wall').setMesh(doc.createMesh('hwaseong_wall').addPrimitive(prim)));
  doc.getRoot().setDefaultScene(doc.getRoot().listScenes()[0]);
  await MeshoptEncoder.ready; await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 16, quantizeNormal: 8, quantizeColor: 8, quantizeTexcoord: 16 }));
  const b = Buffer.from(await io.writeBinary(doc)), jl = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + jl)), bin = b.subarray(28 + jl), f = 'public/models/heroes/' + id(k) + '.glb';
  const drop = new Set(j.images.map(im => im.bufferView)), cut = max(0, ...j.images.map(im => { const v = j.bufferViews[im.bufferView]; return (v.byteOffset || 0) + v.byteLength; })) + 3 & ~3, first = j.bufferViews.every((v, i) => drop.has(i) || v.extensions?.EXT_meshopt_compression?.byteOffset >= cut);
  if (!first) throw Error('pictures are not the first views');
  const renum = new Map(); let nv = 0; j.bufferViews.forEach((_, i) => { if (!drop.has(i)) renum.set(i, nv++); });
  j.bufferViews = j.bufferViews.filter((_, i) => !drop.has(i)); for (const v of j.bufferViews) v.extensions.EXT_meshopt_compression.byteOffset -= cut; for (const a of j.accessors) a.bufferView = renum.get(a.bufferView);
  j.images = TEX.map(([name, mime, ext]) => ({ name, mimeType: 'image/' + mime, uri: 'tex/' + name + '.' + ext }));
  const m0 = j.materials[0], tt = i => ({ ...(i ? m0.emissiveTexture : m0.pbrMetallicRoughness.baseColorTexture), extensions: { KHR_texture_transform: { scale: [span[i], 1] } } });
  m0.pbrMetallicRoughness.baseColorTexture = tt(0); m0.emissiveTexture = tt(1); j.extensionsUsed = [...new Set([...j.extensionsUsed, 'KHR_texture_transform'])];
  const body = bin.subarray(cut); j.buffers[j.bufferViews[0].extensions.EXT_meshopt_compression.buffer].byteLength = body.length;
  if (j.asset.generator) j.asset.generator = 'KO-OP gen-hwaseong-walls';
  let s = Buffer.from(JSON.stringify(j)); s = Buffer.concat([s, Buffer.alloc(-s.length & 3, 32)]); const h = Buffer.alloc(20), h2 = Buffer.alloc(8);
  h.write('glTF', 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + s.length + body.length, 8); h.writeUInt32LE(s.length, 12); h.write('JSON', 16); h2.writeUInt32LE(body.length, 0); h2.write('BIN\0', 4);
  fs.writeFileSync(f, Buffer.concat([h, s, h2, body])); markHeritageGlb(id(k), f); return fs.statSync(f).size;
}

export const RUNS = J('data/palaces/hwaseong-wall-runs.json').runs;
if (process.argv[1]?.endsWith('gen-hwaseong-walls.mjs')) {
  if (process.argv.includes('--survey')) await survey(RUNS);
  const { sections } = J(LINE), put = {}; let tris = 0, size = 0;
  for (const k of Object.keys(sections)) { const w = wall(+k, sections[k]); put[id(k)] = { dem: sections[k].dem, h: r2(max(6, w.top)), coll: w.coll, plat: w.plat, far: w.far, r: w.r }; tris += w.I.length / 3; if (!process.argv.includes('--dry')) size += await glb(+k, w); }
  const text = f => fs.readFileSync(f, 'utf8'), W = 'public/data/world-static.json', M = 'public/data/landmarks-meta.json';
  const edit = (f, fn) => { const t = text(f), d = parseExact(t); fn(d); fs.writeFileSync(f, JSON.stringify(d, null, t.startsWith('{\n  ') ? 2 : 0) + (t.endsWith('\n') ? '\n' : '')); };
  if (!process.argv.includes('--dry')) {
    edit(W, d => { for (const [i, p] of Object.entries(put)) { d.landmarkDemY[i] = p.dem; d.heroLandmarks.find(h => h.id === i).h = p.h; } });
    edit(M, d => { for (const [i, p] of Object.entries(put)) { const m = d.meta.find(q => q.id === i); m.r = p.r; m.near = 440 + p.r; m.coll = p.coll; m.plat = p.plat; d.farShapes[i] = p.far; } });
  }
  const c = Object.values(put); console.log(c.length, 'sections', tris, 'triangles', (size / 1024).toFixed(0), 'KB, coll', c.reduce((s, p) => s + p.coll.length, 0), 'plat', c.reduce((s, p) => s + p.plat.length, 0), 'json', JSON.stringify(put).length);
}
