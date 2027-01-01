// Entrances of schools, public offices, clinics, police boxes and churches. These buildings were walls with rows of windows down to the
//   ground and nothing to walk into. Each ordinary one now gets one entrance on the wall that faces its street or yard: a glazed double door
//   with side lights between two piers, a header, a canopy, a threshold, a name plate whose letters are too small to read, and on a church a gabled
//   porch with a small cross. The three bare flagpoles beside a public office get their flags.
//   Estimates (추정): which wall has the entrance, sizes, colours, flags and their shares. No public data lists them.
//   Schools beside a mapped yard are left to public/props/school-blocks.js, which gives them an entrance block with a clock, and churches
//   with a whole front of their own to public/props/church-blocks.js.
//   Without a mapped yard a long classroom block gets that entrance here: canopy, stair bay up to the roof and a clock (stairBay), on its longest
//   open side away from the road. The ordinary entrance stays on the street side.
//   Buildings with a door slab of civic-props.js get their door and columns from house-walls.js.
//   Shop buildings (상가): behind the shop fronts there was only wall and windows. Each gets a steel service door (뒷문) with a step and a
//   small sheet canopy on the side with the most open ground behind it, between two windows or in a bay that is walled up. One without
//   any shop front gets a whole entrance like an office.
//   Kept clear: walls with a shop front, modelled facades, real signs, street furniture, outdoor units and garden walls.
//   The frame covers whole window bays, so that no window of the wall is cut in half. The bays come from facade-relief.js.
//   Drawing: the shared street box pool, +0 draw calls, 10 to 19 boxes an entrance within FAR metres, up to 24 more within NEAR.
//   Door leaves, glass and flags are drawn by box-surface.js on a single box each. Nothing here is solid: the wall behind it already is.
import { boxPool } from './box-pool.js';
import { hash, isBldg } from './alley-life.js';
import { wallReader } from './house-gates.js';
import { body, FRAME, SILL, LINTEL, wallClass } from './facade-relief.js';
import { wallSigns, signsRev } from './wall-signs.js';
import { clockHour } from '../props/shop-hours.js';
import { nurseryOf } from './nursery-places.js';
import { dropTurn, nextTurn } from '../lib/build-turn.js';

const FAR = 110, FAR_LOW = 60, NEAR = 32, FAR_BAY = 240, MAX = 1600;
// box depths that box-surface.js knows: glazed doors with a dark and with a lit hall, the national flag, a plain flag, a triangular board
export const DOORS = .0613, DOORS_LIT = .0618, FLAG = .0157, CLOTH = .0162, GABLE = .0665;
const CONCRETE = [.42, .41, .385], GRANITE = [.33, .325, .31], DARK = [.06, .062, .066], STEEL = [.5, .51, .52], WHITE = [.76, .76, .73], BRONZE = [.16, .105, .055], GOLD = [.62, .42, .1];
const FRAMES = { 4: [[.62, .63, .63], [.13, .2, .33], [.1, .24, .2]], 5: [[.12, .06, .03], [.17, .085, .04], [.07, .072, .077]], 7: [[.09, .092, .098], [.46, .47, .48], [.62, .63, .63]] };
const BACK = [[.24, .25, .245], [.08, .05, .037], [.11, .17, .23], [.09, .165, .125], [.4, .39, .36]], BACK_TOP = 2.4;
const PIERS = [GRANITE, CONCRETE, [.53, .515, .465]], BRICK = [.27, .1, .062];

