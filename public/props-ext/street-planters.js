// Planters and standing signs of the shop fronts on the famous streets (가게 앞 화분과 입간판).
//   The street models (models/heroes/*-street.glb, scripts/gwanghwamun/gen_streets.py lpot) carry a planter as an eight-sided cup with a
//   bright faceted lump, a standing sign as a solid wedge, and the stone planters of Insadong as a plain block with a lump. street-clear.js
//   takes the model apart; here the pieces of each are found, folded away together, and a proper one stands in the same place.
//   Same way as the cafe tables (cafe-terraces.js): the model file keeps its simple ones for clients that do not run this.
//   Placement stays as modelled (an estimate); one that touches a wall moves out, one inside a building or on the guide strip is left out.
//   A sign speaks for the nearest shop of the real list: coffee, lunch or simply open. The words are common ones (estimate), no shop's own print.
//   Winter (lib/tree-season.js bareAt): evergreens stay, the flower bowls hold ornamental cabbage, which Korean streets plant from November.
//   Shapes, sizes, colours and plants are estimates (추정) of common plain ones.
//   Drawing: no draw call of its own, the shared street paint (parked-scooter.js) in one multi-draw page with three versions by distance.
import { rng, shade, shrubby, toGeometry } from '../props/shop-alley-kit.js';
import { shape } from '../props/shop-alley-shapes.js';
import { levels } from '../props/prop-dress.js';
import { sharedPaint } from '../props/parked-scooter.js';
import { bareAt } from '../lib/tree-season.js';
import { soften, wearProp } from '../app-ext/prop-wear.js';
import { byWall, isCafe, NEAR, offStrip } from './cafe-terraces.js';

const { PI, sin, cos, hypot, atan2, floor, max, min, abs } = Math;
const PAINT = [1, 1, 1], SOIL = [.045, .034, .026], DIRT = [.075, .066, .056], BOX = [.05, .076, .026], CONE = [.04, .074, .034];
const STONE = [.3, .29, .265], CHALK = [.62, .6, .54], SLATE = [.022, .026, .024], IRON = [.045, .046, .05];
const lin = c => c.map(v => v ** 2.2);
// charcoal, warm grey, faded terracotta, off white, dark brown
export const POTS = [[.27, .28, .29], [.5, .48, .45], [.52, .37, .3], [.76, .74, .69], [.33, .25, .2]].map(lin);
// sign frames: oak, walnut, black, grey
export const FRAMES = [[.6, .44, .29], [.36, .25, .17], [.14, .14, .14], [.52, .52, .51]].map(lin);
const WORDS = ['커피', '점심', '영업중'];

