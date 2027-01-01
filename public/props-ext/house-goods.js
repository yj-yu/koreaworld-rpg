// What households leave in front of their doors in villa lanes. street-clutter.js and night-trash.js only know real shops, so a housing lane
//   was swept clean day and night.
//   Evening: a few standard bags (종량제 봉투), a clear bag of recycling, tied cartons and a small food waste bin or bag beside the gate, by
//   the wall end of a villa, or at the foot of a utility pole. By day: single plant pots, a foam box of greens, a broom, a bicycle.
//   Days and hours: Mapo-gu Sunday to Thursday, 18:00 to 24:00 (19:00 from April to October), everything in front of one's own house
//   (https://m.go.seoul.co.kr/news/2021/02/23/20210223014007); Gangbuk-gu Sunday to Friday 18:00 to 24:00
//   (https://tools.devcomma.com/tools/waste-disposal/서울특별시/강북구, table of the public waste data, 2026-05). Other districts are given the Gangbuk
//   days (estimate). Food waste goes out in bags in Mapo (same report); elsewhere bags or bins, shares estimated.
//   Collection: overnight, a block at a time between 00:30 and 05:30 (estimate, as in night-trash.js). By morning all of it is gone.
//   Estimates (추정): which house puts out what, how much, on which evening; the pots, brooms and bicycles. No data lists them.
//   Kept free: gates and villa entrances, shop fronts, the stairs of the subway, and 2.3 m of every lane past the outer edge of a thing, which
//   is never more than 0.65 m from the wall. Where the asphalt of a lane reaches the wall a thing may stand on its edge: 0.5 m in lanes of
//   class 5 and 6, 0.25 m in class 4, whose cars keep to the middle. Never across a kerb.
//   Drawing: more shapes in the page of street-clutter.js, +0 draw calls. A house is laid out once and remembered.
import { bagGeometry, isOut, nightOf } from './night-trash.js';
import { isBldg } from './alley-life.js';
import { toGeometry } from '../props/shop-alley-kit.js';
import * as S from '../props/shop-alley-shapes.js';
import { bareAt } from '../lib/tree-season.js';
import { onNursery } from './nursery-places.js';

const { abs, floor, hypot, min, max, atan2, sin, cos, PI } = Math;
export const R = 85, R_LOW = 55, CLEAR = 2.3, ON_ROAD = [.5, .25]; // [lane of class 5 or 6, class 4]
// part numbers follow those of street-clutter.js (0 to 8)
export const GOODS = { bag: 9, foodBag: 10, foodBin: 11, cartons: 12, pot: 13, foam: 16, broom: 17, bike: 18 };
export const LAST = 18;
// half length along the wall, middle from the wall, half depth
export const SIZE = { 9: [.25, .32, .24], 10: [.15, .24, .14], 11: [.15, .25, .14], 12: [.36, .34, .27], 13: [.19, .28, .19], 14: [.19, .28, .19], 15: [.19, .28, .19], 16: [.32, .31, .2], 17: [.16, .2, .15], 18: [.88, .33, .26] };
const hash = (a, b) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// [out hour, collected hour] on the evening of dayNo (days since 1970, Korean time), or null. big: a villa, not a single house
export function houseTimes(gu, dayNo, seed, big, block = 0) {
  const week = (dayNo + 4) % 7, mapo = gu === '마포구'; // 0 Sunday
  if (week === 6 || mapo && week === 5) return null;
  if (hash(seed, dayNo * 5 + 1) >= (big ? .55 : .32)) return null;
  const month = new Date(dayNo * 864e5).getUTCMonth(), from = mapo && month > 2 && month < 10 ? 19 : 18;
  return [from + (23.4 - from) * hash(seed, dayNo * 5 + 2) ** 1.3, .5 + 4.6 * hash(block, dayNo * 5 + 3) + .35 * hash(seed, 11)];
}

