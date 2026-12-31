// Pavement seats of cafes on the famous streets (카페 바깥 자리): a round table, two chairs and, on every other set, a parasol.
//   The street models (models/heroes/*-street.glb, scripts/gwanghwamun/gen_streets.py terrace) carry them as a pole with a flat disc,
//   boxes on four sticks and a bare six-sided cone, drawn whole at any distance. street-clear.js already takes such a model apart into
//   its connected pieces; here the pieces of each set are found among them, folded away together, and a proper set stands in the
//   same place, turned the same way. The model file keeps its simple sets for clients that do not run this.
//   Placement stays as modelled (an estimate), with three repairs: a set is kept or removed whole at a kerb, never half of it; one that
//   touches a wall moves out by up to 1.2 m, one deeper inside a building is left out; the feet stand on the pavement. A set that
//   stood by itself in the open, more than NEAR metres from any building, belongs to no cafe and is left out, and one on the yellow guide
//   strip (2.35 m behind the kerb, road.1.1.glsl) steps back from the road or is left out. A set also needs a cafe, bakery or bar of the
//   real shop list within SERVES metres on the same side of the street; the list gives a point per building, not a door, so that distance is an estimate.
//   Winter: from December to early April (lib/tree-season.js bareAt) the parasols are closed and strapped (an estimate of common use).
//   Shapes, colours and which cloth stands where are estimates (추정) of common plain cafe furniture, no maker or shop print.
//   Drawing: no draw call of its own. The sets use the paint of the parked delivery motorbikes (street-clutter.js), so prop-levels.js
//   puts both in one multi-draw page: three versions by distance, only what is in view. The instance colour paints the faces whose
//   vertex colour is exactly 1 (scooterPaint): the parasol cloth, or the slats and table top of a set without one.
import { shade, toGeometry } from '../props/shop-alley-kit.js';
import { shape } from '../props/shop-alley-shapes.js';
import { levels } from '../props/prop-dress.js';
import { sharedPaint } from '../props/parked-scooter.js';
import { bareAt } from '../lib/tree-season.js';
import { soften, wearProp } from '../app-ext/prop-wear.js';

const { PI, sin, cos, hypot, atan2, floor, max, min, abs } = Math;
// farthest a cafe's own seats stand from its wall (estimate)
export const NEAR = 7;
// farthest the shop point of the cafe the seats belong to may be (estimate), and what its name says. Study cafes and PC rooms have no such seats
export const SERVES = 12;
const CAFE = /커피|카페|까페|cafe|coffee|에스프레소|로스터|찻집|티하우스|공차|베이커리|bakery|제과|제빵|빵|베이글|도넛|디저트|케이크|케익|와플|크루아상|크로와상|젤라또|빙수|파티세리|팡도르|뚜레쥬르|파리바게|스타벅스|이디야|투썸|할리스|폴바셋|메가MGC|컴포즈|빽다방|매머드|엔제리너스|파스쿠찌|탐앤탐스|호프|맥주|비어|브루어리|브루잉|포차|주점|이자카야|와인|칵테일|펍|(^|[^a-z])(bar|pub|beer|brewery|brewing|wine)([^a-z]|$)/i;
const NOT = /스터디|독서실|PC|피씨|키즈카페|만화카페|보드게임|인테리어|창업|아카데미|학원|비어(드|스)|붕어빵|비빔밥/i;
export const isCafe = name => CAFE.test(name) && !NOT.test(name);
// is there carriageway between two points? A cafe does not set its tables out across the street
const across = (coll, x, z, u, v) => { const n = Math.ceil(hypot(u - x, v - z) / .8); for (let i = 1; i < n; i++) if (coll?.kindAt?.(x + (u - x) * i / n, z + (v - z) * i / n) === 1) return true; return false; };
/** Does a shop of the list [[x, z, direction, category, name]..] that would set out seats stand near, on this side of the street? True where the list is not known */
export const served = (shops, x, z, coll) => !shops || shops.some(s => (s[0] - x) ** 2 + (s[1] - z) ** 2 < SERVES * SERVES && isCafe(String(s[4] ?? '')) && !across(coll, x, z, s[0], s[1]));
const PAINT = [1, 1, 1], IRON = [.045, .046, .05], EDGE = [.09, .085, .08], WOOD = [.33, .19, .1], TOP = [.56, .53, .48], SLAB = [.3, .295, .28], POLE = [.42, .4, .37];
const lin = c => c.map(v => v ** 2.2);
// ivory twice, bottle green, wine, charcoal, sand
export const CLOTH = [[.9, .87, .8], [.86, .84, .79], [.17, .3, .24], [.47, .16, .15], [.24, .25, .27], [.74, .64, .5]].map(lin);
// oak, walnut, sage, cream, dark grey
export const SEAT = [[.68, .5, .33], [.45, .31, .21], [.47, .54, .45], [.82, .78, .69], [.33, .34, .35]].map(lin);