const leaves = (k, x, y, z, r, h, seed, o = {}) => shrubby(k, x, y, z, r, h, r, [0, 95, 210][k.lv], [0, .098, .066][k.lv] * (o.fine || 1), shade(o.cone ? CONE : BOX, k.lv ? 1.25 : 2.3), seed, { n: [5, 6, 8][k.lv], m: [2, 3, 4][k.lv], cone: o.cone });
// round tub, standing on a dark foot, with a thick rim and the soil a little below it
function tub(k, r, h) {
  const n = [8, 14, 24][k.lv];
  if (!k.lv) { k.lathe(0, 0, 0, [[r * .74, 0], [r, h]], n, PAINT, { caps: '' }); k.lathe(0, h - .01, 0, [[r * .98, 0]], n, SOIL); return; }
  k.lathe(0, 0, 0, [[r * .72, 0], [r * .74, .03], [r * .76, .03], [r * .945, h - .07], [r, h - .07], [r, h]], n, [IRON, DIRT, PAINT, DIRT, PAINT], { caps: '' });
  k.lathe(0, 0, 0, [[r, h], [r * .9, h], [r * .89, h - .045]], n, [PAINT, DIRT], { caps: '' });
  k.lathe(0, h - .045, 0, [[r * .9, 0]], n, SOIL);
}
// square tub, straight sides
function crate(k, w, h, c, foot = .03) {
  const t = .035, y = k.lv ? h - .045 : h - .01;
  if (!k.lv) { k.box(-w, w, 0, h, -w, w, c, 'bt'); k.box(-w, w, y - .01, y, -w, w, SOIL, 'lrbfk'); return; }
  k.box(-w + .03, w - .03, 0, foot, -w + .03, w - .03, IRON, 'bt');
  k.box(-w, w, foot, h, -w, w, c, 'bt');
  for (const s of [-1, 1]) { k.box(s > 0 ? w - t : -w, s > 0 ? w : -w + t, h - .05, h, -w, w, c, 'bfk' + (s > 0 ? 'r' : 'l')); k.box(-w + t, w - t, h - .05, h, s > 0 ? w - t : -w, s > 0 ? w : -w + t, c, 'blr' + (s > 0 ? 'f' : 'k')); }
  k.box(-w + t, w - t, y - .01, y, -w + t, w - t, SOIL, 'lrbfk');
}
// ornamental cabbage: rings of leaves, green outside, white or purple in the heart
function cabbage(k, x, y, z, r, tone, seed) {
  const q = rng(seed), rows = [0, 3, 4][k.lv], heart = tone ? [.21, .035, .13] : [.5, .5, .36], out = [.07, .11, .05];
  if (!k.lv) { k.lathe(x, y, z, [[r, .03], [r * .55, .09], [0, .1]], 6, [shade(out, 1.3), heart], { caps: '' }); return; }
  for (let j = 0; j < rows; j++) {
    const f = j / (rows - 1), R = r * (1 - .72 * f), n = [0, 7, 9][k.lv] - j, c = out.map((v, i) => v + (heart[i] - v) * min(1, f * 1.5));
    for (let i = 0; i < n; i++) {
      const a = (i + j * .5 + q() * .25) / n * PI * 2, w = PI / n * 1.25, lift = .035 + f * .075 + q() * .012, g = shade(c, .75 + q() * .45);
      const P = (d, e, h) => [x + cos(a + d) * e, y + h, z - sin(a + d) * e];
      k.face([P(0, R * .12, .012 + f * .05), P(-w, R * .72, lift * .8), P(-w * .5, R, lift + .012), P(w * .5, R, lift), P(w, R * .72, lift * .8 + .01)], g);
    }
  }
}
// low bedding flowers of the warm season over a leafy cushion
function flowers(k, r, y, seed) {
  leaves(k, 0, y - .05, 0, r, .24, seed);
  const q = rng(seed + 3), tones = [[.5, .06, .1], [.6, .42, .06], [.62, .58, .55], [.3, .08, .36]], c = tones[seed % 4];
  for (let i = 0, n = [5, 20, 34][k.lv]; i < n; i++) {
    const a = i * 2.4 + q(), d = r * .88 * Math.sqrt((i + .5) / n), h = y + .2 - .13 * (d / r) ** 2 + q() * .02, s = k.lv ? .026 + q() * .01 : .05, x = cos(a) * d, z = sin(a) * d;
    k.face([0, 1, 2, 3, 4].map(j => [x + cos(j * 1.257) * s, h + (j & 1) * .008, z - sin(j * 1.257) * s]), shade(c, .7 + q() * .5));
  }
}
/** Planter kinds: 0 clipped ball, 1 dwarf conifer, 2 square tub with a loose shrub, 3 bowl of cabbages or flowers, 4 stone box (1 x 1 m) */
export function planter(k, { kind, bare }) {
  if (kind === 0) { tub(k, .4, .5); leaves(k, 0, .44, 0, .36, .56, 5); }
  else if (kind === 1) { tub(k, .36, .46); leaves(k, 0, .42, 0, .3, .98, 9, { cone: true, fine: 1.15 }); }
  else if (kind === 2) { crate(k, .33, .5, PAINT); leaves(k, -.1, .43, -.06, .25, .5, 21); leaves(k, .13, .43, .1, .2, .33, 33); }
  else if (kind === 3) {
    tub(k, .44, .42);
    if (bare) for (let i = 0; i < 6; i++) { const a = i * PI * .4, r = i < 5 ? .25 : 0; cabbage(k, cos(a) * r, .375, sin(a) * r, .145, i % 2, 40 + i); }
    else flowers(k, .4, .4, 14);
  } else {
    crate(k, .5, .55, STONE, .04);
    if (k.lv) k.box(-.515, .515, .5, .515, -.515, .515, shade(STONE, .8), 'bt');
    for (const [x, z, r, h, s] of [[-.22, -.2, .25, .42, 3], [.2, -.23, .23, .36, 8], [-.2, .22, .22, .33, 15], [.22, .2, .26, .4, 27]]) leaves(k, x, .48, z, r, h, s);
  }
}
/** Folding sign: two leaning boards, frame painted, slate face with chalk words. Faces +z and -z */
export function sign(k, word) {
  const lv = k.lv, w = .27, H = .92, b = .035, lean = .17;
  for (const s of [1, -1]) k.at(0, H / 2 - .012, s * .085, k => {
    const y0 = -H / 2, y1 = H / 2, p0 = y0 + .13;
    if (!lv) { k.box(-w, w, y0 + .05, y1, -.012, .012, PAINT, 'b'); k.plate(-w + b, w - b, p0, y1 - b, .0125, SLATE); }
    else {
      for (const e of [-1, 1]) k.box(e > 0 ? w - b : -w, e > 0 ? w : -w + b, y0, y1, -.013, .013, PAINT);
      for (const [u, v] of [[y1 - b, y1], [p0 - b, p0]]) k.box(-w + b, w - b, u, v, -.013, .013, PAINT, 'lr');
      k.box(-w + b, w - b, p0, y1 - b, -.007, .007, SLATE, 'lrtb');
    }
    const z = lv ? .0085 : .014, line = (y, l, c = CHALK) => k.plate(-l / 2, l / 2, y, y + .012, z, c);
    if (lv) k.text(WORDS[word], 0, .16, z, WORDS[word].length > 2 ? .115 : .155, CHALK, { rn: lv > 1 ? 10 : 6 }); else k.plate(-.13, .13, .18, .28, z, shade(CHALK, .45));
    line(.1, .3, [.5, .36, .12]);
    if (word === 2) { if (lv) k.text('10 22', 0, -.04, z, .07, shade(CHALK, .7), { rn: 6 }); k.plate(-.016, .016, -.01, -.002, z, shade(CHALK, .7)); return; } // hours
    // the lines of the menu, too small to read: name on the left, price on the right
    const r = rng(7 + word * 5 + s);
    if (lv) for (let i = 0; i < 5; i++) { const y = .035 - i * .062, l = .1 + r() * .09; k.plate(-.19, -.19 + l, y - .011, y + .011, z, shade(CHALK, .5)); k.plate(.11, .19, y - .009, y + .009, z, shade(CHALK, .5)); }
  }, { ry: s < 0 ? PI : 0, rx: -lean });
  if (lv) for (const e of [-1, 1]) k.rod([e * (w - .02), .33, .13], [e * (w - .02), .33, -.13], .004, 3, IRON);
}
const made = {};
const geometry = (THREE, key, lv) => made[key + lv] ||= soften(toGeometry(THREE, key[0] === 's' ? shape(sign, lv, +key[1]) : shape(planter, lv, { kind: +key[1], bare: key[2] === 'b' })));

