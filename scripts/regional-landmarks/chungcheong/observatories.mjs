// Public observatories of Chungcheong and the visitor building of Gosu Cave. Outlines and headings come from the mapped buildings, storeys and rooms from the public
// sources in each note, form and colour of the roofs from a comparison with satellite imagery. Facades are estimates.
// Run: node scripts/regional-landmarks/chungcheong/observatories.mjs [id ...]
import { createHeritageBuilder, latLonToXZ } from '../../lib/heritage-park-kit.mjs';
import { GLASS, LIT, rect, flat, prism, parapet, wallFrame, pane, rib, windows, tube, lathe, dome, letters, stairs, ellipse, sheet, toWorld, groundAt, finishSite } from '../../lib/modern-kit.mjs';

const only = process.argv.slice(2), sites = {};
const { cos, sin, PI, round, hypot, max, abs } = Math;
const builder = seed => createHeritageBuilder({ seed, emissive: [.72, .6, .38], waterOpts: { rough: .16, metal: .35 } });
const box = (b, x0, x1, y0, y1, z0, z1, hex, o = {}) => prism(b, rect(x0, x1, z0, z1), y0, y1, hex, { bottom: y0 > .5, ...o });

// Handrail through [x, z] points: posts, a top rail and two thin ones.
function railing(b, pts, y, hex = '#8f979b') {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [p, q] = [pts[i], pts[i + 1]], L = hypot(q[0] - p[0], q[1] - p[1]), n = max(1, round(L / 1.5));
    for (let k = 0; k <= n; k++) { const x = p[0] + (q[0] - p[0]) * k / n, z = p[1] + (q[1] - p[1]) * k / n; tube(b, [[x, y, z], [x, y + 1.15, z]], .035, hex, { sides: 4 }); }
    for (const [h, r] of [[1.15, .045], [.78, .02], [.42, .02]]) tube(b, [[p[0], y + h, p[1]], [q[0], y + h, q[1]]], r, hex, { sides: 4 });
  }
}
// Telescope dome: drum, turning ring, half sphere in gores, and the shutter that opens from the rim to past the top, facing angle a.
function telescopeDome(b, x, z, r, y0, y1, a, { skin = '#d3d8da', drum = '#c3c6c4', seam = '#aab2b6', slit = '#e4e7e7' } = {}) {
  lathe(b, x, z, [[r * .96, y0], [r * .96, y1]], drum, { sides: 32 });
  for (let k = 1; k < 3; k++) lathe(b, x, z, [[r * .965, y0 + (y1 - y0) * k / 3], [r * .965, y0 + (y1 - y0) * k / 3 + .05]], '#9da3a4', { sides: 32 });
  lathe(b, x, z, [[r * .96, y1], [r * 1.05, y1], [r * 1.05, y1 + .32], [r, y1 + .32]], '#8b9397', { sides: 32, smooth: false });
  const Y = y1 + .32, P = (t, s, d) => { // t from the rim (0) over the top, s metres sideways
    const e = r + d, u = e * cos(t); return [x + cos(a) * u - sin(a) * s, Y + e * sin(t), z + sin(a) * u + cos(a) * s]; };
  lathe(b, x, z, dome(r, r, Y, 9), skin, { sides: 32 });
  for (let i = 0; i < 16; i++) { const g = (i + .5) / 16 * 2 * PI; if (cos(g - a) > .93) continue;
    tube(b, Array.from({ length: 6 }, (_, k) => { const t = k / 5 * 1.4; return [x + cos(g) * (r + .01) * cos(t), Y + (r + .01) * sin(t), z + sin(g) * (r + .01) * cos(t)]; }), .035, seam, { sides: 3 }); }
  const w = r * .27, N = 12, T = 1.95, quad = (q, hex) => { // turned so that it faces away from the centre
    const [A, B, C] = q, u = B.map((v, i) => v - A[i]), v = C.map((c, i) => c - A[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    return [n, () => b.pushQuad(0, ...q, hex), () => b.pushQuad(0, ...[...q].reverse(), hex)]; };
  const put = (q, dir, hex) => { const [n, f, g] = quad(q, hex); (n[0] * dir[0] + n[1] * dir[1] + n[2] * dir[2] > 0 ? f : g)(); };
  for (let k = 0; k < N; k++) {
    const t0 = T * k / N, t1 = T * (k + 1) / N, m = P((t0 + t1) / 2, 0, 0), out = [m[0] - x, m[1] - Y, m[2] - z], side = [-sin(a), 0, cos(a)];
    put([P(t0, -w, .14), P(t0, w, .14), P(t1, w, .14), P(t1, -w, .14)], out, slit);
    for (const s of [-1, 1]) {
      put([P(t0, s * w, -.3), P(t1, s * w, -.3), P(t1, s * w, .14), P(t0, s * w, .14)], side.map(v => v * s), seam);
      put([P(t0, s * w * .97, .16), P(t1, s * w * .97, .16), P(t1, s * w * .8, .16), P(t0, s * w * .8, .16)], out, '#7d868b');
    }
    put([P(t0, -.04, .155), P(t0, .04, .155), P(t1, .04, .155), P(t1, -.04, .155)], out, '#7d868b');
  }
  put([P(T, -w, -.3), P(T, w, -.3), P(T, w, .14), P(T, -w, .14)], [-cos(a), .3, -sin(a)], seam);
}
// Joints of metal or stone panels on the outer walls of a rectangle.
function joints(b, r, y0, y1, dy, dx, hex, sides = [0, 1, 2, 3]) {
  const [x0, x1, z0, z1] = r, W = [[[x1, z1], [x0, z1]], [[x0, z1], [x0, z0]], [[x0, z0], [x1, z0]], [[x1, z0], [x1, z1]]];
  for (const i of sides) { const f = wallFrame(...W[i]);
    for (let y = y0 + dy; y < y1 - .1; y += dy) pane(b, f, 0, f.L, y - .018, y + .018, .015, hex);
    const n = round(f.L / dx); for (let k = 1; k < n; k++) pane(b, f, f.L * k / n - .018, f.L * k / n + .018, y0, y1, .015, hex); }
}
// Glazed doors in a steel frame on a wall frame.
function doors(b, f, u0, u1, y, h) {
  pane(b, f, u0, u1, y, y + h, .06, '#4a5b62', LIT);
  const n = round((u1 - u0) / 1.1); for (let k = 0; k <= n; k++) { const u = u0 + (u1 - u0) * k / n; rib(b, f, u - .05, u + .05, y, y + h, 0, .13, '#3e4549', { under: false }); }
  rib(b, f, u0, u1, y + 2.25, y + 2.35, 0, .13, '#3e4549', { ends: false }); rib(b, f, u0 - .05, u1 + .05, y + h, y + h + .12, 0, .16, '#3e4549');
}

// Chilgapsan Observatory Star Park: a round building with a roof deck, a white crescent roof that winds round the silver
// telescope dome in its middle, and the planetarium as a free standing metal ball at its south-east side.
sites['astro-cheongyang-chilgapsan'] = async () => {
  const b = builder(71), ry = -.75, white = '#dfe0db', wall = '#cbc2ad', stone = '#a49c90', dark = '#4d565b', green = '#6b7476', jo = '#b4b2a8', glass = '#3e5664', R = 10.1, f1 = 4.1, f2 = 7.8, f3 = 11.2;
  const w2l = (e, s) => [e * cos(ry) - s * sin(ry), e * sin(ry) + s * cos(ry)], A = a => a + ry; // from east, south to the local frame
  // Drum: stone foot, two storeys of pale panels, ribbon windows, grey deck with a white parapet
  lathe(b, 0, 0, [[R + .35, -9], [R + .35, .25], [R, .25], [R, .9]], [stone, stone, stone], { sides: 48, smooth: false }); lathe(b, 0, 0, [[R, .9], [R, f2 + .1]], wall, { sides: 48 });
  for (const y of [2.1, f1, 5.9, f2 - .5]) lathe(b, 0, 0, [[R + .02, y], [R + .02, y + .05]], jo, { sides: 48 }); lathe(b, 0, 0, [[R, f1 - .15], [R + .12, f1 - .15], [R + .12, f1 + .2], [R, f1 + .2]], white, { sides: 48, smooth: false });
  flat(b, ellipse(0, 0, R - .1, R - .1, 48), f2, green); lathe(b, 0, 0, [[R, f2 - .1], [R + .14, f2 - .1], [R + .14, f2 + .95], [R - .2, f2 + .95], [R - .2, f2]], white, { sides: 48, smooth: false });
  const N = 24, F = i => { const a = i / N * 2 * PI, c = (i + 1) / N * 2 * PI; return wallFrame([R * cos(a), R * sin(a)], [R * cos(c), R * sin(c)]); };
  for (let i = 0; i < N; i++) { const f = F(i), m = (i + .5) / N * 2 * PI, front = abs(((m - PI / 2 + PI) % (2 * PI)) - PI) < .5;
    if (!front) { rib(b, f, .38, f.L - .38, 1.3, 1.42, 0, .14, white); pane(b, f, .45, f.L - .45, 1.42, 3.3, .1, glass, b.rng() < .3 ? LIT : GLASS); pane(b, f, f.L / 2 - .035, f.L / 2 + .035, 1.42, 3.3, .13, dark); }
    pane(b, f, .12, f.L - .12, 5.1, 6.9, .1, glass, b.rng() < .4 ? LIT : GLASS); for (const u of [.1, f.L / 2 - .04, f.L - .18]) pane(b, f, u, u + .08, 5.05, 6.95, .13, dark); rib(b, f, 0, f.L, 4.93, 5.05, .02, .16, white, { ends: false }); }
  // low white partitions on the deck, read as straight lines on the green
  for (const [p, q] of [[[-3.4, -8.6], [-2.8, -5]], [[-2.8, -5], [-6.6, -2.6]]]) { const f = wallFrame(w2l(...p), w2l(...q)); rib(b, f, 0, f.L, f2, f2 + .9, -.09, .09, white); const o = [f.at(f.L, f2, -.09), f.at(0, f2, -.09), f.at(0, f2 + .9, -.09), f.at(f.L, f2 + .9, -.09)]; b.pushQuad(0, o[1], o[0], o[3], o[2], white); }
  // third floor: round observing room under the dome, a glazed gallery wrapped round its south side below the crescent roof
  const [dx, dz] = w2l(1.2, 1.1), r3 = 5.3; lathe(b, dx, dz, [[r3, f2], [r3, f3]], wall, { sides: 40 }); for (const y of [f2 + 1.1, f2 + 2.2]) lathe(b, dx, dz, [[r3 + .015, y], [r3 + .015, y + .04]], '#8f8877', { sides: 40 }); for (let i = 0; i < 20; i++) { const a = i / 10 * PI; tube(b, [[dx + r3 * cos(a), f2, dz + r3 * sin(a)], [dx + r3 * cos(a), f3, dz + r3 * sin(a)]], .025, '#8f8877', { sides: 3 }); } lathe(b, dx, dz, [[r3 - .5, f3], [r3 + .1, f3], [r3 + .1, f3 + .25], [r3 - .4, f3 + .25]], dark, { sides: 40, smooth: false });
  flat(b, ellipse(dx, dz, r3, r3, 40), f3, '#9aa1a2'); telescopeDome(b, dx, dz, 4.8, f3, f3 + .7, 1.35, { drum: '#c6c9ca', skin: '#b9bfc3' });
  for (let i = 0; i < 6; i++) { const a = A(-2.4 + i * .36), f = wallFrame([dx + r3 * cos(a - .11), dz + r3 * sin(a - .11)], [dx + r3 * cos(a + .11), dz + r3 * sin(a + .11)]); pane(b, f, .1, f.L - .1, f2 + (i === 2 ? .05 : 1), f2 + 2.5, .12, i === 2 ? '#6f7a7d' : glass, i === 2 ? 0 : GLASS); }
  { const a0 = A(-.24), a1 = A(3.28), up = t => 1 - t, yi = t => f3 - 1 + 1.9 * up(t), yo = t => f3 - 1.7 + 1.5 * up(t), n = 26; // winds up from the west to the east
    for (let k = 0; k < n; k++) { const a = a0 + (a1 - a0) * k / n, c = a0 + (a1 - a0) * (k + 1) / n, f = wallFrame([8.35 * cos(a), 8.35 * sin(a)], [8.35 * cos(c), 8.35 * sin(c)]), y = yo((k + 1) / n) - .1; pane(b, f, 0, f.L, f2, y, 0, wall); pane(b, f, .06, f.L - .06, f2 + .55, y - .15, .05, glass, b.rng() < .6 ? LIT : GLASS); rib(b, f, 0, .09, f2, y, 0, .12, '#8d979b', { under: false }); }
    const P = (r, a, y) => [r * cos(a), y, r * sin(a)]; for (const [a, k] of [[a0, 1], [a1, -1]]) { const y = yo(k > 0 ? 0 : 1) - .1, q = [P(8.35, a, f2), P(5.4, a, f2), P(5.4, a, y), P(8.35, a, y)]; b.pushQuad(0, ...(k > 0 ? q : q.reverse()), white); }
    const m = 44, inner = t => 5.6 + .7 * sin(t * PI) + .5 * t, outer = t => 9.15 - .55 * (1 - t) ** 3 - .9 * max(0, (t - .9) / .1) ** 2; // rounded tip in the west
    for (let k = 0; k < m; k++) { const t = k / m, u = (k + 1) / m, a = a0 + (a1 - a0) * t, c = a0 + (a1 - a0) * u, hi = [P(inner(t), a, yi(t)), P(inner(u), c, yi(u))], lo = [P(outer(t), a, yo(t)), P(outer(u), c, yo(u))], dn = q => [q[0], q[1] - .35, q[2]];
      b.pushQuad(0, lo[1], lo[0], hi[0], hi[1], '#eceee9'); b.pushQuad(0, dn(lo[1]), dn(lo[0]), lo[0], lo[1], white); b.pushQuad(0, dn(hi[0]), dn(hi[1]), hi[1], hi[0], white); b.pushQuad(0, dn(lo[0]), dn(lo[1]), dn(hi[1]), dn(hi[0]), '#c9c7bd'); if (k % 2) b.pushQuad(0, [lo[0][0], lo[0][1] + .015, lo[0][2]], P(outer(t), a - .008, yo(t) + .015), P(inner(t), a - .008, yi(t) + .015), [hi[0][0], hi[0][1] + .015, hi[0][2]], '#c3c7c5'); }
    for (const [t, k] of [[0, 1], [1, -1]]) { const a = t ? a1 : a0, q = [P(outer(t), a, yo(t) - .35), P(inner(t), a, yi(t) - .35), P(inner(t), a, yi(t)), P(outer(t), a, yo(t))]; b.pushQuad(0, ...(k > 0 ? q : q.reverse()), white); } }
  // deck rail on the open north side, small telescopes on piers
  for (let i = 0; i < 20; i++) { const a = A(PI * 1.06 + i / 20 * PI * .84), c = A(PI * 1.06 + (i + 1) / 20 * PI * .84); tube(b, [[9.95 * cos(a), f2 + 1.25, 9.95 * sin(a)], [9.95 * cos(c), f2 + 1.25, 9.95 * sin(c)]], .035, '#8f979b', { sides: 4 }); tube(b, [[9.95 * cos(a), f2 + .9, 9.95 * sin(a)], [9.95 * cos(a), f2 + 1.25, 9.95 * sin(a)]], .03, '#8f979b', { sides: 3 }); }
  lathe(b, 0, 0, [[R - .22, f2 + .95], [R - .22, f2 + 1.0], [R + .16, f2 + 1.0], [R + .16, f2 + .95]].reverse(), '#c9a869', { sides: 48, smooth: false });
  for (const p of [[1.5, -7.4], [5, -6.2], [-6.6, -5], [-1.6, -7.8]]) { const [x, z] = w2l(...p); lathe(b, x, z, [[.34, f2], [.34, f2 + .05], [.19, f2 + .06], [.19, f2 + 1.15]], '#dcd9cc', { sides: 10, smooth: false }); tube(b, [[x - .45, f2 + 1.05, z - .15], [x + .55, f2 + 1.75, z + .2]], .13, '#e6e8e6', { sides: 8 }); }
  // Planetarium ball in metal panels on a low stone ring, passage to the drum
  const [px, pz] = w2l(13.1, 8.6), pr = 5.75, py = 5.1, ball = t => [pr * cos(t), py + pr * sin(t)];
  lathe(b, px, pz, [[5.2, -9], [5.2, .7], [4.6, .7]], stone, { sides: 40, smooth: false }); sheet(b, (u, v) => { const [r, y] = ball(-.92 + v * (PI / 2 + .87)), a = -u * 2 * PI; return [px + r * cos(a), y, pz + r * sin(a)]; }, 40, 14, (u, v) => (round(u * 40) % 5 === 0 || round(v * 14) % 3 === 0 ? '#9fb0a8' : '#a9b9b1'));
  for (let i = 0; i < 16; i++) { const a = i / 8 * PI; tube(b, Array.from({ length: 9 }, (_, k) => { const [r, y] = ball(-.9 + k / 8 * 2.35); return [px + (r + .01) * cos(a), y, pz + (r + .01) * sin(a)]; }), .03, '#7f908a', { sides: 3 }); }
  for (const t of [-.45, 0, .45, .9]) { const [r, y] = ball(t); lathe(b, px, pz, [[r + .015, y - .03], [r + .015, y + .03]], '#7f908a', { sides: 40 }); }
  lathe(b, px, pz, [[.42, py + pr - .02], [.36, py + pr + .12], [0, py + pr + .14]], '#a9b9b1', { sides: 12 });
  { const l = hypot(px, pz), n = [-pz / l, px / l], Q = (d, k) => [px / l * d + n[0] * k, pz / l * d + n[1] * k]; prism(b, [Q(R - .5, -1.9), Q(R - .5, 1.9), Q(l - 4.4, 1.9), Q(l - 4.4, -1.9)], -8, 3.5, white, { roofHex: '#8f9694' }); }
  // Entrance towards the paved yard in the south-west
  box(b, -3.7, 3.7, -8, 3.95, 8.4, 11.4, wall, { roofHex: '#a5a69f' }); const e = wallFrame([3.7, 11.4], [-3.7, 11.4]); doors(b, e, 1.2, 6.2, .1, 2.6); box(b, -4.1, 4.1, 3.1, 3.5, 11.4, 13.4, white); box(b, -3.7, 3.7, 3.05, 3.1, 11.6, 13.2, '#e2d9c0', { bucket: LIT }); for (const x of [-3.8, 3.8]) lathe(b, x, 13.1, [[.11, -6], [.11, 3.1]], '#7c868a', { sides: 8 });
  box(b, -4, 4, -7, .08, 11.4, 13.7, '#a8a39a'); letters(b, '칠갑산천문대', { y: 3.62, z: 11.42, h: .72, hex: '#35424c', depth: .1 });
  await finishSite(b, { id: 'astro-cheongyang-chilgapsan', clear: 14, name: '청양 칠갑산천문대', en: 'Chilgapsan Observatory, Cheongyang', gu: '충남 청양군', enGu: 'Cheongyang, Chungnam', lat: 36.433747, lon: 126.889907, ry, town: false, yOff: 2.5,
    footprint: [[-10.8, 4], [-9.5, -6], [-3, -10.6], [4, -10.4], [9, -6], [10.8, 0], [20, -10], [22.5, -4], [20, 4], [11, 5], [6, 14], [-6, 14]], coll: [{ pts: ellipse(0, 0, R, R, 16), h: f2 }, { pts: ellipse(dx, dz, r3, r3, 12), h: f3 + 4 }, { pts: ellipse(px, pz, 5.2, 5.2, 12), h: py + 5 }, [-3.7, 3.7, 9, 11.4, 3.9]],
    notes: 'Three floors with 1,006 m2 on a 1,990 m2 plot: planetarium, audiovisual room and exhibition hall on the first floor, open-air observing deck on the second, main and auxiliary observing rooms and another deck on the third (https://ontrip.kr/en/travel-guides/details/1766781). Planetarium screen 10 m across, 304 mm refractor in the main room, hemispherical sliding dome over the auxiliary room (https://www.ktriptips.com/kor/tourspot/778975). Position, the round plan of 20 m, the deck with its white rim (green in the imagery, dark grey in a later public photograph, which the model follows together with the beige panel drum below the dome, the timber cap of the rim and the white telescope piers, https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=240fb858-bd36-4f34-b42b-2df798ff7caf), the white crescent roof on the south side, the silver dome in the middle and the separate ball of 11.5 m in the south-east compared with satellite imagery; reading the ball as the planetarium follows from the screen size. Estimates: storey heights, wall colours, windows, the way the crescent rises, entrance side, passage to the ball and lettering.' });
};

// Chungju Goguryeo Astronomy Museum: a low front under a deep ribbed white roof edge, black wall, open entrance, sign wall; turquoise dome on
// a white drum, white upper storey, and a stepped mass like an old stone tomb with an observing deck at the south end.
sites['astro-chungju-goguryeo'] = async () => {
  const b = builder(72), ry = -1.2692, white = '#dfdcd1', rib2 = '#c3c0b4', wall = '#d3cfc3', black = '#2f2f2d', stone = '#aaa79f', deck = '#a9aaa4', turq = '#5fb0b3', dark = '#3a3d3e', glass = '#3e525c', f1 = 3.9, f2 = 6;
  prism(b, rect(-15.2, 14.2, -8.4, 9.9), -10, .3, '#8b857b', { roofHex: '#b7b2a8' });
  // upright ribs of formed metal on a wall frame
  const ribbed = (f, u0, u1, y0, y1, hex, line, d = .02, w = .42) => { pane(b, f, u0, u1, y0, y1, d, hex); const n = round((u1 - u0) / w); for (let k = 0; k <= n; k++) { const u = u0 + (u1 - u0) * k / n; pane(b, f, max(u0, u - .04), Math.min(u1, u + .04), y0, y1, d + .02, line); } };
  // West range: roof edge 24 m long, black wall below it, clerestory, entrance hall set back, sign wall down to the ground
  const X0 = -15.5, X1 = 8.6, ZF = 10.4, top = 4.05, low = 2.95, u = x => X1 - x, F = wallFrame([X1, ZF], [X0, ZF]);
  { const q = [[X0, top, ZF], [X1, top, ZF], [X1, 4.7, 3.5], [X0, 4.7, 3.5]]; b.pushQuad(0, ...q, '#66625d'); for (let x = X0 + .6; x < X1; x += .75) b.pushQuad(0, [x - .03, top + .03, ZF], [x + .03, top + .03, ZF], [x + .03, 4.73, 3.5], [x - .03, 4.73, 3.5], '#514d49'); b.pushQuad(0, [X0, low, 3.5], [X1, low, 3.5], [X1, low, ZF], [X0, low, ZF], '#6c665c');
    ribbed(F, 0, F.L, low, top, white, rib2); pane(b, F, 0, F.L, top - .1, top, .05, '#efece3'); b.pushQuad(0, [X1, top, 3.5], [X0, top, 3.5], [X0, 4.7, 3.5], [X1, 4.7, 3.5], wall);
    for (const [x, s] of [[X0, -1], [X1, 1]]) { const f = s < 0 ? wallFrame([x, ZF], [x, 3.5]) : wallFrame([x, 3.5], [x, ZF]); ribbed(f, 0, f.L, low, top, white, rib2); const t = [[x, top, ZF], [x, top, 3.5], [x, 4.7, 3.5]]; b.pushTri(0, ...(s > 0 ? t : t.reverse()), wall); } }
  box(b, -14.9, -4.7, .3, 2.3, 3.9, 9.5, black, { roofHex: dark }); { const f = wallFrame([-4.7, 9.5], [-14.9, 9.5]), g = wallFrame([-14.9, 9.5], [-14.9, 3.9]); ribbed(f, 0, f.L, .3, 2.3, black, '#484744', .02, .55); ribbed(g, 0, g.L, .3, 2.3, black, '#484744', .02, .55); }
  { const P = rect(-14.7, -4.9, 4, 9.2); prism(b, P, 2.3, low, glass, { bucket: GLASS, top: false }); const f = wallFrame([-4.9, 9.2], [-14.7, 9.2]); for (let k = 0; k <= 6; k++) pane(b, f, f.L * k / 6 - .05, f.L * k / 6 + .05, 2.3, low, .04, dark); for (const [a, c] of [[.9, 1.5], [4.1, 4.9]]) pane(b, f, a, c, 2.35, low, .02, '#e2d9c0', LIT); }
  { const f = wallFrame([1.2, 6.2], [-4.7, 6.2]); pane(b, f, 0, f.L, .3, low, 0, '#8a857a'); doors(b, f, 2.6, 5.6, .3, 2.4); pane(b, f, .5, 1.9, .5, 2.4, .04, '#c9a24a', LIT); for (const x of [-4.6, 1.1]) { const g = x < 0 ? wallFrame([x, 6.2], [x, 9.5]) : wallFrame([x, 9.9], [x, 6.2]); pane(b, g, 0, g.L, .3, low, .02, x < 0 ? black : wall); } }
  box(b, 1.2, X1, .3, low, 3.9, ZF - .02, wall, { top: false }); ribbed(F, 0, u(1.2), -.4, low, white, rib2); { const f = wallFrame([X1, 3.9], [X1, ZF]); ribbed(f, 0, f.L, -.4, low, white, rib2); }
  letters(b, '충주고구려천문과학관', { x: 4.9, y: 2.72, z: ZF + .05, h: .5, hex: '#33322f', depth: .1 });
  // Middle range with the roof terrace
  const M = [-14.9, 13.6, -5, 3.9]; box(b, ...M.slice(0, 2), .3, f1, ...M.slice(2), wall, { roofHex: deck }); windows(b, [-14.9, 3.9], [-14.9, -5], { y0: .3, floors: 1, fh: 3.6, bay: 2.2, sill: 1.1, head: .9, gap: .9, glass, lit: .3 }); { const f = wallFrame([-14.9, -5], [13.6, -5]); for (let k = 0; k < 9; k++) pane(b, f, 1.4 + k * 3.1, 2.7 + k * 3.1, 1.3, 2.7, .04, glass, k % 3 ? GLASS : LIT); }
  // white upper storey, the box with four dark louvres, the slim block with a slot window beside the sign wall
  const S = [4.1, 13.6, -4.9, 3.5]; box(b, ...S.slice(0, 2), f1, f2, ...S.slice(2), white, { roofHex: '#8b97a3' }); parapet(b, rect(...S), f2, .35, white); { const f = wallFrame([13.6, 3.5], [4.1, 3.5]); ribbed(f, 0, f.L, f1, f2 + .35, white, rib2); const g = wallFrame([4.1, -4.9], [13.6, -4.9]); for (let k = 0; k < 4; k++) pane(b, g, .9 + k * 2.3, 2.3 + k * 2.3, f1 + .5, f2 - .4, .04, glass, k % 2 ? GLASS : LIT); }
  { const x0 = 2.6, x1 = 13.7, z0 = -5.3, z1 = 3.3, n = 12, Y = z => f2 + .3 + 1.15 * (1 - ((2 * z - z0 - z1) / (z1 - z0)) ** 2); // low vault of blue grey metal, timber inside, open to the terrace
    for (let i = 0; i < n; i++) { const p = z1 - (z1 - z0) * i / n, q = z1 - (z1 - z0) * (i + 1) / n, P = (y, d) => [[x0, Y(p) + d, p], [x1, Y(p) + d, p], [x1, Y(q) + d, q], [x0, Y(q) + d, q]]; b.pushQuad(0, ...P(0, .22), i % 2 ? '#7f90a4' : '#76889d'); b.pushQuad(0, ...P(0, 0).reverse(), '#a8703f');
      for (const [x, s] of [[x0, -1], [x1, 1]]) { const v = [[x, Y(p), p], [x, Y(q), q], [x, Y(q) + .22, q], [x, Y(p) + .22, p]]; b.pushQuad(0, ...(s > 0 ? v : v.reverse()), dark); const w = [[x1 - .1, f2, p], [x1 - .1, f2, q], [x1 - .1, Y(q), q], [x1 - .1, Y(p), p]]; if (s > 0) b.pushQuad(0, ...w, wall); else { const k = [[4.15, f2, p], [4.15, f2, q], [4.15, Y(q), q], [4.15, Y(p), p]]; b.pushQuad(0, ...k.reverse(), '#8f8a80'); } } } }
  box(b, -.9, 4.1, f1, 7.3, -1.2, 3.2, white, { roofHex: '#77798c' }); { const f = wallFrame([4.1, 3.2], [-.9, 3.2]); rib(b, f, .2, 4.8, 5.3, 5.45, 0, .1, '#efece3'); rib(b, f, .2, 4.8, 6.9, 7.05, 0, .1, '#efece3'); for (let k = 0; k < 4; k++) { pane(b, f, .32 + k * 1.11, 1.3 + k * 1.11, 5.45, 6.9, .03, '#7a7259'); for (let y = 5.6; y < 6.85; y += .24) pane(b, f, .32 + k * 1.11, 1.3 + k * 1.11, y, y + .06, .05, '#5b553f'); } }
  box(b, 8.6, 13.6, .3, 5.6, 3.5, 7.8, white, { roofHex: deck }); { const f = wallFrame([13.6, 7.8], [8.6, 7.8]); joints(b, [8.6, 13.6, 3.5, 7.8], .3, 5.6, 1.35, 1.7, rib2, [0, 3]); pane(b, f, .5, 1.05, 2.2, 3.8, .04, '#474c4c', GLASS); for (let y = 2.35; y < 3.8; y += .25) pane(b, f, .5, 1.05, y, y + .05, .06, '#9a978c'); }
  // dome on a drum that narrows upwards; small mast
  const dx = -10.4, dz = -.5; lathe(b, dx, dz, [[4.55, f1], [4.35, 6.1], [4.6, 6.1], [4.6, 6.4], [3.6, 6.45]], [white, '#efece3', '#efece3', white], { sides: 36, smooth: false }); telescopeDome(b, dx, dz, 3.7, 6.1, 6.55, 1.9, { drum: white, skin: turq, slit: '#74bdbf', seam: '#4b9599' }); tube(b, [[-3.2, f1, 1.2], [-3.2, 11.2, 1.2]], .04, '#8c9294', { sides: 4 });
  for (const p of [[-3.8, -2.6], [-2.4, .2]]) { lathe(b, p[0], p[1], [[.2, f1], [.16, f1 + 1.1]], '#e6e8e6', { sides: 8 }); tube(b, [[p[0] - .45, f1 + 1.05, p[1] - .15], [p[0] + .55, f1 + 1.75, p[1] + .2]], .13, '#e6e8e6', { sides: 8 }); } railing(b, [[-5.6, -4.9], [-1, -4.9]], f1);
  // White gallery along the east side on round posts
  box(b, -13.4, 13.6, f1 - .35, f1, -8.2, -5, white, { roofHex: '#e3e1da' }); for (let x = -13; x < 13.7; x += 4.4) lathe(b, x, -7.9, [[.14, -9], [.14, f1 - .35]], '#c2c0b8', { sides: 8 }); railing(b, [[4, -8.1], [-13.3, -8.1], [-13.3, -5]], f1, '#6f6a66'); railing(b, [[4, -8.1], [13.5, -8.1], [13.5, -5.2]], f1, '#6f6a66');
  // Stepped mass in the south: six courses of pale slabs that step back on three sides, deck with a rail on top
  { const n = 6, H = 5, y0 = .2; for (let i = 0; i < n; i++) { const d = i * .5, h = H / n, r = [13.6, 27.7 - d * 1.5, -5.8 + d, 5 - d]; box(b, r[0], r[1], i ? y0 + i * h : -9, y0 + (i + 1) * h, r[2], r[3], i % 2 ? '#dcd9cd' : '#d3d0c4', { roofHex: '#e3e0d5' }); joints(b, r, y0 + i * h, y0 + (i + 1) * h, 9, 1.55, '#b5b2a6', [0, 2, 3]); for (const f of [wallFrame([r[1], r[3]], [r[0], r[3]]), wallFrame([r[0], r[2]], [r[1], r[2]]), wallFrame([r[1], r[2]], [r[1], r[3]])]) pane(b, f, 0, f.L, y0 + i * h, y0 + i * h + .07, .02, '#a5a296'); }
    const y = y0 + H + .01, r = [13.8, 27.7 - 3.75 - .25, -3.1, 2.3]; flat(b, rect(...r), y + .01, '#a9a89b'); railing(b, [[r[0], r[3]], [r[1], r[3]], [r[1], r[2]], [r[0], r[2]]], y, '#d9dad6'); }
  // Forecourt: two broad low steps, flag pole, a globe of the Moon beside the sign wall
  box(b, -15.2, 13.6, -9, 0, 9.9, 15, '#a8a69f', { roofHex: '#b1afa7' }); box(b, -15.2, -2.6, -1, .3, 9.4, 12.2, stone, { roofHex: '#b9b6ad' }); box(b, -15.2, 0, -1, .15, 12.2, 13.8, stone, { roofHex: '#b3b0a7' }); box(b, -4.8, 1.3, -1, .3, 6.2, 10.4, stone, { roofHex: '#b9b6ad' });
  tube(b, [[-14.2, 0, 14.2], [-14.2, 7.6, 14.2]], .06, '#b9bdbf', { sides: 6 }); { const q = [[-14.15, 7.3, 14.2], [-12.5, 6.7, 14.35], [-12.7, 5.6, 14.3], [-14.15, 6.2, 14.2]]; b.pushQuad(0, ...q, '#ecece8'); b.pushQuad(0, ...[...q].reverse(), '#ecece8'); }
  { const c = [10.6, 1.45, 11.2], R = 1.45; sheet(b, (u, v) => { const t = -PI / 2 + v * PI, a = -u * 2 * PI; return [c[0] + R * cos(t) * cos(a), c[1] + R * sin(t), c[2] + R * cos(t) * sin(a)]; }, 22, 12, (u, v) => { const m = sin(u * 13 + 3 * sin(v * 7)) + sin(v * 11 + u * 5); return m > .8 ? '#d9bdb2' : m > -.2 ? '#c8a69c' : m > -1 ? '#ab8880' : '#93736d'; }); }
  await finishSite(b, { id: 'astro-chungju-goguryeo', clear: 12, name: '충주 고구려천문과학관', en: 'Chungju Goguryeo Astronomy Museum', gu: '충북 충주시', enGu: 'Chungju, Chungbuk', lat: 37.04032, lon: 127.84837, ry, town: false,
    footprint: [[-15.8, -8.6], [27.9, -8.6], [27.9, 5.2], [14, 12], [13, 15], [4, 15], [-15.8, 11]], coll: [[-14.9, -4.7, 3.9, 9.6, 4.5], [1.2, 8.6, 3.9, 10.4, 4.5], [...M, f1], [...S, f2], [8.6, 13.6, 3.5, 7.8, 5.6], [-14.9, -5.9, -4.9, 3.9, 9], [-.9, 4.1, -1.2, 3.2, 7.3], [13.6, 25, -4.6, 3.8, 5]],
    notes: 'Opened in 2008, two floors: exhibition hall, audiovisual room and planetarium below, main observing room with a 600 mm telescope under a dome that opens sideways and an auxiliary observing room above (https://www.ktriptips.com/kor/culture/1689699 and https://info.koreacharts.com/tour/1689699/contents.html). Position, heading, the outline of 30 x 18 m, the roof strip on the west side, the white gallery on the east side and the place of the southern part compared with satellite imagery. Fronts compared with public photographs (https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=e6175de6-f5cc-4b9c-bf93-c33ccf4005e5): low front with a deep ribbed white roof edge, black wall with a strip of windows above it, open entrance, white wall with the name, turquoise dome on a white drum, white box with four louvres, low vault with a timber underside over the terrace, stepped southern part with a rail on top, globe of the Moon and broad low steps. Estimates: all heights and widths (read from proportions), the back and north side, windows there, roof colours and lettering. The emblem on the flag is left out.' });
};

// Gosu Cave visitor building: a long brown block with a green flat roof cut into the slope, a narrow wing that climbs behind it, and wide
// stone stairs to the cave at its far right.
sites['cave-danyang-gosu'] = async () => {
  const b = builder(73), lat = 36.98846, lon = 128.381726, ry = 1.386, brown = '#7b5f4a', pale = '#8d7059', jo = '#5f4838', dark = '#403831', stone = '#a59c8d', glass = '#3a4a51', green = '#5f8a4e', green2 = '#6d8474';
  const [X, Z] = latLonToXZ(lat, lon), G = P => { const h = groundAt([[0, 0], ...P].map(p => { const [a, c] = toWorld(...p, ry); return [X + a, Z + c]; }), false); return h.slice(1).map(v => v - h[0]); };
  const F = .4, f1 = 5, f2 = 9.4, top = 13.6, X0 = -15.2, X1 = 19.3, ZB = -14.8, x2 = 45, Y1 = G([[46, 4]])[0] + .3;
  // main block, back strip a little lower, green roof coat, white line of the kerb between them
  box(b, X0, X1, -9, top, -11.8, 0, brown, { roofHex: green }); box(b, X0, X1 - 2, -9, top - .9, ZB, -11.8, brown, { roofHex: green2 }); parapet(b, rect(X0, X1, -11.8, 0), top, .5, brown, { copeHex: '#8d938a' }); box(b, X0, X1, top, top + .56, -12, -11.7, '#dfe2da');
  const g = wallFrame([X1, 0], [X0, 0]), side = wallFrame([X0, 0], [X0, ZB]), u = x => X1 - x; joints(b, [X0, X1, ZB, 0], F, top, .98, 1.8, jo, [0, 1]);
  for (const f of [g, side]) { const n = round(f.L / 1.8), w = f.L / n; for (let k = 0; k < 13; k++) for (let i = 0; i < n; i++) if (b.rng() < .18) pane(b, f, i * w + .02, (i + 1) * w - .02, F + k * .98 + .02, F + (k + 1) * .98 - .02, .012, pale); }
  // Ground floor on the square: glass doors beside the ticket windows under a small white canopy
  doors(b, g, u(9.4), u(4.6), F, 3); rib(b, g, u(3.6), u(-3.6), F, F + 1, 0, .3, stone); rib(b, g, u(3.8), u(-3.8), F + 1, F + 1.12, 0, .55, dark); pane(b, g, u(3.6), u(-3.6), F + 1.12, F + 2.7, .06, '#d8cba6', LIT); for (let k = 0; k <= 5; k++) rib(b, g, u(3.6) + k * 1.44 - .05, u(3.6) + k * 1.44 + .05, F + 1.12, F + 2.7, 0, .12, dark);
  box(b, -4.4, 10, f1 - 1, f1 - .6, 0, 2.6, '#dcdcd5'); box(b, -4, 9.6, f1 - 1.05, f1 - 1, .4, 2.3, '#e2d6b6', { bucket: LIT }); for (const x of [-4.1, 2.8, 9.7]) lathe(b, x, 2.35, [[.12, -7], [.12, f1 - 1]], dark, { sides: 8 });
  // Museum floors: one long window in a frame, narrow slots, name in raised letters
  { const a = u(10), c = u(-12); rib(b, g, a, c, f1 + .55, f1 + .75, 0, .5, dark); rib(b, g, a, c, f1 + 3.1, f1 + 3.3, 0, .5, dark); for (const k of [a, c - .2]) rib(b, g, k, k + .2, f1 + .55, f1 + 3.3, 0, .5, dark); pane(b, g, a + .2, c - .2, f1 + .75, f1 + 3.1, .05, glass, GLASS); for (let k = a + 1.65; k < c - .5; k += 1.43) pane(b, g, k - .035, k + .035, f1 + .75, f1 + 3.1, .08, dark); }
  for (const x of [13, 16]) { pane(b, g, u(x), u(x) + 1, f2 + .9, f2 + 3, .05, glass, LIT); rib(b, g, u(x) - .1, u(x) + 1.1, f2 + .78, f2 + .9, 0, .16, dark); }
  for (const y of [f1, f2]) for (let k = 1.6; k < 12; k += 3.6) { pane(b, side, k, k + .8, y + .7, y + 3, .05, glass, b.rng() < .4 ? LIT : GLASS); rib(b, side, k - .1, k, y + .6, y + 3.1, 0, .16, dark); rib(b, side, k + .8, k + .9, y + .6, y + 3.1, 0, .16, dark); }
  letters(b, '고수동굴', { x: -2.4, y: f2 + 1.1, z: .02, h: 2.05, hex: '#efe8d8', depth: .22 });
  // Two pale rock shaped pieces on the roof, seen from above only: plain mounds
  for (const [x, z, r] of [[10.3, -10.4, 1.3], [-12.4, -4.8, 1.6]]) for (const [dx, dz, k, h] of [[0, 0, .62, 2], [.7, .3, .42, 1.3], [-.55, .4, .4, 1], [.1, -.6, .36, .8]]) lathe(b, x + dx * r, z + dz * r, [[k * r, top], [k * r * .75, top + h * .45], [k * r * .35, top + h * .8], [.02, top + h]], '#d9c9bd', { sides: 7 });
  // Terrace in front with steps to the square
  box(b, X0, 11, -9, F, 0, 3.6, stone); stairs(b, 1.4, 10.6, 3.6, F - 2.2, F, stone); railing(b, [[X0 + .1, .2], [X0 + .1, 3.5], [1.2, 3.5]], F, '#5b5f60');
  // Stone stairs, 7.6 m wide in three flights with landings, handrails in the middle and at the sides
  const S = [[11, 20], [22, 31], [33, 43.6]], dyAll = Y1 - F, run = S.reduce((v, [a, c]) => v + c - a, 0), hw = [.5, 8.1]; let y = F; const lv = []; const zr = x => hw.map(z => z - (x - 11) * .05);
  const slab = (xa, xb, ya, yb) => { const [a0, a1] = zr(xa), [c0, c1] = zr(xb); b.pushQuad(0, [xa, ya - 9, a1], [xb, yb - 9, c1], [xb, yb + .9, c1], [xa, ya + .9, a1], '#978c7b'); b.pushQuad(0, [xb, yb + .9, c1 - .35], [xa, ya + .9, a1 - .35], [xa, ya, a1 - .35], [xb, yb, c1 - .35], '#978c7b'); b.pushQuad(0, [xa, ya + .9, a1], [xb, yb + .9, c1], [xb, yb + .9, c1 - .35], [xa, ya + .9, a1 - .35], '#b4ab9b'); };
  S.forEach(([a, c], k) => { const n = round((c - a) / .33), h = dyAll * (c - a) / run / n, d = (c - a) / n, ya = y;
    for (let i = 0; i < n; i++) { const x = a + d * i, [z0, z1] = zr(x), t = i % 2 ? stone : '#9d9484'; b.pushQuad(0, [x, y, z0], [x, y, z1], [x, y + h, z1], [x, y + h, z0], '#857b6c'); y += h; b.pushQuad(0, [x, y, z1], [x + d, y, z1], [x + d, y, z0], [x, y, z0], t); }
    slab(a, c, ya, y); lv.push([a, c, ya, y]); const e = S[k + 1]?.[0] ?? 47, [z0, z1] = zr(c); b.pushQuad(0, [c, y, z1], [e, y, z1], [e, y, z0], [c, y, z0], '#aaa293'); slab(c, e, y, y);
    for (const m of [0, .5]) { const Q = x => { const [p, q] = zr(x); return p + .15 + (q - p) * m; }; tube(b, [[a, ya + .95, Q(a)], [c, y + .95, Q(c)], [e, y + .95, Q(e)]], .045, '#5b5f60', { sides: 5 }); for (let i = 0; i <= 4; i++) { const x = a + (c - a) * i / 4, v = ya + (y - ya) * i / 4; tube(b, [[x, v, Q(x)], [x, v + .95, Q(x)]], .035, '#5b5f60', { sides: 4 }); } } });
  // Narrow wing beside the stairs, its green roof climbs with them
  { const z0 = -5.6, z1 = .1, r = x => top - 1.3 + (Y1 + 3.2 - top + 1.3) * (x - X1) / (x2 - X1); prism(b, rect(X1, x2, z0, z1), -4, x => r(x), brown);
    b.pushQuad(0, [X1, r(X1) + .02, z1 - .3], [x2, r(x2) + .02, z1 - .3], [x2, r(x2) + .02, z0 + .3], [X1, r(X1) + .02, z0 + .3], green2); for (const [p, q, hex] of [[z1 - .3, z1 + .12, '#8d938a'], [z0 - .12, z0 + .3, '#dfe2da']]) { b.pushQuad(0, [X1, r(X1) + .4, q], [x2, r(x2) + .4, q], [x2, r(x2) + .4, p], [X1, r(X1) + .4, p], hex); b.pushQuad(0, [X1, r(X1) - .1, q], [x2, r(x2) - .1, q], [x2, r(x2) + .4, q], [X1, r(X1) + .4, q], hex); b.pushQuad(0, [x2, r(x2) - .1, p], [X1, r(X1) - .1, p], [X1, r(X1) + .4, p], [x2, r(x2) + .4, p], hex); }
    b.pushQuad(0, [x2, r(x2) - .1, z1], [x2, r(x2) - .1, z0], [x2, r(x2) + .4, z0], [x2, r(x2) + .4, z1], dark);
    const f = wallFrame([x2, z1], [X1, z1]); for (let k = 0; k < 7; k++) { const x = X1 + 1.6 + k * 3.4, h = r(x) - 2.6; pane(b, f, x2 - x - 1.7, x2 - x, h, h + 1.5, .05, glass, k % 2 ? GLASS : LIT); rib(b, f, x2 - x - 1.8, x2 - x + .1, h - .12, h, 0, .16, dark); }
    const d = wallFrame([33, z1], [31, z1]), v = lv[1][3]; pane(b, d, .3, 1.7, v, v + 2.2, .06, '#d8cba6', LIT); rib(b, d, .1, 1.9, v + 2.2, v + 2.35, 0, .6, dark); } // door half way up, where visitors leave the museum
  await finishSite(b, { id: 'cave-danyang-gosu', name: '단양 고수동굴', en: 'Gosu Cave, Danyang', gu: '충북 단양군', enGu: 'Danyang, Chungbuk', lat, lon, ry, town: false,
    footprint: [[-16, -15.4], [1, -15.4], [2, -17], [5, -17], [6, -15.4], [18, -15.4], [19.5, -7], [47.5, -7], [47.5, 7], [11, 9], [11, 8], [-16, 8]],
    coll: [[X0, X1, ZB, 0, top], [X1, 32, -5.6, .1, top - 1], [32, x2, -5.6, .1, Y1 + 2.5]],
    notes: 'Visitor building below the cave. A visitor account describes a large brown building at the head of a lane of shops, a ticket office with glass doors beside it, a digital museum on two floors, and stone stairs to the cave at its far right that museum visitors join half way up (https://www.jeffersodyssey.com/danyang-south-korea-gosu-cave-the-underground-palace/). Position, heading, the long green flat roof of 35 m, the narrow green roofed wing up the slope and the wide pale stairs on its east side compared with satellite imagery; the mapped outline of 673 m2 has the same shape but lies about 8 m further west. The square with the visitors is on the east side, so the front faces it. Estimates: storey heights, windows, canopy, shade of brown, lettering, number of flights, the pale pieces on the roof, which are only visible from above.' });
};

for (const id of only.length ? only : Object.keys(sites)) await sites[id]();
