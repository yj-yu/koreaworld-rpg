// Shapes of Korean street stalls (노점, 거리가게), made in code: food carts under a tarp, the steel booths of licensed streets, a canopy
//   tent with goods, a parasol table and the orange drinking tent (포장마차). One stall is put together from a form and what it sells,
//   so no two in a row look the same. Used by street-stalls.js, which joins the stalls near the viewer into one mesh.
//   Facts: booths of Yeongjung-ro are 2.1 x 1.6 m (mediahub.seoul.go.kr/archives/1253445), those of the cup rice street in Noryangjin
//   2.8 x 2.15 m (939349) with white panels, green and brown posts and a raised front (photos of 2004807), the city's limit is 3 x 2.5 m.
//   Everything else (heights, goods, colours, wear) is typical of such stalls and drawn by eye: estimates. No shop names, no brands.
// Own space: x along the kerb, y up, customers at -z, metres. Nothing here touches the page, so tests build every stall in node.
import { Shape } from '../app-ext/prop-shape.js';
import { CELLS } from './stall-pictures.js';

const T = Math.PI * 2, { sin, cos, floor, hypot, min, max } = Math;
/** what a surface is; street-stalls.js draws each its own way */
export const LOOK = { plain: 0, metal: 1, cloth: 2, picture: 3, lit: 4, bulb: 5, wet: 6, holes: 7, sauce: 8, tent: 9, vinyl: 10, steam: 11 };
const STEEL = [.6, .61, .62], TUBE = [.42, .43, .44], IRON = [.045, .044, .045], WHITE = [.86, .85, .82], WOOD = [.42, .27, .14], STICK = [.72, .55, .32], BLACK = [.02, .02, .022];
const hash = (a, b = 0) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// ---- what a stall is: form, size [along the kerb, depth, height], what lies on its counter from left to right
export const GOODS = {
  tteok: ['pan', 'tank', 'fry'], chicken: ['grill', 'sauces'], hotteok: ['griddle', 'dough'], bung: ['molds', 'rack'], egg: ['eggs', 'cups'],
  potato: ['spiral', 'fryer'], fruit: ['skewers', 'syrup'], tako: ['balls', 'sauces'], rice: ['bowls', 'cooker', 'pan'], sundae: ['steamer', 'pan', 'tank'],
  gear: ['tray', 'tray'], socks: ['packs', 'packs'], hats: ['caps', 'caps'], tent: [],
};
export const FORMS = { cart: [2.3, 1.5, 2.45], booth: [2.1, 1.6, 2.5], wide: [2.8, 2.15, 2.6], canopy: [2.6, 1.9, 2.6], parasol: [2.2, 1.5, 2.4], tent: [4, 2.6, 2.4] };
export const FOODS = ['tteok', 'chicken', 'hotteok', 'bung', 'egg', 'potato', 'fruit', 'tako', 'rice', 'sundae'];
/** tarps and awnings, two colours each: [cloth, stripe or the same] */
export const CLOTHS = [[[.62, .05, .035], [.8, .78, .72]], [[.04, .13, .42], [.04, .13, .42]], [[.72, .2, .02], [.72, .2, .02]], [[.03, .24, .13], [.78, .77, .72]], [[.66, .5, .06], [.62, .06, .04]], [[.05, .22, .5], [.8, .8, .77]], [[.36, .035, .05], [.36, .035, .05]]];
/** panels and posts of the booths: [panel, posts, roof] */
export const PAINTS = [[[.74, .73, .68], [.05, .22, .1], [.2, .21, .21]], [[.16, .055, .035], [.1, .035, .025], [.13, .05, .035]], [[.3, .31, .32], [.1, .1, .11], [.16, .16, .17]], [[.7, .68, .6], [.2, .1, .05], [.24, .12, .06]]];

// flat picture facing +z with its own cell of the sheet
const picture = (s, x, y, z, w, h, cell, { look = LOOK.picture, yaw = 0, tilt = 0, tint = [1, 1, 1] } = {}) => {
  const [u0, v0, u1, v1] = CELLS[cell];
  s.at(x, y, z, yaw, () => s.tag({ look, uv: p => [u0 + (p[0] / w + .5) * (u1 - u0), v0 + (p[1] / h + .5) * (v1 - v0)] }, () => s.plate(0, 0, 0, w, h, tint)), tilt);
};
const as = (s, look, fn) => s.tag({ look }, fn);

