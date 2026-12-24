// Daejeon Expo park, its convention centres, science museum, bridge, observatory and World Cup stadium.
// Outlines and headings come from the mapped buildings, heights and spans from published figures where notes give a source.
// Run: node scripts/regional-landmarks/chungcheong/daejeon-expo.mjs [id ...]
import fs from 'node:fs';
import path from 'node:path';
import { createHeritageBuilder, addBox } from '../../lib/heritage-park-kit.mjs';
import { WALL, GLASS, LIT, rect, ellipse, outward, inset, flat, prism, parapet, windows, windowsAll, wallFrame, pane, rib, lathe, dome, tube, sheet, letters, stairs, flagpole, toWorld, farBox, finishSite } from '../../lib/modern-kit.mjs';
import { farFrom } from './far-from.mjs';

const only = process.argv.slice(2), sites = {}, gu = '대전 유성구', enGu = 'Yuseong-gu, Daejeon';
const { PI, cos, sin, min, max, abs, round, hypot } = Math;
const mix = (a, b, t) => a + (b - a) * t;
const r2 = v => +v.toFixed(3);
// Floors people can stand on (meta.plat): local outlines at a height, or a slope [y at x0 z0, x0, z0, dy/dx, dy/dz] in the local frame.
function walkable(id, ry, list) {
  const file = path.resolve(import.meta.dirname, '../bespoke', id + '.json'), e = JSON.parse(fs.readFileSync(file, 'utf8'));
  e.meta.plat = list.map(({ pts, h, slope }) => {
    const P = pts.map(([x, z]) => toWorld(x, z, ry).map(r2)); if (!slope) return { pts: P, h };
    const [y, x0, z0, sx, sz] = slope, [X, Z] = toWorld(x0, z0, ry), [a, c] = toWorld(sx, sz, ry); return { pts: P, slope: [r2(y), +c.toFixed(5), r2(-Z), +a.toFixed(5), r2(-X)] };
  });
  fs.writeFileSync(file, JSON.stringify(e, null, 1) + '\n');
}
const ring = (r, a, y) => [r * cos(a), y, r * sin(a)];

// Hanbit Tower: a broad tapering shaft of granite blocks after an old stone observatory, a wide ring round its neck and an upright
// spire in setback tiers. A strip of red glass runs up the south face in a stepped recess. The foot stands in the middle of the plaza.
sites['daejeon-hanbit-tower'] = async () => {
  const b = createHeritageBuilder({ seed: 93, emissive: [.9, .5, .52], waterOpts: { rough: .16, metal: .4 } });
  const stone = ['#c6bca3', '#bfb59c', '#cbc2ab', '#c2b89f', '#b9af97'], silver = '#c9cbc8', pale = '#dcdcd6', red = ['#74262f', '#822f38', '#692029'], F = PI / 2;
  // round plaza laid out as a sundial for the shadow of the tower: a dark ring, hour marks, light paving inside
  lathe(b, 0, 0, [[23.4, -5], [23.4, .1], [22.8, .1], [18.2, .1], [0, .1]], ['#a19c92', '#a8a298', '#5f6062', '#b9ac9b'], { sides: 48, smooth: false });
  for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * 2 * PI, u = [cos(a), sin(a)], P = (r, w) => [r * u[0] - w * u[1], .13, r * u[1] + w * u[0]]; b.pushQuad(WALL, P(14.6, -.9), P(14.6, .9), P(16.4, .9), P(16.4, -.9), '#7f766b', [0, 1, 0]); }
  // shaft: tiers of stone courses with a small ledge between them, open in front where the recess widens step by step to the top
  const Y = 44, tiers = [[0, 10.6, 10.4, 9.55, 1.75], [10.6, 20.8, 9.2, 8.4, 2.2], [20.8, 29.4, 8.1, 7.45, 2.65], [29.4, 38.4, 7.2, 6.75, 3.3]], N = 26;
  const core = y => mix(9.35, 6, min(1, y / 38.4)), gapAt = (r, w) => Math.asin(w / r);
  let k = 0;
  for (const [y0, y1, r0, r1, w] of tiers) {
    const n = round((y1 - y0) / 1.45), h = (y1 - y0) / n, r = y => mix(r0, r1, (y - y0) / (y1 - y0));
    for (let c = 0; c < n; c++, k++) {
      const a = y0 + c * h, d = gapAt(r(a), w), tone = Array.from({ length: N }, () => stone[b.rng() * stone.length | 0]), o = { sides: N, a0: F + d, a1: F + 2 * PI - d };
      lathe(b, 0, 0, [[r(a), a], [r(a + h - .11), a + h - .11], [r(a + h) - .03, a + h]], (j, i) => (j ? '#8f866f' : tone[i]), { ...o, smooth: false });
    }
    // cheeks of the recess and the ledge on top of the tier
    for (const s of [-1, 1]) { const P = (y, R, ww) => [s * ww, y, Math.sqrt(R * R - ww * ww)], q = [P(y0, r0, w), P(y0, core(y0), w), P(y1, core(y1), w), P(y1, r1, w)]; b.pushQuad(WALL, ...(s > 0 ? q.reverse() : q), '#b3a98f'); }
    const d = gapAt(r1, w); lathe(b, 0, 0, [[r1, y1], [5.6, y1]], '#aaa089', { sides: N, a0: F + d, a1: F + 2 * PI - d, smooth: false });
  }
  lathe(b, 0, 0, [[10.6, 0], [10.6, .1]], '#a19c92', { sides: 26 });
  lathe(b, 0, 0, [[core(0), 0], [core(38.4), 38.4]], '#d2cab4', { sides: 8, a0: F - .42, a1: F + .42 });
  // red glass strip with a white grid: a narrow foot, then two panes wide up to the ring
  const strip = (y0, y1, w, fr, step, col = 2) => { const n = round((y1 - y0) / step), h = (y1 - y0) / n;
    for (let i = 0; i < n; i++) { const a = y0 + i * h, c = a + h - .14; for (let j = 0; j < col; j++) { const u0 = -w + 2 * w * j / col + .05, u1 = -w + 2 * w * (j + 1) / col - .05; b.pushQuad((i * 3 + j) % 4 === 1 ? GLASS : LIT, [u0, a, fr(a) + .1], [u1, a, fr(a) + .1], [u1, c, fr(c) + .1], [u0, c, fr(c) + .1], red[(i + j) % 3]); } }
    b.pushQuad(WALL, [-w - .12, y0 - .1, fr(y0) + .06], [w + .12, y0 - .1, fr(y0) + .06], [w + .12, y1, fr(y1) + .06], [-w - .12, y1, fr(y1) + .06], '#d9b9b4'); };
  strip(5.6, 10.9, .55, core, 1.05); strip(11, 37.4, 1.02, core, 1.05);
  // doorway: a dark glazed porch between plain stone jambs
  for (const s of [-1, 1]) addBox(b, min(s * 2.1, s * 2.9), max(s * 2.1, s * 2.9), -1, 4.3, 8.6, 10.7, '#a69c84'); addBox(b, -2.9, 2.9, 4.3, 4.9, 8.6, 10.75, '#b5ab93', 0, { bottom: true });
  prism(b, rect(-2.1, 2.1, 8.4, 10.1), -1, 4.3, '#3b444a', { top: false }); for (const x of [-1.5, -.5, .5, 1.5]) b.pushQuad(LIT, [x - .44, .15, 10.14], [x + .44, .15, 10.14], [x + .44, 2.7, 10.14], [x - .44, 2.7, 10.14], '#6b7f88');
  letters(b, '한빛탑', { y: 3.15, z: 10.1, h: .72, hex: '#dcdcd6', depth: .1 });
  // neck of pale metal behind the ring
  lathe(b, 0, 0, [[5.7, 38.4], [5.7, Y + 3]], '#b8b2a2', { sides: 20 });
  // ring 32 m across: dark windows between white ribs round the outside, rose tinted metal below, silver on top
  const R = 13.6, q = 2.55, turn = [0, 1, 2, 3, 4, 5, 6, 7, 8.6, 10.3, 12, 14], T = turn.length - 1, S = 60, face = (i, m) => { const d = abs(((i + .5) / S * 2 * PI - F)); return d < m; };
  lathe(b, 0, 0, turn.map(i => { const a = -PI / 2 + i / 14 * 2 * PI; return [R + q * cos(a), Y + q * sin(a)]; }),
    (t, i) => (t >= 2 && t <= 5 ? (i % 3 === 0 || face(i, .32) ? '#cfd0cb' : '#50605f') : t < 2 || t > 9 ? (i % 6 ? '#b7a192' : '#a18c7e') : i % 6 ? '#aeb4b4' : '#969d9e'), { sides: S, bucket: (t, i) => (t >= 2 && t <= 5 && i % 3 && !face(i, .32) ? (i % 9 === 4 ? LIT : GLASS) : WALL) });
  for (const y of [Y - 1.3, Y + 1.85]) tube(b, Array.from({ length: 41 }, (_, i) => ring(R + Math.sqrt(q * q - (y - Y) ** 2) + .02, i / 20 * PI, y)), .11, silver, { sides: 3 });
  // two portholes and a white panel in the middle of its south side, two hanging fins below
  for (const s of [-1, 1]) { const z = Math.sqrt((R + 2.5) ** 2 - 2.6 ** 2) + .12, P = Array.from({ length: 14 }, (_, i) => [s * 2.6 + .95 * cos(i / 7 * PI), Y + .5 + .95 * sin(i / 7 * PI), z]); for (let i = 0; i < 14; i++) b.pushTri(GLASS, [s * 2.6, Y + .5, z], P[i], P[(i + 1) % 14], '#4a5d63');
    tube(b, [...P, P[0]], .1, '#f0f0ec', { sides: 3 }); addBox(b, min(s * 2.55, s * 3.05), max(s * 2.55, s * 3.05), 37.4, Y - 1, 5.4, 8.6, '#c4beb0', 0, { bottom: true }); }
  addBox(b, -.95, .95, Y - .9, Y + 4.2, 15.2, 16.4, '#eeeeea', 0, { bottom: true });
  // spokes and a dark service floor between neck and ring, open in places
  for (let i = 0; i < 12; i++) { const a = (i + .5) / 6 * PI; tube(b, [ring(5.4, a, Y - .7), ring(11.4, a, Y - .7)], .28, '#a9978a', { sides: 4 }); }
  for (const [r0, r1, y, h] of [[11.6, 5.6, Y + .6, '#7a6a62'], [5.6, 11.6, Y + .2, '#93857b']]) lathe(b, 0, 0, [[r0, y], [r1, y]], h, { sides: 36, smooth: false });
  // spire: four tiers and a needle, each set back a little, with their own strip of red glass on the south side
  const sp = [[Y + .6, 58.6, 4.35, 3.95], [58.6, 68.4, 3.6, 2.95], [68.4, 77.4, 2.65, 1.95], [77.4, 86.2, 1.65, .92], [86.2, 93, .62, 0]], metal = ['#c0b7a4', '#c9c0ae', '#b8af9c'];
  for (const [y0, y1, r0, r1] of sp) {
    const n = max(1, round((y1 - y0) / 1.7)), P = Array.from({ length: n + 1 }, (_, i) => [mix(r0, r1, i / n), mix(y0, y1, i / n)]); const m = r0 > 1 ? 16 : 8;
    lathe(b, 0, 0, P, (t, i) => metal[(t * 2 + (i >> 1)) % 3], { sides: m, smooth: false }); if (r1) lathe(b, 0, 0, [[r1, y1], [0, y1]], '#a79e8c', { sides: m, smooth: false });
  }
  const on = t => y => { const [y0, y1, r0, r1] = sp[t]; return mix(r0, r1, (y - y0) / (y1 - y0)) - .06; };
  strip(49.4, 58.5, .95, on(0), 1.05); strip(59, 68.2, .5, on(1), 1.05); strip(68.8, 77.2, .42, on(2), 1.05); strip(77.8, 85.8, .24, on(3), 1.05, 1);
  // a row of windows under the first setback
  for (let i = 0; i < 20; i++) { const a = (i + .5) / 20 * 2 * PI, d = .115; if (abs(a - F) < .3) continue; const P = (e, y) => ring(on(0)(y) + .12, a + e, y); b.pushQuad(i % 3 ? GLASS : LIT, P(d, 56.4), P(-d, 56.4), P(-d, 57.9), P(d, 57.9), '#475a5c'); }
  await finishSite(b, { id: 'daejeon-hanbit-tower', name: '대전 한빛탑', en: 'Daejeon Hanbit Tower', gu, enGu, lat: 36.376623, lon: 127.388066, ry: 0, night: 1.1,
    farShapes: [farBox(0, 0, 13, 13, -2, 44, '#c3b49c'), farBox(0, 0, 25, 25, 41, 6, '#aab0b2'), farBox(0, 0, 7, 7, 47, 24, '#c9c4b8'), farBox(0, 0, 3, 3, 71, 21, '#d3d2cc')],
    footprint: ellipse(0, 0, 23.6, 23.6, 16), coll: [{ pts: ellipse(0, 0, 9.9, 9.9, 12).flat(), h: 38 }],
    notes: 'Documented: 93 m high, shaped after a Silla stone observatory, base of 1,993 granite blocks, middle observation platform reached by lift (https://aroundus.com/p/8338306-hanbit-tower, https://coord.info/WM531N, https://en.wikipedia.org/wiki/Expo_%2793). Fronts compared with public photographs (https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=c1e3c24f-69c8-4d46-9b86-20b2bb8fd58e), which confirm the broad tapering stone shaft, the stepped recess with a strip of red glass, the ring with windows between white ribs and two portholes, and an upright spire in setback tiers. Position compared with satellite imagery: tip, ring and plaza centre lie on one line there, so the lean seen from above is only the slant of the view and the foot stands in the middle of the plaza, as mapped. Ring 32 m across. Estimated: level of the ring (44 m), radii and tier heights, block count shown, back of the shaft, doors, colours and night lighting. No imagery or logos.' });
  farFrom('daejeon-hanbit-tower', 230);
  walkable('daejeon-hanbit-tower', 0, [{ pts: ellipse(0, 0, 23.4, 23.4, 20), h: .1 }]);
};

