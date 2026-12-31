// What stands in the lane of Yeongcheon Market besides its shops: both gates, floor, outer wall and sheet roofs, the
// doughnut shop and the snack counter. Sources and estimates: yeongcheon-plan.js.
import * as Y from './yeongcheon-plan.js';
import { CLOTH, WORDS } from './yeongcheon-signs.js';
const { sin, cos, PI, min, max, hypot, atan2, sign, abs, floor } = Math, { at, chance } = Y;
const STEEL = '#8d9294', DARK = '#33322f', WHITE = '#eceae3', FLOUR = '#efe8d6', FRIED = ['#cf9348', '#c28238', '#d9a45a', '#b87430', '#d3994f'];

// ---- the two gates. Seen from outside: x to the right, z towards the street. side 1: the low wing on the right (big road), -1: on the left (north)
const STRIPE = { blue: '#7cc3d2', yellow: '#efb23c', cream: '#f3cfb4', salmon: '#ee9466' };
function gate(T, p, y, side) {
  const M = x => x * side, yaw = p.yaw, bend = (hex, x0, x1, y0, h, z = 0) => { // a curved slat: hangs out at its lower edge
    const a = min(M(x0), M(x1)), b = max(M(x0), M(x1)); T.quad(hex, [a, y0, z + .12], [b, y0, z + .12], [b, y0 + h * .55, z + .09], [a, y0 + h * .55, z + .09]).quad(hex, [a, y0 + h * .55, z + .09], [b, y0 + h * .55, z + .09], [b, y0 + h, z + .01], [a, y0 + h, z + .01]).quad('#8b7a68', [a, y0, z], [b, y0, z], [b, y0, z + .16], [a, y0, z + .16]); };
  T.at(p.x, y, p.z, yaw);
  const L = -4.75, R = .55, WING = 4.7, LOW = 4.35, TOP = 9.35, mid = (L + R) / 2, half = (R - L) / 2, arch = 1.92, spring = 6.65, rise = 1.72;
  T.use('steel'); for (const x of [L + .1, WING - .1]) T.box('#3b3d3f', M(x), 0, -.32, .16, x > R ? LOW + 2.4 : TOP - 1, .16); T.box('#3b3d3f', M((L + WING) / 2), LOW - .05, -.32, WING - L, .12, .12);
  for (const x of [L + .1, WING - .1]) T.box('#6f6d68', M(x), 0, -.32, .34, .55, .34);
  // back sheet of the main panel and of the wing
  T.use('board', .1).box(WHITE, M(mid), LOW + .45, -.14, half * 2, 4.2, .2).box(WHITE, M((R + WING) / 2), LOW, -.12, WING - R, 2.62, .2);
  // stripes: left strip, right strip and the steps over the wing
  const H = .58, y1 = LOW + .5; [STRIPE.salmon, STRIPE.cream, STRIPE.yellow, STRIPE.blue].forEach((c, k) => { bend(c, L, L + .72, y1 + k * H, H * .94); bend(c, R - .72, R, y1 + k * H + (k ? 0 : 0), H * .94); });
  for (let k = 0; k < 4; k++) bend(STRIPE.salmon, R + k * 1.03 + .02, R + (k + 1) * 1.03, LOW + 1.66, H * .94, -.02); for (let k = 0; k < 3; k++) bend(STRIPE.cream, R + k * 1.03 + .02, R + (k + 1) * 1.03, LOW + 1.66 + H, H * .94, -.02); for (let k = 0; k < 2; k++) bend(STRIPE.yellow, R + k * 1.03 + .02, R + (k + 1) * 1.03, LOW + 1.66 + H * 2, H * .94, -.02); bend(STRIPE.blue, R + .02, R + .8, LOW + 1.66 + H * 3, H * .94, -.02);
  // white grey fins behind the steps
  T.use('wall'); [5.2, 4.75, 4.45, 4.05, 3.7, 3.3, 2.95, 2.6].forEach((h, k) => T.box('#c9cdcc', M(R + .3 + k * .52), LOW + 1.4, -.5, .1, h - 1.6, .42));
  // the red gate of independence: raised corners, five openings, its lower edge an arch
  const O = [], turn = side < 0 ? q => q.map(([a, b]) => [-a, b]).reverse() : q => q; O.push([L, spring - .1]); for (let k = 0; k <= 14; k++) { const a = PI - k * PI / 14; O.push([mid + cos(a) * (arch + .02), spring + sin(a) * rise]); } O.push([R, spring - .1], [R, TOP + .05], [R - .62, TOP + .05], [R - .62, TOP - .42], [L + .62, TOP - .42], [L + .62, TOP + .05], [L, TOP + .05]);
  T.use('board', .22).poly('#dd4a1c', turn(O), .3, .3, '#b83a14'); for (let k = 0; k < 5; k++) T.face('#fbf3e4', M(mid + (k - 2) * .66), TOP - .85, .306, .42, .34);
  // the white field with the name
  const F = [[mid - arch, LOW + .45]]; F.push([mid + arch, LOW + .45]); for (let k = 0; k <= 16; k++) { const a = k * PI / 16; F.push([mid + cos(a) * arch, spring + sin(a) * rise]); }
  T.use('board', .3).poly('#f4f3ee', turn(F), .2, .16, '#c9c7c0'); const ink = '#2b211d', m = M(mid);
  T.text('독립문', 'black', ink, m, 7.2, .225, 1.02, '#f4f3ee', { px: 100, most: 2.4, tall: 1.18 }).text('영천시장', 'black', ink, m, 6.08, .225, 1.02, '#f4f3ee', { px: 100, most: 3.2, tall: 1.18 }).text('Yeongcheon', 'gothic', ink, m, 5.42, .21, .24, '#f4f3ee', { px: 40 }).text('Traditional Market', 'gothic', ink, m, 5.16, .21, .22, '#f4f3ee', { px: 40 });
  T.box('#eae8e1', M((R + WING) / 2 + .03), LOW, .02, WING - R - .1, 1.62, .16).text('환영합니다', 'heavy', ink, M(R + 2.1), LOW + 1.14, .106, .54, '#eae8e1', { px: 60, most: 2.5, tall: 1.15 }).text('감사합니다', 'heavy', ink, M(R + 2.1), LOW + .5, .106, .54, '#eae8e1', { px: 60, most: 2.5, tall: 1.15 });
  // the running letters below
  T.use('plain').box('#0f1012', m, LOW, .02, half * 2, .42, .24).use('plain', 1).text('어서 오세요 영천시장', 'gothic', '#ffb43a', m, LOW + .21, .146, .34, '#0b0b0c', { px: 40 });
  T.use('cloth', .05).face('#e7e6e1', m + M(.3), LOW - .5, -.2, 3.1, .62).text('신선한 먹거리 넉넉한 인심', 'gothic', '#35549a', m + M(.3), LOW - .5, -.195, .3, '#e7e6e1', { most: 2.8, px: 44 });
  T.use('plain');
}
/** an awning from the wall (z0) to its front edge, with a hanging edge cut in waves */
function awning(T, hex, x, w, y, z0, out, drop, dark = hex) {
  T.use('cloth').quad(hex, [x - w / 2, y - drop, z0 + out], [x + w / 2, y - drop, z0 + out], [x + w / 2, y, z0], [x - w / 2, y, z0]); const n = max(2, floor(w / .42)); for (let k = 0; k < n; k++) { const a = x - w / 2 + k * w / n, b = a + w / n; T.quad(dark, [a + .03, y - drop - .24, z0 + out], [b - .03, y - drop - .24, z0 + out], [b, y - drop, z0 + out], [a, y - drop, z0 + out]); }
  T.use('steel'); for (const e of [-1, 1]) T.pipe(STEEL, [x + e * w / 2, y - drop, z0 + out], [x + e * w / 2, y - .1, z0], .014, .014, 4);
}
function parasol(T, x, z, r = 1.55) {
  const C = ['#de4f78', '#f2f0ea', '#3fae8c', '#f0cf3a', '#8b78c6', '#de4f78', '#f0cf3a', '#3fae8c', '#f2f0ea', '#8b78c6'], y = 2.28, n = C.length; T.use('steel').pipe('#d8d8d4', [x, 0, z], [x, y + .5, z], .022, .022, 6).use('plain').lump('#5a5d5f', x, 0, z, .28, .14, .28, 8, 2).use('cloth');
  C.forEach((c, k) => { const a = k * 2 * PI / n, b = (k + 1) * 2 * PI / n, P = (w, q, h) => [x + cos(w) * q, h, z + sin(w) * q]; T.quad(c, P(b, r, y), P(a, r, y), P(a, r * .5, y + .34), P(b, r * .5, y + .34)).quad(c, P(b, r * .5, y + .34), P(a, r * .5, y + .34), P(a, .02, y + .52), P(b, .02, y + .52)).quad(c, P(b, r, y - .16), P(a, r, y - .16), P(a, r, y), P(b, r, y)); });
}