// what goes out in the evening: [part, tint, scale, turn], from the gate outward. Tint even: printed bag, odd: clear bag
export function eveningOf(seed, big, gu) {
  const r = k => hash(seed, 400 + k), out = [], n = big ? 1 + floor(r(1) * 2.6) : 1 + floor(r(1) * 1.5);
  for (let i = 0; i < n; i++) out.push([GOODS.bag, i && r(2 + i) < .5 ? 1 : 0, .72 + .3 * r(6 + i), r(10 + i) < .6 ? (r(14 + i) - .5) * 1.4 : r(14 + i) * 6.2]);
  if (r(20) < .5) out.splice(r(21) < .5 ? 0 : out.length, 0, [gu === '마포구' || r(22) < .45 ? GOODS.foodBag : GOODS.foodBin, 0, .9 + .2 * r(23), (r(24) - .5) * 1.2]);
  if (r(25) < .28) out.push([GOODS.cartons, 0, .85 + .2 * r(26), (r(27) - .5) * .2]);
  return out;
}

// what stands there all day: [part, tint, scale, turn]
export function dayOf(seed, big) {
  const r = k => hash(seed, 440 + k), out = [];
  if (r(1) < (big ? .3 : .42)) {
    const n = 1 + floor(r(2) * 3);
    for (let i = 0; i < n; i++) out.push([GOODS.pot + (floor(r(3) * 3) + i) % 3, 0, .8 + .35 * r(4 + i), (r(8 + i) - .5) * .8]);
    if (r(12) < .35) out.splice(floor(r(13) * 2) * n, 0, [GOODS.foam, 0, .9 + .15 * r(14), (r(15) - .5) * .1]);
  }
  if (r(16) < .13) out.push([GOODS.broom, 0, 1, 0]);
  if (r(17) < .13) out.push([GOODS.bike, floor(r(18) * 4), 1, r(19) < .5 ? 0 : PI]);
  return out;
}

// ---- shapes ----
const uvOf = (T, g, id) => { // the bag shader wants the number of the bag in u, and v = 0 off the print
  const n = g.attributes.position.count, uv = g.attributes.uv ? g.attributes.uv.array : new Float32Array(n * 2), out = new T.BufferGeometry();
  if (id !== undefined) for (let i = 0; i < n; i++) uv[i * 2] = id + .01 + uv[i * 2] * .98;
  const c = g.attributes.color?.array || new Float32Array(n * 3).fill(1);
  if (id !== undefined) for (let i = 0; i < n; i++) c[i * 3 + 1] = 0; // magenta: coloured by the shader
  for (const [k, a, s] of [['position', g.attributes.position.array, 3], ['normal', g.attributes.normal.array, 3], ['uv', uv, 2], ['color', c, 3]]) out.setAttribute(k, new T.BufferAttribute(new Float32Array(a), s));
  if (g.index) out.setIndex(new T.BufferAttribute(new Uint16Array(g.index.array), 1));
  g.dispose();
  return out;
};
const MAG = [1, 0, 1], RUB = [.022, .022, .024], IRON = [.3, .31, .32], KRAFT = [.4, .28, .165];