// Expo Bridge: a pedestrian bridge of about 330 m over the Gapcheon, hung from one red and one blue steel arch. Local x runs south.
sites['daejeon-expo-bridge'] = async () => {
  const b = createHeritageBuilder({ seed: 33, emissive: [.8, .68, .45] });
  const E = 165, S = 50, conc = '#d6d6d0', dark = '#8b8983', steel = '#c9cdd0', red = '#c24a30', blue = '#3f87b8';
  const deck = x => mix(3.6, 5, (x + E) / (2 * E)) + 3 * (1 - (x / E) ** 2), n = 44, X = i => -E + 2 * E * i / n;
  const strip = (z0, y0, z1, y1, hex) => { // long face from (z0, y0) to (z1, y1), heights over the deck line, seen from the left of z0 to z1
    for (let i = 0; i < n; i += 2) { const a = X(i), c = X(i + 2); b.pushQuad(WALL, [a, deck(a) + y0, z0], [c, deck(c) + y0, z0], [c, deck(c) + y1, z1], [a, deck(a) + y1, z1], hex); }
  };
  // cross section: paved carriageway between two walks, edge beams and a steel box below
  strip(9, .18, 5.3, .18, '#8b7168'); strip(-5.3, .18, -9, .18, '#8b7168');
  // the former carriageway, painted in blocks of grey and sand
  { const tone = ['#a06a58', '#8f949c', '#96604f', '#a9725f', '#b08a62', '#9b6553', '#868d97', '#a06a58', '#8d5b4b']; for (let i = 0; i < n; i++) { const a = X(i), c = X(i + 1); b.pushQuad(WALL, [a, deck(a), 4.1], [c, deck(c), 4.1], [c, deck(c), -4.1], [a, deck(a), -4.1], tone[(i * 5 + (i >> 2)) % 9]); } }
  for (const [z0, z1] of [[5.3, 4.1], [-4.1, -5.3]]) strip(z0, .4, z1, .4, conc);
  strip(4.1, .4, 4.1, 0, conc); strip(-4.1, 0, -4.1, .4, conc); strip(5.3, .18, 5.3, .4, conc); strip(-5.3, .4, -5.3, .18, conc);
  strip(9, -.7, 9, .18, steel); strip(-9, .18, -9, -.7, steel);
  strip(5.5, -.9, 9, -.7, dark); strip(-9, -.7, -5.5, -.9, dark); strip(5, -2.2, 5.5, -.9, steel); strip(-5.5, -.9, -5, -2.2, steel); strip(-5, -2.2, 5, -2.2, dark);
  // white posts in groups of four on both kerbs
  for (const z of [-4.7, 4.7]) for (const c of [-92, -66, 66, 92]) for (let i = 0; i < 4; i++) { const x = c + (i - 1.5) * 2.6, y = deck(x); lathe(b, x, z, [[.3, y + .3], [.3, y + 4.6], [0, y + 4.75]], '#e4e4dd', { sides: 6 }); }
  // railings and lamps
  for (const z of [-8.85, 8.85]) {
    for (const h of [.75, 1.3]) tube(b, Array.from({ length: n / 2 + 1 }, (_, i) => [X(i * 2), deck(X(i * 2)) + h, z]), h > 1 ? .06 : .035, steel, { sides: 3 });
    for (let i = 0; i <= 100; i++) { const x = -E + 3.3 * i, y = deck(x); for (const [u, w] of [[.05, 0], [0, .05]]) b.pushQuad(WALL, [x - u, y + .18, z + w], [x + u, y + .18, z - w], [x + u, y + 1.3, z - w], [x - u, y + 1.3, z + w], '#9aa0a5'); } // two crossed blades
    for (let i = 0; i <= 10; i++) { const x = -E + 6 + 31.8 * i, y = deck(x), s = -Math.sign(z); tube(b, [[x, y, z], [x, y + 4.6, z], [x, y + 5, z + s * .9]], .07, '#7d8489', { sides: 4 }); addBox(b, x - .16, x + .16, y + 4.9, y + 5.05, z + (s > 0 ? .7 : -1.6), z + (s > 0 ? 1.6 : -.7), '#efe9d8', LIT, { bottom: true }); }
  }
  // Two arches on slanting lines. Each springs from a pad in the river outside the deck, crosses over it and lands on the other
  // side: red over the north half, blue over the south half, both leaning on pads that stand close together in the west.
  const H = 36.8, y0 = 2.5, arches = [{ p: [-49.8, -17.3], q: [17.3, 17.1], hex: red, shade: '#96302a' }, { p: [56.5, -17], q: [-9, 16.5], hex: blue, shade: '#35478f' }];
  const at = ({ p, q }, t) => [mix(p[0], q[0], t), y0 + 4 * H * t * (1 - t), mix(p[1], q[1], t)];
  arches.forEach((a, k) => {
    tube(b, Array.from({ length: 29 }, (_, i) => at(a, i / 28)), .95, a.hex, { sides: 8 });
    const dir = Math.atan2(a.q[1] - a.p[1], a.q[0] - a.p[0]);
    for (const [e, s] of [[a.p, -1], [a.q, 1]]) { // rounded pad, longer away from the arch, with a steel shoe
      const c = [e[0] + s * .6 * cos(dir), e[1] + s * .6 * sin(dir)], O = [...ellipse(2.4, 0, 2.7, 2.7, 7, -PI / 2, PI / 2), ...ellipse(-2.4, 0, 2.7, 2.7, 7, PI / 2, PI * 1.5)].map(([u, v]) => [c[0] + u * cos(dir) - v * sin(dir), c[1] + u * sin(dir) + v * cos(dir)]);
      prism(b, O, -7, 1.9, '#c9c6bf', { roofHex: '#dcdad4' });
      const B = [[-1.5, -1.3], [1.5, -1.3], [1.5, 1.3], [-1.5, 1.3]].map(([u, v]) => [e[0] + u * cos(dir) - v * sin(dir), e[1] + u * sin(dir) + v * cos(dir)]); prism(b, B, 1.9, 3.4, '#dcdad4');
    }
    // hangers fan out from the arch to both edges of the deck, 25 anchors an edge shared by the two arches
    for (let i = 0; i < 25; i++) { const x = -39.6 + 3.3 * i; if ((x > 0) !== (k === 1) && i !== 12) continue; const T = k ? mix(.2, .72, 1 - x / 39.6) : mix(.2, .72, (x + 39.6) / 39.6), o = at(a, T); for (const s of [-1, 1]) tube(b, [[x, deck(x) + .2, s * 9.9], [o[0], o[1] - .6, o[2]]], .055, '#dfe1e1', { sides: 3 }); }
  });
  for (let i = 0; i < 25; i++) { const x = -39.6 + 3.3 * i, y = deck(x); for (const s of [-1, 1]) addBox(b, x - .3, x + .3, y - .55, y + .25, min(s * 8.9, s * 10.2), max(s * 8.9, s * 10.2), steel, 0, { bottom: true }); }
  // river piers with rounded cutwaters under the springings, plain piers under the approaches, abutments at both ends
  for (const s of [-1, 1]) {
    prism(b, [...ellipse(s * S, 7, 2.2, 2.2, 7, 0, PI), ...ellipse(s * S, -7, 2.2, 2.2, 7, PI, 2 * PI)], -7, 2.7, conc);
    prism(b, rect(s * S - 3.2, s * S + 3.2, -10, 10), -7, -.2, dark);
    for (const x of [88, 127]) { for (const z of [-3.6, 3.6]) lathe(b, s * x, z, [[.9, -7], [.9, deck(s * x) - 3.2]], conc, { sides: 12 }); prism(b, rect(s * x - 1.1, s * x + 1.1, -5.4, 5.4), deck(s * x) - 3.2, deck(s * x) - 2.2, conc, { bottom: true }); }
    const y = deck(s * E); prism(b, rect(min(s * E, s * E - s * 3), max(s * E, s * E - s * 3), -9.2, 9.2), -7, y - .72, conc);
    prism(b, rect(min(s * E, s * E + s * 7), max(s * E, s * E + s * 7), -9.2, 9.2), -7, y, '#a59c8f');
    for (const z of [-9.2, 9.2]) addBox(b, s * E - .9, s * E + .9, -5, y + 2.6, z - .7, z + .7, '#b4afa5');
  }
  const pier = x => [x - 2.2, x + 2.2, -9.2, 9.2, 2.7], cols = [-127, -88, 88, 127].flatMap(x => [-3.6, 3.6].map(z => [x - .9, x + .9, z - .9, z + .9, 5]));
  await finishSite(b, { id: 'daejeon-expo-bridge', name: '대전 엑스포다리', en: 'Daejeon Expo Bridge', gu, enGu, lat: 36.37261, lon: 127.388033, ry: -PI / 2, night: 1.1, near: 2200,
    footprint: rect(-172, 172, -10, 10), coll: [pier(-50), pier(50), ...cols, ...[[-51, -17.9], [18.6, 17.8], [57.8, -17.7], [-10.4, 17.2]].map(([x, z]) => [x - 3.4, x + 3.4, z - 3.4, z + 3.4, 3.2])],
    notes: 'Documented: total length about 330 m, twin steel arches with a 100 m main span and 32 m rise, deck 18 m wide with 4.5 m walks, 100 suspender ropes (https://structurae.net/en/literature/journal-article/design-of-the-expo-bridge-daejon-korea), one red and one blue arch, footbridge (https://www.reportera.co.kr/travel/daejeon-expo-bridge-night-view-2/), position (https://aroundus.com/p/177487013-expo-bridge). Position, heading, the two arches on slanting lines with red in the north and blue in the south, their four pads, the painted deck and the row of anchors were compared with satellite imagery. Fronts compared with public photographs (https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=8c72ba7d-f361-4464-b720-b7140f94ca8f), which confirm the orange red and light blue arches, the net of white ropes, brick paving, white kerbs and groups of white posts on the kerbs. Estimated: number and place of the posts, height above water (the 32 m rise is taken from the deck), arch section, hanger layout, pier positions, deck level over the river plain, railings and lamps. The deck is walkable.' });
  walkable('daejeon-expo-bridge', -PI / 2, [{ pts: rect(-172, -E, -9, 9), h: r2(deck(-E)) }, { pts: rect(E, 172, -9, 9), h: r2(deck(E)) },
    ...Array.from({ length: 11 }, (_, i) => { const a = -E + 30 * i, c = a + 30; return { pts: rect(a, c, -9, 9), slope: [deck(a), a, 0, (deck(c) - deck(a)) / 30, 0] }; })]);
};

