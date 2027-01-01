// Car repair and tyre shops (카센터, 카공업사, 타이어 가게) at street level. They stood behind the same glass front, waiting room and pot
//   plants as an office. Each now has a work bay open to the street: a rolled up shutter in its housing, a two post lift, often with a car on
//   it, a tool chest, racks of tyres, a workbench and an oil stained floor. After dark most of them have the shutter down.
//   Before the piers, where the pavement leaves room: a pile of tyres or, at tyre shops, a rack of them on one side, an oil drum and the air
//   hose on its reel on the other. They are taken in for the night, apart from drum and reel.
//   Who: real shops of the map whose sign hangs over a bay on the ground floor and whose name says the trade (TRADE). The sign stays as it is.
//   Estimates (추정): that such a shop is one open bay, everything in it and before it, colours, sizes, lifts and cars, and the hours.
//   The general trade words on the shutter housing come from glass-words.js. Names are never written here.
//   Hardware shops share this file: same open bay, same rules for what stands outside. What is theirs is in hardware-shops.js.
//   Kept free: roads, guide strips, subway stairs, WALK metres of pavement past the goods, and MIDDLE of the bay for people and cars.
//   Drawing: the bay is one instance in the mesh of facade-relief.js, drawn with the view ray by workshop-fronts.js (kind GARAGE), so beyond
//   the reach of that module the painted glass remains. shop-frames.js, props/shop-fronts.js and shop-alley-dress.js leave such a bay alone:
//   no glass bars, door, steps, awning, goods or motorbikes. The things before it use the paint of the parked motorbikes
//   (sharedPaint), which prop-levels.js draws in one call with three levels of detail. +0 draw calls, +0 textures.
import { FACE_CODE, FRONT } from './workshop-fronts.js';
import { sample } from './facade-relief.js';
import { bayKey } from './cafe-fronts.js';
import { HEIGHT, shopFronts } from './shop-frames.js';
import { DISTRICTS } from './storefronts.js';
import { swapExtra } from './alley-life.js';
import { shade, toGeometry } from '../props/shop-alley-kit.js';
import { shape } from '../props/shop-alley-shapes.js';
import { levels } from '../props/prop-dress.js';
import { sharedPaint } from '../props/parked-scooter.js';
import { soften, wearProp } from '../app-ext/prop-wear.js';
import { keepClear } from '../app-ext/keep-clear.js';
import { DROP, hardwareOf, HANG, layout, SHAPES, SIZE } from './hardware-shops.js';
import { dropTurn, nextTurn } from '../lib/build-turn.js';

const TRADE = /카센[타터]|카쎈|카클리닉|카닥터|카독크|공업사|타이어|자동차정비|카정비|정비(소|공장|센[타터])|모터스|카서비스|오토큐|블루핸즈|스피드메이트|밧데리|자동차배터리/;
// motorbikes, dealers, parts, offices, towing: no bay for cars
const OTHER = /오토바이|바이크|스쿠터|자전거|도시정비|재정비|컴퓨터|출장|중고차|매매|렌[트터]카|부품|상사|학원|협회|조합|휴대폰|핸드폰|전동|시계/;
/** Trade of a real shop by name and sign category (1 retail, 4 services): 0 car repair, 1 tyres, -1 neither. A 모터스 among the retailers sells cars. */
export function garageOf(name, cat) {
  if (cat !== 1 && cat !== 4 || !TRADE.test(name) || OTHER.test(name) || cat === 1 && /모터스/.test(name)) return -1;
  return /타이어/.test(name) ? 1 : 0;
}

/** Kind of open bay: 0 car repair, 1 tyres, 2 hardware, -1 none */
export const bayOf = (name, cat) => { const g = garageOf(name, cat); return g < 0 && hardwareOf(name, cat) ? 2 : g; };

const NARROW = [3.4, 3.4, 2.7]; // metres, a bay a car cannot use below that
const WALL = [[.42, .40, .37], [.335, .33, .32], [.50, .485, .45], [.30, .305, .31]];
/** Bays of one tile that are a garage. geometry: its shop walls, signs: signInfo of its real signs [x, z, y, name, cat, nx, nz, floor], ground(x, z): height,
 *  porches: [x, z, r] of main entrances. Returns Map(bayKey -> bay) */
