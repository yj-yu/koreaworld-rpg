// Works of art before large buildings (건축물 미술작품). A new building with 10,000 m2 of floor or more has to set up a work of art
//   (Culture and Arts Promotion Act, article 12 of its decree: flats, offices, shops, hotels, hospitals and more), so nearly every tower and
//   apartment estate of Seoul has a sculpture on its forecourt, on a granite base with a small plate. The game had none.
//   Who: buildings whose footprint times storeys reaches FLOOR. The duty dates from 1995 and older ones have none: SHARE of them (estimate).
//   An estate shares one between its blocks. Which building has which work is listed publicly, but not used here: place, kind and size are
//   estimates (추정), and the six shapes are common plain ones made for this game, no copy of a real work.
//   Where: on open level ground beside the wall that looks at the street, never on a road or pavement, before a shop front, in a building, by a
//   subway exit, or on a tree, lamp, stop, board or parked car, and never where it would close a way through. Each one is solid.
//   Offices, shops and hotels also keep a public open space with seats (공개공지, Building Act article 43): one or two granite benches with a
//   wooden top stand beside the work where there is room. Their number and place are estimates (추정).
//   Drawing: no draw call of its own, the shared street paint (parked-scooter.js) in one multi-draw page with three versions by distance.
import { rng, shade, shrubby, toGeometry } from '../props/shop-alley-kit.js';
import { shape } from '../props/shop-alley-shapes.js';
import { levels } from '../props/prop-dress.js';
import { sharedPaint } from '../props/parked-scooter.js';
import { soften, wearProp } from '../app-ext/prop-wear.js';
import { keepClear } from '../app-ext/keep-clear.js';
import { hash, isBldg, parkedIn, segGridSteps, swapExtra } from './alley-life.js';
import { wallReader } from './house-gates.js';
import { beforeShop, keepsWay, seedOf, shopStrips, warm } from './parking-towers.js';
import { dropTurn, nextTurn } from '../lib/build-turn.js';