// ---- things on the counter. Each fills a place w wide and d deep; y is the top of the counter
const PLACE = {
  // rice cakes in red sauce: a steel pan with a rolled rim, cakes lying every way, sheets of fish cake, leek
  pan(s, pick, x, y, z, w, d, r) {
    as(s, LOOK.metal, () => { s.box(x, y, z, w, .075, d, STEEL, { skip: 'bt', taper: -.012 }); for (const k of [-1, 1]) { s.box(x, y + .07, z + k * d / 2, w + .05, .012, .03, STEEL, { skip: 'b' }); s.box(x + k * w / 2, y + .07, z, .03, .012, d, STEEL, { skip: 'b' }); } });
    s.at(x, y + .05, z, 0, () => { const [u0, v0, u1, v1] = CELLS.sauce; s.tag({ look: LOOK.sauce, uv: p => [u0 + (p[0] / w + .5) * (u1 - u0), v0 + (.5 - p[1] / d) * (v1 - v0)] }, () => s.plate(0, 0, 0, w - .02, d - .02, [1, 1, 1])); }, -Math.PI / 2);
    as(s, LOOK.wet, () => {
      for (let i = 0; i < pick(34, 13, 0); i++) { const a = r(i, 1) * T, L = .035 + .012 * r(i, 2), px = x + (r(i, 3) - .5) * (w - .1), pz = z + (r(i, 4) - .5) * (d - .1), h = y + .054 + .012 * r(i, 5); s.tube([[px - cos(a) * L, h, pz - sin(a) * L], [px + cos(a) * L, h + .006, pz + sin(a) * L]], .0115, pick(6, 4), [.62, .075, .018]); }
      for (let i = 0; i < pick(9, 4, 0); i++) s.at(x + (r(i, 6) - .5) * (w - .14), y + .062, z + (r(i, 7) - .5) * (d - .12), r(i, 8) * T, () => s.box(0, 0, 0, .07, .006, .05, [.58, .24, .07], { skip: 'b' }), .25);
      for (let i = 0; i < pick(14, 0); i++) s.box(x + (r(i, 9) - .5) * (w - .1), y + .068, z + (r(i, 10) - .5) * (d - .1), .016, .004, .01, [.12, .32, .05], { skip: 'b' });
    });
    if (s.level < 2) as(s, LOOK.metal, () => { s.tube([[x + w * .1, y + .07, z + d * .1], [x + w * .3, y + .2, z - d * .5]], .007, 4, STEEL); s.at(x + w * .08, y + .065, z + d * .12, .4, () => s.box(0, 0, 0, .09, .012, .07, STEEL, { taper: .012 })); });
  },
  // fish cake on sticks standing in broth: a steel tank with dividers
  tank(s, pick, x, y, z, w, d, r) {
    as(s, LOOK.metal, () => { s.box(x, y, z, w, .16, d, STEEL, { skip: 'bt' }); for (const k of [-1, 1]) { s.box(x, y + .155, z + k * d / 2, w + .02, .012, .02, STEEL, { skip: 'b' }); s.box(x + k * w / 2, y + .155, z, .02, .012, d, STEEL, { skip: 'b' }); } if (s.level < 2) s.box(x, y + .09, z, .006, .075, d - .02, STEEL); });
    as(s, LOOK.wet, () => s.quad([x - w / 2, y + .125, z + d / 2], [x + w / 2, y + .125, z + d / 2], [x + w / 2, y + .125, z - d / 2], [x - w / 2, y + .125, z - d / 2], [.42, .25, .075]));
    for (let i = 0, n = pick(22, 11, 0); i < n; i++) {
      const px = x - w * .42 + w * .84 * ((i % (n / 2)) + .3 + .4 * r(i, 1)) / (n / 2), back = i >= n / 2, pz = z + (back ? -.3 : .12) * d, lean = (r(i, 2) - .5) * .25, tip = [px + lean * .2, y + .33 + .03 * r(i, 3), pz - .1 + .05 * r(i, 4)];
      s.bar([px, y + .1, pz], tip, .006, .006, STICK);
      as(s, LOOK.wet, () => { const c = [.62 - .1 * r(i, 5), .4, .17]; for (let k = 0; k < pick(3, 2); k++) s.at(px + lean * .03, y + .115 + k * .03, pz - .012 * k, 0, () => s.box(0, 0, 0, .042, .026, .02, c, { skip: 'b' }), -.35); });
    }
    if (s.level < 1) as(s, LOOK.metal, () => { s.turn(x + w * .34, z + d * .28, [[.03, y + .12], [.045, y + .15]], 10, STEEL, { capTop: false }); s.tube([[x + w * .38, y + .15, z + d * .3], [x + w * .52, y + .3, z + d * .55]], .006, 5, STEEL); });
  },
  // fried things on a wire tray: rolls with dark ends, slabs of sweet potato, squid
  fry(s, pick, x, y, z, w, d, r) {
    as(s, LOOK.metal, () => { s.box(x, y, z, w, .03, d, STEEL, { skip: 'b', taper: -.01 }); s.box(x, y + .03, z - d / 2 + .01, w, .05, .012, STEEL); });
    const n = pick(34, 15, 4), c = [[.62, .33, .07], [.7, .42, .11], [.55, .25, .05]];
    for (let i = 0; i < n; i++) {
      const col = floor(i / n * 3), px = x - w / 3 + col * w / 3 + (r(i, 1) - .5) * w * .22, pz = z + (r(i, 2) - .5) * d * .75, h = y + .035 + .028 * floor(r(i, 3) * (s.level ? 2.2 : 3)), t = (r(i, 4) - .5) * 1.2, q = c[col].map(v => v * (.8 + .4 * r(i, 5)));
      if (s.level === 2) { s.box(x - w * .36 + i * w * .24, y + .03, z, w * .2, .06, d * .8, c[i % 3], { skip: 'b', taper: .02 }); continue; }
      if (col === 0) { s.at(px, h + .014, pz, t, () => { s.tube([[-.05, 0, 0], [.05, .003, 0]], .015, pick(7, 5), q); }); }
      else s.at(px, h, pz, t, () => s.box(0, 0, 0, col === 1 ? .1 : .13, .018, col === 1 ? .05 : .032, q, { skip: 'b', bevel: pick(.006, 0) }), (r(i, 6) - .5) * .4);
    }
  },
  // skewers of chicken and leek over a long grill
  grill(s, pick, x, y, z, w, d, r) {
    as(s, LOOK.metal, () => { s.box(x, y, z, w, .13, d * .62, [.2, .2, .2], { skip: 'bt' }); s.box(x, y + .06, z, w - .03, .01, d * .58, [.12, .02, .008], { skip: 'b' }); });
    if (s.level < 2) for (let i = 0; i < pick(12, 7); i++) as(s, LOOK.metal, () => s.box(x, y + .125, z - d * .29 + d * .58 * i / pick(11, 6), w - .02, .006, .006, [.1, .1, .1], { skip: 'b' }));
    const n = pick(9, 7, 3), meat = [[.42, .13, .03], [.5, .18, .045], [.36, .1, .025]];
    for (let i = 0; i < n; i++) {
      const px = x - w * .44 + w * .88 * (i + .5) / n, a = (r(i, 1) - .5) * .12, done = .75 + .45 * r(i, 2);
      if (s.level === 2) { s.box(px, y + .13, z, w / n * .8, .03, d * .62, meat[i % 3], { skip: 'b' }); continue; }
      s.at(px, y + .147, z, a, () => {
        s.bar([0, 0, -d * .3], [0, 0, d * .52], .005, .005, STICK);
        for (let k = 0; k < 6; k++) { const leek = k % 3 === 2, c = (leek ? [.42, .5, .2] : meat[(i + k) % 3]).map(v => v * done), zz = -d * .28 + k * d * .1; as(s, LOOK.wet, () => s.at(0, 0, zz, (r(i, k + 9) - .5) * .5, () => s.box(0, -.014, 0, leek ? .03 : .042 + .008 * r(k, i), .028, d * .082, c, { skip: 'b', bevel: pick(.008, 0) }))); }
      });
    }
  },
  // sauce pots with brushes and squeeze bottles
  sauces(s, pick, x, y, z, w, d, r) {
    if (s.level === 2) return void s.box(x, y, z, w * .7, .12, d * .4, [.45, .08, .03], { skip: 'b' });
    for (let i = 0; i < 3; i++) { const px = x - w * .3 + i * w * .3; as(s, LOOK.metal, () => s.turn(px, z - d * .22, [[.045, y], [.05, y + .1]], pick(12, 7), STEEL, { capTop: false })); as(s, LOOK.wet, () => s.turn(px, z - d * .22, [[.047, y + .08], [.001, y + .081]], pick(12, 7), [[.4, .03, .01], [.2, .07, .02], [.55, .3, .03]][i])); s.bar([px, y + .07, z - d * .2], [px + .03, y + .24, z - d * .1], .008, .008, WOOD); }
    for (let i = 0; i < 4; i++) s.turn(x - w * .32 + i * w * .2, z + d * .24, [[.026, y], [.028, y + .1], [.026, y + .12, 0, 1], [.008, y + .135], [.004, y + .17]], pick(10, 6), [[.62, .03, .02], [.68, .48, .03], [.75, .73, .68], [.1, .035, .015]][i]);
  },
  // iron plate with sweet pancakes, the press lying on it
  griddle(s, pick, x, y, z, w, d, r) {
    as(s, LOOK.metal, () => { s.box(x, y, z, w, .09, d, [.3, .3, .31], { skip: 'bt' }); }); as(s, LOOK.wet, () => s.box(x, y + .085, z, w, .015, d, IRON, { skip: 'b' }));
    const n = pick(11, 9, 6), m = 4;
    for (let i = 0; i < n; i++) { const px = x - w * .37 + (i % m) * w * .245 + (r(i, 1) - .5) * .02, pz = z + (floor(i / m) - 1) * d * .3 + (r(i, 2) - .5) * .02, k = .6 + .7 * r(i, 3), R = .048 + .005 * r(i, 4), c = [.62 * k + .1, .33 * k + .05, .08 * k + .01]; as(s, LOOK.wet, () => s.turn(px, pz, s.level === 2 ? [[R, y + .1], [R, y + .115]] : [[R, y + .1, c], [R, y + .11, c], [R * .72, y + .118, c.map(v => v * .72)], [R * .2, y + .116, c.map(v => v * .8)], [.001, y + .115]], pick(12, 8, 5), c)); }
    if (s.level < 2) { as(s, LOOK.metal, () => { s.turn(x + w * .3, z + d * .3, [[.055, y + .118], [.055, y + .128]], pick(14, 8), STEEL); s.bar([x + w * .3, y + .128, z + d * .3], [x + w * .3, y + .2, z + d * .3], .012, .012, STEEL); }); s.box(x + w * .3, y + .2, z + d * .3, .03, .11, .03, WOOD, { bevel: pick(.006, 0) }); }
  },
  // tubs of dough and of seeds with sugar
  dough(s, pick, x, y, z, w, d, r) {
    if (s.level === 2) return void s.box(x, y, z, w * .8, .12, d * .6, [.72, .7, .64], { skip: 'b' });
    for (const [k, c, f] of [[-.24, [.04, .16, .42], [.8, .76, .64]], [.24, [.66, .64, .58], [.2, .09, .03]]]) { s.turn(x + k * w, z, [[.075, y, c], [.1, y + .11, c, 1], [.106, y + .115, c, 1], [.094, y + .115, c], [.09, y + .09]], pick(16, 9), c, { capTop: false }); s.turn(x + k * w, z, [[.092, y + .092], [.05, y + .106], [.001, y + .112]], pick(12, 7), f); }
    if (s.level < 1) for (let i = 0; i < 26; i++) s.box(x + .24 * w + (r(i, 1) - .5) * .11, y + .105, z + (r(i, 2) - .5) * .11, .01, .006, .006, i % 3 ? [.6, .5, .26] : [.2, .3, .06], { skip: 'b' });
    PLACE.cups(s, pick, x, y, z - d * .36, w * .5, .1, r);
  },
  // fish shaped irons in a row, some open with batter in them
  molds(s, pick, x, y, z, w, d, r) {
    as(s, LOOK.metal, () => { s.box(x, y, z, w, .1, d * .8, [.26, .26, .27], { skip: 'b' }); });
    const n = pick(7, 7, 4);
    for (let i = 0; i < n; i++) {
      const px = x - w / 2 + w / n * (i + .5), ww = w / n - .014, open = i === 2 || i === 5;
      s.box(px, y + .1, z, ww, .022, d * .7, IRON, { skip: 'b', bevel: pick(.005, 0) });
      if (s.level === 2) continue;
      if (open) { s.at(px, y + .122, z - d * .34, 0, () => s.box(0, 0, 0, ww, d * .3, .02, IRON), -.3); fish(s, px, y + .126, z + d * .02, ww * .4, 0, pick, [.8, .66, .36]); }
      else s.box(px, y + .122, z, ww, .02, d * .68, IRON.map(v => v * 1.5), { skip: 'b', bevel: pick(.006, 0) });
      s.bar([px, y + .125, z + d * .36], [px, y + .115, z + d * .56], .01, .01, [.12, .12, .12]);
    }
  },
  // finished fish breads standing in rows on a wire rack
  rack(s, pick, x, y, z, w, d, r) {
    as(s, LOOK.metal, () => { s.box(x, y, z, w, .02, d, STEEL, { skip: 'b' }); if (s.level < 2) for (let i = 0; i <= pick(8, 4); i++) s.bar([x - w / 2 + w * i / pick(8, 4), y + .05, z - d / 2], [x - w / 2 + w * i / pick(8, 4), y + .05, z + d / 2], .004, .004, STEEL); });
    if (s.level === 2) return void s.box(x, y + .04, z, w * .85, .06, d * .8, [.55, .29, .08], { skip: 'b' });
    for (let i = 0, n = pick(14, 8); i < n; i++) { const c = .75 + .4 * r(i, 1); fish(s, x - w * .36 + (i % 4) * w * .24, y + .056 + floor(i / 8) * .03, z + (floor(i / 4) % 2 ? .22 : -.22) * d, .058, r(i, 2) * .4 - .2 + .3, pick, [.62 * c, .32 * c, .085 * c]); }
  },
  // long buns with an egg in the top, in and beside their iron
  eggs(s, pick, x, y, z, w, d, r) {
    as(s, LOOK.metal, () => { s.box(x, y, z, w, .11, d, [.3, .3, .31], { skip: 'b' }); }); s.box(x, y + .108, z, w - .03, .008, d - .03, IRON, { skip: 'b' });
    const nx = pick(8, 7, 3), nz = 3;
    for (let i = 0; i < nx * nz; i++) {
      const px = x - w * .44 + w * .88 * ((i % nx) + .5) / nx, pz = z + (floor(i / nx) - 1) * d * .3, k = .8 + .35 * r(i, 1), up = r(i, 2) > .55 ? .035 : 0, c = [.66 * k, .39 * k, .11 * k];
      if (s.level === 2) { s.box(px, y + .11, pz, w / nx * .8, .03, d * .24, c, { skip: 'b' }); continue; }
      s.box(px, y + .112 + up, pz, w / nx * .62, .034, d * .25, c, { skip: 'b', bevel: pick(.012, 0), taper: pick(0, .008) });
      as(s, LOOK.wet, () => s.turn(px, pz, [[w / nx * .24, y + .147 + up, [.8, .74, .6]], [w / nx * .13, y + .15 + up, [.78, .42, .03]], [.001, y + .156 + up]], pick(9, 6), [.8, .74, .6]));
    }
  },
  cups(s, pick, x, y, z, w, d, r) {
    for (let i = 0; i < pick(3, 2, 1); i++) { const px = x + (i - 1) * .085, h = .16 + .12 * r(i, 1); s.turn(px, z, [[.03, y], [.036, y + h * .97, WHITE, 1], [.04, y + h, WHITE, 1], [.036, y + h]], pick(12, 7, 5), WHITE); }
  },
  // whole potatoes cut into a spiral, standing on sticks in a rack
  spiral(s, pick, x, y, z, w, d, r) {
    as(s, LOOK.metal, () => s.box(x, y, z, w, .07, d * .5, STEEL, { skip: 'b' }));
    for (let i = 0, n = pick(8, 6, 4); i < n; i++) {
      const px = x - w * .42 + w * .84 * (i + .5) / n, pz = z + (i % 2 ? .1 : -.1) * d, k = .8 + .35 * r(i, 1), c = [.68 * k, .4 * k, .09 * k], turns = pick(9, 6, 1);
      s.bar([px, y + .05, pz], [px, y + .47, pz], .006, .006, STICK, { caps: false });
      if (s.level === 2) { s.turn(px, pz, [[.024, y + .13], [.03, y + .28], [.018, y + .45]], 5, c); continue; }
      const p = []; for (let j = 0; j < turns; j++) { const t = j / turns, R = .03 * (.72 + .5 * sin(t * Math.PI)), yy = y + .13 + t * .32; p.push([.009, yy, c.map(v => v * .55), 1], [R, yy + .004, c, 1], [R * .94, yy + .012, c, 1]); }
      p.push([.008, y + .46]); s.turn(px, pz, p, pick(9, 6), c);
    }
  },
  // deep fryer with its basket, shakers of seasoning
  fryer(s, pick, x, y, z, w, d, r) {
    as(s, LOOK.metal, () => { s.box(x, y, z - d * .08, w * .8, .2, d * .7, STEEL, { skip: 'bt' }); s.box(x, y, z - d * .4, w * .8, .32, .05, STEEL, { skip: 'b' }); }); as(s, LOOK.wet, () => s.quad([x - w * .39, y + .16, z + d * .26], [x + w * .39, y + .16, z + d * .26], [x + w * .39, y + .16, z - d * .4], [x - w * .39, y + .16, z - d * .4], [.36, .2, .03]));
    if (s.level < 2) { as(s, LOOK.metal, () => { s.box(x, y + .13, z - d * .06, w * .5, .1, d * .42, [.32, .32, .33], { skip: 'tb' }); s.bar([x, y + .22, z + d * .15], [x, y + .28, z + d * .5], .012, .012, BLACK); }); for (let i = 0; i < 3; i++) s.turn(x - w * .3 + i * .09, z + d * .4, [[.028, y], [.028, y + .1, [.66, .64, .6], 1], [.03, y + .105], [.024, y + .125]], pick(10, 6), [[.6, .07, .03], [.7, .45, .05], [.25, .4, .08]][i]); }
  },
  // strawberries, grapes and tangerines under hard sugar, stuck upright in a block
  skewers(s, pick, x, y, z, w, d, r) {
    s.box(x, y, z, w, .12, d * .55, [.82, .82, .8], { skip: 'b', bevel: pick(.01, 0) });
    for (let i = 0, n = pick(14, 10, 5); i < n; i++) {
      const row = i % 2, px = x - w * .44 + w * .88 * (i + .5) / n, pz = z + (row ? .13 : -.13) * d, kind = floor(i / n * 4), a = (r(i, 1) - .5) * .12, h = .13 + (row ? 0 : .05);
      s.at(px, y + .11, pz, r(i, 3) * 3, () => {
        s.bar([0, 0, 0], [0, h + .24, 0], .005, .005, STICK, { caps: false });
        const col = [[.62, .02, .02], [.24, .4, .06], [.8, .3, .02], [.2, .02, .09]][kind], k = pick(5, 4, 1);
        as(s, LOOK.wet, () => { if (s.level === 2) return void s.turn(0, 0, [[.012, h], [.022, h + .1], [.012, h + .2]], 5, col); for (let j = 0; j < k; j++) { const yy = h + j * .044, R = .021 - (kind === 0 ? .002 * j : 0); s.turn(0, 0, kind === 0 ? [[.006, yy], [R, yy + .028], [R * .7, yy + .04], [.004, yy + .043]] : [[.006, yy], [R * .9, yy + .01], [R, yy + .021], [R * .8, yy + .034], [.004, yy + .042]], pick(7, 6), col, { capTop: false }); } });
      }, a);
    }
  },
  syrup(s, pick, x, y, z, w, d, r) {
    as(s, LOOK.metal, () => { s.box(x, y, z, w * .7, .07, d * .6, [.12, .12, .13], { skip: 'b' }); s.turn(x, z, [[.09, y + .08], [.1, y + .19]], pick(16, 9, 6), STEEL, { capTop: false }); if (s.level < 2) s.bar([x + .09, y + .17, z + .03], [x + .24, y + .2, z + .1], .018, .01, BLACK); }); as(s, LOOK.wet, () => s.turn(x, z, [[.095, y + .15], [.001, y + .151]], pick(12, 8, 5), [.6, .36, .08]));
    PLACE.cups(s, pick, x, y, z - d * .38, .2, .1, r);
  },
  // octopus balls in their dimpled plate, a few boats of them ready
  balls(s, pick, x, y, z, w, d, r) {
    as(s, LOOK.metal, () => s.box(x, y, z, w, .1, d * .7, STEEL, { skip: 'bt' })); s.box(x, y + .09, z, w - .02, .012, d * .68, IRON, { skip: 'b' });
    const nx = pick(11, 8, 4), nz = pick(5, 4, 2);
    for (let i = 0; i < nx * nz; i++) { const px = x - w * .46 + w * .92 * ((i % nx) + .5) / nx, pz = z - d * .32 + d * .64 * (floor(i / nx) + .5) / nz, R = min(w / nx, d * .7 / nz) * .42, k = .7 + .5 * r(i, 1), c = [.6 * k, .32 * k, .075 * k]; as(s, LOOK.wet, () => s.turn(px, pz, [[R, y + .1, c], [R * .85, y + .1 + R * .6, c], [R * .3, y + .1 + R * .95]], pick(8, 6, 4), c)); }
  },
  // four steel bowls of toppings, a stack of white dishes
  bowls(s, pick, x, y, z, w, d, r) {
    const c = [[.5, .06, .02], [.36, .15, .05], [.7, .5, .09], [.1, .2, .04], [.62, .3, .1], [.03, .03, .025]];
    for (let i = 0; i < 6; i++) { const px = x - w * .34 + (i % 3) * w * .34, pz = z + (i > 2 ? .24 : -.24) * d, R = min(w * .155, d * .22); as(s, LOOK.metal, () => s.turn(px, pz, [[R * .75, y], [R, y + .07], [R * 1.06, y + .072]], pick(16, 9, 5), STEEL, { capTop: false })); s.turn(px, pz, [[R * .97, y + .055], [R * .5, y + .082], [.001, y + .088]], pick(12, 8, 5), c[i]); if (s.level < 1) for (let k = 0; k < 10; k++) s.at(px + (r(i, k) - .5) * R, y + .078, pz + (r(k, i) - .5) * R, r(i + k, 5) * 3, () => s.box(0, 0, 0, .03, .008, .012, c[i].map(v => v * (.7 + .8 * r(k, 3))), { skip: 'b' })); }
  },
  cooker(s, pick, x, y, z, w, d, r) {
    s.turn(x, z - d * .1, [[.13, y, [.6, .59, .56]], [.15, y + .04, [.6, .59, .56]], [.15, y + .2, [.6, .59, .56], 1], [.152, y + .205, [.06, .06, .065], 1], [.14, y + .27, [.06, .06, .065]], [.05, y + .29]], pick(20, 11, 6), [.6, .59, .56]);
    if (s.level < 2) for (let i = 0; i < pick(8, 4); i++) s.turn(x + w * .05, z + d * .34, [[.05, y + i * .018], [.075, y + .03 + i * .018]], pick(14, 8), WHITE, { capTop: i === pick(8, 4) - 1 });
  },
  // sausage coiled in a steamer, its lid tilted
  steamer(s, pick, x, y, z, w, d, r) {
    const R = min(w, d) * .42; as(s, LOOK.metal, () => { s.turn(x, z, [[R, y], [R, y + .15], [R * 1.05, y + .155]], pick(20, 11, 6), STEEL, { capTop: false }); if (s.level < 2) s.at(x, y + .17, z - R * .9, 0, () => s.turn(0, 0, [[R, 0], [R * .7, .05], [.02, .07]], pick(16, 9), STEEL), -1.1); });
    as(s, LOOK.wet, () => { if (s.level === 2) return void s.turn(x, z, [[R * .95, y + .12], [.01, y + .15]], 6, [.07, .025, .02]); const p = []; for (let i = 0, n = pick(40, 20); i <= n; i++) { const t = i / n, a = t * T * 2.6, q = R * (.84 - .6 * t); p.push([x + cos(a) * q, y + .13 + .012 * t, z + sin(a) * q]); } s.tube(p, .022, pick(7, 5), [.075, .027, .022]); });
  },
  // rings, earrings and bracelets on dark velvet, trays that lean to the street
  tray(s, pick, x, y, z, w, d, r) {
    s.at(x, y + .05, z, 0, () => { s.box(0, -.02, 0, w * .96, .025, d * .92, [.03, .025, .035], { skip: 'b' }); picture(s, 0, .0062, 0, w * .92, d * .86, r(3, 3) > .5 ? 'rings' : 'cards', { tilt: -Math.PI / 2 }); if (s.level < 1) for (let i = 0; i < 26; i++) as(s, LOOK.metal, () => s.turn(-w * .42 + w * .84 * r(i, 1), -d * .38 + d * .76 * r(i, 2), [[.009, .006], [.011, .012]], 7, i % 3 ? [.7, .48, .16] : [.66, .67, .7], { capTop: false })); }, .16);
    if (s.level < 2) { const px = x + w * .3, pz = z - d * .42; s.turn(px, pz, [[.05, y + .05, BLACK], [.012, y + .07, BLACK], [.012, y + .2, BLACK], [.07, y + .24, BLACK], [.055, y + .34, BLACK], [.02, y + .4]], pick(12, 7), BLACK); }
  },
  // socks in pairs, folded and banded, standing on edge
  packs(s, pick, x, y, z, w, d, r) {
    const C = [[.7, .68, .62], [.05, .06, .1], [.5, .06, .05], [.08, .2, .36], [.62, .42, .1], [.2, .34, .16], [.55, .24, .3], [.24, .22, .2]], nx = pick(8, 6, 3), nz = pick(5, 4, 2);
    s.at(x, y, z, 0, () => {
      s.box(0, 0, 0, w, .06, d, [.5, .36, .2], { skip: 'b' });
      for (let i = 0; i < nx * nz; i++) { const px = -w * .47 + w * .94 * ((i % nx) + .5) / nx, pz = -d * .46 + d * .92 * (floor(i / nx) + .5) / nz, c = C[floor(r(i, 1) * 8)], h = .05 + .02 * r(i, 2); s.at(px, .06, pz, (r(i, 3) - .5) * .15, () => { s.box(0, 0, 0, w / nx * .86, h, d / nz * .8, c, { skip: 'b', bevel: pick(.012, 0) }); if (s.level < 1) s.box(0, .004, 0, w / nx * .3, h, d / nz * .82, [.72, .7, .64], { skip: 'b' }); }); }
    }, .1);
  },
  // beanies and caps set out in rows
  caps(s, pick, x, y, z, w, d, r) {
    const nx = pick(4, 4, 2), nz = pick(3, 3, 2);
    for (let i = 0; i < nx * nz; i++) hat(s, pick, x - w * .46 + w * .92 * ((i % nx) + .5) / nx, y, z - d * .4 + d * .8 * (floor(i / nx) + .5) / nz, r(i, 1) - .5, WOOL[floor(r(i, 2) * 6)], r(i, 3) < .5);
  },
};
const WOOL = [[.05, .05, .055], [.5, .47, .4], [.34, .05, .05], [.06, .12, .26], [.2, .24, .13], [.6, .32, .32]];
function hat(s, pick, x, y, z, yaw, c, cap) { s.at(x, y, z, yaw, () => { s.turn(0, 0, s.level === 2 ? [[.09, 0], [.08, .1], [.01, .13]] : [[.092, 0, c], [.095, .05, c], [.075, .11, c], [.02, .135]], pick(10, 7, 5), c); if (s.level > 1) return; if (cap) s.box(0, 0, .12, .15, .012, .11, c, { bevel: pick(.004, 0) }); else s.turn(0, 0, [[.03, .13], [.028, .17], [.004, .185]], pick(7, 5), c.map(v => v * 1.6)); }); }
function fish(s, x, y, z, L, yaw, pick, c) { // one bread, lying: body, fins and tail in one outline
  const o = [[-1, .1], [-.75, -.36], [-.2, -.55], [.4, -.38], [.72, -.12], [1.15, -.42], [1.05, 0], [1.2, .4], [.72, .14], [.35, .42], [-.25, .56], [-.8, .36]].map(([a, b]) => [a * L * .5, b * L * .62]);
  s.at(x, y, z, yaw, () => { s.prism(o, -.012, .012, c, { side: c.map(v => v * .7), back: false }); if (s.level < 1) for (const k of [-.1, .12, .3]) s.bar([k * L * .5, -.012, .0125], [k * L * .5 + .004, .012, .0125], .003, .002, c.map(v => v * .5)); }, -Math.PI / 2);
}

