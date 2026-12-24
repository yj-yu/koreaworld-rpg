// Singing rooms (noraebang): an ordinary room with sofas round a table, a narrow coin booth and a larger party room.
// The plan follows the name on the sign, else the address. Made up, not a survey of a real place.
import { createKit, ramp } from '../room-kit.js';
import * as A from '../room-goods.js';
import { frame, PIH } from '../gym-parts.js';
const { PI, sin, cos, floor, min, max, abs } = Math;
const LINES = ['서울의 밤거리를', '천천히 걸어가요', '강바람이 불어오면', '우리 같이 걸어요', '오늘도 수고했어요', '창밖으로 불빛이 지나']; // from the three songs made for the game

export function kara({ THREE, name, fit, variant, opt }) {
  const plan = /코인|혼코노/.test(name) ? 1 : /단체|파티|노래바|노래빠|가요/.test(name) ? 2 : variant, low = opt.low, W = [5.6, 4.4, 6.4][plan], D = [5.6, 5.2, 6][plan], H = 2.65, bk = -D / 2;
  const main = [['#7a3f8c', '#3f5f9c', '#8c3a52'], ['#2f7f94', '#5a57a8', '#a8506a'], ['#9a4038', '#8a6a2c', '#4a6484']][plan][fit.seed % 3], sofa = [['#8a4a5a', '#5b4a78', '#6a4034'], ['#3f6d78', '#58548a', '#7c4a5c'], ['#7e3a34', '#80613a', '#44566e']][plan][fit.seed % 3], hue = ['#ff62c8', '#4fd0ff', '#ff7a52'][plan], hue2 = ['#7f8bff', '#b08bff', '#ffc860'][plan], black = '#17181b';
  const K = createKit(THREE, { W, D, H, low, seed: fit.seed, hour: opt.hour, dark: true, level: 1.0, bounce: .8, floor: plan === 1 ? ['vinyl', '#6a6d7c'] : plan ? ['planks', '#7d5c46'] : ['carpet', '#6a5a72'], wall: plan === 2 ? ['panel', '#a5795a'] : ['paint', plan ? '#7b8296' : '#7d7088'], ceil: ['paint', '#7a7686'] });
  const { box, cyl, glow, print, rnd } = K, solid = [], seats = [], spots = [], cast = [];
  const BOOK = [0, 2, 2, 1.2], BOX = [2, 2, 2, 1], AMP = [4, 2, 2, .6], CARD = [6, 2, 1, 1.5], POST = i => [i, 3.5, 1, 1.5], NAME = [2, 3.5, 4, 1], RULE = [6, 3.5, 1, 1.5], BALL = [7, 2, 1, 1], EXIT = [7, 3, 1, .5], TISSUE = [7, 3.5, 1, 1], DRINK = i => [i % 4, 5.2, 1, 1], GRAD = [4, 5, 4, 1];
  const at = (x, z, yaw = 0, y = 0) => frame(K, x, z, yaw, y);
  K.front({ dw: .9, dh: 2.1, frame: '#8f8a92', door: '#3a3640' }); K.box(.0, 1.3, D / 2 - .012, .3, 1.3, .012, '#c9ced4', 'metal', { cast: false }); print(0, 1.3, D / 2 - .02, .26, 1.24, PI, [7.1, 3.6, .1, .1], { lit: true, col: '#6f7888' }); print(0, 2.36, D / 2 - .012, .42, .2, PI, EXIT, { lit: true });

  // ---- padded walls: upholstered squares above the sofas, all the way round
  const square = plan === 2 ? .8 : .7, tones = [main, plan === 2 ? '#3b322f' : '#453f52', sofa];
  for (const s of [-1, 1]) { const n = floor((D - .3) / square), w = (D - .3) / n; for (let i = 0; i < n; i++) for (let r = 0; r < 2; r++) { const F = at(s * (W / 2), -D / 2 + .15 + (i + .5) * w, -s * PIH); if (plan === 1 && r && i % 2) continue; F.box(0, 1.46 + r * .64, .03, w - .02, .62, .06, tones[(i * 2 + r * (plan + 1)) % 3 === 0 ? 0 : (i + r) % 2 ? 1 : 2], 'cloth', { bevel: .02, cast: false }); if ((i + r) % 3 === 0) F.cyl(0, 1.46 + r * .64, .062, .016, .008, '#c9b8a0', 'metal', { dir: 'z', seg: 8 }); }
    glow(s * (W / 2 - .06), 1.12, 0, .014, .022, D - .4, hue, 1.6); glow(s * (W / 2 - .12), H - .1, 0, .03, .03, D - .5, hue2, 2.2); box(s * (W / 2 - .06), H - .06, 0, .12, .09, D - .2, '#2c2933', 'plastic', { cast: false }); }
  box(0, H - .06, D / 2 - .06, W - .2, .09, .12, '#2c2933', 'plastic', { cast: false }); glow(0, H - .1, D / 2 - .12, W - .5, .03, .03, hue2, 1.8);

  // ---- the wall with the screen: frame, speakers, the song machine, amplifier, microphones in their cleaner
  const sw = [3.1, 2.7, 3.5][plan], sh = sw / 2, sy = 1.02 + sh / 2 + .06, screen = { x: 0, y: sy, z: bk + .125, w: sw, h: sh, paint, strip };
  box(0, H / 2, bk + .02, W - .1, H - .02, .04, '#2a2730', 'cloth', { cast: false }); box(0, sy, bk + .08, sw + .1, sh + .1, .08, '#0d0e10', 'plastic', { cast: false }); glow(0, sy, bk + .05, sw + .22, sh + .22, .01, hue, .35);
  K.glow(0, sy, bk + .118, sw, sh, .004, '#8fa0ff', .8);
  const cw = plan === 1 ? 2.6 : 3.4; box(0, .42, bk + .25, cw, .8, .42, '#2b2a30', 'wood2'); box(0, .84, bk + .25, cw + .06, .03, .46, '#3a3840', 'lacquer'); solid.push([-cw / 2, bk, cw / 2, bk + .48]); glow(0, .025, bk + .47, cw - .1, .02, .02, hue, .6);
  { const F = at(-.55, bk + .27, 0, .855); F.box(0, .085, 0, .62, .17, .36, '#1b1c20', 'metal', {}); F.print(0, .085, .182, .6, .15, 0, BOX, { lit: true, col: '#d8dde6' }); F.box(.62, .07, 0, .46, .14, .34, '#2b2d32', 'metal', { cast: false }); F.print(.62, .07, .172, .45, .13, 0, AMP, { lit: true, col: '#c6ccd6' }); for (let i = 0; i < 4; i++) F.cyl(.47 + i * .1, .05, .18, .015, .02, '#c9ced4', 'chrome', { dir: 'z', seg: 9 }); F.box(1.12, .1, .02, .26, .2, .22, '#e6e8ea', 'plastic', { cast: false }); F.glow(1.12, .12, .132, .2, .08, .004, '#6fa8ff', .02); for (const s of [-1, 1]) mic(F, 1.12 + s * .06, .2, .02, 1, s > 0 ? '#c9ced4' : '#d0a052'); }
  const spk = (x, z, yaw) => { const F = at(x, z, yaw, 0); F.box(0, 2.06, 0, .34, .6, .3, '#1d1e22', 'plastic', { bevel: .014 }); F.box(0, 2.06, .152, .31, .57, .006, '#34363c', 'mesh', { cast: false }); for (const [y, r] of [[1.94, .115], [2.2, .055]]) { F.lathe(0, y, .152, [[r, 0], [r * .9, .012], [r * .35, -.004], [r * .3, .012]], '#4a4d54', 'plastic', { dir: 'z', seg: 16 }); } F.box(0, 2.42, -.05, .05, .2, .05, '#2b2d32', 'metal', { cast: false }); };
  for (const s of [-1, 1]) spk(s * (W / 2 - .26), bk + .3, -s * .5);
  const counter = [0, bk + 1.1];

  // ---- sofas with buttoned backs. n: seats along the length
  function mic(F, x, y, z, up, col) { // up: upright, else lying on the table with a paper cover on its head
    if (up) { F.lathe(x, y, z, [[.011, -.12], [.017, .02], [.018, .03]], '#22242a', 'metal', { seg: 9 }); F.lathe(x, y, z, [[.018, .03], [.026, .045], [.027, .07], [.016, .09], [.003, .094]], col, 'mesh', { seg: 10 }); }
    else { F.lathe(x, y, z, [[.012, -.13], [.018, .03]], '#22242a', 'metal', { dir: 'x', seg: 9, ry: up === 0 ? .35 : -.5 }); const a = up === 0 ? .35 : -.5; F.lathe(x + cos(a) * .035, y, z - sin(a) * .035, [[.018, -.005], [.03, .012], [.032, .035], [.02, .055], [.003, .06]], '#f3f1ec', 'cloth', { dir: 'x', seg: 10, ry: a }); F.cyl(x + cos(a) * .02, y, z - sin(a) * .02, .0215, .012, col, 'plastic', { dir: 'x', seg: 9, ry: a }); }
  }
  const couch = (x, z, yaw, zs, len, off = 0) => {
    const F = at(x, z, yaw), rows = 3, cols = max(3, Math.round(len / .24)), n = zs.length, w = len / n; F.box(off, .05, .04, len - .04, .1, .6, '#1f1e24', '', { cast: false }); F.box(off, .215, .06, len, .25, .68, sofa, 'leather', { bevel: .02 });
    for (let i = 0; i < n; i++) F.box(off + (i + .5) * w - len / 2, .42, .1, w - .008, .16, .62, sofa, 'leather', { bevel: .035, cast: false });
    F.sheet((u, v) => { const a = u * cols, b = v * rows, da = abs(((a + (floor(b) % 2) * .5) % 1) - .5), db = abs((b % 1) - .5), puff = .055 * (1 - Math.min(1, (da * da * 2.2 + db * db * 2.2)) ** 1.0), hole = .03 * Math.exp(-((da - .5) ** 2 + (db - .5) ** 2) * 60); return [off + (u - .5) * len, .47 + v * .52, -.17 + puff - hole - v * .09]; }, cols * (low ? 3 : 5), rows * (low ? 3 : 5), sofa, 'leather'); F.box(off, .75, -.25, len, .54, .1, sofa, 'leather', { bevel: .02 }); F.lathe(off, 1.0, -.2, [[.05, -len / 2], [.05, len / 2]], sofa, 'leather', { dir: 'x', seg: 10 });
    solid.push(F.block(off - len / 2, -.3, off + len / 2, .4)); for (const a of zs) { const p = F.at(a, .16); seats.push([p[0], p[1], yaw, .5]); }
  };
  const table = (x, z, w, d) => { const F = at(x, z); F.box(0, .415, 0, w, .03, d, '#24232a', 'gloss', { bevel: .008 }); F.box(0, .37, 0, w - .1, .06, d - .1, '#3a3640', 'wood2', { cast: false }); F.glow(0, .335, 0, w - .06, .014, d - .06, hue, .8); F.box(0, .17, 0, w * .5, .34, d * .6, '#2c2a32', 'wood2', {}); solid.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2]); return at(x, z, 0, .43); };
  const tambourine = (F, x, z, col) => { F.lathe(x, .001, z, [[.1, 0], [.108, .004], [.108, .04], [.1, .044], [.094, .04], [.094, .004]], col, 'plastic', { seg: 20, cap: false }); F.cyl(x, .038, z, .094, .003, '#f0e9dc', 'paper', { seg: 18 }); for (let i = 0; i < 6; i++) { const a = i * PI / 3; F.cyl(x + sin(a) * .11, .022, z + cos(a) * .11, .016, .008, '#e0c46a', 'chrome', { dir: 'y', seg: 8 }); } };
  const maracas = (F, x, z, col) => { F.lathe(x, .035, z, [[.004, -.05], [.03, -.035], [.036, -.005], [.028, .025], [.01, .04], [.009, .15], [.011, .16]], col, 'plastic', { dir: 'x', seg: 11, ry: .5 }); };
  const things = (F, k = 0) => { mic(F, -.1, .032, -.32, 0, '#e08a2c'); mic(F, .06, .032, -.1, .001, '#3f9ad0'); F.panel(.12, .035, .28, .3, .19, .02, .12, -PI / 2 + .25, BOOK, { edge: .012 }); tambourine(F, -.14, .1, ['#c8402f', '#2f7fb0'][k % 2]); maracas(F, -.1, .52, '#d8a52c'); A.can(K, ...[F.at(-.3, .36)].flatMap(p => [p[0], .431, p[1]]), .032, .12, DRINK(k)); A.can(K, ...[F.at(.3, -.3)].flatMap(p => [p[0], .431, p[1]]), .032, .12, DRINK(k + 1)); };

  if (plan === 0) {
    couch(-W / 2 + .34, .55, PIH, [-1.0, -.2, .6], 2.7, -.35); couch(W / 2 - .34, .35, -PIH, [-.85, 0, .85], 2.6); couch(-1.72, D / 2 - .34, PI, [0], 1.05, 0);
    things(table(-.12, .15, .92, 1.7)); { const F = at(-.12, .15, 0, .43); F.box(.28, .045, .62, .22, .09, .12, '#fff', 'paper', { cell: TISSUE, on: 'z', cast: false }); F.lathe(-.12, 0, .74, [[.05, 0], [.1, .045], [.095, .047]], '#e8e4da', 'gloss', { seg: 14, cap: false }); for (let i = 0; i < 9; i++) F.cyl(-.12 + (rnd() - .5) * .12, .035, .74 + (rnd() - .5) * .12, .018, .012, '#d9a24a', '', { seg: 6 }); }
  } else if (plan === 1) {
    couch(-W / 2 + .34, .35, PIH, [-.8, 0, .8], 2.4);
    { const F = table(-.34, .3, .5, 1.15); mic(F, -.08, .032, -.32, 0, '#e08a2c'); mic(F, .05, .032, -.16, .001, '#3f9ad0'); F.panel(.02, .035, .14, .3, .19, .02, .1, -PI / 2 + .25, BOOK, { edge: .012 }); tambourine(F, .04, .42, '#c8402f'); A.can(K, ...[F.at(-.16, .36)].flatMap(p => [p[0], .431, p[1]]), .032, .12, DRINK(1)); }
    // coin and card box by the screen on the right, covers for the microphones
    { const F = at(W / 2 - .2, -1.15, -PIH); F.box(0, .62, 0, .5, 1.24, .34, '#24262e', 'metal'); F.panel(0, 1.02, .175, .4, .34, .02, 0, 0, CARD, {}); F.box(-.1, .7, .176, .14, .1, .02, '#c9ced4', 'metal', { cast: false }); F.box(-.1, .7, .188, .006, .05, .004, '#0b0c0e', '', { cast: false, bevel: 0 }); F.box(.11, .7, .18, .16, .06, .03, '#1a1b1f', 'plastic', { cast: false }); F.glow(.11, .72, .197, .12, .006, .003, '#7ff0b0', 0); F.box(0, .38, .176, .3, .12, .02, '#3a3d45', 'metal', { cast: false }); F.glow(0, 1.24, .1, .5, .014, .1, hue, .3); solid.push(F.block(-.26, -.2, .26, .2)); }
    { const F = at(W / 2 - .1, .35, -PIH); F.box(0, 1.05, 0, .22, .3, .12, '#e9ebed', 'plastic', { cast: false }); F.box(0, .93, .062, .16, .05, .01, '#23252a', '', { cast: false }); F.print(0, 1.08, .063, .18, .12, 0, TISSUE); } for (const k of [0, 1]) { const F = at(1.75, 1.5 + k * .0); if (!k) { F.lathe(0, 0, 0, [[.17, 0], [.17, .015], [.03, .03], [.024, .42]], '#a9afb6', 'chrome', { seg: 14 }); F.lathe(0, .42, 0, [[.15, 0], [.165, .02], [.16, .06], [.13, .075]], sofa, 'leather', { seg: 16 }); solid.push([1.58, 1.33, 1.92, 1.67]); } }
    // lines of light across the walls and the ceiling
    for (const z of [-1.3, 0, 1.3]) { glow(0, H - .05, z, W - .6, .03, .05, z ? hue : '#ffffff', 2.4); } for (const s of [-1, 1]) for (const z of [-1.2, .3, 1.7]) glow(s * (W / 2 - .07), 1.85, z, .012, 1.3, .03, z > 1 ? hue2 : hue, .5);
  } else {
    couch(-W / 2 + .34, .45, PIH, [-1.3, -.43, .43, 1.3], 3.5); couch(W / 2 - .34, .45, -PIH, [-1.3, -.43, .43, 1.3], 3.5);
    things(table(-.35, -.35, .95, 1.15)); { const F = table(-.35, 1.0, .95, 1.15); tambourine(F, .12, -.2, '#d8a52c'); tambourine(F, .2, .28, '#c8402f'); maracas(F, -.2, -.3, '#3f9a6a'); F.lathe(-.1, 0, .12, [[.1, 0], [.17, .03], [.165, .035]], '#eceae4', 'gloss', { seg: 18, cap: false }); for (let i = 0; i < 14; i++) F.box(-.1 + sin(i * 2.4) * .1, .04 + (i % 3) * .008, .12 + cos(i * 2.4) * .1, .045, .025, .03, ['#d9482f', '#f0b43a', '#8abf4a', '#f4ead0'][i % 4], 'gloss', { ry: i, bevel: 0, cast: false }); for (const [x, z, k] of [[-.34, -.2, 0], [.36, 0, 2], [-.36, .38, 1]]) A.can(K, ...[F.at(x, z)].flatMap(p => [p[0], .431, p[1]]), .032, .12, DRINK(k)); }
    // a stand for the singer beside the screen, warm battens
    { const F = at(1.75, bk + .95); F.lathe(0, 0, 0, [[.15, 0], [.15, .015], [.02, .03], [.012, .05], [.012, 1.32]], '#3a3c42', 'metal', { seg: 14 }); F.tube([[0, 1.32, 0], [-.02, 1.4, .04], [-.04, 1.43, .1]], .012, '#3a3c42', 'metal', 6); F.lathe(-.045, 1.44, .12, [[.013, -.1], [.018, .04], [.027, .055], [.027, .085], [.004, .105]], '#c9ced4', 'metal', { dir: 'z', seg: 10 }); solid.push([1.58, bk + .78, 1.92, bk + 1.12]); }
    for (const x of [-1.7, 1.7]) glow(x, H - .05, .4, .08, .03, 3.4, '#ffd9a0', 1.8); glow(0, H - .05, bk + .9, 3.4, .03, .06, hue, 1.5);
  }

  // ---- ceiling: a cover with soft light, the mirror ball, small spots, spots of colour thrown round the room
  if (plan !== 1) { const w = 1.9; box(0, H - .05, .1, w, .1, w + .5, '#3c3947', 'plastic', { cast: false }); for (const s of [-1, 1]) { glow(s * (w / 2 + .02), H - .05, .1, .03, .03, w + .5, hue, 1.4); glow(0, H - .05, .1 + s * (w / 2 + .27), w, .03, .03, hue, 1.4); }
    for (const x of [-W / 2 + .75, W / 2 - .75]) for (const z of [-1.5, .2, 1.8]) { cyl(x, H - .015, z, .07, .03, '#d8d8dc', 'metal', { seg: 14 }); glow(x, H - .034, z, .1, .008, .1, '#fff0dc', 26, { round: true }); } }
  { const y = H - .34, z = plan === 1 ? .75 : .1, r = .15, seg = low ? 14 : 20, rings = low ? 8 : 11; cyl(0, H - .15, z, .006, .16, '#c9ced4', 'chrome', { seg: 6 }); cyl(0, H - .115, z, .05, .05, '#2b2d32', 'plastic', { seg: 10 });
    for (let j = 0; j < rings; j++) { const a = (j + .5) / rings * PI, q = max(6, floor(seg * sin(a))); for (let i = 0; i < q; i++) { const b = i / q * PI * 2 + j, c = r * PI / rings * .92; print(sin(b) * sin(a) * r, y + cos(a) * r, z + cos(b) * sin(a) * r, 2 * PI * r * sin(a) / q * .92, c, b, BALL, { rx: -(PI / 2 - a), tag: 'chrome', col: ['#ffffff', '#cfd6e6', '#aab4cc', hue, '#ffffff'][(i * 3 + j) % 5] }); } } K.lathe(0, y, z, Array.from({ length: 9 }, (_, i) => [sin(i / 8 * PI) * r * .965 + .002, -cos(i / 8 * PI) * r * .965]), '#3a3e48', 'metal', { seg: 12 });
    const dots = [hue, hue2, '#ffe9a8', '#bfe4ff']; for (let i = 0; i < (low ? 20 : 34); i++) { const c = dots[i % 4], s = .035 + rnd() * .03; if (i % 3) continue; glow((rnd() - .5) * (W - 1.2), H - .004, (rnd() - .5) * (D - 1), s * 1.5, .003, s, c, 0, { round: true }); } }
  // cooler, posters and the rules by the door
  { const F = at(W / 2 - .75, D / 2 - .13, PI); F.box(0, 2.25, 0, .85, .28, .22, '#eceae8', 'plastic', { bevel: .02, cast: false }); F.box(0, 2.13, .09, .78, .03, .05, '#34363c', '', { cast: false }); F.glow(.34, 2.24, .112, .03, .012, .003, '#8fe0ff', 0); }
  print(W / 2 - .95, 1.5, D / 2 - .012, .56, .84, PI, POST(0)); if (plan) print(-W / 2 + .62, 1.55, D / 2 - .012, .56, .84, PI, POST(1)); print(.72, 1.5, D / 2 - .012, .3, .45, PI, RULE); box(.6, 1.15, D / 2 - .02, .08, .12, .02, '#ecebe8', 'plastic', { cast: false }); print(W / 2 - .95, 1.98, D / 2 - .012, .9, .225, PI, NAME);

  // The picture on the big screen: a night by the river, the call to choose a song in the lettering of a lyric line.
  function paint(g, title) {
    const w = 1024, h = 512; g.fillStyle = ramp(g, h, '#141a3c', '#4a3470', '#b85a72', '#2a2444'); g.fillRect(0, 0, w, h); const r = i => (sin(i * 127.1) * 43758.5 % 1 + 1) % 1;
    for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(255,255,255,${.25 + r(i) * .6})`; g.fillRect(r(i + 90) * w, r(i + 200) * h * .3, 2, 2); } g.fillStyle = '#fff2cf'; g.beginPath(); g.arc(806, 92, 34, 0, 7); g.fill();
    for (let i = 0; i < 40; i++) { const x = i * 26, b = 40 + r(i + 7) * 92, y = 300 - b; g.fillStyle = i % 2 ? '#1b1d3a' : '#23254a'; g.fillRect(x, y, 25, b); for (let k = 0; k < b / 9; k++) for (let q = 0; q < 3; q++) if (r(i * 31 + k * 7 + q) > .55) { g.fillStyle = ['#ffd98a', '#ffeec0', '#9fc4ff'][q]; g.fillRect(x + 4 + q * 7, y + 5 + k * 9, 4, 4); } }
    g.fillStyle = '#1a2148'; g.fillRect(0, 300, w, 212); for (let i = 0; i < 120; i++) { g.fillStyle = ['rgba(255,214,130,.4)', 'rgba(255,130,150,.35)', 'rgba(130,170,255,.35)'][i % 3]; g.fillRect(r(i + 3) * w, 304 + r(i + 40) * 120, 14 + r(i) * 44, 2); } g.fillStyle = '#3a3560'; g.fillRect(0, 286, w, 10); g.fillStyle = '#ffcf7a'; for (let x = 6; x < w; x += 34) g.fillRect(x, 281, 5, 5); g.fillStyle = '#3a3560'; for (let x = 60; x < w; x += 170) g.fillRect(x, 294, 16, 30);
    g.fillStyle = 'rgba(8,10,28,.72)'; g.fillRect(0, 0, w, 58); g.fillRect(0, 462, w, 50); A.words(g, title, 24, 30, 560, 30, '#ffffff', { align: 'left' }); A.words(g, '예약 0곡   음정 0   템포 0', 1000, 30, 380, 24, '#cfe0ff', { align: 'right', weight: 600 });
    A.words(g, '노래 고르기', w / 2, 206, 700, 60, '#ffe14a', { line: '#1a1030' }); A.words(g, '노래를 고르면 리듬게임이 시작돼요', w / 2, 436, 900, 36, '#ffffff', { line: '#1a1030' }); A.words(g, '번호를 누르고 시작 버튼을 눌러 주세요', w / 2, 488, 900, 24, '#d9c8ff', { weight: 600 });
  }
  // Between two songs the machine plays by itself: a line of a song of ours, coloured in from the left as it would be sung.
  // Drawn on a strip of its own, so that the big picture is sent to the graphics card once only. False: nothing has changed.
  let shown = -1;
  function strip(g, w, h, t) {
    const step = floor(t * 8); if (step === shown) return false; shown = step;
    const line = LINES[floor(t / 5) % LINES.length], u = min(1, max(0, (t % 5 - .6) / 3.4)); g.clearRect(0, 0, w, h);
    A.words(g, line, w / 2, h * .5, w * .94, 58, '#ffffff', { line: '#1a1030' });
    const wide = g.measureText(line).width + 16;
    g.save(); g.beginPath(); g.rect(0, 0, w / 2 + wide * (u - .5), h); g.clip(); A.words(g, line, w / 2, h * .5, w * .94, 58, '#ffd23a', { line: '#8a1f4a' }); g.restore(); return true;
  }
  const art = (at, r) => {
    const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, O = (g, c, x, y, a, b = a) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); };
    at(...BOOK, (g, w, h) => { R(g, '#f2f4f8', 0, 0, w, h); R(g, main, 0, 0, w, h * .17); A.words(g, '노래 찾기', w * .2, h * .085, w * .36, 17, '#fff'); R(g, '#fff', w * .42, h * .03, w * .54, h * .11); [['서울의 밤', '10241'], ['한강 산책', '10377'], ['퇴근길 버스', '10582'], ['봄비 오는 골목', '11016'], ['별 헤는 옥상', '11240']].forEach(([a, b], i) => { R(g, i % 2 ? '#e6eaf2' : '#fff', 0, h * (.19 + i * .125), w * .7, h * .12); A.words(g, b, w * .1, h * (.25 + i * .125), w * .16, 13, '#c0392b'); A.words(g, a, w * .22, h * (.25 + i * .125), w * .46, 15, '#23262c', { align: 'left', weight: 600 }); }); ['시작', '예약', '취소', '우선 예약', '점수'].forEach((t, i) => { R(g, ['#d8432f', '#2f72c0', '#5a6070', '#2f8a5c', '#c08a22'][i], w * .73, h * (.2 + i * .155), w * .25, h * .13); A.words(g, t, w * .855, h * (.265 + i * .155), w * .22, 15, '#fff'); }); R(g, '#d5dae4', 0, h * .83, w * .7, h * .17); });
    at(...BOX, (g, w, h) => { R(g, '#0d1014', 0, 0, w, h); R(g, '#10314a', w * .05, h * .18, w * .42, h * .62); A.words(g, '10241', w * .26, h * .5, w * .38, 46, '#6fe0ff'); for (let i = 0; i < 12; i++) R(g, ['#ff5a4a', '#ffc04a', '#5ae08a', '#5a9aff'][i % 4], w * (.54 + (i % 6) * .072), h * (.26 + floor(i / 6) * .28), w * .05, h * .16); }); at(...AMP, (g, w, h) => { R(g, '#15171b', 0, 0, w, h); for (let i = 0; i < 16; i++) R(g, i < 10 ? '#4ae07a' : i < 13 ? '#ffd04a' : '#ff5a4a', w * (.06 + i * .055), h * .14, w * .04, h * .2); for (let i = 0; i < 6; i++) R(g, '#8b919b', w * (.1 + i * .15), h * .8, w * .06, 3); });
    at(...CARD, (g, w, h) => { g.fillStyle = ramp(g, h, main, '#1c1e2a'); g.fillRect(0, 0, w, h); A.words(g, '1곡', w * .28, h * .2, w * .4, 30, '#fff'); A.words(g, '500원', w * .7, h * .2, w * .5, 26, '#ffe14a'); A.words(g, '4곡', w * .28, h * .42, w * .4, 30, '#fff'); A.words(g, '2,000원', w * .7, h * .42, w * .5, 26, '#ffe14a'); R(g, '#fff', w * .1, h * .6, w * .8, h * .24); A.words(g, '현금 / 카드', w / 2, h * .72, w * .7, 22, '#23262c'); });
    at(...POST(0), A.poster('신곡 업데이트', '이달의 노래 48곡', ['#2a1f4a', main], '#fff', (g, w, h) => { g.save(); g.translate(w * .5, h * .5); g.rotate(-.5); R(g, '#d9dde2', -9, -8, 18, 62); O(g, '#aeb5bf', 0, -20, 19); g.strokeStyle = '#6d7480'; g.lineWidth = 1.4; for (let i = -3; i < 4; i++) { g.beginPath(); g.moveTo(-17, -20 + i * 5); g.lineTo(17, -20 + i * 5); g.stroke(); } R(g, hue, -11, -4, 22, 7); g.restore(); for (let i = 0; i < 7; i++) { const x = w * (.14 + (i * .37) % .75), y = h * (.3 + (i * .23) % .5); O(g, '#ffe14a', x, y, 5, 4); R(g, '#ffe14a', x + 3.4, y - 17, 2, 17); } }));
    at(...POST(1), A.poster(plan === 1 ? '혼자도 환영' : '단체 예약', plan === 1 ? '1곡부터 부담 없이' : '생일, 회식, 동창 모임', ['#ff9a5a', '#b83a6a'], '#fff', (g, w, h) => { for (let i = 0; i < 30; i++) R(g, ['#fff', '#ffe14a', '#7fe0ff'][i % 3], r() * w, h * (.24 + r() * .55), 4, 6); for (let k = 0; k < (plan === 1 ? 1 : 3); k++) { const x = w * (plan === 1 ? .5 : .24 + k * .26), y = h * .5; O(g, '#3a2030', x, y, 11, 12); g.fillStyle = '#3a2030'; g.beginPath(); g.ellipse(x, y + 42, 19, 27, 0, PI, 0); g.fill(); } }));
    at(...NAME, (g, w, h) => { R(g, '#1d1a26', 0, 0, w, h); A.words(g, name, w / 2, h / 2, w * .9, h * .56, '#fff', { line: main }); });
    at(...RULE, (g, w, h) => { R(g, '#f7f6f2', 0, 0, w, h); R(g, '#c0392b', 0, 0, w, h * .18); A.words(g, '안내', w / 2, h * .09, w * .8, 22, '#fff'); ['실내 금연', '청소년은 밤 10시까지', '마이크 커버 사용', '음식물 반입 금지', '분실물은 카운터로'].forEach((t, i) => A.words(g, t, w / 2, h * (.29 + i * .145), w * .88, 14, '#2a2f35', { weight: 600 })); });
    at(...BALL, (g, w, h) => { g.fillStyle = ramp(g, h, '#ffffff', '#c4ccdc'); g.fillRect(0, 0, w, h); }); at(...EXIT, A.sign('비상구', '#1f8a55', '#fff')); at(...TISSUE, (g, w, h) => { R(g, '#eef2f6', 0, 0, w, h); R(g, main, 0, h * .3, w, h * .45); A.words(g, '마이크 커버', w / 2, h * .53, w * .85, 22, '#fff'); });
    ['사이다', '콜라', '이온음료', '커피'].forEach((n, i) => at(...DRINK(i), A.wrapArt(n, ['#2f8a4f', '#a81e1e', '#2f6fc4', '#4a2f22'][i], ['#b8e0b8', '#d43a2e', '#dff0fa', '#8a6446'][i])));
  };
  return { kit: K, art, W, D, H, solid, seats, spots, cast, counter, c1: main, screen };
}
