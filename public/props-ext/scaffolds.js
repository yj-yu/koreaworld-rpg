// Scaffolding with dust nets on ordinary buildings under repair (외벽 보수 비계와 분진망): two rows of galvanised tubes before one or two
//   street walls, a board platform each lift, strips of faded blue, green or grey net tied to the outer row, slack between the ties, a strip
//   missing or hanging lower here and there. At the foot either a fence of white sheet panels (EGI) with a steel door, or open legs with
//   yellow and black foam, a guard rail, a protective canopy over the way past and bags of rubble.
//   Who: plain houses, small offices and other buildings (kinds 0, 2, 3) of 3 to 6 storeys without a registered shop, SHARE of them by a hash of
//   the place. With the walls that have no room for it this leaves about one building in 300 to 400 of all (counted in Mangwon, Sillim and Yeonnam). Never on modelled facades,
//   landmarks, tiled roofs and hanok, villas that stand on pillars over their parking, near station entrances.
//   Where: the longest free stretch of a wall that looks at a street. Free means: no carriageway, building, pole, tree, sign, garden wall,
//   door slab, villa stair door or other solid thing from the wall to REACH.
//   Estimates (추정): which building, the share, colours of the nets, which foot, number of missing strips. No public data of repair works is used.
//   Usual sizes: tube 48.6 mm, bays up to 1.85 m, lifts up to 2 m, rail at half height and at the top of each platform.
//   Drawing: the shared street box pool, +0 draw calls, nothing drawn for the net but boxes of the cloth in box-surface.js (16.2 mm thick, hung
//   upside down: no rust). About 130 boxes on a wall of 12 m close by, 90 from NEAR and 40 from MID metres on, at most MAX, nearest building first.
//   Solid: one box a stretch, from the wall to the outer row.
import { boxPool } from './box-pool.js';
import { hash, isBldg, pip, swapExtra } from './alley-life.js';
import { BAY as BAYS, FACE } from './facade-relief.js';
import { clearOf, shopStuff } from './shop-ac.js';
import { wallSigns } from './wall-signs.js';
import { dropTurn, nextTurn } from '../lib/build-turn.js';

export const SHARE = 1 / 8, REACH = 1.12, INNER = .3, OUTER = .9, BAY = 1.8, LIFT = 1.9, LOW = 8.2, HIGH = 21.5;
const FAR = 230, FAR_LOW = 110, NEAR = 45, MID = 110, HOLD = 90, SETTLE = 15000, MAX = 250, KEY = 'scaffolds', TUBE = .0486, CLOTH = .0162, STEP = .3, LEAST = 5.2, MOST = 16.5;
// linear RGB
const ZINC = [.36, .37, .375], BOARD = [.3, .235, .15], STEEL = [.33, .34, .34], ROPE = [.5, .48, .4], WHITE = [.58, .59, .58], DOOR = [.42, .44, .45], FOAM = [.72, .47, .02];
export const NETS = [[.12, .21, .32], [.12, .235, .37], [.17, .28, .37], [.115, .215, .16], [.17, .27, .21], [.34, .355, .35], [.45, .455, .44]];
const OVER = new Set(['building-glass-canopy', 'commercial-awning', 'seoul-convenience-front']);
const BAGS = [[.55, .55, .5], [.5, .49, .42], [.4, .39, .33]], STRIPE = [[.03, .13, .33], [.04, .22, .13], [.42, .2, .03]];

// Does the hash pick this building? b: collider building, h: its height
export const picked = (b, h, seed) => isBldg(b) && (b.k === 0 || b.k === 2 || b.k === 3) && !b.gw && !b.ridge && !b.pil && !b.porch && !b.glassLobby && h >= LOW && h <= HIGH && hash(seed, 211) < SHARE;
export const seedOf = b => Math.round((b.x0 + b.x1) * 2) * 7919 + Math.round((b.z0 + b.z1) * 2);

/**
 * Stretches of the walls of footprint P that can carry a scaffold, best first, at most two on different walls: [x, z (middle, on the wall), nx, nz, length].
 * wall(x, z): is the edge with this middle a plain drawn wall? ok(x, z, nx, nz): is the ground from this point of the wall outward free?
 * street(x, z, nx, nz): does the wall look at a street there?
 */
