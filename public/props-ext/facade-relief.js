// Real window depth on the walls near the camera: recessed glass, reveals, frame bars and projecting sills.
//   The wall shader paints windows on flat quads. Within reach() this module reads the same window grid from the wall mesh, sets the
//   bit of each finished 32 m cell so that the shader cuts the openings out (scripts/patches/facade-openings.mjs), and draws the
//   parts in the holes. The glass keeps the wall's material, colour and uv, so reflections, blinds and night lights stay the same.
//   The pane's own shader draws the joinery in metres: an outer frame, sashes on two tracks that overlap in the middle, an insect
//   screen over one half, and a fixed light behind the transom. It costs no triangles. Which building has white PVC, silver or
//   bronze aluminium frames is an estimate from its seed.
//   Beyond it, and from storey 12 up, the painted windows remain, so far streets and tower tops cost nothing extra.
//   Estimates: recess, sill and frame sizes come from the wall class, not from a survey of each building.
//   Drawing: one instance per window, two instanced meshes (full parts close by, fewer parts further away). The picture reads only
//   those near the view (view-cull.js).
//   The idea of cutting openings and shading the reveals follows the open bikenyc facade code. Everything here is written anew
//   for this game's window grid.
//   The flat ground floors of workshops get their bays from workshop-fronts.js, the brick around converted shop fronts comes from
//   cafe-fronts.js, the open bays of car repair and hardware shops from garages.js, the rooms of laundries from laundries.js. All are drawn by the same two meshes.
import { bared, cafeFronts, cafePieces } from './cafe-fronts.js';
import { garageFronts, garagePieces, garages } from './garages.js';
import { aptSide, aptWall, schemeOf } from '../structs/house-types.js';
import { coins, LAUNDRY, LAUNDRY_KIT, laundryFronts, laundryPieces } from './laundries.js';
import { COARSE, cullToView, texel } from './view-cull.js';
import { GARAGE, WORK, WORKS, collector, isBay as isWorkBay, workBays } from './workshop-fronts.js';
export const CELL = 32, STRIDE = 24, FACE = 22;
// Storeys with real windows. The shader cuts the same ones (fl<12. in the wall shader).
export const STOREYS = 12;
const MARGIN = 16, NEAR = 40, MAX_NEAR = 7000, MAX_FAR = 26000, EDGE = .01;
// Metres to which windows get real depth, by quality level. ?relief=40 (or any number from 16) sets it for a comparison.
export const reach = (quality, asked) => asked >= 16 ? Math.min(+asked, 120) : quality === 'med' ? 48 : 84;
const cl = (v, a, b) => v < a ? a : v > b ? b : v;

// Openings per wall class, as fractions of a bay and a storey. The same numbers as in the wall shader.
// 0 dark curtain wall, 1 render or tile, 2 ribbon window, 3 apartment, 4 brick, 5 office thirds, 6 metal panel, 7 upright piers, 8 columns of a new apartment tower (its bedrooms: openWidth)
export const FRAME = [.07, .21, .02, .12, .24, .09, .12, .18, .10]; export const SILL = [.16, .23, .24, .41, .23, .20, .24, .24, .26], LINTEL = [.90, .80, .79, .82, .79, .84, .76, .92, .82];
// recess, sill projection (m), upright bars and rail (fractions of the bay and storey, -1 = none), metal brightness
const PART = [
  [.12, 0, .5, -1, .245, .05], [.18, .07, .5, -1, .64, .30], [.16, .05, .5, -1, .245, .09], [.17, .06, .37, .63, -1, .34],
  [.20, .08, .5, -1, -1, .30], [.15, .05, .3333, .6667, .245, .07], [.14, .04, .5, -1, .245, .10], [.24, 0, -1, -1, .245, .05], [.16, 0, .5, -1, -1, .10]];
// Round to tens first, as in the wall shader. A value just below 6000 still has no window override.
const windowPattern = D => Math.round(D / 10) % 100;
// Apartment towers built since about 2015, the same numbers as estateWide and estateTone in the wall shader.
// scheme: number of the paint of an older block (house-types.js), -1 for every other wall.
export const openWidth = (c, bay, scheme = -1) => c === 8 && (bay + 1 & 3) > 1 ? .27 : c === 3 && scheme >= 0 ? aptSide(bay) : FRAME[c];
const DARK = [[.088, .093, .10], [.118, .102, .09], [.074, .086, .108]], FOOT = [.23, .215, .195];
export function estateTone(rgb, D, bay, row) {
  const plan = windowPattern(D), q = bay & 3, dark = DARK[D < 6500 ? 0 : D < 7500 ? 1 : 2], edge = q === 0 || q === 3;
  if (row < 3) return rgb.map((v, i) => v * .2 + FOOT[i] * .8);
  if (plan === 9) return edge ? rgb : rgb.map(v => v * .6);
  if (plan === 10) return edge ? dark.map(v => v * 1.35) : rgb;
  return q === 1 ? dark : rgb;
}

// Frame finish of a building: 1 white PVC, 2 silver aluminium, 3 bronze aluminium, 4 charcoal. Offices (+8) have fixed panes, not sashes.
export function frameFinish(c, seed) {
  const q = sample(seed, -53, -59);
  if (c === 0 || c === 5 || c === 7) return q < .3 ? 10 : 12;
  if (c === 2 || c === 6) return q < .25 ? 1 : q < .6 ? 2 : 4;
  return q < .5 ? 1 : q < .68 ? 2 : q < .9 ? 3 : 4;
}
const STONE = [.46, .45, .43], METAL = [.2, .21, .225], HEADSTONE = [.27, .245, .215];