// ---- the doughnut shop: window front with a dark awning, floured table, oil pot, heaps of twists, prices of 2023
function lampTube(T, x, y, z, l) { T.use('steel').box('#dcdcd8', x, y + .03, z, l, .05, .12).use('plain', 1).box('#fdfcf4', x, y, z, l - .06, .03, .05); }
/** the roll shutter of a closed shop */
const shutter = (T, w, h, z) => { T.use('tin').quad('#a9b0b2', [-w / 2, .02, z], [w / 2, .02, z], [w / 2, h, z], [-w / 2, h, z], null, 0, [[0, 0], [0, 1], [h * 9, 1], [h * 9, 0]]).use('steel').box('#7d8385', 0, .02, z + .02, w, .07, .04); for (const e of [-1, 1]) T.box('#7d8385', e * w / 2, 0, z / 2, .07, h, z + .08); };
export function twistShop(T, S, p, y, shut) {
  const W = 7.4, D = 2.1, H = 3.0; T.at(p.x, y, p.z, p.yaw).lamp(shut ? 0 : .38);          // z 0: the front, behind it the shop
  const tile = S.pic('tile', 64, 64, (g, w, h) => { g.lineWidth = 2; g.globalAlpha = .55; for (let k = 0; k <= 4; k++) { g.strokeRect(-1, k * 16, w + 2, 16); g.strokeRect(k * 16, -1, 16, h + 2); } });
  T.use('wall').quad('#8f8a80', [-W / 2, .012, 0], [W / 2, .012, 0], [W / 2, .012, -D], [-W / 2, .012, -D]); T.use('board', .12); for (let k = 0; k < 7; k++) for (let j = 0; j < 3; j++) T.face('#e9e8e2', -W / 2 + (k + .5) * W / 7, (j + .5) * H / 3, -D, W / 7, H / 3, tile, '#a5a49c'); for (const e of [-1, 1]) for (let j = 0; j < 3; j++) for (let k = 0; k < 2; k++) { const x = e * W / 2, a = -D + k * D / 2, b = a + D / 2, h = j * H / 3; T.quad('#e4e2da', e < 0 ? [x, h, b] : [x, h, a], e < 0 ? [x, h, a] : [x, h, b], e < 0 ? [x, h + H / 3, a] : [x, h + H / 3, b], e < 0 ? [x, h + H / 3, b] : [x, h + H / 3, a], tile, '#a5a49c'); }
  T.use('plain').quad('#d9d7d0', [-W / 2, H, 0], [W / 2, H, 0], [W / 2, H, -D], [-W / 2, H, -D]); lampTube(T, -2, H - .12, -.9, 1.25); lampTube(T, .5, H - .12, -.9, 1.25); lampTube(T, 2.7, H - .12, -.9, 1.0);
  // sign: pale lime ground, brush letters, one of them pink. Below it the dark awning
  T.use('board', .5).box('#e8ebbb', 0, H + .02, .06, W, .92, .16); const Z = .146; T.quad('#d3dc8a', [-W / 2, H + .02, Z], [W / 2, H + .02, Z], [W / 2, H + .16, Z], [-W / 2, H + .16, Z]); [['달', '#2c2f63'], ['인', '#d64f6d'], ['꽈', '#2c2f63'], ['배', '#2c2f63'], ['기', '#2c2f63']].forEach(([t, c], k) => T.text(t, 'brush', c, -2.75 + k * .84, H + .53, Z + .004, .84, '#e8ebbb', { px: 104 })); T.text('찹쌀도넛 팥도넛', 'gothic', '#4a5a1c', 2.35, H + .66, Z + .004, .3, '#e8ebbb', { most: 2.2, px: 42 }).text(WORDS.twist, 'gothic', '#7a4a1c', 2.35, H + .34, Z + .004, .22, '#e8ebbb', { most: 2.2, px: 42 });
  awning(T, '#3a3431', 0, W, H, .14, .75, .34, '#2d2826'); if (shut) return shutter(T, W - .04, H, .34);
  // pillars, sills, sliding windows pushed open
  T.use('board'); for (const x of [-W / 2 + .12, -.62, .62, W / 2 - .12]) T.box('#a5895f', x, 0, -.02, .24, H, .22, 'tu'); T.use('steel'); for (const [a, b] of [[-W / 2 + .24, -.74], [.74, W / 2 - .24]]) { const m = (a + b) / 2, w = b - a; T.box('#9da2a4', m, 0, .06, w, .84, .5, 'u').box('#c3c7c8', m, .84, .08, w + .04, .035, .62); T.box('#6c6f70', m, 2.12, -.05, w, .07, .1).box('#6c6f70', m, H - .1, -.05, w, .1, .1); for (let k = 0; k <= 3; k++) T.box('#6c6f70', a + k * w / 3, 2.12, -.05, .045, H - 2.12, .08); T.use('board').text('찹쌀도넛 팥도넛', 'gothic', '#7a4a1c', m, .46, .316, .24, '#e8ebbb', { most: w - .3, px: 42 }).use('steel'); }
  // door in the middle: open, with a plastic strip curtain pushed aside; beside it a price list
  T.use('board', .3).box('#fbf7e6', -.62, 1.15, .1, .5, 1.15, .02); [['꽈배기', 3], ['찹쌀도넛', 5], ['팥도넛', 2]].forEach(([n, k], i) => T.text(n, 'gothic', '#8a2a1a', -.62, 2.14 - i * .36, .114, .14, '#fbf7e6', { most: .42, px: 42 }).text(`${k}개 1,000원`, 'gothic', '#222', -.62, 1.99 - i * .36, .114, .12, '#fbf7e6', { most: .42, px: 42 }));
  // back wall: a hand written menu and a calendar
  T.box('#f6f3e6', 2.2, 1.5, -D + .03, 1.2, .95, .02).text('꽈배기 3개 1,000원', 'writing', '#333', 2.2, 2.2, -D + .046, .2, '#f6f3e6', { most: 1.1, px: 42 }).text('찹쌀도넛 5개 1,000원', 'writing', '#333', 2.2, 1.93, -D + .046, .2, '#f6f3e6', { most: 1.1, px: 42 }).text('팥도넛 2개 1,000원', 'writing', '#333', 2.2, 1.66, -D + .046, .2, '#f6f3e6', { most: 1.1, px: 42 });
  // left window: the floured table with ropes of dough. Right window: oil pot and finished heaps
  const X = -2.1; T.use('steel').box('#9da2a4', X, .1, -1.0, 2.5, .72, .95, 't').use('cloth').box('#d8c39c', X, .82, -1.0, 2.6, .05, 1.0); T.use('food').quad(FLOUR, [X - 1.2, .873, -.56], [X + 1.2, .873, -.56], [X + 1.2, .873, -1.44], [X - 1.2, .873, -1.44]);
  T.lump('#eedfb8', X - .85, .875, -1.12, .27, .17, .2, 10, 4); for (let k = 0; k < 7; k++) T.pipe('#ecdcb2', [X - .35 + k * .055, .893, -1.36 + (k % 2) * .03], [X - .32 + k * .057, .893, -.92], .015, .017, 5); for (let k = 0; k < 9; k++) T.twist('#efe0ba', [X + .22 + (k % 3) * .3, .9, -1.32 + floor(k / 3) * .17], [X + .46 + (k % 3) * .3, .9, -1.31 + floor(k / 3) * .17], .026, 4, 8, 4);
  T.use('steel').box('#777c7e', .98, .1, -1.3, .66, .62, .66).pipe('#6b6f71', [.98, .72, -1.3], [.98, 1.0, -1.3], .33, .36, 14).use('food').disc('#7a4a14', [.98, .95, -1.3], [0, 1, 0], .345, 14); for (let k = 0; k < 7; k++) { const a = k * .9; T.twist(FRIED[k % 5], [.98 + cos(a) * .2, .965, -1.3 + sin(a) * .2], [.98 + cos(a) * .2 + .2 * sin(a), .965, -1.3 + sin(a) * .2 - .2 * cos(a)], .033, 4, 8, 4); }
  T.use('steel').box('#9da2a4', 2.4, .1, -1.35, 1.9, .72, .8);
  const tray = (x, y0, z, w, d) => T.use('steel').box('#b9bdbf', x, y0, z, w, .025, d).box('#c9cdce', x, y0, z + d / 2, w, .055, .012).box('#c9cdce', x, y0, z - d / 2, w, .055, .012);
  const heap = (x, y0, z, w, d, n, seed) => { T.use('food'); for (let k = 0; k < n; k++) { const r = chance(k, seed), l = floor(k / (n * .55)) + floor(k / (n * .85)), sh = 1 - l * .28, yy = y0 + .035 + l * .045, xx = x + (r - .5) * w * sh, zz = z + ((k % 5) / 4 - .5) * d * .8 * sh, a = (chance(seed, k) - .5) * .9; T.twist(FRIED[floor(r * 5)], [xx - cos(a) * .085, yy, zz - sin(a) * .085], [xx + cos(a) * .085, yy + .008, zz + sin(a) * .085], .033, 4, 10, 4); } };
  // three trays on the sill, as they are asked for: twists, rice balls dusted with sugar, bean doughnuts
  for (const x of TRAYS) tray(x, .876, .1, .72, .5); heap(TRAYS[0], .9, .1, .56, .42, 22, 3); T.use('food');
  for (let k = 0; k < 27; k++) { const l = k < 18 ? 0 : k < 25 ? 1 : 2, i = k - [0, 18, 25][l]; T.lump(['#c98f4a', '#d6a463', '#bd8240'][k % 3], TRAYS[1] - .27 + (i % 6) * .11 + l * .06, .905 + l * .06, -.04 + floor(i / 6) * .1 + l * .03, .05, .046, .05, 7, 3); }
  for (let k = 0; k < 14; k++) { const l = k < 9 ? 0 : 1, i = k - (l ? 9 : 0); T.lump(['#a9662b', '#b8753a', '#9c5a26'][k % 3], TRAYS[2] - .2 + (i % 3) * .2 + l * .07, .905 + l * .055, -.05 + floor(i / 3) * .15 + l * .06, .085, .05, .085, 9, 3); }
  tray(2.4, .82, -1.35, 1.7, .72); heap(2.0, .845, -1.35, .7, .6, 13, 9); heap(2.8, .845, -1.35, .7, .6, 13, 21); T.use('plain').box('#f4f0e2', 3.24, .876, .16, .2, .2, .26).box('#e7ddc4', .84, .876, .24, .08, .26, .1);
  T.use('board'); [['#7fe08c', '꽈배기 3개 1,000원'], ['#eef06a', '찹쌀도넛 5개 1,000원'], ['#7fe08c', '팥도넛 2개 1,000원']].forEach(([c, t], k) => { const x = TRAYS[k]; T.quad(c, [x - .25, .93, .372], [x + .25, .93, .372], [x + .25, 1.06, .35], [x - .25, 1.06, .35], S.word(t, 'writing', 42), '#15231a'); });
  T.lamp(0); return { W, D };
}