export function* garageFronts(geometry, signs, tx, tz, ground, porches = []) {
  const out = new Map(), { position, normal, uv } = geometry?.attributes || {};
  const mine = (signs || []).filter(s => s[7] === 1 && bayOf(s[3], s[4]) >= 0 && !DISTRICTS.some(({ box: b }) => s[0] > b[0] && s[0] < b[1] && s[1] > b[2] && s[1] < b[3]));
  if (!mine.length || !position?.array?.length || !normal?.array?.length || !uv?.array?.length) return out;
  yield;
  let n = 0;
  for (const f of shopFronts(position.array, normal.array, uv.array, (tx + .5) * 500, (tz + .5) * 500, 400)) {
    if (!(++n & 63)) yield;
    const [x, z, rx, rz, nx, nz, y, height, width, first, dir, bays, seed] = f, ky = height / HEIGHT;
    if (height < HEIGHT - 1 || width < NARROW[2]) continue;
    for (const s of mine) {
      const dx = s[0] - x, dz = s[1] - z, i = Math.floor((dx * rx + dz * rz) / width), key = bayKey(f, i), tyres = bayOf(s[3], s[4]);
      if (i < 0 || i >= bays || width < NARROW[tyres] || tyres < 2 && height < HEIGHT - .4 || out.has(key) || Math.abs(dx * nx + dz * nz) > 1.2 || s[5] * nx + s[6] * nz < .9 || s[2] < y + 2.6 || s[2] > y + height) continue;
      const X = x + rx * width * i, Z = z + rz * width * i, cx = X + rx * width / 2, cz = Z + rz * width / 2;
      if (porches.some(p => Math.hypot(p[0] - cx, p[1] - cz) < p[2] + width / 2)) continue;
      const gl = ground(X + nx * .3, Z + nz * .3), gr = ground(X + rx * width + nx * .3, Z + rz * width + nz * .3);
      const floor = Math.max(gl, gr) + .05, lo = Math.min(y, gl - .3, gr - .3), top = Math.min(y + 3.17 * ky, s[2] - .05);
      if (Math.abs(gl - gr) > .75 || top - floor < 2.35) continue; // too steep, or the street stands too high for a car to drive in
      const bay = first + i * dir, n0 = sample(seed, bay, 131) * .97, q = tyres > 1 ? (Math.floor(n0 * 512) + .5) / 512 : n0;
      out.set(key, { x: X, z: Z, rx, rz, nx, nz, w: width, cx, cz, lo, top, floor, gl, gr, q, paint: sample(seed, bay, 137) * .97, wall: WALL[Math.floor(sample(seed, -61, 139) * WALL.length)], tyres });
    }
  }
  return out;
}
// Where the shutter housing sits, in the numbers of the shader: the head of the opening over the floor
export const HOUSING = .34, headOf = g => g.top - g.floor - .14;
/** Shutter down? The same rule as in the shader: after dark, all but one in seven */
export const shut = (g, night) => night > .6 && !(g.q * 13 % 1 < .14);

/** Bays whose middle lies in the square [cx, cx + size), as instances of facade-relief.js (nx, nz and 24 numbers). */
export function garagePieces(bays, cx, cz, size, emit) {
  for (const g of bays.values()) {
    if (g.cx < cx || g.cx >= cx + size || g.cz < cz || g.cz >= cz + size) continue;
    const [r, gn, b] = g.wall;
    emit(g.nx, g.nz, g.x, g.z, g.rx * g.w, g.rz * g.w, g.lo, g.top, -FRONT, 1e4, .06, .5, .06, .5, r, gn, b, 0, r * .6, gn * .6, b * .6, FACE_CODE + (g.tyres > 1 ? 7 : 6) + g.q, -(g.gl - g.lo), -(g.gr - g.lo), -1 - g.paint, 1);
  }
}

// Garage bays of all loaded tiles, for the layers that draw something on a shop front. Off where facade-relief.js draws nothing.
export const garages = { rev: 0, on: false, tiles: new Map(),
  changed() { this.rev++; for (const f of globalThis.__storefrontsChanged || []) f(); },
  show(on) { if (on !== this.on) { this.on = on; if (this.tiles.size) this.changed(); } },
  set(tile, bays) { if (!bays?.size && !this.tiles.has(tile)) return; if (bays?.size) this.tiles.set(tile, bays); else this.tiles.delete(tile); this.changed(); },
  at(x, z) { if (this.on) for (const t of this.tiles.values()) for (const g of t.values()) { const u = x - g.cx, v = z - g.cz; if (Math.abs(u * g.rx + v * g.rz) < g.w / 2 && Math.abs(u * g.nx + v * g.nz) < 2.6) return true; } return false; },
};