// the same unsigned hash as t45Sample in the shader
export function sample(seed, bay, row) {
  let h = Math.imul(seed + 1, 73856093) ^ Math.imul(bay, 19349663) ^ Math.imul(row, 83492791);
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  return ((h ^ (h >>> 15)) & 65535) / 65536;
}
const CHEER = [[.212, .451, .665], [.275, .651, .468], [.888, .637, .147], [.888, .381, .451], [.871, .366, .111], [.485, .381, .693], [.117, .533, .552], [.879, .838, .686]];
const BRICKS = [[.4, .133, .076], [.279, .071, .043], [.349, .133, .087], [.428, .218, .119]];
// The stone foot, 1 m high, hides more than half of a window: it is left out. top = its upper edge over the ground at the middle of the bay.
// On a slope the foot would cut a window at a slant, so its lower edge is level, 1 m above the highest ground of the bay. climb = metres per bay.
// The same rule as 'buried windows' in the wall shader (scripts/patches/facade-openings.mjs).
export const buried = (top, height, climb = 0) => top < 1 + .5 * (height + Math.abs(climb));
// Wall class and body colour, including the regional recolouring outside Seoul (r12Rg). base = world height of the ground there.
export function wallClass(r, g, b, D, seed, x, z, base) {
  if (D >= 5500 && D < 8500) {
    const windows = windowPattern(D); // the registered window pattern, else the usual one of the cladding
    return [windows > 8 ? 8 : windows ? windows - 1 : D < 6500 ? 6 : D < 7500 ? 1 : 4, r, g, b];
  }
  const rb = (r - b) / Math.max(r + g + b, 1e-4), px = Math.floor(x / 100), pz = Math.floor(z / 100);
  if (!(px > -194 && px < 188 && pz > -150 && pz < 163)) {
    const i = Math.floor(sample(seed, -37, -41) * 8);
    if (rb >= .125) {
      if (px > 1633 && px < 2067 && pz > 2403 && pz < 2870 && sample(seed, -29, -31) < .7 && base > 18 + sample(seed, -43, -47) * 20) return [1, ...CHEER[i]];
    } else if (rb < -.075 && sample(seed, -29, -31) < .6) return [4, ...BRICKS[i & 3]];
  }
  return [rb < -.055 ? cladClass(rb) : rb < .018 ? 5 : rb < .048 ? 3 : rb < .088 ? 1 : rb < .125 ? 2 : 4, r, g, b];
}
// plant floors with louvres have no windows
export function louvre(c, row) {
  if (c === 3 || c === 4 || c === 6 || c === 8) return false;
  const k = c === 5 ? 4 : (c * 2 + 1) % 5, r0 = 20 + k;
  return row >= r0 && (row - r0) % (22 + k) < .5;
}
// Shop and office blocks whose base colour is bluish: ivory tile, granite, metal panel, brown tile, charcoal (estimated shares).
// The colour itself picks the finish, so walls, roof edges and window reveals agree. Same table as claddingOf in the wall shader.
const CLAD = [[0, .5, .45, .375], [.16, .4, .39, .37], [.34, .44, .455, .47], [.5, .42, .36, .29], [.66, .24, .25, .26], [.8, .2, .135, .095], [.92, .1, .11, .12], [1.15, .09, .112, .144]];
// Some take another street finish instead, and one of four window layouts, by the fine digits of the same hue (streetFinish and
// cladClass in the wall shader): white render, bare concrete, near-black tile, perforated sheet in silver and dark, deep green tile.
const STREET = [[.10, .64, .635, .615], [.19, .37, .365, .35], [.26, .07, .075, .08], [.33, .47, .48, .49], [.36, .13, .135, .14], [.40, .10, .145, .12]];
const fine = (h, k) => h * k - Math.floor(h * k);
export const cladClass = h => { const f = fine(h, 611); return f < .4 ? 0 : f < .62 ? 5 : f < .82 ? 1 : 2; };
export function cladding(r, g, b) {
  const h = (r - b) / Math.max(r + g + b, 1e-4), q = -h * 10 - .55, f = fine(h, 1733), s = STREET.find(c => f < c[0]);
  if (s) return s.slice(1);
  return CLAD.findLast(c => !c[0] || q >= c[0]).slice(1);
}
// The other shop buildings: granite slabs, small tile and sheet metal, again picked by the hue of the base colour (estimated
// colours and shares). Same table as finishOf in the wall shader.
const FINISH = [[-1, .43, .45, .47], [-.04, .15, .152, .155], [-.015, .46, .455, .445], [.003, .6, .6, .575],
  [.048, .52, .505, .475], [.062, .58, .555, .495], [.0676, .60, .57, .505], [.0707, .50, .505, .495], [.074, .52, .475, .43], [.088, .5, .48, .45],
  [.1, .26, .165, .125], [.112, .47, .405, .32]];
export function finish(r, g, b) {
  const s = r + g + b, h = (r - b) / Math.max(s, 1e-4), k = cl(.45 + .3 * s, .6, 1.1);
  return FINISH.findLast((c, i) => !i || h >= c[0]).slice(1).map(v => v * k);
}
// colour of the wall inside the opening (the shader's body colour without its fine pattern)
export function body(c, r, g, b, painted) {
  if (!painted && c !== 4 && (r - b) / Math.max(r + g + b, 1e-4) < -.055) return cladding(r, g, b);
  if (!painted && (c === 5 || c === 2 || c === 1)) return finish(r, g, b);
  const k = c === 4 ? .88 : 1;
  return c === 1 ? [r * .96, g * .94, b * .9] : [r * k, g * k, b * k];
}

// Parking openings of villas on pillars: the same marks as in the wall shader (parking bay in wall.1.1.glsl)
export const BAY = 9;
const isBay = (d, v0, v1, col, i) => Math.abs(d - 2) < .01 && Math.abs(v0 - .06) < 1e-3 && Math.abs(v1 - .06) < 1e-3 &&
  Math.abs(col[i * 3] - col[i * 3 + 1]) < .003 && Math.abs(col[i * 3 + 2] / Math.max(col[i * 3], 1e-3) - 1.053) < .02;

// The worker also emits individual roof triangles. A failed pair advances
// one triangle, not two. Preserve first-seen order for the parapet centre.
function quad(idx, i, q) {
  q[0] = idx[i];
  let count = 1;
  for (let k = 1; k < 6; k++) {
    const v = idx[i + k];
    let j = 0;
    while (j < count && q[j] !== v) j++;
    if (j < count) continue;
    if (count === 4) return false;
    q[count++] = v;
  }
  return count === 4;
}

// Window walls of one tile: upright quads whose u runs along the wall. Vertically stacked quads of one wall become one face,
// unless their storeys differ in height (the row above a shop front, src/chunk-worker.js).
//   face: x0 z0 x1 z1 y0 y1 u0 u1 v0 v1 D0 D1 (at y0) nx nz, colour at y0, colour at y1, seed, top of the roof edge above (or 0)
export function* wallFaces(pack, det, step = 4000) {
  const { pos, uv, col, detail, norm, idx } = pack, out = [], works = collector(), rails = yield* parapets(det, step), bays = [], D = v => detail ? detail[v] : 1e4;
  // One generator may be paused while a neighbouring tile is processed.
  // Keep its four corners and pending face private. Only this last face
  // can still be extended by an upper storey or a parapet. Retain its full
  // precision for comparisons, then pack completed rows in short pages.
  const q = [0, 0, 0, 0], pending = new Float64Array(FACE);
  const pageSize = Math.min(256, Math.floor(idx.length / 6)) * FACE;
  let last = null, page, used = 0;
  function flush() {
    if (!page || used === pageSize) {
      if (page) out.push(page);
      page = new Float32Array(pageSize);
      used = 0;
    }
    page.set(pending, used);
    used += FACE;
  }
  for (let i = 0, n = 0; i + 5 < idx.length;) {
    if (++n % step === 0) yield;
    // Roofs add single triangles, so quads do not start at every sixth index.
    const a = idx[i];
    if (!quad(idx, i, q)) { i += 3; continue; }
    i += 6;
    if (Math.abs(norm[a * 3 + 1]) > .3) continue;
    let lo = q[0], hi = q[0];
    for (const v of q) { if (pos[v * 3 + 1] < pos[lo * 3 + 1]) lo = v; if (pos[v * 3 + 1] > pos[hi * 3 + 1]) hi = v; }
    const y0 = pos[lo * 3 + 1], y1 = pos[hi * 3 + 1];
    if (y1 - y0 < .01) continue;
    let A, B, E, F;
    for (let k = 0; k < 4; k++) {
      const v = q[k], y = pos[v * 3 + 1];
      if (y - y0 < .001) { if (A === undefined) A = v; else B = v; }
      if (y1 - y < .001) { if (E === undefined) E = v; else F = v; }
    }
    if (B === undefined || F === undefined) continue;
    const nx = norm[a * 3], nz = norm[a * 3 + 2];
    // a runs to the left as seen from outside, so that along x up = outward
    if (pos[A * 3] * nz - pos[A * 3 + 2] * nx > pos[B * 3] * nz - pos[B * 3 + 2] * nx) { const t = A; A = B; B = t; }
    if (pos[E * 3] * nz - pos[E * 3 + 2] * nx > pos[F * 3] * nz - pos[F * 3 + 2] * nx) E = F;
    const u0 = uv[A * 2], u1 = uv[B * 2], v0 = uv[A * 2 + 1], v1 = uv[E * 2 + 1];
    if (isBay(D(A), v0, v1, col, A)) {
      // the sheet behind a parking opening: ends, ground height at both (uv.x), how far it stands back from the front of the pillars
      bays.push(pos[A * 3], pos[A * 3 + 2], pos[B * 3], pos[B * 3 + 2], u0, u1, nx, nz, y1 - Math.min(u0, u1) > 3.2 ? .8 : 0);
      continue;
    }
    if (detail && isWorkBay(col[A * 3], col[A * 3 + 2], u0, u1, detail[A])) { works.bay(pos[A * 3], pos[A * 3 + 2], pos[B * 3], pos[B * 3 + 2], y0, y1, nx, nz); continue; }
    works.wall(pos[A * 3], pos[A * 3 + 2], pos[B * 3], pos[B * 3 + 2], y0, y1, col[E * 3], col[E * 3 + 1], col[E * 3 + 2]);
    if (last && u1 === u0 && Math.abs(last[5] - y0) < .001 && last[0] === pos[A * 3] && last[1] === pos[A * 3 + 2] && last[2] === pos[B * 3] && last[3] === pos[B * 3 + 2]) {
      last[21] = Math.max(y1, rails((last[0] + last[2]) / 2, (last[1] + last[3]) / 2, y1));
      continue;
    }
    if (Math.abs(u1 - u0) < 5e-5 || v1 - v0 < 1e-4 || Math.abs(uv[E * 2] - u0) > .001 || Math.abs(uv[B * 2 + 1] - v0) > .001) continue;
    if (Math.abs(pos[A * 3] - pos[E * 3]) > .001 || Math.abs(pos[A * 3 + 2] - pos[E * 3 + 2]) > .001) continue;
    const D0 = detail ? detail[A] : 1e4, D1 = detail ? detail[B] : 1e4;
    if (D0 < -10 || D0 === 5000 || D0 > 8500) continue;
    if (last && Math.abs(last[5] - y0) < .001 && last[0] === pos[A * 3] && last[1] === pos[A * 3 + 2] && last[2] === pos[B * 3] && last[3] === pos[B * 3 + 2] && Math.abs(last[9] - v0) < .02 &&
      Math.abs((last[5] - last[4]) * (v1 - v0) - (y1 - y0) * (last[9] - last[8])) < .02 * (v1 - v0)) {
      // The lower band is only a darker foot. Keep the upper colour, which the wall class uses.
      last[5] = y1; last[9] = v1;
    } else {
      if (last) flush();
      last = pending;
      last[0] = pos[A * 3]; last[1] = pos[A * 3 + 2]; last[2] = pos[B * 3]; last[3] = pos[B * 3 + 2];
      last[4] = y0; last[5] = y1; last[6] = u0; last[7] = u1;
      last[8] = v0; last[9] = v1; last[10] = D0; last[11] = D1;
      last[12] = nx; last[13] = nz;
      for (let k = 0; k < 3; k++) last[14 + k] = col[A * 3 + k];
      last[20] = Math.max(0, Math.floor(v1 / 512) - 1) >> 1;
      last[21] = 0;
    }
    for (let k = 0; k < 3; k++) last[17 + k] = col[E * 3 + k];
  }
  if (last) flush();
  const F = new Float32Array(out.length * pageSize + used);
  out.forEach((p, i) => F.set(p, i * pageSize));
  if (page) F.set(page.subarray(0, used), out.length * pageSize);
  F.bays = new Float32Array(bays); // parking openings, BAY numbers each, for bay-guards.js
  F.works = works.done();
  return F;
}

