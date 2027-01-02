// Neighbourhood convenience store: till on the left of the door, noodle bar at the window, three shelf rows, chilled food on the
// right wall and the drinks doors at the back. Usual Seoul sizes and mix, not the plan or the colours of a chain or a real shop.
import { createKit } from '../room-kit.js';
import * as A from '../room-goods.js';
const { PI, min, floor, round } = Math;

export function conv({ THREE, name, fit, variant, opt, layer }) {
  const W = 8, D = 11, H = 2.9, low = opt.low, main = ['#2c6b57', '#2b5b7d', '#a4482f'][variant], pale = '#e9e7e1', shelf = '#e8e8e6';
  const K = createKit(THREE, { W, D, H, low, seed: fit.seed, hour: opt.hour, floor: ['porcelain', '#cdc9c1'], wall: ['paint', '#e9e7e2'], ceil: ['acoustic', '#e4e3df'], level: 1.05 });
  const { box, cyl, glow, print, tube, glass, rnd } = K, solid = [], seats = [], spots = [], cast = [], shelves = [], pick = n => floor(rnd() * n);
  const SNACK = i => [i % 8, 2, 1, 1], NOODLE = i => [i % 8, 3, 1, 1], DRINK = i => [i % 8, 4, 1, 1], BOX = i => [i % 8, 5, 1, 1], FRESH = i => [i % 4, 6, 1, 1], TAGS = [4, 6, 2, .5], TAG2 = [4, 6.5, 2, .5], SCREEN = [6, 6, 1, 1], PACKS = [7, 6, 1, 1], NAME = [0, 7, 3, .6], CAT = i => [3 + i, 7, 1, .5], AD = i => [3 + i, 7.5, 1, .5], POST = i => [6 + i, 7, 1, 1];
  K.front({ dw: 1.8, dh: 2.25, sill: .02, head: 2.55, sliding: false, frame: '#4a4f54' });

  // price tags along a board, one piece of the strip per metre
  const tags = (x, y, z, len, h, yaw, cell, opt) => { const n = Math.max(1, round(len / 1.05)); for (let i = 0; i < n; i++) { const a = ((i + .5) / n - .5) * len; print(x + Math.cos(yaw) * a, y, z - Math.sin(yaw) * a, len / n, h, yaw, cell, opt); } };

  // ---- ceiling: rows of flat lamps between the boards, a cooler unit, speakers
  for (const x of [-2.55, 0, 2.55]) for (let z = -4.4; z < 5; z += 1.62) { glow(x, H - .012, z, .3, .02, 1.2, '#ffffff', 1.1); box(x, H - .006, z, .36, .02, 1.27, '#f4f4f2', '', { bevel: 0, cast: false }); }
  box(1.28, H - .02, 2.2, .95, .05, .95, '#f2f2ef', 'plastic', { cast: false }); for (const s of [-1, 1]) { box(1.28 + s * .36, H - .05, 2.2, .035, .012, .66, '#74787b', '', { cast: false }); box(1.28, H - .05, 2.2 + s * .36, .66, .012, .035, '#74787b', '', { cast: false }); }
  for (const [x, z] of [[-1.28, 3.4], [1.28, -2.4]]) { cyl(x, H - .05, z, .045, .06, '#f0f0ee', 'plastic'); K.lathe(x, H - .13, z, [[.001, 0], [.045, .02], [.05, .06]], '#1b1d20', 'gloss'); }

  // ---- shelf rows
  const goods = (x, y, z, yaw, run, kind, deep = .2) => { // one board of goods along its front; run: metres
    const n = [Math.sin(yaw), Math.cos(yaw)], r = [Math.cos(yaw), -Math.sin(yaw)], at = (a, b) => [x + r[0] * a + n[0] * b, z + r[1] * a + n[1] * b];
    let a = -run / 2 + .04, i = pick(8), left = 0;
    while (a < run / 2 - .06) {
      if (left-- <= 0) { i += 1 + pick(2); left = 1 + pick(3); }
      const gap = rnd() < .035, back = rnd() * .035; let w;
      if (kind === 'bag') { w = .175 + (i % 3) * .012; if (!gap) A.bag(K, ...[at(a + w / 2, deep - back)[0], y, at(a + w / 2, deep - back)[1]], yaw, w * .97, .235, SNACK(i)); }
      else if (kind === 'cup') { w = .125; const [px, pz] = at(a + w / 2, deep - .03 - back); if (!gap) { A.cup(K, px, y, pz, .056, .108, NOODLE(i % 4)); if (i % 3) A.cup(K, px, y + .108, pz, .056, .108, NOODLE(i % 4)); } }
      else if (kind === 'packet') { w = .135; const [px, pz] = at(a + w / 2, deep - .05 - back); if (!gap) for (let k = 0; k < 4; k++) A.pack(K, px, y + k * .035, pz, yaw + (rnd() - .5) * .06, .125, .033, .11, NOODLE(4 + i % 4)); }
      else if (kind === 'can') { w = .07; const [px, pz] = at(a + w / 2, deep - .02); if (!gap) A.can(K, px, y, pz, .031, .118, DRINK(i)); }
      else { w = .1 + (i * 7 % 5) * .016; const h = .12 + (i * 5 % 4) * .03, [px, pz] = at(a + w / 2, deep - .03 - back); if (!gap) A.pack(K, px, y, pz, yaw + (rnd() - .5) * .05, w * .94, h, .07, BOX(i)); }
      a += w + .006;
    }
  };
  const TIERS = [.13, .47, .79, 1.09], KIND = [['packet', 'cup', 'cup', 'box'], ['box', 'bag', 'bag', 'bag'], ['box', 'box', 'bag', 'box']];
  [-2.35, 0, 2.35].forEach((gx, row) => {
    const end = 1.35 - (row === variant ? .6 : 0), z0 = -3.35, len = end - z0, z = (end + z0) / 2;
    box(gx, .06, z, .78, .12, len, '#55585c', '', {}); box(gx, .7, z, .05, 1.28, len, '#d9d9d6', 'mesh', {}); box(gx, 1.36, z, .1, .04, len, shelf, 'plastic', { cast: false });
    for (const s of [-1, 1]) {
      const yaw = s * PI / 2; shelves.push([gx + s * .98, z - .3, -yaw]);
      TIERS.forEach((y, t) => {
        const deep = t ? .33 : .37; box(gx + s * (.025 + deep / 2), y - .012, z, deep, .022, len, shelf, 'plastic', { bevel: .003 });
        tags(gx + s * (.03 + deep + .012), y - .012, z, len, .042, yaw, t % 2 ? TAGS : TAG2, { rx: -.12 });
        goods(gx + s * .025, y, z, yaw, len - .06, KIND[(row + (s > 0 ? 1 : 0)) % 3][t], deep - .02);
      });
      for (let q = z0; q <= end + .01; q += len / 4) box(gx + s * .03, .72, min(end - .02, q), .03, 1.24, .035, '#c9cbca', 'metal', { cast: false });
    }
    // end of the row, facing the door: what the shop wants to sell
    TIERS.forEach((y, t) => { box(gx, y - .012, end + .17, .74, .022, .32, shelf, 'plastic', { bevel: .003 }); tags(gx, y - .012, end + .343, .74, .042, 0, TAG2, { rx: -.12 }); goods(gx, y, end + .02, 0, .72, ['box', 'bag', 'can', 'box'][(t + row) % 4], .3); });
    box(gx, .06, end + .17, .74, .12, .32, '#55585c'); box(gx, .7, end + .01, .76, 1.3, .03, '#e2e2df', 'plastic'); print(gx, 1.47, end + .03, .74, .2, 0, AD(row));
    solid.push([gx - .4, z0, gx + .4, end + .34]);
    box(gx, 2.42, .3, .97, .26, .03, '#d9dcdb', 'metal', { cast: false }); for (const f of [0, 1]) print(gx, 2.42, .3 + (f ? -.017 : .017), .93, .23, f * PI, CAT(row), { lit: true, col: '#b9b9b9' }); for (const s of [-1, 1]) cyl(gx + s * .4, 2.72, .3, .004, .37, '#888d92', 'metal', { seg: 5 });
  });

  // ---- drinks behind glass doors along the back wall
  const zf = -D / 2 + .78, doors = 8, dw = (W - .5) / doors;
  box(0, 2.42, zf - .02, W - .3, .5, .1, main, 'plastic', { cell: undefined }); print(0, 2.42, zf + .036, 2.4, .48, 0, NAME, { lit: true, col: '#c4c4c4' }); box(0, .09, zf - .3, W - .3, .18, .66, '#3b3f43', 'metal'); box(0, 1.2, -D / 2 + .08, W - .3, 2.1, .04, '#e9edf0', 'plastic');
  for (const s of [-1, 1]) box(s * (W / 2 - .2), 1.2, zf - .36, .1, 2.3, .74, '#d7dadb', 'plastic');
  for (let k = 0; k < doors; k++) {
    const x = (k - (doors - 1) / 2) * dw, base = pick(8);
    for (const s of [-1, 1]) box(x + s * (dw / 2 - .018), 1.18, zf, .034, 2, .05, '#2a2d31', 'metal', { cast: false }); box(x, 2.15, zf, dw, .07, .05, '#2a2d31', 'metal', { cast: false }); box(x, .21, zf, dw, .07, .05, '#2a2d31', 'metal', { cast: false });
    tube([[x + dw / 2 - .07, .95, zf + .03], [x + dw / 2 - .07, .97, zf + .07], [x + dw / 2 - .07, 1.4, zf + .07], [x + dw / 2 - .07, 1.42, zf + .03]], .011, '#c9ced3', 'chrome', 6);
    glow(x - dw / 2 + .045, 1.2, zf - .06, .022, 1.8, .022, '#f3f9ff', 6); glass(x, 1.18, zf, dw - .06, 1.9);
    [.27, .63, .98, 1.32, 1.66].forEach((y, t) => {
      box(x, y - .012, zf - .32, dw - .04, .018, .46, '#d4d8da', 'metal', { bevel: 0 }); tags(x, y - .014, zf - .085, dw - .05, .036, 0, TAGS);
      const n = k > 5 ? 9 : t > 2 ? 9 : 7, small = t > 2 || k > 5; let i = base + t * 3;
      for (let q = 0; q < n; q++) { if (q % 3 === 0) i++; if (rnd() < .05) continue; const px = x + (q - (n - 1) / 2) * (dw - .09) / n, pz = zf - .15 - rnd() * .02; if (k === 7 && t < 3) { if (q < 6) A.carton(K, x + (q - 2.5) * .125, y, pz - .02, 0, .085, .215, FRESH(2 + i % 2)); } else if (small) { A.can(K, px, y, pz, .03, .125, DRINK(i)); if (t > 1) A.can(K, px, y + .125, pz, .03, .125, DRINK(i)); } else A.bottle(K, px, y, pz, .036, .255, DRINK(i), ['#5a2414', '#d8e9f0', '#c9873a', '#8fbf4a', '#e0ecef', '#d77a2b', '#3f2417', '#cfe4da'][i % 8], ['#c8322a', '#2f73b5', '#f0f0f0', '#3a8a4b'][i % 4]); }
    });
  }
  solid.push([-W / 2, -D / 2, W / 2, zf + .05]); shelves.push([1.2, zf + .75, PI], [-1.2, zf + .75, PI]); spots.push([0, zf + .8, 'shelf', '🥤', 2]);
  spots.push([-1.18, -1.4, 'shelf', '🍪', 0], [1.18, -1.4, 'shelf', '🍜', 1]);

  // ---- chilled meals: an open cabinet on the right wall
  const cx = W / 2 - .36, cz = -.55, cl = 2.6;
  box(cx + .28, 1, cz, .06, 1.95, cl, '#eef0ef', 'plastic'); box(cx, .22, cz, .62, .44, cl, '#dfe2e1', 'plastic'); box(cx, 1.93, cz, .6, .12, cl, main, 'plastic'); for (const s of [-1, 1]) box(cx, 1, cz + s * (cl / 2 + .02), .64, 1.98, .05, '#d9dcdb', 'plastic'); print(cx - .302, 1.93, cz, 1.2, .1, -PI / 2, CAT(3), {});
  glow(cx - .22, 1.86, cz, .05, .02, cl - .1, '#f4faff', 5);
  [.47, .83, 1.17, 1.5].forEach((y, t) => { const d = t ? .4 - t * .03 : .52; box(cx + .24 - d / 2, y - .012, cz, d, .02, cl - .05, '#e6e8e7', 'metal', { bevel: 0 }); tags(cx + .235 - d, y - .01, cz, cl - .05, .04, -PI / 2, TAG2);
    for (let q = 0; q < (t < 2 ? 11 : 21); q++) { if (rnd() < .08) continue; const n = t < 2 ? 11 : 21, pz = cz + (q - (n - 1) / 2) * (cl - .12) / n, px = cx + .24 - d + .14; if (t < 2) for (let h = 0; h < 2; h++) A.pack(K, px, y + h * .055, pz, -PI / 2, .2, .05, .17, FRESH(0)), print(px, y + h * .055 + .0515, pz, .2, .17, -PI / 2, FRESH(0), { rx: -PI / 2 }); else if (t === 2) K.sheet((u, v) => { const s = .003 + .05 * (1 - v); return [px - .035 * (1 - v * .4), y + .1 * v, pz + (u - .5) * 2 * s]; }, 1, 1, '#fff', 'gloss', { cell: FRESH(1), both: true }); else A.carton(K, px, y, pz, -PI / 2, .07, .17, FRESH(2 + (q >> 2) % 2)); } });
  solid.push([W / 2 - .7, cz - cl / 2 - .05, W / 2, cz + cl / 2 + .05]); shelves.push([W / 2 - 1.15, cz, PI / 2]);

  // ---- ice cream chest between the cabinet and the noodle bar
  const iz = 1.75; box(W / 2 - .42, .44, iz, .7, .86, 1.3, '#f3f4f4', 'plastic', { open: 'y' }); box(W / 2 - .42, .2, iz, .72, .1, 1.32, main, 'plastic', { cast: false }); for (const s of [-1, 1]) { box(W / 2 - .42 + s * .335, .89, iz, .05, .05, 1.3, '#9aa0a4', 'metal', { cast: false }); box(W / 2 - .42, .89, iz + s * .63, .7, .05, .05, '#9aa0a4', 'metal', { cast: false }); } box(W / 2 - .42, .6, iz, .62, .02, 1.22, '#dfeaf0', 'plastic');
  for (let q = 0; q < 48; q++) { const x = W / 2 - .66 + (q % 4) * .16, y = .7 + (q % 5) * .012, z = iz - .54 + floor(q / 4) * .098, a = PI / 2 + rnd() * .5 - .25; K.box(x, y, z, .15, .03, .075, '#fff', 'gloss', { ry: a - PI / 2, bevel: 0, cast: false }); print(x, y + .016, z, .15, .075, a - PI / 2, [8 - 8 + (floor(q / 8) * 2 + q % 2) % 8, 5.1, 1, .5], { rx: -PI / 2, tag: 'gloss' }); } glass(W / 2 - .42, .9, iz, .64, 1.22, 0, -PI / 2); solid.push([W / 2 - .8, iz - .68, W / 2, iz + .68]);

  // ---- noodle bar: hot water, microwave, a counter along the window
  const wz = 3.35; box(W / 2 - .34, .45, wz, .6, .9, 1.5, '#d5d2cb', 'wood2'); box(W / 2 - .35, .915, wz, .66, .035, 1.54, '#ecebe7', 'stone');
  box(W / 2 - .33, 1.09, wz - .42, .4, .3, .5, '#2b2d30', 'plastic'); print(W / 2 - .535, 1.1, wz - .47, .32, .2, -PI / 2, [7.05, 6.05, .1, .1], { col: '#0c0f12', tag: 'gloss' }); glow(W / 2 - .536, 1.16, wz - .25, .004, .022, .07, '#7fe3a0', 0);
  box(W / 2 - .3, 1.19, wz + .12, .3, .5, .28, '#d2d6d9', 'metal'); box(W / 2 - .47, 1.31, wz + .12, .06, .06, .2, '#26282b', 'plastic'); for (const s of [-1, 1]) cyl(W / 2 - .48, 1.23, wz + .12 + s * .05, .011, .1, '#c23a30', 'plastic', { seg: 7 }); box(W / 2 - .49, .945, wz + .12, .14, .02, .24, '#54585c', 'mesh', { cast: false });
  for (let i = 0; i < 3; i++) cyl(W / 2 - .3, 1.0 + i * .05, wz + .5, .05, .1, '#f5f3ee', 'paper'); box(W / 2 - .3, 1.02, wz + .64, .1, .17, .09, '#b98a55', 'wood'); solid.push([W / 2 - .7, wz - .77, W / 2, wz + .77]); spots.push([W / 2 - 1.15, wz, 'water', '♨️']);
  const bz = D / 2 - .33; box(2.46, 1.0025, bz, 2.7, .045, .42, '#c79a68', 'lacquer', { cast: false }); for (const x of [1.25, 2.46, 3.7]) tube([[x, .97, bz], [x, .03, bz]], .022, '#33373b'); solid.push([1.1, bz - .2, W / 2, D / 2]);
  for (let k = 0; k < 4; k++) { const x = 1.5 + k * .6, z = bz - .55; K.lathe(x, 0, z, [[.19, 0], [.19, .012], [.03, .03], [.022, .05], [.022, .68]], '#8d9398', 'chrome', { seg: 12 }); K.lathe(x, .69, z, [[.15, 0], [.168, .015], [.168, .045], [.14, .06]], ['#c8893e', '#3a4a45'][k % 2], 'leather', { seg: 14 }); tube(Array.from({ length: 9 }, (_, i) => [x + Math.sin(i / 8 * PI * 2) * .13, .28, z + Math.cos(i / 8 * PI * 2) * .13]), .008, '#8d9398', 'chrome', 5); seats.push([x, z, 0, .75]); }

  // ---- the till
  const tx = -W / 2 + 1.75, tz = 3.05, th = .98, len = 2.5; // the clerk stands on the wall side
  box(tx, th / 2, tz, .62, th, len, main, 'wood2'); box(tx, .07, tz, .56, .14, len - .04, '#2e3134'); box(tx - .02, th + .015, tz, .72, .035, len + .06, '#e6e3dc', 'stone'); box(tx + .325, .55, tz, .02, .5, len - .2, pale, 'plastic', { cast: false }); for (const s of [-.8, -.3]) print(tx + .337, .55, tz + s, .46, .46, PI / 2, POST(s < -.5 ? 0 : 1));
  [.24, .43, .62].forEach((y, t) => { box(tx + .39, y, tz + .55, .13, .012, 1.1, '#c9cdd0', 'metal', { bevel: 0, cast: false }); goods(tx + .33, y + .008, tz + .55, PI / 2, 1.08, 'box', .1); });
  A.register(K, tx - .06, th + .032, tz - .1, -PI / 2 + PI, SCREEN);
  // coffee machine, cups and warm drinks on the end nearest the door
  box(tx - .02, th + .28, tz + .93, .46, .5, .38, '#24272b', 'plastic'); box(tx + .15, th + .2, tz + .93, .14, .28, .27, '#0e1012', 'gloss', { cast: false }); glow(tx + .213, th + .42, tz + .93, .004, .1, .17, '#9fd2e2', 0); for (const s of [-1, 1]) cyl(tx + .16, th + .29, tz + .93 + s * .04, .009, .05, '#c9ced3', 'chrome', { seg: 7 }); for (let i = 0; i < 7; i++) cyl(tx + .1, th + .08 + i * .022, tz + .62, .042, .09, '#f4f1ea', 'paper', { seg: 12 });
  box(tx + .04, th + .23, tz - .92, .42, .4, .5, '#c9cdd0', 'metal', { open: 'x' }); glow(tx + .02, th + .41, tz - .92, .3, .008, .42, '#ffdca6', 5); for (let t = 0; t < 2; t++) for (let q = 0; q < 6; q++) A.can(K, tx + .19, th + .05 + t * .18, tz - 1.11 + q * .076, .03, .115, DRINK(q * 3 + t)); glass(tx + .255, th + .23, tz - .92, .46, .36, PI / 2);
  // wall behind the clerk: plain packs in a dark case, notices
  const bx = -W / 2 + .13; box(bx, 1.55, tz, .2, 1.25, 2.3, '#33363a', 'plastic'); for (let r = 0; r < 6; r++) { box(bx + .1, 1 + r * .2, tz, .07, .012, 2.24, '#80858a', 'metal', { bevel: 0, cast: false }); print(bx + .118, 1.085 + r * .2, tz, 2.2, .145, PI / 2, PACKS); } glow(bx + .15, 2.2, tz, .03, .015, 2.2, '#ffffff', 2); box(-W / 2 + .24, .45, tz, .42, .88, 2.4, '#d9d6cf', 'wood2'); print(-W / 2 + .012, 2.5, tz, 1.5, .34, PI / 2, AD(1));
  solid.push([-W / 2, tz - 1.25, -W / 2 + .5, tz + 1.25], [tx - .36, tz - len / 2, tx + .45, tz + len / 2], [-W / 2, tz + 1.24, tx, tz + 1.34]); box((-W / 2 + tx - .3) / 2, .5, tz + 1.27, tx - .3 + W / 2, .98, .04, pale, 'plastic');
  const counter = [tx + 1.0, tz - .1]; cast.push({ x: tx - .82, z: tz - .1, yaw: PI / 2, m: 'staff', y0: 0, top: main, role: 'staff' });

  // ---- walls and small things by the door
  const lx = -W / 2; for (let k = 0; k < 3; k++) { const z = -3.4 + k * 1.05; // wall rack with daily goods on the left
    [.13, .5, .86, 1.22, 1.55].forEach((y, t) => { box(lx + .2, y - .012, z, .36, .022, 1.02, shelf, 'plastic', { bevel: .003 }); tags(lx + .392, y - .012, z, 1.02, .042, PI / 2, t % 2 ? TAGS : TAG2, { rx: -.12 }); goods(lx + .02, y, z, PI / 2, .98, ['packet', 'box', 'box', 'box', 'cup'][(t + k) % 5], .32); }); }
  box(lx + .02, .95, -2.35, .03, 1.85, 3.2, '#d9d9d6', 'mesh'); box(lx + .2, .06, -2.35, .38, .12, 3.18, '#55585c'); solid.push([lx, -3.95, lx + .45, -.75]); shelves.push([lx + .95, -2.35, -PI / 2]);
  print(lx + .012, 1.75, 1.0, .62, .86, PI / 2, POST(1)); print(W / 2 - .012, 2.25, 1.75, .9, .42, -PI / 2, AD(2)); print(W / 2 - .012, 1.95, 3.3, .6, .8, -PI / 2, POST(0));
  for (let i = 0; i < 6; i++) box(-1.0, .1 + i * .05, D / 2 - .5, .42, .19, .29, '#a83a31', 'plastic', { open: i < 5 ? 'y' : '', cast: false }); solid.push([-1.25, D / 2 - .7, -.95 + .18, D / 2 - .2]);
  K.lathe(1.02, 0, D / 2 - .3, [[.12, 0], [.13, .5], [.125, .5], [.115, .03]], '#4c5a62', 'plastic', { cap: false }); for (const a of [0, 1.9, 4]) { const x = 1.02 + Math.sin(a) * .05, z = D / 2 - .3 + Math.cos(a) * .05; K.lathe(x, .06, z, [[.012, 0], [.035, .2], [.03, .55], [.008, .62], [.008, .7]], ['#24304a', '#6a2f2f', '#2d4a3b'][round(a / 2)], 'cloth', { seg: 7 }); }

  const art = (at, r) => {
    const food = [['#e9b949', '#f3d27a'], ['#d2601f', '#f0a040'], ['#f2c230', '#fbe28a'], ['#29402b', '#4c6b3c'], ['#a5572a', '#d98d4a'], ['#ead9a8', '#f7edcf'], ['#efc42f', '#e39b1c'], ['#e0457a', '#7cc04a']];
    ['바삭 감자', '매콤 콘칩', '치즈 볼', '김 부각', '고구마 스틱', '마늘 칩', '구운 옥수수', '과일 젤리'].forEach((n, i) => at(i, 2, 1, 1, A.bagArt(n, ['#c8372d', '#7c2f86', '#e08a1e', '#1f5a46', '#7a3f22', '#2f6da8', '#d9a514', '#c33a78'][i], ['#e8743a', '#c4457a', '#f3b63c', '#4a8a5a', '#b9743a', '#6fb0d8', '#eecb4a', '#ee86a8'][i], food[i], r)));
    ['얼큰 라면', '사골 라면', '김치 라면', '해물 우동', '매운 라면', '된장 라면', '볶음면', '잔치국수'].forEach((n, i) => at(i, 3, 1, 1, A.wrapArt(n, ['#b3261e', '#8a6a2f', '#c4402a', '#1f6a8a', '#a01818', '#7d5a22', '#2a2a2c', '#3e7d52'][i], ['#e2542e', '#d6b266', '#e98a3a', '#58a8c0', '#d8412c', '#b88a42', '#a03028', '#8dbb7a'][i])));
    ['콜라', '생수', '오렌지', '녹차', '이온음료', '보리차', '커피', '사이다'].forEach((n, i) => at(i, 4, 1, 1, A.wrapArt(n, ['#a81e1e', '#2c7fc0', '#e07818', '#4d8a34', '#2f6fc4', '#a06a24', '#4a2f22', '#3a9a5a'][i], ['#d43a2e', '#8cc8ea', '#f5b03a', '#9cc860', '#dff0fa', '#d8a350', '#8a6446', '#c6e8c4'][i], '#ffffff')));
    ['초코 과자', '버터 쿠키', '크래커', '비스킷', '칫솔 세트', '물티슈', '초콜릿', '껌'].forEach((n, i) => at(i, 5, 1, 1, A.boxArt(n, ['#4a2618', '#c79a34', '#b8402c', '#355f8c', '#3a8aa0', '#7ab0a0', '#6a2436', '#3c8a5c'][i], ['#8a4a2c', '#ead08a', '#e08a4a', '#7aa6cc', '#a6dbe4', '#d6ece6', '#b04a5c', '#a6d8b0'][i], food[i], r)));
    at(0, 6, 1, 1, (g, w, h) => { g.fillStyle = '#1d1c1c'; g.fillRect(0, 0, w, h); const c = (x, y, a, b, f) => { g.fillStyle = f; g.fillRect(x * w, y * h, a * w, b * h); }; c(.05, .07, .5, .86, '#f6f3ea'); c(.6, .07, .35, .4, '#c4552c'); c(.6, .53, .35, .4, '#6e9a3e'); for (let i = 0; i < 60; i++) c(.62 + r() * .28, .1 + r() * .32, .04, .03, r() < .5 ? '#e08a4a' : '#8a2c18'); for (let i = 0; i < 40; i++) c(.62 + r() * .28, .56 + r() * .32, .05, .02, r() < .5 ? '#a8c860' : '#3f6a28'); c(.26, .42, .09, .09, '#2a2020'); c(0, .8, 1, .13, 'rgba(255,214,90,.95)'); A.words(g, '제육 도시락', w / 2, h * .865, w * .8, 13, '#3a1c10'); });
    at(1, 6, 1, 1, (g, w, h) => { g.fillStyle = '#20302a'; g.fillRect(0, 0, w, h); g.fillStyle = '#f4f2ea'; g.fillRect(w * .3, 0, w * .4, h); A.words(g, '참치', w / 2, h * .5, w * .36, 26, '#a8321f'); A.words(g, '삼각김밥', w / 2, h * .72, w * .38, 13, '#22302a'); });
    at(2, 6, 1, 1, A.boxArt('우유', '#eef4f8', '#3f82bc', ['#fff'], r)); at(3, 6, 1, 1, A.boxArt('딸기우유', '#f6cfd8', '#d8587a', ['#e0405a', '#f28aa0'], r));
    at(4, 6, 2, .5, A.strip(r, 12)); at(4, 6.5, 2, .5, A.strip(r, 10)); at(6, 6, 1, 1, A.screenArt);
    at(7, 6, 1, 1, (g, w, h) => { g.fillStyle = '#1c1e21'; g.fillRect(0, 0, w, h); for (let i = 0; i < 24; i++) { g.fillStyle = ['#dfe0dc', '#cfd3d6', '#b9a88a', '#8a97a3', '#d8d2c4', '#6f7a74'][floor(r() * 6)]; g.fillRect(i * w / 24 + .6, 5, w / 24 - 1.2, h - 5); g.fillStyle = 'rgba(40,40,40,.55)'; g.fillRect(i * w / 24 + 1.4, h * .55, w / 24 - 2.8, h * .1); } });
    at(0, 7, 3, .6, A.sign(name, main)); ['라면, 즉석식품', '과자, 간식', '생활용품', '도시락, 김밥'].slice(0, 3).forEach((n, i) => at(3 + i, 7, 1, .5, A.sign(n, main)));
    ['1+1 행사', '새로 나왔어요', '차갑게 드세요'].forEach((n, i) => at(3 + i, 7.5, 1, .5, A.sign(n, ['#f3c623', '#d8432f', '#2f86c0'][i], i ? '#fff' : '#7a1c10', 'rgba(255,255,255,.6)')));
    at(6, 7, 1, 1, A.poster('따뜻한 커피', '갓 내린 한 잔', ['#5a3524', '#c08a52'], '#fff3df', (g, w, h) => { g.fillStyle = '#f7f2e8'; g.beginPath(); g.moveTo(w * .3, h * .34); g.lineTo(w * .7, h * .34); g.lineTo(w * .64, h * .8); g.lineTo(w * .36, h * .8); g.fill(); g.fillStyle = '#8a5a34'; g.fillRect(w * .32, h * .48, w * .36, h * .16); }));
    at(7, 7, 1, 1, A.poster('야식 세트', '밤 9시부터', ['#23305c', '#7a4a86'], '#ffe9a8', (g, w, h) => { g.fillStyle = '#ffdf7a'; g.beginPath(); g.arc(w * .68, h * .42, h * .12, 0, 7); g.fill(); g.fillStyle = '#c23a2a'; g.beginPath(); g.ellipse(w * .42, h * .66, w * .24, h * .12, 0, 0, 7); g.fill(); g.fillStyle = '#f4d27a'; for (let i = 0; i < 6; i++) g.fillRect(w * (.24 + i * .06), h * .58, 3, h * .12); }));
  };
  return { kit: K, art, W, D, H, solid, seats, spots, cast, shelves, counter, warmer: [W / 2, wz], c1: main, till: { x: tx + .18, y: th + .032, z: tz - .42, yaw: PI / 2 } };
}

