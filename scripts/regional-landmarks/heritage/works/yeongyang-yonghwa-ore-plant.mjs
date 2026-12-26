// Ore dressing plant of the former Yonghwa mine, Yeongyang, 1939: thirteen concrete terraces that step up the foot of Mt. Irwol, with
// arched tunnels, round thickener tanks and rows of broken machine footings, stained ochre by the ore.
//   node scripts/regional-landmarks/heritage/works/yeongyang-yonghwa-ore-plant.mjs
import { finishSite, letters } from '../../../lib/modern-kit.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { KHS, extendSite, groundGrid, lerp, range } from './parts-site.mjs';
import { archway, plane, rubble } from './parts-masonry.mjs';
import { lumps, mixHex } from './parts-kiln.mjs';

// The front looks down the fall line of the raw ground, which climbs about 33 m over the 70 m of the plant.
const id = 'yeongyang-yonghwa-ore-plant', lat = 36.81105, lon = 129.13514, ry = -.585;
const { PI, max, min, abs, sin, cos } = Math, k = new Kit({ seed: 79255, rough: .96 }), g = groundGrid(lat, lon, ry, [-40, 40, -64, 48], 4);
const CONCRETE = ['#746d62', '#60594f', '#8f8471', '#6e6656'], OCHRE = ['#96704c', '#a88256', '#7f5a41', '#947a57'], SOIL = ['#9c7a57', '#ab8b65', '#94694a'], DARK = '#17130f';

// ---- the terraces: front edge z, half width; each floor lies as high as the highest ground at its back edge -----------------------------------------
const EDGE = [27, 23.5, 19, 8.5, 4.5, -1, -5.5, -10.5, -15, -20, -25.5, -30.5, -36, -42], HALF = [27, 25.5, 24, 22.5, 21, 20, 18.5, 17, 15.5, 13.5, 11.5, 9.5, 7.5];
const N = HALF.length, level = i => max(...range(9, j => g((j - 4) / 4 * HALF[i], EDGE[i + 1]))) + .15, Y = range(N, level), under = (x, z) => g(x, z) - 3;
const skew = i => [0, .6, .2, .4, -.3, -.8, .5, 0, -.6, .3, .8, .2, 0][i], X0 = i => skew(i) - HALF[i], X1 = i => skew(i) + HALF[i];