// World Cup stadium: stands on all four sides of a rectangular pitch, rounded at the corners. Roofs of tile shaped aluminium vaults
// cover the two long sides and turn round the corners, the two ends stay open. Front +z faces west, the pitch runs along local x.
sites['daejeon-worldcup-stadium'] = async () => {
  const b = createHeritageBuilder({ seed: 2002, emissive: [.85, .82, .7], waterOpts: { rough: .2, metal: .3 } });
  const conc = '#bab7b0', dark = '#94928d', alu = '#b9c1c5', alu2 = '#c9d0d3', white = '#dcdfe1';
  // Rounded rectangle, half sizes a (x) and c (z), corner radius r, always the same number of points: a corner of 6 steps, then a straight.
  const NC = 6, STR = [10, 9, 10, 9], CS = [[1, 1], [-1, 1], [-1, -1], [1, -1]], N = 62;
  const rr = (a, c, r) => { const K = CS.map(([sx, sz], k) => Array.from({ length: NC + 1 }, (_, i) => { const t = (k + i / NC) * PI / 2; return [sx * (a - r) + r * cos(t), sz * (c - r) + r * sin(t)]; })), P = [];
    K.forEach((q, k) => { P.push(...q); const s = q[NC], e = K[(k + 1) % 4][0]; for (let i = 1; i < STR[k]; i++) P.push([mix(s[0], e[0], i / STR[k]), mix(s[1], e[1], i / STR[k])]); }); return P; };
  const A = 107, B = 87, RO = 44, cache = new Map(), ringOf = (a, c, r) => { const k = [a, c, r].map(r2).join(); if (!cache.has(k)) cache.set(k, rr(a, c, r)); return cache.get(k); };
  const inner = f => ringOf(mix(61.5, A, f), mix(43.5, B, f), mix(4, RO, f)), outer = o => ringOf(A + o, B + o, RO + o);
  const V3 = (P, y) => i => [P[i % N][0], typeof y === 'function' ? y(i % N) : y, P[i % N][1]], end = ringOf(A, B, RO).map(p => min(1, max(0, (abs(p[1]) - 40) / 30))), top = i => mix(25, 28.5, end[i]);
  const band = (P, Q, hex, { flip = false, bucket = WALL, keep = () => true } = {}) => { for (let i = 0; i < N; i++) { if (!keep(i)) continue; const q = [P(i + 1), P(i), Q(i), Q(i + 1)]; b.pushQuad(typeof bucket === 'function' ? bucket(i) : bucket, ...(flip ? q.reverse() : q), typeof hex === 'function' ? hex(i) : hex); } };
  // the middle steps of both short sides hold the tunnels to the pitch
  const mid = i => abs((inner(0)[i][1] + inner(0)[(i + 1) % N][1]) / 2) < 2 && abs(inner(0)[i][0]) > 50, gate = i => mid(i % N);
  const O = ringOf(117, 102, 50); prism(b, inset(outward(O), 1.2), -9, -2.2, '#5d5f60', { top: false }); prism(b, O, -2.2, .12, '#d3d5d4', { bottom: true, roofHex: '#b3aea5' });
  // pitch with running strip, stripes, lines and goals
  flat(b, inner(0), .16, '#6d7470'); flat(b, rect(-60.5, 60.5, -42, 42.5), .18, '#4c7040');
  for (let i = 0; i < 14; i++) flat(b, rect(-56 + 8 * i, -48 + 8 * i, -37, 37), .2, i % 2 ? '#517a43' : '#4a713d');
  const line = (x0, x1, z0, z1) => flat(b, rect(x0, x1, z0, z1), .24, '#e8ebe6');
  for (const k of [-1, 1]) {
    line(-52.5, 52.5, k * 34 - .1, k * 34 + .1); line(k * 52.5 - .1, k * 52.5 + .1, -34, 34); line(k * 36 - .1, k * 36 + .1, -20.2, 20.2);
    for (const q of [-1, 1]) line(min(k * 36, k * 52.5), max(k * 36, k * 52.5), q * 20.2 - .1, q * 20.2 + .1);
    for (const q of [-1, 1]) tube(b, [[k * 52.6, .2, q * 3.66], [k * 52.6, 2.6, q * 3.66]], .08, '#f0f1f0', { sides: 4 });
    tube(b, [[k * 52.6, 2.6, -3.7], [k * 52.6, 2.6, 3.7]], .08, '#f0f1f0', { sides: 4 });
  }
  line(-.1, .1, -34, 34);
  for (let i = 0; i < 24; i++) { const p = r => [r * cos(i * PI / 12), .24, r * sin(i * PI / 12)], q = r => [r * cos((i + 1) * PI / 12), .24, r * sin((i + 1) * PI / 12)]; b.pushQuad(WALL, p(9.05), p(9.25), q(9.25), q(9.05), '#e8ebe6', [0, 1, 0]); }
  // two tiers of blue seats with a dark gallery between them
  const blue = ['#2b478a', '#33529a', '#3b5ba0', '#2f4c90', '#4a689f'];
  const tier = (f0, f1, y0, y1, n) => { for (let k = 0; k < n; k++) {
    const a = inner(f0 + (f1 - f0) * k / n), c = inner(f0 + (f1 - f0) * (k + 1) / n), h = j => i => mix(y0(i), y1(i), j / n), keep = i => !gate(i) || h(k + 1)(i) > 6.4;
    band(V3(a, h(k)), V3(a, h(k + 1)), '#8b9097', { flip: true, keep }); band(V3(a, h(k + 1)), V3(c, h(k + 1)), i => (i % 5 === 3 ? '#a4a6a8' : blue[(b.rng() * 5) | 0]), { flip: true, keep });
  } };
  tier(0, .42, () => 1.6, () => 9.4, 6); tier(.5, 1, () => 12.6, top, 8);
  band(V3(inner(.42), 9.4), V3(inner(.42), 10.4), '#c9cdd0', { flip: true }); band(V3(inner(.42), 10.4), V3(inner(.44), 10.4), '#c9cdd0', { flip: true }); band(V3(inner(.44), 10.4), V3(inner(.44), 9.5), '#c9cdd0', { flip: true });
  band(V3(inner(.44), 9.5), V3(inner(.56), 9.5), '#77797b', { flip: true }); band(V3(inner(.56), 9.5), V3(inner(.56), 13), '#3f4a55', { flip: true, bucket: () => (b.rng() < .5 ? LIT : GLASS) });
  band(V3(inner(.5), 12), V3(inner(.5), 13.6), '#c9cdd0', { flip: true }); band(V3(inner(.56), 12), V3(inner(.5), 12), dark);
  for (let i = 0; i < N; i++) if (gate(i)) { // tunnels to the pitch at both ends
    const p = inner(0), q = outer(0), j = (i + 1) % N, P = (r, k, y) => [r[k][0], y, r[k][1]];
    b.pushQuad(WALL, P(q, i, .13), P(p, i, .13), P(p, i, 6.4), P(q, i, 6.4), dark); b.pushQuad(WALL, P(p, j, .13), P(q, j, .13), P(q, j, 6.4), P(p, j, 6.4), dark); b.pushQuad(WALL, P(p, i, 6.4), P(p, j, 6.4), P(q, j, 6.4), P(q, i, 6.4), dark);
  }
  // open facade: a blue rim over a yellow line, the raking underside of the stand in shade, white parapets of three galleries,
  // round it a white column on every axis
  const rimY = '#5279a6';
  band(V3(outer(0), top), V3(outer(0), i => top(i) + 1.4), conc, { flip: true }); band(V3(outer(.6), i => top(i) - 2), V3(outer(.6), i => top(i) + 1.4), i => (i % 3 ? rimY : '#4c729e')); band(V3(outer(.6), i => top(i) + 1.4), V3(outer(0), i => top(i) + 1.4), '#6a8db5');
  band(V3(outer(.2), i => top(i) - 2.9), V3(outer(.2), i => top(i) - 2), '#d2a63c'); band(V3(outer(-15), 12.5), V3(outer(.2), i => top(i) - 2.9), '#77777a');
  band(V3(outer(-9), 5.4), V3(outer(-9), 16.4), i => (i % 4 === 1 ? '#48606e' : '#565b5f'), { bucket: i => (i % 4 === 1 ? LIT : WALL) });
  const open = { keep: i => !gate(i) };
  band(V3(outer(-8), -5), V3(outer(-8), 5.4), i => (i % 3 === 1 ? '#7e858a' : conc), open); band(V3(outer(-7.94), .4), V3(outer(-7.94), 3.6), '#4f6876', { bucket: LIT, keep: i => !gate(i) && i % 3 === 1 });
  for (const [y0, y1] of [[5.2, 7.2], [10.4, 12], [15.6, 16.5]]) { band(V3(outer(-.9), y0), V3(outer(-.9), y1), white); if (y0 < 15) band(V3(outer(-.9), y1), V3(outer(-9), y1), '#a7a39a'); if (y0 < 15) band(V3(outer(-9), y0), V3(outer(-.9), y0), dark); }
  for (let i = 0; i < N; i++) {
    const p = outer(0)[i], q = outer(1)[i]; let nx = q[0] - p[0], nz = q[1] - p[1]; const l = hypot(nx, nz) || 1; nx /= l; nz /= l;
    const c = (o, w) => [p[0] + nx * o - nz * w, p[1] + nz * o + nx * w], C = [c(-1.8, -.5), c(-.4, -.5), c(-.4, .5), c(-1.8, .5)]; prism(b, C, -2, top(i) - 1.9, white, { top: false });
  }
  // roofs over the long sides: twelve bays, a fixed vault at the back and a sliding one over it, white trusses between the bays that reach on to the pitch
  const HX = 55, n = 12, PW = 2 * HX / n, surf = z => mix(40.5, 33, (z - 45) / 47), bay = (w, p, q, r = .22, hex = white) => tube(b, [p, q], r, hex, { sides: w });
  for (const s of [1, -1]) {
    const vault = (x0, za, zb, up, hex) => { sheet(b, (u, v) => { const U = s > 0 ? 1 - u : u, z = mix(za, zb, v); return [x0 + .35 + (PW - .7) * U, surf(z) + up + 1.5 * sin(U * PI), s * z]; }, 6, 1, hex, { thick: .3, underHex: '#a3aaae' }); };
    for (let i = 0; i < n; i++) { const x0 = -HX + PW * i; vault(x0, 91.5, 66, 0, i % 2 ? alu : '#b2babf'); vault(x0, 80, 58.5, 1.1, i % 2 ? alu2 : '#c2cacd'); }
    for (let i = 0; i <= n; i++) { const x = -HX + PW * i, Z = [92, 80, 68, 56.5, 45.5], hi = z => surf(z) + 1 + 2.4 * sin((92 - z) / 46.5 * PI * .8);
      tube(b, Z.map(z => [x, hi(z) + .6, s * z]), .26, white, { sides: 5 }); tube(b, [[x, surf(92) - .9, s * 92], [x, surf(45.5) - .9, s * 45.5]], .3, white, { sides: 5 });
      for (let k = 0; k < 4; k++) bay(3, [x, k % 2 ? surf(Z[k]) - .9 : hi(Z[k]) + .6, s * Z[k]], [x, k % 2 ? hi(Z[k + 1]) + .6 : surf(Z[k + 1]) - .9, s * Z[k + 1]], .16);
      if (i < n) for (const d of [0, PW]) tube(b, [[x + PW / 2, 14.5, s * 86.6], [x + d, surf(92) - .7, s * 92.6]], .34, white, { sides: 4 }); }
    tube(b, [[-HX - 1, 32.4, s * 92.8], [HX + 1, 32.4, s * 92.8]], .75, '#c3c8ca', { sides: 6 });
    for (const [z, d] of [[45.5, .6], [51, .4], [45.5, -.9]]) tube(b, [[-HX, surf(z) + d, s * z], [HX, surf(z) + d, s * z]], .24, white, { sides: 5 });
    for (let i = 0; i < 2 * n; i++) bay(3, [-HX + PW * i / 2, surf(i % 2 ? 51 : 45.5) + .4, s * (i % 2 ? 51 : 45.5)], [-HX + PW * (i + 1) / 2, surf(i % 2 ? 45.5 : 51) + .4, s * (i % 2 ? 45.5 : 51)], .15);
    for (let i = 0; i < n; i++) { const x = -HX + PW * (i + .5); addBox(b, x - 1.8, x + 1.8, 37.9, 38.8, s * 45.5 - .35, s * 45.5 + .35, '#dfe6ea', LIT, { bottom: true }); }
    // corners: a smooth quarter fan of sheet metal inside, an open lattice of white tubes outside it, cut off straight at the open ends
    for (const e of [1, -1]) {
      const CX = e * (HX + 1), CZ = s * 45, Q = (rx, rz, t, y) => [CX + e * rx * cos(t), y, CZ + s * rz * sin(t)], T = k => k / 8 * PI / 2;
      sheet(b, (u, v) => { const t = (e * s > 0 ? 1 - u : u) * PI / 2; return Q(mix(33, 4, v), mix(33, 4, v), t, mix(35.5, 38, v)); }, 10, 1, u => (round(u * 10) % 2 ? '#bcc6cb' : '#c4cdd1'), { thick: .5, underHex: '#a3aaae' });
      const rg = [[34, 34, 36.4], [44, 40.5, 37.6], [55, 47.8, 32.4]];
      rg.forEach(([x, z, y], j) => tube(b, Array.from({ length: 9 }, (_, k) => Q(x, z, T(k), y)), j === 2 ? .75 : .3, j === 2 ? '#c3c8ca' : white, { sides: j === 2 ? 6 : 5 }));
      for (let k = 0; k <= 8; k++) { const p = rg.map(([x, z, y]) => Q(x, z, T(k), y)); bay(4, p[0], p[1]); bay(4, p[1], p[2]);
        if (k < 8) for (let j = 0; j < 2; j++) bay(3, k % 2 ? Q(...rg[j].slice(0, 2), T(k), rg[j][2]) : p[j + 1], k % 2 ? Q(...rg[j + 1].slice(0, 2), T(k + 1), rg[j + 1][2]) : Q(...rg[j].slice(0, 2), T(k + 1), rg[j][2]), .18);
        if (k) for (const d of [-.09, .09]) { const t = T(k) + d; tube(b, [[e * (63 + 43.6 * cos(t)), 14.5, s * (43 + 43.6 * sin(t))], p[2]], .34, white, { sides: 4 }); } }
    }
  }
  // scoreboards over the open ends with low green roofed stands beside them
  for (const e of [-1, 1]) { const x = e * 104.5, f = e > 0 ? [[x - 1.05, 6], [x - 1.05, -6]] : [[x + 1.05, -6], [x + 1.05, 6]]; addBox(b, x - 1, x + 1, 26.5, 36, -8.4, 8.4, '#9aa0a6', 0, { bottom: true }); for (const z of [-8.9, 8.4]) addBox(b, x - 1.1, x + 1.1, 26.5, 35.4, z, z + .5, rimY, 0, { bottom: true }); for (const z of [-5, 5]) addBox(b, x - .5, x + .5, 20, 26.5, z - .5, z + .5, '#6b7176'); pane(b, wallFrame(f[1], f[0]), 0, 12, 27.2, 33.3, .05, '#27333c', LIT);
    for (const s of [-1, 1]) addBox(b, x - 1.6, x + 1.4, 27.6, 28, s * 10, s * 31, '#7fae9f', 0, { bottom: true }); }
  stairs(b, 20, 51, 102, -3.6, .12, '#b5b1a8', { n: 23 });
  const face = B + .9; addBox(b, -25, 25, 14.2, 19.6, face - .8, face + 1.2, '#59636b', 0, { bottom: true });
  letters(b, '대전월드컵경기장', { y: 15.2, z: face + 1.2, h: 3.4, bucket: LIT, hex: '#eef0f0', depth: .3 });
  // collision: the stands in pieces between the points of the outline, both tunnels stay open
  const coll = [], I = inner(0), J = outer(-7.9), run = []; for (let i = 0; i <= N; i++) { if (i < N && !gate(i)) { run.push(i); if (run.length < 5) continue; } if (run.length) { const k = [...run, run.at(-1) + 1].map(v => v % N); coll.push({ pts: [...k.map(v => I[v]), ...k.map(v => J[v]).reverse()].flat().map(v => +v.toFixed(2)), h: 24 }); run.length = 0; } }
  await finishSite(b, { id: 'daejeon-worldcup-stadium', name: '대전 월드컵경기장', en: 'Daejeon World Cup Stadium', gu, enGu, lat: 36.365222, lon: 127.325076, ry: -PI / 2, night: 1.3, near: 1900, yOff: 2.9,
    footprint: O, coll,
    notes: 'Documented: roofs over the two long sides only, made of dozens of tile shaped aluminium panels about 8.4 m wide and 40 m long of which a row slides 15 m, ends uncovered, seats dark blue (https://www.khan.co.kr/article/200109111927221, https://www.seoul.co.kr/news/2001/09/06/20010906018001). Position, heading, rectangular pitch, stands on four sides with rounded corners, the extent of the roofs with twelve bays a side, their curved corners and open lattice, and the scoreboards were compared with satellite imagery. Estimated: height, section of the stands, ribs, truss depth, masts, lettering, colours, tunnels, terrace above the sloping ground and night lighting. Fronts compared with public photographs (https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=3e46fa36-80e7-455f-be13-8271ce3246da), which confirm the blue rim over a yellow line, open galleries with white parapets and columns, slanting struts to a round lattice eave and the grey back of the scoreboard. No imagery or logos.' });
  walkable('daejeon-worldcup-stadium', -PI / 2, [{ pts: O.filter((_, i) => i % 2 === 0), h: .12 }, { pts: rect(20, 51, 102, 109.4), slope: [.12, 0, 102, 0, -.5] }]);
};