export const FLOOR = 10000, SHARE = .7, KINDS = 6, APART = 90;
const { PI, sin, cos, hypot, abs, min, max, floor, atan2 } = Math;
const PAINT = [1, 1, 1], STEEL = [.6, .61, .62], BRONZE = [.3, .17, .085], BRONZE2 = [.35, .205, .105], STONE = [.34, .325, .3], PALE = [.5, .48, .45], DARK = [.05, .05, .052], SOIL = [.045, .034, .026], BOX = [.05, .076, .026];
const TONES = [[.5, .035, .025], [.62, .3, .02], [.03, .12, .3], [.6, .6, .57], [.42, .06, .02]]; // painted steel: red, yellow, blue, white, orange red

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], unit = v => { const l = hypot(...v) || 1; return v.map(c => c / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** A smooth skin over a grid of points: at(i, j) for i round (closed) and j along, outside to the right of j as i grows */
function skin(k, at, n, m, col, lids = '01') {
  const P = [];
  for (let j = 0; j <= m; j++) P.push([...Array(n)].map((_, i) => at(i / n, j / m)));
  const N = (i, j) => {
    const a = P[j][(i + 1) % n], b = P[j][(i + n - 1) % n], c = P[min(m, j + 1)][i % n], d = P[max(0, j - 1)][i % n], v = cross(sub(a, b), sub(c, d));
    return hypot(...v) < 1e-9 ? [0, j ? 1 : -1, 0] : unit(v);
  };
  const Q = P.map((_, j) => [...Array(n)].map((_, i) => N(i, j)));
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const e = (i + 1) % n; k.face([P[j][i], P[j][e], P[j + 1][e], P[j + 1][i]], col, [Q[j][i], Q[j][e], Q[j + 1][e], Q[j + 1][i]]); }
  if (lids.includes('0')) k.face([...P[0]].reverse(), col);
  if (lids.includes('1')) k.face(P[m], col);
}
/** A ball, or a boulder: rx, ry, rz half sizes, rough = how uneven */
function ball(k, x, y, z, rx, ry, rz, c, rough = 0, seed = 1) {
  const n = [7, 14, 24][k.lv], m = [4, 8, 14][k.lv], r = rng(seed), a = r() * 6, b = r() * 6, d = r() * 6;
  skin(k, (u, v) => {
    const t = u * PI * 2, w = v * PI, q = 1 + rough * (.5 * sin(t * 2 + a + w * 2) + .3 * sin(t * 3 + b - w * 3) + .2 * cos(w * 4 + d + t)), s = max(.001, sin(w)) * q;
    return [x + cos(t) * s * rx, y - cos(w) * ry * (1 + (q - 1) * .4), z - sin(t) * s * rz];
  }, n, m, c, '');
}
/** A round bar along a curve: path(t) -> point, thick(t) -> radius */
function bar(k, path, thick, n, m, c) {
  skin(k, (u, v) => {
    const p = path(v), d = unit(sub(path(min(1, v + .01)), path(max(0, v - .01)))), a = unit(cross(d, abs(d[2]) > .9 ? [1, 0, 0] : [0, 0, 1])), b = cross(d, a), t = u * PI * 2, r = thick(v);
    return p.map((q, i) => q + (a[i] * cos(t) + b[i] * sin(t)) * r);
  }, n, m, c);
}

// The granite base with its plate, w wide and h high; or a low bed of clipped box round it
function base(k, w, h) {
  if (k.lv > 1) { k.box(-w / 2 - .06, w / 2 + .06, -.35, .05, -w / 2 - .06, w / 2 + .06, shade(STONE, .8), 'b'); k.box(-w / 2, w / 2, .05, h - .03, -w / 2, w / 2, STONE, 'bt'); k.box(-w / 2 + .02, w / 2 - .02, h - .03, h, -w / 2 + .02, w / 2 - .02, shade(STONE, 1.12), 'b'); }
  else k.box(-w / 2, w / 2, -.35, h, -w / 2, w / 2, STONE, 'b');
  if (k.lv) { const z = w / 2 + .012; k.box(-.2, .2, h / 2 - .1, h / 2 + .12, w / 2 - .01, z, [.2, .2, .2], 'bk'); if (k.lv > 1) { k.plate(-.16, .02, h / 2 + .055, h / 2 + .085, z + .002, PALE); for (let i = 0; i < 3; i++) k.plate(-.16, .15 - i * .05, h / 2 + .015 - i * .035, h / 2 + .027 - i * .035, z + .002, shade(PALE, .7)); } }
}
function bed(k, w, seed) {
  const h = .36, t = .16, a = w / 2;
  for (const s of [-1, 1]) { k.box(s > 0 ? a - t : -a, s > 0 ? a : -a + t, -.35, h, -a, a, STONE, 'b'); k.box(-a + t, a - t, -.35, h, s > 0 ? a - t : -a, s > 0 ? a : -a + t, STONE, 'blr'); }
  k.box(-a + t, a - t, h - .08, h - .06, -a + t, a - t, SOIL, 'lrbfk');
  if (!k.lv) return;
  // Shared canopy at the corners. Stagger the centres and crown heights
  // so that neither the soil nor the rim cuts a ruler-straight hedge.
  const r = rng(seed), n = 5, e = a - t - .265;
  for (let i = 0; i < n * 4; i++) {
    const u = (i % n / n * 2 - 1) * e, v = e + .035 * (r() - .5);
    const side = i / n | 0, x = [u, v, -u, -v][side], z = [-v, u, v, -u][side];
    shrubby(k, x, h - .08, z, .321, .4 + r() * .083, .321, k.lv > 1 ? 74 : 24,
      k.lv > 1 ? .064 : .091, shade(BOX, 1.85 + .64 * r()), seed + i, { n: k.lv > 1 ? 6 : 5, m: k.lv > 1 ? 3 : 2, clipped: true });
  }
}

const WOOD = [[.2, .115, .06], [.23, .135, .072], [.18, .1, .052]];
// granite block with a slatted top; along x, seen from both sides
function bench(k) {
  const [l, d, h] = SEAT, a = l / 2, b = d / 2;
  if (!k.lv) { k.box(-a, a, -.15, h, -b, b, STONE, 'bt'); k.box(-a + .3, a - .3, h - .01, h, -b, b, WOOD[0], 'lrbfk'); return; }
  k.box(-a + .05, a - .05, -.15, .07, -b + .06, b - .06, DARK, 'bt'); // set back at the foot
  k.box(-a, a, .07, h - .05, -b, b, STONE, 't');
  for (const e of [-1, 1]) k.box(e > 0 ? a - .3 : -a, e > 0 ? a : -a + .3, h - .05, h, -b, b, shade(STONE, 1.12), 'b');
  k.box(-a + .3, a - .3, h - .05, h - .045, -b + .02, b - .02, DARK, 'lrbfk');
  const n = k.lv > 1 ? 6 : 3, w = (d - .02) / n;
  for (let i = 0; i < n; i++) k.box(-a + .305, a - .305, h - .045, h, -b + .01 + i * w, -b + .01 + (i + 1) * w - .008, WOOD[i % 3], 'blr');
}
// outline of a standing figure in a long coat, foot to neck: [height, half width]
const BODY = [[0, .84], [.3, .72], [.55, .7], [.78, .98], [.9, .84], [.97, .36], [1, .24]];
function along(T, v) {
  const i = max(1, T.findIndex(p => p[0] >= v)), [a, b] = T[i - 1], [c, d] = T[i], t = (v - a) / (c - a);
  return b + (d - b) * t * t * (3 - 2 * t);
}
/** The six works: 0 open ring of steel, 1 stacked boulders, 2 twisted painted column, 3 steel balls, 4 bronze family, 5 pierced granite disc.
 *  Front toward +z. */
export const BENCH = 6, SEAT = [2.4, .56, .45]; // length, depth, height
export const SIZE = [[3, 3.6], [1.7, 2.7], [3, 4.1], [1.9, 3.1], [1.9, 2.7], [3, 3]]; // width of the base, height
export function work(k, { kind, part }) {
  const lv = k.lv, n = [6, 10, 16][lv], m = [12, 26, 48][lv], low = part !== 1, top = part !== 0; // the base, the piece on it: made in two steps
  if (kind === BENCH) { if (low) bench(k); return; }
  if (kind === 0) {
    if (low) { bed(k, 3, 11); base(k, .9, .62); }
    if (!top) return;
    const arc = t => {
      const a = -PI * .4 + t * PI * 1.72;
      return [cos(a) * 1.32, 2.02 + sin(a) * 1.32, (t - .5) * .7];
    };
    k.at(0, 0, 0, k => {
      bar(k, arc, t => .05 + .15 * sin(PI * min(1, t * 1.02)) ** .8, n, m - 2, STEEL);
      // Pin both open ends into the stone. Start inside the plinth and
      // overlap the end caps so that the joints stay closed at every LOD.
      for (const end of [0, 1]) {
        const [x,y,z] = arc(end), a = x * .46, b = z * .46;
        const pin = t => [a + (x-a)*t, .59 + (y-.59)*t, b + (z-b)*t];
        bar(k, pin, () => .037, [4, 6, 8][lv], 1, STEEL);
        if (lv === 2) k.box(a-.072,a+.072,.619,.642,b-.072,b+.072,BRONZE,'b');
      }
    }, { ry: .35 });
  } else if (kind === 1) {
    if (low) { base(k, 1.7, .3); }
    if (!top) return;
    ball(k, 0, .85, 0, .72, .58, .6, STONE, .13, 3); ball(k, .1, 1.72, .02, .52, .36, .46, shade(DARK, 2.2), .1, 8); ball(k, -.06, 2.33, 0, .33, .34, .3, PALE, .1, 14);
  } else if (kind === 2) {
    if (low) { bed(k, 3, 23); base(k, .8, .5); }
    if (!top) return;
    const s = [4, 4, 4][lv], h = 3.55, step = [6, 14, 30][lv];
    for (const f of [0, 1]) { // two flat blades that turn round each other
      const P = (i, t) => { const a = t * PI * .95 + f * PI + .4, w = .1 + .2 * sin(PI * (t * .8 + .1)), o = .17 + .1 * sin(PI * t), x = [-.055, .055, .055, -.055][i], z = [-w, -w, w, w][i]; return [cos(a) * (o + x) - sin(a) * z, .5 + t * h * (f ? .86 : 1), sin(a) * (o + x) + cos(a) * z]; };
      for (let j = 0; j < step; j++) for (let i = 0; i < s; i++) { const e = (i + 1) % s; k.face([P(i, j / step), P(i, (j + 1) / step), P(e, (j + 1) / step), P(e, j / step)], PAINT); }
      k.face([3, 2, 1, 0].map(i => P(i, 1)), PAINT);
    }
  } else if (kind === 3) {
    if (low) { base(k, 1.9, .28); }
    if (!top) return;
    for (const [x, y, z, r] of [[-.3, .82, -.1, .56], [.42, .64, .22, .37], [.02, 1.63, -.02, .4], [.16, 2.18, .06, .26], [.02, 2.6, 0, .18], [-.5, .47, .52, .2]]) ball(k, x, y, z, r, r, r, STEEL);
  } else if (kind === 4) {
    if (low) { base(k, 1.9, .42); }
    if (!top) return;
    // two grown ones that lean together, one small in between
    for (const [x, z, h, w, lean] of [[-.38, 0, 1.85, .3, .2], [.4, -.05, 1.68, .28, -.2], [.05, .36, 1.02, .19, 0]]) {
      const c = w > .29 ? BRONZE : BRONZE2, X = t => x + lean * t * t;
      skin(k, (u, v) => { const a = u * PI * 2, r = w * along(BODY, v); return [X(v) + cos(a) * r, .42 + v * h * .82, z - sin(a) * r * .6]; }, n, [4, 9, 16][lv], c);
      ball(k, X(1) + lean * .16, .42 + h * .82 + w * .5, z, w * .4, w * .52, w * .42, c);
    }
  } else {
    if (low) { bed(k, 3, 37); base(k, 1.1, .5); }
    if (!top) return;
    // a disc of pale granite with a round hole off its middle
    const e = [14, 26, 44][lv], R = 1.22, d = .23, o = (i, r, z, x = 0, y = 0) => { const a = i / e * PI * 2; return [x + cos(a) * r, 1.64 + y + sin(a) * r, z]; }, nr = (i, s) => { const a = i / e * PI * 2; return [cos(a) * s, sin(a) * s, 0]; };
    k.at(0, 0, 0, k => {
      for (let i = 0; i < e; i++) {
        const a = [i, R, d], b = [i + 1, R, d], hx = .24, hy = .2, r = .5;
        k.face([o(...a), o(i, r, d, hx, hy), o(i + 1, r, d, hx, hy), o(...b)].reverse(), PALE);
        k.face([o(i, R, -d), o(i, r, -d, hx, hy), o(i + 1, r, -d, hx, hy), o(i + 1, R, -d)], PALE);
        k.face([o(i, R, d), o(i, R, -d), o(i + 1, R, -d), o(i + 1, R, d)], shade(PALE, .85), [nr(i, 1), nr(i, 1), nr(i + 1, 1), nr(i + 1, 1)]);
        k.face([o(i, r, d, hx, hy), o(i + 1, r, d, hx, hy), o(i + 1, r, -d, hx, hy), o(i, r, -d, hx, hy)], shade(PALE, .8), [nr(i, -1), nr(i + 1, -1), nr(i + 1, -1), nr(i, -1)]);
      }
    }, { ry: .3 });
  }
}
const made = {};
export const artGeometry = (THREE, kind, lv) => made[kind + '-' + lv] ||= polish(soften(toGeometry(THREE, shape(work, lv, { kind }))));
// The same in steps of a few ms, so that no frame waits for a new shape
const making = {}, rest = () => new Promise(r => setTimeout(r, 20));
export const artLater = (THREE, kind, lv) => making[kind + '-' + lv] ||= (async () => {
  await rest(); const a = shape(work, lv, { kind, part: 0 });
  await rest(); const b = shape(work, lv, { kind, part: 1 });
  await rest(); const g = soften(toGeometry(THREE, [a, b]));
  await rest(); return made[kind + '-' + lv] ||= polish(g);
})();
// Polished metal: normals of a quarter length (parked-scooter.js sharedPaint)
function polish(g) {
  const c = g.attributes.color.array, n = g.attributes.normal.array;
  // Shared street paint uses half normals. Restore unit length on
  // foliage only so green painted props don't acquire leaves.
  for (let i = 0; i < c.length; i += 3) {
    const leaf = c[i+1] > c[i]*1.1 && c[i+1] > c[i+2]*2;
    const scale = leaf ? 2 : [STEEL, BRONZE, BRONZE2].some(m => m.every((v, j) => abs(v - c[i + j]) < 1e-3)) ? .5 : 1;
    for (let j = 0; j < 3; j++) n[i + j] *= scale;
  }
  return g;
}

/** Floor space of a building of height h: footprint times storeys (estimate: 2.9 m a storey for flats, 3.9 m for others) */
export function floors(b, h) {
  const P = b.pts, n = P.length >> 1;
  let s = 0;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; s += P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1]; }
  return abs(s) / 2 * max(1, floor(h / (b.k === 1 ? 2.9 : 3.9)));
}
export const wanted = b => hash(seedOf(b), 41) < SHARE;
/** The place before building b, or null: { x, z, nx, nz (away from the wall), kind, id }.
 *  open(x, z): ground where a thing may stand. road(x, z, pad): class of the road there, 9 off the roads */