// ---- parts of the forms
// tarp over a frame: rows of [z, y] from back to front, sagging between the posts, with stripes every `band` metres
function awning(s, x0, x1, line, nx, [a, b], sag, band = .23) {
  const n = max(1, nx), at = (i, j) => { const t = i / n, [z, y] = line[j], k = sin(Math.PI * ((t * 2) % 1)); return [x0 + (x1 - x0) * t, y - sag * k * (j && j < line.length - 1 ? 1 : .45), z]; };
  as(s, LOOK.cloth, () => { for (let j = 0; j + 1 < line.length; j++) for (let i = 0; i < n; i++) { const c = floor((x1 - x0) * i / n / band) % 2 ? b : a; s.quad(at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j), c); } });
}
// the hanging edge of a tarp along x, cut in scallops
function valance(s, x0, x1, z, y, h, n, [a, b]) {
  as(s, LOOK.cloth, () => { for (let i = 0; i < n; i++) { const p = x0 + (x1 - x0) * i / n, q = x0 + (x1 - x0) * (i + 1) / n, w = q - p, c = i % 2 ? b : a; s.face(s.level === 2 ? [[p, y - h, z], [q, y - h, z], [q, y, z], [p, y, z]] : [[p, y - h * .8, z], [p + w * .28, y - h, z], [p + w * .72, y - h, z], [q, y - h * .8, z], [q, y, z], [p, y, z]], c); } });
}
const vinyl = (s, a, b, y0, y1, n = 3, mist = null) => { // hanging clear sheet from a to b ([x, z]), a little wavy
  // mist: of the drinking tents, clouded from inside: the sheet place holds the height (from .3 to .6) and the way along it
  s.tag({ look: LOOK.vinyl, uv: mist == null ? [0, 0] : q => [.3 + .3 * (q[1] - y0) / (y1 - y0), max(0, min(1, (q[0] - a[0]) / (b[0] - a[0]) * .9 + mist * .1))] }, () => { const p = i => { const t = i / n, k = i % n ? (i % 2 ? .03 : -.02) : 0; return [a[0] + (b[0] - a[0]) * t + (b[1] - a[1]) * k * .3, a[1] + (b[1] - a[1]) * t - (b[0] - a[0]) * k * .3]; }; for (let i = 0; i < n; i++) { const [px, pz] = p(i), [qx, qz] = p(i + 1); s.quad([px, y0, pz], [qx, y0, qz], [qx, y1, qz], [px, y1, pz], [.75, .78, .78]); } });
};
function bulb(s, pick, x, y, z, top) {
  as(s, LOOK.bulb, () => s.turn(x, z, s.level === 2 ? [[.012, y], [.034, y + .035], [.014, y + .07]] : [[.006, y], [.026, y + .012], [.035, y + .035], [.024, y + .062], [.014, y + .075]], pick(10, 7, 4), [1, .78, .46]));
  if (s.level < 2) { s.turn(x, z, [[.015, y + .072], [.015, y + .105]], pick(8, 5), BLACK); s.bar([x, y + .1, z], [x, top, z], .006, .006, BLACK, { caps: false }); }
}
function gas(s, pick, x, z, r) { // LPG bottle, grey as the usual 20 kg ones, with its guard ring and hose
  const c = r(7, 7) > .35 ? [.36, .37, .37] : [.5, .08, .05];
  s.turn(x, z, s.level === 2 ? [[.15, 0], [.15, .5], [.05, .62]] : [[.13, 0, c.map(v => v * .6), 1], [.13, .04, c, 1], [.155, .06, c], [.158, .5, c], [.11, .6, c], [.05, .63, c], [.03, .7]], pick(16, 9, 5), c);
  if (s.level < 2) { s.turn(x, z, [[.085, .61], [.09, .75]], pick(12, 7), c.map(v => v * .8), { capTop: false }); s.tube([[x, .7, z], [x + .14, .72, z + .04], [x + .22, .5, z + .1]], .008, 4, [.5, .25, .03]); }
}
function stool(s, pick, x, z, c, yaw) { // plastic stool, four legs that spread
  s.at(x, 0, z, yaw, () => { s.box(0, .4, 0, .29, .035, .29, c, { bevel: pick(.01, 0) }); if (s.level === 2) return void s.box(0, 0, 0, .3, .4, .3, c, { skip: 'tb', taper: .03 }); s.box(0, .345, 0, .27, .056, .27, c.map(v => v * .85), { skip: 'tb' }); for (const a of [-1, 1]) for (const b of [-1, 1]) s.bar([a * .15, 0, b * .15], [a * .115, .4, b * .115], .035, .035, c.map(v => v * .9), { caps: false }); });
}
function bag(s, pick, x, y, z) { s.turn(x, z, [[.1, y + .02, [.7, .7, .66]], [.17, y + .12, [.72, .72, .68]], [.16, y + .38, [.7, .7, .66]], [.19, y + .47, [.76, .76, .72]], [.15, y + .5]], pick(10, 7, 5), [.7, .7, .66], { capTop: false }); }
function crate(s, pick, x, y, z, c) { s.box(x, y, z, .48, .28, .34, c, { skip: s.level ? 'b' : 'bt' }); if (s.level < 1) { s.box(x, y + .06, z, .485, .02, .345, c.map(v => v * .6), { skip: 'tb' }); s.box(x, y + .15, z, .485, .02, .345, c.map(v => v * .6), { skip: 'tb' }); s.box(x, y + .02, z, .46, .16, .32, BLACK, { skip: 'b' }); } }
function foam(s, pick, x, y, z) { s.box(x, y, z, .5, .26, .33, [.83, .83, .81], { skip: 'b', bevel: pick(.012, 0) }); if (s.level < 2) { s.box(x, y + .26, z, .52, .045, .35, [.85, .85, .83], { skip: 'b', bevel: pick(.012, 0) }); s.box(x, y + .13, z, .505, .045, .335, [.5, .38, .2], { skip: 'tb' }); } }
function cards(s, pick, x0, x1, y, z, sell, r) { // hand written price cards hung on pegs
  const n = pick(3, 2, 1); for (let i = 0; i < n; i++) picture(s, x0 + (x1 - x0) * (i + .5) / n, y - .02 * r(i, 2), z, .2, .25, sell + ':price', { yaw: (r(i, 1) - .5) * .12 });
}
/** the counter laid with what the stall sells, from x0 to x1 */
function lay(s, pick, goods, x0, x1, y, z, d, r) {
  const weight = { pan: 1.15, tank: .8, fry: .9, grill: 1.7, sauces: .7, griddle: 1.4, caps: 1, dough: .7, molds: 1.5, rack: 1, eggs: 1.7, cups: .5, spiral: 1.1, fryer: .9, skewers: 1.4, syrup: .7, balls: 1.5, bowls: 1.3, cooker: .6, steamer: .7 }, all = goods.reduce((a, g) => a + (weight[g] || 1), 0);
  let x = x0; goods.forEach((g, i) => { const w = (x1 - x0) * (weight[g] || 1) / all; PLACE[g](s, pick, x + w / 2, y, z, w - .06, d, (a, b) => hash(a + i * 57 + r.seed * 131, b + 11)); x += w; });
}