// Bays of a wall face in metres from the corner (x, z) of its edge: the lines between windows, and the openings of each storey in height.
export function bayLines(F, o, x, z, ux, uz, L) {
  const u0 = F[o + 6], du = F[o + 7] - u0, y0 = F[o + 4], v0 = F[o + 8], v1 = F[o + 9], H = (F[o + 5] - y0) / (v1 - v0);
  const c = wallClass(F[o + 17], F[o + 18], F[o + 19], 0, F[o + 20], F[o], F[o + 1], y0 - F[o + 10])[0], block = Math.floor(v1 / 512), vb = block > 0 ? block * 512 + 16 : 0;
  const back = (F[o + 2] - F[o]) * ux + (F[o + 3] - F[o + 1]) * uz < 0, lines = [], rows = [];
  for (let u = Math.ceil(Math.min(u0, u0 + du) - 1e-3); u <= Math.max(u0, u0 + du) + 1e-3; u++) { const t = (u - u0) / du * L; lines.push(back ? L - t : t); }
  for (let r = Math.floor(v0 - vb + 1e-3); r < v1 - vb - 1e-3; r++) rows.push([y0 + (vb + r + SILL[c] - v0) * H, y0 + (vb + r + LINTEL[c] - v0) * H]);
  return { brick: c === 4, bay: L / Math.abs(du), gap: FRAME[c] * L / Math.abs(du), lines: lines.sort((a, b) => a - b), rows };
}
// Height of the top of an entrance over the floor g: close to want, never across a window opening of the storey above.
export function headLine(rows, g, want, lo, hi) {
  let best = 0;
  for (let t = lo; t <= hi + 1e-6; t += .05) if (!rows.some(([a, b]) => g + t > a - .1 && g + t < b + .03) && (!best || Math.abs(t - want) < Math.abs(best - want))) best = t;
  return best || Math.min(hi, want);
}
// Places on one wall: [s, half width] sorted by the distance from mid. Whole bays, 2.7 to 5.4 m wide, or 3.4 m on a wall without windows.
export function spots(B, L, mid, most = 2.7, want = L > 24 ? 2.4 : 1.9) {
  if (!B) return L > 5.4 ? [[mid, 1.7]] : [];
  const out = [];
  for (let n = 1; n < 6; n++) {
    const half = n * B.bay / 2 - Math.min(.02, B.gap * .1);
    if (half < 1.35 || half > most) continue;
    for (const a of B.lines) { const s = a + n * B.bay / 2; if (s - half > .25 && s + half < L - .25) out.push([s, half, Math.abs(s - mid) + Math.abs(half - want) * 2]); }
  }
  return out.sort((a, b) => a[2] - b[2]);
}

// Places for a service door 1.3 m wide: [s, half width of the door, order, half width of a walled up bay or 0]. Near a corner of the building, not in its middle.
export function backSpots(B, L) {
  const ends = s => Math.abs(Math.min(s, L - s) - 1.6), out = [];
  if (!B) return L > 2.6 ? [[Math.min(1.6, L / 2), .68, 0, 0]] : [];
  if (B.gap * 2 > 1.4) { for (const s of B.lines) if (s > .9 && s < L - .9) out.push([s, .68, ends(s), 0]); }
  else for (const a of B.lines) { const s = a + B.bay / 2; if (B.bay > 1.3 && B.bay < 4.5 && s - B.bay / 2 > -.05 && s + B.bay / 2 < L + .05) out.push([s, .68, ends(s), B.bay / 2 - B.gap * .5]); }
  return out.sort((a, b) => a[2] - b[2]);
}