/** The planters and signs in one mesh of a street model. bb: root -> [x0, y0, z0, x1, y1, z1, vertex] in world metres (street-clear.js),
 *  colour(vertex) -> linear rgb. Returns [{ x, y, z, yaw, r, stone, sign, roots, post }], post = the root that says whether it stands on a carriageway */
export function* findPlanters(bb, colour) {
  const cells = new Map(), lumps = [];
  let n = 0;
  for (const [r, b] of bb) {
    if ((++n & 255) === 0) yield;
    const w = b[3] - b[0], h = b[4] - b[1], d = b[5] - b[2], x = (b[0] + b[3]) / 2, z = (b[2] + b[5]) / 2;
    if (max(w, d) > 1.5 || h > 1.05) continue;
    const p = { r, b, x, z, w, h, d }, k = floor(x / 2) + ',' + floor(z / 2);
    if (cells.has(k)) cells.get(k).push(p); else cells.set(k, [p]);
    // the leaf lump: as wide as deep, green
    if (h > .36 && h < .85 && w > .48 && w < 1.3 && abs(w - d) < .4) { const c = colour(b[6]); if (c[1] > c[0] * 1.15 && c[1] > c[2] * 1.6) lumps.push(p); }
  }
  const taken = new Set(), out = [];
  for (const g of lumps) {
    yield;
    if (taken.has(g.r)) continue;
    const near = [];
    for (let i = floor((g.x - 1.9) / 2); i <= floor((g.x + 1.9) / 2); i++) for (let j = floor((g.z - 1.9) / 2); j <= floor((g.z + 1.9) / 2); j++) near.push(...cells.get(i + ',' + j) || []);
    // the flat top of the cup or block inside the lump
    const lid = near.find(p => p.h < .06 && hypot(p.x - g.x, p.z - g.z) < .12 && p.w > .66 && abs(p.w - p.d) < .1 && p.b[1] < g.b[4] && p.b[1] > g.b[1] - .12);
    if (!lid) continue;
    const top = lid.b[4], sides = near.filter(p => p.h > .4 && p.h < .75 && abs(p.b[4] - top) < .05 && p !== g && min(p.w, p.d) < .75 && abs(hypot(p.x - lid.x, p.z - lid.z) - min(.5, lid.w / 2)) < .1);
    if (sides.length < 4) continue;
    const stone = sides.length === 4, roots = [g.r, lid.r, ...sides.map(p => p.r)];
    for (const p of near) if (p !== g && p.w < .33 && p.d < .33 && p.h > .08 && p.h < .24 && p.b[1] > top && p.b[4] < top + .6 && hypot(p.x - lid.x, p.z - lid.z) < .34) roots.push(p.r); // flower
    const s = { x: lid.x, z: lid.z, y: min(...sides.map(p => p.b[1])), r: stone ? .5 : lid.w / 2, stone, yaw: stone ? atan2(sides[0].x - lid.x, sides[0].z - lid.z) : 0, roots, post: lid.r };
    // the wedge stands 1.4 m along the wall: a flat triangle on three upright faces, its square corner on the far side of the street
    const tri = near.filter(p => p.h < .05 && max(p.w, p.d) > .3 && max(p.w, p.d) < .7 && !taken.has(p.r) && abs(hypot(p.x - lid.x, p.z - lid.z) - 1.4) < .2);
    for (const t of tri) {
      const up = near.filter(p => p.h > .9 && p.h < 1.03 && abs(p.b[4] - t.b[4]) < .05 && p.b[0] > t.b[0] - .05 && p.b[3] < t.b[3] + .05 && p.b[2] > t.b[2] - .05 && p.b[5] < t.b[5] + .05);
      if (up.length !== 3) continue;
      up.sort((a, b) => hypot(a.w, a.d) - hypot(b.w, b.d));
      const l = hypot(t.x - lid.x, t.z - lid.z), ux = (t.x - lid.x) / l, uz = (t.z - lid.z) / l, mx = (up[1].x + up[2].x) / 2, mz = (up[1].z + up[2].z) / 2;
      const back = (up[0].x - mx) * -uz + (up[0].z - mz) * ux > 0 ? 1 : -1; // which way across the wall line the corner points
      s.sign = { x: mx + uz * back * .06, z: mz - ux * back * .06, y: min(...up.map(p => p.b[1])), yaw: atan2(uz * back, -ux * back), post: t.r };
      roots.push(t.r, ...up.map(p => p.r));
      break;
    }
    for (const r of roots) taken.add(r);
    out.push(s);
  }
  return out;
}

