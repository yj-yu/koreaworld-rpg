// The shops of 종로58길 behind the stalls, each with the board that hangs there: 건강식품할인매장 with the ginseng, 종로자전거 in letters that peel, the white
// letters of 동양장, 영광서점, the five boards in a row from 한길상사 to 국제동광, 도깨비 낚시, 대호만물백화점. Names, order, colours, sizes and heights were
// read board by board in road view of 2026-07-27 (Kakao, 종로58길); the pictures are drawn by scripts/blender/dongmyo/signs.py. Emblems of makers and
// telephone numbers are left out. The tiled house of 해태유통 and 영광서점 is missing on the map and stands here (its back and depth are an estimate, 추정).
// What lies behind a door is an estimate as well.
import { WIDE, HIGH, PIC } from './dongmyo/signs.js';
import { builder, paint, picture, sheet } from './dongmyo-goods.js';
import { block } from '../visit/market-table.js';
const { atan2, hypot, max, min, round, sin, cos, PI } = Math;
/** left, bottom, right, top of a picture, or of a part of it */
export const uv = (n, a = 0, b = 0, w = 1, h = 1) => { const [x, y, W, H] = PIC[n], e = .7, l = x + e + (W - 2 * e) * a, t = y + H - e - (H - 2 * e) * b; return [l / WIDE, t / HIGH, (l + (W - 2 * e) * w) / WIDE, (t - (H - 2 * e) * h) / HIGH]; };
let kit = null;
export const load = async low => kit ||= await picture(new URL('./dongmyo/signs.webp', import.meta.url).href, low ?? !!globalThis.__game?.mobile?.lowSpecActive);
export function release() { kit?.close?.(); kit = null; }