// ---- the snack counter: steel box, red pan of rice cakes, broth with skewers, fried heaps, stools in front
export function snackBar(T, S, p, y, shut) {
  const W = 5.4, H = 2.75; T.at(p.x, y, p.z, p.yaw).lamp(shut ? 0 : .34);
  T.use('wall').quad('#77736a', [-W / 2, .012, .5], [W / 2, .012, .5], [W / 2, .012, -1.75], [-W / 2, .012, -1.75]).box('#d8d3c2', 0, 0, -1.8, W, H, .08, 'tu').box('#cfcab9', -W / 2, 0, -.9, .08, H, 1.8, 'tu').box('#cfcab9', W / 2, 0, -.9, .08, H, 1.8, 'tu').use('plain').quad('#c9c6bb', [-W / 2, H, 0], [W / 2, H, 0], [W / 2, H, -1.8], [-W / 2, H, -1.8]);
  T.use('board', .75).box('#f0761a', 0, H, .04, W, .78, .14); T.text(WORDS.name, 'black', '#ffffff', -.95, H + .43, .114, .52, '#f0761a', { px: 84, most: 2.9 }).text(WORDS.snack, 'gothic', '#fff1de', -.95, H + .12, .114, .14, '#f0761a', { most: 2.6, px: 42 }).text(WORDS.market, 'gothic', '#fbe6cf', 2.1, H + .14, .114, .12, '#f0761a', { most: .9, px: 42 }); awning(T, '#a32b26', 0, W, H, .1, .8, .3, '#8a211d'); lampTube(T, -1.2, H - .12, -.7, 1.2); lampTube(T, 1.2, H - .12, -.7, 1.2); if (shut) return shutter(T, W - .04, H, .66);
  T.use('steel').box('#a3a8aa', 0, .08, -.02, W - .3, .72, .72).box('#c4c8c9', 0, .8, -.02, W - .24, .03, .8).use('cloth').box('#b98a52', 0, .8, .5, W - .3, .035, .26);          // wooden edge to eat at
  const pan = (x, w, d, hex) => T.use('steel').box('#c9cdce', x, .83, -.1, w, .09, d, 't').use('food').quad(hex, [x - w / 2 + .015, .895, -.1 + d / 2 - .015], [x + w / 2 - .015, .895, -.1 + d / 2 - .015], [x + w / 2 - .015, .895, -.1 - d / 2 + .015], [x - w / 2 + .015, .895, -.1 - d / 2 + .015]);
  pan(-1.75, 1.1, .6, '#a5220c'); for (let k = 0; k < 48; k++) { const x = -2.2 + chance(k, 1) * .9, z = -.32 + chance(k, 2) * .44, a = chance(k, 3) * PI, d = .042; T.pipe(k % 5 ? '#c93a16' : '#dd5a2a', [x - cos(a) * d, .905 + chance(k, 4) * .02, z - sin(a) * d], [x + cos(a) * d, .905 + chance(k, 5) * .02, z + sin(a) * d], .015, .015, 5, true); } for (let k = 0; k < 14; k++) { const x = -2.2 + chance(k, 11) * .9, z = -.32 + chance(k, 12) * .44; T.quad('#c98a3e', [x, .925, z], [x + .07, .93, z + .02], [x + .05, .925, z - .07], [x - .02, .922, z - .06]); }
  for (let k = 0; k < 12; k++) { const x = -2.2 + chance(k, 21) * .9, z = -.3 + chance(k, 22) * .4; T.pipe('#5f8a34', [x, .925, z], [x + .05, .927, z + .02], .006, .006, 4); }
  pan(-.55, .9, .6, '#c9a765'); for (let k = 0; k < 11; k++) { const x = -.92 + k * .073; T.use('plain').pipe('#d9c08a', [x, .87, -.28], [x, 1.16, -.36 - (k % 3) * .02], .0035, .0035, 3).use('food'); for (let j = 0; j < 3; j++) T.box('#d6ac62', x, .885 + j * .035, -.27 - j * .012, .012, .036, .062); }
  pan(.45, .8, .6, '#4a332c'); for (let r = 0; r < 4; r++) for (let k = 0; k < 9; k++) T.pipe(k % 2 ? '#3d2721' : '#4e342c', [.15 + k * .075, .9 + (r % 2) * .012, -.33 + r * .13], [.2 + k * .075, .925, -.31 + r * .13], .024, .024, 7, true);
  // fried things in heaps on a rack, as in the photograph: long peppers, squid rings, flat slices
  T.use('steel').box('#b6babb', 1.65, .83, -.1, 1.5, .03, .62).use('food'); for (let k = 0; k < 64; k++) { const g = floor(k / 16), l = floor((k % 16) / 6), x = 1.12 + g * .36 + (chance(k, 5) - .5) * .2 * (1 - l * .3), z = -.3 + ((k % 6) / 5) * .42 * (1 - l * .25) + l * .05, yy = .885 + l * .05, a = (chance(k, 6) - .5) * .7 + (g % 2 ? 1.2 : 0), c = ['#d9a441', '#e2b456', '#cc9434'][k % 3]; if (g === 2) T.lump(c, x, yy - .01, z, .075, .024, .055, 8, 2, false, null, 0, a); else { const d = g === 0 ? .1 : .075; T.pipe(c, [x - cos(a) * d, yy, z - sin(a) * d], [x + cos(a) * d, yy + .012, z + sin(a) * d], .022, .014, 6, true); } }
  T.use('plain'); for (let k = 0; k < 4; k++) T.pipe('#f0ede4', [2.52, .83 + k * .05, -.2], [2.52, .93 + k * .05, -.2], .035, .045, 9); T.pipe('#b7382a', [-2.45, .835, .5], [-2.45, 1.0, .5], .03, .026, 8, true).pipe('#c9cdce', [2.4, .835, .5], [2.4, .95, .5], .05, .05, 9); for (let k = 0; k < 9; k++) T.pipe('#e6d3a4', [2.4 + cos(k) * .03, .85, .5 + sin(k) * .03], [2.4 + cos(k) * .045, 1.06, .5 + sin(k) * .045], .003, .003, 3);
  T.use('board', .25).box('#fffdf2', 0, 1.62, -1.74, 2.6, .8, .02); [['떡볶이 4,000', -.8, 2.2], ['순대 4,000', .5, 2.2], ['튀김 5개 4,000', -.8, 1.84], ['어묵 1,000', .5, 1.84]].forEach(([t, x, h]) => T.text(t, 'gothic', '#23211f', x, h, -1.724, .2, '#fffdf2', { most: 1.2, px: 42 }));
  for (const x of STOOLS) T.use('plain').pipe('#c3382c', [x, 0, .98], [x, .43, .98], .17, .135, 10).disc('#d14a3c', [x, .43, .98], [0, 1, 0], .15, 12);
  T.lamp(0); return { W };
}
/** x of the three trays on the sill */
export const TRAYS = [1.22, 1.98, 2.74];
export const STOOLS = [-1.9, -1.1, -.3, .5, 1.3];