export function stretches(P, seed, wall, ok, street) {
  const n = P.length >> 1, out = [];
  let s = 0;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; s += P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1]; }
  const sg = s < 0 ? -1 : 1;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, x = P[i * 2], z = P[i * 2 + 1], dx = P[j * 2] - x, dz = P[j * 2 + 1] - z, L = Math.hypot(dx, dz);
    if (L < LEAST) continue;
    const ux = dx / L, uz = dz / L, nx = sg * uz, nz = -sg * ux;
    if (!wall(x + dx / 2, z + dz / 2) || !street(x + dx / 2, z + dz / 2, nx, nz)) continue;
    // the longest run of free places. The ends of the wall count as one more place each, a little inside the corner
    const m = Math.max(2, Math.round((L - .1) / STEP));
    let a = -1, best = null;
    for (let k = 0; k <= m + 1; k++) {
      const t = .05 + (L - .1) * k / m, free = k <= m && ok(x + ux * t, z + uz * t, nx, nz);
      if (free && a < 0) a = t;
      if (!free && a >= 0) { const e = .05 + (L - .1) * (k - 1) / m; if (!best || e - a > best[1] - best[0]) best = [a, e]; a = -1; }
    }
    if (!best) continue;
    const l = Math.min(MOST, best[1] - best[0]), c = (best[0] + best[1]) / 2;
    if (l >= LEAST) out.push([x + ux * c, z + uz * c, nx, nz, l]);
  }
  out.sort((p, q) => q[4] - p[4]);
  return out.slice(0, hash(seed, 212) < .3 ? 2 : 1);
}

/**
 * Boxes [x along, y, z out of the wall, sx, sy, sz, colour, rx, ry, rz, level] before a wall l metres long.
 * level: 0 always, 1 up close, 2 up to MID metres, 3 only beyond it, in place of those of level 2.
 * h: height of the roof over y 0, ground(x): height of the ground there (0 or less), over: how far a canopy may reach past the outer row.
 */
