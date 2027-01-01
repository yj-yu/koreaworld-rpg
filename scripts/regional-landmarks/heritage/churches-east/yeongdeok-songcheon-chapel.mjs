// Songcheon Chapel, Yeongdeok (early 1950s, built with help of the American mission): white boarded hall under a low blue
// metal roof, and in front of it a steep gabled porch whose timber frame forms a cross.
//   node scripts/regional-landmarks/heritage/churches-east/yeongdeok-songcheon-chapel.mjs
import { addKoreanPine } from '../../../lib/heritage-park-kit.mjs';
import { letters } from '../../../lib/modern-kit.mjs';
import { finish, source } from './parts-finish.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { box, fill, joints, pierce } from './parts-walls.mjs';
import { glaze, leaves } from './parts-openings.mjs';
import { slope } from './parts-roofs.mjs';
import { board, flight, shrub, terrace } from './parts-yard.mjs';

const k = new Kit({ seed: 288, rough: .85 }), { PI, abs } = Math, W = '#eceae5', LINE = '#c4c2bc', OAK = '#a65a30', ROOF = '#2f6f86', SEAM = '#3d8199', win = { frame: '#5a5d5c', glass: '#38454a', d: .08, edge: .05 };
const X = 4.2, ZB = -6.4, ZF = 4.7, L = (ZF - ZB) / 2, zc = (ZB + ZF) / 2, y0 = .3, eave = 3.15, ridge = 5.25, over = .55, top = x => ridge - abs(x) * (ridge - eave) / X;
const boards = (f, P, H) => joints(f, P, H, { h: .19, t: .018, y0: y0 + .19, hex: LINE, upright: false }); // lap joints of the weatherboards

// ---- hall ---------------------------------------------------------------------------------------------------------------
for (const s of [1, -1]) {
  const f = k.at(s * X, zc, s * PI / 2), at = v => -s * (v - zc), zs = s < 0 ? [2.4, .1, -2.2] : [2.6, .2, -2.2, -4.7], H = zs.map(v => box(at(v), 1.2, 1.05, 1.5)), D = s < 0 ? [box(at(-5), y0, .9, 2.05)] : [], P = [[-L, y0], [L, y0], [L, eave], [-L, eave]];
  pierce(f, P, [...H, ...D], W, { t: .12 }); boards(f, P, [...H, ...D].map(([a, b, c]) => [[a[0] - .1, a[1] - .1], [b[0] + .1, b[1] - .1], [c[0] + .1, c[1] + .1], [a[0] - .1, c[1] + .1]]));
  H.forEach((p, i) => { glaze(f, p, { ...win, nv: 2, nh: 3, rows: [.66], lit: i === 1, glass: i === 1 ? '#8d8260' : win.glass }); for (const e of [-1, 1]) f.box(at(zs[i]) + e * .57 - .05, at(zs[i]) + e * .57 + .05, 1.1, 2.78, 0, .04, '#d8d6d0', { skip: 'nb' }); f.box(at(zs[i]) - .64, at(zs[i]) + .64, 1.1, 1.2, 0, .09, '#d8d6d0', { skip: 'n' }); });
  if (D.length) { leaves(f, at(-5), y0, .9, 2.05, { n: 1, hex: '#8d9794', d: .1, panels: [[.08, .5, 'panel'], [.55, .93, 'glass']] }); f.poly([[at(-5) - .7, 2.5, .75], [at(-5) + .7, 2.5, .75], [at(-5) + .7, 2.72, 0], [at(-5) - .7, 2.72, 0]], ROOF); for (const e of [-1, 1]) f.beam([at(-5) + e * .6, 2.1, 0], [at(-5) + e * .6, 2.5, .65], .05, .05, OAK); flight(f.at(at(-5), .28), -.6, .6, 0, y0 - .05, -.35, { hex: '#a8a49a', deep: 1 }); }
  for (const v of [3.6, -3.4]) f.box(at(v) - .13, at(v) + .13, .02, .16, .3, .32, '#4a4a46', { skip: 'nb' }); // vents of the crawl space
  f.beam([-L - .4, eave - .24, over - .06], [L + .4, eave - .24, over - .06], .06, .18, OAK, { ends: 'both' }); for (let i = 0; i <= 10; i++) f.box(-L + 2 * L * i / 10 - .04, -L + 2 * L * i / 10 + .04, eave - .3, eave - .2, 0, over - .1, OAK, { skip: 'n' });
  const e = X + over, o = { hex: ROOF, seam: SEAM, pitch: .42, rise: .03, t: .09, soffit: '#b98a5f', fascia: '#28596b' }, A = [s * e, top(e) + .06, s * (ZF + .45)], B = [s * e, top(e) + .06, s * (ZB - .45)];
  slope(k, s > 0 ? [A, B, [0, ridge + .08, ZB - .45], [0, ridge + .08, ZF + .45]] : [[-e, A[1], ZB - .45], [-e, A[1], ZF + .45], [0, ridge + .08, ZF + .45], [0, ridge + .08, ZB - .45]], o);
}
k.beam([0, ridge + .11, ZB - .47], [0, ridge + .11, ZF + .47], .34, .07, '#28596b', { ends: 'both', under: false });
for (const [f, front] of [[k.at(0, ZF), true], [k.at(0, ZB, PI), false]]) {
  const P = [[-X, y0], [X, y0], [X, eave], [0, ridge], [-X, eave]]; fill(f, P, 0, W); boards(f, P, front ? [box(0, 0, 4.3, 3), [[-2.6, 3], [2.6, 3], [0, 5.6]]] : []);
  for (const e of [-1, 1]) f.beam([e * (X + over), top(X + over) - .1, .42], [0, ridge - .1, .42], .06, .24, OAK, { ends: 'both' }); for (const x of [-2.9, 2.9]) f.box(x - .06, x + .06, top(x) - .36, top(x) - .22, 0, .42, OAK, { skip: 'n' }); // rake boards and purlin ends
}
terrace(k, [[-X - .28, ZB - .28], [X + .28, ZB - .28], [X + .28, ZF + .28], [-X - .28, ZF + .28]], y0 - .04, { deep: 4, top: '#a5a096', side: '#9a8f82', rim: '#aaa59a' });