// Things before the bay. Local x along the wall, z out of it, metres. Faces of colour 1 take the instance colour.
const PAINT = [1, 1, 1], WALLS = [.030, .031, .033], TREAD = [.017, .0175, .0185], BORE = [.006, .006, .007], LABEL = [.62, .62, .58], STEEL = [.25, .255, .26], DARK = [.035, .036, .04];
const R = .316, W = .21; // 205/55 R16
// One tyre round an axis (kit names: y lies flat, x stands with its tread to the street). from: its lower side. open: the hole shows
function tyre(k, x, y, z, axis, open, turn = 0) {
  const n = [8, 11, 16][k.lv], P = k.lv > 1 ? [[.205, .012], [.265, 0], [.303, .022], [R, .055], [R, .155], [.303, .188], [.265, W], [.205, .198]] : k.lv ? [[.21, .005], [.29, .005], [R, .045], [R, .165], [.29, .205], [.21, .205]] : [[.30, 0], [R, .05], [R, .16], [.30, W]];
  const C = k.lv > 1 ? [WALLS, WALLS, TREAD, TREAD, TREAD, WALLS, WALLS] : k.lv ? [WALLS, WALLS, TREAD, WALLS, WALLS] : TREAD;
  k.lathe(x, y, z, P, n, C, { axis, caps: k.lv ? '' : axis === 'y' ? '1' : '01', phase: turn });
  if (!k.lv) return;
  if (axis === 'y' && open) { k.lathe(x, y, z, [[.207, .2], [.207, .02]], n, BORE, { caps: '', phase: turn }); k.cyl(x, y + .015, z, .207, .004, n, BORE, { phase: turn }); }
  if (axis === 'x') for (const s of open) k.lathe(x + (s > 0 ? W - .02 : .016), y, z, [[.207, 0], [.207, .004]], n, BORE, { axis, caps: s > 0 ? '1' : '0', phase: turn });
}
export function pile(k) {
  const J = [[0, 0], [.012, -.014], [-.016, .006], [.008, .012], [-.012, -.01]];
  J.forEach(([a, b], i) => {
    tyre(k, a, i * .207, .42 + b, 'y', i === 4, i * .37);
    // the maker's paper label round the tread of a new tyre, without a word on it
    if (k.lv && i % 2 === 0) k.at(a, i * .207 + W / 2, .42 + b, k => k.box(-.075, .075, -.045, .045, R - .008, R + .003, LABEL, 'k'), { ry: i * .5 - .6 });
  });
}
export function rack(k) {
  const w = .74, y = [.14, .86], f = PAINT;
  for (const s of [-1, 1]) for (const z of [.16, .60]) k.box(s * w - .02, s * w + .02, 0, 1.62, z - .02, z + .02, f, 'b');
  for (const h of y) for (const z of [.20, .56]) k.box(-w, w, h - .02, h + .02, z - .02, z + .02, f, 'lr');
  if (k.lv) for (const s of [-1, 1]) { k.box(s * w - .015, s * w + .015, 1.56, 1.6, .16, .6, f, 'kf'); k.box(s * w - .015, s * w + .015, .12, .16, .16, .6, f, 'kf'); }
  k.box(-w, w, 1.58, 1.62, .14, .18, f, 'k');
  // a tyre rests on the two rails: its axis stands √(R² - .18²) above them
  const n = 6, step = (w * 2 - .08) / n;
  for (const h of y) for (let i = 0; i < n; i++) {
    const x = -w + .04 + step * i + (step - W) / 2;
    if (i && i < n - 1) k.lathe(x, h + .28, .38, k.lv ? [[.288, .005], [R, .045], [R, .165], [.288, .205]] : [[R, 0], [R, W]], [6, 9, 14][k.lv], k.lv ? [WALLS, TREAD, WALLS] : TREAD, { axis: 'x', caps: '01', phase: i * .31 }); // the ones between only show their treads
    else tyre(k, x, h + .28, .38, 'x', [i ? 1 : -1], i * .31);
    if (k.lv && i % 3 !== 2) k.box(x + .05, x + W - .05, h + .22, h + .36, .38 + R - .012, .38 + R + .002, LABEL, 'kbt');
  }
}
// Oil drum and the air hose on its reel. The reel hangs on the pier, which is on the side s
export function corner(k, s = -1) {
  const lv = k.lv, n = [8, 14, 24][lv], x = -s * .06, z = .42;
  k.lathe(x, 0, z, lv ? [[.285, 0], [.29, .015], [.285, .03], [.285, .28], [.297, .30], [.285, .32], [.285, .57], [.297, .59], [.285, .61], [.285, .85], [.292, .86], [.292, .88], [.278, .88], [.278, .865]] : [[.288, 0], [.288, .88]], n, lv ? [PAINT, PAINT, PAINT, PAINT, PAINT, PAINT, PAINT, PAINT, PAINT, PAINT, PAINT, DARK, DARK, [.11, .105, .1]] : PAINT);
  if (lv) { k.cyl(x + .15, .865, z + .1, .035, .022, 8, STEEL); k.rod([x - .12, .86, z - .08], [x - .12, 1.12, z - .08], .016, 6, STEEL); k.rod([x - .12, 1.10, z - .08], [x - .12, 1.06, z + .1], .012, 6, STEEL); } // bung, hand pump
  // reel: two red discs and the yellow hose wound between them, the end hanging down in a loop with its coupling
  const X = s * .34, y = 1.86, o = .23, red = [.36, .025, .02], hose = [.50, .30, .02];
  k.box(X - .05, X + .05, y - .07, y + .07, .06, .1, DARK, 'k');
  for (const e of [-1, 1]) k.cyl(X + e * .075 - .008, y, o, .165, .016, [6, 12, 18][lv], red, { axis: 'x', caps: '01' });
  k.cyl(X - .067, y, o, .125, .134, [6, 10, 16][lv], hose, { axis: 'x', caps: '' });
  if (lv) {
    for (const e of [-1, 1]) k.box(X + e * .095 - .006, X + e * .095 + .006, y - .02, y + .02, .1, o, DARK, 'k');
    const H = [[X, y - .11, o + .05], [X + .01, 1.5, o + .02], [X + .02, 1.05, o - .05], [X - s * .02, .62, o - .06], [X - s * .09, .5, o - .05], [X - s * .13, .62, o - .06], [X - s * .13, 1.02, o - .08]];
    k.pipe(H, .011, lv > 1 ? 7 : 4, hose); k.rod(H[6], [H[6][0], 1.16, H[6][2]], .017, 6, STEEL, { caps: true }); k.box(H[6][0] - .02, H[6][0] + .02, 1.05, 1.08, .06, o - .06, DARK, 'k');
  }
}
const KINDS = [[pile], [rack], [corner, -1], [corner, 1], ...SHAPES], made = {};
export const garageShape = (kind, lv) => shape(KINDS[kind][0], lv, KINDS[kind][1]);
const geometry = (THREE, kind, lv) => made[kind * 3 + lv] ||= soften(toGeometry(THREE, garageShape(kind, lv)));
const DRUM = [[.025, .09, .27], [.33, .035, .025], [.05, .16, .09], [.30, .30, .29]], FRAME = [[.30, .035, .025], [.05, .11, .25], [.22, .225, .23], [.46, .30, .03]], PLASTIC = [[.30, .035, .025], [.035, .12, .30], [.05, .20, .10], [.38, .26, .04]];