// Tops of the solid roof parapets in the detail mesh, found by the middle of their outer face.
function* parapets(det, step) {
  const at = new Map(), q = [0, 0, 0, 0];
  for (let i = 0, n = 0; det && i + 5 < det.idx.length;) {
    if (++n % step === 0) yield;
    const { pos, idx, norm } = det;
    if (!quad(idx, i, q)) { i += 3; continue; }
    i += 6;
    if (Math.abs(norm[idx[i - 6] * 3 + 1]) > .3) continue;
    let x = 0, z = 0, lo = Infinity, hi = -Infinity;
    for (const v of q) { x += pos[v * 3] / 4; z += pos[v * 3 + 2] / 4; lo = Math.min(lo, pos[v * 3 + 1]); hi = Math.max(hi, pos[v * 3 + 1]); }
    if (Math.abs(hi - lo - 1.1) < .02) at.set(Math.round(x * 4) + ',' + Math.round(z * 4), hi);
  }
  return (x, z, top) => {
    for (const a of [0, -1, 1]) for (const b of [0, -1, 1]) { const y = at.get(Math.round(x * 4) + a + ',' + (Math.round(z * 4) + b)); if (Math.abs(y - top - 1) < .05) return y; }
    return top;
  };
}

// Windows of one face inside the square [cx, cx + CELL) x [cz, cz + CELL), with a margin so that a pixel on the seam always has its
// glass. Everything the shader cuts must get a pane, so clipped slivers are kept (without a sill or bars).
//   window: x z ax az | y0 y1 recess D | u0 v0 u1 v1 | colour, sill | reveal colour, metal | bar1 bar2 rail, thickness of the sill
// Copings, brick window heads and rain pipes use the same form with the glass left out.
export function faceWindows(F, o, cx, cz, emit) {
  const x0 = F[o], z0 = F[o + 1], dx = F[o + 2] - x0, dz = F[o + 3] - z0, y0 = F[o + 4], y1 = F[o + 5];
  const L = Math.hypot(dx, dz), u0 = F[o + 6], u1 = F[o + 7], du = u1 - u0, v0 = F[o + 8], v1 = F[o + 9];
  // part of the wall inside the cell
  let s0 = 0, s1 = 1;
  for (const [p, d, c] of [[x0, dx, cx], [z0, dz, cz]]) {
    const a = c - .1, b = c + CELL + .1;
    if (Math.abs(d) < 1e-6) { if (p < a || p > b) return; continue; }
    const t0 = (a - p) / d, t1 = (b - p) / d;
    s0 = Math.max(s0, Math.min(t0, t1)); s1 = Math.min(s1, Math.max(t0, t1));
  }
  if (s1 <= s0) return;
  // the part of the wall in this cell without the margin, for pieces that must not be drawn twice
  const inner = side => {
    let a = 0, b = 1;
    for (const [p, d, c] of [[x0, dx, cx], [z0, dz, cz]]) {
      if (Math.abs(d) < 1e-6) { if (p < c || p >= c + CELL) { a = 1; b = 0; } continue; }
      const t = (c - p) / d, u = (c + CELL - p) / d;
      a = Math.max(a, Math.min(t, u)); b = Math.min(b, Math.max(t, u));
    }
    return side ? b : a;
  };
  const D0 = F[o + 10], D1 = F[o + 11], over = D0 >= 5000, seed = F[o + 20];
  const base = y0 - D0, [c, r, g, b] = wallClass(F[o + 17], F[o + 18], F[o + 19], over ? D0 : 0, seed, x0, z0, base);
  const joinery = frameFinish(c, seed), P = PART[c], sill = SILL[c], lin = LINTEL[c], R = body(c, r, g, b, over || r !== F[o + 17]), H = (y1 - y0) / (v1 - v0);
  const scheme = c === 3 && !over ? schemeOf([r, g, b]) : -1;
  const named = over && windowPattern(D0) > 0; // a registered window pattern has no plant floor
  const block = Math.floor(v1 / 512), vb = block > 0 ? block * 512 + 16 : 0, ua = Math.min(u0 + du * s0, u0 + du * s1), ub = Math.max(u0 + du * s0, u0 + du * s1);
  // straight pieces: a ledge from s = a to b with its top at y, and an upright pipe
  const ledge = (a, b, y, out, thick, q) => emit(x0 + dx * a, z0 + dz * a, dx * (b - a), dz * (b - a), y, y, 0, 1e4, .06, .5, .06, .5, 0, 0, 0, out, q[0], q[1], q[2], 0, -1, -1, -1, thick);
  const t0 = Math.max(0, inner(0)), t1 = Math.min(1, inner(1));
  if (F[o + 21] && t1 > t0 && L > .6) ledge(t0, t1, F[o + 21] + .02, .05, 1.7, c === 1 || c === 3 || c === 4 ? STONE : METAL);
  if ((c === 1 || c === 3 || c === 4) && L > 5 && y1 - y0 > 5 && sample(seed, Math.round(x0 * 4), Math.round(z0 * 4)) < .6) {
    const t = .5 * Math.min(FRAME[c] * L / Math.abs(du), 1) / L;
    if (t >= t0 && t < t1) emit(x0 + dx * t, z0 + dz * t, dx / L * .001, dz / L * .001, y0, y1, 0, 1e4, .06, .5, .06, .5, 0, 0, 0, 0, 0, 0, 0, c === 4 ? .34 : .52, 0, -1, -1, 1);
  }
  const rowA = Math.floor(v0 - vb + 1e-3), rowB = Math.min(STOREYS - 1, Math.floor(v1 - vb - 1e-3));
  for (let bay = Math.floor(ua); bay <= Math.floor(ub); bay++) {
    // opening edges along the wall, left to right as seen from outside
    const fr = openWidth(c, bay, scheme);
    let sa = (bay + fr - u0) / du, sb = (bay + 1 - fr - u0) / du;
    if (sa > sb) { const t = sa; sa = sb; sb = t; }
    const cutL = sa < 0, cutR = sb > 1;
    sa = Math.max(sa, 0); sb = Math.min(sb, 1);
    if (sb <= sa || sb < s0 || sa > s1) continue;
    const e = EDGE / L, pa = cutL ? 0 : sa - e, pb = cutR ? 1 : sb + e, w = (pb - pa) * L;
    const uA = u0 + du * pa, uB = u0 + du * pb;
    // the wall is only cut from 1 m above the ground (the stone foot has no windows)
    const foot = over ? -1e9 : y0 + 1 - Math.min(D0 + (D1 - D0) * (bay - u0) / du, D0 + (D1 - D0) * (bay + 1 - u0) / du);
    for (let row = rowA; row <= rowB; row++) {
      if (!named && louvre(c, row)) continue;
      const at = q => y0 + (vb + row + q - v0) * H;
      if (!over && buried(at(lin) - y0 + D0 + (D1 - D0) * ((bay + .5 - u0) / du), (lin - sill) * H, (D1 - D0) / du)) continue;
      let ya = at(sill) - EDGE, yb = at(lin) + EDGE, open = 1;
      if (ya < y0) { ya = y0; open = 0; }
      if (ya < foot) ya = foot;
      if (yb > y1) yb = y1;
      if (yb - ya < .004) continue;
      const small = yb - ya < .5 || w < .35, bar = q => {
        if (q < 0 || small) return -1;
        const t = ((du < 0 ? bay + 1 - q : bay + q) - uA) / (uB - uA), k = du < 0 ? ((bay + 1 - q) - uA) / (uB - uA) : t;
        return k > .08 && k < .92 ? k : -1;
      };
      let rail = -1;
      // the shader's rail sits at .245 of the opening, the render class has its transom at .64 of the storey
      if (P[4] > 0 && !small) { const y = at(c === 1 ? P[4] : sill + P[4] * (lin - sill)); rail = (y - ya) / (yb - ya); if (rail < .08 || rail > .92) rail = -1; }
      const k = over ? 1 : cl((ya - (y0 + 3.2 - D0)) / 3.2 + 1, 0, 1); // foot shade of the painted wall
      const tone = c === 8 ? estateTone([r, g, b], D0, bay, row) : scheme >= 0 ? aptWall([r, g, b], scheme, bay, row) : R;
      const m = q => F[o + 14 + q] + (F[o + 17 + q] - F[o + 14 + q]) * k;
      emit(x0 + dx * pa, z0 + dz * pa, dx * (pb - pa), dz * (pb - pa), ya, yb, small ? .03 : P[0], over ? D0 : ya - y0 + D0 + (D1 - D0) * (pa + pb) / 2,
        uA, v0 + (ya - y0) / H, uB, v0 + (yb - y0) / H, m(0), m(1), m(2), open && !small ? P[1] : 0,
        tone[0], tone[1], tone[2], joinery, bar(P[2]), bar(P[3]), rail, 1);
      // stone head over a brick window
      const top = at(.87), mid = (pa + pb) / 2;
      if (c === 4 && !small && top < y1 && mid >= t0 && mid < t1) { const q = .3 / Math.abs(du); ledge(Math.max(0, mid - q), Math.min(1, mid + q), top, .03, .08 * H / .055, HEADSTONE); }
    }
  }
}