// Weathered face x0..x1: lifts of cast concrete under a dark crust, with runs of rust that fade out downwards.
function face(q, x0, x1, low, high, { holes = [], panel = 2.6, lift = .8 } = {}) {
  const n = max(1, Math.round((x1 - x0) / panel)), f = typeof low === 'function' ? low : () => low, seed = k.rng() * 40, H = high - f((x0 + x1) / 2), rows = max(1, Math.round(min(H, 4) / lift));
  const tone = (x, v) => { const m = lumps(x * .23 + seed, v * 1.3 + seed), t = mixHex(CONCRETE[0], CONCRETE[2], .5 + m), d = v < .25 ? .78 : 1; return mixHex(t, OCHRE[1], max(0, .12 + 1.1 * lumps(x * .5 + seed, seed - v * .7)) * (v > .2 ? .75 : .3)).map(c => c * d); };
  const line = (x, r) => (r === rows ? f(x) : high - r * lift);
  for (let i = 0; i < n; i++) {
    const a = lerp(x0, x1, i / n), c = lerp(x0, x1, (i + 1) / n), mine = holes.filter(h => h[1] > a && h[0] < c).map(h => [max(a, h[0]), min(c, h[1]), h[2], h[3]]);
    if (mine.length) { plane(q, a, c, f, high, tone(a, .5), { holes: mine }); continue; }
    for (let r = 0; r < rows; r++) {
      if (max(line(a, r + 1), line(c, r + 1)) > line(a, r) - .02) continue;
      const w = .93 + .12 * k.rng(), p = [[a, r + 1], [c, r + 1], [c, r], [a, r]]; q.poly(p.map(([x, s]) => [x, line(x, s), 0]), p.map(([x, s]) => tone(x, (s + (s > r ? -.08 : .08)) / rows).map(v => v * w)));
    }
    for (let s = k.rng() * 2.4 | 0; s > 0; s--) {
      const w = .1 + .3 * k.rng(), x = lerp(a + w, c - w, k.rng()), e = max(f(x) + .1, high - min(H, 4) * (.35 + .6 * k.rng())), top = mixHex(k.rng() < .5 ? '#5b4f41' : OCHRE[k.rng() * 4 | 0], CONCRETE[1], .35), end = tone(x, (high - e) / min(H, 4));
      if (high - e > .3) q.poly([[x - w * .4, e, .02], [x + w * .5, e, .02], [x + w, high, .02], [x - w, high, .02]], [end, end, top, top]);
    }
  }
}
const arches = [-9.2, -.6, 8.4], ports = [-6, -2.2, 1.6, 5.4], holesAt = { 7: ports.map(x => [x - .75, x + .75, Y[6] + .55, Y[6] + 1.75]) };
range(N, i => {
  const z = EDGE[i], back = EDGE[i + 1], y = Y[i], a = X0(i), c = X1(i), foot = (i ? Y[i - 1] : Y[0] - 4) - .4;
  face(k.at(0, z), a, c, x => min(foot, under(x, z)), y, { holes: holesAt[i] ?? [] });
  range(Math.round((c - a) / 2.2), (j, n = Math.round((c - a) / 2.2)) => k.rng() < .8 && k.box(lerp(a, c, j / n), lerp(a, c, (j + 1) / n) - .03 * k.rng(), y - .02, y + .1 + .14 * k.rng(), z - .4 - .2 * k.rng(), z + .05, mixHex(CONCRETE[(i + j) % 4], OCHRE[j % 4], .25), { skip: 'bn' })); // broken coping
  for (const s of [1, -1]) { const x = s > 0 ? c : a, d = (z - back) / 2; face(k.at(x, (z + back) / 2, s * PI / 2), -d, d, u => min(foot, under(x, (z + back) / 2 - s * u)), y, { panel: 3 }); }
  const nx = max(3, Math.round((c - a) / 3.4)), nz = max(1, Math.round((z - back) / 3)), P = (u, v) => { const x = lerp(a, c, u / nx), w = lerp(z, back, v / nz); return [x, y + (u && u < nx && v && v < nz ? .1 * lumps(x, w) : 0), w]; };
  for (let u = 0; u < nx; u++) for (let v = 0; v < nz; v++) { const col = p => mixHex(SOIL[0], lumps(p[0] * .35, p[2] * .5) > 0 ? SOIL[1] : '#7f7a52', abs(lumps(p[0] * .5, p[2] * .4))); const q = [P(u, v), P(u + 1, v), P(u + 1, v + 1), P(u, v + 1)]; k.poly(q, q.map(col)); }
});

// ---- tunnels in the second wall, square ports in the eighth ---------------------------------------------------------------------------------------
for (const x of arches) archway(k.at(x, EDGE[2]), 1.7, 2.5, { y: Y[1] - .02, t: .22, depth: .16, rim: '#8a7c68', hole: DARK, n: 10 });
for (const [a, c, y0, y1] of holesAt[7]) { const q = k.at((a + c) / 2, EDGE[7]), w = (c - a) / 2; q.poly([[-w, y0, -1], [w, y0, -1], [w, y1, -1], [-w, y1, -1]], DARK);
  for (const s of [-1, 1]) { const e = [[s * w, y0, 0], [s * w, y0, -1], [s * w, y1, -1], [s * w, y1, 0]]; q.poly(s < 0 ? e : e.reverse(), '#5c5346'); } q.poly([[-w, y0, 0], [w, y0, 0], [w, y0, -1], [-w, y0, -1]], '#6f6453'); q.poly([[-w, y1, -1], [w, y1, -1], [w, y1, 0], [-w, y1, 0]], '#3d372e'); }

