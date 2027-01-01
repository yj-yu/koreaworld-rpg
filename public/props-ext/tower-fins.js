// Real mullions and floor bars on glass towers near the camera.
//   The glass shader paints a grid of bays (about 1.6 m) and storeys on flat walls, in one of five styles picked by the tint.
//   By day the shader (px.1.1.glsl, office skins) also gives each tower its own glass tint, slab panels and piers. The panels end at
//   the painted rail (.27 of a storey, .195 on green glass), where the floor bars below sit. Estimates (추정).
//   This module reads the same walls and puts one long box along each painted mullion line, so the grid stands out from the glass.
//   The painted grid stays underneath. Beyond RANGE only it remains.
//   At street level the grid used to run straight into the pavement. The ground storey now has a stone foot, stone piers every five
//   bays, a band over the lobby and one entrance per building on the wall that faces the widest near road: a revolving door between
//   two pairs of swing doors under a canopy, or one pair of doors on a short wall or away from the road. Its other sides
//   that open onto a street or a square have a pair of swing doors. On a slope the doors open onto a level landing with steps down to the lower side.
//   Estimates (추정): where the entrances are, all sizes and stone colours. The name plate carries no name, because none is known.
//   After dark the entrance is lit as at real offices: lamps in the canopy and their light on its underside, a lit plate, and warm
//   light on the pavement, the steps and the piers through the lamp light map (app-ext/street-glow.js), so no lamp is added to the scene.
//   Where rooftops.js has a glass canopy, the doors go under it. Walls with shops and buildings with a modelled porch keep what they
//   have. Nothing here is solid.
//   The outline: a metal cap over the pale band at the top of the glass and a cover on each outer corner, with their joints. They are
//   few and large, so they reach further than the bars. Their sizes and colours are estimates too.
//   Estimates: how far the bars stand out is typical for each style, not a survey of the building.
//   Drawing: one instanced box mesh, one draw call.
import { FACE, reach, wallFaces } from './facade-relief.js';
import { shopFronts } from './shop-frames.js';
import { isBldg, pip } from './alley-life.js';
import { boxList, createBoxSet, partsOff } from './box-set.js';
import { dropTurn, nextTurn } from '../lib/build-turn.js';

export const MAX = 8000;
const STEP = 8, FAR = 2.8, MAX_EDGE = 900; // the caps reach FAR times as far as the bars, the corner covers 1.8 times
// Per style: [bays between uprights, width, depth], [storeys between floor bars, place in the storey, height, depth], colour.
// The colours follow the painted frames, a little lighter because the boxes also get real shading.
export const STYLES = [
  { up: [1, .07, .14], across: [1, .275, .05, .07], tint: [.15, .16, .175] }, // dark blue grid
  { up: null, across: [1, .195, .084, .05], tint: [.27, .28, .27] },          // green glass, joints flush, thin floor rails
  { up: [2, .46, .18], across: [1, .275, .05, .06], tint: [.085, .072, .06] },// bronze with broad piers
  { up: [1, .10, .20], across: [1, .275, .05, .08], tint: [.36, .38, .41] },  // silver fins
  { up: [1, .05, .07], across: [3, .02, .20, .24], tint: [.17, .185, .21] },  // ledge on every third floor
];
export function towerStyle(r, g, b) {
  const s = Math.max(r + g + b, 1e-4);
  return g / s > .35 ? 1 : b / s > .49 ? 4 : r / s >= .285 ? 3 : r / s >= .25 ? 2 : 0;
}

// Parts of [y0, y1] left free by the sign boards [y0, y1], from the bottom up. Scraps under half a metre are dropped.
// A board past y1 is not on this stretch (the same plane runs on to other buildings), so it must not pull a part out to itself.
export function between(y0, y1, boards) {
  const out = [];
  for (const [a, b] of [...boards].sort((p, q) => p[0] - q[0])) {
    // a board further along may hang on another building in the same line
    if (a >= y1) break;
    if (a - y0 > .5) out.push([y0, a]);
    y0 = Math.max(y0, b);
  }
  if (y1 - y0 > .5) out.push([y0, y1]);
  return out;
}

// Most nearby signs are on a different wall. Reject those signs
// before unpacking a row for every post, mullion and lobby in range.
function onWall(sign, x, z, nx, nz) {
  return sign[5] * nx + sign[6] * nz > .9 && Math.abs((sign[0] - x) * nx + (sign[1] - z) * nz) < 1;
}

// Boxes of one wall within range of the camera. o = offset of the face in F (see wallFaces).
// signs: boards near the camera as [x, z, y0, y1, half width, nx, nz, shop door?]. An upright stops at a board instead of cutting through its name.
export function faceFins(F, o, px, pz, range, add, signs = []) {
  const x0 = F[o], z0 = F[o + 1], dx = F[o + 2] - x0, dz = F[o + 3] - z0, L = Math.hypot(dx, dz), rx = dx / L, rz = dz / L;
  const nx = F[o + 12], nz = F[o + 13], y0 = F[o + 4], y1 = F[o + 5], u0 = F[o + 6], du = F[o + 7] - u0, v0 = F[o + 8], v1 = F[o + 9];
  const block = Math.floor(v1 / 512), out = (px - x0) * nx + (pz - z0) * nz;
  // balcony glass has no block number, and a wall seen from behind is hidden by its own building
  if (block < 1 || out < -STEP || out > range || y1 - y0 < 3 || L < 1) return;
  const at = (px - x0) * rx + (pz - z0) * rz, half = Math.sqrt(range * range - out * out);
  const a = Math.max(0, at - half), b = Math.min(L, at + half);
  if (b - a < .3) return;
  const { up, across, tint: [r, g, c] } = STYLES[towerStyle(F[o + 17], F[o + 18], F[o + 19])];
  const boards = [];
  let openings;
  for (const sign of signs) {
    if ((!up && !sign[7]) || !onWall(sign, x0, z0, nx, nz)) continue;
    const [x, z, low, high, hw] = sign;
    if (!(hw > .3 && low < y1 && high > y0)) continue;
    const s = (x - x0) * rx + (z - z0) * rz;
    if (up) boards.push([s, hw, low - .03, high + .03]);
    if (sign[7]) (openings ||= []).push([s - hw, s + hw, low, high]);
  }
  if (up) {
    const [every, w, d] = up, ua = u0 + du * a / L, ub = u0 + du * b / L;
    for (let u = Math.ceil(Math.min(ua, ub) / every) * every; u <= Math.max(ua, ub); u += every) {
      const s = (u - u0) / du * L;
      // the corner itself gets a bar no wider than the wall
      if (s < w / 2 - .001 || s > L - w / 2 + .001) continue;
      let cut;
      for (const board of boards) if (Math.abs(board[0] - s) < board[1] + w / 2)
        (cut ||= []).push([board[2], board[3]]);
      if (!cut) add(x0 + rx * s, (y0 + y1) / 2, z0 + rz * s, rx, rz, nx, nz, w, y1 - y0, d, r, g, c);
      else for (const [p, q] of between(y0, y1, cut))
        add(x0 + rx * s, (p + q) / 2, z0 + rz * s, rx, rz, nx, nz, w, q - p, d, r, g, c);
    }
  }
  const [every, place, h, d] = across, H = (y1 - y0) / (v1 - v0), vb = block * 512 + 16;
  for (let row = Math.max(0, Math.floor(v0 - vb)); vb + row + place < v1; row++) {
    if (row % every || !row) continue;
    const y = y0 + (vb + row + place - v0) * H;
    if (y - h / 2 <= y0 || y + h / 2 >= y1) continue;
    // On a steep street a shop sill can stand well above the foot of the wall.
    let cut;
    if (openings) for (const f of openings) if (f[2] < y + h / 2 && f[3] > y - h / 2) (cut ||= []).push(f);
    if (!cut) add(x0 + rx * (a + b) / 2, y, z0 + rz * (a + b) / 2, rx, rz, nx, nz, b - a, h, d, r, g, c);
    else for (const [p, q] of between(a, b, cut))
      add(x0 + rx * (p + q) / 2, y, z0 + rz * (p + q) / 2, rx, rz, nx, nz, q - p, h, d, r, g, c);
  }
}