export function scaffoldBoxes(l, h, ground, seed, over = 0) {
  const B = [], r = k => hash(seed, 220 + k), pick = (a, k) => a[Math.min(a.length - 1, Math.floor(r(k) * a.length))];
  const put = (x, y, z, sx, sy, sz, c, level = 0, rx = 0, ry = 0, rz = 0) => B.push([x, y, z, sx, sy, sz, c, rx, ry, rz, level]);
  const n = Math.max(3, Math.ceil(l / 1.85)), bay = (l - TUBE) / n, at = i => -l / 2 + TUBE / 2 + i * bay;
  const fence = r(0) < .55, net = pick(NETS, 1), first = 2.35, decks = Math.max(2, Math.ceil((h + .15 - first) / LIFT) + 1), lift = Math.min(2, (h + .15 - first) / (decks - 1)), top = first + (decks - 1) * lift + 1.05;
  const bulge = z => z + .035;
  for (let i = 0; i <= n; i++) {
    const g = ground(at(i)), end = top + (hash(seed + i, 1) - .3) * .35;
    put(at(i), (g + end) / 2, OUTER + .025, TUBE, end - g, TUBE, ZINC);
    // the inner row shows below the net and from the side
    const cut = i === 0 || i === n ? end - .5 : first + .3;
    put(at(i), (g + cut) / 2, INNER, TUBE, cut - g, TUBE, ZINC, i && i < n ? 1 : 2);
    put(at(i), g + .02, (INNER + OUTER) / 2, .22, .05, OUTER - INNER + .22, BOARD, 1);      // sole board
    put(at(i), first - .06, (INNER + OUTER) / 2, TUBE * .9, TUBE * .9, OUTER - INNER, ZINC, 1);
  }
  for (let d = 0; d < decks; d++) {
    const y = first + d * lift;
    put(0, y - .03, (INNER + OUTER) / 2, l, .035, OUTER - INNER - .08, d ? BOARD : STEEL, d ? 2 : 0);  // boards
    put(0, y - .09, OUTER + .05, l + .16, TUBE, TUBE, ZINC);                                // stands out between two lengths of net
    if (d === decks - 1) for (const k of [.52, 1]) put(0, y + k, OUTER, l + .16, TUBE, TUBE, ZINC);
  }
  // the net: a strip a bay, tied to the outer row at every second lift and slack between. Its folds are drawn on it
  const rows = decks - 1, tall = r(2) < .4 ? 1 : .55; // whether it also covers the rail on top
  for (let i = 0; i < n; i++) {
    const q = hash(seed + i * 31, 2), gone = q < .09, drop = (hash(seed + i * 31, 4) - .5) * .1;
    for (let d = 0; d < rows; d++) {
      const tone = .8 + .36 * hash(seed + i * 31 + (d >> 1) * 7, 3), c = net.map(v => v * tone); // one length of net covers two lifts
      if (gone && d >= rows - 2 && rows > 2) continue;                                      // taken off at the top, the platforms show
      const y0 = first - .12 + d * lift - (d ? 0 : .1 + .22 * hash(seed + i, 5)) + drop, y1 = first - .12 + (d + 1) * lift + (d === rows - 1 ? tall : 0) + drop, up = d & 1 ? -1 : 1;
      const lean = up * (.028 + .03 * hash(seed + i * 7 + d, 6)), turn = (hash(seed + i * 5 + d, 7) - .5) * .045, tilt = (hash(seed + i * 3, 8) - .5) * .014;
      const w = bay * (.965 + .03 * hash(seed + i, 9)), tallness = (y1 - y0) / Math.cos(lean);
      // a thin square would be drawn as the fan of an air conditioner (box-surface.js)
      put(at(i) + bay / 2, (y0 + y1) / 2, bulge(OUTER) + Math.abs(lean) * lift / 2, w, Math.abs(w - tallness) < .01 ? w + .012 : tallness, CLOTH, c, 2, lean, turn, tilt);
      if (!(d & 1)) { const last = Math.min(rows, d + 2), y2 = first - .12 + last * lift + (last === rows ? tall : 0) + drop; put(at(i) + bay / 2, (y0 + y2) / 2, bulge(OUTER) + .04, w, y2 - y0, CLOTH, c, 3); }
    }
  }
  // both ends are closed with net as well
  for (const e of [-1, 1]) for (let d = 0; d < rows; d++) {
    const y0 = first - .15 + d * lift, y1 = y0 + lift + (d === rows - 1 ? tall * .8 : 0), t = .84 + .2 * hash(seed + e, 10 + d);
    put(e * (l / 2 + .02), (y0 + y1) / 2, (INNER + OUTER) / 2 - .02, OUTER - INNER + .06, y1 - y0, CLOTH, net.map(v => v * t), 2, 0, Math.PI / 2 + (hash(seed + d, 11 + e) - .5) * .05, 0);
  }
  for (const e of [-1, 1]) put(e * (l / 2 + .02), first - .15 + rows * lift / 2, (INNER + OUTER) / 2 - .02, OUTER - INNER + .06, rows * lift, CLOTH, net.map(v => v * .94), 3, 0, Math.PI / 2);
  for (let d = 0; d < rows; d += 2) put(0, first - .1 + d * lift, OUTER + .062, l, .016, .016, ROPE, 1, 0, 0, (r(20 + d) - .5) * .01); // the ropes it is tied with
  if (fence) {
    // sheet panels .55 m wide, every other one a hand's edge further back, on a frame of tubes; a steel door in one bay
    const m = Math.round((l + .1) / .55), w = (l + .1) / m, z = OUTER + .075, tone = .8 + .25 * r(3), gate = 1 + Math.floor(r(4) * (m - 3)), band = pick(STRIPE, 5);
    for (let i = 0; i < m; i++) {
      const x = -(l + .1) / 2 + (i + .5) * w, g = Math.min(ground(x - w / 2), ground(x + w / 2)) - .04, y1 = 2.13, door = i === gate || i === gate + 1, v = tone * (.9 + .16 * hash(seed + i, 12));
      put(x, (g + y1) / 2, z + (i & 1 ? .02 : 0), w - (door ? .025 : .012), y1 - g, .03, (door ? DOOR : WHITE).map(c => c * v), 2);
      if (i === gate) put(x + w / 2 - .06, 1, z + .03, .03, .2, .04, STEEL, 1);
    }
    const low = (ground(-l / 2) + ground(l / 2)) / 2;
    put(0, (low + 2.13) / 2, z, l + .1, 2.13 - low, .03, WHITE.map(c => c * tone * .97), 3);
    put(0, 1.93, z + .034, l + .1, .16, .012, band);
    put(0, 2.15, z, l + .14, .05, .06, STEEL);
    for (const e of [-1, 1]) { const x = e * (l / 2 + .05), g = ground(x) - .04; put(x, (g + 2.13) / 2, z / 2, .03, 2.13 - g, z, WHITE.map(c => c * tone * .95)); }
  } else {
    for (let i = 0; i <= n; i++) { const g = ground(at(i)); put(at(i), g + .64, OUTER + .025, .1, 1.2, .1007, FOAM, 2); }
    // rails follow the ground
    const a = ground(-l / 2), b = ground(l / 2), slope = Math.atan2(b - a, l);
    for (const k of [.5, 1.02, 1.62]) put(0, (a + b) / 2 + k, OUTER - .05, l / Math.cos(slope), TUBE, TUBE, ZINC, k > 1.5 ? 1 : 0, 0, 0, slope);
    for (let i = 0; i < n; i += 2) { const s = i & 2 ? -1 : 1, len = Math.hypot(bay, 1.9); put(at(i) + bay / 2, 1.15, INNER + .05, TUBE, len, TUBE, ZINC, 1, 0, 0, s * Math.atan2(bay, 1.9)); }
    // canopy: sheets that rise outward, on struts
    if (over >= .5) {
      const w = Math.min(1.1, over), t = .32;
      for (let i = 0; i < n; i++) put(at(i) + bay / 2, first + .1 + w * Math.tan(t) / 2, OUTER + .08 + w / 2, bay - .02, .03, w / Math.cos(t), (i & 1 ? STEEL : ZINC).map(v => v * 1.15), 0, -t);
      put(0, first + .08 + w * Math.tan(t), OUTER + .08 + w, l, .05, .05, ZINC, 1);
    }
    const c = pick(BAGS, 6), k = 3 + Math.floor(r(7) * 5), x0 = at(Math.floor(r(8) * (n - 1))) + .35;
    for (let i = 0; i < k; i++) {
      const row = i < Math.ceil(k * .6) ? 0 : 1, j = row ? i - Math.ceil(k * .6) + .5 : i, x = Math.min(l / 2 - .3, x0 + j * .47);
      put(x, ground(x) + .15 + row * .25, .58 + (hash(seed + i, 13) - .5) * .12, .5, .29, .4, c.map(v => v * (.85 + .3 * hash(seed + i, 14))), 1, (hash(seed + i, 15) - .5) * .25, (hash(seed + i, 16) - .5) * .7, (hash(seed + i, 17) - .5) * .3);
    }
  }
  return B;
}