// ---- three thickener tanks standing on the third terrace, rims broken, empty and dark inside ---------------------------------------------------------------
for (const [x, r, h, gap] of [[-11, 4.5, 2.3, 1.2], [-.2, 4.5, 2.0, 4.1], [10.6, 4.4, 1.7, 5.2]]) {
  const y = Y[2], z = 13.9, n = 30, q = k.at(x, z), P = (i, R, v) => { const t = i / n * 2 * PI; return [R * sin(t), v, R * cos(t)]; };
  const rim = range(n, i => y + h - (abs(((i / n * 2 * PI - gap + 3 * PI) % (2 * PI)) - PI) < .28 ? .9 : .16 * k.rng()));
  q.cyl(0, 0, y + .04, y + .06, r - .1, r - .1, n, '#4a4034', { cap: true });
  for (let i = 0; i < n; i++) {
    const j = i + 1, t = rim[i], base = mixHex(CONCRETE[i % 4], OCHRE[(i * 7) % 4], k.rng() < .3 ? .6 : .15), low = base.map(v => v * .6);
    q.poly([P(i, r, y - .1), P(j, r, y - .1), P(j, r, t), P(i, r, t)], [low, low, base, base]); q.poly([P(j, r - .38, y), P(i, r - .38, y), P(i, r - .38, t), P(j, r - .38, t)], ['#241e18', '#241e18', '#6b5f50', '#6b5f50'].map(h => mixHex(h, h, 0)));
    q.poly([P(i, r, t), P(j, r, t), P(j, r - .38, t), P(i, r - .38, t)], '#a2957f');
    const e = rim[j % n]; if (abs(e - t) > .02) { const [lo, hi] = e < t ? [e, t] : [t, e], w = [P(j, r, lo), P(j, r - .38, lo), P(j, r - .38, hi), P(j, r, hi)]; q.poly(e < t ? w : w.reverse(), '#8b7d68'); }
  }
  q.cyl(0, 0, y, y + .5, .5, .4, 8, '#5d5243', { cap: true });
}

// ---- machine footings: rows of worn teeth and lone blocks -----------------------------------------------------------------------------------------
function tooth(x, z, y, w, d, h) { // upright slab, wider below, with a slanting broken top
  const q = k.at(x, z, (k.rng() - .5) * .16), t = .72 + .2 * k.rng(), lean = (k.rng() - .5) * .3 * h, B = [[-w, d], [w, d], [w, -d], [-w, -d]].map(([a, c]) => [a / 2, y - .3, c / 2]), T = B.map(([a, , c], i) => [a * t, y + h * (.82 + .3 * k.rng()) + (i % 3 ? lean : 0), c * t]);
  const base = mixHex(CONCRETE[k.rng() * 4 | 0], OCHRE[k.rng() * 4 | 0], .15 + .5 * k.rng()), low = base.map(v => v * .6);
  range(4, i => { const j = (i + 1) % 4; q.poly([B[i], B[j], T[j], T[i]], [low, low, base, base]); }); q.poly(T, base.map(v => min(1, v * 1.15)));
}
range(13, i => tooth(-12.6 + i * 2.05, EDGE[4] - 2.4, Y[4], .95, 2.1, 1.7 + .5 * k.rng()));
range(10, i => i % 4 !== 2 && tooth(-9 + i * 2, EDGE[6] - 2.2, Y[6], 1.0, 1.6, 1.2 + .7 * k.rng()));
range(7, i => tooth(-13 + i * 4.3 + k.rng(), EDGE[5] - 1.9, Y[5], 1.3 + .7 * k.rng(), 1.1 + .6 * k.rng(), .8 + .9 * k.rng()));
range(6, i => tooth(-8 + i * 3.1, EDGE[8] - 2.3, Y[8], .8, 2.4, 1.6 + .6 * k.rng())); range(4, i => tooth(-5 + i * 3.2, EDGE[10] - 2.4, Y[10], 1.1, 1.9, 1.3 + .8 * k.rng()));
range(5, i => tooth(14.5 + (i % 2) * 2.4, EDGE[3] - 1 - i * .55, Y[3], 1.2, 1.1, .7 + .6 * k.rng()));
for (const [i, x0, x1, h] of [[9, -12, -5, 1.7], [9, 4, 12, 1.2], [11, -6, 2, 2.2], [12, -5.6, 5.6, 2.6]]) { // stumps of the walls that carried the roofs
  const z = EDGE[i] - 2.6, n = 4; range(n, j => { const a = lerp(x0, x1, j / n), c = lerp(x0, x1, (j + 1) / n), y = Y[i], t = y + h * (.55 + .5 * k.rng()), q = k.at(0, z); face(q, a, c, y - .2, t); face(k.at(0, z - .5, PI), -c, -a, y - .2, t); q.box(a, c, y, t, -.49, -.01, CONCRETE[j % 4], { skip: 'nsb' }); });
}
// ---- flanks: rubble retaining wall on the lower left, stairs up both sides ------------------------------------------------------------------------------
{ const x1 = X0(1) + .2, x0 = x1 - 7, z = EDGE[1] - 3; rubble(k.at(0, z), x0, x1, x => under(x, z), x => lerp(g(x0, z) + 1.2, Y[1] + 1.6, (x - x0) / 7), { size: .8, stones: ['#8d877c', '#a09788', '#7a756b', '#9a8a72'], mortar: '#5f584c', proud: .12 });
  k.poly([[x0, g(x0, z) + 1.2, z], [x1, Y[1] + 1.6, z], [x1, Y[1] + 1.8, z - 4.5], [x0, g(x0, z - 4.5) + .1, z - 4.5]], '#7d7a4e'); }