// Outline with extra points along its edges, for walls that follow a curved roof.
const fine = (P, step = 5) => P.flatMap((p, i) => { const q = P[(i + 1) % P.length], n = max(1, Math.ceil(hypot(q[0] - p[0], q[1] - p[1]) / step)); return Array.from({ length: n }, (_, k) => [mix(p[0], q[0], k / n), mix(p[1], q[1], k / n)]); });
// Glazed double doors in a dark frame on the wall z, facing +z.
function doors(b, x, z, y, n = 3, w = 2) {
  const W = n * w; addBox(b, x - W / 2 - .15, x + W / 2 + .15, y, y + 2.95, z, z + .12, '#5d656b');
  for (let i = 0; i < n * 2; i++) { const u = x - W / 2 + i * w / 2; b.pushQuad(LIT, [u + .06, y + .05, z + .15], [u + w / 2 - .06, y + .05, z + .15], [u + w / 2 - .06, y + 2.75, z + .15], [u + .06, y + 2.75, z + .15], '#6f8894'); }
}
const posts = (b, z, xs, y = 0) => { for (const x of xs) lathe(b, x, z, [[.13, y - 1], [.13, y + .9], [0, y + .9]], '#8d9296', { sides: 8, smooth: false }); };

// Convention centre, first hall: an exhibition wing in the west and a taller convention wing in the east under flat white roofs with
// raised ribs, a rear strip along both, a glass lobby under a deck between them and an oval drum at the north-east corner.
sites['civic-daejeon-convention'] = async () => {
  const b = createHeritageBuilder({ seed: 107, emissive: [.8, .7, .48], waterOpts: { rough: .13, metal: .4 } });
  const metal = '#b9bfc3', light = '#ccd0d1', stone = '#b7b2a8', glass = '#46626f', frame = '#d5d9da', F = -8;
  const rear = [[-82, -2.2], [-88.9, -32.7], [44, -19.4], [44, -13], [36, -13], [36, -2.5], [1, -2.5], [-18.9, -2.6]];
  const west = [[-77.6, -2.4], [-19, -2.6], [-24.6, 55.7], [-77.7, 55.4]], east = [[1, -2.5], [36, -15.5], [62.1, -13.2], [58.8, 40.2], [.6, 40.4]];
  prism(b, [[-90, -34], [34, -24.5], [42, -41], [63, -41], [64, 58], [-80, 62]], F, .1, '#a9a59d', { roofHex: '#b3afa7' });
  // north front to the flag court: a blank wall of grey metal panels with a few tall slots, carried on round columns over a set back
  // glass ground floor, under a thin flat roof with a dark underside that runs out past the west end
  const low = [[-82, -2.2], [-87.9, -28.3], [44, -15.2], [44, -13], [36, -13], [36, -2.5], [1, -2.5], [-18.9, -2.6]], NW = [[-88.9, -32.7], [34.6, -20.3]], nf = wallFrame(NW[0], NW[1]), gf = wallFrame([-87.9, -28.3], [34.6, -16.1]);
  prism(b, low, -1, 5, '#59666c', { top: false }); prism(b, rear, 5, 12, '#b4b8ba', { bottom: true, roofHex: '#d9dad5' }); parapet(b, rear, 12, .5, light);
  prism(b, [[-92.5, -36.4], [34.6, -23.6], [34.6, -12], [-88, -25]], 12, 12.8, '#d3d6d6', { bottom: true, roofHex: '#dfe0db' }); b.pushQuad(WALL, [-92.4, 11.98, -36.3], [34.6, 11.98, -23.5], [34.6, 11.98, -20.5], [-89, 11.98, -32.8], '#4c5256');
  for (let i = 1; i < 14; i++) pane(b, nf, nf.L * i / 14 - .05, nf.L * i / 14 + .05, 5.1, 12, .03, '#8d9397'); for (const y of [7.4, 9.7]) pane(b, nf, 0, nf.L, y - .04, y + .04, .035, '#8d9397');
  for (let i = 0; i < 9; i++) pane(b, nf, 9 + i * 12, 9.6 + i * 12, 7.6, 10.4, .06, '#33414a', GLASS);
  for (let i = 0; i < 12; i++) { const u = 3 + i * 10; pane(b, gf, u, u + 9.6, .2, 4.8, .08, glass, i % 3 === 1 ? LIT : GLASS); } for (let i = 1; i < 9; i++) { const c = nf.at(nf.L * i / 9, 0, -.7); lathe(b, c[0], c[2], [[.42, -1], [.42, 5.1]], '#cfd2d2', { sides: 6 }); }
  prism(b, rect(-55.5, -48.5, -42.6, -39.4), -4, .15, '#a5a29b', { roofHex: '#7c8f5c' });
  // sculpture of interlaced red and blue rings on the lawn with a steel ball inside, two rows of flags
  { const C = [-52, 4.6, -41], P = (r, a, d, t) => [C[0] + r * cos(a) + t * .7, C[1] + r * sin(a), C[2] + d + t * cos(a)];
    [[4.5, 3.6, -.5, '#b83a34', .5], [3.75, 3.05, -.85, '#3e6cb8', -.6], [3.2, 2.7, -.35, '#b83a34', .2]].forEach(([r, q, d, hex, t]) => { for (let i = 0; i < 16; i++) { const a = i / 8 * PI, c = a + PI / 8; b.pushQuad(WALL, P(r, a, d, t), P(q, a, d, t), P(q, c, d, t), P(r, c, d, t), hex); b.pushQuad(WALL, P(q, a, d + .8, t), P(r, a, d + .8, t), P(r, c, d + .8, t), P(q, c, d + .8, t), hex); b.pushQuad(WALL, P(r, a, d + .8, t), P(r, a, d, t), P(r, c, d, t), P(r, c, d + .8, t), hex); b.pushQuad(WALL, P(q, a, d, t), P(q, a, d + .8, t), P(q, c, d + .8, t), P(q, c, d, t), hex); } });
    lathe(b, C[0], C[2], [[0, 5.2], [.6, 5.6], [.6, 6.2], [0, 6.6]], '#c3c9cc', { sides: 5, bucket: GLASS }); }
  for (let i = 0; i < 6; i++) flagpole(b, -62 - (i >> 1) * 5 - (i % 2) * 2, i % 2 ? -42 : -38.5, i % 2 ? 9 : 11, ['#c8473f', '#e8c65a', '#f1f1ee', '#3d62a8', '#4a8a5a', '#f1f1ee', '#c8473f', '#5b84c0'][i]);
  // flat white roofs with an overhanging edge and raised ribs, the exhibition wing steps down along the courtyard
  const top = '#dfe0db', rim = '#c9cccb', slab = (P, y) => { prism(b, inset(outward(P), .9), y, y + .7, rim, { bottom: true, roofHex: top }); };
  const Wm = [[-77.7, -10.4], [-34, -10.4], [-34, 55.6], [-77.7, 55.4]], Ws = [[-34, -8], [-18.5, -8], [-24.6, 55.7], [-34, 55.6]], Em = [[1, -11], [62.1, -13.2], [58.8, 40.2], [.6, 40.4]];
  prism(b, Wm, -1, 17, light, { top: false }); prism(b, Ws, -1, 15.2, light, { top: false }); prism(b, Em, -1, 20.9, light, { top: false });
  slab(Ws, 15.2); slab(Wm, 17); slab(Em, 20.9);
  for (const z of [-6.7, -2.7, 15, 28.7, 37.3, 44.2]) addBox(b, -70, -36.5, 17.7, 18.35, z - .5, z + .5, '#eceeeb');
  for (const x of [12.7, 20, 31.8, 37.6, 47.8]) addBox(b, x - .45, x + .45, 21.6, 22.2, -2.2, 30.5, '#cfd2d0');
  { const f = wallFrame([58.8, 40.2], [.6, 40.4]), nq = 20; for (let i = 0; i < nq; i++) { const u = f.L * i / nq, w = f.L * (i + 1) / nq; b.pushQuad(i % 3 ? GLASS : LIT, f.at(w, 18.4, 4.3), f.at(u, 18.4, 4.3), f.at(u, 20.8, .4), f.at(w, 20.8, .4), '#8aa0a9'); tube(b, [f.at(u, 18.44, 4.3), f.at(u, 20.84, .4)], .08, frame, { sides: 3 }); } b.pushQuad(WALL, f.at(0, 18.3, 4.3), f.at(f.L, 18.3, 4.3), f.at(f.L, 20.7, .4), f.at(0, 20.7, .4), '#aeb5b9'); rib(b, f, 0, f.L, 18.2, 18.5, 4.1, 4.4, frame); }
  // exhibition wing: tall glazing to the street behind raking struts, panels at the side
  const Fw = [[-24.6, 55.7], [-77.7, 55.4]], fw = wallFrame(...Fw);
  windows(b, ...Fw, { y0: .4, floors: 3, fh: 4.4, bay: 2.95, style: 'curtain', glass, frame, lit: .5, fin: .14, finDepth: .3 });
  windows(b, [-19, -2.6], [-24.6, 55.7], { y0: .4, floors: 3, fh: 3.9, bay: 3.2, style: 'curtain', glass, frame, lit: .5, margin: 2 });
  { const f = wallFrame([-77.7, 55.4], [-77.6, -2.4]); for (let i = 0; i < 10; i++) rib(b, f, 3 + i * 5.7, 3.35 + i * 5.7, 0, 12.6, 0, .4, metal); for (let i = 0; i < 9; i++) pane(b, f, 4 + i * 5.7, 7.7 + i * 5.7, 8.6, 11, .06, glass, i % 3 ? GLASS : LIT); }
  for (let i = 0; i < 9; i++) { const x = -76 + i * 6.3; tube(b, [[x, -1, 57.6], [x, 17, 56.2]], .2, light, { sides: 6 }); }
  // convention wing: glass to street and forecourt, a stone frame at the corners, ballroom floor behind louvres
  windows(b, [58.8, 40.2], [.6, 40.4], { y0: .4, floors: 5, fh: 4.1, bay: 2.9, style: 'curtain', glass, frame, lit: .42, margin: 2.4, fin: .14, finDepth: .3 });
  windows(b, [.6, 40.4], [1, -2.5], { y0: .4, floors: 5, fh: 4.1, bay: 2.9, style: 'curtain', glass, frame, lit: .42, margin: 2.4 });
  windows(b, [62.1, -13.2], [58.8, 40.2], { y0: .4, floors: 4, fh: 4.6, bay: 3.4, style: 'ribbon', sill: 1.3, head: .9, glass, frame, lit: .3 });
  windows(b, [36, -15.5], [62.1, -13.2], { y0: 9.5, floors: 2, fh: 4.4, bay: 3.4, style: 'ribbon', sill: 1.3, head: .9, glass, frame, lit: .3 });
  { const f = wallFrame([58.8, 40.2], [.6, 40.4]); for (let k = 0; k < 7; k++) rib(b, f, 2, 56, 12.9 + k * .5, 13.05 + k * .5, .32, .62, '#aeb5b9', { ends: false }); }
  for (let i = 0; i < 9; i++) { const x = 1.5 + i * 7.1; tube(b, [[x, -1, 44.2], [x, 18.2, 44.4]], .22, light, { sides: 6 }); }
  // glass lobby and its flat canopy on round columns
  const lob = wallFrame([1, -2.5], [-18.9, -2.6]); windows(b, [1, -2.5], [-18.9, -2.6], { y0: .4, floors: 2, fh: 5, bay: 2.5, style: 'curtain', glass, frame, lit: .7, margin: .4 });
  addBox(b, -18.4, .2, 7.2, 7.9, -2.3, 26, light, 0, { bottom: true }); for (const z of [8, 24]) for (const x of [-16.6, -1.4]) lathe(b, x, z, [[.42, -1], [.42, 7.2]], '#dadddd', { sides: 12 });
  flat(b, rect(-18.2, 0, -2.2, 25.7), 7.93, '#8f6c5d'); addBox(b, -18.2, -13.8, 7.9, 10.6, 0, 5.6, '#e6e7e4'); { const g = wallFrame([0, 25.8], [-18.2, 25.8]); pane(b, g, 0, g.L, 7.9, 9.2, 0, '#8fa6b0', GLASS); pane(b, wallFrame([-18.2, 25.7], [0, 25.7]), 0, g.L, 7.9, 9.2, 0, '#8fa6b0', GLASS); }
  for (let i = 0; i < 4; i++) addBox(b, -16 + i * 4, -13.6 + i * 4, 7.12, 7.2, 0, 24, '#e6e2d4', LIT, { bottom: true });
  doors(b, -9, -2.35, .12, 4, 2.2); doors(b, -51, 55.85, .12, 5, 2.2); doors(b, 30, 40.5, .12, 4, 2.2);
  for (const [x, z] of [[-51, 55.8], [30, 40.4]]) addBox(b, x - 8, x + 8, 3.5, 3.85, z, z + 3.4, '#8b9398', 0, { bottom: true });
  letters(b, '대전컨벤션센터', { x: 30, y: 14.3, z: 41.1, h: 2.4, bucket: LIT, hex: '#f0f1ef', depth: .3 }); addBox(b, 16.6, 43.4, 13.8, 17.1, 40.4, 41.1, '#69747b', 0, { bottom: true });
  // oval drum at the north-east corner: pale wall with a glazed band, a dark rim and a white ribbed roof inside it
  const oval = (d, n = 36) => Array.from({ length: n }, (_, i) => { const t = i / n * 2 * PI, u = (15.8 + d) * cos(t), v = (8.7 + d) * sin(t), q = -47 * PI / 180; return [48.7 + u * cos(q) - v * sin(q), -26.6 + u * sin(q) + v * cos(q)]; });
  const D = oval(0); prism(b, D, -8, 19.6, light, { top: false }); prism(b, oval(.35), 18.4, 20.2, '#565d62', { top: false, bottom: true });
  for (let i = 0; i < 36; i++) { const j = (i + 1) % 36, p = D[j], q = D[i]; if (q[1] > -17 && q[0] < 50) continue; const f = wallFrame(q, p); for (const [y, h] of [[1, 3.2], [6.4, 2.6], [11, 2.6]]) pane(b, f, .1, f.L - .1, y, y + h, .06, glass, i % 4 === 1 ? LIT : GLASS); }
  { const o = oval(.35), m = oval(-1.7); for (let i = 0; i < 36; i++) { const j = (i + 1) % 36, P = (r, k, y) => [r[k][0], y, r[k][1]]; b.pushQuad(WALL, P(o, j, 20.2), P(o, i, 20.2), P(m, i, 20.2), P(m, j, 20.2), '#4c5358'); b.pushQuad(WALL, P(m, i, 19.5), P(m, j, 19.5), P(m, j, 20.2), P(m, i, 20.2), '#4c5358'); } flat(b, m, 19.5, '#dcddd8'); for (let k = -4; k <= 4; k++) { const u = k * 3, v = 6.6 * Math.sqrt(1 - (u / 14.1) ** 2), q = -47 * PI / 180, W = w => [48.7 + u * cos(q) - w * sin(q), 19.6, -26.6 + u * sin(q) + w * cos(q)]; tube(b, [W(-v), W(v)], .1, '#a9adab', { sides: 3 }); } }
  for (const [x, z, w] of [[-60, -20, 6], [-10, -13, 5]]) addBox(b, x - w, x + w, 11.5, 13.2, z - 2, z + 2, '#c6c9c6');
  posts(b, 56, [4, 14, 24]); stairs(b, -14, 26, 59, -2.9, .1, '#bdb9b0', { n: 19 });
  await finishSite(b, { id: 'civic-daejeon-convention', name: '대전컨벤션센터', en: 'Daejeon Convention Center', gu, enGu, lat: 36.375104, lon: 127.39187, ry: 0, yOff: 2, night: 1.2,
    footprint: [[-90, -44], [-44, -44], [-42, -32.4], [34, -24.5], [42, -41], [63, -41], [64, 46], [30, 64], [-80, 63]], coll: [{ pts: low.flat(), h: 12.4 }, { pts: west.flat(), h: 17 }, { pts: east.flat(), h: 21 }, { pts: oval(0, 12).flat(), h: 20 }],
    notes: 'Two wings, rear strip and lobby gap follow the mapped outline (9,336 m2) at the published position. Documented: designed by Tomoon, exhibition halls on the first floor, two ballrooms on the second, first hall about 2,500 m2 (https://en.wikipedia.org/wiki/Daejeon_Convention_Center, https://kpinews.kr/newsView/179548367153235&dt=m). Flat white roofs with raised ribs, the step along the courtyard, the brown deck, the sloping glass edge and the oval drum were compared with satellite imagery. The north front was compared with public photographs (https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=db695d77-df11-44ce-9a26-1bdfef674ec5): grey panel wall with tall slots over a set back glass floor on round columns, thin flat roof with a dark underside, ring sculpture and rows of flags. The other sides are not photographed there. Estimated because no measured drawing was found: height, floor heights, facade division, canopy, columns, colours, sign and night lighting. No imagery or logos.' });
  walkable('civic-daejeon-convention', 0, [{ pts: [[-90, -34], [34, -24.5], [42, -41], [63, -41], [64, 58], [-80, 62]], h: .1 }, { pts: rect(-14, 26, 59, 65), slope: [.1, 0, 59, 0, -.5] }]);
};