/** Where one can stand: off the wall and the guide strip, on the pavement. Null inside a building, or out in the open */
export function place(s, r, coll, heightAt) {
  const p = { x: s.x, z: s.z };
  coll?.push?.(p, r);
  if (hypot(p.x - s.x, p.z - s.z) > .9) return null;
  // in a lane without a pavement only right by the wall
  if (!byWall(coll, p.x, p.z, coll?.kindAt?.(p.x, p.z) === 1 ? r + .8 : NEAR)) return null;
  const q = offStrip(coll, p.x, p.z, r); if (!q) return null;
  const walk = coll?.sidewalkAt?.(q[0], q[1]), y = walk > -1e8 ? walk : heightAt(q[0], q[1]);
  // on a slope the low side decides, up to 7 cm, so that nothing hangs in the air
  let low = y;
  if (walk > -1e8) for (const [u, v] of [[r, 0], [-r, 0], [0, r], [0, -r]]) { const h = coll.sidewalkAt(q[0] + u * .75, q[1] + v * .75); if (h > y - .07 && h < low) low = h; }
  return { ...s, x: q[0], z: q[1], y: abs(y - s.y) < .6 ? low - .006 : s.y };
}
const hash = (x, z) => { const s = sin(floor(x * 4) * 12.9898 + floor(z * 4) * 78.233) * 43758.5453; return s - floor(s); };
const EAT = /식당|밥|국수|칼국수|냉면|찌개|국밥|분식|김밥|갈비|고기|삼겹|치킨|족발|보쌈|만두|초밥|스시|라멘|우동|돈까스|돈카츠|파스타|피자|버거|반점|마라|쌀국수|주점|포차|호프|횟집|곱창|닭/;
/** the word on a sign: 0 coffee, 1 lunch, 2 open, by the nearest shop of [[x, z, direction, category, name]..] within 14 m, -1 with none there */
export function wordFor(shops, x, z) {
  if (!shops) return 2;
  let d = 14, name;
  for (const q of shops) { const e = hypot(q[0] - x, q[1] - z); if (e < d) { d = e; name = String(q[4] ?? ''); } }
  return name === undefined ? -1 : isCafe(name) ? 0 : EAT.test(name) ? 1 : 2;
}
/** What to draw for the found ones: [{ key, x, y, z, yaw, s, c, r }]. gone(root) = that piece stood on a carriageway,
 *  posts = [{ x0, z0, x1, z1 }..] of the lamps of the same model: some planters were modelled round one, those step aside along the wall */