/** everything in the lane. y(s, off): ground. shut: { twist, snack } after closing time */
export async function street(T, S, y, { shut = {}, pause = async () => {} } = {}) {
  // floor, a strip of quads that follows the ground
  const F = Y.FLOOR, P = (s, off) => { const p = at(s, off); return [p.x, y(s, off) + .028, p.z]; }, redAt = s => F.red.some(([a, b]) => s >= a && s < b); T.at(0, 0, 0);
  for (let s = .2, q = 0; s < Y.LONG + F.apron; s += 1.1) { const e = s + 1.1, m = s + .55, red = redAt(m), wide = max(1, min(1.7, 1 + (m - Y.LONG) * .12)); T.use(red ? 'red' : 'grey');
    for (let k = 0; k < 4; k++) { const a = (k / 2 - 1) * F.half * wide, b = a + F.half * wide / 2; T.quad(red ? '#7d5044' : '#8d8a83', P(s, b), P(e, b), P(e, a), P(s, a), null, 0, [[s / .6, b / .6 + 20], [e / .6, b / .6 + 20], [e / .6, a / .6 + 20], [s / .6, a / .6 + 20]]); }
    if (red && m > 12 && m < Y.LONG) for (const o of [-2.62, 2.62]) { const l = (v, w) => { const r = P(v, w); r[1] += .006; return r; }; T.use('board').quad('#b98f2a', l(s, o + .05), l(e, o + .05), l(e, o - .05), l(s, o - .05)); } if (++q % 60 === 0) await pause(); }
  await pause();
  // cream outer wall with a sheet roof edge
  for (const [a, b, side, off] of Y.WALLS) for (let q = a; q < b; q += 3) { const e = min(b, q + 3), p = at(q, off * side), r = at(e, off * side), g = min(y(q, off * side), y(e, off * side)) - .1, h = 4.5; T.at(0, 0, 0).use('wall'); for (const t of [0, .14 * side]) { const A = at(q, off * side + t), C = at(e, off * side + t); T.quad('#dcd8bd', [A.x, g, A.z], [C.x, g, C.z], [C.x, g + h, C.z], [A.x, g + h, A.z], null, 0, [[0, 0], [0, 0], [0, h], [0, h]]); } const c = at(q, (off + .5) * side), d = at(e, (off + .5) * side), k = at(q, 4.7 * side), l = at(e, 4.7 * side); T.use('tin').quad('#a9aaa2', [c.x, g + h - .15, c.z], [d.x, g + h - .15, d.z], [l.x, g + h + .4, l.z], [k.x, g + h + .4, k.z], null, 0, [[0, 0], [(e - q) * 5, 0], [(e - q) * 5, 1], [0, 1]]); }
  for (const [a, b, side, near, far] of Y.SHEETS) for (let q = a; q < b; q += 3) { const e = min(b, q + 3), c = at(q, far * side), d = at(e, far * side), k = at(q, near * side), l = at(e, near * side), g = y(q, near * side); T.at(0, 0, 0).use('tin').quad('#2f72b4', [c.x, g + 3.75, c.z], [d.x, g + 3.75, d.z], [l.x, g + 4.55, l.z], [k.x, g + 4.55, k.z], null, 0, [[0, 0], [(e - q) * 5, 0], [(e - q) * 5, 1], [0, 1]]); }
  for (const q of CLOTH) { const p = at(q.s), g = y(q.s, 0) + q.y; T.at(p.x, g, p.z, atan2(-p.u[0], -p.u[1])).use('steel'); for (const e of [-1, 1]) for (const h of [-1, 1]) T.pipe('#d8d5cc', [e * q.w / 2, h * (q.h / 2 - .02), 0], [e * 3.0, h * (q.h / 2 - .02) + .12, 0], .006, .006, 3); }
  // under the roof: a water pipe on each side with sprinklers, thin ones across, and white fans with a camera dome on every fourth rib
  for (let q = 3; q < Y.LONG - 3; q += 6) { const e = min(q + 6, Y.LONG - 3), g = y(q, 0), h = y(e, 0); T.at(0, 0, 0).use('steel'); for (const o of [-2.15, 1.75]) { const a = at(q, o), b = at(e, o); T.pipe('#6f7682', [a.x, g + 5.85, a.z], [b.x, h + 5.85, b.z], .055, .055, 6); T.pipe('#8a8f96', [a.x, g + 5.35, a.z], [a.x, g + 5.85, a.z], .02, .02, 4); T.pipe('#a33a30', [a.x, g + 5.28, a.z], [a.x, g + 5.36, a.z], .035, .02, 5); }
    const a = at(q, -2.15), b = at(q, 1.75); T.pipe('#7d838b', [a.x, g + 5.95, a.z], [b.x, g + 5.95, b.z], .022, .022, 4); if (Math.round((q - 3) / 6) % 3 === 1) { const c = at(q, .1), d = at(q + .5, .1); T.pipe('#d9d9d3', [c.x, g + 6.0, c.z], [d.x, g + 5.94, d.z], .24, .2, 12); T.pipe('#3a3c3e', [d.x, g + 5.94, d.z], [d.x + (d.x - c.x) * .02, g + 5.94, d.z + (d.z - c.z) * .02], .19, .19, 12, true); T.lump('#e9e9e4', c.x, g + 5.62, c.z, .26, .3, .26, 10, 5); T.pipe('#d9d9d3', [c.x, g + 6.6, c.z], [c.x, g + 6.2, c.z], .03, .03, 5); } }
  await pause();
  const g1 = at(Y.LONG + .9), g0 = at(-.4 < 0 ? 0 : 0); gate(T, { x: g1.x, z: g1.z, yaw: atan2(g1.u[0], g1.u[1]) }, y(Y.LONG, 0), 1); gate(T, { x: g0.x - g0.u[0] * .5, z: g0.z - g0.u[1] * .5, yaw: atan2(-g0.u[0], -g0.u[1]) }, y(0, 0), -1); await pause();
  // south mouth: red awning on the right, brown on the left, the parasol and its fruit; north mouth: awning, parasol, fruit
  const f = at(Y.LONG + .9); T.at(f.x, y(Y.LONG, 0), f.z, atan2(f.u[0], f.u[1])); awning(T, '#c02634', 2.9, 3.4, 4.2, .1, 1.9, 1.0, '#a81f2c'); awning(T, '#6b5546', -3.6, 2.2, 3.7, .1, 1.6, .7, '#584538'); parasol(T, 2.5, 1.6);
  const n = at(0); T.at(n.x, y(0, 0), n.z, atan2(-n.u[0], -n.u[1])); awning(T, '#8a7f78', -3.3, 2.6, 3.6, .2, 1.3, .6, '#6f655f'); parasol(T, -2.7, 1.3, 1.4); await pause();
  const place = ([a, b, side]) => at((a + b) / 2, Y.FRONT * side), d = Y.SHOPS; const t = place(d.twist); twistShop(T, S, t, y((d.twist[0] + d.twist[1]) / 2, Y.FRONT * d.twist[2]), shut.twist); await pause(); const c = place(d.snack); snackBar(T, S, c, y((d.snack[0] + d.snack[1]) / 2, Y.FRONT * d.snack[2]), shut.snack);
}