// One window in unit form. position = (s, t, kind), place = metres (along, up, out). An out of -1 means the depth of the glass.
//   kinds: 0 glass, 1 head, 2 bottom, 3 jambs, 4 and 5 upright bars, 6 rail, 7 sill
function template() {
  const P = [], N = [], O = [], I = [];
  const quad = (n, ...v) => { const b = P.length / 3; for (const [s, t, k, a, u, o] of v) { P.push(s, t, k); N.push(...n); O.push(a, u, o); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  quad([0, 0, 1], [0, 0, 0, 0, 0, -1], [1, 0, 0, 0, 0, -1], [1, 1, 0, 0, 0, -1], [0, 1, 0, 0, 0, -1]);
  quad([0, -1, 0], [0, 1, 1, 0, 0, -1], [1, 1, 1, 0, 0, -1], [1, 1, 1, 0, 0, 0], [0, 1, 1, 0, 0, 0]);
  quad([0, 1, 0], [0, 0, 2, 0, 0, 0], [1, 0, 2, 0, 0, 0], [1, 0, 2, 0, 0, -1], [0, 0, 2, 0, 0, -1]);
  quad([1, 0, 0], [0, 0, 3, 0, 0, 0], [0, 0, 3, 0, 0, -1], [0, 1, 3, 0, 0, -1], [0, 1, 3, 0, 0, 0]);
  quad([-1, 0, 0], [1, 0, 3, 0, 0, -1], [1, 0, 3, 0, 0, 0], [1, 1, 3, 0, 0, 0], [1, 1, 3, 0, 0, -1]);
  // projecting sill: front, top, underside, ends. Its top slopes outwards a little.
  const e = .05, h = -.055;
  quad([0, 0, 1], [0, 0, 7, -e, h, 1], [1, 0, 7, e, h, 1], [1, 0, 7, e, -.008, 1], [0, 0, 7, -e, -.008, 1]);
  quad([0, 1, 0], [0, 0, 7, -e, -.008, 1], [1, 0, 7, e, -.008, 1], [1, 0, 7, e, .012, 0], [0, 0, 7, -e, .012, 0]);
  quad([0, -1, 0], [0, 0, 7, -e, h, 0], [1, 0, 7, e, h, 0], [1, 0, 7, e, h, 1], [0, 0, 7, -e, h, 1]);
  const simple = I.length;
  quad([-1, 0, 0], [0, 0, 7, -e, h, 0], [0, 0, 7, -e, h, 1], [0, 0, 7, -e, -.008, 1], [0, 0, 7, -e, .012, 0]);
  quad([1, 0, 0], [1, 0, 7, e, h, 1], [1, 0, 7, e, h, 0], [1, 0, 7, e, .012, 0], [1, 0, 7, e, -.008, 1]);
  const a = .024, d = .028, f = .04; // the upright bars stop at the outer frame
  for (const k of [4, 5]) {
    quad([0, 0, 1], [0, 0, k, -a, f, d], [0, 0, k, a, f, d], [0, 1, k, a, -f, d], [0, 1, k, -a, -f, d]);
    quad([-1, 0, 0], [0, 0, k, -a, f, 0], [0, 0, k, -a, f, d], [0, 1, k, -a, -f, d], [0, 1, k, -a, -f, 0]);
    quad([1, 0, 0], [0, 0, k, a, f, d], [0, 0, k, a, f, 0], [0, 1, k, a, -f, 0], [0, 1, k, a, -f, d]);
  }
  quad([0, 0, 1], [0, 0, 6, 0, -a, .036], [1, 0, 6, 0, -a, .036], [1, 0, 6, 0, a, .036], [0, 0, 6, 0, a, .036]);
  quad([0, 1, 0], [0, 0, 6, 0, a, .036], [1, 0, 6, 0, a, .036], [1, 0, 6, 0, a, 0], [0, 0, 6, 0, a, 0]);
  quad([0, -1, 0], [0, 0, 6, 0, -a, 0], [1, 0, 6, 0, -a, 0], [1, 0, 6, 0, -a, .036], [0, 0, 6, 0, -a, .036]);
  return { P, N, O, I, simple };
}
export const TEMPLATE = template();

const HEAD = `attribute vec3 place;attribute vec4 iAt,iRise,iUv,iTint,iBody,iBars;`;
const PLACE = `
float rK=position.z,rS=position.x,rT=position.y,rOut=place.z<0.?-iRise.z:place.z;
bool rGone=false;
if(rK>3.5&&rK<5.5){rS=rK<4.5?iBars.x:iBars.y;rGone=rS<0.;rOut-=iRise.z;}
else if(rK>5.5&&rK<6.5){rT=iBars.z;rGone=rT<0.;rOut-=iRise.z;}
else if(rK>6.5){rGone=iTint.w<=0.;rOut*=iTint.w;}
vec2 rAx=iAt.zw/max(length(iAt.zw),1e-4);
vec3 rPos=vec3(iAt.xy+iAt.zw*rS+rAx*place.x+vec2(-rAx.y,rAx.x)*rOut,0.).xzy;
rPos.y=mix(iRise.x,iRise.y,rT)+place.y*(rK>6.5?iBars.w:1.);
if(rGone)rPos=vec3(iAt.x,iRise.x,iAt.y);
vec3 rNor=vec3(rAx*normal.x+vec2(-rAx.y,rAx.x)*normal.z,normal.y).xzy;`;
const SURFACE = `
bool rGlass=rK<.5;
vec2 rUv=rGlass?mix(iUv.xy,iUv.zw,vec2(rS,rT)):vec2(.06,.5);
float rDet=!rGlass?1e4:iRise.w>=5000.?iRise.w:iRise.w+rT*(iRise.y-iRise.x);
float rIn=place.z<0.?1.:0.;
vec3 rCol=rGlass?iTint.rgb:rK<1.5?iBody.rgb*mix(.74,.5,rIn):rK<2.5?iBody.rgb*mix(.98,.76,rIn):rK<3.5?iBody.rgb*mix(.94,.66,rIn)
:rK<6.5?vec3(.96,.99,1.02)*min(iBody.w,.5):iRise.y<=iRise.x?iBody.rgb:iBody.r-iBody.b>.125*(iBody.r+iBody.g+iBody.b)?vec3(.27,.245,.215):iBody.rgb*.72+.1;
vPane=vec4(rS*length(iAt.zw),rT*(iRise.y-iRise.x),length(iAt.zw),iRise.y-iRise.x);
// a reveal: which way its wall faces, for BOUNCE, and in y the number and colour of the wall, which pick its bricks
if(rK>.5&&rK<3.5)vPane=vec4(-rAx.y,floor(max(0.,floor(iUv.y/512.)-1.)*.5)*128.+floor(iBody.r*83.),rAx.x,-1.);
vJoin=vec4(iBars.xyz,iBody.w<1.||rK>.5&&rK<3.5||rK>6.5?0.:rGlass?iBody.w:-iBody.w);`;
// The joinery, back to front. p and the profiles are in metres. Layers further back shift with the view.
const JOINERY = `
varying vec4 vPane,vJoin;
float jIn(float d,float a){return clamp(d/a+.5,0.,1.);}
// x = inside the sash, y = its glass
vec2 jSash(vec2 p,vec4 r,vec2 b,vec2 a){
vec2 d=min(p-r.xy,r.zw-p);
return vec2(jIn(d.x,a.x)*jIn(d.y,a.y),jIn(d.x-b.x,a.x)*jIn(d.y-b.y,a.y));
}
void jLay(inout vec4 c,vec2 s,vec3 tone){c=mix(c,vec4(tone,1.),s.x-s.y);}`;
const frames = () => '\n' + LAUNDRY + WORKS + `if(abs(vJoin.w)>.5){
float jT=mod(abs(vJoin.w),8.);
vec3 tone=jT<1.5?vec3(.7,.69,.66):jT<2.5?vec3(.36,.37,.38):jT<3.5?vec3(.105,.068,.045):vec3(.05,.053,.058);
vec4 c=vec4(tone,1.);
float net=0.,dim=1.;
if(vJoin.w>.5){
vec2 p=vPane.xy,q=vPane.zw,a=max(fwidth(p),vec2(.0008));
float F=min(.04,.1*min(q.x,q.y)),h=.026;
vec3 e=normalize(cameraPosition-vR01W);
vec2 sl=clamp(vec2(dot(e,wT),e.y)/max(.2,dot(e,rN)),-2.5,2.5);
bool slide=vJoin.w<8.&&vJoin.x>=0.,tr=vJoin.z>=0.;
float yT=vJoin.z*q.y;
vec4 z=vec4(F,F,q-F);
// the fixed light is the smaller part beside the transom
if(tr){if(vJoin.z>.5)z.w=yT-h;else z.y=yT+h;}
c.a=0.;
if(slide){
vec2 b=vec2(.052,.06),p1=p-sl*.055,p2=p-sl*.02;
float m1=vJoin.x*q.x,m2=vJoin.y*q.x;
vec4 back=vec4(z.x,z.y,m1+h,z.w),front=vec4(m1-h,z.y,vJoin.y>=0.?m2+h:z.z,z.w);
vec2 s=jSash(p1,back,b,a);
jLay(c,s,tone*.62);
if(vJoin.y>=0.)jLay(c,jSash(p1,vec4(m2-h,z.yzw),b,a),tone*.62);
// shadow of the front sash on the pane behind it
dim*=1.-.5*jIn(m1-h-p.x,a.x)*(1.-smoothstep(0.,.09,m1-h-p.x));
if(vJoin.y>=0.)dim*=1.-.5*jIn(p.x-m2-h,a.x)*(1.-smoothstep(0.,.09,p.x-m2-h));
s=jSash(p2,front,b,a);
c.a*=1.-s.y;
jLay(c,s,tone*.86);
// insect screen on the outer track, over the sash behind (most homes)
if(w2<.78){
s=jSash(p,vec4(z.x,z.y,m1-h+.012,z.w),vec2(.02),a);
net=s.y*(1.-c.a);
c.rgb=mix(c.rgb,vec3(.09,.095,.1),s.y*.35);
jLay(c,s,tone*.95);
}
}
// outer frame, transom and fixed mullions. The groove beside them is dark.
vec2 o=min(p,q-p);
float gap=min(o.x,o.y)-F;
if(tr)gap=min(gap,abs(p.y-yT)-h);
if(!slide){if(vJoin.x>=0.)gap=min(gap,abs(p.x-vJoin.x*q.x)-h);if(vJoin.y>=0.)gap=min(gap,abs(p.x-vJoin.y*q.x)-h);}
float w=max(a.x,a.y),solid=1.-jIn(gap,w),groove=max(0.,1.-solid-jIn(gap-.007,w)); // its share of the pixel, else thin broken black lines from afar
c.rgb=mix(c.rgb,tone*.22,groove);c.a=max(c.a,groove*.9);
c=mix(c,vec4(tone*mix(1.,.6,smoothstep(q.y-.12,q.y,p.y)),1.),solid);
dim*=1.-.45*smoothstep(q.y-.22,q.y-F,p.y);
}
diffuseColor.rgb=mix(diffuseColor.rgb*dim,vec3(.075,.08,.085),net*.5);
diffuseColor.rgb=mix(diffuseColor.rgb,c.rgb,c.a);
wLight*=(1.-c.a)*dim*(1.-.62*net);
wWm*=1.-c.a;
wRg=.5;wMt=jT<1.5?0.:.18;
wQb=wQt=stMix=0.;stRough=.5;wallSlope=vec2(0.);sillProfile=vec3(0.);
}
`;
// In full sun the wall round an opening throws light into it. Without that a reveal turned from the sun is black beside a bright wall.
// 11 percent of the sun on the wall is an estimate. Whether a neighbour shades the wall is not asked.
const BOUNCE = `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
if(vPane.w<-.5)reflectedLight.indirectDiffuse+=directionalLights[0].color*max(0.,dot((viewMatrix*vec4(vPane.x,0.,vPane.z,0.)).xyz,directionalLights[0].direction))*.11*diffuseColor.rgb;
#endif`;
const SHAPE = '\n#define position rPos\n#define normal rNor\n', LOOK = '#define uv rUv\n#define color rCol\n#define surfaceDetail rDet\n';
const main = (src, code) => src.replace(/void main\(\)\s*\{/, m => HEAD + '\n' + m + code);

// The parts are done with a tile's walls. The city empties them once the graphics card has them too (src/spent.js).
// Only the previous tile is visible during a replacement. When there is no
// predecessor the new walls and their windows must both wait for presentation.
const shownTile = e => e?.waiting ? e.back : e;
const drain = (R, e) => { for (const pack of e.walls) R.wasRead?.(pack); e.walls = null; };

export function createFacadeRelief({ THREE }, scene) {
  const Q = new URLSearchParams(globalThis.location?.search), G = () => globalThis.__game;
  if (Q.get('relief') === '0') return { faces: () => null, dispose() {} };
  const T3 = globalThis.__koopLib?.T3, Inst = new THREE.InstancedMesh(new THREE.BufferGeometry(), undefined, 1).instanceMatrix.constructor;
  const tiles = new Map(), cells = new Map(), queue = [];
  const stats = globalThis.__reliefStats = { faces: 0, cells: 0, near: 0, far: 0, on: 0, ms: 0 };
  let sets = null, mat = null, job = null, lastX = NaN, lastZ = NaN, lastRange = 0, dirty = true, plan = true, seen = false, dead = false, ox = 0, oz = 0, raf = 0;

  function geometry(count, max) {
    const g = new THREE.BufferGeometry(), t = TEMPLATE;
    g.setAttribute('position', new THREE.Float32BufferAttribute(t.P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(t.N, 3));
    g.setAttribute('place', new THREE.Float32BufferAttribute(t.O, 3));
    g.setIndex(t.I.slice(0, count));
    const at = ['iAt', 'iRise', 'iUv', 'iTint', 'iBody', 'iBars'].map(n => {
      const a = new Inst(new Float32Array(max * 4), 4);
      a.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute(n, a);
      return a;
    });
    // The bundle leaves InstancedBufferGeometry out. The renderer only reads these two fields.
    g.isInstancedBufferGeometry = true;
    g.instanceCount = 0;
    return { g, at, max };
  }
  function build(wall) {
    mat = wall.clone();
    mat.userData.extra = true; // the wall has painted windows until the parts are there
    mat.defines = { ...mat.defines, FACADE_RELIEF: 1 };
    mat.onBeforeCompile = (s, r) => { wall.onBeforeCompile(s, r); s.vertexShader = main('varying vec4 vPane,vJoin;\n' + s.vertexShader, PLACE + SURFACE + SHAPE + LOOK);
      // The wall paints its bars in short form (street-facades.mjs). Here the pane is glass throughout and the joinery is laid over it.
      const at = '#include <roughnessmap_fragment>', i = s.fragmentShader.indexOf(at);
      if (i > 0) s.fragmentShader = JOINERY + '\n' + s.fragmentShader.slice(0, i).replace('wWm=gMk*wFc;', 'gMk=1.;wWm=wFc;') + frames() + s.fragmentShader.slice(i);
      s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', BOUNCE).replace(/void main\(\)/, m => GARAGE + LAUNDRY_KIT + m); // its helpers use the noise of the wall shader
    };
    const key = wall.customProgramCacheKey();
    mat.customProgramCacheKey = () => key + '-relief7';
    let depth = null;
    if (T3?.MeshDepthMaterial) {
      depth = new T3.MeshDepthMaterial({ depthPacking: 3201 });
      depth.onBeforeCompile = s => { s.vertexShader = main(s.vertexShader, PLACE + 'vec2 rUv=vec2(0.);' + SHAPE + '#define uv rUv\n'); };
      depth.customProgramCacheKey = () => 'facade-relief-depth1';
    }
    sets = [geometry(TEMPLATE.I.length, MAX_NEAR), geometry(TEMPLATE.simple, MAX_FAR)].map((s, i) => {
      const m = new THREE.Mesh(s.g, mat);
      m.name = 'facade-relief-' + (i ? 'far' : 'near');
      m.frustumCulled = false; m.receiveShadow = true; m.castShadow = !!depth && !i; // past NEAR a reveal's shadow is thinner than a texel
      if (depth) m.customDepthMaterial = depth;
      if (m.castShadow) m.userData.still = { version: 0 }; // the sun's shadow of them is kept from frame to frame (still-shadow.js)
      m.raycast = () => {};
      // Bars and rails stand 2 to 3 cm in front of the pane: no shadow in a map of 14 cm points (with it 60 to 150
      // of 680,000 pixels differ, by 5 of 255 at most). The opening and its sill keep theirs.
      m.onBeforeShadow = (renderer, object, camera, light) => { if (texel(renderer, light) >= COARSE) s.g.setDrawRange(0, TEMPLATE.simple); };
      m.onAfterShadow = () => s.g.setDrawRange(0, Infinity);
      // Three calls this also when the shader is still being built and the parts are left out (src/zero-hitch.js). The walls were cut then,
      // and for up to half a minute every opening near the player was a hole through the building.
      m.onBeforeRender = () => { seen ||= G()?.zeroHitch?.drawnOnce?.(m) ?? true; };
      scene.add(m);
      // x z ax az, y0 y1 recess: the opening, with the depth of the glass, the reach of the sill and the height of a coping round it
      const [at, rise, , , , bars] = s.at, tint = s.at[3];
      const cull = cullToView(scene, m, { count: () => s.g.instanceCount, boxOf(i, b) {
        const o = i * 4, A = at.array, R = rise.array, w = .3 + Math.abs(R[o + 2]) + Math.abs(tint.array[o + 3]), h = .3 + .06 * Math.abs(bars.array[o + 3]);
        b[0] = Math.min(A[o], A[o] + A[o + 2]) - w; b[3] = Math.max(A[o], A[o] + A[o + 2]) + w; b[2] = Math.min(A[o + 1], A[o + 1] + A[o + 3]) - w; b[5] = Math.max(A[o + 1], A[o + 1] + A[o + 3]) + w;
        b[1] = Math.min(R[o], R[o + 1]) - h; b[4] = Math.max(R[o], R[o + 1]) + h;
      } });
      return { ...s, m, cull };
    });
  }
  // The wall's textures arrive late and its light settings follow the time of day.
  function follow(wall) {
    let changed = false;
    for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'envMap']) if (mat[k] !== wall[k]) { mat[k] = wall[k]; changed = true; }
    for (const k of ['emissiveIntensity', 'envMapIntensity', 'roughness', 'metalness']) mat[k] = wall[k];
    if (changed) mat.needsUpdate = true;
  }

  const bit = (mask, x, z, on) => { const i = (z & 15) * 16 + (x & 15); if (on) mask[i >> 5] |= 1 << (i & 31); else mask[i >> 5] &= ~(1 << (i & 31)); };
  const ck = (x, z) => x + ',' + z;
  function drop(c, mask) { if (c.on) { bit(mask, c.x, c.z, false); c.on = false; dirty = true; } }

  // index the faces by the cells they cross
  function indexed(F) {
    const by = new Map();
    for (let o = 0; o < F.length; o += FACE) {
      const a = Math.floor((Math.min(F[o], F[o + 2]) - .1) / CELL), b = Math.floor((Math.max(F[o], F[o + 2]) + .1) / CELL);
      const c = Math.floor((Math.min(F[o + 1], F[o + 3]) - .1) / CELL), d = Math.floor((Math.max(F[o + 1], F[o + 3]) + .1) / CELL);
      for (let x = a; x <= b; x++) for (let z = c; z <= d; z++) { const k = ck(x, z); (by.get(k) || by.set(k, []).get(k)).push(o); }
    }
    return by;
  }
  function* cell(c) {
    const runs = [], data = [];
    let n = 0;
    for (const t of tiles.values()) for (const o of t.by?.get(ck(c.x, c.z)) || []) {
      const F = t.F, first = n;
      faceWindows(F, o, c.x * CELL, c.z * CELL, (...w) => { w.length = STRIDE; for (const v of w) data.push(v); n++; });
      if (n > first) runs.push(first, n, F[o + 12], F[o + 13], F[o] * F[o + 12] + F[o + 1] * F[o + 13], 0);
      yield;
    }
    // The bays of workshops. They lie in front of the flat wall, so nothing is cut for them.
    const H = G()?.heightAt;
    if (H) for (const t of tiles.values()) for (let W = t.F?.works, o = 0; o < W?.length; o += WORK) {
      const first = n;
      if (Math.max(W[o], W[o + 2]) < c.x * CELL || Math.min(W[o], W[o + 2]) > (c.x + 1) * CELL || Math.max(W[o + 1], W[o + 3]) < c.z * CELL || Math.min(W[o + 1], W[o + 3]) > (c.z + 1) * CELL) continue;
      workBays(W, o, c.x * CELL, c.z * CELL, CELL, H, (...w) => { for (const v of w) data.push(v); n++; });
      if (n > first) runs.push(first, n, W[o + 7], W[o + 8], W[o] * W[o + 7] + W[o + 1] * W[o + 8], 1); // no bars and rails: the short form will do
      yield;
    }
    for (const t of tiles.values()) if (t.cafe?.length) cafePieces(t.cafe, c.x * CELL, c.z * CELL, CELL, (nx, nz, ...w) => { for (const v of w) data.push(v); runs.push(n, ++n, nx, nz, w[0] * nx + w[1] * nz, 1); });
    for (const t of tiles.values()) if (t.garage?.size) garagePieces(t.garage, c.x * CELL, c.z * CELL, CELL, (nx, nz, ...w) => { for (const v of w) data.push(v); runs.push(n, ++n, nx, nz, w[0] * nx + w[1] * nz, 1); });
    for (const t of tiles.values()) if (t.wash?.size) laundryPieces(t.wash, c.x * CELL, c.z * CELL, CELL, (nx, nz, ...w) => { for (const v of w) data.push(v); runs.push(n, ++n, nx, nz, w[0] * nx + w[1] * nz, 1); });
    c.again = false;
    c.data = new Float32Array(data); c.runs = runs; c.n = n; c.fresh = true; dirty = true;
  }

  // What the real signs of a tile say about its shop fronts
  function* tenants(t, g) {
    const { tx, tz } = t.e, geo = t.e.group?.userData.shopGeo, { rects, signInfo } = t.signs.userData, near = g.streamer.collider?.byChunk?.get(ck(tx, tz)) || [];
    const cafe = yield* cafeFronts(t.F, geo, rects || [], tx, tz);
    const porches = near.flatMap(b => b.porch ? [b.porch] : []), garage = g.heightAt ? yield* garageFronts(geo, signInfo, tx, tz, g.heightAt, porches) : new Map();
    return { ...cafe, garage, wash: yield* laundryFronts(geo, signInfo, tx, tz, porches, [garage, cafe.bays]) };
  }

  let atX = NaN, atZ = NaN;
  function publish(px, pz, mask) {
    atX = px; atZ = pz;
    // nearest cells first, windows facing away left out. MARGIN covers the camera's own movement until the next pass.
    const list = [...cells.values()].filter(c => c.fresh && c.n >= 0).sort((a, b) => a.d - b.d), fill = [0, 0];
    for (const c of list) {
      const near = c.d < NEAR && fill[0] + c.n <= MAX_NEAR ? 0 : 1;
      if (fill[1] + c.n > MAX_FAR) { drop(c, mask); c.held = false; continue; }
      for (let i = 0; i < c.runs.length; i += 6) {
        const a = c.runs[i], b = c.runs[i + 1], s = c.runs[i + 5] || near, set = sets[s];
        let n = fill[s];
        if (px * c.runs[i + 2] + pz * c.runs[i + 3] < c.runs[i + 4] - 10) continue;
        for (let j = a; j < b; j++, n++) {
          const o = j * STRIDE;
          for (let k = 0; k < 6; k++) { const A = set.at[k].array, p = n * 4, q = o + k * 4; A[p] = c.data[q]; A[p + 1] = c.data[q + 1]; A[p + 2] = c.data[q + 2]; A[p + 3] = c.data[q + 3]; }
          set.at[0].array[n * 4] -= ox; set.at[0].array[n * 4 + 1] -= oz;
        }
        fill[s] = n;
      }
      c.held = true;
    }
    sets.forEach((set, i) => {
      set.g.instanceCount = fill[i]; set.cull.changed(); if (set.m.userData.still) set.m.userData.still.version++;
      set.m.visible = fill[i] > 0;
      for (const a of set.at) { a.clearUpdateRanges(); a.addUpdateRange(0, fill[i] * 4); a.needsUpdate = true; }
    });
    stats.near = fill[0]; stats.far = fill[1]; stats.cells = list.length;
  }

  function tick(budget = 2) {
    const g = G(), st = g?.streamer, R = st?.relief;
    if (!R || dead) return;
    const low = !(Q.get('relief') >= 1) && (Q.get('lowspec') === '1' || g.mobile?.lowSpecActive || g.env?.quality === 'low');
    garages.show(!low); coins.show(!low);
    if (low) {
      for (const c of cells.values()) drop(c, R.mask);
      cells.clear(); plan = true;
      if (job?.c) job = null;
      for (const s of sets || []) { s.g.instanceCount = 0; s.m.visible = false; }
      // A device that never drew the parts has no use for the wall data. Others may get their quality back.
      if (!sets) for (const e of R.tiles.values()) if (e.walls) drain(R, e);
      return;
    }
    if (globalThis.__koopRush) return;
    if (!sets) build(R.wall);
    const range = reach(g.env?.quality, Q.get('relief')), keep = range + MARGIN;
    if (range !== lastRange) { lastRange = range; plan = dirty = true; }
    follow(R.wall);
    const cam = g.camera.position, px = cam.x, pz = cam.z, t0 = performance.now();
    if (Math.abs(px - ox) > 2048 || Math.abs(pz - oz) > 2048) {
      ox = Math.round(px / 512) * 512; oz = Math.round(pz / 512) * 512; dirty = true;
      for (const s of sets) { s.m.position.set(ox, 0, oz); s.m.updateMatrixWorld(true); }
    }
    // Tiles: take over the wall mesh of each near tile, and let go of tiles that were replaced or unloaded.
    const touch = t => { for (const k of t.by?.keys() || []) { const c = cells.get(k); if (c) { drop(c, R.mask); cells.delete(k); plan = dirty = true; } } };
    for (const [k, t] of tiles) {
      if (shownTile(R.tiles.get(k)) !== t.e) {
        touch(t); tiles.delete(k); bared.set(k); garages.set(k); coins.set(k);
        if (job?.t === t || job?.cafe === t) job = null;
      }
    }
    for (const [k, tile] of R.tiles) {
      const e = shownTile(tile);
      if (!e?.walls || tiles.get(k)?.e === e) continue;
      if (g.streamer?.korea?.north?.plain?.(e.tx, e.tz)) { drain(R, e); continue; } // estimated houses keep their painted windows
      tiles.set(k, { e, F: null, by: null });
    }
    // Which cells should exist
    if (!(Math.abs(px - lastX) + Math.abs(pz - lastZ) < 6)) { lastX = px; lastZ = pz; plan = dirty = true; }
    const dist = (x, z) => Math.hypot(Math.max(0, x * CELL - px, px - (x + 1) * CELL), Math.max(0, z * CELL - pz, pz - (z + 1) * CELL));
    if (plan) {
      plan = false;
      for (const [k, c] of cells) { c.d = dist(c.x, c.z); if (c.d > keep) { drop(c, R.mask); cells.delete(k); if (job?.c === c) job = null; } }
      const r = Math.ceil(range / CELL), cx = Math.floor(px / CELL), cz = Math.floor(pz / CELL);
      for (let x = cx - r; x <= cx + r; x++) for (let z = cz - r; z <= cz + r; z++) {
        const k = ck(x, z), d = dist(x, z);
        if (d <= range && !cells.has(k)) cells.set(k, { x, z, d, on: false, fresh: false, held: false, n: 0, runs: [], data: null });
      }
    }
    // The signs of a tile come after its walls. They tell which shop fronts are free for cafe-fronts.js.
    for (const t of tiles.values()) if (t.F && t.e.signMesh && t.signs !== t.e.signMesh && !job) {
      t.signs = t.e.signMesh;
      job = { cafe: t, it: tenants(t, g) };
    }
    // Work: the nearest tile without faces first, then the nearest cell without windows
    while (performance.now() - t0 < budget) {
      if (!job) {
        let best = null, bd = Infinity;
        for (const t of tiles.values()) if (!t.F) { const d = Math.max(Math.abs(px - (t.e.tx + .5) * 500), Math.abs(pz - (t.e.tz + .5) * 500)); if (d < bd) { bd = d; best = t; } }
        if (best && bd < 480) job = { t: best, it: wallFaces(...best.e.walls) };
        else {
          let c = null;
          for (const q of cells.values()) if ((!q.fresh || q.again) && (!c || q.d < c.d)) c = q;
          if (c) job = { c, it: cell(c) };
          else if (best) job = { t: best, it: wallFaces(...best.e.walls) };
          else break;
        }
      }
      const r = job.it.next();
      if (r.done) {
        if (job.t) { const t = job.t; t.F = r.value; t.by = t.F.by = indexed(t.F); drain(R, t.e); stats.faces += t.F.length / FACE; touch(t); dirty = true; }
        if (job.cafe) {
          const t = job.cafe, { pieces, bays, spots, garage, wash } = r.value, geo = t.e.group?.userData.shopGeo;
          if (pieces.length || t.cafe?.length) for (const k of new Set([...t.cafe || [], ...pieces].map(p => ck(Math.floor((p[0] + p[2] / 2) / CELL), Math.floor((p[1] + p[3] / 2) / CELL))))) { const c = cells.get(k); if (c) c.again = true; }
          t.cafe = pieces; bared.set(t.e.tx + ',' + t.e.tz, spots);
          if (geo && (bays.size || geo.userData.cafe)) geo.userData.cafe = bays; // read by shop-frames.js and shop-words.js
          for (const q of new Set([...t.garage?.values() || [], ...garage.values(), ...t.wash?.values() || [], ...wash.values()].map(q => ck(Math.floor(q.cx / CELL), Math.floor(q.cz / CELL))))) { const c = cells.get(q); if (c) c.again = true; }
          t.garage = garage;
          if (geo && (garage.size || geo.userData.garage)) geo.userData.garage = garage; // the same readers
          garages.set(t.e.tx + ',' + t.e.tz, garage);
          // Coin laundries never close: the layers of the shop front read that from the list the all-night stores are in.
          t.wash = wash; coins.set(t.e.tx + ',' + t.e.tz, wash);
          if (geo) for (const w of wash.values()) if (w.coin) (geo.userData.open ||= new Set()).add(w.open);
          stats.laundries = (stats.laundries || 0) + wash.size;
          stats.cafes = (stats.cafes || 0) + bays.size;
        }
        job = null;
        if (cells.size === 0) break;
      }
    }
    if (dirty) { publish(px, pz, R.mask); R.at.set(px, pz); dirty = false; }
    // Cut the walls only once the parts have been drawn, and never where a loaded tile's walls were not read (still coming in,
    // simplified for the distance, or loaded before this module). A cut without parts is a hole through the building.
    const unread = [];
    for (const [k, tile] of R.tiles) {
      const e = shownTile(tile), t = tiles.get(k);
      if (!e || (t?.F && t.e === e)) continue;
      for (const b of e.facades || []) if (b && b[0] < px + keep && b[3] > px - keep && b[2] < pz + keep && b[5] > pz - keep) unread.push(b);
    }
   
    if (seen) for (const c of cells.values()) {
      const ready = c.fresh && c.held && c.n > 0 && !unread.some(b => b[0] < (c.x + 1) * CELL && b[3] > c.x * CELL && b[2] < (c.z + 1) * CELL && b[5] > c.z * CELL);
      if (ready) stats.on++; if (ready !== c.on) { bit(R.mask, c.x, c.z, ready); c.on = ready; }
    }
    stats.ms = Math.max(stats.ms * .98, performance.now() - t0);
  }
  stats.tick = tick; // for headless pictures, where frames are too slow to finish the work in small steps
  const loop = () => { if (dead) return; raf = requestAnimationFrame(loop); tick(); };
  // A teleport or a photo view moves the camera after this frame's tick. Catch up before the walls are drawn.
  const before = scene.onBeforeRender;
  scene.onBeforeRender = function (r, s, camera, ...rest) {
    if (!dead && camera === G()?.camera && sets && Math.hypot(camera.position.x - atX, camera.position.z - atZ) > 9) tick(0);
    return before?.call(this, r, s, camera, ...rest);
  };
  if (typeof requestAnimationFrame === 'function') raf = requestAnimationFrame(loop);
  const facesOf = k => tiles.get(k)?.F || null;
  stats.of = facesOf; // for floor-signs.js, which is made elsewhere
  return {
    tick, stats,
    faces: facesOf, // wall faces of a tile "x,z", for house-gates.js
    dispose() {
      dead = true; cancelAnimationFrame?.(raf);
      const mask = G()?.streamer?.relief?.mask;
      if (mask) mask.fill(0);
      for (const s of sets || []) { s.cull.dispose(); s.m.removeFromParent(); s.g.dispose(); s.m.customDepthMaterial?.dispose(); }
      mat?.dispose();
    },
  };
}