// Convention centre, second hall: one large clear span box with solar panels on the north half of its roof, a sunken plant court in
// the south half and a glazed lobby towards the river under an open colonnade and a thin roof that sweeps up to the front, opened in 2022.
sites['daejeon-convention-center-2'] = async () => {
  const b = createHeritageBuilder({ seed: 222, emissive: [.8, .72, .52], waterOpts: { rough: .12, metal: .4 } });
  const panel = '#cdd0d0', shade = '#aeb3b5', dark = '#6b7378', glass = '#425d6b', frame = '#dfe2e2';
  const hall = [[-64.9, -66.2], [30.5, -66.1], [30.9, -50.2], [43.5, -49.6], [42.6, 6.9], [47.4, 56], [-65.2, 56]], lobby = [[-65.2, 56], [47.4, 56], [49.2, 76.5], [-67.1, 76]];
  prism(b, [[-66.5, -68], [32, -68], [32, -52], [45, -51.5], [44, 7], [52, 84], [-69, 84]], -7, .1, '#a7a49d', { roofHex: '#b5b2ab' });
  prism(b, hall, -1, 21.5, panel, { top: false });
  const north = [[-64.9, -66.2], [30.5, -66.1], [30.9, -50.2], [43.5, -49.6], [42.6, 6.9], [43.1, 12], [-65, 12]]; flat(b, outward(north), 21.5, '#dfe1df'); parapet(b, north, 21.5, 1.1, shade);
  // solar field in five blocks of tilted rows, plant screen in the west, a duct line south of the field
  for (let i = 0; i < 5; i++) { const x0 = -50.2 + i * 17, x1 = x0 + 15.9; for (let k = 0; k < 15; k++) { const z = -42.4 + k * 2.7; b.pushQuad(GLASS, [x0, 21.75, z + 2.35], [x1, 21.75, z + 2.35], [x1, 22.4, z], [x0, 22.4, z], k % 2 ? '#2c3647' : '#323d50'); b.pushQuad(WALL, [x1, 21.5, z], [x0, 21.5, z], [x0, 22.4, z], [x1, 22.4, z], '#4a525c'); } }
  addBox(b, -61, -53.6, 21.5, 23.4, -62, -21, '#b3b8b8'); for (let k = 0; k < 9; k++) addBox(b, -61.2, -53.4, 23.4, 23.7, -61 + k * 4.6, -59 + k * 4.6, '#d2d5d4');
  addBox(b, -52, 34, 21.5, 22, 2.6, 3.6, '#8c9294'); addBox(b, -52, 42, 21.5, 22.7, 11.4, 12.2, '#e6e8e6');
  // vertical folds of the metal cladding over a stone base
  const H = outward(hall);
  H.forEach((p, i) => { const q = H[(i + 1) % H.length], f = wallFrame(p, q); if (p[1] > 55 && q[1] > 55) return;
    for (let u = 1.2, k = 0; u < f.L - 1.4; u += 2.4, k++) rib(b, f, u, u + 1.2, 6.2 + (k % 4 === 1 ? 1.4 : 0), 21.4 - (k % 5 === 2 ? 1.8 : 0), 0, .38, k % 3 ? '#d9dbda' : '#bfc4c5', { under: true });
    rib(b, f, 0, f.L, 0, 5.6, 0, .16, '#8f8d87', { ends: false, under: false }); });
  // loading docks on the west side, meeting room windows on the east side
  { const f = wallFrame([-65.2, 56], [-64.9, -66.2]); for (let i = 0; i < 8; i++) { pane(b, f, 14 + i * 13, 19.4 + i * 13, .2, 5, .22, '#7c8387'); rib(b, f, 13.4 + i * 13, 20 + i * 13, 5.2, 5.5, .1, 2.4, dark); } }
  { for (const [p, q] of [[[43.5, -49.6], [42.6, 6.9]], [[42.6, 6.9], [47.4, 56]]]) { const g = wallFrame(p, q); for (let u = 2.4; u + 4.4 < g.L; u += 4.8) { pane(b, g, u, u + 4.2, 15.6, 18.6, .43, glass, b.rng() < .4 ? LIT : GLASS); pane(b, g, u, u + 4.2, .6, 4.6, .2, glass, b.rng() < .5 ? LIT : GLASS); } rib(b, g, 2, g.L - 2, 15.1, 15.5, 0, .7, frame); rib(b, g, 2, g.L - 2, 18.7, 19.1, 0, .7, frame); } }
  // river front: a beige plinth, a wide wall of teal glass between grey piers, on top of it an open colonnade before the roof court.
  // A thin roof covers all this. It lies flat at the back and sweeps up to the front edge, best seen from the bridge in the west
  const Yr = z => 21.9 + 4 * (t => t * t * (3 - 2 * t))(min(1, max(0, (z - 14) / 66))), xw = z => mix(-66.2, -69.4, (z - 12) / 74), xe = z => (z < 56 ? mix(43.4, 48, (z - 12) / 44) : mix(48, 54.2, (z - 56) / 30)), ZF = 84.5, FL = 18.6, beige = '#c8b89f', top = '#aebbc2', soffit = '#e6e2d8';
  prism(b, lobby, -1, FL, panel, { top: false });
  { const f = wallFrame([49.2, 76.5], [-67.1, 76]), L = f.L; rib(b, f, 0, L, 0, 4.5, 0, .35, beige, { under: false }); rib(b, f, 0, L, 4.5, 5, 0, .9, '#eceae4'); for (const [u0, u1] of [[0, 4.4], [L - 4.4, L]]) rib(b, f, u0, u1, 5, 17.5, 0, .5, '#9aa1a6'); rib(b, f, -.6, L + .6, 17.5, FL, 0, 1.3, '#dcd8ce');
    const n = 28, w = (L - 8.8) / n, tone = ['#4f9c9e', '#5aa8a8', '#468f94', '#62b0ae']; for (let i = 0; i < n; i++) for (const [y0, y1] of [[5, 7.6], [7.6, 12.6], [12.6, 17.5]]) pane(b, f, 4.4 + i * w, 4.4 + (i + 1) * w, y0, y1, .1, y0 < 6 ? '#2f5a62' : tone[(i * 3 + (y0 | 0)) % 4], (i + (y0 | 0)) % 5 === 1 ? LIT : GLASS);
    for (let i = 1; i < n; i++) pane(b, f, 4.4 + i * w - .05, 4.4 + i * w + .05, 5, 17.5, .16, '#cfe0df'); for (let k = 1; k < 7; k++) pane(b, f, 4.4, L - 4.4, 5 + k * 1.79 - .05, 5 + k * 1.79 + .05, .15, '#8fb9b8'); }
  // short sides of the lobby: pale panels with a tall strip of dark green glass
  for (const [p, q, s] of [[[47.4, 56], [49.2, 76.5], 0], [[-67.1, 76], [-65.2, 56], 1]]) { const f = wallFrame(p, q), u = s ? 3.6 : f.L - 9.6; pane(b, f, u, u + 6, 5, 17.5, .1, '#2f5a50', GLASS); rib(b, f, 0, f.L, 0, 4.5, 0, .3, beige, { ends: false, under: false }); for (let v = s ? 10.4 : .6; v < (s ? 19 : f.L - 10.4); v += 2.2) rib(b, f, v, v + 1.1, 5, 17.5, 0, .3, '#d9dbda', { under: false }); }
  { // roof as four strips round the court, thin, pale underneath, side walls that follow its sweep
    const strip = (x0, x1, z0, z1, n) => sheet(b, (u, v) => { const z = mix(z0, z1, v); return [mix(x0(z), x1(z), u), Yr(z), z]; }, 1, n, top, { thick: .8, underHex: soffit }), hx0 = -52.5, hx1 = 21.5, hz0 = 14.6, hz1 = 68;
    strip(xw, () => hx0, hz0, hz1, 8); strip(() => hx1, xe, hz0, hz1, 8); strip(xw, xe, hz1, ZF, 4); strip(xw, xe, 12, hz0, 1);
    for (let i = 0; i < 9; i++) { const a = mix(12, 76, i / 9), c = mix(12, 76, (i + 1) / 9), W = z => mix(-65.2, -67.1, max(0, (z - 56) / 20)), E = z => (z < 56 ? mix(43.1, 47.4, (z - 12) / 44) : mix(47.4, 49.2, (z - 56) / 20)), lo = z => (z < 56 ? 21.3 : FL);
      if (c > 64) continue; b.pushQuad(WALL, [W(a), min(lo(a), lo(c)), a], [W(c), min(lo(a), lo(c)), c], [W(c), Yr(c) - .5, c], [W(a), Yr(a) - .5, a], panel); b.pushQuad(WALL, [E(c), min(lo(a), lo(c)), c], [E(a), min(lo(a), lo(c)), a], [E(a), Yr(a) - .5, a], [E(c), Yr(c) - .5, c], panel); }
    for (let i = 0; i < 6; i++) { const a = mix(hz0, 62, i / 6), c = mix(hz0, 62, (i + 1) / 6); b.pushQuad(WALL, [hx0, FL, c], [hx0, FL, a], [hx0, Yr(a) - .5, a], [hx0, Yr(c) - .5, c], '#d4d8d8'); b.pushQuad(WALL, [hx1, FL, a], [hx1, FL, c], [hx1, Yr(c) - .5, c], [hx1, Yr(a) - .5, a], '#d4d8d8'); }
    b.pushQuad(WALL, [hx0, FL, hz0], [hx1, FL, hz0], [hx1, Yr(hz0) - .5, hz0], [hx0, Yr(hz0) - .5, hz0], '#d4d8d8');
    // court floor with planters, low plant and decks, running out into the colonnade
    flat(b, rect(hx0, hx1, hz0, 62), FL, '#75635a'); flat(b, [[-66.4, 62], [48, 62], [49.2, 77.4], [-67.1, 77]], FL + .01, '#a79c8e');
    for (const [x0, x1, z0, z1, h] of [[-38, -8, 20, 21.4, 1], [-42, 21.4, 25.5, 28, 1.4], [-34, -2, 32, 38.5, 1.8], [-26, -4, 40, 46, 1.6], [-22, 14, 48, 50, 1.2], [-52, 21, 53.5, 55, 1.4]]) addBox(b, x0, x1, FL, FL + h, z0, z1, '#b9bcbc');
    flat(b, rect(-2, 9, 35, 41), FL + .06, '#a5643f'); flat(b, rect(-36, -26, 40, 45), FL + .06, '#8d7b43'); addBox(b, 14, 18.4, FL, 21.2, 17, 21, '#d9dad2');
    for (let i = 0; i < 9; i++) { const x = mix(-63.5, 45.5, i / 8); lathe(b, x, 75.2, [[.55, FL], [.55, Yr(75.2) - .7]], '#eeece6', { sides: 10 }); if (i < 8) addBox(b, x + 6.2, x + 7.8, FL, Yr(66) - .7, 65.3, 66.7, beige, 0, { top: false }); }
    const g = wallFrame([49, 77.3], [-67, 76.9]); for (const h of [.55, 1.15]) pane(b, g, 0, g.L, FL + h - .06, FL + h + .06, 0, '#d5d9da'); b.pushQuad(GLASS, g.at(0, FL, -.05), g.at(g.L, FL, -.05), g.at(g.L, FL + 1.1, -.05), g.at(0, FL + 1.1, -.05), '#7f9da3'); pane(b, g, 0, g.L, FL, FL + 1.1, -.04, '#7f9da3', GLASS);
    for (let i = 0; i < 12; i++) { const x = -58 + i * 9.6, y = z => Yr(z) - .87; b.pushQuad(LIT, [x, y(71), 71], [x + 4, y(71), 71], [x + 4, y(71.6), 71.6], [x, y(71.6), 71.6], '#efe9da'); }
  }
  addBox(b, -22, 14, 5.5, 6, 76, 81.5, '#e4e5e4', 0, { bottom: true }); for (const x of [-14, -4, 6]) doors(b, x, 76.75, .12, 3, 2.1);
  { // the kit has no digits, so the 2 is drawn here between two lines of letters
    const h = 1.9, O = { y: 6.25, z: 81.1, h, bucket: LIT, hex: '#f3f3f0', depth: .3 }, W = 14.15 * h, x0 = -4 - W / 2, left = 9.73 * h, two = left + .16 * h, right = 3.32 * h;
    letters(b, '대전컨벤션센터 제', { ...O, x: x0 + left / 2 }); letters(b, '전시장', { ...O, x: x0 + two + .78 * h + .16 * h + right / 2 });
    const S = [[.05, .8], [.25, 1], [.65, 1], [.85, .78], [.8, .55], [.05, .06], [.9, .06]].map(([u, v]) => [x0 + two + u * .7 * h, 6.25 + .11 + v * (h - .22), 81.25]); tube(b, S, .11, '#f3f3f0', { bucket: LIT, sides: 4 });
  } tube(b, [[-18, 6.2, 81.05], [10, 6.2, 81.05]], .1, dark, { sides: 4 });
  // stairs over the full entrance width
  stairs(b, -30, 22, 84, -3.6, .1, '#b7b3aa', { n: 23 });
  for (let i = 0; i < 5; i++) flagpole(b, 28 + i * 3.6, 82.6, 12, ['#f4f4f2', '#d9e2f0', '#f1e4c6', '#cfe3d3', '#f4f4f2'][i]);
  await finishSite(b, { id: 'daejeon-convention-center-2', near: 1200, name: '대전컨벤션센터 제2전시장', en: 'Daejeon Convention Center Exhibition Hall 2', gu, enGu, lat: 36.375329, lon: 127.389482, ry: 0, yOff: .6, night: 1.2,
    footprint: [[-70, -69], [33, -69], [33, -53], [46, -53], [45, 7], [51, 60], [53, 85], [-70, 85]], coll: [{ pts: hall.flat(), h: 22 }, { pts: lobby.flat(), h: 18.6 }],
    notes: 'On the mapped outline (16,239 m2) west of the first hall. Documented: opened 2022 on the former trade exhibition hall site, 2 basement and 3 upper floors, 49,754 m2 floor area, 10,151 m2 exhibition hall on the first floor for 8,000 people, meeting rooms on the third floor (https://kpinews.kr/newsView/179548367153235&dt=m, https://en.wikipedia.org/wiki/Daejeon_Convention_Center). Roof edges, the five solar blocks, the blue grey south roof and its sunken court were compared with satellite imagery. The river front was compared with a public photograph taken from Expo Bridge (https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=8c72ba7d-f361-4464-b720-b7140f94ca8f), which confirms the teal glass wall on a beige base, the open colonnade above it, pale side walls with a strip of green glass and the thin roof that sweeps up to the front. Estimated: height, number of columns, other sides, what stands in the court, entrance, docks, stairs, colours, sign and night lighting. No imagery or logos.' });
  walkable('daejeon-convention-center-2', 0, [{ pts: [[-66.5, -68], [32, -68], [32, -52], [45, -51.5], [44, 7], [52, 84], [-69, 84]], h: .1 }, { pts: rect(-30, 22, 84, 91.4), slope: [.1, 0, 84, 0, -.5] }]);
};