// Outline of the glass walls of one tile, once per tile.
//   solid(x, z): top of the building that stands there, -Infinity without one.
//   wall: [offset in F, cap on top, how far the cap runs past the start and the end, corner covers as [at the end of the wall, y0, y1, run past the corner]]
const BAND = .9; // height of the pale band above the glass (src/chunk-worker.js)
export const CAP = .125, POST = .145; // depths, by which the shader tells the parts
export function* towerEdges(F, solid = () => -Infinity) {
  const starts = new Map(), walls = new Map(), key = (x, z) => Math.round(x * 10) + ',' + Math.round(z * 10);
  for (let o = 0; o < F.length; o += FACE) {
    if (F[o + 9] < 512) continue;
    const k = key(F[o], F[o + 1]);
    (starts.get(k) || starts.set(k, []).get(k)).push(o);
  }
  let n = 0;
  for (const list of starts.values()) for (const o of list) {
    if (!(++n & 15)) yield;
    const nx = F[o + 12], nz = F[o + 13], mx = (F[o] + F[o + 2]) / 2, mz = (F[o + 1] + F[o + 3]) / 2, y1 = F[o + 5], top = y1 + BAND;
    // no cap where the wall goes on above or a neighbour stands against it
    const on = F[o + 5] - F[o + 4] > 1 && !list.some(q => q !== o && Math.abs(F[q + 4] - y1) < .1 && key(F[q + 2], F[q + 3]) === key(F[o + 2], F[o + 3])) &&
      solid(mx - nx * .4, mz - nz * .4) < top + 1.5 && solid(mx + nx * .4, mz + nz * .4) < y1;
    walls.set(o, [o, on, 0, 0, []]);
  }
  for (const [o, w] of walls) {
    if (!(++n & 15)) yield;
    for (const q of starts.get(key(F[o + 2], F[o + 3])) || []) {
      const v = walls.get(q), nx = F[o + 12], nz = F[o + 13], mx = F[q + 12], mz = F[q + 13];
      if (q === o || Math.floor(F[o + 9] / 512) !== Math.floor(F[q + 9] / 512)) continue;
      // turn between the two walls, positive on an outer corner
      const turn = Math.atan2(-((F[q + 2] - F[q]) * nx + (F[q + 3] - F[q + 1]) * nz) / Math.hypot(F[q + 2] - F[q], F[q + 3] - F[q + 1]), nx * mx + nz * mz);
      if (turn <= 0) continue;
      const past = Math.min(1.2, Math.tan(Math.min(turn, 2) / 2));
      if (w[1] && v[1] && Math.abs(F[o + 5] - F[q + 5]) < .1) w[3] = v[2] = past;
      // rounded walls of many short pieces need no cover
      const y0 = Math.max(F[o + 4], F[q + 4]), y1 = Math.min(F[o + 5], F[q + 5]);
      if (turn < .5 || y1 - y0 < 2 || solid(F[q] + (nx + mx) * .3, F[q + 1] + (nz + mz) * .3) > (y0 + y1) / 2) continue;
      w[4].push([true, y0, y1, past]); v[4].push([false, y0, y1, past]);
    }
  }
  return [...walls.values()].filter(w => w[1] || w[4].length);
}
const edgeColors = STYLES.map(({ tint }) => {
  const cap = tint.map((v, i) => [.34, .365, .39][i] * .75 + v * .25);
  return { cap, lip: cap.map(v => v * 1.12), post: tint.map(v => v * 1.05) };
});