// One coloured mesh for a portion. Dimensions in metres, local +z
// towards the window. The water column only exists under the nozzle.
export function snackMesh(T, name, ready) {
  const p = [], c = [], indices = [], colour = new T.Color();
  function add(shape, tint, x, y, z, angle = 0) {
    const first = p.length / 3;
    shape.rotateY(angle).translate(x, y, z);
    p.push(...shape.attributes.position.array);
    colour.set(tint);
    for (let i = 0; i < shape.attributes.position.count; i++) c.push(colour.r, colour.g, colour.b);
    for (const j of shape.index.array) indices.push(first + j);
    shape.dispose();
  }
  const box = (x,y,z,w,h,d,col,a) => add(new T.BoxGeometry(w,h,d),col,x,y,z,a);
  const disc = (x,y,z,r,h,col,b = r) => add(new T.CylinderGeometry(r,b,h,20),col,x,y,z);
  if (name === '컵라면') {
    disc(0,.05,0,.049,.10,'#f6f3ec',.035);
    disc(0,.047,0,.046,.062,'#cf3a24',.038);
    disc(0,.097,0,.051,.008,'#f8f5ef');
    disc(0,.102,0,.045,.004,'#ad4717');
    if (!ready) {
      disc(.024,.164,-.026,.003,.124,'#cde4ed');
      box(-.013,.111,.021,.07,.002,.043,'#f5e7c2',-.25);
    } else {
      for (let j = -2; j <= 2; j++) box(j*.009,.105,0,.005,.004,.053,'#ffda74',j*.26);
      box(.023,.108,.007,.009,.003,.024,'#519739',.65);
      box(-.018,.108,-.013,.014,.003,.011,'#cf3917');
    }
  } else if (name === '도시락') {
    box(0,.018,0,.225,.036,.14,'#27262a');
    box(-.052,.038,0,.098,.016,.119,'#fff6db');
    box(.051,.038,.022,.092,.012,.068,'#924125');
    for (const x of [.027,.054,.081]) box(x,.048,.021,.02,.012,.06,'#da893e',.1);
    box(.028,.038,-.039,.046,.012,.034,'#cb4723');
    box(.08,.038,-.039,.044,.012,.034,'#669238');
    if (!ready) box(0,.059,0,.09,.005,.145,'#e2c589');
  } else {
    box(0,.003,0,.215,.006,.091,'#fcf3e1');
    box(0,.012,0,.2,.009,.01,'#cd9954');
    box(.024,.024,0,.128,.035,.042,'#dc8839');
    for (let j = 0; j < 4; j++) box(j*.026-.016,.043,0,.005,.003,.04,'#984023',.32);
  }
  if (ready && name !== '핫바') for (const side of [-1,1]) box(0,.004,-.085+side*.006,.209,.005,.005,'#d9b67a');
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