// ---- porch ----------------------------------------------------------------------------------------------------------------
{
  const w = 2.1, z = 6.35, f = k.at(0, z), H = 5.55, E = 2.95, ey = 2.62, up = x => H - abs(x) * (H - ey) / E, y1 = 2.72, D = [box(0, y0, 1.9, 2.2), box(0, 3.12, .92, .92)];
  pierce(f, [[-w, y0], [w, y0], [w, up(w) - .1], [0, H - .12], [-w, up(w) - .1]], D, W, { t: .12 }); for (const s of [1, -1]) { const g = k.at(s * w, (ZF + z) / 2, s * PI / 2), P = box(0, y0, z - ZF, up(w) - y0 - .1); fill(g, P, 0, W); boards(g, P, []); }
  // Aluminium sliding doors, the attic window and the timber frame that crosses above it.
  for (const s of [-1, 1]) { fill(f, box(s * .475, y0 + .04, .93, 2.14), -.1 + (s > 0 ? .03 : 0), '#b9bcbb'); fill(f, box(s * .475, y0 + .68, .82, 1.42), -.085 + (s > 0 ? .03 : 0), s > 0 ? '#8d8260' : '#3b4a4f', s > 0 ? 2 : 1); fill(f, box(s * .475, y0 + .12, .8, .48), -.085 + (s > 0 ? .03 : 0), '#a5a9a8'); }
  glaze(f, D[1], { ...win, nv: 2, nh: 1, glass: '#3e5a78', frame: OAK }); const bar = (a, b, p, q, d = .08) => f.box(a, b, p, q, 0, d, OAK, { skip: 'n', amt: .05 });
  for (const s of [-1, 1]) { bar(s * (w - .07) - .07, s * (w - .07) + .07, y0, 3.2); bar(s * 1.01 - .06, s * 1.01 + .06, y0, 2.52); bar(s * .53 - .07, s * .53 + .07, 2.88, 4.14); }
  bar(-w - .1, w + .1, 2.5, 2.74, .11); bar(-w, w, 2.98, 3.1); bar(-.6, .6, 4.04, 4.16); bar(-1.05, 1.05, 4.16, 4.26, .1); bar(-w, w, y0, y0 + .08); bar(-.075, .075, 4.26, H - .2, .1); bar(-.5, .5, 4.72, 4.84, .1);
  f.box(-.78, .78, 2.62, 2.96, .1, .17, '#ece5d3', { skip: '' }); letters(k.b, '송천예배당', { y: 2.69, z: z + .172, h: .2, hex: '#3c2f26', depth: .015, weight: .14 });
  const zf = z + .85, o = { hex: ROOF, seam: SEAM, pitch: .42, rise: .03, t: .09, soffit: '#b98a5f', fascia: '#28596b' }, zb = ZF - 1.7; slope(k, [[E, ey, zf], [E, ey, zb], [0, H + .04, zb], [0, H + .04, zf]], o); slope(k, [[-E, ey, zb], [-E, ey, zf], [0, H + .04, zf], [0, H + .04, zb]], o); k.beam([0, H + .08, zb], [0, H + .08, zf + .02], .3, .07, '#28596b', { ends: 'both', under: false });
  for (const s of [-1, 1]) { k.beam([s * (E + .02), ey - .15, zf - .05], [0, H - .12, zf - .05], .08, .3, OAK, { ends: 'both' }); k.beam([s * (w + .1), 2.6, z], [s * (E - .3), 2.78, z + .02], .1, .1, OAK, { ends: 'both' }); k.beam([s * E * .98, ey - .16, ZF], [s * E * .98, ey - .16, zf], .07, .16, OAK, { ends: 'both' }); }
  k.box(-.14, .14, H - .1, H + .24, zf - .14, zf + .04, OAK, { skip: '' }); k.box(-w - .14, -w - .02, 2.1, 2.42, z - .3, z - .1, '#3b3d3e', { skip: '' });
  k.box(-w - .35, w + .35, -3.2, y0 - .02, ZF, z + .75, '#a3a097', { skip: 'nb' }); flight(k, -w - .35, w + .35, z + .75, y0 - .02, -.3, { hex: '#97948b', rise: .17, tread: .34, deep: 2.6 });
}
addKoreanPine(k.b, { x: -7.2, y: -.1, z: 8.2, scale: 1.05, leanX: .5, leanZ: .1, seed: 17, detail: 'low' }); shrub(k, 5.6, 2.6, 0, .6, { h: .6, seed: 4 }); shrub(k, 5.7, 1.2, 0, .5, { h: .5, seed: 6 }); board(k, 4.4, 7.4, 0, -.3, { w: 1.2 });

await finish(k, {
  id: 'yeongdeok-songcheon-chapel', name: '영덕 송천예배당', en: 'Songcheon Chapel, Yeongdeok', gu: '영덕', enGu: 'Yeongdeok', lat: 36.556436, lon: 129.405197, ry: PI / 2, near: 1000, night: .8,
  footprint: [[-4.8, -7], [4.8, -7], [4.8, 5.3], [3.1, 7.6], [-3.1, 7.6], [-4.8, 5.3]], coll: [[-X, X, ZB, ZF, 4.5], [-2.1, 2.1, ZF, 6.35, 5]],
  notes: source(288, '79/0002880000000/37') + ': hall of a village church built in the early 1950s with American mission money, long from east to west, 99 m2, with a gabled porch whose timber frame shows a cross. Position and size from the regional map (9 x 11.5 m) and the documented area. Porch, blue metal roof, white boards, three side windows and the side door follow the official photographs. The front is taken to face east from the light in them. The right side, the back and the board texts are estimated.',
});