for (const s of [-1, 1]) range(58, i => {
  const z = lerp(EDGE[1], EDGE[11], i / 58), dz = (EDGE[1] - EDGE[11]) / 58, x = s * lerp(29, 14.5, i / 58), y = g(x, z) + .22; k.box(x - .75, x + .75, y - 1, y, z - dz, z, i % 9 ? '#a39b8b' : '#8e8676', { skip: 'bn', amt: .1 });
  if (i % 5 === 0) { const X = x + s * .85; k.box(X - .05, X + .05, y - .5, y + 1, z - .05, z + .05, '#6d5a45', { skip: 'b' }); if (i + 5 < 58) { const w = z - dz * 5, u = s * lerp(29, 14.5, (i + 5) / 58) + s * .85; k.beam([X, y + .92, z], [u, g(u - s * .85, w) + 1.14, w], .07, .09, '#7a664f', { ends: '' }); } }
});
// ---- forecourt: boulders, low planting, notice board ----------------------------------------------------------------------------------------------------
range(26, i => { const x = -25 + i * 2 + k.rng(), z = EDGE[0] + 1.6 + k.rng(), y = g(x, z), r = .35 + .45 * k.rng(), q = k.at(x, z, k.rng() * 3), h = r * (1 + .5 * k.rng()), n = 6;
  const c = i % 3 ? k.v('#8f8a80', .15) : k.v('#5f7a3c', .2); q.cyl(0, 0, y - 4, y + h * .55, r * 1.1, r, n, c); q.cyl(0, 0, y + h * .55, y + h, r, r * .45, n, c.map(v => v * 1.2), { cap: true }); });
{ const x = 13.5, z = EDGE[0] + 3.4, y = g(x, z), q = k.at(x, z, -.12, y); for (const s of [-1, 1]) q.box(s * 2.1 - .08, s * 2.1 + .08, -1, 2.6, -.08, .08, '#5d5348', { skip: 'b' }); q.box(-2.3, 2.3, .8, 2.5, -.05, .1, '#1f6e5c', { skip: '' });
  letters(k.b, '용화광산 선광장', { x: x - .02, y: y + 1.75, z: z + .14, h: .34, hex: '#eef0e6', depth: .02, dir: [cos(.12), sin(.12)] }); for (const v of [1.15, 1.4]) q.box(-1.8, 1.7, v, v + .06, .1, .12, '#b9cdbd', { skip: 'nbtew' }); }

const blocks = range(N, i => [X0(i), X1(i), EDGE[i + 1], EDGE[i], Y[i]]);
const entry = await finishSite(k.b, {
  id, name: '영양 구 용화광산 선광장', en: 'Former Yonghwa Mine Ore Dressing Plant, Yeongyang', gu: '영양', enGu: 'Yeongyang', lat, lon, ry, town: false, near: 1800, maxTris: 18000,
  footprint: [[-34, 24], [-28, 31], [28, 31], [30.5, 24], [16, -31], [9, -43], [-9, -43], [-16, -31]],
  coll: [...blocks, ...[-11, -.2, 10.6].map(x => ({ pts: range(10, i => [x + 4.5 * cos(i * PI / 5), 13.9 + 4.5 * sin(i * PI / 5)]), h: Y[2] + 2 })), [-13.2, 12.6, EDGE[4] - 3.4, EDGE[4] - 1.4, Y[4] + 1.7]],
  notes: `Documented (${KHS}79|0002550000000|37): built by a Japanese mining company in 1939 to dress gold, silver, copper and zinc ore of Mt. Irwol, concrete structures in terraces along the slope, site of 3,971 m2. A deterioration survey of 2012 (Journal of Conservation Science 28-3) counts 13 layers, which the model keeps. `
    + 'No outline in the map. The terraces follow the raw elevation data along its fall line. Estimated from the official photographs: widths, tunnels, three round tanks, rows of footings, ports, stains, side stairs and rubble wall. Words on the notice board are the name of the place, its look is assumed.',
});
extendSite(entry, { roofs: true });