// Does church-blocks.js draw a front with a porch on this building? r: its list of wall rectangles, seven numbers each.
export const hasChurchFront = (b, r = globalThis.__churchFronts?.rects || []) => { for (let i = 0; i < r.length; i += 7) if (r[i] > b.x0 - 1 && r[i] < b.x1 + 1 && r[i + 1] > b.z0 - 1 && r[i + 1] < b.z1 + 1) return true; return false; };
// Boxes [x along, y up from the floor, z out, sx, sy, sz, colour, roll, near only] of an entrance of kind k (4 school, 5 church, 7 public).
//   half: half width with the piers, top: its height, drop: how far the ground falls off across it, roof: -1 under a glass canopy, else 0
export function frontBoxes(k, half, top, seed, drop = 0, roof = 0, brick = false) {
  const B = [], r = q => hash(seed, 90 + q), pick = l => l[Math.floor(r(1) * l.length) % l.length];
  const put = (x, y0, y1, z0, z1, w, c, near = 0, roll = 0) => B.push([x, (y0 + y1) / 2, (z0 + z1) / 2, w, y1 - y0, z1 - z0, c, roll, near]);
  const frame = pick(FRAMES[k]), pier = brick && k !== 5 && r(2) < .6 ? BRICK : PIERS[Math.floor(r(2) * 3) % 3], pw = .36, clear = half * 2 - pw * 2, head = Math.min(top - .32, 2.95), foot = -drop - .35;
  const lit = k === 7 && r(3) < .35 ? DOORS_LIT : DOORS;
  // one box is the whole glazed front. A church porch is stone or pale plaster, also on a brick house: flat brick colour looks like orange paint.
  B.push([0, head / 2, .11, clear + .02, head, lit, frame, 0, 0]);
  put(0, -.02, head, 0, .08, clear, DARK);
  for (const e of [-1, 1]) put(e * (half - pw / 2), foot, top, 0, .34, pw, pier);
  put(0, head, top, 0, .3, clear + .02, k === 7 ? frame : pier);
  // The threshold is a landing where the ground falls off.
  put(0, foot, .03, 0, roof ? 1.1 : .75, half * 2 + .1, GRANITE);
  if (drop > .16) put(0, foot, -.1, 0, roof ? 1.4 : 1.05, half * 2 + .1, GRANITE);
  if (k === 5) {
    // gabled porch: two sloped slabs over a triangular board, a cross on the ridge
    const w = half + .35, rise = Math.min(1.15, w * .42), a = Math.atan2(rise, w), len = Math.hypot(w, rise) + .12, out = roof ? .5 : 1.15;
    if (!roof) {
      put(0, top, top + .1, 0, out, w * 2, pier);
      B.push([0, top + .1 + rise / 2, out - .16, w * 2, rise, GABLE, pier.map(v => Math.min(.72, v * 1.25)), 0, 0]);
      for (const e of [-1, 1]) put(e * w / 2, top + rise / 2 + .1, top + rise / 2 + .22, 0, out + .1, len, DARK, 0, -e * a);
      for (const e of [-1, 1]) put(e * (half - .1), foot, top, out - .3, out - .1, .2, pier);
    }
    const y = roof ? top - .05 : top + rise + .2, z = roof ? .36 : out - .1, m = roof ? .2 : 0;
    if (!roof) { put(0, y, y + 1.15, z - .05, z + .05, .1, WHITE); put(0, y + .68, y + .79, z - .05, z + .05, .62, WHITE); }
    else { put(0, head + .02, top - .03, .3, .36, .05, WHITE, 1); put(0, top - m, top - m + .05, .3, .36, .24, WHITE, 1); }
  } else if (roof < 0) {
    // a glass canopy of rooftops.js already hangs here
  } else {
    // slab with a metal edge
    const w = half * 2 + .5, out = k === 7 ? 1.45 : 1.25;
    put(0, top, top + .12, 0, out, w, k === 7 ? frame : WHITE);
    put(0, top - .06, top + .2, out, out + .05, w + .04, frame);
    for (const e of [-1, 1]) put(e * (w / 2 + .01), top - .06, top + .2, 0, out, .04, frame);
  }
  // Name plate on the pier: upright, letters as short bars that cannot be read. Beside it the bell of a school or office.
  const side = r(4) < .5 ? -1 : 1, x = side * (half - pw / 2), pale = r(5) < .45, plate = pale ? WHITE : k === 7 ? DARK : BRONZE, ink = pale ? DARK : k === 7 ? STEEL : GOLD, n = 5 + Math.floor(r(6) * 3);
  put(x, 1.02, 1.12 + n * .2, .34, .37, .25, plate, 1);
  for (let i = 0; i < n; i++) {
    const y = 1.1 + i * .2, q = hash(seed, 110 + i);
    put(x + (q - .5) * .03, y + .1, y + .125, .37, .375, .12, ink, 1);
    put(x - .03 + q * .06, y + .015, y + .12, .37, .375, .025, ink, 1);
    if (q > .4) put(x, y + .01, y + .035, .37, .375, .13, ink, 1);
  }
  return B;
}
// The main entrance of a school: over the doors a glazed stair bay between two piers up to the roof, a raised head and a clock on it.
//   half, top: those of the doors. wall: height of the wall. The last number of a box is -1 if it shows from afar as well.
const SCHOOL = [[.43, .24, .145], [.14, .26, .38], [.2, .31, .17], [.31, .13, .095], [.3, .16, .1], [.13, .32, .3]], PALE = [[.5, .46, .37], [.5, .49, .45], [.51, .48, .4]];
export function stairBay(half, top, wall, seed, drop = 0) {
  const B = [], paint = SCHOOL[Math.floor(hash(seed, 151) * SCHOOL.length) % SCHOOL.length], pale = PALE[Math.floor(hash(seed, 152) * PALE.length) % PALE.length];
  const put = (x, y0, y1, z0, z1, w, c, near = -1, roll = 0) => B.push([x, (y0 + y1) / 2, (z0 + z1) / 2, w, y1 - y0, z1 - z0, c, roll, near]);
  const clear = half * 2 - .72, head = wall - 1.9, up = wall + .9, floors = Math.max(2, Math.round((wall - .9) / 3.6)), rise = (wall - .9) / floors;
  for (const e of [-1, 1]) put(e * (half - .1), -drop - .35, up, -.1, .72, .52, paint);
  put(0, top + .12, head, -.1127, .5, clear, [.07, .11, .17]); // depth 61.27 cm: glass (box-surface.js)
  put(0, head, up, -.1, .66, clear, pale);
  for (let f = 1; f < floors; f++) { const a = Math.max(top + .12, f * rise - .35), b = Math.min(head, f * rise + 1.1); if (b - a > .3) put(0, a, b, .4, .6, clear, pale); }
  for (const e of [-1, 1]) put(e * clear / 6, top + .12, head, .5, .57, .06, [.6, .61, .61], 0);
  const y = wall - .5, R = Math.min(.86, clear / 2 - .15), t = Math.PI / 12;
  for (const [q, z, c] of [[R, .72, DARK], [R - .1, .75, WHITE]]) for (let i = 0; i < 6; i++) put(0, y - q * Math.sin(t), y + q * Math.sin(t), .6, z, 2 * q * Math.cos(t), c, 0, i * Math.PI / 6);
  return { B, clock: [y, .77, R] };
}
// Hands of its clock at an hour of the day: boxes like those above
export function clockHands([y, z, R], hour) {
  return [[hour / 12, .5, .075], [hour, .74, .05]].map(([turn, len, w], i) => {
    const a = (turn % 1) * Math.PI * 2, l = R * len;
    return [Math.sin(a) * l * .42, y + Math.cos(a) * l * .42, z + i * .012, w, l, .012, DARK, -a, 0];
  });
}
// Colour of a wall face at its foot as the wall shader paints it
export const wallTone = (F, o) => { const c = wallClass(F[o + 17], F[o + 18], F[o + 19], 0, F[o + 20], F[o], F[o + 1], F[o + 4] - F[o + 10]); return body(...c, c[1] !== F[o + 17]); };
// A service door in the back wall of a shop building, drawn like the entrances. fill: half width of the window bay that is walled up for it, or 0. wall: colour of the wall, so that the filled bay belongs to its building
export function backBoxes(seed, drop = 0, fill = 0, wall = CONCRETE) {
  const B = [], r = q => hash(seed, 130 + q), paint = BACK[Math.floor(r(1) * BACK.length) % BACK.length], foot = -drop - .35;
  const put = (x, y0, y1, z0, z1, w, c, near = 0, roll = 0) => B.push([x, (y0 + y1) / 2, (z0 + z1) / 2, w, y1 - y0, z1 - z0, c, roll, near]);
  if (fill) put(0, foot, BACK_TOP + .25, 0, .06, fill * 2, wall);
  const z = fill ? .06 : 0;
  put(0, 0, 2.12, z, z + .05, 1.04, DARK);
  // The leaf keeps upright, so that box-surface.js gives it the ribs or panels of a steel gate.
  const leaf = r(2) < .6 ? .056 : .052;
  put(0, .03, 2.07, z + .03, z + .03 + leaf, .92, paint, 0, Math.PI);
  put(0, foot, 0, 0, .75, 1.3, GRANITE);
  if (drop > .16) put(0, foot, -.15, 0, 1.05, 1.3, GRANITE);
  put(0, BACK_TOP - .05, BACK_TOP, 0, .62, 1.35, r(3) < .5 ? STEEL : paint);
  const side = r(4) < .5 ? -1 : 1;
  put(side * .36, .98, 1.12, z + .08, z + .13, .035, STEEL, 1);
  put(side * -.72, 1.95, 2.12, z, z + .12, .13, WHITE, 1);
  return B;
}
// Flags on a row of three poles [{ x, y, z }]: [x, y, z, yaw, colour, depth]. They fly side by side, 1.05 m long on poles 1.1 m apart.
export function flags(row) {
  if (row.length !== 3) return [];
  const [a, , c] = row, yaw = Math.atan2(-(c.z - a.z), c.x - a.x) + 1.0, sx = Math.cos(yaw), sz = -Math.sin(yaw), kinds = [[[.05, .17, .5], CLOTH], [[.86, .86, .84], FLAG], [[.02, .3, .1], CLOTH]];
  return row.map((p, i) => [p.x + sx * .6, p.y + 8.45 - (i === 1 ? 0 : .12), p.z + sz * .6, yaw, ...kinds[i]]);
}