// One chair, its back toward +z: steel tube frame, slatted seat and back, arms with flat rests
function chair(k, c) {
  const lv = k.lv, w = .215, wood = shade(c, c === PAINT ? 1 : 1.05);
  if (!lv) {
    k.box(-w, w, .43, .46, -.21, .2, wood); k.box(-w, w, .6, .84, .215, .24, wood);
    for (const s of [-1, 1]) for (const [z, t, h] of [[-.19, -.18, .66], [.25, .2, .84]]) k.rod([s * w, 0, z], [s * w, h, t], .017, 3, IRON);
    for (const s of [-1, 1]) k.box(s * w - .022, s * w + .022, .65, .672, -.2, .22, IRON);
    return;
  }
  const n = lv > 1 ? 6 : 3, r = lv > 1 ? .0135 : .0155;
  for (const s of [-1, 1]) {
    const x = s * w;
    k.pipe([[x, 0, -.2], [x, .64, -.185]], r, n, IRON);                                       // front leg up to the arm
    k.pipe([[x, 0, .25], [x, .44, .2], [x, .86, .265]], r, n, IRON);                         // back leg bent into the back post
    k.rod([x, .425, -.19], [x, .425, .2], r, n, IRON);                                        // seat rail
    k.box(x - .024, x + .024, .64, .66, -.215, .225, wood);                                   // arm rest
    if (lv > 1) for (const z of [-.2, .25]) k.cyl(x, 0, z, .019, .022, 6, [.02, .02, .02]);   // rubber feet
  }
  if (lv > 1) for (const [y, z] of [[.42, -.19], [.42, .2]]) k.rod([-w, y, z], [w, y, z], r, n, IRON);
  // seat: slats with gaps, the front one rolled down
  const m = lv > 1 ? 6 : 3, d = .4 / m;
  for (let i = 0; i < m; i++) { const z = -.205 + i * d; k.box(-w + .012, w - .012, i ? .434 : .43, i ? .454 : .449, z, z + d - .012, wood, lv > 1 ? '' : 'b'); }
  // back: three slats, leaning with the posts and a little hollow in the middle
  for (let i = 0; i < 3; i++) {
    const y = .56 + i * .1, z = .2 + (y - .44) * .155, h = .07, cut = lv > 1 ? [-w, -.08, .08, w] : [-w, w];
    const bow = x => z + .022 * (1 - (x / w) ** 2);
    for (let j = 0; j + 1 < cut.length; j++) {
      const [a, b] = [cut[j], cut[j + 1]], A = bow(a), B = bow(b), t = .016;
      k.face([[b, y, B - t], [a, y, A - t], [a, y + h, A - t], [b, y + h, B - t]], wood);
      k.face([[a, y, A], [b, y, B], [b, y + h, B], [a, y + h, A]], wood);
      k.face([[a, y + h, A], [b, y + h, B], [b, y + h, B - t], [a, y + h, A - t]], wood);
      if (lv > 1) k.face([[a, y, A - t], [b, y, B - t], [b, y, B], [a, y, A]], wood);
    }
  }
}
// Rounded round top with an edge band on a middle column; k.at height 0 = pavement
function table(k, top, block) {
  const lv = k.lv, n = [8, 12, 24][lv];
  if (!lv) { k.cyl(0, .715, 0, .37, .035, n, [EDGE, top], { caps: '01' }); k.rod([0, 0, 0], [0, .715, 0], .035, 4, IRON); }
  else {
    k.lathe(0, .712, 0, lv > 1 ? [[.335, 0], [.366, .004], [.372, .012], [.372, .028], [.364, .036], [.35, .038]] : [[.355, 0], [.372, .012], [.372, .03], [.355, .038]], n, lv > 1 ? [EDGE, EDGE, EDGE, EDGE, top] : [EDGE, EDGE, top], { caps: '01' });
    k.lathe(0, .085, 0, lv > 1 ? [[.034, 0], [.03, .05], [.03, .56], [.045, .6], [.13, .627]] : [[.032, 0], [.03, .56], [.13, .627]], lv > 1 ? 12 : 6, IRON, { caps: '' });
  }
  if (!block) k.lathe(0, 0, 0, lv > 1 ? [[.215, 0], [.22, .012], [.2, .026], [.08, .05], [.034, .09]] : lv ? [[.22, 0], [.2, .026], [.034, .09]] : [[.21, 0], [.05, .07]], [8, 10, 20][lv], IRON);
}
// Weighted stone block, pole, tilt joint and an open cloth: eight ribs, panels hanging between them, a valance and a wind cap
function parasol(k) {
  const lv = k.lv, R = 1.25, N = 8, H = 2.5, drop = .4, joint = 1.72;
  if (lv) {
    const e = .03, o = r => [[-r + e, -r], [r - e, -r], [r, -r + e], [r, r - e], [r - e, r], [-r + e, r], [-r, r - e], [-r, -r + e]];
    k.prism(o(.24), 'y', 0, .07, SLAB, { caps: '' }); k.prism(o(.228), 'y', .07, .084, shade(SLAB, 1.12), { caps: '1' });
    if (lv > 1) for (const s of [-1, 1]) k.box(s * .19 - .012, s * .19 + .012, .084, .1, -.06, .06, IRON, 'b');           // carrying handles
    k.cyl(0, .084, 0, .04, .12, lv > 1 ? 10 : 6, IRON);
  } else k.box(-.23, .23, 0, .08, -.23, .23, SLAB, 'b');
  k.rod([0, .75, 0], [0, joint, 0], .021, [4, 6, 8][lv], POLE);
  if (lv) { k.cyl(0, joint - .06, 0, .032, .12, lv > 1 ? 10 : 6, IRON); k.rod([0, joint, -.05], [0, joint, .05], .016, lv > 1 ? 8 : 5, IRON, { caps: true }); }
  k.at(0, joint, 0, k => {
    const T = H - joint, P = (i, r) => { const a = (i + .5) / N * PI * 2; return [cos(a) * r, T - drop * (r / R) ** 1.15, sin(a) * -r]; };
    // u across one panel: the cloth sags between the ribs and its edge draws in
    const C = (i, u, r) => { const q = 4 * u * (1 - u) * r / R, a = P(i, r), b = P(i + 1, r); return a.map((v, j) => j === 1 ? v - .055 * q : (v + (b[j] - v) * u) * (1 - .04 * q)); };
    k.rod([0, 0, 0], [0, T + .02, 0], .021, [4, 6, 8][lv], POLE);
    const US = [[0, 1], [0, .5, 1], [0, .25, .5, .75, 1]][lv], RS = [[R, 0], [R, .6, 0], [R, .85, .45, 0]][lv], under = p => [p[0], p[1] - .008, p[2]];
    for (let i = 0; i < N; i++) {
      for (let j = 0; j + 1 < RS.length; j++) for (let h = 0; h + 1 < US.length; h++) {
        const q = [C(i, US[h], RS[j]), C(i, US[h + 1], RS[j]), C(i, US[h + 1], RS[j + 1]), C(i, US[h], RS[j + 1])]; if (!RS[j + 1]) q.pop();
        k.face(q, PAINT);
        if (lv > 1 || h === 0 && j === 0) { const g = lv > 1 ? q : [C(i, 0, R), C(i, 1, R), [0, T, 0]]; k.face(g.map(under).reverse(), PAINT); }
      }
      // valance, a little uneven
      const hem = u => { const p = C(i, u, R), o = 1 + .014 * sin(u * PI * 4 + i * 1.7); return [p[0] * o, p[1] - .12 - .015 * cos(u * PI * 4), p[2] * o]; };
      for (let h = 0; h + 1 < US.length; h++) { const a = C(i, US[h], R), b = C(i, US[h + 1], R), e = hem(US[h]), f = hem(US[h + 1]); k.face([e, f, b, a], PAINT); k.face([f, e, a, b], PAINT); }
      if (lv) { const c = r => { const p = P(i, r), q = P(i + 1, r); return [[p[0], p[1] + .04, p[2]], [q[0], q[1] + .04, q[2]]]; }; k.face([...c(.24), [0, T + .055, 0]], PAINT); }
      if (lv > 1) { const a = P(i, R * .985), b = P(i, .05); a[1] -= .02; b[1] -= .03; k.rod(a, b, .007, 3, WOOD); const s = P(i, R * .5); s[1] -= .022; k.rod([0, T - .42, 0], s, .006, 3, WOOD); }
    }
    if (lv > 1) k.cyl(0, T - .45, 0, .036, .06, 10, IRON);
    if (lv) k.lathe(0, T + .05, 0, [[.024, 0], [.03, .025], [0, .07]], lv > 1 ? 8 : 5, WOOD);
  }, { rz: .055, rx: -.035 });
}
// The same parasol closed: the cloth hangs in eight folds round the pole, drawn in by a strap
function folded(k) {
  const lv = k.lv, H = 2.5, n = [8, 16, 16][lv];
  if (lv) { const e = .03, o = r => [[-r + e, -r], [r - e, -r], [r, -r + e], [r, r - e], [r - e, r], [-r + e, r], [-r, r - e], [-r, -r + e]]; k.prism(o(.24), 'y', 0, .07, SLAB, { caps: '' }); k.prism(o(.228), 'y', .07, .084, shade(SLAB, 1.12), { caps: '1' }); k.cyl(0, .084, 0, .04, .12, lv > 1 ? 10 : 6, IRON); }
  else k.box(-.23, .23, 0, .08, -.23, .23, SLAB, 'b');
  k.rod([0, .75, 0], [0, H, 0], .021, [4, 6, 8][lv], POLE);
  // [height, radius, depth of the folds, brightness]
  const rows = [[[1.24, .125, .2, .8], [1.72, .075, .1, .85], [H, .02, 0, 1]], [[1.22, .135, .34, .72], [1.3, .13, .32, .85], [1.66, .078, .18, .7], [1.74, .078, .18, .7], [2.05, .1, .26, .95], [H, .022, 0, 1]], [[1.22, .14, .4, .7], [1.29, .135, .38, .85], [1.48, .115, .32, .9], [1.66, .076, .16, .68], [1.74, .076, .16, .68], [1.9, .1, .28, .92], [2.15, .088, .26, .97], [H, .022, 0, 1]]][lv];
  const at = ([y, r, f], i) => { const a = i / n * PI * 2, q = r * (lv && i & 1 ? 1 - f : 1) * (1 + .07 * sin(i * 2.3 + y * 3)); return [cos(a) * q, y + (y < 1.25 ? .03 * sin(i * 1.7) : 0), -sin(a) * q]; };
  for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < n; i++) {
    const a = rows[j], b = rows[j + 1];
    k.face([at(a, i), at(a, i + 1), at(b, i + 1), at(b, i)], PAINT);
  }
  if (lv) { k.cyl(0, 1.68, 0, .081, .04, lv > 1 ? 14 : 8, IRON, { caps: '' }); k.lathe(0, H - .01, 0, [[.024, 0], [.03, .025], [0, .07]], lv > 1 ? 8 : 5, WOOD); }
}
/** a whole set: kind 0 without, 1 with a parasol, 2 with a closed one. Chairs stand along z, neither of them quite square to the table */
export function terraceSet(k, kind) {
  table(k, kind ? TOP : PAINT, kind);
  const c = kind ? WOOD : PAINT;
  k.at(.03, 0, .64, k => chair(k, c), { ry: .12 });
  k.at(-.02, 0, -.68, k => chair(k, c), { ry: PI - .2 });
  if (kind) (kind > 1 ? folded : parasol)(k);
}
const made = {};
const geometry = (THREE, kind, lv) => made[kind * 3 + lv] ||= soften(toGeometry(THREE, shape(terraceSet, lv, kind)));

