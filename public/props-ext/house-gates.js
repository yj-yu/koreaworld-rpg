// Street gates of low houses (대문). A one or two storey house showed a wall and a window to the alley but no way in. Each gets a painted
//   steel gate on a wall one can walk up to: two leaves of 0.72 to 0.85 m on a wall without windows, one leaf in the strip between two
//   window bays, or two leaves with brick piers in the garden wall where civic-props.js put one in front of the house (담장, house-walls.js).
//   Above it a thin concrete slab, a small tiled roof or a steel sheet awning, below it a concrete step, up close handles, a letter box,
//   a bell and the blue house number plate (no number on it: none is known for sure).
//   Estimates (추정): which wall has the gate, sizes, colours and their shares. No public data lists them.
//   Kept clear: walls with a shop front, houses with a registered shop, hanok, the last 1.1 m of each wall (gas meters, downpipe,
//   electricity cabinet and flue of alley-life.js) and every window bay. The bays come from the wall faces that facade-relief.js reads.
//   Plinths (굽도리): around the foot of most of these houses runs a cement band 25 cm to 0.95 m high that stands 23 mm off the brick or
//   render, left grey or painted brown, grey, dull green or brick red, redone by the owner every few years. On a slope it goes up in steps.
//   It ends under the lowest window sills. Which houses have one, heights and colours are estimates (추정). One box a piece of wall,
//   nearest FEET boxes only, 12 triangles each; box-surface.js draws the flaked paint, patches, damp and dirt.
//   Drawing: the shared street box pool, +0 draw calls. Leaf patterns are drawn by box-surface.js. 6 to 9 boxes a gate within FAR metres,
//   up to 9 more within NEAR. Nothing here is solid: the wall behind it already is.
import { boxPool } from './box-pool.js';
import { hash, isBldg, pip } from './alley-life.js';
import { wallRuns, wallStyle } from './house-walls.js';
import { FACE, FRAME, LINTEL, SILL, wallClass } from './facade-relief.js';
import { nurseryOf } from './nursery-places.js';
import { dropTurn, nextTurn } from '../lib/build-turn.js';

const FAR = 75, FAR_LOW = 50, NEAR = 24, END = 1.1, GATES = 2600, FEET = 130, MAX = GATES + FEET;
// paint in linear RGB, faded: greens, blues, browns, dark red, grey
const PAINT = [[.05, .115, .075], [.09, .165, .125], [.06, .11, .19], [.11, .17, .23], [.08, .05, .037], [.05, .035, .029], [.135, .036, .03], [.24, .25, .245]];
const CONCRETE = [.36, .35, .325], TILE = [.085, .09, .1], CLAY = [.24, .085, .05], STEEL = [.42, .43, .43], DARK = [.05, .052, .055], PLATE = [.018, .075, .3], WHITE = [.8, .8, .77], POST = [.3, .13, .05];