// Many towers end in a solid storey, a screen of sheet metal before the machines on the roof. Metres of glass it hides, 0 for most.
// Which ones, and how high, is an estimate; the block number decides, so all walls of a tower agree.
export function crownOf(F, o) {
  const block = Math.floor(F[o + 9] / 512), H = (F[o + 5] - F[o + 4]) / (F[o + 9] - F[o + 8]), pick = (block - 1 >> 1) * .569840 % 1;
  return F[o + 9] - block * 512 - 16 < 6 || !(H > 2.5 && H < 6) || pick > .5 ? 0 : (pick < .3 ? 1 : .5) * H;
}
// Boxes of the outline of one wall. crown: share of the solid storey to draw, less and less toward the end of the range. signs: as for faceFins, a corner cover stops at a board.
export function edgeParts(F, [o, cap, before, after, posts], add, signs = [], crown = 1) {
  const x0 = F[o], z0 = F[o + 1], dx = F[o + 2] - x0, dz = F[o + 3] - z0, L = Math.hypot(dx, dz), rx = dx / L, rz = dz / L, nx = F[o + 12], nz = F[o + 13], y1 = F[o + 5];
  const colors = edgeColors[towerStyle(F[o + 17], F[o + 18], F[o + 19])];
  const put = (a, b, low, high, d, c) => add(x0 + rx * (a + b) / 2, (low + high) / 2, z0 + rz * (a + b) / 2, rx, rz, nx, nz, b - a, high - low, d, ...c);
  if (cap) {
    put(-before * CAP, L + after * CAP, y1 - .04 - crown * crownOf(F, o), y1 + BAND - .15, CAP, colors.cap);
    put(-before * .26, L + after * .26, y1 + BAND - .15, y1 + BAND + .015, .26, colors.lip);
  }
  for (const [end, low, high, past] of posts) {
    const w = Math.min(.24, L / 3), a = end ? L - w : -past * POST, b = end ? L + past * POST : w, boards = [];
    for (const sign of signs) {
      if (!onWall(sign, x0, z0, nx, nz)) continue;
      const [x, z, y, up, hw] = sign;
      if (Math.abs((x - x0) * rx + (z - z0) * rz - (a + b) / 2) < hw + (b - a) / 2) boards.push([y - .03, up + .03]);
    }
    if (boards.length) {
      for (const [p, q] of between(low, high, boards)) put(a, b, p, q, POST, colors.post);
    } else if (high - low > .5) put(a, b, low, high, POST, colors.post);
  }
}