// National Science Museum: the square exhibition hall with a garden roof, sixteen round turrets and a broad pale skylight vault, the
// white planetarium dome in the north and long barrel vaulted halls on both sides. The front faces the central square in the east.
sites['daejeon-national-science-museum'] = async () => {
  const b = createHeritageBuilder({ seed: 1990, emissive: [.8, .68, .44], waterOpts: { rough: .15, metal: .35 } });
  const stone = '#c4b9a7', stone2 = '#b3a795', trim = '#ddd8cc', glass = '#47606c', frame = '#cfd1ce', roofC = '#8f938f';
  const hall = rect(-36.5, 36.5, -33.5, 33.5), CX = 68.5, CZ = 3.2;
  prism(b, rect(-37.5, 37.5, -34.5, 43), -7, .1, '#a8a196', { roofHex: '#b9b2a6' });
  prism(b, hall, -1, 13.6, stone, { roofHex: roofC }); parapet(b, hall, 13.6, 1.4, trim, { t: .6 });
  // stone panels: pilasters, plinth and string courses, tall windows below, a band above
  outward(hall).forEach((p, i, Q) => {
    const q = Q[(i + 1) % 4], f = wallFrame(p, q), n = round(f.L / 6.1), w = f.L / n;
    rib(b, f, 0, f.L, 0, 1.1, 0, .3, stone2, { ends: false, under: false }); rib(b, f, 0, f.L, 6.7, 7.3, 0, .3, trim, { ends: false });
    for (let k = 0; k <= n; k++) { const u = min(f.L, max(0, k * w)); rib(b, f, max(0, u - .55), min(f.L, u + .55), 1.1, 13.6, 0, .5, stone2, { under: false }); }
    const front = p[1] > 0 && q[1] > 0;
    for (let k = 0; k < n; k++) { const mid = front && abs((k + .5) * w - f.L / 2) < 11; if (mid) continue;
      pane(b, f, k * w + 1.2, k * w + w - 1.2, 2, 5.9, .06, glass, b.rng() < .4 ? LIT : GLASS); rib(b, f, k * w + w / 2 - .06, k * w + w / 2 + .06, 2, 5.9, .06, .16, frame, { under: false }); rib(b, f, k * w + 1, k * w + w - 1, 1.75, 2, 0, .22, trim, { under: false });
      pane(b, f, k * w + 1.2, k * w + w - 1.2, 8.6, 11.6, .06, glass, b.rng() < .3 ? LIT : GLASS); for (const t of [1 / 3, 2 / 3]) rib(b, f, mix(k * w + 1.2, k * w + w - 1.2, t) - .06, mix(k * w + 1.2, k * w + w - 1.2, t) + .06, 8.6, 11.6, .06, .16, frame, { under: false }); }
  });
  // round turrets: four round every corner court of the roof, the outermost stand on the building corners down to the ground
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const [x, z, y] of [[35, 32, -2], [18.4, 32, 1], [35, 16.4, 1], [18.4, 16.4, 13.6]]) {
    lathe(b, sx * x, sz * z, [[2.5, y], [2.5, 16.4], [2.75, 16.9], [0, 17.5]], [stone, trim, '#d6d6d2'], { sides: 12, smooth: false });
  }
  // garden roof: lawns, a pool court and paved decks between the turrets
  const bed = (x0, x1, z0, z1, hex, y = 13.7) => flat(b, rect(x0, x1, z0, z1), y, hex);
  bed(19, 35.8, -32.8, -16.8, '#5f9a63'); bed(19, 35.8, 16.8, 32.8, '#24616a'); bed(-35.8, -19, -32.8, -16.8, '#4a8c72'); bed(-35.8, -19, 16.8, 32.8, '#98a05e');
  bed(19, 35.8, -16, 16, '#c6c4be'); bed(-35.8, -19, -16, 16, '#5a9a57'); bed(-18.6, 18.6, 18.4, 32.8, '#b3b4b2'); bed(-18.6, 18.6, -32.8, -18.4, '#737b5c');
  for (const [x, z, r] of [[-26, -8, 2], [-25, 8, 2.4], [-30, 2, 1.4], [-6, -27, 2.1], [7, -26, 1.7]]) lathe(b, x, z, [[r * .7, 13.7], [r, 13.8 + r * .5], [r * .7, 13.8 + r * 1.1], [0, 13.8 + r * 1.35]], ['#4b5f38', '#566b40', '#5f7547'], { sides: 9 });
  // skylight: a broad low vault with its ridge along x and a smaller hipped bay at each end, white panels in a fine grid
  const sky = ['#cddde7', '#c2d5e1', '#d6e3ea'], P2 = (x, t) => [x, 14.7 + 4.6 * (1 - t * t), t * 18];
  prism(b, rect(-15.6, 15.6, -18.2, 18.2), 13.6, 14.7, trim, { top: false });
  for (let i = 0; i < 8; i++) for (let j = 0; j < 12; j++) { const x = -15.6 + 3.9 * i, t = -1 + j / 6, T = t + 1 / 6; b.pushQuad(LIT, P2(x, T), P2(x + 3.9, T), P2(x + 3.9, t), P2(x, t), sky[(i * 2 + j) % 3]); }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 12; j++) { const t = -1 + j / 6, T = t + 1 / 6, x = s * 15.6, q = [[x, 14.7, t * 18], [x, 14.7, T * 18], P2(x, T), P2(x, t)]; b.pushQuad(WALL, ...(s < 0 ? q : q.reverse()), '#aebfca'); }
    const f = (u, v) => { const t = mix(-1, 1, s > 0 ? 1 - u : u), w = mix(13.6, 9.5, v); return [s * mix(20.4, 14.4, v), 14.4 + 3 * v * (1 - .55 * t * t), t * w]; }; for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) b.pushQuad(LIT, f(i / 9, j / 2), f((i + 1) / 9, j / 2), f((i + 1) / 9, (j + 1) / 2), f(i / 9, (j + 1) / 2), sky[(i + j) % 3]);
    for (const q of [-1, 1]) { const T = [[s * 20.4, 14.4, q * 13.6], [s * 14.4, 14.4, q * 13.6], [s * 14.4, 15.75, q * 9.5]]; b.pushTri(WALL, ...(s * q > 0 ? [T[0], T[2], T[1]].reverse() : [T[0], T[2], T[1]]), '#aebfca'); }
    prism(b, rect(min(s * 15.6, s * 20.5), max(s * 15.6, s * 20.5), -13.7, 13.7), 13.6, 14.4, trim, { top: false });
  }
  tube(b, [[-15.6, 19.36, 0], [15.6, 19.36, 0]], .16, '#8d9ba5', { sides: 4 }); for (let i = 0; i <= 8; i += 2) tube(b, Array.from({ length: 9 }, (_, k) => { const p = P2(-15.6 + 3.9 * i, -1 + k / 4); return [p[0], p[1] + .04, p[2]]; }), .07, '#e3e9ec', { sides: 3 });
  // entrance portal: four square piers, a deep beam with the name, glass behind, broad steps
  for (const x of [-11, -4.2, 4.2, 11]) addBox(b, x - .7, x + .7, -2, 10.2, 36.6, 38, stone2);
  addBox(b, -13, 13, 10.2, 13.2, 33.4, 38.4, trim, 0, { bottom: true }); addBox(b, -13.3, 13.3, 13.2, 13.55, 33.2, 38.7, stone2, 0, { bottom: true });
  windows(b, [10.4, 34], [-10.4, 34], { y0: .3, floors: 2, fh: 4.9, bay: 2.6, style: 'curtain', glass, frame, lit: .7, margin: .3 }); doors(b, 0, 34.1, .12, 5, 2.1);
  letters(b, '국립중앙과학관', { y: 10.8, z: 38.4, h: 1.9, bucket: LIT, hex: '#5f6a70', depth: .22 });
  stairs(b, -20, 20, 43, -2.6, .1, '#b9b3a8', { n: 17 }); for (const x of [-21.4, 20]) addBox(b, x, x + 1.4, -5, .9, 43, 47.6, stone2);
  // planetarium: stone drum with a glazed ring, white panelled dome of 23 m, low link to the hall
  lathe(b, CX, CZ, [[14.6, -7], [14.6, .1], [14, .1], [14, 6.2], [14.5, 6.2], [14.5, 7], [12.6, 7], [12.6, 8.6], [11.9, 8.6]], ['#a8a196', '#a8a196', stone, trim, trim, roofC, stone2, trim], { sides: 40, smooth: false });
  lathe(b, CX, CZ, [[14.06, 1.4], [14.06, 5]], glass, { sides: 40, smooth: false, bucket: (k, i) => (i % 3 ? GLASS : LIT) });
  for (let i = 0; i < 20; i++) { const a = i / 20 * 2 * PI, u = [cos(a), sin(a)]; tube(b, [[CX + 14.25 * u[0], .1, CZ + 14.25 * u[1]], [CX + 14.25 * u[0], 6.2, CZ + 14.25 * u[1]]], .3, trim, { sides: 6 }); }
  lathe(b, CX, CZ, dome(14.9, 12.6, 5.6, 7), (k, i) => ((i + k) % 2 ? '#dfe2e2' : '#e8eae9'), { sides: 30 });
  for (let i = 0; i < 10; i++) tube(b, dome(14.96, 12.66, 5.6, 7).map(([r, y]) => [CX + r * cos(i / 5 * PI), y, CZ + r * sin(i / 5 * PI)]), .07, '#b7bcbd', { sides: 3 });
  // long halls under barrel vaults of beige sheet metal: a small one in the north, a large one in the south
  for (const [x0, x1, z0, z1, h, rise, rail] of [[41.2, 50, -31.6, 7.5, 3.4, 3.3, false], [-59.4, -40.8, -36, 31.4, 4.2, 7, true]]) {
    const V = rect(x0, x1, z0, z1), W = x1 - x0, X = u => mix(x0, x1, .5 - .5 * cos(u * PI)), Y = u => h + rise * sin(u * PI), L = round((z1 - z0) / 4), tan = rail ? ['#aca596', '#a39c8e'] : ['#e2dccd', '#d8d2c3'];
    prism(b, V, -7, h, stone2, { top: false });
    for (let k = 0; k < L; k++) sheet(b, (u, v) => [X(u), Y(u), mix(z0, z1, (k + v) / L)], rail ? 10 : 8, 1, rail && k === 4 ? '#d9d4c6' : tan[k % 2]);
    for (const [z, s] of [[z0, -1], [z1, 1]]) for (let i = 0; i < 10; i++) { const u = i / 10, t = u + .1, q = [[X(u), h, z], [X(t), h, z], [X(t), Y(t), z], [X(u), Y(u), z]]; b.pushQuad(rail && i > 1 && i < 8 ? (i % 2 ? LIT : GLASS) : WALL, ...(s > 0 ? q : q.reverse()), rail && i > 1 && i < 8 ? glass : stone); }
    const o = { y0: 0, floors: 1, fh: h, bay: 3.4, sill: 1.1, head: .7, glass, frame, lit: .4 }; windows(b, [x1, z1], [x1, z0], o); windows(b, [x0, z0], [x0, z1], o); windows(b, [x1, z0], [x0, z0], o);
    if (rail) windows(b, [x0, z1], [x1, z1], { ...o, style: 'curtain', bay: 2.6, lit: .6 }); else windows(b, [x0, z1], [x1, z1], o);
    for (const x of [x0, x1]) addBox(b, x - .25, x + .25, h - .25, h + .15, z0, z1, trim, 0, { bottom: true });
  }
  prism(b, rect(36, 41.4, -23.8, -18.6), -7, 5, stone, { roofHex: '#d8d2c3' }); prism(b, rect(-41, -36, -6, 6), -7, 4.4, stone, { roofHex: roofC });
  // white glass pavilion before the south corner of the front
  for (const P of [rect(-33, -24.4, 36.6, 48.6), rect(-40, -33, 34.5, 42.5)]) { prism(b, P, -5, 4.2, '#5b7480', { top: false }); windowsAll(b, P, { y0: .1, floors: 1, fh: 4.1, bay: 2.2, style: 'curtain', glass, frame, lit: .6, margin: .2 }); prism(b, P.map(([x, z]) => [x + (x === -33 ? 0 : x < -33 ? -.4 : .4), z]), 4.2, 4.7, '#eceeec', { bottom: true }); }
  prism(b, rect(36, 56.5, -1.5, 7.5), -7, 4.8, stone, { roofHex: roofC }); parapet(b, rect(36, 56, -1.5, 7.5), 4.8, .5, trim); windows(b, [55.5, 7.5], [36.6, 7.5], { y0: 0, floors: 1, fh: 4.6, bay: 2.6, style: 'curtain', glass, frame, lit: .5 });
  letters(b, '천체관', { x: CX, y: 7.3, z: CZ + 13.2, h: 1.2, bucket: LIT, hex: '#5f6a70', depth: .2 });
  addBox(b, CX - 3.6, CX + 3.6, 3.5, 3.9, CZ + 13, CZ + 18, trim, 0, { bottom: true }); for (const x of [-3, 3]) lathe(b, CX + x, CZ + 17.2, [[.22, -6], [.22, 3.5]], frame, { sides: 8 }); doors(b, CX, CZ + 14.1, .12, 2, 2); prism(b, rect(CX - 4, CX + 4, CZ + 10, CZ + 18), -7, .1, '#a8a196'); stairs(b, CX - 4, CX + 4, CZ + 18, -3.2, .1, '#b9b3a8', { n: 20 });
  for (let i = 0; i < 3; i++) flagpole(b, -32 + i * 3, 40, 11, ['#f4f4f2', '#dbe4ef', '#d2e3d5'][i]);
  await finishSite(b, { id: 'daejeon-national-science-museum', name: '국립중앙과학관', en: 'National Science Museum, Daejeon', gu, enGu, lat: 36.376271, lon: 127.375281, ry: 1.3994, yOff: 1.8, night: 1.2,
    footprint: [[-61, -38], [51, -36], [52, -9], [66, -13], [77, -12], [85.5, -4], [86, 7], [80, 17], [74, 24], [62, 24], [55, 15], [39, 15], [39, 44], [-23, 50], [-41, 50], [-42, 33], [-61, 33]],
    coll: [[-36.5, 36.5, -33.5, 33.5, 14.8], { pts: ellipse(CX, CZ, 14.2, 14.2, 12).flat(), h: 18 }, [36, 56, -1.5, 7.5, 5], [41.2, 50, -31.6, 7.5, 6], [-59.4, -40.8, -36, 31.4, 10], [36, 41.4, -23.8, -18.6, 5], [-41, -36, -6, 6, 4.4], [-33, -24.4, 36.6, 48.6, 4.7], [-40, -33, 34.5, 42.5, 4.7], ...[-11, -4.2, 4.2, 11].map(x => [x - .7, x + .7, 36.6, 38, 10])],
    notes: 'Hall (73 x 67 m), narrow link wing and round planetarium stand on three mapped outlines of the campus. Documented: moved here in 1990, permanent exhibition of 8,550 m2, planetarium with a 23 m dome (https://encykorea.aks.ac.kr/Article/E0006246). The garden roof with its round turrets, the white skylight vault, the outer width of the white dome (about 30 m), the barrel vaulted halls north and south and the pavilion were compared with satellite imagery. Estimated because no facade description was found: heights, two storey division, stone cladding, windows, portal, links, colours, signs and night lighting. The other campus buildings stay as mapped. No imagery or logos.' });
  walkable('daejeon-national-science-museum', 1.3994, [{ pts: rect(-37.5, 37.5, -34.5, 43), h: .1 }, { pts: rect(-20, 20, 43, 48.4), slope: [.1, 0, 43, 0, -.5] }, { pts: rect(CX - 4, CX + 4, CZ + 10, CZ + 18), h: .1 }, { pts: rect(CX - 4, CX + 4, CZ + 18, CZ + 24.4), slope: [.1, 0, CZ + 18, 0, -.5] }]);
};