export function* artSpot(b, open, road, seed) {
  const P = b.pts, n = P.length >> 1, kind = floor(hash(seed, 42) * KINDS), r = SIZE[kind][0] / 2 + .75;
  let s = 0, best = null;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; s += P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1]; }
  const sg = s < 0 ? -1 : 1;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, x = P[i * 2], z = P[i * 2 + 1], dx = P[j * 2] - x, dz = P[j * 2 + 1] - z, L = hypot(dx, dz);
    if (L < 7) continue;
    const ux = dx / L, uz = dz / L, nx = sg * uz, nz = -sg * ux;
    for (const t of [.2, .8, .35, .65]) {
      yield;
      // the street this wall looks at
      let far = 0, cls = 9;
      for (let e = 3; e < 34 && !far; e += 1.5) { const c = road(x + ux * L * t + nx * e, z + uz * L * t + nz * e, 0); if (c < 7) { far = e; cls = c; } }
      if (!far) continue;
      for (let e = r + .6; e < min(far - r, 13); e += 1.2) {
        const X = x + ux * L * t + nx * e, Z = z + uz * L * t + nz * e, score = cls * 5 + abs(e - 5) + (t > .3 && t < .7 ? 3 : 0) + hash(seed + i, 43) * 2; // beside the way to the door, not in it
        if (best && score >= best.score) continue;
        yield;
        let ok = open(X, Z);
        for (let q = 0; ok && q < 12; q++) for (const R of [r, r * .55]) ok &&= open(X + cos(q * PI / 6) * R, Z + sin(q * PI / 6) * R);
        if (ok) best = { x: X, z: Z, nx, nz, kind, id: seed, score };
      }
    }
  }
  return best;
}