// Gate places on one house: P footprint, n outward edges. faceAt(x, z): wall face of the edge with this middle, as [F, offset] or null.
//   free(x, z): nothing built there. Returns [x, z, nx, nz, width, leaves] or null.
export function houseGate(P, faceAt, free, seed) {
  const n = P.length >> 1, edges = [];
  let s = 0, drawn = false;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; s += P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1]; }
  const area = Math.abs(s) / 2, sg = s < 0 ? -1 : 1;
  if (area < 24 || area > 260 || hash(seed, 61) > .92) return null;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, x = P[i * 2], z = P[i * 2 + 1], dx = P[j * 2] - x, dz = P[j * 2 + 1] - z, L = Math.hypot(dx, dz);
    if (L < 1) continue;
    const ux = dx / L, uz = dz / L, f = faceAt(x + dx / 2, z + dz / 2);
    if (f) {
      if (f[0][f[1] + 10] >= 5000 || f[0][f[1] + 10] > .8) return null; // a modelled facade or a shop front has its own door
      drawn = true;
    }
    if (L >= 3.3) edges.push([x, z, ux, uz, L, sg * uz, -sg * ux, f]);
  }
  if (!drawn) return null; // not an ordinary wall mesh (hanok, landmark, model)
  let best = null, score = 1;
  for (const [x, z, ux, uz, L, nx, nz, f] of edges) {
    const spots = [];
    if (!f) {
      const two = L > 2 * END + 1.75, w = two ? 1.44 + .26 * hash(seed, 62) : .92, m = (L - w - .2) / 2 - END;
      spots.push([L / 2 + (hash(seed, 63) * 2 - 1) * Math.max(0, m) * .8, w, two ? 2 : 1]);
    } else {
      // between two windows, where the bays of the wall shader meet
      const [F, o] = f, u0 = F[o + 6], du = F[o + 7] - u0, bays = Math.abs(du);
      const fr = FRAME[wallClass(F[o + 17], F[o + 18], F[o + 19], 0, F[o + 20], F[o], F[o + 1], F[o + 4] - F[o + 10])[0]];
      const strip = 2 * fr * L / bays, w = Math.min(.95, strip - .28), back = (F[o + 2] - F[o]) * ux + (F[o + 3] - F[o + 1]) * uz < 0;
      if (w < .76 || bays < 1.5) continue;
      const a = Math.min(u0, u0 + du);
      for (let u = Math.ceil(a + .5); u < a + bays - .5; u++) {
        const t = (u - u0) / du * L, q = back ? L - t : t;
        if (q - w / 2 > END && q + w / 2 < L - END) spots.push([q, w, 1]);
      }
    }
    for (const [t, w, k] of spots) {
      const cx = x + ux * t, cz = z + uz * t;
      let d = 0;
      for (const e of [.4, .8, 1.2, 1.8, 2.6, 3.6, 5]) { if (![-.5, 0, .5].every(q => free(cx + nx * e + ux * w * q, cz + nz * e + uz * w * q))) break; d = e; }
      // a long wall without windows is where a gate is missed most
      const v = d + (!f && d > 1.7 ? 3 : 0) + hash(Math.round(cx * 8), Math.round(cz * 8)) * .4;
      if (d >= 1.2 && v > score) { score = v; best = [cx, cz, nx, nz, w, k]; }
    }
  }
  return best;
}

// Painted cement bands around the foot of a house. H(x, z): height of the ground, top: height of the roof. Returns [x, y, z, yaw, length, height, colour].
const BAND = [[.36, .35, .325], [.36, .35, .325], [.3, .295, .28], [.42, .405, .37], [.15, .152, .15], [.23, .235, .235], [.13, .085, .06], [.2, .13, .09], [.23, .085, .06], [.12, .165, .135]];
export const FOOT_DEPTH = .0457;
export function plinths(P, faceAt, free, H, seed, top) {
  const n = P.length >> 1, out = [], r = q => hash(seed, 90 + q);
  if (r(0) > .8) return out;
  let s = 0;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; s += P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1]; }
  const sg = s < 0 ? -1 : 1, c = BAND[Math.min(BAND.length - 1, Math.floor(r(1) * BAND.length))], tone = .88 + .24 * r(2), col = c.map(v => v * tone);
  const tall = c[0] > .28 ? .25 + .4 * r(3) : .55 + .4 * r(3); // bare cement is lower than paint
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, x = P[i * 2], z = P[i * 2 + 1], dx = P[j * 2] - x, dz = P[j * 2 + 1] - z, L = Math.hypot(dx, dz);
    if (L < .8) continue;
    const ux = dx / L, uz = dz / L, nx = sg * uz, nz = -sg * ux, f = faceAt(x + dx / 2, z + dz / 2);
    let sill = null;
    if (f) {
      const [F, o] = f, floor = (F[o + 5] - F[o + 4]) / (F[o + 9] - F[o + 8]);
      if (F[o + 10] >= 5000 || F[o + 10] > .8 || !(floor > 1.5)) continue; // a modelled facade or a shop front
      const k = wallClass(F[o + 17], F[o + 18], F[o + 19], 0, F[o + 20], F[o], F[o + 1], F[o + 4] - F[o + 10])[0], y0 = F[o + 4] - (F[o + 8] - Math.floor(F[o + 8])) * floor;
      sill = y => { const q = (y - y0) / floor, w = Math.floor(q); return q - w > SILL[k] - .012 && q - w < LINTEL[k] + .02 ? y0 + (w + SILL[k] - .012) * floor : y; };
    }
    const g = t => H(x + ux * t + nx * .25, z + uz * t + nz * .25), rise = Math.abs(g(.1) - g(L - .1));
    const k = Math.max(1, Math.min(6, Math.ceil(L / 7), Math.ceil(L / 1.1)), Math.min(6, Math.ceil(rise / .28), Math.floor(L / .9)));
    for (let q = 0; q < k; q++) {
      const a = q * L / k, b = (q + 1) * L / k, m = (a + b) / 2;
      if (!free(x + ux * m + nx * .6, z + uz * m + nz * .6)) continue; // against the next house
      const h = [g(a + .05), g(m), g(b - .05)], lo = Math.min(...h), hi = Math.max(...h);
      if (hi - lo > .6) continue;
      let y = hi + .1 + tall; // lanes lie about .1 m over the ground
      if (sill) y = sill(y);
      if (y < hi + .24 || y > top - 1.2) continue;
      // a little past the corners, so that the bands of two walls meet
      const e0 = q ? 0 : .021, e1 = q < k - 1 ? 0 : .021, mm = m + (e1 - e0) / 2;
      out.push([x + ux * mm, (lo - .15 + y) / 2, z + uz * mm, Math.atan2(nx, nz), b - a + e0 + e1, y - lo + .15, col]);
    }
  }
  return out;
}