function foodBin(k) { // 5 to 10 litres, clip lid and carrying handle
  const n = k.lv ? 10 : 5, c = [.14, .2, .1], d = [.09, .135, .065];
  k.lathe(0, 0, 0, k.lv ? [[.095, 0], [.118, .22], [.13, .22], [.13, .255]] : [[.095, 0], [.128, .25]], n, k.lv ? [c, d, d] : c, { caps: k.lv ? '' : '1' });
  if (!k.lv) return;
  k.lathe(0, .255, 0, [[.13, 0], [.1, .022]], n, d);
  k.pipe([[-.13, .24, 0], [-.1, .32, .02], [0, .345, .025], [.1, .32, .02], [.13, .24, 0]], .007, 3, [.05, .07, .04]);
}
function cartons(k) { // flattened boxes tied with string
  const n = k.lv ? 4 : 1;
  for (let i = 0; i < n; i++) k.at((i % 2) * .02 - .01, i * .2 / n, 0, k => k.cb(0, 0, 0, .68 - i * .04, .2 / n - .004, .5 - i * .025, KRAFT.map(v => v * (1 - (i % 3) * .1)), 'b'), { ry: i * .035 });
  if (k.lv) for (const x of [-.16, .16]) k.cb(x, 0, 0, .012, .206, .515, [.55, .53, .45], 'b');
}
function broom(k) { // a plastic broom and a dustpan leaning on the wall. z = 0 is the wall
  const a = [-.06, .1, .16], b = [-.045, 1.12, .03], q = [.05, .16, .07];
  k.rod(a, b, .011, k.lv ? 5 : 3, [.33, .35, .34]);
  k.at(-.06, 0, .165, k => { k.prism([[-.13, 0], [.13, 0], [.05, .19], [-.05, .19]], 'z', -.022, .022, q, { caps: '01' }); }, { rx: -.1 });
  if (!k.lv) return;
  k.at(.12, .0, .1, k => { k.cb(0, 0, 0, .22, .2, .012, [.28, .05, .035]); k.cb(-.105, 0, .03, .01, .19, .06, [.24, .04, .03]); k.cb(.105, 0, .03, .01, .19, .06, [.24, .04, .03]); k.rod([0, .2, 0], [0, .42, -.02], .01, 4, [.28, .05, .035]); }, { rx: -.16 });
}
function bike(k) { // an ordinary bicycle with a front basket, leaning a little to the wall (-z)
  k.at(0, 0, 0, k => {
    const lv = k.lv, n = lv ? 16 : 8, W = .325, A = [-.53, W, 0], F = [.53, W, 0], bb = [-.09, .28, 0], st = [-.23, .78, 0], hd = [.37, .82, 0], hb = [.405, .66, 0], t = lv ? 5 : 3;
    for (const [x] of [A, F]) {
      for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI; k.rod([x + cos(a) * W * .95, W + sin(a) * W * .95, 0], [x + cos(b) * W * .95, W + sin(b) * W * .95, 0], .019, lv ? 4 : 3, RUB); }
      if (lv) { for (let i = 0; i < 7; i++) { const a = i / 7 * PI; k.rod([x + cos(a) * W * .92, W + sin(a) * W * .92, 0], [x - cos(a) * W * .92, W - sin(a) * W * .92, 0], .0028, 3, IRON); } k.rod([x, W, -.05], [x, W, .05], .02, 5, IRON); }
    }
    for (const [a, b] of [[bb, st], [st, hd], [bb, hb], [hd, hb]]) k.rod(a, b, .016, t, MAG);
    for (const z of lv ? [-.045, .045] : [0]) { k.rod(bb, [A[0], A[1], z], .009, 3, MAG); k.rod([-.225, .74, 0], [A[0], A[1], z], .009, 3, MAG); k.rod(hb, [F[0], F[1], z], .011, 3, MAG); }
    k.rod(st, [-.25, .87, 0], .012, 4, IRON); k.cb(-.26, .87, 0, .25, .055, .15, RUB);
    k.rod(hd, [.35, .95, 0], .012, 4, IRON); k.pipe([[.27, .97, -.27], [.35, .97, -.1], [.35, .97, .1], [.27, .97, .27]], .011, lv ? 5 : 3, IRON);
    if (!lv) return k.box(.42, .7, .72, .93, -.16, .16, [.07, .07, .075], 'b');
    for (const z of [-.27, .27]) k.rod([.3, .97, z * .85], [.22, .965, z * 1.02], .016, 5, RUB);
    // wire basket: rims and bars
    const B = [[.44, .74], [.66, .74], [.72, .93], [.4, .93]];
    for (const [i, y] of [[0, .74], [1, .93], [2, .835]]) { const x0 = [.44, .4, .42][i], x1 = [.66, .72, .69][i], z = [.12, .16, .14][i]; k.pipe([[x0, y, -z], [x1, y, -z], [x1, y, z], [x0, y, z], [x0, y, -z]], .005, 3, IRON); }
    for (const s of [-1, 1]) for (const u of [0, .33, .67, 1]) k.rod([B[0][0] + .22 * u, .74, s * .12], [B[3][0] + .32 * u, .93, s * .16], .0035, 3, IRON);
    for (const v of [-.6, 0, .6]) k.rod([.66, .74, v * .12], [.72, .93, v * .16], .0035, 3, IRON);
    k.lathe(-.09, .28, .045, [[.085, 0], [.085, .008]], 10, IRON, { axis: 'z', caps: '01' }); k.rod([-.09, .28, .06], [-.02, .13, .07], .009, 4, IRON); k.cb(-.02, .115, .12, .09, .022, .08, RUB);
    k.rod([-.44, .3, .05], [-.4, .02, .13], .009, 4, IRON); // side stand
  }, { rx: -.07 });
}
// one pot of the group in shop-alley-shapes.js (ex 0 foam box, 2 to 4 the pots), moved to x = 0
function onePot(T, lv, ex, x) {
  const k = S.shape(S.pots, lv, { dry: bareAt() }), idx = [];
  for (let i = 0; i < k.idx.length; i += 3) if (k.v[k.idx[i]][9] === ex) idx.push(k.idx[i], k.idx[i + 1], k.idx[i + 2]);
  k.idx = idx;
  return toGeometry(T, [{ k }]).translate(-x, 0, 0);
}
/** [{ std, far }] for the parts 9 to LAST */
export function* goodsSteps(T) {
  const kit = f => [1, 0].map(lv => () => uvOf(T, toGeometry(T, [{ k: S.shape(f, lv) }]))), bag = (id, s) => [[10, 7], [6, 4]].map(([w, h]) => () => uvOf(T, bagGeometry(T, w, h).scale(s, s, s), id));
  const pots = [[2, -.9], [3, -.5], [4, -.15], [0, .4]].map(([ex, x]) => [1, 0].map(lv => () => uvOf(T, onePot(T, lv, ex, x)))), out = [];
  for (const [std, far] of [bag(0, 1), bag(2, .56), kit(foodBin), kit(cartons), ...pots, kit(broom), kit(bike)]) {
    const g = { std: std() };
    yield;
    g.far = far(); out.push(g);
    yield;
  }
  return out;
}
export const allAtOnce = steps => { let r; do r = steps.next(); while (!r.done); return r.value; };
export const goodsParts = T => allAtOnce(goodsSteps(T));