export const MIDDLE = 2.3, WALK = 1.2, DEPTH = [.74, .72, .72, .72, ...SIZE.map(s => s[1])], HALF = [.34, .78, .42, .42, ...SIZE.map(s => s[0])], TALL = [1.04, 1.62, .9, .9, ...SIZE.map(s => s[2])];
const ASIDE = 4, OVER = 8; // first shape of hardware shops, the one that hangs
export const staysOut = kind => kind === 2 || kind === 3; // overnight
/** What stands before a bay: [kind, metres along the wall from its left end]. Always MIDDLE m of the opening stay free between the two. */
export function goodsOf(g) {
  if (g.tyres > 1) return layout(g.w, g.q).map(([k, a, s]) => [k + ASIDE, a, s]);
  const flip = g.q * 7 % 1 < .5, edge = .1, out = [], left = flip ? 1 : 0;
  const first = g.tyres && g.w - edge * 2 - (HALF[1] + HALF[2]) * 2 >= MIDDLE ? 1 : 0;
  for (const [kind, side] of [[first, left ? 1 : -1], [left ? 2 : 3, left ? -1 : 1]]) if (kind > 1 || g.w - edge * 2 - (HALF[first] + HALF[2]) * 2 >= MIDDLE) out.push([kind, side < 0 ? edge + HALF[kind] : g.w - edge - HALF[kind], side]);
  return out;
}