// Gate in a garden wall: the middle of the piece nearest to the middle of the run. pieces: civic items of one run
export function wallGate(run) {
  const p = run.length < 2 ? null : run[run.length >> 1];
  return p && p.s[0] >= 2.1 ? p : null;
}

// Boxes [x along, y up, z out, sx, sy, sz, colour, tilt about x, near only] of a gate of clear width w with k leaves.
//   room: free wall beside the frame, garden: colour of the wall it stands in, smooth: that wall is rendered, so its piers show no bricks
export function gateBoxes(w, k, seed, room = 0, garden = null, smooth = 0) {
  const B = [], h = 1.98, r = q => hash(seed, 70 + q), paint = PAINT[Math.min(PAINT.length - 1, Math.floor(r(0) * PAINT.length))];
  const put = (x, y, z, sx, sy, sz, c, tilt = 0, near = 0) => B.push([x, y, z, sx, sy, sz, c, tilt, near]);
  // leaf thickness selects the pattern in box-surface.js: .052 and .302 ribs, .056 and .306 pressed panels
  const deep = garden ? .3 : .05, thick = deep + (r(1) < .55 ? .002 : .006), z = garden ? 0 : .032, face = z + thick / 2;
  const trim = paint.map(v => v * .72), lw = w / k - .012;
  for (let i = 0; i < k; i++) put((i - (k - 1) / 2) * w / k, .07 + h / 2, z, lw, h, thick, paint);
  const pw = garden ? smooth ? .3 : .31 : .07, fw = w + pw * 2;
  for (const e of [-1, 1]) put(e * (w + pw) / 2, garden ? .95 : h / 2 + .03, garden ? 0 : .045, pw, garden ? 2.5 : h + .16, garden ? pw : .09, garden || trim);
  if (!garden) put(0, h + .11, .045, w, .07, .09, trim);
  put(0, -.06, garden ? .02 : .12, w + .1, .24, garden ? .5 : .26, CONCRETE); // step, mostly in the ground
  const top = garden ? 2.2 : h + .16, roof = r(2), eave = garden || room > .32 ? .3 : .1, out = garden ? .34 : .42 + r(3) * .16;
  if (roof < (garden ? .5 : .42)) {
    const zc = garden ? 0 : out / 2 - .02, sz = garden ? out * 2 : out;
    put(0, top + .05, zc, fw + eave, .1, sz, CONCRETE);
  } else if (roof < (garden ? 1 : .68)) {
    // two tiled slopes, or one against a house
    const c = r(4) < .6 ? TILE : CLAY, a = .5, len = garden ? .5 : out + .06;
    for (const e of garden ? [-1, 1] : [1]) put(0, top + .15, e * (garden ? .2 : len / 2 * Math.cos(a) - .02), fw + eave + .04, .07, len, c, e * a);
    put(0, top + .28, garden ? 0 : .04, fw + eave + .08, .09, .12, c);
    put(0, top + .03, garden ? 0 : .08, fw + eave / 2, .06, garden ? .3 : .18, CONCRETE);
  } else if (roof < .9) {
    const c = r(4) < .5 ? STEEL : trim;
    put(0, top + .14, out / 2 - .01, fw + eave, .022, out + .1, c, .3);
    put(0, top + .03, out, fw + eave, .05, .02, c);
    for (const e of [-1, 1]) put(e * (fw / 2 - .02), top + .02, out / 2, .025, .025, out, trim, .0, 1);
  }
  // the gap between the leaves, handles, lock
  if (k > 1) put(.012, .07 + h / 2, face + .006, .05, h, .012, trim, 0, 1);
  for (const e of k > 1 ? [-1, 1] : [1]) {
    const x = k > 1 ? e * .11 : w / 2 - .1;
    put(x, 1.06, face + .022, .026, .19, .026, STEEL, 0, 1);
  }
  put(k > 1 ? .11 : w / 2 - .1, .86, face + .008, .06, .1, .016, STEEL, 0, 1);
  put(k > 1 ? -w / 4 : -.08, 1.25, face + .006, .26, .05, .012, DARK, 0, 1); // letter slot
  // bell and house number on the pier or on the wall beside the frame
  const side = r(5) < .5 ? -1 : 1, sx = garden ? (w + pw) / 2 : fw / 2 + .17, sz = garden ? .155 : 0;
  if (garden || room > .32) {
    put(side * sx, 1.42, sz + .014, .085, .13, .028, r(6) < .5 ? WHITE : DARK, 0, 1);
    put(side * sx, 1.395, sz + .03, .03, .03, .008, r(6) < .5 ? DARK : STEEL, 0, 1);
    put(side * sx, 1.72, sz + .006, .24, .16, .012, PLATE, 0, 1);
    put(side * sx, 1.69, sz + .013, .15, .035, .004, WHITE, 0, 1);
  } else {
    put(0, h + .11, .096, .22, .062, .012, PLATE, 0, 1);
    put(side * (w + pw) / 2, 1.4, .1, .05, .1, .02, WHITE, 0, 1);
  }
  return B;
}