// The street side of one wall, or null for an upper volume, a very uneven street or a wall without a real lobby storey.
//   height(x, z): ground. Lines s are metres along the wall, u the painted bays.
export function lobbyWall(F, o, height) {
  const x0 = F[o], z0 = F[o + 1], dx = F[o + 2] - x0, dz = F[o + 3] - z0, L = Math.hypot(dx, dz), block = Math.floor(F[o + 9] / 512);
  const du = F[o + 7] - F[o + 6], v0 = F[o + 8], vb = block * 512 + 16, H = (F[o + 5] - F[o + 4]) / (F[o + 9] - v0);
  if (block < 1 || L < .4 || v0 > vb + .3 || Math.abs(du) < .5 || H < 3 || F[o + 9] < vb + 2) return null;
  const w = { x0, z0, rx: dx / L, rz: dz / L, nx: F[o + 12], nz: F[o + 13], L, block, bay: L / Math.abs(du), top: F[o + 4] + (vb + 1 - v0) * H, tint: F.slice(o + 17, o + 20) };
  // the first painted mullion line on the wall
  w.first = (du > 0 ? Math.ceil(F[o + 6] - 1e-4) - F[o + 6] : F[o + 6] - Math.floor(F[o + 6] + 1e-4)) * w.bay;
  w.ground = (s, d = .35) => height(x0 + w.rx * s + w.nx * d, z0 + w.rz * s + w.nz * d);
  for (const t of [0, .25, .5, .75, 1]) { const h = w.top - w.ground(L * t); if (!(h > .9 && h < 8.5)) return null; }
  return w;
}
// Ground at both ends and the middle of an entrance. Its floor is level with the highest of them.
const spot = (w, [s]) => [w.x0 + w.rx * s, w.z0 + w.rz * s];
const doorGround = (w, [s, n]) => [-1, 0, 1].map(d => w.ground(s + d * n * w.bay / 2));
// Middle of the entrance on a wall: [s, bays wide (4 or 2)] or null. It moves aside when something stands in front of the middle.
// A level place comes first, then a slope that a landing can take up, then a wall whose lowest storey lies too deep in the ground for a door.
//   clear(s, half): nothing in front of [s - half, s + half]. mid: where to look first
export function doorPlace(w, grand, clear = () => true, mid = w.L / 2) {
  const at = (n, k, slope, room) => {
    const half = n * w.bay / 2, s = w.first + (Math.round((mid - w.first) / w.bay) + k) * w.bay;
    if (w.bay < 1.2 || w.bay > 2.1 || s - half < .7 || s + half > w.L - .7) return null;
    const g = doorGround(w, [s, n]);
    return Math.max(...g) - Math.min(...g) < slope && w.top - Math.max(...g) > (n === 4 ? 3.35 : room) && w.top - Math.min(...g) < 7 && clear(s, half) ? [s, n] : null;
  };
  for (const [slope, room] of [[.3, 2.7], [.85, 2.7], [.85, 1.2]]) for (const n of grand ? [4, 2] : [2]) for (const k of slope < .5 ? [0, 3, -3, 6, -6] : [0, 3, -3, 6, -6, 9, -9, 12, -12]) { const d = at(n, k, slope, room); if (d) return d; }
  return null;
}
// The entrance on a wall where rooftops.js may already have put things. fronts: [x, z, true for a glass canopy, false for a shop awning].
//   A canopy marks the door: it goes under it and brings no canopy of its own (third value). Doors keep clear of an awning.
export function doorAmong(w, grand, fronts, clear, frames) {
  const on = [];
  for (const [x, z, canopy] of fronts) {
    const s = (x - w.x0) * w.rx + (z - w.z0) * w.rz;
    if (Math.abs((x - w.x0) * w.nx + (z - w.z0) * w.nz) < 2.5 && s > 0 && s < w.L) on.push([s, canopy]);
  }
  // A glass shop front can stream in after the canopy. Keep the new
  // lobby and its landing away from this tenant just as from an awning.
  if (frames) for (const f of frames) {
    if (!onWall(f, w.x0, w.z0, w.nx, w.nz)) continue;
    const s = (f[0] - w.x0) * w.rx + (f[1] - w.z0) * w.rz;
    if (s > 0 && s < w.L) on.push([s, false]);
  }
  const roof = on.find(f => f[1]);
  if (roof) {
    const d = doorPlace(w, grand, (s, half) => Math.abs(s - roof[0]) < Math.max(w.bay, 1.7) && on.every(f => f[1] || Math.abs(f[0] - s) > half + 2.8), roof[0]);
    return d && [...d, true];
  }
  return doorPlace(w, grand, (s, half) => on.every(f => Math.abs(f[0] - s) > half + 2.8) && clear(s, half));
}
const FRONTS = [['building-glass-canopy', true], ['commercial-awning', false], ['seoul-convenience-front', false]];
const STONES = [[.50, .485, .45], [.36, .36, .355], [.42, .37, .31], [.12, .122, .128]];
// Boxes of the ground storey. door: from doorPlace. boards: [s, half width, low, high, shop door?] on this wall. detail: also the small parts.
export function lobbyParts(w, door, boards, detail, add) {
  const { x0, z0, rx, rz, nx, nz, L, top } = w, stone = STONES[w.block * 7 % 4], metal = w.block % 3 ? [.42, .43, .44] : [.13, .13, .135], dark = [.05, .052, .056], steel = [.72, .73, .74];
  // [from, to] along the wall, [bottom, top], start and depth outward
  const put = (a, b, y0, y1, d0, d, c) => { const s = (a + b) / 2; if (b - a > .005) add(x0 + rx * s + nx * d0, (y0 + y1) / 2, z0 + rz * s + nz * d0, rx, rz, nx, nz, b - a, y1 - y0, d, ...c); };
  const half = door ? door[1] * w.bay / 2 : 0, low = top - .22, high = top + .4;
  // Where the ground lies high the doors are taller than the lobby storey. Their frame then interrupts the band.
  const sill = door && Math.max(...doorGround(w, door)), tall = door && top - sill < 2.7;
  const over = boards.filter(b => b[2] < high && b[3] > low - .07).map(b => [b[0] - b[1], b[0] + b[1]]);
  if (tall) over.push([door[0] - half - .6, door[0] + half + .6]);
  for (const [a, b] of between(0, L, over)) { put(a, b, low, high, 0, .23, stone); put(a, b, low - .07, low, 0, .1, dark); }
  const pier = (s, width, depth, up = low) => {
    if (s < width / 2 || s > L - width / 2 || boards.some(b => Math.abs(b[0] - s) < b[1] + width / 2 && b[2] < low)) return;
    put(s - width / 2, s + width / 2, w.ground(s) - .2, up, 0, depth, stone);
  };
  const span = 5 * w.bay, from = door ? door[0] : w.first + Math.round((L / 2 - w.first) / w.bay) * w.bay, piers = [];
  for (const e of [-1, 1]) for (let s = door ? half + (door[1] === 4 ? 3 : 4) * w.bay : e < 0 ? 0 : span; s < L; s += span) if (from + e * s > .5 && from + e * s < L - .5) piers.push(from + e * s);
  for (const s of piers) pier(s, .66, .27);
  // The foot runs up to the jambs of shops too. An ordinary sign higher
  // on the same wall does not make a hole in the stone at street level.
  const gaps = door ? [[door[0] - half, door[0] + half]] : [];
  for (const b of boards) if (b[4]) gaps.push([b[0] - b[1], b[0] + b[1]]);
  // the foot has one level top from pier to pier, on a steep street from bay to bay
  for (const [a, b] of between(0, L, gaps)) {
    const cuts = [a, ...piers.filter(s => s > a && s < b).sort((p, q) => p - q), b];
    for (let i = 1; i < cuts.length; i++) {
      const p = cuts[i - 1], q = cuts[i], rise = Math.abs(w.ground(p) - w.ground(q)), n = Math.min(Math.ceil(rise / .8), Math.ceil((q - p) / w.bay)) || 1;
      for (let j = 0; j < n; j++) {
        const u = p + (q - p) * j / n, v = p + (q - p) * (j + 1) / n, g = [w.ground(u), w.ground((u + v) / 2), w.ground(v)];
        put(u, v, Math.min(...g) - .15, Math.max(...g) + .32, 0, .21, stone);
      }
    }
  }
  if (!door) return;
  const c = door[0], floor = doorGround(w, door), g = Math.max(...floor), drop = g - Math.min(...floor), grand = door[1] === 4, bay = w.bay;
  for (const e of [-1, 1]) pier(c + e * (half + .3), .6, .42, tall ? g + 2.9 : low);
  if (tall) put(c - half, c + half, g + 2.42, g + 2.9, 0, .23, stone);
  // canopy: a thin slab with a deeper edge
  const out = grand ? 2.1 : 1.3, wide = half + (grand ? .75 : .6), roof = g + (tall ? 2.9 : Math.min(2.86, top - g - .2)); // under a low storey the canopy hangs before the band
  if (!door[2]) {
    put(c - wide, c + wide, roof, roof + .1, 0, out, metal);
    put(c - wide, c + wide, roof - .05, roof + .2, out, .05, metal);
    for (const e of [-1, 1]) put(c + e * wide - .025, c + e * wide + .025, roof - .05, roof + .2, 0, out, metal);
  }
  if (drop >= .3) {
    // A level landing. Its lower end has steps along the wall, and a rail guards the front where it stands high.
    const e = floor[0] < floor[2] ? -1 : 1, deep = grand ? 1.5 : 1.15, n = Math.round(drop / .16), end = c + e * half;
    const along = (a, b, ...r) => put(Math.min(a, b), Math.max(a, b), ...r);
    put(c - half, c + half, g - drop - .3, g + .012, 0, deep, stone);
    for (let i = 1; i < n; i++) along(end + e * (i - 1) * .3, end + e * i * .3, g - drop - .3, g - drop * i / n, 0, deep, stone);
    if (detail && drop > .4) {
      const far = end - e * half * 2 * (1 - .35 / drop);
      along(end, far, g + .86, g + .9, deep - .08, .04, steel);
      for (const t of [0, .5, 1]) { const s = end + (far - end) * t; put(s - .02, s + .02, g, g + .87, deep - .08, .04, steel); }
    }
  }
  if (!detail) return;
  if (!door[2]) for (let [n, gap] = grand ? LAMPS.grand : LAMPS.small, i = 0; i < n; i++) { const s = c + (i - (n - 1) / 2) * gap; put(s - .09, s + .09, roof - .015, roof, out * .55, .18, [1.6, 1.55, 1.4]); }
  put(c - half, c + half, g + 2.3, g + 2.42, 0, .1, metal);
  // pairs of swing doors, each leaf half a bay
  for (const m of grand ? [c - 1.5 * bay, c + 1.5 * bay] : [c]) {
    const leaf = grand ? bay / 2 : Math.min(.95, bay * .6);
    for (const e of [-1, 1]) {
      const side = [m + e * leaf, m + e * (leaf - .07)].sort((a, b) => a - b), mid = [m + e * .008, m + e * .075].sort((a, b) => a - b), rail = [m + e * .008, m + e * leaf].sort((a, b) => a - b);
      put(...side, g, g + 2.3, 0, .09, metal);
      put(...mid, g + .02, g + 2.3, 0, .075, metal);
      put(...rail, g + .02, g + .24, 0, .08, metal);
      put(m + e * .115 - .016, m + e * .115 + .016, g + .62, g + 1.72, .11, .032, steel);
    }
  }
  if (grand) {
    // The outer part of the drum. Its middle lies half a metre behind the glass.
    const R = Math.min(1.5, bay * .94), back = .5, end = Math.acos(back / R), y = g + 2.3;
    const at = (a, r = R) => [c + Math.sin(a) * r, Math.cos(a) * r - back];
    const bar = (s, d, sx, sn, width, y0, y1, thick, col) => add(x0 + rx * s + nx * d, (y0 + y1) / 2, z0 + rz * s + nz * d, rx * sx - nx * sn, rz * sx - nz * sn, nx * sx + rx * sn, nz * sx + rz * sn, width, y1 - y0, thick, ...col);
    const n = 6, chord = 2 * R * Math.sin(end / n) + .012;
    for (let i = 0; i < n; i++) {
      const a = (i + .5) / n * 2 * end - end, [s, d] = at(a, R * Math.cos(end / n));
      bar(s, d, Math.cos(a), Math.sin(a), chord, y, y + .42, .05, metal);
      if (i < 2 || i > 3) bar(s, d, Math.cos(a), Math.sin(a), chord, g, g + .13, .045, metal);
    }
    for (const a of [-end + .04, -end / 3, end / 3, end - .04]) { const [s, d] = at(a); bar(s, d, Math.cos(a), Math.sin(a), .075, g, y, .06, metal); }
    put(c - R * .85, c + R * .85, y + .02, y + .05, 0, R * .5 - back + .22, metal);
    put(c - R * .5, c + R * .5, y + .02, y + .05, R * .5 - back + .22, .27, metal);
    // two of the four wings, stopped at an angle that differs by building
    const turn = .2 + (w.block * .37 % 1) * .5;
    for (const a of [turn, turn - Math.PI / 2]) {
      const r = R - .07, reach = Math.min(r, Math.cos(a) > .05 ? 9 : 0), a0 = Math.min(r, back / Math.max(.05, Math.cos(a)));
      if (!reach || r - a0 < .15) continue;
      const k = Math.sin(a) < 0 ? -1 : 1, [s, d] = at(a, (r + a0) / 2), [s1, d1] = at(a, r - .03);
      // the bar runs along the radius
      for (const [p, q, t] of [[.03, .2, .05], [.98, 1.03, .04], [2.18, 2.28, .05]]) bar(s, d, k * Math.sin(a), -k * Math.cos(a), r - a0, g + p, g + q, t, p > .5 && p < 2 ? steel : metal);
      bar(s1, d1, k * Math.sin(a), -k * Math.cos(a), .06, g + .03, g + 2.28, .05, metal);
    }
  }
  // threshold, and a mat where the pavement in front is level
  put(c - half, c + half, g - .4, g + .012, 0, .24, stone);
  const m = grand ? bay : .85, d = grand ? 1.75 : 1.1, level = [-m, m].flatMap(q => [w.ground(c + q, .3), w.ground(c + q, d)]);
  if (Math.max(...level) - Math.min(...level) < .07) put(c - m, c + m, Math.min(...level) - .02, Math.max(...level) + .02, .25, d - .25, dark);
  // plate beside the door, with lines for lettering that cannot be read, and the blue road address plate above
  const p = c + half + .3;
  if (p + .3 < L) {
    put(p - .2, p + .2, g + 1.3, g + 1.85, .42, .025, w.block * 7 % 4 === 3 ? steel : dark);
    for (const [y, r] of [[1.71, .13], [1.6, .15], [1.52, .1]]) put(p - .15, p - .15 + r * 2, g + y, g + y + .035, .445, .006, w.block * 7 % 4 === 3 ? dark : steel);
    put(p - .15, p + .15, g + 2.02, g + 2.22, .42, .015, [.018, .075, .3]);
    put(p - .09, p + .09, g + 2.09, g + 2.14, .435, .004, [.8, .8, .77]);
  }
}