const FAR = 95, MAX = 48;
export function createGarages({ THREE }, scene) {
  const G = () => globalThis.__game, stats = globalThis.__garages = { bays: 0, things: 0, left: 0, ms: 0, get busy() { return !!job; } }; // ms: longest slice
  const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  let previous, up = null, key = '', solid = [], owner = null, clear = null, dead = false, job = null, again = 0;
  const P = { x: 0, z: 0 };
  // Is the place of one thing free, and the way past it? d metres out of the wall, a along it
  function* place(g, [kind, a], c, spots) {
    if (kind === OVER) {
      // under the shutter housing, over the heads of the people, not over a road
      const y = g.floor + headOf(g) - HOUSING - .03, st = c.streamer.collider;
      for (const e of [-HANG / 2, HANG / 2]) { const x = g.x + g.rx * (a + e) + g.nx * .5, z = g.z + g.rz * (a + e) + g.nz * .5; yield; if (y - DROP < Math.max(g.gl, g.gr) + 1.95 || st.kindAt(x, z) === 1 || spots.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + .1)) return null; }
      return [g.x + g.rx * a, g.z + g.rz * a, y];
    }
    const st = c.streamer.collider, at = (u, d) => [g.x + g.rx * u + g.nx * d, g.z + g.rz * u + g.nz * d], h = HALF[kind], D = DEPTH[kind];
    const taken = (x, z, r) => {
      if (st.roofAt?.(x, z, Infinity) > g.floor + 1.5) return true;
      P.x = x; P.z = z;
      return (st.nearbyProps?.(P) || []).some(q => !q.garage && x > q.x0 - r && x < q.x1 + r && z > q.z0 - r && z < q.z1 + r) || spots.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + r);
    };
    let lo = Infinity, hi = -Infinity;
    for (const u of [a - h, a, a + h]) {
      yield;
      // the road grid of a new place is read in slices elsewhere
      for (let n = 0; n < 40 && st.warmAt?.(...at(u, D)) === false; n++) yield 1;
      for (const d of [.2, D * .6, D]) {
        const [x, z] = at(u, d), walk = st.sidewalkAt?.(x, z), y = walk > -1e8 ? walk : c.heightAt(x, z);
        if (st.kindAt(x, z) === 1 || taken(x, z, .08) || clear?.tactile(x, z, .1) || clear?.stairs(x, z, .3)) return null;
        lo = Math.min(lo, y); hi = Math.max(hi, y);
      }
      for (const d of [D + .35, D + .75, D + WALK]) { const [x, z] = at(u, d); if (st.kindAt(x, z) === 1 || taken(x, z, .02)) return null; }
    }
    return hi - lo > .16 ? null : [...at(a, 0), lo];
  }
  function* draw(px, pz, night) {
    const c = G(), rows = KINDS.map(() => []), now = [], bays = [], spots = [];
    if (garages.on) for (const t of garages.tiles.values()) for (const g of t.values()) { const d = Math.hypot(g.cx - px, g.cz - pz); if (d < FAR) bays.push([d, g]); }
    if (bays.length) for (const [list, r] of [[c.streamer.boulevardTrees, .5], [c.streetlights?.lamps, .3], [c.streetPoles?.items, .3], [c.busStops?.stops, 2.5], [c.boards?.items, .4]]) for (const q of list || []) if (Math.hypot(q.x - px, q.z - pz) < FAR + 8) spots.push([q.x, q.z, r]);
    bays.sort((a, b) => a[0] - b[0]);
    stats.left = 0;
    for (const [, g] of bays) for (const it of goodsOf(g)) {
      if (!staysOut(it[0]) && shut(g, night)) continue;
      const at = yield* place(g, it, c, spots);
      if (!at) { stats.left++; continue; }
      if (rows[it[0]].length >= MAX) continue;
      const [x, z, y] = at, h = HALF[it[0]] - .02, D = DEPTH[it[0]], q = [[-h, .08], [h, .08], [h, D], [-h, D]].map(([a, d]) => [x + g.rx * a + g.nx * d, z + g.rz * a + g.nz * d]), X = q.map(v => v[0]), Z = q.map(v => v[1]);
      rows[it[0]].push([x, y, z, Math.atan2(g.nx, g.nz), g.q]);
      if (it[0] !== OVER) now.push({ pts: new Float32Array(q.flat()), x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z), top: y + TALL[it[0]], spark: 1, garage: 1 });
    }
    if (owner !== G()?.streamer?.collider) { key = ''; return; }
    stats.bays = bays.length; stats.things = now.length;
    // A street revision can leave the entire forecourt as it was.
    // Keep the registered boxes in that case. Replacing even one of
    // them makes the next footstep check the city's collision list.
    if (solid.length !== now.length || now.some((b, i) => {
      const a = solid[i];
      return b.top !== a.top || b.x0 !== a.x0 || b.x1 !== a.x1 ||
        b.z0 !== a.z0 || b.z1 !== a.z1 || !same(b.pts, a.pts);
    })) {
      swapExtra(owner, solid, now);
      solid = now;
    }
    if (!up && !now.length) return;
    // Paint and objects above the door can change without a new box.
    if (previous && rows.every((list, k) => list.length === previous[k].length &&
        list.every((r, i) => same(r, previous[k][i])))) return;
    previous = rows;
    if (!up) for (let k = 0; k < KINDS.length; k++) for (const lv of [1, 0]) { geometry(THREE, k, lv); yield; }
    up ||= KINDS.map((_, kind) => {
      const mesh = new THREE.InstancedMesh(geometry(THREE, kind, 1), sharedPaint(THREE, scene, wearProp), MAX);
      mesh.name = 'garage-goods'; mesh.castShadow = mesh.receiveShadow = true; mesh.count = 0; mesh.setColorAt(0, new THREE.Color(1, 1, 1)); scene.add(mesh);
      return [mesh, levels(scene, mesh, () => geometry(THREE, kind, 2), geometry(THREE, kind, 0))];
    });
    const o = new THREE.Object3D(), col = new THREE.Color();
    up.forEach(([mesh], kind) => {
      rows[kind].forEach(([x, y, z, yaw, q], i) => {
        o.position.set(x, y, z); o.rotation.y = yaw; o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
        const list = kind === 1 ? FRAME : kind < ASIDE ? DRUM : PLASTIC; mesh.setColorAt(i, col.setRGB(...shade(list[Math.floor(q * 31) % list.length], .85 + .3 * (q * 17 % 1))));
      });
      mesh.count = rows[kind].length; mesh.visible = mesh.count > 0; mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
      if (mesh.count) mesh.computeBoundingSphere();
    });
  }
  // At most 1 ms at a time
  function pump() {
    again = 0;
    const t0 = performance.now();
    while (!dead && job) {
      const q = job.next();
      if (q.done) job = null; else if (q.value || performance.now() - t0 > 1) { again = nextTurn(pump); break; }
    }
    stats.ms = Math.max(stats.ms, performance.now() - t0);
  }
  function tick() {
    const c = G(), st = c?.streamer, p = c?.camera?.position;
    if (dead || job || !p || !st?.collider?.kindAt || !c.heightAt || !garages.tiles.size && !up) return;
    const n = q => q?.length || 0;
    if (owner !== st.collider) {
      if (solid.length) owner.removeExtra(solid);
      solid = []; owner = st.collider; key = '';
      clear = keepClear(scene, owner);
    }
    const night = st.relief?.night?.value ?? 0, next = [Math.round(p.x / 15), Math.round(p.z / 15), garages.rev, garages.on, night > .6, n(st.boulevardTrees), n(c.streetlights?.lamps), n(c.streetPoles?.items), n(c.busStops?.stops), n(c.boards?.items), clear.version].join();
    if (next === key) return;
    key = next; job = draw(p.x, p.z, night); pump();
  }
  const timer = setInterval(tick, 600);
  return { dispose() { dead = true; clearInterval(timer); dropTurn(again); if (solid.length) owner.removeExtra(solid); solid = []; previous = null; for (const [m, l] of up || []) { l.dispose(); m.removeFromParent(); m.dispose(); } delete globalThis.__garages; } };
}