// The walls of tile tx, tz: faceAt(x, z) gives the lowest wall face of the edge with this middle as [F, offset] or null (F: facade-relief.js),
//   free(x, z) is true outside every building.
// Six layers ask this of the same tile at about the same time (gates, shop backs, parking towers, nurseries, civic fronts, works of art): the
//   last few tiles are kept and read once. Whoever asks while it is being read carries it on.
const READ = new Map(), KEEP = 4;
export function* wallReader(F, coll, tx, tz) {
  const near = [];
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) near.push(coll.byChunk.get(tx + a + ',' + (tz + b)));
  let e = READ.get(F);
  if (!e || e.near.some((l, i) => l !== near[i])) {
    READ.delete(F); READ.set(F, e = { near, job: readWalls(F, near), value: null });
    if (READ.size > KEEP) READ.delete(READ.keys().next().value);
  }
  while (!e.value) { const r = e.job.next(); if (r.done) return e.value = r.value; yield; }
  return e.value;
}
function* readWalls(F, near) {
  const grid = new Map(), faces = new Map();
  for (let o = 0; o < F.length; o += FACE) {
    if (o % (FACE * 2000) === 0) yield;
    const x = Math.round((F[o] + F[o + 2]) * 2), z = Math.round((F[o + 1] + F[o + 3]) * 2), k = x * 8209 + z, old = faces.get(k);
    if (old === undefined || F[o + 4] < F[old + 4]) faces.set(k, o); // the lowest face of an edge
  }
  for (const list of near) {
    for (const q of list || []) {
      if (!isBldg(q)) continue;
      for (let x = Math.floor(q.x0 / 20); x <= Math.floor(q.x1 / 20); x++) for (let z = Math.floor(q.z0 / 20); z <= Math.floor(q.z1 / 20); z++) {
        const k = x * 4099 + z, c = grid.get(k);
        if (c) c.push(q); else grid.set(k, [q]);
      }
    }
    yield;
  }
  const faceAt = (x, z) => {
    const X = Math.round(x * 4), Z = Math.round(z * 4);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const q = faces.get((X + a) * 8209 + Z + b);
      if (q !== undefined && Math.hypot((F[q] + F[q + 2]) / 2 - x, (F[q + 1] + F[q + 3]) / 2 - z) < .2) return [F, q];
    }
    return null;
  };
  const at = (x, z) => grid.get(Math.floor(x / 20) * 4099 + Math.floor(z / 20)) || [];
  return { faceAt, free: (x, z) => !at(x, z).some(q => x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1 && pip(x, z, q.pts)) };
}