// a solid box for the collider: half length a across the front n, half depth c along it
function slab(x, z, nx, nz, a, c, top) {
  const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [x + nz * u * a + nx * v * c, z - nx * u * a + nz * v * c]), xs = P.map(p => p[0]), zs = P.map(p => p[1]);
  return { pts: new Float32Array(P.flat()), x0: min(...xs), x1: max(...xs), z0: min(...zs), z1: max(...zs), top, art: 1 };
}
const FAR = 240, WAIT = 4000;
export function createBuildingArt({ THREE }, scene, relief) {
  const G = () => globalThis.__game, tiles = new Map(), o = new THREE.Object3D(), col = new THREE.Color(), mat = sharedPaint(THREE, scene, wearProp);
  const stats = scene.userData.buildingArt = { list: [], ms: 0 };
  const rows = []; // one mesh a kind, made when first needed
  let key = '', owner = null, solid = [], again = 0, dead = false, waiting = false, clear = null, clearOf = null;

  function* compute(t) {
    const { tx, tz, F, own, parked } = t, g = G(), st = g.streamer, H = g.heightAt, coll = st.collider, out = [], strips = [];
    const { free } = yield* wallReader(F, coll, tx, tz), road = yield* segGridSteps((a, b) => st.roadsOfChunk(a, b), tx, tz, [tx * 500 - 40, tz * 500 - 40, tx * 500 + 540, tz * 500 + 540]);
    for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { yield; strips.push(...shopStrips(coll.byChunk.get(tx + a + ',' + (tz + b)) || [])); }
    for (const b of own) {
      yield;
      if (!isBldg(b) || b.ridge) continue;
      const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, h = b.top - H(cx, cz);
      if (h < 15 || floors(b, h) < FLOOR || !wanted(b)) continue;
      yield* warm(coll, b);
      const R = max(b.x1 - b.x0, b.z1 - b.z0) / 2 + 20, near = strips.filter(q => hypot(q[0] - cx, q[1] - cz) < R + q[4]), cars = parked.filter(q => abs(q[0] - cx) < R && abs(q[1] - cz) < R);
      const open = (x, z) => free(x, z) && road(x, z, .6) > 8 && !beforeShop(near, x, z) && coll.kindAt(x, z) === 0 && g.coverAt?.(x, z) !== 3 && !cars.some(q => hypot(q[0] - x, q[1] - z) < 2.6);
      const q = yield* artSpot(b, open, road, seedOf(b));
      if (!q || out.some(p => hypot(p.x - q.x, p.z - q.z) < APART)) continue;
      const w = SIZE[q.kind][0] / 2, ys = [[-w, -w], [w, -w], [w, w], [-w, w], [0, 0]].map(([a, c]) => H(q.x + a, q.z + c)), y = max(...ys);
      if (y - min(...ys) > .3 || !(yield* keepsWay({ x: q.x, z: q.z, ux: q.nz, uz: -q.nx, nx: q.nx, nz: q.nz, w: w * 2, d: w * 2 }, free))) continue;
      q.y = y - .02; q.seats = [];
      if (b.k !== 1) for (const e of [-1, 1]) {
        yield;
        const g = e * (w + 1 + SEAT[0] / 2), X = q.x + q.nz * g, Z = q.z - q.nx * g, a = SEAT[0] / 2 + .3, P = [[-a, -.6], [0, -.6], [a, -.6], [-a, .6], [0, .6], [a, .6]].map(([u, v]) => [X + q.nz * u + q.nx * v, Z - q.nx * u + q.nz * v]), hs = P.map(p => H(...p));
        if (P.every(p => open(...p)) && max(...hs) - min(...hs) < .1) q.seats.push({ x: X, y: min(...hs), z: Z, solid: slab(X, Z, q.nx, q.nz, SEAT[0] / 2, SEAT[1] / 2, max(...hs) + SEAT[2]) });
      }
      q.solid = slab(q.x, q.z, q.nx, q.nz, w, w, y + SIZE[q.kind][1]);
      out.push(q);
    }
    return out;
  }
  // What came later than the walls. Asked once, before it is first shown, so none vanishes in front of the player
  function blocked(q, g) {
    const coll = g.streamer.collider, r = SIZE[q.kind][0] / 2;
    if (clearOf !== coll) { clear = keepClear(scene, coll); clearOf = coll; }
    if (clear.stairs(q.x, q.z, r + 2)) return true;
    const met = (x, z, r) => things.some(([list, m]) => (list || []).some(p => hypot(p.x - x, p.z - z) < r + m));
    const things = [[g.streamer.boulevardTrees, 1.1], [g.streetlights?.lamps, .5], [g.streetPoles?.items, .5], [g.busStops?.stops, 4], [g.boards?.items, .6], [g.boards?.life?.items, .4], [g.alleyPots?.items, .7], [scene.userData.parkingTowers?.list, 9]];
    if (met(q.x, q.z, r)) return true;
    q.seats = q.seats.filter(s => !met(s.x, s.z, 1.1) && !clear.stairs(s.x, s.z, 2) && ![-1.1, 0, 1.1].some(e => coll.hits?.({ x: s.x + q.nz * e, z: s.z - q.nx * e }, .35)));
    for (let i = 0; i < 9; i++) { const a = i * PI / 4, e = i < 8 ? r : 0; if (coll.hits?.({ x: q.x + cos(a) * e, z: q.z + sin(a) * e }, .3)) return true; }
    return false;
  }
  function row(kind) {
    if (rows[kind]) return rows[kind];
    const mesh = new THREE.InstancedMesh(artGeometry(THREE, kind, 1), mat, 24);
    mesh.name = 'building-art'; mesh.count = 0; mesh.castShadow = mesh.receiveShadow = true;
    mesh.setColorAt(0, col.setRGB(1, 1, 1));
    scene.add(mesh);
    return rows[kind] = { mesh, lv: levels(scene, mesh, () => artLater(THREE, kind, 2), artGeometry(THREE, kind, 0)) };
  }
  function draw(px, pz) {
    const g = G(), shown = [];
    waiting = false;
    const all = [...tiles.values()].flatMap(t => t.list).map(q => [hypot(q.x - px, q.z - pz), q]).sort((a, b) => b[1].on - a[1].on || a[0] - b[0]);
    for (const [d, q] of all) {
      if (d > FAR) { q.on = !!q.on && d < FAR + 40; q.at = 0; if (!q.on) continue; }
      if (!q.on && performance.now() - (q.at ||= performance.now()) < WAIT) { waiting = true; continue; }
      if (!q.on && (q.off ??= blocked(q, g))) continue;
      const missing = [q.kind, BENCH].find(k => !made[k + '-0'] || !made[k + '-1']);
      if (missing !== undefined) { waiting = true; artLater(THREE, missing, 1).then(() => artLater(THREE, missing, 0)); continue; }
      if (shown.some(p => hypot(p.x - q.x, p.z - q.z) < APART)) continue; // an estate over two tiles
      q.on = true; shown.push(q);
    }
    for (let k = 0; k <= BENCH; k++) {
      const own = (k === BENCH ? shown.flatMap(q => q.seats.map(s => ({ ...s, nx: q.nx, nz: q.nz, id: 0 }))) : shown.filter(q => q.kind === k)).slice(0, 24);
      if (!own.length && !rows[k]) continue;
      const { mesh } = row(k);
      own.forEach((q, i) => {
        o.position.set(q.x, q.y, q.z); o.rotation.y = atan2(q.nx, q.nz); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
        mesh.setColorAt(i, col.setRGB(...TONES[floor(hash(q.id, 44) * TONES.length)]));
      });
      mesh.count = own.length; mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
      if (own.length) mesh.computeBoundingSphere();
    }
    if (owner !== g.streamer.collider) { owner?.removeExtra(solid); solid = []; owner = g.streamer.collider; }
    const now = shown.flatMap(q => [q.solid, ...q.seats.map(s => s.solid)]);
    swapExtra(owner, solid, now); solid = now; stats.list = shown;
  }
  // At most 1 ms at a time
  function pump() {
    again = 0;
    const g = G(), st = g?.streamer, P = g?.camera?.position;
    if (dead || !P || !st?.collider?.byChunk || !st.roadsOfChunk || !g.heightAt) return;
    const t0 = performance.now(), at = v => floor(v / 500);
    let changed = false;
    for (const [k, t] of tiles) if (relief.faces(k) !== t.F || st.collider.byChunk.get(k) !== t.own || abs(at(P.x) - t.tx) > 1 || abs(at(P.z) - t.tz) > 1) { tiles.delete(k); changed = true; }
    for (let tx = at(P.x - FAR); tx <= at(P.x + FAR); tx++) for (let tz = at(P.z - FAR); tz <= at(P.z + FAR); tz++) {
      const k = tx + ',' + tz, F = relief.faces(k), own = st.collider.byChunk.get(k);
      if (!F || !own || tiles.has(k)) continue;
      const t = { tx, tz, F, own, job: null, list: [] };
      tiles.set(k, t);
      parkedIn(tx, tz).then(parked => { if (tiles.get(k) === t) { t.parked = parked; t.job = compute(t); } });
    }
    work: for (const t of tiles.values()) while (t.job) {
      const r = t.job.next();
      if (r.done) { t.job = null; t.list = r.value; changed = true; }
      if (performance.now() - t0 > 1) { if (t.job) again = nextTurn(pump); break work; }
    }
    const next = Math.round(P.x / 16) + ',' + Math.round(P.z / 16);
    if (changed || waiting || next !== key) { key = next; draw(P.x, P.z); }
    stats.ms = max(stats.ms, performance.now() - t0);
  }
  const timer = setInterval(() => { if (!again) pump(); }, 900);
  return { dispose() { dead = true; clearInterval(timer); dropTurn(again); tiles.clear(); owner?.removeExtra(solid); for (const r of rows) if (r) { r.lv.dispose(); r.mesh.removeFromParent(); r.mesh.dispose(); } delete scene.userData.buildingArt; } };
}