// ---- places ----
const seg = (x, z, s) => { const dx = s.bx - s.ax, dz = s.bz - s.az, t = max(0, min(1, ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1))); return hypot(x - s.ax - dx * t, z - s.az - dz * t); };
// distance to the edge of the nearest road and its class
export function laneAt(segs, x, z) {
  let d = 1e9, c = 9;
  for (const s of segs) { const q = seg(x, z, s) - s.w / 2; if (q < d) { d = q; c = s.c; } }
  return [d, c];
}
// Walls of a house that face a lane: [x, z, ux, uz, L, nx, nz]
export function laneWalls(P, segs) {
  const n = P.length >> 1, out = [];
  let s = 0;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; s += P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1]; }
  const sg = s < 0 ? -1 : 1;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, x = P[i * 2], z = P[i * 2 + 1], dx = P[j * 2] - x, dz = P[j * 2 + 1] - z, L = hypot(dx, dz);
    if (L < 2.6) continue;
    const ux = dx / L, uz = dz / L, nx = sg * uz, nz = -sg * ux, mx = x + dx / 2, mz = z + dz / 2, [d, c] = laneAt(segs, mx, mz);
    if (c < 4 || d > 3.2 || laneAt(segs, mx + nx, mz + nz)[0] > max(-.3, d - .6)) continue; // the wall looks at the lane
    out.push([x, z, ux, uz, L, nx, nz, d]);
  }
  return out.sort((a, b) => a[7] - b[7]);
}