export function createHouseGates({ THREE }, scene, relief) {
  const G = () => globalThis.__game, tiles = new Map(), PM = new Float32Array(MAX * 16), PC = new Float32Array(MAX * 3);
  const M = new THREE.Matrix4(), T = new THREE.Matrix4(), S = new THREE.Vector3(), E = new THREE.Euler(0, 0, 0, 'YXZ');
  const stats = scene.userData.houseGates = { gates: 0, boxes: 0, ms: 0, list: [], all: [] };
  const low = new URLSearchParams(globalThis.location?.search).get('lowspec') === '1';
  let pool = null, dead = false, raf = 0, key = '', walls = null, inWalls = [];

  function* compute(tx, tz, F, own) {
    const H = G().heightAt, out = [], feet = out.feet = [], { faceAt, free } = yield* wallReader(F, G().streamer.collider, tx, tz);
    let n = 0;
    for (const b of own) {
      if (++n % 4 === 0) yield;
      if (!isBldg(b) || b.k !== 2 || b.open || b.porch || b.gw || b.ridge || nurseryOf(b)) continue;
      const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, top = b.top - H(cx, cz);
      if (!(top > 2.7 && top < 8.2)) continue;
      const seed = Math.round(cx * 4) * 7919 + Math.round(cz * 4), q = houseGate(b.pts, faceAt, free, seed);
      if (Math.abs(b.x1 - b.x0) < 30 && Math.abs(b.z1 - b.z0) < 30) feet.push(...plinths(b.pts, faceAt, free, H, seed, b.top));
      if (!q) continue;
      const [x, z, nx, nz, w, k] = q, e = w / 2 + .1, ys = [-e, 0, e].map(t => H(x + nz * t + nx * .3, z - nx * t + nz * .3)), y = Math.max(...ys);
      if (!(y - Math.min(...ys) < .3) || b.top - y < 2.55) continue;
      out.push({ x, y, z, yaw: Math.atan2(nx, nz), cx, cz, B: gateBoxes(w, k, seed, k > 1 ? .5 : 0) });
    }
    return out;
  }

  // gates in the garden walls of houses. Walls of apartment blocks and schools look the same, so the building behind decides.
  function gardens(items) {
    const g = G(), H = g.heightAt, out = [];
    for (const run of wallRuns(items)) {
      const p = wallGate(run);
      if (!p) continue;
      const s = Math.sin(p.yaw), c = Math.cos(p.yaw), { kind, col } = wallStyle(run);
      for (const e of [1, -1]) {
        // the wall stands 1.5 m in front of its house
        const hx = p.x - s * e * 2.1, hz = p.z - c * e * 2.1;
        const home = (g.streamer.collider.byChunk.get(Math.floor(hx / 500) + ',' + Math.floor(hz / 500)) || []).find(q => q.k === 2 && isBldg(q) && hx > q.x0 && hx < q.x1 && hz > q.z0 && hz < q.z1 && pip(hx, hz, q.pts));
        if (!home) continue;
        const seed = Math.round(p.x * 4) * 7919 + Math.round(p.z * 4), w = Math.min(1.7, p.s[0] - .66), y = Math.max(...[-.6, 0, .6].map(t => H(p.x + c * t, p.z - s * t)));
        out.push({ x: p.x, y, z: p.z, yaw: p.yaw + (e < 0 ? Math.PI : 0), cx: p.x, cz: p.z, home, B: gateBoxes(w, 2, seed, 0, col, kind & 1) });
        break;
      }
    }
    return out;
  }

  function draw(px, pz) {
    const all = [...inWalls], homes = new Set(inWalls.map(q => Math.round((q.home.x0 + q.home.x1) * 2) + ',' + Math.round((q.home.z0 + q.home.z1) * 2)));
    // a house with a gate in its garden wall needs none on the house
    for (const t of tiles.values()) for (const q of t.list || []) if (!homes.has(Math.round(q.cx * 4) + ',' + Math.round(q.cz * 4))) all.push(q);
    const R = low || G().mobile?.lowSpecActive ? FAR_LOW : FAR, near = [];
    for (const q of all) { const d = Math.hypot(q.x - px, q.z - pz); if (d < R) near.push([d, q]); }
    near.sort((a, b) => a[0] - b[0]);
    let n = 0;
    for (const [d, q] of near) for (const [x, y, z, sx, sy, sz, c, tilt, close] of q.B) {
      if (n >= GATES || close && d > NEAR) continue;
      T.makeRotationFromEuler(E.set(0, q.yaw, 0)).setPosition(q.x, q.y, q.z);
      M.makeRotationX(tilt).scale(S.set(sx, sy, sz)).setPosition(x, y, z).premultiply(T).toArray(PM, n * 16);
      PC.set(c, n * 3); n++;
    }
    const feet = [];
    for (const t of tiles.values()) for (const f of t.list?.feet || []) { const d = Math.hypot(f[0] - px, f[2] - pz) - f[4] / 2; if (d < R) feet.push([d, f]); }
    feet.sort((a, b) => a[0] - b[0]);
    stats.feet = Math.min(FEET, feet.length);
    for (const [, [x, y, z, yaw, l, h, c]] of feet.slice(0, FEET)) {
      M.makeRotationY(yaw).scale(S.set(l, h, FOOT_DEPTH)).setPosition(x, y, z).toArray(PM, n * 16);
      PC.set(c, n * 3); n++;
    }
    stats.gates = near.length; stats.boxes = n; stats.list = near.map(a => a[1]); stats.all = all; // alley-life.js hangs nothing over a gate
    if (n || pool) (pool ||= boxPool(THREE, scene)).set('house-gates', PM, PC, n);
  }

  function pump() {
    raf = 0;
    const g = G(), st = g?.streamer, P = g?.st?.pos;
    if (dead || !P || !st?.collider?.byChunk || !g.heightAt) return;
    const t0 = performance.now(), items = g.civicProps?.items;
    let changed = false;
    if (items && items !== walls) { walls = items; inWalls = gardens(items); changed = true; }
    const X0 = Math.floor((P.x - FAR) / 500), X1 = Math.floor((P.x + FAR) / 500), Z0 = Math.floor((P.z - FAR) / 500), Z1 = Math.floor((P.z + FAR) / 500);
    for (const [k, t] of tiles) if (t.tx < X0 || t.tx > X1 || t.tz < Z0 || t.tz > Z1 || relief.faces(k) !== t.F || st.collider.byChunk.get(k) !== t.own) { tiles.delete(k); changed = true; }
    for (let tx = X0; tx <= X1; tx++) for (let tz = Z0; tz <= Z1; tz++) {
      const k = tx + ',' + tz, F = relief.faces(k), own = st.collider.byChunk.get(k);
      if (F && own && !tiles.has(k)) tiles.set(k, { tx, tz, F, own, job: compute(tx, tz, F, own), list: null });
    }
    work: for (const t of tiles.values()) while (t.job) {
      const r = t.job.next();
      if (r.done) { t.job = null; t.list = r.value; changed = true; }
      if (performance.now() - t0 > 2) { if (t.job) raf = nextTurn(pump); break work; }
    }
    const next = Math.round(P.x / 8) + ',' + Math.round(P.z / 8);
    if (changed || next !== key) { key = next; draw(P.x, P.z); }
    stats.ms = Math.max(stats.ms, performance.now() - t0);
  }
  const timer = setInterval(() => { if (!raf && !dead) raf = nextTurn(pump); }, 500);
  return {
    dispose() {
      dead = true; clearInterval(timer); dropTurn(raf); tiles.clear();
      if (pool) { pool.clear('house-gates'); pool.release(); pool = null; }
      delete scene.userData.houseGates;
    },
  };
}