// One front: line = [s, d] of its left and right end as seen from the street, on the wall of the map's house. out: how far it stands before that wall.
// top: height of the wall we put up. skin: its picture. Along the front, x from the left end in metres:
//   doors [x0, x1, picture, 'open' | 'shut', height]   boards [picture, x0, x1, y0, y1, 'letters'?]   roofs [picture, x0, x1, height, reach, drop]
//   blades [picture, x, y0, y1, width]: boards that stand out from the wall   goods [kind, x, width]: what hangs and lies before the shop by day
export const FRONTS = [
  { id: 'ginseng', line: [[8.1, 14.2], [-.8, 16.2]], out: .8, top: 3.6, skin: 'plaster', doors: [[.3, 4.2, 'health', 'open', 2.5], [4.5, 8.8, 'health', 'open', 2.5]], boards: [['ginseng', .45, 8.75, 5.35, 6.68], ['ginseng2', .3, 4.3, 2.62, 3.3]], roofs: [['blue', -.1, 5, 3.5, 2.3, .95], ['blue', 4.8, 9.2, 3.62, 1.9, .75]], blades: [['suldang', -.35, 5.2, 9, 1.55]], goods: [['hats', 6.4, 2.4]] },
  { id: 'fire', line: [[-3.3, 16.3], [-7.4, 17.4]], out: .5, top: 3.5, skin: 'plaster', doors: [[.3, 3.9, 'socks', 'open', 2.35]], boards: [['bultaneun', .4, 3.4, 2.45, 3.45]], roofs: [] },
  { id: 'whole', line: [[20.5, 15.3], [12, 17.3]], out: .7, top: 4.15, skin: 'plaster', doors: [[.2, 3.7, 'plain', 'shut', 2.5], [3.9, 6.2, 'clothes', 'open', 2.4], [6.4, 8.5, 'goods', 'open', 2.4]], boards: [['banner', .3, 5.4, 3.1, 4.12], ['wholesale', 5.6, 8.3, 3.2, 4.12], ['karaoke', 6.4, 8.5, 2.45, 3.15, 'letters'], ['embroid', .9, 6.5, 4.9, 5.85, 'letters']], roofs: [['tin', 0, 3.7, 3.1, 1.3, .35], ['red', 3.7, 7.2, 3.15, 1.7, .6]], blades: [['wholesaleB', .1, 3.9, 6, .76], ['karaokeB', 8.75, 3.75, 5.95, .68], ['inn', 8.75, 2.6, 3.65, .68]], goods: [['shoes', 5, 1.8]] },
  { id: 'bikes', line: [[37.6, 9.8], [25.6, 10.5]], out: .2, top: 3.55, skin: 'plaster', doors: [[.3, 2.2, 'worn', 'shut', 2.35], [2.3, 4.2, 'plain', 'shut', 2.35], [4.8, 6.5, 'plain', 'shut', 2.35], [6.6, 8.3, 'worn', 'shut', 2.35], [9.1, 11.3, 'plain', 'shut', 2.35]], boards: [['alton', .15, 4.25, 2.62, 3.44], ['bicycle', 4.7, 8.5, 2.6, 3.4], ['gugu', 9, 11.6, 2.62, 3.36]], roofs: [], tarp: [0, 12, 3.55, 3.2, .5] },
  { id: 'hotel', line: [[50.1, 13.7], [37.9, 13.4]], out: .7, top: 2.95, skin: 'slate', doors: [[3.2, 6.2, 'soup', 'glass', 2.45], [6.4, 9.4, 'soup', 'glass', 2.45]], brick: [0, 2.9], boards: [['hotel', .15, 3, 3.1, 3.7, 'letters', .72], ['cheap', 3.5, 5.15, 3.14, 3.64, 0, .72], ['gukbap', 5.35, 9.75, 3.08, 3.72, 'letters', .72]], roofs: [['green', 2.9, 10.2, 2.98, 1.6, .55]], blades: [['gukbapB', 12.05, 4.9, 6.5, .72], ['dongB', 12.05, 7.1, 9.6, .85]], lamp: [6.4, 3.1] },
  { id: 'books', line: [[67.1, 13.2], [56.1, 13.2]], out: 0, top: 13.2, skin: 'beige', house: 8.8, doors: [[.5, 3.1, 'worn', 'shut', 2.5], [3.3, 5.9, 'socks', 'open', 2.5], [6.1, 10.9, 'bookshop', 'open', 2.6]], boards: [['blank', .55, 3, 2.75, 3.6], ['haetae', 3.15, 5.95, 2.72, 3.78], ['books', 6, 10.95, 2.68, 3.86]], roofs: [['pink', .1, 5.9, 2.7, 1.9, .6], ['pink', 5.9, 11.1, 2.66, 1.7, .5]], goods: [['hats', 4.5, 1.8], ['books', 8.4, 3.6]] },
  { id: 'row', line: [[81.7, 16.8], [67.3, 15.2]], out: .8, top: 4.35, skin: 'plaster', doors: [[.3, 2.7, 'tools', 'open', 2.6], [3, 5.5, 'striped', 'shut', 2.6], [5.8, 8.5, 'clothes', 'open', 2.6], [8.7, 11.4, 'clothes', 'open', 2.6], [11.6, 14.2, 'goods', 'open', 2.6]], boards: [['hangil', .2, 2.95, 2.95, 3.92], ['seoul', 3.05, 5.75, 2.95, 3.92], ['keny', 5.9, 8.65, 2.95, 3.92], ['kure', 8.7, 11.45, 2.95, 3.92], ['kukje', 11.5, 14.3, 2.95, 3.92]], roofs: [['teal', -.2, 3, 2.9, 2, .75], ['teal', 5.7, 8.7, 2.85, 1.7, .6], ['teal', 8.7, 14.5, 2.92, 2.1, .75]], goods: [['clothes', 7.1, 2.4], ['clothes', 10, 2.4], ['junk', 12.9, 2]] },
  { id: 'fish', line: [[95.1, 12.6], [89.9, 12.6]], out: .6, top: 4.7, skin: 'tarp', doors: [[.3, 2.5, 'rods', 'open', 2.35], [2.7, 5, 'rods', 'open', 2.35]], boards: [['fishing', .35, 4.95, 2.66, 4.62]], roofs: [['pink', .2, 5.2, 2.6, 1, .35]], blades: [['fishingB', .1, 5, 6.9, .92]], goods: [] },
  { id: 'corner', line: [[89.7, 12.6], [87.7, 15.2]], out: .6, top: 4.7, skin: 'tarp', doors: [[.3, 2.2, 'rods', 'open', 2.35]], boards: [['fishing', .08, 2.45, 2.72, 3.75]], roofs: [] },
  { id: 'old', line: [[87.3, 15.9], [85.5, 18.6]], out: .3, top: 3.9, skin: 'plaster', doors: [[.4, 2.8, 'tools', 'open', 2.3]], boards: [['antiques', .15, 3.05, 2.7, 3.65]], roofs: [] },
  { id: 'daeho', line: [[109.2, 11.9], [95.7, 13.2]], out: .8, top: 5, skin: 'tarp', doors: [[.4, 3, 'plain', 'shut', 2.5], [3.3, 6.2, 'worn', 'shut', 2.5], [6.9, 9.8, 'tools', 'open', 2.5], [10, 13.2, 'striped', 'shut', 2.5]], boards: [['rice', .7, 2.5, 3.5, 4.3], ['dvd', 2.7, 6.1, 3.5, 4.48], ['daeho', 7, 13.3, 3.95, 4.84]], roofs: [['pink', 0, 6.4, 3.05, 1.5, .5], ['tin', 6.4, 13.5, 3, 1.5, .4]], windows: [[8, 9, 3.1, 3.75], [11.6, 12.6, 3.1, 3.75]], goods: [['junk', 8.3, 2.4]] },
];
// 난계로28길, across from the Folk Flea Market: the steel shed of (주)진영단열 and 진영씨앤아이 (road view of 2026-07-17, Kakao)
export const SHED = [{ id: 'shed', line: [[91.5, 5.4], [77, 6.35]], out: .55, top: 8.6, skin: 'metal', doors: [[.9, 4.9, 'gate', 'shut', 4.1], [8.6, 13.4, 'gate', 'shut', 4.1]], boards: [['pipe', .3, 6.2, 6.1, 7.6], ['glasswool', 6.7, 14.2, 6.35, 7.85]], roofs: [['tin', .5, 5.4, 5.1, 1, .25], ['tin', 8.2, 13.9, 5.1, 1, .25]] },
  // the tiled office house beside it: no boards at all in reality
  { id: 'tiled', line: [[121.4, 9.2], [96.3, 9.35]], out: .5, top: 4.7, skin: 'brown', doors: [[1, 4.6, 'entry', 'glass', 2.8], [5.6, 9.2, 'entry', 'glass', 2.8], [10.3, 13.9, 'gate', 'shut', 2.8], [15, 18.6, 'entry', 'glass', 2.8], [20, 23.6, 'entry', 'glass', 2.8]], boards: [], roofs: [] }];