// Lay out one row of things along a wall from t in direction dir. fits(part, x, z, out) decides, returns the ground height or null.
//   most: how far from the ends of the wall things may stand.
//   Returns [part, tint, x, y, z, yaw, scale]
export function rowOf(w, t, dir, things, fits, most = 1e9) {
  const [x, z, ux, uz, L, nx, nz] = w, yaw = atan2(nx, nz), out = [];
  for (const [part, tint, s, turn] of things) {
    const [half, off, deep] = SIZE[part], a = t + dir * half * s;
    if (a - half * s < .12 || a + half * s > L - .12 || min(a, L - a) + half * s > most) break;
    const px = x + ux * a + nx * off, pz = z + uz * a + nz * off, y = fits(part, px, pz, nx, nz, deep * s);
    t += dir * (half * s * 2 + .03);
    if (y === null) continue;
    const back = part === GOODS.broom ? off : 0; // drawn from the wall
    out.push([part, tint, px - nx * back, y, pz - nz * back, yaw + turn, s]);
  }
  return out;
}

export function createHouseGoods(scene, { stairs, blocked }) {
  const G = () => globalThis.__game, known = new Map(), poles = new Map();
  const stats = scene.userData.houseGoods = { houses: 0, things: 0, ms: 0, laid: 0, slow: 0, sum: 0, steady: 0, doors: 0, off: false }; // off: for comparisons
  let from = '', doors = [];
  // Entrances: gates of single houses, stair towers and canopies of villas and offices
  const DOOR = /stair-(tower|entry)|villa-|canopy|lobby|vestibule/;
  function entrances(px, pz, r) {
    const out = [];
    for (const g of scene.userData.houseGates?.all || []) if (abs(g.x - px) < r && abs(g.z - pz) < r) out.push([g.x, g.z, 1.15]);
    for (const o of scene.children) if (o.isInstancedMesh && DOOR.test(o.name)) for (let i = 0, a = o.instanceMatrix.array; i < o.count; i++) if (abs(a[i * 16 + 12] - px) < r && abs(a[i * 16 + 14] - pz) < r) out.push([a[i * 16 + 12], a[i * 16 + 14], 1.9]);
    return out;
  }
  const near = (x, z) => { let n = 0; for (const q of doors) if (abs(q[0] - x) < 14 && abs(q[1] - z) < 14) n++; return n; };
  const count = () => (stats.off ? 'off' : '') + (scene.userData.houseGates?.all.length || 0) + ',' + scene.children.reduce((n, o) => n + (o.isInstancedMesh && DOOR.test(o.name) ? o.count : 0), 0) + ',' + (G().streetPoles?.items?.length || 0);
  return {
    stats: Object.assign(stats, { clear() { known.clear(); poles.clear(); } }),
    // things change place when gates, entrances or poles arrive
    get version() { return count() + ',' + (scene.userData.bagSetout?.version ?? ''); },
    // put(part, tint, x, y, z, yaw, scale); taken(x, z) true where something else stands; end: when to stop laying out new houses
    // returns false when houses are left for the next turn
    place({ coll, px, pz, h, dayNo, gu, low, shops, segs, taken, put, end }) {
      const t0 = performance.now(), RR = low ? R_LOW : R, H = G().heightAt;
      if (!H) return true;
      const curb = scene.userData.curbBags;
      if (stats.off) { curb?.setHomes([]); return true; }
      const bags = [];
      if (gu !== from || known.size > 4000) { known.clear(); poles.clear(); from = gu; }
      doors = entrances(px, pz, RR + 30); stats.doors = performance.now() - t0; const laid = stats.laid;
      let done = true, houses = 0, things = 0;
      const night = nightOf(dayNo, h), free = (x, z, nx, nz, deep) => { for (let d = deep + .4; d <= deep + CLEAR; d += .45) if (blocked(coll, x + nx * d, z + nz * d, .12, H(x, z) + .1)) return false; return true; };
      const setout = scene.userData.bagSetout;
      const outside = list => !setout ? list : list.filter(q => q[0] !== GOODS.bag ||
        taken(q[2], q[4]) || !setout.home(q, doors));
      const at = (sg, sh) => (part, x, z, nx, nz, deep) => {
        if (onNursery(x, z, .3)) return null;
        const [half] = SIZE[part], [d, c] = laneAt(sg, x + nx * deep, z + nz * deep);
        if (d < -ON_ROAD[c > 4 ? 0 : 1]) return null;
        if (doors.some(q => hypot(q[0] - x, q[1] - z) < q[2] + half) || sh.some(q => hypot(q[0] - x, q[1] - z) < 3.2) || stairs(x, z, half)) return null;
        const g = H(x, z), y = coll.surfaceAt ? coll.surfaceAt(x, z, g + .7, .2) : g;
        if (abs(y - g) > .5 || blocked(coll, x, z, min(half, deep) * .8, y + .05)) return null;
        if (!free(x, z, nx, nz, deep)) return null;
        const top = (a, b) => coll.surfaceAt ? coll.surfaceAt(a, b, g + .7, .2) : H(a, b), ys = [-half, half].map(q => top(x + nz * q, z - nx * q));
        if (abs(ys[0] - ys[1]) > .22) return null;
        if (d > .05) return min(y, ...ys);
        // The asphalt lies up to 10 cm above the bare ground beside it: a thing with its front on it stands on the asphalt, not in it.
        const back = top(x - nx * deep, z - nz * deep), step = top(x + nx * (deep + .02), z + nz * (deep + .02)) - back;
        if (step < -.05 || step > .16) return null;
        return -d > .3 * 2 * deep && step > .03 ? back + step : min(y, ...ys);
      };
      const show = list => {
        for (const q of list) if (!taken(q[2], q[4])) {
          // Share the moving bag batch when the night service is present.
          // Cartons, food waste and daytime props keep their own renderer.
          if (curb && q[0] === GOODS.bag) bags.push(q);
          else put(...q);
          things++;
        }
      };
      const lay = (b, seed) => {
        const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, top = b.top - H(cx, cz), area = (b.x1 - b.x0) * (b.z1 - b.z0);
        if (!(top > 2.6 && top < 19) || area < 26 || area > 620) return null;
        const sg = segs.filter(q => min(q.ax, q.bx) < b.x1 + 8 && max(q.ax, q.bx) > b.x0 - 8 && min(q.az, q.bz) < b.z1 + 8 && max(q.az, q.bz) > b.z0 - 8);
        const walls = sg.length ? laneWalls(b.pts, sg) : [];
        if (!walls.length) return null;
        const sh = shops.filter(q => q[0] > b.x0 - 5 && q[0] < b.x1 + 5 && q[1] > b.z0 - 5 && q[1] < b.z1 + 5), fits = at(sg, sh), big = area > 110 && top > 5.5;
        // Up to three walls on lanes. Beside the gate, if it is on this wall, else from the wall end nearer to the lane. What a house puts
        // out in the evening goes to the wall with the gate. The parking bays of a villa on posts stay open: only its posts have things.
        const gates = walls.map(a => { for (const q of doors) { const u = (q[0] - a[0]) * a[2] + (q[1] - a[1]) * a[3], o = (q[0] - a[0]) * a[5] + (q[1] - a[1]) * a[6]; if (u > 0 && u < a[4] && o > -.6 && o < 1.6) return [u, q[2]]; } return null; });
        const main = max(0, gates.findIndex(a => a)), res = { big, eve: [], day: [], block: floor(cx / 120) * 4099 + floor(cz / 120) };
        walls.slice(0, 3).forEach((w, i) => {
          const g = gates[i], sd = seed + i * 7717, L = w[4], side = hash(sd, 7) < .5 ? 1 : -1;
          const row = (s, list) => rowOf(w, g ? g[0] + s * g[1] : s > 0 ? .25 + hash(sd, 8) * min(1.4, L * .2) : L - .25 - hash(sd, 9) * min(1.4, L * .2), s, list, fits, b.pil ? 1.05 : L);
          const both = (s, list) => { const a = row(s, list); return a.length ? a : row(-s, list); };
          if (i === main) res.eve = both(side, eveningOf(seed, big, gu));
          res.day.push(...(i === main && res.eve.length ? row : both)(-side, dayOf(sd, big)));
        });
        // nothing in the evening pile stands in the pots
        res.eve = res.eve.filter(q => !res.day.some(p => hypot(p[2] - q[2], p[4] - q[4]) < SIZE[p[0]][0] + SIZE[q[0]][0]));
        return res;
      };
      for (let tx = floor((px - RR) / 500); tx <= floor((px + RR) / 500); tx++) for (let tz = floor((pz - RR) / 500); tz <= floor((pz + RR) / 500); tz++) for (const b of coll.byChunk?.get(tx + ',' + tz) || []) {
        if (b.k !== 2 || !isBldg(b) || b.open || b.bx !== undefined) continue;
        const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
        if (hypot(cx - px, cz - pz) > RR) continue;
        const seed = Math.round(cx * 4) * 7919 + Math.round(cz * 4);
        const sig = near(cx, cz); // laid out again when an entrance beside it arrives
        let q = known.get(seed);
        if (q?.sig !== sig) {
          if (performance.now() > end || coll.warmAt?.(cx, cz, .3) === false) { done = false; continue; }
          const a = performance.now(); known.set(seed, q = { ...lay(b, seed), sig }); stats.laid++; stats.slow = max(stats.slow, performance.now() - a); stats.sum += performance.now() - a;
        }
        if (!q.eve) continue;
        houses++; show(q.day);
        if (q.eve.length && isOut(houseTimes(gu, night, seed, q.big, q.block), h)) show(outside(q.eve));
      }
      for (const p of G().streetPoles?.items || []) {
        if (hypot(p.x - px, p.z - pz) > RR) continue;
        const seed = Math.round(p.x * 4) * 7919 + Math.round(p.z * 4);
        if (hash(seed, 31) > .55) continue;
        const sig = near(p.x, p.z);
        let q = poles.get(seed);
        if (q?.sig !== sig) {
          if (performance.now() > end || coll.warmAt?.(p.x, p.z, .3) === false) { done = false; continue; }
          // a common heap along the lane on both sides of the pole, never on its lane side
          const sg = segs.filter(s => seg(p.x, p.z, s) < 12), near = sg.reduce((a, s) => !a || seg(p.x, p.z, s) - s.w / 2 < seg(p.x, p.z, a) - a.w / 2 ? s : a, null);
          q = [];
          if (near && near.c > 3) {
            const l = hypot(near.bx - near.ax, near.bz - near.az) || 1, ux = (near.bx - near.ax) / l, uz = (near.bz - near.az) / l, sd = (p.x - near.ax) * uz - (p.z - near.az) * ux < 0 ? 1 : -1, nx = uz * sd, nz = -ux * sd; // n points to the lane
            const fits = at(sg, shops.filter(s => hypot(s[0] - p.x, s[1] - p.z) < 6)), list = eveningOf(seed, true, gu);
            const go = [.3, .3];
            list.forEach(([part, tint, s, turn], i) => {
              const e = i % 2, half = SIZE[part][0] * s, a = (e ? 1 : -1) * (go[e] + half), x = p.x + ux * a - nx * .05, z = p.z + uz * a - nz * .05, y = fits(part, x, z, nx, nz, SIZE[part][2] * s);
              go[e] += half * 2 + .03;
              if (y !== null) q.push([part, tint, x, y, z, atan2(nx, nz) + turn, s]);
            });
          }
          q.sig = sig; poles.set(seed, q); stats.laid++;
        }
        if (q.length && isOut(houseTimes(gu, night, seed, true, floor(p.x / 120) * 4099 + floor(p.z / 120)), h)) show(outside(q));
      }
      curb?.setHomes(bags);
      stats.houses = houses; stats.things = things; stats.ms = max(stats.ms, performance.now() - t0);
      if (stats.laid === laid) stats.steady = performance.now() - t0;
      return done;
    },
    dispose() { scene.userData.curbBags?.setHomes([]); known.clear(); poles.clear(); delete scene.userData.houseGoods; },
  };
}