// The large pale boxes are slabs of granite, not metal: matt, a fine grain, open joints 0.9 m apart and at every 0.6 m of height,
// each slab a slightly different tone, dirt from splashing rain along the pavement. Told by size and colour, no texture.
export function stoneSurface(sh) {
  const io = 'varying vec3 vStP;\nvarying vec3 vStS;\nvarying vec3 vStN;\nvarying float vStY;\n';
  sh.vertexShader = io + sh.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
vStS = vec3(1.); vStY = 0.;
#ifdef USE_INSTANCING
vStS = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vStY = instanceMatrix[3].x + instanceMatrix[3].z;
#endif
vStP = (position + .5) * vStS; vStN = normal;`);
  sh.fragmentShader = io + `float stoneOn = 0.;
float stH(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
stoneOn = step(.3, min(vStS.x, vStS.y)) * step(.155, vStS.z) * step(.11, diffuseColor.r);
if (stoneOn > .5) {
  vec2 q = abs(vStN.x) > .5 ? vStP.zy : abs(vStN.y) > .5 ? vStP.xz : vStP.xy, w = max(fwidth(q), vec2(.0008));
  float n = max(1., floor(vStS.x / .9 + .5)), wide = vStS.x / n;
  vec2 cell = vec2(abs(vStN.x) > .5 ? 99. : wide, vStS.y < 1. || abs(vStN.y) > .5 ? 99. : .6), f = mod(q, cell);
  vec2 d = min(f, cell - f), line = (1. - smoothstep(vec2(.003), .003 + w, d)) * min(vec2(1.), .007 / w) * step(vec2(.02), q);
  float px = max(w.x, w.y), tone = stH(floor(q / cell) + floor(vStY * 7.)), grain = stH(floor(q * 260.)) - .5;
  diffuseColor.rgb *= .93 + .13 * tone + .22 * grain * (1. - smoothstep(.002, .006, px));
  if (abs(vStS.y - .62) > .001) diffuseColor.rgb *= mix(.74, 1., smoothstep(.12, .6, vStP.y));
  diffuseColor.rgb *= 1. - .62 * max(line.x, line.y);
}
// Sheet metal of the outline, told by its depth: butt joints about 3 m apart along the cap and a storey apart up a corner. Under the
// lip of the cap lies its shade, and rain has left streaks.
bool capOn = abs(vStS.z - ${CAP}) < .0008;
if ((capOn || abs(vStS.z - ${POST}) < .0008) && abs(vStN.y) < .5) {
  float t = capOn ? vStP.x : vStP.y, size = capOn ? vStS.x : vStS.y, w = max(fwidth(t), .0008);
  float cell = size / max(1., floor(size / (capOn ? 3. : 3.8) + .5)), f = mod(t, cell);
  diffuseColor.rgb *= 1. - .6 * (1. - smoothstep(.005, .005 + w, min(f, cell - f))) * min(1., .012 / w) * step(.02, min(t, size - t));
  if (capOn) {
    float under = vStS.y - vStP.y, run = stH(vec2(floor(t * 7.), floor(vStY)));
    diffuseColor.rgb *= 1. - .34 * (1. - smoothstep(.0, .24, under)) - .16 * step(.6, run) * smoothstep(.75, .1, under) * (1. - smoothstep(.03, .12, w));
  }
}`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, .72, stoneOn);`).replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
metalnessFactor *= 1. - stoneOn;`);
}

// After dark. The parts are told by their size: the slab of a canopy (100 mm thick), its lamps (the only colour above 1.2), the lines on
// the name plate (6 mm) and the plate (25 mm). All other parts get the street light and sky glow of the wall behind them
// (eveningBounce in px.*.glsl), or they would stand black before it. Brightness and warm white are by eye (추정).
const LAMPS = { grand: [4, 1.7], small: [2, 1.4] };
export function entranceLight(sh, night) {
  sh.uniforms.uStNight = night;
  sh.fragmentShader = 'uniform float uStNight;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
if (uStNight > .3) {
  float dusk = smoothstep(.3, .95, uStNight);
  vec3 warm = vec3(1., .80, .56), glow = .03 * vec3(1.55, 1.75, 2.15) * (.4 + 1.6 * min(diffuseColor.rgb, vec3(1.)));
  if (diffuseColor.r > 1.2) glow = warm * 1.7;
  else if (vStS.z > 1.2 && abs(vStS.y - .1) < .002) {
    if (vStN.y < -.5) {
      bool grand = vStS.z > 2.;
      float n = grand ? ${LAMPS.grand[0]}. : ${LAMPS.small[0]}., gap = grand ? ${LAMPS.grand[1]} : ${LAMPS.small[1]}, i = (vStP.x - vStS.x * .5) / gap + n * .5;
      vec2 d = vec2((i - clamp(floor(i), 0., n - 1.) - .5) * gap, vStP.z - vStS.z * .55 - .09);
      glow += warm * (.13 + .6 / (1. + 9. * dot(d, d)));
    }
  } else if (abs(vStS.z - .006) < .0008) glow = warm * .85;
  else if (abs(vStS.z - .025) < .0008) glow += warm * .07;
  totalEmissiveRadiance += glow * dusk;
}`);
}
// The light of an entrance on the ground and on whatever stands there, as a row of the lit shop fronts (street-glow.js).
//   door: from doorPlace. A revolving door under its long canopy gives more light than one pair of doors. Strengths are 추정.
export function entranceRow(w, door) {
  const [x, z] = spot(w, door), grand = door[1] === 4;
  return [x, z, Math.max(...doorGround(w, door)) + 2.9, 0, 0, w.nx, w.nz, 1, grand ? 1.9 : 1.35, grand ? 1.2 : 1, true];
}