export function createScaffolds({ THREE }, scene, relief) {
  const G = () => globalThis.__game, tiles = new Map(), PM = new Float32Array(MAX * 16), PC = new Float32Array(MAX * 3);
  const M = new THREE.Matrix4(), T = new THREE.Matrix4(), F4 = new THREE.Matrix4().makeRotationZ(Math.PI), S = new THREE.Vector3(), E = new THREE.Euler(0, 0, 0, 'YXZ');
  const stats = scene.userData.scaffolds = { list: [], boxes: 0, ms: 0, tiles, fit: q => fit(q, things({ x: q.b.x0, z: q.b.z0 })) };
  const low = new URLSearchParams(globalThis.location?.search).get('lowspec') === '1';
  let pool = null, key = '', owner = null, colls = [], again = 0;

  // The few picked buildings of a tile, with their wall faces and the buildings next to them
  function* choose(tx, tz, F, own, rows) {
    const g = G(), st = g.streamer, out = [], coll = st.collider;
    let n = 0;
    for (const b of own) {
      if (!(++n & 255)) yield;
      if (!isBldg(b)) continue;
      const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, seed = seedOf(b);
      if (hash(seed, 211) >= SHARE || !picked(b, b.top - g.heightAt(cx, cz), seed) || globalThis.__koopGates?.on?.(b)) continue;
      if (rows.some(q => q[0] > b.x0 - 1.5 && q[0] < b.x1 + 1.5 && q[1] > b.z0 - 1.5 && q[1] < b.z1 + 1.5)) continue; // a real shop
      out.push({ b, seed, tx, tz, faces: [], bays: [], round: [], hold: false, W: null, rev: '' });
    }
    yield;
    for (let o = 0, k = 0; o < F.length; o += FACE) {
      if (!(++k & 2047)) yield;
      const x = (F[o] + F[o + 2]) / 2, z = (F[o + 1] + F[o + 3]) / 2;
      for (const q of out) if (x > q.b.x0 - .3 && x < q.b.x1 + .3 && z > q.b.z0 - .3 && z < q.b.z1 + .3) q.faces.push([x, z, F[o + 10]]);
    }
    for (let o = 0, Y = F.bays || []; o + BAYS <= Y.length; o += BAYS) for (const q of out) if (Y[o] > q.b.x0 - 2 && Y[o] < q.b.x1 + 2 && Y[o + 1] > q.b.z0 - 2 && Y[o + 1] < q.b.z1 + 2) q.bays.push([Y[o], Y[o + 1], Y[o + 2], Y[o + 3]]);
    if (out.length) for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) {
      for (const e of coll.byChunk.get(tx + a + ',' + (tz + c)) || []) if (isBldg(e)) for (const { b, round } of out) if (e !== b && e.x1 > b.x0 - 4 && e.x0 < b.x1 + 4 && e.z1 > b.z0 - 4 && e.z0 < b.z1 + 4) round.push(e);
      yield;
    }
    return out;
  }

  // What the street has now within reach of P: points [x, z, radius] of poles, trees, doors and garden walls, things before the shops, signs
  function things(P) {
    const g = G(), L = [], R = FAR + 60, near = (x, z, r) => { if (Math.abs(x - P.x) < R && Math.abs(z - P.z) < R) L.push([x, z, r]); };
    for (const p of g.streetPoles?.items || []) near(p.x, p.z, .45);
    for (const p of g.streetlights?.lamps || []) near(p.x, p.z, .4);
    for (const p of g.streamer.boulevardTrees || []) near(p.x, p.z, .8);
    for (const o of g.streamer.root?.children || []) for (const h of o.userData.shell || []) if (h.a && h.b && h.p?.im?.treeSlot?.endsWith?.('C') && Math.hypot(h.b[0] - P.x, h.b[2] - P.z) < h.b[3] + R) for (let i = 12; i < h.a.length; i += 16) near(h.a[i], h.a[i + 2], .8);
    // a garden wall or a door slab lies along the house: its circle is a little generous
    for (const p of g.civicProps?.items || []) if (p.s) near(p.x, p.z, Math.max(p.s[0], p.s[2]) / 2);
    // entrances of offices with their canopies (civic-fronts.js)
    for (const p of scene.userData.civicFronts?.list || []) near(p.x, p.z, (p.half || 1) + .5);
    // canopies and awnings of rooftops.js over doors and windows
    for (const o of scene.children) if (OVER.has(o.name)) for (let i = 0, a = o.instanceMatrix?.array; i < (o.count || 0) * 16; i += 16) near(a[i + 12], a[i + 14], 1.6);
    return { L, stuff: shopStuff(g, P).out, signs: wallSigns(g.streamer) };
  }
  function fit(q, street0) {
    const g = G(), coll = g.streamer.collider, { b, seed } = q, by = p => p[0] > b.x0 - 5 && p[0] < b.x1 + 5 && p[1] > b.z0 - 5 && p[1] < b.z1 + 5, L = street0.L.filter(by), stuff = street0.stuff.filter(by), { signs } = street0;
    for (const p of scene.userData.mxSeoul?.() || []) if (Math.hypot(p.x - (b.x0 + b.x1) / 2, p.z - (b.z0 + b.z1) / 2) < 25) return [];
    const inside = (x, z) => q.round.some(e => x > e.x0 && x < e.x1 && z > e.z0 && z < e.z1 && pip(x, z, e.pts));
    const H = (x, z) => { const y = coll.sidewalkAt(x, z); return y > -1e8 ? y : g.heightAt(x, z); };
    const ok = (x, z, nx, nz) => {
      for (const d of [.25, .7, REACH]) { const px = x + nx * d, pz = z + nz * d; if (inside(px, pz) || coll.kindAt(px, pz) === 1 || coll.hits({ x: px, z: pz }, .08)) return false; }
      if (q.bays.some(([a, c, e, f]) => { const dx = e - a, dz = f - c, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - c) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(a + dx * t - x, c + dz * t - z) < 1; })) return false; // parking under the house
      if (L.some(p => Math.hypot(p[0] - x - nx * .6, p[1] - z - nz * .6) < p[2] + .62)) return false;
      if (!clearOf(stuff, x + nx * .6, z + nz * .6, Math.atan2(nx, nz), .16, .55)) return false;
      return !signs.hit(x, z, nx, nz, H(x + nx * .5, z + nz * .5), b.top + 1, .35);
    };
    const wall = (x, z) => { const f = q.faces.filter(f => Math.hypot(f[0] - x, f[1] - z) < .2); return f.length > 0 && !q.faces.some(f => f[2] >= 5000) && f.every(f => f[2] <= .8); };
    // open ground to a street within 12 m
    const street = (x, z, nx, nz) => { for (let d = REACH; d < 12; d += .75) { const px = x + nx * d, pz = z + nz * d; if (inside(px, pz)) return false; if (coll.kindAt(px, pz) > 0) return true; } return false; };
    const out = [];
    for (const [x, z, nx, nz, l] of stretches(b.pts, seed, wall, ok, street)) {
      const at = t => H(x + nz * t + nx * OUTER, z - nx * t + nz * OUTER), g0 = [-.5, -.25, 0, .25, .5].map(t => at(t * l)), y = Math.max(...g0);
      if (y - Math.min(...g0) > 1.3 || b.top - y < LOW - .6) continue;
      const ground = t => { const u = Math.max(0, Math.min(3.999, (t / l + .5) * 4)), i = Math.floor(u); return g0[i] + (g0[i + 1] - g0[i]) * (u - i) - y; };
      // the canopy must not reach over a carriageway or into a pole
      let over = 0;
      for (let d = .3; d <= 1.2; d += .3) { if ([-.5, -.25, 0, .25, .5].some(t => { const px = x + nz * t * l + nx * (OUTER + d + .2), pz = z - nx * t * l + nz * (OUTER + d + .2); return coll.kindAt(px, pz) === 1 || inside(px, pz); }) || L.some(p => { const dx = p[0] - x, dz = p[1] - z; return Math.abs(dx * nz - dz * nx) < l / 2 + .4 && dx * nx + dz * nz > 0 && dx * nx + dz * nz < OUTER + d + .7; })) break; over = d; }
      const pts = new Float32Array(8), a = l / 2 + .06, box = { pts, x0: Infinity, z0: Infinity, x1: -Infinity, z1: -Infinity, top: b.top + 1, scaffold: 1 };
      [[-a, .02], [a, .02], [a, OUTER + .1], [-a, OUTER + .1]].forEach(([t, d], i) => { const px = pts[i * 2] = x + nz * t + nx * d, pz = pts[i * 2 + 1] = z - nx * t + nz * d; box.x0 = Math.min(box.x0, px); box.x1 = Math.max(box.x1, px); box.z0 = Math.min(box.z0, pz); box.z1 = Math.max(box.z1, pz); });
      out.push({ x, y, z, yaw: Math.atan2(nx, nz), l, box, B: scaffoldBoxes(l, b.top - y, ground, seed, over) });
    }
    return out;
  }

  function draw(P, rev) {
    const t0 = performance.now();
    let S0 = null, later = false;
    const R = low || G().mobile?.lowSpecActive ? FAR_LOW : FAR, near = [], now = [], round = [];
    for (const t of tiles.values()) for (const q of t.list) {
      const d = Math.hypot((q.b.x0 + q.b.x1) / 2 - P.x, (q.b.z0 + q.b.z1) / 2 - P.z);
      if (d > R) q.hold = false; else round.push([d, q, t]);
    }
    for (const [d, q, t] of round.sort((a, b) => a[0] - b[0])) {
      // looked at again while it is far, as poles, trees and signs come later. Close by it stays as it is
      if (q.W && d < HOLD && t0 - t.at > SETTLE) q.hold = true;
      if (!q.hold && q.rev !== rev) {
        if (S0 && performance.now() - t0 > 1.5) later = true;
        else if (G().streamer.collider.warmAt?.((q.b.x0 + q.b.x1) / 2, (q.b.z0 + q.b.z1) / 2, .4) === false) later = true; // the street is not built yet
        else {
          if (colls.length) { owner.removeExtra(colls); colls = []; }                       // a scaffold must not find itself in the way
          q.W = fit(q, S0 ||= things(P)); q.rev = rev;
        }
      }
      if (!q.W) continue;
      if (d < HOLD) for (const w of q.W) now.push(w.box);
      if (q.W.length) near.push([d, q]);
    }
    const coll = G().streamer.collider;
    if (owner !== coll) { if (colls.length) owner.removeExtra(colls); colls = []; owner = coll; }
    swapExtra(coll, colls, now); colls = now;
    let n = 0;
    for (const [d, q] of near) for (const w of q.W) {
      const B = w.B.filter(b => !b[10] || (d > MID ? b[10] === 3 : b[10] === 2 || b[10] === 1 && d < NEAR));
      if (n + B.length > MAX) continue;
      T.makeRotationY(w.yaw).setPosition(w.x, w.y, w.z);
      for (const [x, y, z, sx, sy, sz, c, rx, ry, rz] of B) {
        M.makeRotationFromEuler(E.set(rx, ry, rz)).setPosition(x, y, z).premultiply(T);
        if (sz === CLOTH || sz === .03 && sy > 1) M.multiply(F4);              // smooth paint and cloth
        M.scale(S.set(sx, sy, sz)).toArray(PM, n * 16); PC.set(c, n * 3); n++;
      }
    }
    stats.list = near; stats.boxes = n;
    if (n || pool) (pool ||= boxPool(THREE, scene)).set(KEY, PM, PC, n);
    return later;
  }

  // at most 1 ms of choosing at a time
  function pump() {
    again = 0;
    const g = G(), st = g?.streamer, P = g?.st?.pos;
    if (!P || !st?.collider?.byChunk || !st.shopsAt || !g.heightAt || globalThis.__koopRush) return;
    const t0 = performance.now(), at = v => Math.floor(v / 500);
    let changed = false;
    for (const [k, t] of tiles) if (!relief.faces(k) || !st.collider.byChunk.get(k) || Math.abs(at(P.x) - t.tx) > 1 || Math.abs(at(P.z) - t.tz) > 1) { tiles.delete(k); changed = true; }
    for (let tx = at(P.x - FAR); tx <= at(P.x + FAR); tx++) for (let tz = at(P.z - FAR); tz <= at(P.z + FAR); tz++) {
      const k = tx + ',' + tz, F = relief.faces(k), own = st.collider.byChunk.get(k), old = tiles.get(k);
      if (!F || !own || old?.F === F && old.own === own) continue;
      // walls built anew: the scaffolds that stand stay until the new choice is made
      const t = { tx, tz, F, own, at: old?.at ?? t0, job: null, list: old?.list || [] };
      tiles.set(k, t);
      Promise.resolve(st.shopsAt(tx, tz)).then(rows => { if (tiles.get(k) === t) { if (rows) t.job = choose(tx, tz, F, own, rows); else t.F = null; } }, () => { t.F = null; });
    }
    work: for (const t of tiles.values()) while (t.job) {
      const r = t.job.next();
      if (r.done) { t.job = null; changed = true; for (const q of r.value) { const o = t.list.find(o => o.seed === q.seed); if (o) { q.W = o.W; q.rev = o.rev; q.hold = o.hold; } } t.list = r.value; }
      if (performance.now() - t0 > 1) { if (t.job) again = nextTurn(pump); break work; }
    }
    if (performance.now() - t0 > 1) { if (changed) key = ''; return; }                       // the rest next time
    // poles, civic things and signs arrive in their own time
    let over = 0;
    for (const o of scene.children) if (OVER.has(o.name)) over += o.count || 0;
    const rev = [over, scene.userData.civicFronts?.list.length, g.streetPoles?.items?.length, g.civicProps?.items?.length, st.committedCount, st.boulevardTrees?.length].join(), next = rev + '|' + Math.round(P.x / 25) + ',' + Math.round(P.z / 25);
    if (changed || next !== key) key = draw(P, rev) ? '' : next;
    stats.ms = Math.max(stats.ms, performance.now() - t0);
  }
  const timer = setInterval(() => { if (!again) pump(); }, 700);
  return {
    dispose() {
      clearInterval(timer); dropTurn(again); tiles.clear();
      if (colls.length) owner?.removeExtra(colls);
      if (pool) { pool.clear(KEY); pool.release(); pool = null; }
      delete scene.userData.scaffolds;
    },
  };
}