export function dress(found, gone, coll, heightAt, shops, posts = [], bare = bareAt()) {
  const out = [];
  for (let f of found) {
    const h = hash(f.x, f.z), post = posts.find(b => hypot((b.x0 + b.x1) / 2 - f.x, (b.z0 + b.z1) / 2 - f.z) < f.r + .15);
    if (post) {
      const a = f.sign ? atan2(f.sign.z - f.z, f.sign.x - f.x) : 0, x = (post.x0 + post.x1) / 2 - cos(a) * (f.r + .3), z = (post.z0 + post.z1) / 2 - sin(a) * (f.r + .3);
      f = { ...f, x, z };
    }
    const at = gone(f.post) ? null : place(f, f.r, coll, heightAt);
    if (at) {
      const kind = f.stone ? 4 : h < .34 ? 0 : h < .52 ? 1 : h < .76 ? 2 : 3;
      out.push({ key: 'p' + kind + (kind === 3 && bare ? 'b' : ''), x: at.x, y: at.y, z: at.z, r: f.r, yaw: f.stone ? f.yaw : kind === 2 && f.sign ? f.sign.yaw : h * 40, s: f.stone ? 1 : max(.86, min(1.12, f.r / .42)), c: POTS[floor(h * 97) % POTS.length], q: h });
    }
    if (!f.sign || gone(f.sign.post)) continue;
    const g = place(f.sign, .3, coll, heightAt), e = hash(f.sign.x + 9, f.sign.z);
    const word = g ? wordFor(shops, g.x, g.z) : -1;
    if (word < 0 || word === 2 && e * 31 % 1 < .5) continue; // no cafe or restaurant near: every other door goes without one
    // half of them stand across the pavement, towards the people walking along it (estimate)
    if (!(at && hypot(g.x - at.x, g.z - at.z) < f.r + .3)) out.push({ key: 's' + word, x: g.x, y: g.y, z: g.z, r: .3, yaw: g.yaw + (e < .5 ? PI / 2 : 0) + (e * 7 % 1 - .5) * .4, s: 1, c: FRAMES[floor(e * 89) % FRAMES.length], q: e });
  }
  return out;
}
/** Is something of the shop fronts in the way of a circle at x, z? boards = [{ x, z }..] of the other standing signs,
 *  fronts = items of shop-fronts.js: t 0 with a negative depth = glass door (.9 m kept free), t 1 = goods, t 3 = delivery bike */