const hash = (x, z) => { const s = sin(floor(x * 4) * 12.9898 + floor(z * 4) * 78.233) * 43758.5453; return s - floor(s); };
// gen_streets.py plastic: a square table with four legs, four backless stools and sometimes
// two stacked crates behind a stool. The model stores each side separately. Match a complete
// set in the same cells as the cafe tables. On a slope each stool can sit at its own height.
function plasticSet(t, cells) {
  const dist = (p, q) => hypot(p.x - q.x, p.z - q.z);
  const rim = [], legs = [], seats = [], sides = [], crates = [], panels = [];
  for (let i = floor((t.x - 1.2) / 2); i <= floor((t.x + 1.2) / 2); i++) for (let j = floor((t.z - 1.2) / 2); j <= floor((t.z + 1.2) / 2); j++) for (const p of cells.get(i + ',' + j) || []) {
    const r = dist(p, t), y = t.b[4] - p.b[4];
    if (r > 1.2 || abs(y) > .85) continue;
    const w = hypot(p.w, p.d); // length of a vertical face, regardless of yaw
    if (abs(r - .375) < .06 && abs(w - .75) < .06 && p.h < .085 && abs(y) < .05) rim.push(p);
    else if (abs(r - .424) < .09 && w < .11 && abs(p.h - .62) < .045 && abs(y - .04) < .05) legs.push(p);
    else if (!p.h && abs(r - .7) < .06 && min(p.w, p.d) > .27 && max(p.w, p.d) < .5 && abs(p.w - p.d) < .075) seats.push(p);
    else if (abs(p.h - .42) < .045 && abs(w - .32) < .06) sides.push(p);
    else if (!p.h && abs(r - .9) < .06 && min(p.w, p.d) > .30 && max(p.w, p.d) < .66) crates.push(p);
    else if ((abs(p.h - .6) < .045 || abs(p.h - .3) < .045) && (abs(w - .5) < .06 || abs(w - .35) < .06)) panels.push(p);
  }
  if (rim.length !== 4 || legs.length !== 16 || seats.length !== 4) return;
  const all = [t, ...rim, ...legs, ...seats];
  for (const s of seats) {
    // A quarter turn around the table must land on the next seat.
    const u = (s.x - t.x) / .7, v = (s.z - t.z) / .7;
    if (!seats.some(p => hypot(p.x - t.x + .7 * v, p.z - t.z - .7 * u) < .09)) return;
    if (!rim.some(p => hypot(p.x - t.x - .375 * u, p.z - t.z - .375 * v) < .07)) return;
    if (legs.filter(p => hypot(p.x - t.x - .3 * (u - v), p.z - t.z - .3 * (u + v)) < .09).length !== 4) return;
    const faces = sides.filter(p => abs(dist(p, s) - .16) < .05 && abs(p.b[4] - s.b[4]) < .04);
    if (faces.length !== 4) return;
    all.push(...faces);
  }
  if (crates.length) {
    const [a, b] = crates;
    if (crates.length !== 2 || dist(a, b) > .05 || abs(abs(a.b[4] - b.b[4]) - .3) > .045 || !seats.some(p => abs(dist(a, p) - .2) < .06)) return;
    // A side shared by both crates can be welded into one piece.
    const faces = panels.filter(p => abs(dist(p, a) - (hypot(p.w, p.d) > .425 ? .175 : .25)) < .06 &&
      crates.some(q => abs(p.b[4] - q.b[4]) < .04));
    if (faces.reduce((n, p) => n + (p.h > .45 ? 2 : 1), 0) !== 8) return;
    all.push(...crates, ...faces);
  }
  return all.map(p => p.r);
}
/** The sets in one mesh of a street model. bb: root -> [x0, y0, z0, x1, y1, z1, vertex] in world metres (street-clear.js), colour(vertex) -> linear rgb.
 *  Returns [{ x, y, z, yaw, kind, roots, post }], post = the root of the table column. With inside, also returns { buried: true, roots }
 *  for complete plastic sets centred inside buildings. A generator, for the callers' time slices. */