export function createTowerFins({ THREE }, scene) {
  const asked = new URLSearchParams(globalThis.location?.search).get('relief'), game = () => globalThis.__game;
  if (asked === '0') return { dispose() {} };
  const stats = globalThis.__towerFins = { faces: 0, boxes: 0, doors: [], budget: 1.5, longest: 0, busy: false };
  const night = { get value() { return game()?.streamer?.relief?.night?.value ?? 0; } };
  const set = createBoxSet(THREE, scene, 'tower-fins', MAX, { roughness: .4, metalness: .45, onBeforeCompile: sh => { stoneSurface(sh); entranceLight(sh, night); }, customProgramCacheKey: () => 'tower-stone-edge' });
  const read = new Map(); // tile entry -> faces of its glass walls
  const edges = new Map(); // faces of a tile -> outline of its walls
  const lobbies = new Map(); // faces of a tile -> Map(offset -> [street side of the wall, entrance])
  let job = null, key = '', raf = 0, dead = false, wait = 0, props = 0, frames;
  // Finished with a tile's glass: the city empties it once the graphics card has it too (src/spent.js).
  const drain = e => { game()?.streamer?.relief?.wasRead?.(e.towers); e.towers = null; };

  function* faces(e) {
    const pack = e.towers;
    // Glass walls have no detail channel. wallFaces skips walls without one, so give it zeros.
    const F = yield* wallFaces({ ...pack, detail: new Float32Array(pack.pos.length / 3) }, null);
    drain(e);
    read.set(e, F);
  }
  // Keep the original list so the collider can reuse its 32 m cells for
  // both sides of each roof and the space in front of a lobby.
  function buildings(e) {
    const c = game().streamer.collider, all = c?.byChunk?.get(e.tx + ',' + e.tz) || [];
    return { all, near: (x, z) => c?._bc?.(all, { x, z }, 0) || all };
  }
  const inside = (b, x, z) => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && isBldg(b) && pip(x, z, b.pts);

  // Street sides of one building, given by its block number, with the entrance on the best wall.
  function* lobby(e, F, block, shops) {
    const g = game(), st = g.streamer, H = g.heightAt, out = lobbies.get(F) || new Map(), walls = [];
    lobbies.set(F, out);
    const { near } = buildings(e);
    const at = (x, z) => near(x, z).find(b => inside(b, x, z));
    for (let o = 0; o < F.length; o += FACE) {
      if (Math.floor(F[o + 9] / 512) !== block) continue;
      out.set(o, null);
      const w = lobbyWall(F, o, H);
      if (!w) continue;
      const mx = w.x0 + w.rx * w.L / 2, mz = w.z0 + w.rz * w.L / 2, own = at(mx - w.nx * .5, mz - w.nz * .5);
      const shop = shops.some(q => q[4] * w.nx + q[5] * w.nz > .9 && Math.abs((q[0] - w.x0) * w.nx + (q[1] - w.z0) * w.nz) < 1.2 &&
        [0, .5, 1].some(t => { const s = (q[0] + q[2] * q[8] * q[11] * t - w.x0) * w.rx + (q[1] + q[3] * q[8] * q[11] * t - w.z0) * w.rz; return s > .3 && s < w.L - .3; }));
      if (shop || own?.porch || own?.open || own?.glassLobby) continue;
      out.set(o, [w, null]);
      walls.push([w, o, mx, mz]);
      yield;
    }
    // canopies and awnings that already stand on walls (public/app-ext/rooftops.js), as far as they are placed around the player
    const fronts = [];
    for (const [name, canopy] of FRONTS) {
      // The frontage batches from rooftops.js are direct children.
      const m = scene.children.find(o => o.name === name), a = m?.instanceMatrix?.array;
      for (let i = 0; i < (m?.count || 0); i++) fronts.push([a[i * 16 + 12], a[i * 16 + 14], canopy]);
    }
    let best = null, score = -Infinity;
    const more = [];
    for (const [w, o, mx, mz] of walls) {
      if (w.L < 4.2 || [1, 2.5, 4].some(d => at(mx + w.nx * d, mz + w.nz * d))) continue;
      const r = st.nearestRoad?.(mx, mz, 60), far = r ? Math.hypot(r.x - mx, r.z - mz) : 60, faces = r && (r.x - mx) * w.nx + (r.z - mz) * w.nz > far * .6;
      const v = Math.min(w.L, 24) * .3 + (faces ? 6 + Math.min(r.w, 25) * .5 - far * .2 : -8);
      yield;
      const open = w.L > 8 && [6, 10].every(d => !at(mx + w.nx * d, mz + w.nz * d));
      const door = (v > score || open) && doorAmong(w, faces && r.w > 7 && v > score, fronts, (s, half) => {
        const x = w.x0 + w.rx * s, z = w.z0 + w.rz * s, floor = w.ground(s) + .3;
        for (const b of st.collider?.nearbyProps?.({ x, z }) || []) {
          if (b.top < floor) continue;
          // box against the strip in front of the doors, on the axes of the wall
          const cx = (b.x0 + b.x1) / 2 - x, cz = (b.z0 + b.z1) / 2 - z, ex = (b.x1 - b.x0) / 2, ez = (b.z1 - b.z0) / 2;
          if (Math.abs(cx * w.rx + cz * w.rz) < half + .4 + ex * Math.abs(w.rx) + ez * Math.abs(w.rz) &&
            Math.abs(cx * w.nx + cz * w.nz - 1) < 1.2 + ex * Math.abs(w.nx) + ez * Math.abs(w.nz)) return false;
        }
        return true;
      }, frames);
      if (!door) continue;
      if (open) more.push([v, o, w, door]);
      if (v > score) { score = v; best = [o, w, door]; }
    }
    // Sides that open onto a street or a square have a pair of doors too, 25 m or more from the next entrance of the building.
    const doors = best ? [spot(best[1], best[2])] : [];
    for (const [, o, w, door] of more.sort((p, q) => q[0] - p[0])) {
      const [x, z] = spot(w, door);
      if (doors.some(d => Math.hypot(d[0] - x, d[1] - z) < 25)) continue;
      doors.push([x, z]);
      out.set(o, [w, door[2] ? door : [door[0], 2]]);
    }
    if (best) out.set(best[0], [best[1], best[2]]);
  }
  function* outline(e, F) {
    const { all, near } = buildings(e);
    const list = yield* towerEdges(F, (x, z) => {
      let top = -Infinity;
      for (const b of near(x, z)) if (b.top > top && inside(b, x, z)) top = b.top;
      return top;
    });
    if (all.some(isBldg)) edges.set(F, list);
    return list;
  }
  function* build(px, pz, range, live, first = !stats.boxes) {
    const near = [], signs = [], shopsOf = new Map();
    for (const r of [...live.map(e => e.signMesh?.userData.rects), globalThis.__floorSigns?.rects])
      for (let i = 0; i < (r?.length || 0); i += 7) {
        const x = r[i] - px, z = r[i + 1] - pz;
        if (x * x + z * z < (range + 12) ** 2) signs.push(r.slice(i, i + 7));
      }
    yield;
    for (const e of live) {
      const F = read.get(e);
      if (!F) continue;
      for (let o = 0; o < F.length; o += FACE) {
        const dx = F[o + 2] - F[o], dz = F[o + 3] - F[o + 1], t = Math.min(1, Math.max(0, ((px - F[o]) * dx + (pz - F[o + 1]) * dz) / (dx * dx + dz * dz || 1)));
        const d = Math.hypot(F[o] + dx * t - px, F[o + 1] + dz * t - pz);
        if (d < range) near.push([d, F, o, e]);
      }
      yield;
    }
    near.sort((a, b) => a[0] - b[0]);
    // On arrival, show the nearest shop wall first. Keep it in the same
    // mesh when the rest of the street and the distant roofs are ready.
    const close = first && near[0]?.[0] < STEP && near.at(-1)[0] > STEP &&
      scene.userData?.shopFrames?.some(f => Math.hypot(f[0] - px, f[1] - pz) <= STEP);
    const list = boxList(), rim = [];
    if (!close) for (const e of live) {
      const F = read.get(e);
      if (!F) continue;
      for (const w of edges.get(F) || (yield* outline(e, F))) {
        const o = w[0];
        if ((px - F[o]) * F[o + 12] + (pz - F[o + 1]) * F[o + 13] < -STEP) continue;
        const dx = F[o + 2] - F[o], dz = F[o + 3] - F[o + 1], t = Math.min(1, Math.max(0, ((px - F[o]) * dx + (pz - F[o + 1]) * dz) / (dx * dx + dz * dz || 1)));
        const d = Math.hypot(F[o] + dx * t - px, F[o + 1] + dz * t - pz);
        if (d < range * FAR) rim.push([d, F, w]);
      }
      yield;
    }
    // Reading the tile and finding roof edges is independent of the shops.
    // Take the latest door positions just before cutting the first post.
    const next = scene.userData?.shopFrames;
    if (frames !== next) { frames = next; lobbies.clear(); }
    job.cutting = true;
    for (const row of frames || []) if (Math.hypot(row[0] - px, row[1] - pz) < range + 12) signs.push([row[0], row[1], row[2], row[3], row[4], row[5], row[6], 1]);
    rim.sort((a, b) => a[0] - b[0]);
    for (const [d, F, w] of rim) { edgeParts(F, d < range * 1.8 ? w : [...w.slice(0, 4), []], list.add, d < range ? signs : [], Math.min(1, (range * FAR - d) / (range * .7))); if (list.count >= MAX_EDGE) break; }
    stats.edges = list.count;
    yield;
    let n = 0;
    stats.doors = [];
    for (const [d, F, o, e] of near) {
      if (close && d > STEP) break;
      const out = (px - F[o]) * F[o + 12] + (pz - F[o + 1]) * F[o + 13];
      if (out > -STEP && !lobbies.get(F)?.has(o)) {
        if (!shopsOf.has(e)) {
          const at = e.group?.userData.shopGeo?.attributes;
          shopsOf.set(e, at?.uv && at.position.array.length ? shopFronts(at.position.array, at.normal.array, at.uv.array, px, pz, range + 150) : []);
          yield;
        }
        yield* lobby(e, F, Math.floor(F[o + 9] / 512), shopsOf.get(e));
      }
      const [w, door] = out > -STEP && lobbies.get(F)?.get(o) || [];
      let own = signs;
      if (w) {
        // A long street can have many shops on the same plane. Keep
        // only this wall's spans for the stone and reuse them for the bars.
        const boards = [];
        own = [];
        for (const sign of signs) {
          if (!onWall(sign, w.x0, w.z0, w.nx, w.nz)) continue;
          const s = (sign[0] - w.x0) * w.rx + (sign[1] - w.z0) * w.rz, hw = sign[4] + .05;
          if (s + hw < 0 || s - hw > w.L) continue;
          boards.push([s, hw, sign[2], sign[3], sign[7] || 0]);
          own.push(sign);
        }
        lobbyParts(w, door, boards, d < 48, list.add);
        // the mullions stop above the entrance
        if (door) { const s = door[0], g = Math.max(...doorGround(w, door)); own.push([w.x0 + w.rx * s, w.z0 + w.rz * s, F[o + 4] - 1, g + (w.top - g < 2.7 ? 2.88 : Math.min(2.83, w.top - g - .2)), door[1] * w.bay / 2 - .02, w.nx, w.nz]); if (d < 48) stats.doors.push([w.x0 + w.rx * s, g, w.z0 + w.rz * s, w.nx, w.nz, door[1]]); }
      }
      faceFins(F, o, px, pz, range, list.add, own);
      if (list.count >= MAX) break;
      if (!(++n & 7)) yield;
    }
    if (close) {
      if (list.count) { set.show(list); stats.boxes = list.count; }
      job.cutting = false;
      yield;
      return yield* build(px, pz, range, live, false);
    }
    return { list, faces: near.length };
  }
  // Lit entrances of all buildings seen so far on the loaded tiles.
  const lights = () => { const rows = []; for (const walls of lobbies.values()) for (const v of walls.values()) if (v?.[1]) rows.push(entranceRow(...v)); return rows; };
  const shine = rows => { const l = game()?.streetlights; if (l && rows?.length) (l.areaFronts ||= new Map()).set('tower-doors', rows); else l?.areaFronts?.delete('tower-doors'); };
  function tick(budget = stats.budget) {
    const g = game(), st = g?.streamer;
    if (dead || !st?.relief || !g.camera) return;
    const tiles = st.relief.tiles;
    if (partsOff(g, asked)) {
      set.hide(); key = ''; job = null; shine();
      if (g.mobile?.lowSpecActive) for (const e of tiles.values()) if (e.towers) drain(e);
      return;
    }
    if (globalThis.__koopRush) return;
    const { x, z } = g.camera.position, range = reach(g.env?.quality, asked);
    // A new door takes effect on the next turn. Finish reading tiles
    // and roof edges, but discard any cuts based on the old doors.
    const next = scene.userData?.shopFrames;
    if (frames !== next && job?.cutting) job = null;
    if (!job && (frames !== next || ++wait >= 10)) {
      wait = 0;
      const live = [], all = new Set();
      let todo = null;
      for (const t of tiles.values()) {
        const e = t.waiting && t.back ? t.back : t;
        all.add(t).add(e);
        if (Math.abs(x - (e.tx + .5) * 500) > 250 + range * FAR + STEP || Math.abs(z - (e.tz + .5) * 500) > 250 + range * FAR + STEP) continue;
        if (e.towers) todo ||= e;
        live.push(e);
      }
      for (const e of read.keys()) if (!all.has(e)) { lobbies.delete(read.get(e)); edges.delete(read.get(e)); read.delete(e); }
      if (todo) job = { it: faces(todo) };
      else {
        const v = st.collider?.propObstacles?._v || 0;
        const k = [Math.round(x / STEP), Math.round(z / STEP), range, v, globalThis.__floorSigns?.rev, ...live.map(e => e.key + (read.get(e)?.length || 0) + ':' + (e.signMesh?.id || 0))].join();
        if (k !== key || frames !== next) {
          if (v !== props) { props = v; lobbies.clear(); }
          key = k; stats.longest = 0; job = { it: build(x, z, range, live), draw: true };
        }
      }
    }
    stats.busy = !!job;
    if (!job) return;
    const t0 = performance.now();
    do {
      const r = job.it.next();
      if (!r.done) continue;
      if (job.draw) { set.show(r.value.list); stats.boxes = r.value.list.count; stats.faces = r.value.faces; shine(lights()); }
      job = null; stats.busy = false; wait = 10;
      break;
    } while (performance.now() - t0 < budget);
    stats.longest = Math.max(stats.longest, performance.now() - t0);
  }
  stats.tick = tick;
  // Glass walls of a tile "x,z", for the names on the glass in floor-signs.js
  stats.of = k => { const t = game()?.streamer?.relief?.tiles.get(k); return read.get(t?.waiting && t.back ? t.back : t) || null; };
  const loop = () => { if (dead) return; raf = nextTurn(loop); tick(); };
  if (typeof requestAnimationFrame === 'function') raf = nextTurn(loop);
  return { tick, faces: read, dispose() { dead = true; dropTurn(raf); shine(); set.dispose(); } };
}