export function createCivicFronts({ THREE }, scene, relief) {
  const G = () => globalThis.__game, tiles = new Map(), PM = new Float32Array(MAX * 16), PC = new Float32Array(MAX * 3);
  const M = new THREE.Matrix4(), T = new THREE.Matrix4(), S = new THREE.Vector3();
  const stats = scene.userData.civicFronts = { fronts: 0, boxes: 0, ms: 0, list: [] };
  const low = new URLSearchParams(globalThis.location?.search).get('lowspec') === '1';
  let pool = null, dead = false, raf = 0, key = '';

  // things that stand on or before walls of tile tx, tz: canopies of civic-props.js, garden walls, canopies and awnings of rooftops.js, outdoor units
  function around(tx, tz) {
    const g = G(), inside = p => Math.abs(p.x - (tx + .5) * 500) < 265 && Math.abs(p.z - (tz + .5) * 500) < 265, items = (g.civicProps?.items || []).filter(p => p.s && inside(p)), porch = [];
    for (const [name, glass] of [['building-glass-canopy', 1], ['commercial-awning', 0], ['seoul-convenience-front', 0]]) {
      // The frontage batches from rooftops.js are direct children.
      const m = scene.children.find(o => o.name === name), a = m?.instanceMatrix?.array;
      for (let i = 0; i < (m?.count || 0); i++) { const p = { x: a[i * 16 + 12], z: a[i * 16 + 14], glass }; if (inside(p)) porch.push(p); }
    }
    return { slabs: items.filter(p => p.s[0] === 5 && p.s[1] === .3 && p.s[2] === 3), walls: items.filter(p => p.s[1] === 2.1 && p.s[2] === .19), porch, units: (g.wallUnits?.items || []).filter(inside) };
  }

  // Slabs and glass canopies decide where an entrance goes. They arrive after the walls.
  const sum = (tx, tz) => { const A = around(tx, tz); let v = 0; for (const p of [...A.slabs, ...A.porch]) v += Math.round(p.x * 8) * 7 + Math.round(p.z * 8) * 13; return v; };
  // Signs and outdoor units come and go with their own distances: only an entrance that now collides is placed again.
  const clash = (q, signs, units) => signs.hit(q.x, q.z, Math.sin(q.yaw), Math.cos(q.yaw), q.y, q.y + q.top + .3, q.half + .1) || units.some(p => hung(q, q.half, q.top, p));
  const hung = (q, half, top, p) => {
    const s = Math.sin(q.yaw), c = Math.cos(q.yaw), x = p.x - q.x, z = p.z - q.z;
    return Math.abs(x * c - z * s) < half + .7 && Math.abs(x * s + z * c) < 1.3 && p.y - q.y > -1 && p.y - q.y < top + .5;
  };

  function* compute(tx, tz, F, own) {
    const g = G(), st = g.streamer, H = g.heightAt, out = [], { faceAt, free } = yield* wallReader(F, st.collider, tx, tz), A = around(tx, tz), signs = wallSigns(st);
    const yards = [];
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) yards.push(...g.manifest?.playgrounds?.[(tx + i) + ',' + (tz + j)] || []);
    yield;
    for (const b of own) {
      if (!isBldg(b) || ![3, 4, 5, 6, 7].includes(b.k) || b.open && b.k !== 3 && b.k !== 6 || b.porch || b.gw || b.glassLobby || globalThis.__koopGates?.on?.(b) || nurseryOf(b)) continue; // police, fire and hospital walls: traffic-ext/base-buildings.js
      const P = b.pts, n = P.length >> 1, edges = [], trade = b.k === 3 || b.k === 6;
      // Low workshops have their own bays (workshop-fronts.js). The tall ones are blocks of small firms with shops below.
      if (b.k === 6 && b.top - H((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2) < 15) continue;
      if (b.k === 5 && hasChurchFront(b)) continue;
      if (b.k === 4 && yards.some(y => Math.hypot(y[0] - (b.x0 + b.x1) / 2, y[1] - (b.z0 + b.z1) / 2) < 85)) continue;
      let area = 0, shop = !!b.tops; // tops: upper edge of each shop front the worker drew
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; area += P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1]; }
      const sg = area < 0 ? -1 : 1;
      area = Math.abs(area) / 2;
      if (area < (trade ? 30 : b.k === 7 ? 45 : 110)) continue;
      // A block that fills a whole lot has an entrance on each side.
      const most = trade && area > 2500 ? 4 : 1;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, x = P[i * 2], z = P[i * 2 + 1], dx = P[j * 2] - x, dz = P[j * 2 + 1] - z, L = Math.hypot(dx, dz);
        if (L < 3.6) continue;
        const f = faceAt(x + dx / 2, z + dz / 2), ux = dx / L, uz = dz / L;
        if (!f) continue;
        if (f[0][f[1] + 10] >= 5000 || f[0][f[1] + 10] > .8) { shop = true; continue; } // a shop front or a modelled facade has its own door
        edges.push({ x, z, ux, uz, L, nx: sg * uz, nz: -sg * ux, f });
      }
      yield;
      const hangs = e => p => { const t = (p.x - e.x) * e.ux + (p.z - e.z) * e.uz, d = (p.x - e.x) * e.nx + (p.z - e.z) * e.nz; return t > 0 && t < e.L && d > -.6 && d < 2.2; };
      // a building with a door slab of civic-props.js gets its door and columns from house-walls.js
      const slab = edges.some(e => A.slabs.some(hangs(e)));
      if (!edges.length || slab && b.k !== 4) continue;
      for (const e of edges) {
        const mx = e.x + e.ux * e.L / 2, mz = e.z + e.uz * e.L / 2, on = p => { const t = (p.x - e.x) * e.ux + (p.z - e.z) * e.uz, d = (p.x - e.x) * e.nx + (p.z - e.z) * e.nz; return t > 0 && t < e.L && d > -.6 && d < 2.2 ? t : NaN; };
        e.glass = A.porch.filter(p => p.glass).map(on).find(t => t === t);
        const rd = st.nearestRoad?.(mx, mz, 60), far = rd ? Math.hypot(rd.x - mx, rd.z - mz) : 60, faces = rd && (rd.x - mx) * e.nx + (rd.z - mz) * e.nz > far * .5;
        let room = 0;
        for (const d of most > 1 ? [1.2, 2.4, 4, 7, 11, 17, 25, 34] : [1.2, 2.4, 4, 7, 11]) { if (!free(mx + e.nx * d, mz + e.nz * d)) break; room = d; }
        e.faces = faces;
        e.score = (e.glass === undefined ? 0 : 60) + Math.min(e.L, 30) * .3 + (faces ? 8 - far * .15 : -3) + room * .5;
        // A long side on a square gets a whole entrance, also where shops line the other sides.
        e.back = trade && shop && !(e.L > (most > 1 ? 12 : 25) && room > 6);
        if (trade && shop) e.score = room + Math.min(e.L, e.back ? 10 : 40) * .1 + (faces && !e.back ? 5 - far * .15 : 0);
        if (room < 2.4 || shop && !trade) e.score = -99; // the back of a building with shops needs none
      }
      const kind = trade ? 7 : b.k;
      const seed = Math.round((b.x0 + b.x1) * 2) * 7919 + Math.round((b.z0 + b.z1) * 2);
      const first = out.length;
      // The yard side of a school. Tall blocks of this kind are often academies and offices.
      const tall = b.top - H((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2);
      if (b.k === 4 && !shop && area > 700 && tall > 9 && tall < 22) for (const e of edges) {
        let room = e.L < 24 ? 0 : 1;
        if (room) for (const d of [3, 6, 10, 15, 22]) { if (![.3, .5, .7].every(t => free(e.x + e.ux * e.L * t + e.nx * d, e.z + e.uz * e.L * t + e.nz * d))) break; room = d; }
        if (room > 9) e.main = Math.min(e.L, 60) * .2 + room * .4 - (e.faces ? 6 : 0);
      }
      const yard = edges.reduce((a, e) => e.main > (a?.main ?? 0) ? e : a, null);
      if (slab && !yard) continue;
      if (yard) edges.sort((p, q) => q.score - p.score).unshift(yard);
      search: for (const e of yard ? edges.slice(0, slab ? 1 : 5) : edges.sort((p, q) => q.score - p.score).slice(0, most > 1 ? 24 : 3)) {
        const bay = e === yard && out.length === first;
        if (e.score < -50) { if (yard) continue; break; }
        if (yard && out.slice(first).some(q => Math.cos(q.yaw - Math.atan2(e.nx, e.nz)) > .7)) continue;
        if (most > 1 && (e.L < 12 || out.slice(first).some(q => Math.cos(q.yaw - Math.atan2(e.nx, e.nz)) > .7))) continue;
        const { back } = e, B = bayLines(...e.f, e.x, e.z, e.ux, e.uz, e.L), mid = e.glass ?? e.L / 2;
        let list = back ? backSpots(B, e.L).slice(0, 14) : (bay ? spots(B, e.L, mid, 3.4, 3) : spots(B, e.L, mid)).slice(0, 14);
        // under a canopy the entrance stays under it, even if a window has to give way
        const under = !back && e.glass !== undefined;
        if (under) { list = list.filter(q => Math.abs(q[0] - mid) + q[1] < 2.5); list.push([mid, 1.95]); }
        for (const [s, half, , fill] of list) {
          yield;
          const x = e.x + e.ux * s, z = e.z + e.uz * s, at = (a, d) => [x + e.ux * a + e.nx * d, z + e.uz * a + e.nz * d];
          const ys = [-half, -half / 2, 0, half / 2, half].flatMap(a => [H(...at(a, .3)), H(...at(a, .9))]), y = Math.max(...ys) + .02, drop = y - Math.min(...ys);
          if (!(drop < (bay ? 1.3 : .9))) continue;
          const wall = b.top - (b.ridge ? b.ridge[4] : 0) - y;
          if (wall < (back ? 2.8 : 3.3)) continue;
          const top = back ? BACK_TOP : under ? headLine(B.rows, y, 2.7, 2.5, 2.8) : headLine(B.rows, y, b.k === 5 ? 3.4 : 3.15, 2.85, Math.min(3.7, wall - .35));
          if (![.5, 1.3, 2.4].every(d => [-half, 0, half].every(a => free(...at(a, d))))) continue;
          const off = p => [(p.x - x) * e.ux + (p.z - z) * e.uz, (p.x - x) * e.nx + (p.z - z) * e.nz];
          if (signs.hit(x, z, e.nx, e.nz, y, y + top + .3, half + .1)) continue;
          if (A.walls.some(p => { const [a, d] = off(p); return Math.abs(a) < half + p.s[0] / 2 && d > 0 && d < 2.6; })) continue;
          if (A.porch.some(p => { const [a, d] = off(p); return Math.abs(d) < 2.5 && (p.glass ? Math.abs(a) > 1.2 && Math.abs(a) < half + 4.5 : Math.abs(a) < half + 2.6); })) continue;
          const yaw = Math.atan2(e.nx, e.nz);
          if (A.units.some(p => hung({ x, y, z, yaw }, half, top, p))) continue;
          if ((st.collider.nearbyProps?.({ x, z }) || []).some(p => {
            if (p.top < y + .3) return false;
            const [a, d] = off({ x: (p.x0 + p.x1) / 2, z: (p.z0 + p.z1) / 2 }), ex = (p.x1 - p.x0) / 2, ez = (p.z1 - p.z0) / 2;
            return Math.abs(a) < half + .1 + ex * Math.abs(e.ux) + ez * Math.abs(e.uz) && Math.abs(d - .8) < .9 + ex * Math.abs(e.nx) + ez * Math.abs(e.nz);
          })) continue;
          const rd = st.nearestRoad?.(...at(0, 1), 40);
          if (rd && Math.hypot(rd.x - at(0, 1)[0], rd.z - at(0, 1)[1]) < rd.w / 2 + .1) continue;
          const boxes = back ? backBoxes(seed, drop, fill, wallTone(...e.f)) : frontBoxes(kind, half, top, seed, drop, under ? -1 : 0, B.brick), more = bay && half > 1.6 && stairBay(half, top, wall, seed, drop);
          out.push({ x, y, z, yaw, k: b.k, back, half, top, B: more ? [...boxes, ...more.B] : boxes, far: !!more, clock: more?.clock });
          if (out.length - first === (yard ? 2 : most)) break search;
          break;
        }
      }
    }
    return out;
  }

  function draw(px, pz) {
    const R = low || G().mobile?.lowSpecActive ? FAR_LOW : FAR, near = [];
    for (const t of tiles.values()) for (const q of t.list || []) { const d = Math.hypot(q.x - px, q.z - pz); if (d < (q.back ? R * .6 : q.far ? R * FAR_BAY / FAR : R)) near.push([d, q]); }
    near.sort((a, b) => a[0] - b[0]);
    let n = 0;
    const hour = clockHour() ?? 10 + 1 / 6;
    const box = (c, sx, sy, sz) => { M.scale(S.set(sx, sy, sz)).toArray(PM, n * 16); PC.set(c, n * 3); n++; };
    // the poles of civic-props.js: 0.15 x 9 x 0.15 m, those of school yards carry a radius of 0
    const row = [];
    for (const p of G().civicProps?.items || []) {
      if (!(p.s && p.s[0] === .15 && p.s[1] === 9 && p.s[2] === .15 && p.r === undefined)) { row.length = 0; continue; }
      row.push(p);
      if (row.length < 3) continue;
      if (Math.hypot(p.x - px, p.z - pz) < R) for (const [x, y, z, yaw, c, depth] of flags(row)) if (n < MAX) { M.makeRotationY(yaw).setPosition(x, y, z); box(c, 1.05, .7, depth); }
      row.length = 0;
    }
    for (const [d, q] of near) for (const [x, y, z, sx, sy, sz, c, roll, close] of q.clock && d < R ? [...q.B, ...clockHands(q.clock, hour)] : q.B) {
      if (n >= MAX || close > 0 && d > NEAR || close >= 0 && d > R) continue;
      // half round: smooth paint without the rust of street furniture (box-surface.js)
      M.makeRotationZ(roll + Math.PI).setPosition(x, y, z).premultiply(T.makeRotationY(q.yaw).setPosition(q.x, q.y, q.z)); box(c, sx, sy, sz);
    }
    stats.fronts = near.length; stats.boxes = n; stats.list = near.map(a => a[1]);
    if (n || pool) (pool ||= boxPool(THREE, scene)).set('civic-fronts', PM, PC, n);
  }

  function pump() {
    raf = 0;
    const g = G(), st = g?.streamer, P = g?.camera?.position;
    if (dead || !P || !st?.collider?.byChunk || !g.heightAt || !g.civicProps) return;
    const t0 = performance.now(), items = g.civicProps.items, rev = signsRev(st), bases = globalThis.__koopGates?.tables || 0;
    let changed = false;
    const WIDE = low || g.mobile?.lowSpecActive ? FAR : 160;
    const X0 = Math.floor((P.x - WIDE) / 500), X1 = Math.floor((P.x + WIDE) / 500), Z0 = Math.floor((P.z - WIDE) / 500), Z1 = Math.floor((P.z + WIDE) / 500);
    for (const [k, t] of tiles) if (t.tx < X0 || t.tx > X1 || t.tz < Z0 || t.tz > Z1 || relief.faces(k) !== t.F || st.collider.byChunk.get(k) !== t.own) { tiles.delete(k); changed = true; }
    for (let tx = X0; tx <= X1; tx++) for (let tz = Z0; tz <= Z1; tz++) {
      const k = tx + ',' + tz, F = relief.faces(k), own = st.collider.byChunk.get(k), t = tiles.get(k);
      if (!F || !own || g.manifest?.chunks && !g.manifest.chunks[k]) continue; // schools and offices outside Seoul: props/school-yards.js, civic-sites.js
      // The old entrances stay until the new list is there.
      if (!t) tiles.set(k, { tx, tz, F, own, items, rev, look: t0 + 3000, sum: sum(tx, tz), bases, job: compute(tx, tz, F, own), list: null });
      else if (t.bases !== bases) { t.bases = bases; t.job = compute(tx, tz, F, own); }
      else if (!t.job && (t.items !== items || t.rev !== rev || t0 > t.look)) {
        t.items = items; t.rev = rev; t.look = t0 + 3000; // the models of rooftops.js load on their own
        const v = sum(tx, tz);
        if (v !== t.sum || t.list.some(q => clash(q, wallSigns(st), g.wallUnits?.items || []))) { t.sum = v; t.job = compute(tx, tz, F, own); }
      }
    }
    work: for (const t of tiles.values()) while (t.job) {
      const r = t.job.next();
      if (r.done) { t.job = null; t.list = r.value; changed = true; }
      if (performance.now() - t0 > 1.5) { if (t.job) raf = nextTurn(pump); break work; }
    }
    const next = Math.round(P.x / 8) + ',' + Math.round(P.z / 8) + ',' + Math.floor((clockHour() ?? 0) * 60);
    if (changed || next !== key) { key = next; draw(P.x, P.z); }
    stats.ms = Math.max(stats.ms, performance.now() - t0);
  }
  const timer = setInterval(() => { if (!raf && !dead) raf = nextTurn(pump); }, 500);
  return {
    dispose() {
      dead = true; clearInterval(timer); dropTurn(raf); tiles.clear();
      if (pool) { pool.clear('civic-fronts'); pool.release(); pool = null; }
      delete scene.userData.civicFronts;
    },
  };
}