// Daejeon Citizen Observatory: a silver planetarium dome in the north and a ribbed telescope dome in the south, between them a grey
// panelled building whose east front carries, from left to right, a sign wing, an open steel stair, a white rocket and a round glazed room.
sites['astro-daejeon-citizen'] = async () => {
  const b = createHeritageBuilder({ seed: 51, emissive: [.8, .66, .42], waterOpts: { rough: .15, metal: .35 } });
  const wall = '#cbcecd', joint = '#a4a9aa', band2 = '#a9aeb0', glass = '#45606e', teal = '#7db9b3', frame = '#d9dcdc', green = '#4f7f68', navy = '#263a4e', steel = '#6d757a', F = -12;
  const court = [[-22.5, -10.5], [-7, -10.5], [-7.5, -19], [-3, -23.4], [4, -23.4], [8.5, -18.5], [15.4, -5], [23.3, 3.8], [24.8, 12.6], [8.5, 16.2], [-5, 16.2], [-9.6, 8], [-22.5, 1]];
  prism(b, court, F, .1, '#99958b', { roofHex: '#b9b2a6' });
  // body: two tall storeys, the observing room under a metal roof on top of the north half, the green roof deck on the south half
  const N1 = rect(-9, 3.2, -7.4, -1), S1 = rect(-8.6, 3.8, -1, 6), all = rect(-9, 3.8, -7.4, 6);
  prism(b, all, -1, 10, wall, { roofHex: green }); parapet(b, S1, 10, .9, frame, { t: .25 });
  prism(b, N1, 10, 12.6, wall, { top: false }); sheet(b, (u, v) => [mix(-9.4, 4.4, u), 12.6 + .9 * sin(v * PI), mix(-7.8, -.6, v)], 1, 8, '#aeb6ba', { thick: .15, underHex: band2 });
  for (const [x, s] of [[-9, -1], [3.2, 1]]) for (let i = 0; i < 6; i++) { const z = v => mix(-7.4, -1, v), q = [[x, 12.6, z(i / 6)], [x, 12.6, z((i + 1) / 6)], [x, 12.55 + .85 * sin((i + 1) / 6 * PI), z((i + 1) / 6)], [x, 12.55 + .85 * sin(i / 6 * PI), z(i / 6)]]; b.pushQuad(WALL, ...(s < 0 ? q : q.reverse()), band2); }
  windowsAll(b, all, { y0: 0, floors: 2, fh: 5, bay: 3.2, style: 'punched', sill: 1.3, head: 1.1, gap: 1, glass, frame, lit: .4 }); windows(b, [3.2, -1], [3.2, -7.4], { y0: 10, floors: 1, fh: 2.5, bay: 2, sill: .8, head: .5, glass, frame });
  // planetarium: a plain metal drum with a silver panelled dome, joined by a narrow green roofed link
  const Z1 = -16, Z2 = 9.9; prism(b, rect(-3, 3, -12.5, -7.4), -1, 4.4, wall, { roofHex: green }); windows(b, [3, -7.4], [3, -11.2], { y0: 0, floors: 1, fh: 4, bay: 1.9, sill: .9, glass, frame, lit: .5 });
  lathe(b, 0, Z1, [[5.7, -1], [5.7, 1.7], [5.7, 3.4], [5.7, 5], [5.4, 5.1]], (k, i) => ((k + (i >> 2)) % 2 ? '#a7acab' : '#b0b4b3'), { sides: 32, smooth: false });
  lathe(b, 0, Z1, dome(5.4, 5.1, 5, 7), (k, i) => ((k + (i >> 1)) % 2 ? '#aeb8be' : '#bcc5ca'), { sides: 32 });
  // telescope dome of ribbed bright metal, its slit closed, on a drum with small square windows
  lathe(b, 0, Z2, [[5.2, -1], [5.2, 10.4], [5.1, 10.4], [5.1, 12.8], [5.35, 12.8], [5.35, 13.1], [4.9, 13.1]], [wall, wall, wall, frame, frame, frame], { sides: 32, smooth: false });
  lathe(b, 0, Z2, dome(4.9, 4.6, 13.1, 7), (k, i) => (i % 2 ? '#b3bac0' : '#8f979f'), { sides: 36, smooth: false });
  { const w = .8, P = (e, u, r) => [r * cos(e), 13.1 + (r - .3) * sin(e), Z2 + u * w]; for (let i = 0; i < 8; i++) { const e = .06 + i * .18, f = e + .18; b.pushQuad(WALL, P(e, 1, 5.05), P(e, -1, 5.05), P(f, -1, 5.05), P(f, 1, 5.05), '#a4abb1'); } for (const s of [-1, 1]) tube(b, Array.from({ length: 9 }, (_, i) => P(.06 + i * .18, s, 5.06)), .09, '#c4c9cd', { sides: 4 }); }
  for (let i = 0; i < 8; i++) { const a = -1 + i * .28; lathe(b, 0, Z2, [[5.15, 11.3], [5.15, 12.1]], '#35424b', { sides: 1, smooth: false, a0: a, a1: a + .14, bucket: GLASS }); }
  // sign wing in front of it: grey panels over a dark blue ground floor, its south end leaning outwards, a long low window
  { const x0 = 3.4, x1 = 7.4, za = 6.4, zb = 15.9, zc = 14.6, y0 = 3.6, y1 = 10.6, q = (hex, ...p) => b.pushQuad(WALL, ...p, hex);
    prism(b, rect(x0, x1 - .3, za, zc - .3), -1, y0, navy, { top: false });
    q(wall, [x1, y0, zc], [x1, y0, za], [x1, y1, za], [x1, y1, zb]); q(wall, [x0, y0, za], [x0, y0, zc], [x0, y1, zb], [x0, y1, za]); q(wall, [x0, y0, zc], [x1, y0, zc], [x1, y1, zb], [x0, y1, zb]); q(wall, [x1, y0, za], [x0, y0, za], [x0, y1, za], [x1, y1, za]);
    q('#c3bfb6', [x0, y1, zb], [x1, y1, zb], [x1, y1, za], [x0, y1, za]); q(band2, [x0, y0, za], [x1, y0, za], [x1, y0, zc], [x0, y0, zc]);
    const f = wallFrame([x1, zc], [x1, za]); for (let i = 1; i < 6; i++) pane(b, f, i * f.L / 6 - .03, i * f.L / 6 + .03, y0, y1, .02, joint); for (const y of [4.9, 6.2, 8.6]) pane(b, f, 0, f.L, y - .03, y + .03, .02, joint);
    rib(b, f, .9, 6.1, 6.55, 8.05, .03, .14, '#b7b48c'); for (let i = 0; i < 4; i++) pane(b, f, 1.05 + i * 1.24, 2.2 + i * 1.24, 6.7, 7.9, .16, '#4a8580', i % 2 ? LIT : GLASS); pane(b, f, 6.9, 7.7, 6.7, 7.6, .05, '#4a8580', GLASS);
    pane(b, wallFrame([x1 - .3, zc], [x1 - .3, za]), 6.9, 8, .15, 2.9, .05, '#6f8894', LIT); letters(b, '대전시민천문대', { x: x1 + .03, y: 9.05, z: 10.9, h: 1.02, hex: '#33443f', depth: .08, dir: [0, -1] }); }
  // open steel stair: four posts, a sloping top, flights that turn on landings at both ends, teal glass at the sides
  const XF = 7.2, XB = 4.6, ZN = 1.65, ZS = 6.05, post = (x, z, h) => addBox(b, x - .14, x + .14, -1, h, z - .14, z + .14, steel); post(XF, ZN, 17); post(XF, ZS, 14.4); post(XB, ZN, 16); post(XB, ZS, 13.6);
  for (const p of [[[XF, 16.9, ZN], [XF, 14.3, ZS]], [[XB, 15.9, ZN], [XB, 13.5, ZS]], [[XF, 16.9, ZN], [XB, 15.9, ZN]], [[XF, 14.3, ZS], [XB, 13.5, ZS]], [[XF, 12.2, ZN], [XF, 14.3, ZS]], [[XF, 12.2, ZN], [XF, 10.2, ZS]]]) tube(b, p, .16, steel, { sides: 4 });
  const pan = (x, za, ya, zc, yc) => { for (const s of [1, -1]) { const q = [[x, ya, za], [x, yc, zc], [x, yc + 1.05, zc], [x, ya + 1.05, za]]; b.pushQuad(GLASS, ...(s > 0 ? q : q.reverse()), teal); } };
  for (const [y, za, zc] of [[2.45, 1.4, 2.5], [4.95, 5.1, 6.35], [7.45, 1.4, 2.5], [10, 5.1, 6.35]]) { addBox(b, 3.8, XF + .1, y - .3, y, za, zc, steel, 0, { bottom: true }); pan(XF + .1, za, y, zc, y); }
  [[5.1, 0, 2.5, 2.45], [2.5, 2.45, 5.1, 4.95], [5.1, 4.95, 2.5, 7.45], [2.5, 7.45, 5.1, 10]].forEach(([za, ya, zc, yc], i) => { const x0 = i % 2 ? 4.7 : 5.95, x1 = x0 + 1.15, q = [[x0, ya, za], [x1, ya, za], [x1, yc, zc], [x0, yc, zc]], u = q.map(([x, y, z]) => [x, y - .3, z]);
    b.pushQuad(WALL, ...(zc < za ? q : q.reverse()), '#8f969a'); b.pushQuad(WALL, ...(zc < za ? u.reverse() : u), steel); pan(x1, za, ya, zc, yc); for (const x of [x0, x1]) tube(b, [[x, ya - .12, za], [x, yc - .12, zc]], .14, steel, { sides: 4 }); });
  // the white rocket: a panelled tower with a dark blue foot, a shoulder, a slimmer upper stage and a blunt nose
  const RX = 7.3, RZ = -.95; lathe(b, RX, RZ, [[2.2, -1], [2.2, 3.7], [2.2, 6.1], [2.2, 8.5], [2.2, 10.9], [2.2, 13.3], [2.2, 15.7], [1.46, 17], [1.42, 18.4], [1.42, 19.8], [.6, 22], [0, 22.1]], (k, i) => (k ? ((k + (i >> 2)) % 2 ? '#dcdfde' : '#d2d6d6') : navy), { sides: 24 });
  [...'대한민국'].forEach((c, i) => letters(b, c, { x: RX + 2.2, y: 11.7 - i * 1.4, z: RZ, h: 1.05, hex: '#30383c', depth: .06, dir: [0, -1] }));
  // round glazed room raised over the entrance, with a roof terrace behind teal glass
  const DX = 6.9, DZ = -6.9; lathe(b, DX, DZ, [[0, 3.7], [3.4, 3.7]], band2, { sides: 28, smooth: false }); lathe(b, DX, DZ, [[3.4, 3.7], [3.4, 5.3], [3.4, 8.5], [3.4, 10.2], [3.15, 10.2], [3.15, 10]], (k, i) => (k === 1 ? (i % 3 ? '#33434b' : frame) : k > 2 ? frame : wall), { sides: 30, smooth: false, bucket: (k, i) => (k === 1 && i % 3 ? (i % 7 ? GLASS : LIT) : WALL) });
  flat(b, ellipse(DX, DZ, 3.2, 3.2, 28), 10.02, '#a2705a'); for (const o of [{ a0: -2.4, a1: 2.4 }]) lathe(b, DX, DZ, [[3.3, 10.2], [3.3, 11.4]], teal, { sides: 16, bucket: GLASS, ...o });
  for (const [r, y] of [[3.72, 6.4], [3.72, 5.4], [3.3, 11.42]]) tube(b, Array.from({ length: 17 }, (_, i) => { const p = ring(r, -1.9 + i * .2375, y); return [p[0] + DX, y, p[2] + DZ]; }), .05, frame, { sides: 3 });
  prism(b, ellipse(DX, DZ, 2.3, 2.3, 12), -1, 3.7, '#3b474d', { top: false }); for (const [x, z] of [[9.6, -5.6], [9.6, -8.2]]) lathe(b, x, z, [[.18, -1], [.18, 3.7]], navy, { sides: 8 });
  for (const s of [-1, 1]) b.pushQuad(LIT, [9.24, .15, DZ + (s > 0 ? 1.1 : -.05)], [9.24, .15, DZ + (s > 0 ? .05 : -1.1)], [9.24, 2.8, DZ + (s > 0 ? .05 : -1.1)], [9.24, 2.8, DZ + (s > 0 ? 1.1 : -.05)], '#6f8894');
  // sculpture on the court: a yellow crescent under an arch of small planets
  { const X = 13.5, P = (r, a, d, o = 0) => [X + d, 1.75 + r * sin(a), 12.4 - r * cos(a) - o]; for (let i = 0; i < 10; i++) { const a = mix(-2.5, .9, i / 10), c = mix(-2.5, .9, (i + 1) / 10), w = t => 1.6 - .95 * sin((t + 2.5) / 3.4 * PI), A = [P(1.6, a, .3), P(1.6, c, .3), P(w(c), c, .3), P(w(a), a, .3)], B = A.map(p => [p[0] - .6, p[1], p[2]]);
      b.pushQuad(WALL, ...[...A].reverse(), '#d9a62c'); b.pushQuad(WALL, ...B, '#d9a62c'); b.pushQuad(WALL, A[0], A[1], B[1], B[0], '#c8951f'); b.pushQuad(WALL, A[3], B[3], B[2], A[2], '#c8951f'); }
    const M = Array.from({ length: 9 }, (_, i) => [X, .1 + 4.6 * sin(i / 8 * PI), 13.6 - 2.6 * cos(i / 8 * PI) - 1.8]); tube(b, M, .09, '#c9ced0', { sides: 4 }); M.slice(1, 8).forEach((m, i) => lathe(b, m[0], m[2], [[0, m[1] - .4], [.38, m[1]], [0, m[1] + .4]], ['#b06a86', '#8d93b8', '#6fa3c4', '#9a8fb5', '#6fa3c4', '#4f8fc0', '#8d93b8'][i], { sides: 6 })); }
  // walled terrace on the west side, open to the sky
  for (const [x0, x1, z0, z1, h] of [[-21.8, -9, -9.4, -9, 1.6], [-21.8, -9, -.2, .2, 1.6], [-21.8, -21.3, -9.4, .2, 2.6], [-13.4, -13, -9, -.2, 1.3]]) addBox(b, x0, x1, -1, h, z0, z1, '#cbc5b7');
  flat(b, rect(-21.3, -13.4, -9, -.2), .16, '#6d7a58'); flat(b, rect(-13, -9, -9, -.2), .16, '#94766a');
  for (const [p, q] of [[[24.2, 12.3], [23, 4.2]], [[23, 4.2], [15.4, -4.4]], [[15.4, -4.4], [8.4, -18]]]) { for (const y of [.65, 1.15]) tube(b, [[p[0], y, p[1]], [q[0], y, q[1]]], .05, frame, { sides: 3 }); const m = round(hypot(q[0] - p[0], q[1] - p[1]) / 2.6); for (let i = 0; i <= m; i++) tube(b, [[mix(p[0], q[0], i / m), .1, mix(p[1], q[1], i / m)], [mix(p[0], q[0], i / m), 1.15, mix(p[1], q[1], i / m)]], .04, frame, { sides: 3 }); }
  await finishSite(b, { id: 'astro-daejeon-citizen', name: '대전시민천문대', en: 'Daejeon Citizen Observatory', gu, enGu, lat: 36.381598, lon: 127.353684, ry: -.314, yOff: 2.3, night: 1.1, town: false,
    footprint: court, coll: [[-9, 3.8, -7.4, 6, 10], [-3, 3, -12.5, -7.4, 4.4], { pts: ellipse(0, Z1, 5.7, 5.7, 10).flat(), h: 9 }, { pts: ellipse(0, Z2, 5.2, 5.2, 10).flat(), h: 13 }, { pts: ellipse(DX, DZ, 2.3, 2.3, 8).flat(), h: 10 }, { pts: ellipse(RX, RZ, 2.1, 2.1, 8).flat(), h: 16 }, [3.4, 7.1, 6.4, 14.3, 10], [4.6, 7.2, 1.6, 6.1, 7], [-21.8, -9, -9.4, -9, 1.6], [-21.8, -9, -.2, .2, 1.6], [-21.8, -21.3, -9.4, .2, 2.6]],
    notes: 'No mapped outline here. Position, heading, both domes on one line, the building with metal roof and green deck between them, the round room, the walled terrace and the court were compared with satellite imagery. Documented: planetarium on the first floor, observing rooms on the third floor and an auxiliary observing room (https://www.ktriptips.com/kor/tourspot/128344). Fronts compared with public photographs (https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=17ea55be-3db6-4f10-bca5-83a4577004c0), which confirm the sign wing before the ribbed telescope dome, the open steel stair with teal glass, the white rocket shaped tower, the raised round glazed room and the silver planetarium dome, in this order. Estimated: all heights, exact depth of these front parts (newer than the satellite picture), other sides, sculpture on the court and night lighting. No imagery or logos.' });
  walkable('astro-daejeon-citizen', -.314, [{ pts: court, h: .1 }]);
};

for (const [id, f] of Object.entries(sites)) if (!only.length || only.includes(id)) await f();