export function blocked(x, z, r, boards, fronts) {
  for (const q of boards || []) if (hypot(q.x - x, q.z - z) < r + .5) return true;
  for (const q of fronts || []) {
    const door = q.t === 0 && q.s?.[2] < 0; if (!door && q.t !== 1 && q.t !== 3) continue;
    const dx = q.x - x, dz = q.z - z; if (dx * dx + dz * dz > 6) continue;
    const u = abs(dx * cos(q.yaw) - dz * sin(q.yaw)), v = -(dx * sin(q.yaw) + dz * cos(q.yaw)), [w, a, b] = door ? [.5, 0, .9] : q.t === 1 ? [.72, 0, .95] : [.4, -.95, .95];
    if (u < w + r && v > a - r && v < b + r) return true;
  }
  return false;
}
/** Draws them for one street model. Returns { room(boards, fronts): make room for the other layers, dispose } */
export function drawPlanters(THREE, scene, list) {
  const mat = sharedPaint(THREE, scene, wearProp), o = new THREE.Object3D(), c = new THREE.Color(), up = [];
  for (const key of new Set(list.map(e => e.key))) {
    const own = list.filter(e => e.key === key), mesh = new THREE.InstancedMesh(geometry(THREE, key, 1), mat, own.length);
    mesh.name = 'street-planters'; mesh.castShadow = mesh.receiveShadow = true;
    own.forEach((e, i) => {
      o.position.set(e.x, e.y, e.z); o.rotation.y = e.yaw; o.scale.setScalar(e.s); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
      mesh.setColorAt(i, c.setRGB(...shade(e.c, .82 + .3 * (e.q * 13 % 1))));
    });
    mesh.computeBoundingSphere(); scene.add(mesh);
    up.push([mesh, levels(scene, mesh, () => geometry(THREE, key, 2), geometry(THREE, key, 0)), own, mesh.instanceMatrix.array.slice()]);
  }
  let seen, seen2;
  return { room(boards, fronts) {
    if (boards === seen && fronts === seen2) return;
    seen = boards; seen2 = fronts;
    for (const [m, , own, full] of up) {
      const a = m.instanceMatrix.array; let turned = false;
      own.forEach((e, i) => {
        const hide = blocked(e.x, e.z, e.r, boards, fronts);
        if (hide === (a[i * 16 + 5] === 0)) return;
        turned = true; for (let j = 0; j < 11; j++) a[i * 16 + j] = hide ? 0 : full[i * 16 + j];
      });
      if (turned) m.instanceMatrix.needsUpdate = true;
    }
  }, dispose() { for (const [m, l] of up) { l.dispose(); m.removeFromParent(); m.dispose(); } } };
}