const dry = sell => sell === 'gear' || sell === 'socks' || sell === 'hats'; // goods, not food

// ---- forms, each with its front to +z (turned to the customers at the end)
const BUILD = {
  // a steel cart on wheels under a tube frame with a tarp, clear sheets on the wind sides
  cart(s, pick, o, r) {
    const [l, d] = FORMS.cart, X = l / 2 - .06, Z = d / 2 - .06, C = CLOTHS[o.cloth], y = .9;
    as(s, LOOK.metal, () => { s.box(0, .16, -.02, l - .34, .7, d - .62, [.44, .45, .46], { skip: 'tb' }); s.box(0, y - .045, 0, l - .22, .045, d - .4, STEEL, { bevel: pick(.01, 0), skip: s.level ? '' : '' }); if (s.level < 2) { s.box(0, y, -d / 2 + .22, l - .24, .2, .012, STEEL); for (const k of [-1, 1]) s.box(k * (l / 2 - .115), y, -.06, .012, .13, d - .55, STEEL); } });
    if (s.level < 2) for (const a of [-.78, .78]) for (const b of [-.3, .3]) s.at(a, .08, b, Math.PI / 2, () => { s.prism(Array.from({ length: pick(12, 7) }, (_, i) => [cos(i / pick(12, 7) * T) * .08, sin(i / pick(12, 7) * T) * .08]), -.02, .02, BLACK); });
    picture(s, 0, .55, d / 2 - .325, l - .36, .52, o.sell + ':menu');
    lay(s, pick, GOODS[o.sell], -X + .1, X - .1, y, .02, d - .62, r);
    as(s, LOOK.metal, () => { for (const a of [-1, 1]) for (const b of [-1, 1]) s.tube([[a * X, 0, b * Z], [a * X, 2.12, b * Z]], .019, pick(7, 5, 3), TUBE, { caps: false }); if (s.level < 2) for (const b of [-1, 1]) s.tube([[-X, 2.1, b * Z], [X, 2.1, b * Z]], .016, 5, TUBE, { caps: false }); if (s.level < 1) for (const a of [-1, 1]) s.tube([[a * X, 2.1, -Z], [a * X, 2.36, 0], [a * X, 2.1, Z]], .015, 5, TUBE, { caps: false }); });
    awning(s, -l / 2 - .12, l / 2 + .12, [[-d / 2 - .12, 2.08], [-d * .22, 2.27], [0, 2.4], [d * .26, 2.27], [d / 2 + .34, 2.06]].filter((_, i) => s.level < 2 || i % 2 === 0), pick(20, 10, 4), C, .05);
    valance(s, -l / 2 - .12, l / 2 + .12, d / 2 + .34, 2.06, .19, pick(11, 11, 5), C);
    as(s, LOOK.cloth, () => { for (const a of [-1, 1]) s.face([[a * (l / 2), 2.09, -d / 2], [a * (l / 2), 2.09, d / 2 + .1], [a * (l / 2), 2.36, 0]], C[0]); s.quad([l / 2 - .02, .25, -d / 2], [-l / 2 + .02, .25, -d / 2], [-l / 2 + .02, 2.09, -d / 2], [l / 2 - .02, 2.09, -d / 2], C[0]); });
    for (const a of [-1, 1]) vinyl(s, [a * (l / 2 - .02), -d / 2], [a * (l / 2 - .02), d / 2 - .1], .55, 2.09, pick(6, 3, 1));
    if (s.level < 2) { s.tag({ look: LOOK.vinyl, uv: [1, 0] }, () => s.tube([[-X, 1.95, Z + .05], [X, 1.94, Z + .05]], .05, pick(8, 5), [.7, .74, .74])); for (const a of [-.7, .7]) s.bar([a, 2.02, Z + .02], [a, 1.88, Z + .08], .02, .006, [.4, .04, .03]); }
    cards(s, pick, -l / 2 + .2, l / 2 - .2, 1.66, Z - .04, o.sell, r);
    for (const a of pick([-.72, 0, .72], [-.55, .55], [0])) bulb(s, pick, a, 1.86, .1, 2.3);
    s.lamps = [[-.5, 1.88, .1], [.5, 1.88, .1]];
    gas(s, pick, -X + .1, -Z - .12, r); if (s.level < 2) { bag(s, pick, X + .1, .3, -.1); crate(s, pick, X - .3, 0, -Z - .1, [.05, .2, .46]); }
    if (s.level < 1) { s.box(X - .2, y, Z - .33, .2, .09, .12, [.62, .6, .55], { skip: 'b' }); s.bar([X - .12, y + .09, Z - .33], [X - .28, y + .1, Z - .33], .06, .004, WHITE); s.turn(-X + .04, Z - .02, [[.055, 1.5], [.055, 1.61]], 12, WHITE, { capBottom: true }); }
  },
  booth(s, pick, o, r, size = FORMS.booth) {
    const [l, d, h] = size, X = l / 2, Z = d / 2, [P, Q, R] = PAINTS[o.paint], y = .95, C = CLOTHS[o.cloth], low = .12, fl = h - .52, wide = l > 2.5;
    // floor frame, posts, panels
    s.box(0, 0, 0, l - .06, low, d - .06, [.05, .05, .055], { skip: 'tb' });
    as(s, LOOK.metal, () => { s.box(0, low, -.02, l - .08, .03, d - .1, [.2, .2, .2], { skip: 'b' }); });
    for (const a of [-1, 1]) for (const b of [-1, 1]) s.box(a * (X - .05), 0, b * (Z - .05), .1, h - .1, .1, Q, { skip: 'tb', bevel: pick(.01, 0) });
    s.tag({ look: LOOK.holes, uv: p => [(p[0] + 2) / 4, (p[1]) / 4] }, () => s.plate(0, (y - .1 + low) / 2, Z - .05, l - .2, y - .1 - low, P));
    for (const a of [-1, 1]) { s.box(a * (X - .045), low, 0, .03, h - .22, d - .2, P, { skip: 'tb' }); if (s.level < 2) for (const k of [-.33, 0, .33]) s.box(a * (X - .028), low + .04, k * d, .008, h - .34, .02, P.map(v => v * .72), { skip: 'tb' }); }
    s.box(0, low, -Z + .045, l - .2, h - .22, .03, P, { skip: 'tb' });
    if (o.shut) { // closed: a steel shutter down to the counter, the shelf folded, the sign dark
      as(s, LOOK.metal, () => { const n = pick(16, 6, 1), y0 = y - .1, k = (fl - y0) / n; for (let i = 0; i < n; i++) s.box(0, y0 + i * k, Z - .06, l - .2, k * .93, .03, [.42, .43, .44], { bevel: pick(.008, 0), skip: 'k' }); if (s.level < 2) { s.box(0, y0 + .03, Z - .03, .3, .02, .03, STEEL); s.box(0, y0 - .02, Z - .035, .05, .07, .03, [.5, .38, .12]); } });
      s.box(0, fl, Z - .06, l, .34, .1, Q); picture(s, 0, fl + .17, Z - .004, l - .16, .28, o.sell + ':name', { tint: [.8, .8, .78] }); picture(s, 0, .52, Z - .046, l * .62, l * .62 * .2, o.sell + ':name', { tint: [.9, .9, .88] });
      s.box(0, h - .12, .06, l + .14, .1, d + .26, R, { bevel: pick(.015, 0) }); if (s.level < 2) { if (!dry(o.sell)) as(s, LOOK.metal, () => s.tube([[X * .5, h - .05, -Z + .3], [X * .5, h + .34, -Z + .3], [X * .5, h + .4, -Z + .16]], .06, pick(10, 6), STEEL)); s.box(-X - .05, 1.3, -Z + .4, .1, .26, .2, [.45, .46, .46], { bevel: pick(.01, 0) }); }
      return;
    }
    // counter, a second shelf for the customers, words on the panel under it
    as(s, LOOK.metal, () => { s.box(0, y - .05, Z - .38, l - .2, .05, .72, STEEL, { bevel: pick(.01, 0) }); s.box(0, y - .1, Z + .02, l - .22, .03, .2, STEEL, { bevel: pick(.008, 0) }); if (s.level < 2) for (const a of [-.35, .35]) s.bar([a * l, y - .1, Z + .08], [a * l, y - .28, Z - .04], .02, .02, STEEL); });
    picture(s, 0, .52, Z - .046, l * .62, l * .62 * .2, o.sell + ':name', { tint: [.9, .9, .88] });
    lay(s, pick, GOODS[o.sell], -X + .14, X - .14, y, Z - .4, .56, r);
    // inside: a red menu with pictures, shelves with stock, a strip lamp
    picture(s, 0, y + .75, -Z + .068, l - .26, (l - .26) * (dry(o.sell) ? .33 : .25), o.sell + (dry(o.sell) ? ':wall' : ':menu')); if (s.level < 2) for (const k of [.06]) { s.box(0, y + .12 + k, -Z + .2, l - .26, .02, .26, [.3, .3, .3]); for (let i = 0; i < pick(9, 5); i++) { const w = .1 + .1 * r(i, k * 9 + 2), c = [[.62, .6, .55], [.45, .28, .13], [.55, .07, .04], [.08, .2, .1], [.7, .55, .1]][floor(r(i, 4 + k * 7) * 5)]; s.box(-X + .24 + i * (l - .4) / pick(9, 5), y + .14 + k, -Z + .2, w, .1 + .14 * r(i, 6 + k), .18, c, { skip: 'b' }); } }
    as(s, LOOK.bulb, () => s.box(0, h - .29, Z - .55, l * .55, .035, .07, [.9, .95, 1], { skip: 't' }));
    s.lamps = [[-l * .22, h - .32, Z - .5], [l * .22, h - .32, Z - .5]]; s.cold = 1;
    // fascia with the lit name, the front raised as a roof on two struts, shutter box, roof slab
    s.box(0, fl, Z - .06, l, .34, .1, Q, { skip: '' }); picture(s, 0, fl + .17, Z - .004, l - .16, .28, o.sell + ':name', { look: LOOK.lit });
    if (o.front === 'flap') {
      const reach = wide ? .95 : .8, dy = -.02; as(s, LOOK.metal, () => { s.at(0, fl - .02, Z + .02, 0, () => { s.box(0, 0, reach / 2, l - .12, .035, reach, P, { bevel: pick(.008, 0) }); if (s.level < 2) for (const k of [-.42, -.14, .14, .42]) s.box(k * l, -.02, reach / 2, .03, .022, reach - .05, STEEL, { skip: 't' }); }, dy - .16); for (const a of [-1, 1]) s.tube([[a * (X - .1), fl - .42, Z], [a * (X - .1), fl + .06, Z + reach * .8]], .011, pick(6, 4, 3), STEEL, { caps: false }); });
    } else {
      awning(s, -X, X, [[Z + .02, fl + .02], [Z + .45, fl - .12], [Z + .86, fl - .27]], pick(18, 9, 3), C, .02); valance(s, -X, X, Z + .86, fl - .27, .16, pick(9, 9, 4), C);
      if (s.level < 2) as(s, LOOK.metal, () => { for (const a of [-1, 1]) s.tube([[a * (X - .06), fl - .5, Z], [a * (X - .06), fl - .26, Z + .82]], .012, 5, STEEL, { caps: false }); });
    }
    s.box(0, h - .12, .06, l + .14, .1, d + .26, R, { bevel: pick(.015, 0) }); if (s.level < 2) s.box(0, h - .02, .02, l - .1, .03, d, R.map(v => v * 1.3), { skip: 'b' });
    // side column with words down it, meter, air pipe, price cards
    for (const a of [-1, 1]) if (!dry(o.sell) && (a > 0 || wide)) picture(s, a * (X + .001), 1.45, Z - .32, .34, 1.36, o.sell + ':tall', { yaw: a * Math.PI / 2 });
    for (const a of [-1, 1]) if (s.level < 1 || a > 0) picture(s, a * (X - .13), 1.52, Z + .012, .2, .25, o.sell + ':price', { yaw: r(a + 1, 1) * .08 });
    if (s.level < 2) { if (!dry(o.sell)) as(s, LOOK.metal, () => s.tube([[X * .5, h - .05, -Z + .3], [X * .5, h + .34, -Z + .3], [X * .5, h + .4, -Z + .16]], .06, pick(10, 6), STEEL)); s.box(-X - .05, 1.3, -Z + .4, .1, .26, .2, [.45, .46, .46], { bevel: pick(.01, 0) }); foam(s, pick, -X * .4, 0, -Z - .2); if (!dry(o.sell)) gas(s, pick, X * .55, -Z - .19, r); }
    if (s.level < 1) { const up = o.front === 'flap' ? .24 : 0; for (let i = 0; i < 4; i++) bulb(s, pick, -X + .25 + (l - .5) * i / 3, fl - .4 + up, Z + .6, fl - .2 + up * 1.1); if (!dry(o.sell)) s.turn(X - .16, Z + .03, [[.05, y - .07], [.055, y + .06], [.05, y + .07]], 12, [.5, .05, .03]); if (!dry(o.sell)) for (let i = 0; i < 9; i++) s.bar([X - .16 + (r(i, 1) - .5) * .05, y, Z + .03 + (r(i, 2) - .5) * .05], [X - .16 + (r(i, 3) - .5) * .12, y + .19, Z + .03 + (r(i, 4) - .5) * .1], .005, .005, STICK); }
  },
  wide(s, pick, o, r) { BUILD.booth(s, pick, o, r, FORMS.wide); },
  // folding canopy with goods on tables and on wire panels
  canopy(s, pick, o, r) {
    const [l, d] = FORMS.canopy, X = l / 2 - .06, Z = d / 2 - .06, C = CLOTHS[o.cloth], e = 2.0;
    as(s, LOOK.metal, () => { for (const a of [-1, 1]) for (const b of [-1, 1]) { s.box(a * X, 0, b * Z, .035, e, .035, [.62, .63, .64], { skip: 'tb' }); if (s.level < 2) s.box(a * X, 0, b * Z, .11, .01, .11, STEEL); } if (s.level < 2) for (const b of [-1, 1]) for (const k of [-1, 1]) s.bar([k * X, e - .05, b * Z], [0, e - .33 * (k + 1) / 2 - .02, b * Z], .02, .012, [.5, .51, .52], { caps: false }); });
    // four hips to a point, each a little hollow
    as(s, LOOK.cloth, () => { const top = [0, 2.58, 0], c = [[-l / 2, Z + .07], [l / 2, Z + .07], [l / 2, -Z - .07], [-l / 2, -Z - .07]], n = pick(4, 2, 1); for (let k = 0; k < 4; k++) { const [ax, az] = c[k], [bx, bz] = c[(k + 1) % 4], at = (u, v) => { const x = (ax + (bx - ax) * u) * (1 - v), z = (az + (bz - az) * u) * (1 - v); return [x, e + (top[1] - e) * v - .07 * sin(Math.PI * v) - .035 * sin(Math.PI * u) * (1 - v), z]; }; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) s.quad(at(i / n, j / n), at((i + 1) / n, j / n), at((i + 1) / n, (j + 1) / n), at(i / n, (j + 1) / n), C[0]); } });
    for (const b of [-1, 1]) valance(s, -l / 2, l / 2, b * (Z + .07), e, .2, pick(1, 1, 1) * 1, [C[0], C[0]]); s.at(0, 0, 0, Math.PI / 2, () => { for (const b of [-1, 1]) valance(s, -d / 2, d / 2, b * l / 2, e, .2, 1, [C[0], C[0]]); });
    // a table with a cloth to the ground, the back wall of wire with goods on it
    s.box(0, .0, Z - .42, l - .3, .74, .72, [.04, .04, .045], { skip: 'b' }); lay(s, pick, GOODS[o.sell], -X + .1, X - .1, .74, Z - .42, .68, r);
    picture(s, 0, 1.32, -Z + .03, l - .24, 1.0, o.sell + ':wall'); picture(s, 0, .4, Z - .056, l * .55, l * .11, o.sell + ':name');
    for (const a of [-1, 1]) if (s.level < 2 || a > 0) { s.at(a * (X - .02), 1.35, -.12, -a * Math.PI / 2, () => { picture(s, 0, 0, 0, 1.15, .9, 'cards'); }); }
    if (s.level < 2) hung(s, pick, o.sell, X, Z, r);
    if (s.level < 2) for (const a of pick([-.72, .1, .86], [.1])) s.at(a, .86, Z - .05, (r(a * 9, 1) - .5) * .2, () => picture(s, 0, 0, 0, .15, .19, o.sell + ':price'), -.16);
    for (const a of pick([-.8, 0, .8], [-.6, .6], [0])) bulb(s, pick, a, 1.74, .3, 2.1); s.lamps = [[-.6, 1.76, .3], [.6, 1.76, .3]];
    if (s.level < 2) { crate(s, pick, -X + .1, 0, -Z - .22, [.5, .34, .06]); s.box(X - .35, 0, -Z - .18, .5, .36, .36, [.5, .36, .2], { skip: 'b' }); }
  },
  // a large parasol in many colours over a folding table
  parasol(s, pick, o, r) {
    const n = 8, R = 1.32, C = [[.62, .05, .035], [.72, .52, .04], [.03, .3, .12], [.05, .14, .46]], e = 1.98;
    as(s, LOOK.metal, () => { s.tube([[0, 0, -.42], [0, 2.42, -.42]], .021, pick(9, 6, 4), [.7, .7, .7]); }); s.turn(0, -.42, [[.26, 0], [.26, .07], [.05, .11]], pick(16, 9, 6), [.12, .12, .13]);
    const rim = i => [sin(i / n * T) * R, e, -.42 + cos(i / n * T) * R * .96], mid = i => [sin(i / n * T) * R * .55, e + .29, -.42 + cos(i / n * T) * R * .55];
    as(s, LOOK.cloth, () => { for (let i = 0; i < n; i++) { const c = o.cloth % 2 ? C[i % 4] : CLOTHS[o.cloth][i % 2], a = rim(i), b = rim(i + 1), m = [(a[0] + b[0]) / 2 * .97, e + .05, -.42 + ((a[2] + b[2]) / 2 + .42) * .97]; s.quad(a, m, mid(i + 1), mid(i), c); s.tri(m, b, mid(i + 1), c); s.tri(mid(i), mid(i + 1), [0, e + .44, -.42], c); if (s.level < 2) { s.quad([a[0], e - .13, a[2]], [m[0], e - .09, m[2]], m, a, c); s.quad([m[0], e - .09, m[2]], [b[0], e - .13, b[2]], b, m, c); } } });
    if (s.level < 1) as(s, LOOK.metal, () => { for (let i = 0; i < n; i++) s.bar([0, 1.75, -.42], [mid(i)[0], mid(i)[1] - .02, mid(i)[2]], .008, .008, STEEL, { caps: false }); });
    s.box(0, .7, .05, 2, .03, .8, [.5, .36, .2]); as(s, LOOK.cloth, () => { const c = CLOTHS[(o.cloth + 3) % 7][0].map(v => v * .7); s.quad([-1, .28, .455], [1, .28, .455], [1, .73, .455], [-1, .73, .455], c); for (const a of [-1, 1]) s.quad([a * 1.0, .28, -.35], [a * 1.0, .28, .455], [a * 1.0, .73, .455], [a * 1.0, .73, -.35], c); });
    if (s.level < 2) for (const a of [-1, 1]) for (const b of [-.3, .4]) s.bar([a * .94, 0, b], [a * .94, .7, b], .03, .03, [.3, .3, .3], { caps: false });
    lay(s, pick, GOODS[o.sell], -.98, .98, .73, .05, .76, r); s.at(-.55, .73, -.3, 0, () => picture(s, 0, o.sell === 'gear' ? .3 : .24, 0, o.sell === 'gear' ? .62 : .78, o.sell === 'gear' ? .5 : .34, o.sell === 'gear' ? 'cards' : o.sell + ':wall'), -.12);
    picture(s, .5, .5, .458, .62, .14, o.sell + ':name'); if (s.level < 2) { picture(s, .72, .98, -.3, .2, .25, o.sell + ':price', { yaw: -.1 }); s.bar([.72, .73, -.31], [.72, .9, -.31], .02, .01, WOOD); stool(s, pick, .62, -.75, [.5, .06, .05], .3); crate(s, pick, -.75, 0, -.4, [.06, .24, .1]); }
    bulb(s, pick, .1, 1.72, -.2, 2.25); s.lamps = [[.1, 1.74, -.1]];
  },
  // orange tarps to the ground on three pairs of posts, clear windows on the street side, tables under the bulb. Folds are drawn by the shader
  tent(s, pick, o) {
    const [l, d] = FORMS.tent, X = l / 2, Z = d / 2, V = [[.78, .27, .035], [.4, .06, .035], [.62, .3, .08], [.06, .15, .32]][o.cloth % 4], far = s.level === 2;
    as(s, LOOK.metal, () => { for (const a of far ? [-1, 1] : [-1, 0, 1]) for (const b of [-1, 1]) s.tube([[a * (X - .05), 0, b * (Z - .05)], [a * (X - .05), 2.05, b * (Z - .05)]], .022, pick(7, 5, 3), TUBE, { caps: false }); });
    const own = p => [(p[0] + p[2] + 3.6) / 7.2, p[1] / 5];
    s.tag({ look: LOOK.tent, uv: own }, () => {
      const nx = pick(12, 6, 2), roof = [[-Z - .1, 2.02], [-Z * .5, 2.2], [0, 2.42], [Z * .5, 2.21], [Z + .22, 2.02]].filter((_, i) => !far || i % 2 === 0), at = (i, j) => { const t = i / nx, k = sin(Math.PI * ((t * 2) % 1)), [z, y] = roof[j]; return [-X - .08 + (l + .16) * t, y - .07 * k * (j === (far ? 1 : 2) ? .4 : 1), z]; };
      for (let j = 0; j + 1 < roof.length; j++) for (let i = 0; i < nx; i++) s.quad(at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j), V);
      const wall = (x0, z0, x1, z1, y0, y1, n) => { const L = hypot(x1 - x0, z1 - z0), p = i => { const t = i / n, k = .045 * sin(Math.PI * ((t * 2) % 1)); return [x0 + (x1 - x0) * t + (z1 - z0) / L * k, z0 + (z1 - z0) * t - (x1 - x0) / L * k]; }; for (let i = 0; i < n; i++) { const [ax, az] = p(i), [bx, bz] = p(i + 1); s.quad([ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], V); } };
      wall(X, -Z, -X, -Z, 0, 2.03, pick(10, 6, 1)); for (const a of [-1, 1]) wall(a * X, a * Z, a * X, -a * Z, 0, 2.05, pick(6, 4, 1)); wall(-X, Z, X - .95, Z, 0, .8, pick(8, 4, 1)); wall(-X, Z, X, Z, 1.86, 2.05, 1);
      for (const a of [-1, 1]) s.face([[a * X, 2.03, -Z], [a * X, 2.03, Z], [a * X, 2.4, 0]], V);
    });
    vinyl(s, [-X, Z + .005], [X - .95, Z + .005], .8, 1.86, pick(8, 4, 1), hash(o.seed, 9)); if (!far) for (const a of [-X, -1.1, 0, X - .97]) s.box(a, .8, Z + .01, .025, 1.06, .012, V.map(v => v * .6));
    if (!far) s.tube([[X - .95, 1.9, Z + .06], [X - .05, 1.9, Z + .06]], .07, pick(9, 5), V.map(v => v * .9));
    picture(s, -.6, .42, Z + .055, 1.7, .42, 'tent:menu', { look: LOOK.lit, tint: [.8, .8, .8] });
    // inside: tables, stools, bottles, a gas ring with a pot
    const S = [[.55, .05, .04], [.05, .16, .46], [.03, .26, .12]];
    for (const [k, tx] of [[0, -1.05], [1, .55]]) { as(s, LOOK.metal, () => { s.box(tx, .7, 0, .78, .025, .62, STEEL, { bevel: pick(.008, 0) }); if (!far) for (const a of [-.3, .3]) for (const b of [-.24, .24]) s.bar([tx + a, 0, b], [tx + a * .9, .7, b * .9], .02, .02, STEEL, { caps: false }); }); if (far) continue; for (let i = 0; i < 4; i++) stool(s, pick, tx + (i % 2 ? .5 : -.5) * .9, i > 1 ? .42 : -.42, S[(i + k + o.cloth) % 3], hash(i, k) * .5); as(s, LOOK.wet, () => { s.turn(tx + .25, -.12, [[.032, .725], [.032, .87], [.013, .93], [.013, .985]], pick(10, 6), [.02, .14, .05]); }); s.turn(tx - .1, .05, [[.1, .725], [.13, .8], [.135, .8]], pick(14, 8), [.45, .36, .14], { capTop: false }); as(s, LOOK.wet, () => s.turn(tx - .1, .05, [[.125, .785], [.001, .8]], pick(12, 7), [.55, .12, .02])); for (const q of [[.1, .16], [.28, .12]]) s.turn(tx + q[0], q[1], [[.018, .725], [.022, .78]], pick(8, 5), [.75, .8, .78], { capTop: false }); }
    s.box(1.35, 0, -.9, 1, .85, .5, [.45, .46, .47], { skip: 'b' }); as(s, LOOK.metal, () => s.turn(1.35, -.9, [[.17, .86], [.18, 1.08]], pick(14, 8, 5), STEEL, { capTop: !!far }));
    for (const a of pick([-1.05, .55], [-1.05, .55], [0])) bulb(s, pick, a, 1.86, 0, 2.38); s.lamps = [[-1.05, 1.9, 0], [.55, 1.9, 0]]; if (!far) gas(s, pick, X + .22, -Z + .3, () => .1);
  },
};
// what hangs at the front edge of the canopy: caps and beanies, scarves, or bags
function hung(s, pick, sell, X, Z, r) {
  const C = WOOL;
  as(s, LOOK.metal, () => s.tube([[-X, 1.94, Z - .06], [X, 1.94, Z - .06]], .011, 5, STEEL));
  for (let i = 0, n = sell === 'gear' ? pick(5, 4) : pick(9, 7); i < n; i++) {
    const x = -X + .16 + (2 * X - .32) * i / (n - 1), c = C[floor(r(i, 21) * 6)], z = Z - .06; if (abs1(x) < .5 && sell !== 'gear' && i % 2) continue;
    if (sell === 'hats') hat(s, pick, x, 1.76, z, r(i, 22) - .5, c, i % 2);
    else if (sell === 'socks') as(s, LOOK.cloth, () => { const L = .5 + .25 * r(i, 23); for (const [k, q] of [[0, c], [.022, c.map(v => v * .75)]]) s.quad([x - .085, 1.94 - L, z + k], [x + .085, 1.94 - L + .02, z + k + .01], [x + .06, 1.94, z], [x - .06, 1.94, z], q); });
    else { s.box(x, 1.36, z, .27, .29, .055, c, { taper: .012, bevel: pick(.012, 0) }); s.tube([[x - .08, 1.65, z], [x - .05, 1.86, z], [x, 1.93, z], [x + .05, 1.86, z], [x + .08, 1.65, z]], .008, 4, c.map(v => v * .7), { caps: false }); }
  }
}
const abs1 = v => v < 0 ? -v : v;