const LIT = { plain: (q => [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2, (q[0] + q[2]) / 2, (q[1] + q[3]) / 2])(uv('white')), uv };
/** where the fronts stand, for the ground that is kept free of what the map hangs there (floor.js) */
export const covers = (S, list = FRONTS) => { const L = list.map(f => { const [[a, b], [c, e]] = f.line, l = hypot(c - a, e - b); return { a, b, c: (c - a) / l, e: (e - b) / l, l, top: max(f.top, ...f.boards.map(q => q[4]), f.id === 'hotel' ? 12 : 0) + .5 }; }); return (x, z, h = 0) => { const [s, d] = S.of(x, z); if (s < -9 || s > 111 || d < 3.5 || d > 20) return false; return L.some(q => { const m = (s - q.a) * q.c + (d - q.b) * q.e, n = (d - q.b) * q.c - (s - q.a) * q.e; return h < q.top && m > -1 && m < q.l + 1 && Math.abs(n) < 2.6; }); }; };

export function* fronts(K, S, { night, list = FRONTS, more, name = 'market-dongmyo-fronts' }) {
  const { THREE } = K, T = builder(THREE, LIT), solid = [], doors = [], down = [];
  for (const f of list) {
    const [L, R] = f.line.map(q => S.P(...q)), w = hypot(R[0] - L[0], R[1] - L[1]), dx = (R[0] - L[0]) / w, dz = (R[1] - L[1]) / w, yaw = atan2(-dz, dx), nx = sin(yaw), nz = cos(yaw), o = f.out, W = (x, z) => [L[0] + dx * x + nx * z, L[1] + dz * x + nz * z];
    const g = [.1, .3, .5, .7, .9].map(k => K.ground(...W(w * k, o + .6))), y = g.reduce((a, b) => a + b) / 5, foot = min(...g) - y - .25; T.at(L[0], y, L[1], yaw);
    const face = (n, x0, x1, y0, y1, z, hex = 0xffffff, q = uv(n)) => T.quad([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], hex, q);
    /** a wall with pictures of size m set side by side */
    const wall = (n, x0, x1, y0, y1, z, m = 2.4, hex = 0xffffff) => { for (let a = x0; a < x1 - .01; a += m) for (let b = y0; b < y1 - .01; b += m) { const c = min(x1, a + m), e = min(y1, b + m); face(n, a, c, b, e, z, hex, uv(n, 0, 0, (c - a) / m, (e - b) / m)); } };
    const cheek = (n, x, y0, y1, z0, z1, m = 2.4, hex = 0xd8d8d8, turn = x > w / 2) => { for (let a = z0; a < z1 - .01; a += m) for (let b = y0; b < y1 - .01; b += m) { const c = min(z1, a + m), e = min(y1, b + m), p = [[x, b, a], [x, b, c], [x, e, c], [x, e, a]]; T.quad(turn ? [p[1], p[0], p[3], p[2]] : p, hex, uv(n, 0, 0, (c - a) / m, (e - b) / m)); } };
    // the wall round the doors
    const D = [...f.doors].sort((a, b) => a[0] - b[0]), big = f.skin === 'beige' ? 2.4 : 1.9, H = max(...D.map(q => q[4])); let x = 0; for (const q of D) { wall(f.skin, x, q[0], foot, H, o, big); if (q[4] < H) wall(f.skin, q[0], q[1], q[4], H, o, big); x = q[1]; } wall(f.skin, x, w, foot, H, o, big); wall(f.skin, 0, w, H, f.top, o, big); if (f.brick) wall('brick', ...f.brick, foot, 2.4, o + .02, 1.1);
    const back = f.house ? -f.house : -.1; cheek(f.skin, 0, foot, f.top, back, o, big); cheek(f.skin, w, foot, f.top, back, o, big); T.quad([[0, f.top, o], [w, f.top, o], [w, f.top, back], [0, f.top, back]], 0x8d8d88);
    T.box(0x77797a, w / 2, f.top - .03, o - .02, w + .06, .07, .1);
    if (f.house) { // the tiled house of four floors: windows in two of them as they are, the third with paper stuck behind the panes, a ledge under the roof
      T.quad([[w, foot, back], [0, foot, back], [0, f.top, back], [w, f.top, back]], 0xb5ad9b); T.box(0xcfc6aa, w / 2, f.top, o - .15, w + .2, .35, .45);
      for (const [fl, n] of [[4.45, 'pane'], [7.35, 'paneart'], [10.2, 'pane']]) for (let i = 0; i < 6; i++) { const c = .95 + i * (w - 1.9) / 5, art = n === 'paneart' && i === 2; face(n, c - .52, c + .52, fl, fl + 1.35, o + .012, 0xffffff); T.box(0xbdb69c, c, fl - .09, o + .03, 1.2, .08, .1); if (art) face('modern', c + .12, c + .5, fl + .1, fl + 1.25, o + .03); }
      for (const a of [.15, w - .15]) T.bar(0x8a8674, [a, .1, o + .07], [a, f.top, o + .07], .045, 6); T.bar(0x6f7274, [w * .42, 7.2, o], [w * .42, 6.9, o + .38], .1, 8); T.bar(0x6f7274, [w * .42, 6.92, o + .36], [w * .42, 6.2, o + .4], .1, 8); }
    for (const q of f.windows || []) face('pane', q[0], q[1], q[2], q[3], o + .015);
    yield;
    // doors: a shutter that is down, or an opening with the shop behind it
    for (const [x0, x1, n, how, h] of f.doors) {
      const m = (x0 + x1) / 2, deep = min(.75, o - .1), put = z => { const k = max(1, round((x1 - x0) / (n === 'soup' ? 3 : n === 'entry' ? 4 : 2.4))); for (let i = 0; i < k; i++) face(n, x0 + (x1 - x0) * i / k, x0 + (x1 - x0) * (i + 1) / k, how === 'open' ? 0 : foot, h, z); };
      for (const a of [x0, x1]) T.box(0x8f9394, a, foot, o + .01, .07, h - foot, .08); T.box(0x9a9d9e, m, h - .02, o + .02, x1 - x0, .16, .12);
      if (how !== 'open') { put(o - .06); continue; }
      down.push([L[0], y, L[1], yaw, x0, x1, h, o - .05]); const z = f.house ? o - .8 : o - deep + .02; put(z); T.quad([[x0, h, o], [x1, h, o], [x1, h, z], [x0, h, z]], 0x4a4743); T.quad([[x0, .02, o], [x1, .02, o], [x1, .02, z], [x0, .02, z]], 0x7d7a74); for (const a of [x0, x1]) T.quad([[a, 0, z], [a, 0, o], [a, h, o], [a, h, z]], 0x57534d);
      face('glow', m - .5, m + .5, h - .12, h - .08, z + .02, 0xfff1d8);
    }
    // boards: a flat box a hand deep on two rails, or single letters of sheet metal, 8 cm deep
    for (const [n, x0, x1, y0, y1, how, z0 = f.id === 'whole' && n === 'embroid' ? .14 : f.id === 'ginseng' && n === 'ginseng' ? .02 : o] of f.boards) {
      if (how) { for (let i = 0; i < 5; i++) face(n, x0, x1, y0, y1, z0 + .03 + i * .016, i < 4 ? 0x6b6b6a : 0xffffff); for (const h of [.3, .7]) T.bar(0x55585b, [x0, y0 + (y1 - y0) * h, z0 + .025], [x1, y0 + (y1 - y0) * h, z0 + .025], .014, 4); continue; }
      const z = z0 + (n === 'daeho' || n === 'gugu' || n === 'bicycle' ? .06 : .13); T.box(0xb9bbb8, (x0 + x1) / 2, y0, z - .06, x1 - x0, y1 - y0, .11, { low: true }); face(n, x0, x1, y0, y1, z);
    }
    for (const [n, a, y0, y1, q] of f.blades || []) { const z = o + .22, t = .06; for (const h of [y0 + .25, y1 - .25]) T.bar(0x6a6d70, [a, h, min(0, o - .6)], [a, h, z], .022, 5); T.box(0xc7c9c8, a, y0, z + q / 2, t * 2, y1 - y0, q, { low: true }); const u = uv(n), e = t + .004; T.quad([[a - e, y0, z], [a - e, y0, z + q], [a - e, y1, z + q], [a - e, y1, z]], 0xffffff, u).quad([[a + e, y0, z + q], [a + e, y0, z], [a + e, y1, z], [a + e, y1, z + q]], 0xffffff, u); if (n === 'suldang') T.bar(0x5f6265, [a, foot, o + .1], [a, y1, o + .1], .06, 7); }
    // awnings: cloth on a frame, scalloped edge, arms to the wall
    for (const [n, x0, x1, h, far, drop] of f.roofs || []) {
      const k = max(1, round((x1 - x0) / 1.1)), z = o + far, e = h - drop; for (let i = 0; i < k; i++) { const a = x0 + (x1 - x0) * i / k, b = x0 + (x1 - x0) * (i + 1) / k, m = o + far * .5, hm = (h + e) / 2 - .05, q = uv(n, 0, .5, 1, .5), p = uv(n, 0, 0, 1, .5); T.quad([[a, hm, m], [b, hm, m], [b, h, o], [a, h, o]], 0xffffff, q).quad([[a, e, z], [b, e, z], [b, hm, m], [a, hm, m]], 0xffffff, p).quad([[a, e - .2 - .03 * (i % 2), z + .01], [b, e - .2 - .03 * (i % 2 ^ 1), z + .01], [b, e, z], [a, e, z]], 0xe9e9e9, uv(n, 0, 0, 1, .3)); }
      T.bar(0xb5b8ba, [x0, e, z - .02], [x1, e, z - .02], .02, 5); for (const a of [x0 + .08, x1 - .08]) T.bar(0xa9acae, [a, e, z - .03], [a, h - .75, o], .016, 5);
    }
    if (f.tarp) { const [x0, x1, h, deep, rise] = f.tarp, k = 6; for (let i = 0; i < k; i++) { const a = x0 + (x1 - x0) * i / k, b = x0 + (x1 - x0) * (i + 1) / k, H = i => h + rise * (.5 + .4 * sin(i * 2.1)); T.quad([[a, h - .04, o + .12], [b, h - .04, o + .12], [b, H(i + 1), o - deep * .5], [a, H(i), o - deep * .5]], 0xffffff, uv('tarp')).quad([[a, H(i), o - deep * .5], [b, H(i + 1), o - deep * .5], [b, h, o - deep], [a, h, o - deep]], 0xe4e4e4, uv('tarp')); T.turn(0x26272a, a + .9, H(i) * .5 + h * .5, o - .55, [[.3, 0], [.32, .09], [.18, .11]], 10); } }
    if (f.lamp) { const [a, z] = f.lamp, e = z + o, q = uv('lolly'); T.bar(0x9da1a3, [a - .55, foot, e], [a - .55, 3.6, e], .035, 6); const c = 14; for (const s of [-1, 1]) T.quad([[a - .5, 2.15, e + s * .08], [a + .5, 2.15, e + s * .08], [a + .5, 3.15, e + s * .08], [a - .5, 3.15, e + s * .08]], 0xffffff, s > 0 ? q : [q[2], q[1], q[0], q[3]]); for (let i = 0; i < c; i++) { const p = [i, i + 1].map(j => [a + cos(j / c * 2 * PI) * .485, 2.65 + sin(j / c * 2 * PI) * .485]); T.quad([[...p[0], e + .08], [...p[0], e - .08], [...p[1], e - .08], [...p[1], e + .08]], 0xd9d6d0); } }
    solid.push(block([[0, back], [w, back], [w, o], [0, o]].map(p => W(...p)), y + f.top)); for (const [kind, a, l] of f.goods || []) { const [gx, gz] = W(a, o + .55); doors.push({ kind, w: l, x: gx, z: gz, y: K.ground(gx, gz), yaw, f: f.id }); }
    yield;
  }
  more?.(T, uv);
  // last in the mesh: the shutters that come down over every open shop when the market has closed
  const day = T.mark; for (const [X, Y, Z, yaw, x0, x1, h, z] of down) { T.at(X, Y, Z, yaw); const u = uv((x0 * 7 | 0) % 3 ? 'plain' : 'worn'); T.quad([[x0, -.06, z], [x1, -.06, z], [x1, h, z], [x0, h, z]], 0xffffff, u); } const all = T.mark;
  const mesh = K.show(T.finish(name, paint(THREE, sheet(THREE, kit), night, 'fronts', uv)));
  mesh.geometry.setDrawRange(0, day); return { mesh, solid, doors, shut(on) { mesh.geometry.setDrawRange(0, on ? all : day); } };
}