export function* findSets(bb, colour, inside) {
  // One top and four stools with five faces each, four legs with four faces each.
  if (bb.size < 41) inside = null;
  if (!colour && !inside) return [];
  const cells = new Map(), squares = [], tops = [], posts = [], topCells = new Map(), postCells = new Map();
  // tops and posts also by 2 m cell, with their place in the list: a match within 7 cm is looked up nearby instead of in the
  // whole list, and taken in list order, so the result is the same as a walk through the whole list
  const file = (grid, k, p) => { if (grid.has(k)) grid.get(k).push(p); else grid.set(k, [p]); };
  const near = (grid, x, z) => {
    const a = [];
    for (let i = floor((x - .1) / 2); i <= floor((x + .1) / 2); i++) for (let j = floor((z - .1) / 2); j <= floor((z + .1) / 2); j++) { const l = grid.get(i + ',' + j); if (l) for (const p of l) a.push(p); }
    return a.length > 1 ? a.sort((p, q) => p.i - q.i) : a;
  };
  let n = 0;
  for (const [r, b] of bb) {
    if ((++n & 255) === 0) yield;
    const w = b[3] - b[0], h = b[4] - b[1], d = b[5] - b[2], x = (b[0] + b[3]) / 2, z = (b[2] + b[5]) / 2;
    if (max(w, d) > 2.7 || h > 1.7) continue;
    const p = { r, b, x, z, w, h, d, i: 0 }, k = floor(x / 2) + ',' + floor(z / 2);
    file(cells, k, p);
    if (inside && !h && min(w, d) > .7 && max(w, d) < 1.11 && abs(w - d) < .075) squares.push(p);
    if (!colour) continue;
    if (h < .07 && max(w, d) < .86 && min(w, d) > .7) { // the files store positions in steps of up to 4 cm
      p.i = tops.length; tops.push(p); file(topCells, k, p);
    } else if (max(w, d) < .11 && h > .6 && h < 1) { p.i = posts.length; posts.push(p); file(postCells, k, p); }
  }
  yield;
  const taken = new Set(), out = [];
  for (const t of squares) {
    if ((++n & 3) === 0) yield;
    const roots = plasticSet(t, cells);
    if (!roots || !inside(t) || roots.some(r => taken.has(r))) continue;
    for (const r of roots) taken.add(r);
    out.push({ buried: true, roots });
  }
  for (const t of tops) {
    if ((++n & 3) === 0) yield;
    if (taken.has(t.r)) continue;
    const post = near(postCells, t.x, t.z).find(p => abs(p.x - t.x) < .07 && abs(p.z - t.z) < .07 && abs(p.b[4] - t.b[1]) < .09);
    if (!post) continue;
    let top = t.b[4]; for (const q of near(topCells, t.x, t.z)) if (abs(q.x - t.x) < .07 && abs(q.z - t.z) < .07 && abs(q.b[4] - top) < .07) top = max(top, q.b[4]);
    const roots = [];
    let c2 = 0, s2 = 0, kind = 0;
    for (let i = floor((t.x - 1.4) / 2); i <= floor((t.x + 1.4) / 2); i++) for (let j = floor((t.z - 1.4) / 2); j <= floor((t.z + 1.4) / 2); j++) for (const p of cells.get(i + ',' + j) || []) {
      const dx = p.x - t.x, dz = p.z - t.z, far = hypot(dx, dz), wide = max(p.w, p.d);
      // the edge of the simple table top, one piece for each side: .4 m from the column, 4 cm high (up to 8 as stored)
      if (abs(far - .38) < .07 && p.h < .1 && wide < .32 && abs(p.b[4] - top) < .08) { roots.push(p.r); continue; }
      if (p.b[1] > top - (far < .3 ? .1 : -.12)) { // disc, parasol pole, cloth
        if (far < .09 && p.h < .07 && wide < .85) roots.push(p.r);
        else if (far < .09 && wide < .12 && p.b[4] > top + .5) { kind = 1; roots.push(p.r); } else if (far < 1.3 && p.b[1] > top + 1 && p.b[4] < top + 1.9) roots.push(p.r);
        continue;
      }
      if (p === post || far < .09 && wide < .11 && p.b[4] < top + .03) { roots.push(p.r); continue; }
      // chair: near black, below the table top, .3 to 1 m from the column. On a slope each piece of furniture stands on its own ground,
      // so a seat can come level with the table top
      if (far < .3 || far > 1 || wide > .68 || p.b[4] > top + .15 || p.b[1] < top - 1.1) continue;
      const c = colour(p.b[6]);
      if (max(c[0], c[1], c[2]) > .05 || c[0] < c[2]) continue;
      roots.push(p.r);
      if (far > .4) { c2 += dx * dx - dz * dz; s2 += 2 * dx * dz; }
    }
    if (!c2 && !s2) continue;
    const a = atan2(s2, c2) / 2; // the two chairs lie along (cos a, sin a) in x, z
    for (const r of roots) taken.add(r);
    out.push({ x: t.x, y: top - .76, z: t.z, yaw: atan2(cos(a), sin(a)), kind, roots, post: post.r });
  }
  return out;
}
/** Is a building within d metres? True where the collider cannot tell */
export function byWall(coll, x, z, d = NEAR) {
  if (!coll?.byChunk) return true;
  for (let tx = floor((x - d) / 500); tx <= floor((x + d) / 500); tx++) for (let tz = floor((z - d) / 500); tz <= floor((z + d) / 500); tz++) for (const b of coll.byChunk.get(tx + ',' + tz) || []) {
    if (b.ledge || b.x0 > x + d || b.x1 < x - d || b.z0 > z + d || b.z1 < z - d) continue;
    const P = b.pts, n = P.length;
    for (let i = 0, j = n - 2; i < n; j = i, i += 2) {
      const ax = P[j], az = P[j + 1], dx = P[i] - ax, dz = P[i + 1] - az, t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      if (hypot(ax + dx * t - x, az + dz * t - z) < d) return true;
    }
  }
  return false;
}
// Off the guide strip: [x, z] as it is, further from the kerb, or null where there is no room
export function offStrip(coll, x, z, r) {
  if (!coll?.kindAt || coll.kindAt(x, z) !== 2) return [x, z];
  let e = 9, a = 0;
  for (let i = 0; i < 12; i++) for (let d = .3; d < min(e, 3.6); d += .3) {
    const k = coll.kindAt(x + cos(i * PI / 6) * d, z + sin(i * PI / 6) * d);
    if (k === 1) { e = d; a = i * PI / 6; } if (k !== 2) break;
  }
  const back = 2.8 + r - e; // the kerb can be up to .3 m nearer than the step that found it
  if (back <= 0 || e < 2.2 - r) return [x, z];
  const u = x - cos(a) * back, v = z - sin(a) * back;
  return coll.kindAt(u, v) !== 1 && !coll.hits?.({ x: u, z: v }, r) ? [u, v] : null;
}
/** Where a set can stand: on the pavement and off the wall, or null inside a building, out in the open, on the guide strip or with no cafe near */
export function settle(s, coll, heightAt, shops) {
  if (!served(shops, s.x, s.z, coll)) return null;
  const p = { x: s.x, z: s.z }, r = s.kind ? .95 : .85;
  coll?.push?.(p, r);
  if (hypot(p.x - s.x, p.z - s.z) > 1.2) return null;
  if (coll?.kindAt?.(p.x, p.z) === 1 && coll.kindAt(s.x, s.z) !== 1) { p.x = s.x; p.z = s.z; }
  if (!byWall(coll, p.x, p.z)) return null;
  const q = offStrip(coll, p.x, p.z, r - .1); if (!q) return null;
  [p.x, p.z] = q;
  const walk = coll?.sidewalkAt?.(p.x, p.z), y = walk > -1e8 ? walk : heightAt(p.x, p.z);
  return { ...s, x: p.x, z: p.z, y: abs(y - s.y) < .6 ? y - .004 : s.y };
}
/** Builds ahead, one shape a slice, what drawSets will use for these sets (shapes are kept per kind and level), so that drawing them is quick */
export function* warmSets(THREE, sets) {
  const closed = bareAt();
  for (const kind of [0, 1]) if (sets.some(s => s.kind === kind)) for (const lv of [1, 0]) { geometry(THREE, kind && closed ? 2 : kind, lv); yield; }
}
/** Draws the sets of one street model. Returns { dispose } */
export function drawSets(THREE, scene, sets) {
  const mat = sharedPaint(THREE, scene, wearProp), o = new THREE.Object3D(), c = new THREE.Color(), up = [];
  const closed = bareAt();
  for (const kind of [0, 1]) {
    const form = kind && closed ? 2 : kind, own = sets.filter(s => s.kind === kind); if (!own.length) continue;
    const mesh = new THREE.InstancedMesh(geometry(THREE, form, 1), mat, own.length), pal = kind ? CLOTH : SEAT;
    mesh.name = 'cafe-terraces'; mesh.castShadow = mesh.receiveShadow = true;
    own.forEach((s, i) => {
      const h = hash(s.x, s.z);
      o.position.set(s.x, s.y, s.z); o.rotation.y = s.yaw + (h > .5 ? PI : 0); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
      mesh.setColorAt(i, c.setRGB(...shade(pal[floor(h * 97) % pal.length], .85 + .25 * (h * 13 % 1))));
    });
    mesh.computeBoundingSphere(); scene.add(mesh);
    up.push([mesh, levels(scene, mesh, () => geometry(THREE, form, 2), geometry(THREE, form, 0))]);
  }
  return { dispose() { for (const [m, l] of up) { l.dispose(); m.removeFromParent(); m.dispose(); } } };
}