// ---- a stall as numbers ready to be joined: solid part and clear part (vinyl, steam), 24 bytes a vertex
//   P position (3 floats), N normal (4 signed bytes, one spare), C colour as its square root, then look x 16 + light of the bulbs from 0 to 15
//   (4 bytes), U place on the sheet (2 shorts)
const STEAM = { tteok: [-.55, 0], chicken: [-.2], hotteok: [-.3], bung: [-.35], egg: [-.2], potato: [.5], tako: [-.25], rice: [.35, .7], sundae: [-.75, .6], tent: [] };
export function buildStall(o, level) {
  const s = new Shape(level), r = (a, b) => hash(a + o.seed * 977, b); r.seed = o.seed; s.lamps = []; s.cold = 0;
  s.at(0, 0, 0, Math.PI, () => s.tag({ look: 0, uv: [0, 0] }, () => BUILD[o.form](s, s.pick, o, r)));
  if (level < 2 && !o.shut) for (const [k, x] of (STEAM[o.sell] || []).entries()) for (let i = 0; i < 4; i++) steam(s, -x * FORMS[o.form][0] / 2.6, o.form === 'cart' ? 1.1 : 1.15, o.form === 'cart' ? .02 : -FORMS[o.form][1] / 2 + .4, (i + k * .5) / 4);
  const { src, idx } = s.weld(), lamps = s.lamps.map(([x, y, z]) => [-x, y, -z]), out = [null, null], of = i => +(s.X[src[i]].look >= LOOK.vinyl);
  const roof = FORMS[o.form][2] - .5, [L, D] = FORMS[o.form];
  for (const part of [0, 1]) {
    const map = new Int32Array(src.length).fill(-1), I = [], own = []; for (let i = 0; i < idx.length; i += 3) if (of(idx[i]) === part) for (let k = 0; k < 3; k++) { const q = idx[i + k]; if (map[q] < 0) { map[q] = own.length; own.push(src[q]); } I.push(map[q]); }
    const n = own.length, P = new Float32Array(n * 3), N = new Int8Array(n * 4), C = new Uint8Array(n * 4), U = new Uint16Array(n * 2);
    own.forEach((v, i) => {
      const p = [s.P[v * 3], s.P[v * 3 + 1], s.P[v * 3 + 2]], m = [s.N[v * 3], s.N[v * 3 + 1], s.N[v * 3 + 2]], { look, uv } = s.X[v];
      // light of the bulbs on this point, both sides of cloth; shade by day under the roof and near the ground
      let lamp = 0; for (const q of lamps) { const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], e = hypot(...d) || 1, f = (d[0] * m[0] + d[1] * m[1] + d[2] * m[2]) / e; lamp += (look === LOOK.cloth || look === LOOK.tent ? .3 + .5 * abs1(f) : look === LOOK.vinyl ? .8 : .12 + .88 * max(0, f)) / (.35 + e * e * 1.1); }
      const inside = abs1(p[0]) < L / 2 && abs1(p[2]) < D / 2 && p[1] < roof + .2, deep = inside ? min(1, (p[2] + D / 2) / D + .15) : 0, shade = look >= LOOK.vinyl || look === LOOK.lit || look === LOOK.bulb ? 1 : (1 - .5 * deep * (p[1] > .3 ? 1 : .7)) * (.72 + .28 * min(1, p[1] / .35));
      P.set(p, i * 3); for (let k = 0; k < 3; k++) { N[i * 4 + k] = Math.round(max(-1, min(1, m[k])) * 127); C[i * 4 + k] = Math.round(Math.sqrt(max(0, min(1, s.C[v * 3 + k] * shade))) * 255); }
      C[i * 4 + 3] = look * 16 + Math.round(min(1, lamp / 2.2) * 15); U[i * 2] = Math.round(max(0, min(1, uv[0])) * 65535); U[i * 2 + 1] = Math.round(max(0, min(1, uv[1])) * 65535);
    });
    out[part] = { P, N, C, U, I: new Uint32Array(I), n };
  }
  return { solid: out[0], clear: out[1], triangles: idx.length / 3 };
}
// one puff: four corners at one point, spread and moved by the shader. The colour holds the corner, the place on the sheet the phase
function steam(s, x, y, z, phase) {
  s.tag({ look: LOOK.steam }, () => { const q = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => [a, b, 0]); for (const t of [[0, 1, 2], [0, 2, 3]]) { const o = s.P.length / 3; for (const k of t) { s.P.push(x, y, z); s.N.push(0, 1, 0); s.C.push(q[k][0], q[k][1], 0); s.X.push({ look: LOOK.steam, uv: [phase, 0] }); } s.I.push(o, o + 1, o + 2); } });
}
/** where the seller stands behind the counter: [x, z] in the space of the stall, customers at -z */
export const seller = form => ({ cart: [.25, .6], booth: [0, .2], wide: [.2, .2], canopy: [.3, .35], parasol: [-.2, .8], tent: [-1.35, .4] })[form];
/** a stall from a number: what it sells is given, form and colours follow from the seed */
export function design(sell, seed, more = {}) {
  const goods = dry(sell), form = more.form || (sell === 'tent' ? 'tent' : goods ? (hash(seed, 3) < .6 ? 'canopy' : 'parasol') : 'cart');
  return { sell, seed, form, cloth: floor(hash(seed, 1) * CLOTHS.length), paint: floor(hash(seed, 2) * PAINTS.length), front: hash(seed, 4) < .55 ? 'flap' : 'awning', ...more, size: FORMS[form] };
}
