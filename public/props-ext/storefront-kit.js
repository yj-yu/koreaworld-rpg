// Shapes of individual shop fronts: wood, painted, brick, tiled and dark glass fronts, canopies, awnings, decks, plants, boards, lamps.
//   storefronts.js reads which bay has which front (public/data/storefronts/*.json) and draws them. How to choose: scripts/snu-station/FRONTS.md.
//   One bay is drawn in its own frame: a = metres from the viewer's left end of the bay, y = height, d = metres off the wall.
//   The game's glass wall, room, door and sign stay where they are. Nothing here covers the door leaf, so a shop can still be entered.
//   Sizes are common ones for small Korean shops (estimates). No logos and no letters: menu boards show made up blocks.
// Surfaces. The number goes to the shader (storefronts.js SURFACE).
export const S = { paint: 0, wood: 1, planks: 2, brick: 3, tile: 4, corrugated: 5, glass: 6, stripes: 7, print: 8, lamp: 9, leaf: 10, stucco: 11, stone: 12, shingle: 13, cloth: 14, steel: 15 };
export const rgb = h => { const n = typeof h === 'string' ? parseInt(h.slice(1), 16) : h; return [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => (v / 255) ** 2.2); };
export const rnd = (s, k) => { const v = Math.sin(s * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
const mul = (c, k) => c.map(v => Math.min(1, v * k));

/** Growing vertex lists. put(frame) sets where the next shapes go: { x, y, z, rx, rz, nx, nz, ky } */
export function writer() {
  const P = [], N = [], C = [], U = [], F = [], I = [];
  let f = null, closed = false, shade = 1, seed = 0, foot = null, lift = 0, support = null;
  const ground = (a, d) => f.ground(f.x + f.rx * a + f.nx * d, f.z + f.rz * a + f.nz * d);
  // Keep the seat, shelf or hinge level. Only the feet and the bottom edge
  // meet the paving. Never stretch a support across a step or a gutter.
  function stand(a, d, half, back, front) {
    foot = support = null;
    if (a === null || !f.ground) { foot = a === null ? null : f.y; return true; }
    if (!half) { foot = ground(a, d); return true; }
    const left = a - half, right = a + half;
    const bl = ground(left, back), br = ground(right, back);
    const fl = ground(left, front), fr = ground(right, front);
    const mid = ground(a, (back + front) / 2), mean = (bl + br + fl + fr) / 4;
    // Game tolerances in metres. Leave the space clear at a sudden change
    // in height or where most of the bottom crate would be buried.
    if (!(Math.abs(mean - mid) < .025 && Math.abs(bl - br - fl + fr) < .06 &&
          Math.max(mean - Math.min(bl, br, fl, fr), Math.max(bl, br, fl, fr) - mean) < .14)) return false;
    foot = mean;
    support = (x, z) => {
      const t = (x - left) / (2 * half), rear = bl + (br - bl) * t;
      return rear + (fl + (fr - fl) * t - rear) * ((z - back) / (front - back));
    };
    return true;
  }
  const vert = (a, y, d, na, ny, nd, c, u, v, s) => {
    const { x, z, rx, rz, nx, nz } = f;
    if (closed && (s === S.lamp || s === S.glass)) s = S.paint;
    // A low room compresses the transom first. The sign band starts at 3.06
    // in this frame and stays on the original shop grid.
    const dy = lift && y > 0 && y < 3.06 ? lift * Math.min(y / 2.42, (3.06 - y) / .64) : 0;
    const height = foot === null ? f.y + y * f.ky + dy : support && y === 0 ? support(a, d) : foot + y;
    P.push(x + rx * a + nx * d, height, z + rz * a + nz * d); N.push(rx * na + nx * nd, ny, rz * na + nz * nd); C.push(c[0], c[1], c[2]); U.push(u, v); F.push(s, seed, shade);
    return P.length / 3 - 1;
  };
  // corners counterclockwise as seen from outside, uv in metres
  const quad = (p, n, c, s, uv, two = false) => {
    const i = p.map((q, k) => vert(...q, ...n, c, ...uv[k], s)); I.push(i[0], i[1], i[2], i[0], i[2], i[3]);
    if (two) { const j = p.map((q, k) => vert(...q, -n[0], -n[1], -n[2], c, ...uv[k], s)); I.push(j[0], j[2], j[1], j[0], j[3], j[2]); }
  };
  // a box on the wall. Its back is never seen. skip: letters of further sides to leave out: b(ottom) t(op) l(eft) r(ight)
  const box = (a0, a1, y0, y1, d0, d1, c, s = 0, skip = '') => {
    if (a1 - a0 < .004 || y1 - y0 < .004) return;
    quad([[a0, y0, d1], [a1, y0, d1], [a1, y1, d1], [a0, y1, d1]], [0, 0, 1], c, s, [[a0, y0], [a1, y0], [a1, y1], [a0, y1]]);
    if (!skip.includes('l')) quad([[a0, y0, d0], [a0, y0, d1], [a0, y1, d1], [a0, y1, d0]], [-1, 0, 0], c, s, [[d0, y0], [d1, y0], [d1, y1], [d0, y1]]);
    if (!skip.includes('r')) quad([[a1, y0, d1], [a1, y0, d0], [a1, y1, d0], [a1, y1, d1]], [1, 0, 0], c, s, [[d1, y0], [d0, y0], [d0, y1], [d1, y1]]);
    if (!skip.includes('t')) quad([[a0, y1, d1], [a1, y1, d1], [a1, y1, d0], [a0, y1, d0]], [0, 1, 0], c, s, [[a0, d1], [a1, d1], [a1, d0], [a0, d0]]);
    if (!skip.includes('b')) quad([[a0, y0, d0], [a1, y0, d0], [a1, y0, d1], [a0, y0, d1]], [0, -1, 0], c, s, [[a0, d0], [a1, d0], [a1, d1], [a0, d1]]);
  };
  // free standing: also the back
  const block = (a0, a1, y0, y1, d0, d1, c, s = 0) => { box(a0, a1, y0, y1, d0, d1, c, s, 'b'); quad([[a1, y0, d0], [a0, y0, d0], [a0, y1, d0], [a1, y1, d0]], [0, 0, -1], c, s, [[a1, y0], [a0, y0], [a0, y1], [a1, y1]]); };
  // sloping sheet from (y0, d0) at the wall to (y1, d1), t thick
  const slope = (a0, a1, y0, d0, y1, d1, t, c, s, under = c) => {
    const L = Math.hypot(d1 - d0, y1 - y0), ny = (d1 - d0) / L, nd = (y0 - y1) / L;
    quad([[a0, y1, d1], [a1, y1, d1], [a1, y0, d0], [a0, y0, d0]], [0, ny, nd], c, s, [[a0, L], [a1, L], [a1, 0], [a0, 0]]);
    quad([[a0, y0 - t, d0], [a1, y0 - t, d0], [a1, y1 - t, d1], [a0, y1 - t, d1]], [0, -ny, -nd], mul(under, .7), 0, [[a0, 0], [a1, 0], [a1, L], [a0, L]]);
    quad([[a0, y1 - t, d1], [a1, y1 - t, d1], [a1, y1, d1], [a0, y1, d1]], [0, 0, 1], mul(c, .9), 0, [[a0, 0], [a1, 0], [a1, t], [a0, t]]);
    quad([[a0, y0 - t, d0], [a0, y1 - t, d1], [a0, y1, d1], [a0, y0, d0]], [-1, 0, 0], mul(c, .8), 0, [[0, 0], [L, 0], [L, t], [0, t]]);
    quad([[a1, y1 - t, d1], [a1, y0 - t, d0], [a1, y0, d0], [a1, y1, d1]], [1, 0, 0], mul(c, .8), 0, [[0, 0], [L, 0], [L, t], [0, t]]);
  };
  // upright tube or cone standing at (a, d)
  const cyl = (a, d, y0, y1, r0, r1, n, c, s = 0, cap = true) => {
    for (let i = 0; i < n; i++) {
      const p = i / n * 6.28319, q = (i + 1) / n * 6.28319, A = [Math.sin(p), Math.cos(p)], B = [Math.sin(q), Math.cos(q)], m = [Math.sin((p + q) / 2), Math.cos((p + q) / 2)], u = r0 * 6.28 / n;
      quad([[a + A[0] * r0, y0, d + A[1] * r0], [a + B[0] * r0, y0, d + B[1] * r0], [a + B[0] * r1, y1, d + B[1] * r1], [a + A[0] * r1, y1, d + A[1] * r1]], [m[0], 0, m[1]], c, s, [[u * i, y0], [u * i + u, y0], [u * i + u, y1], [u * i, y1]]);
      if (cap && i % 2 === 0 && n % 2 === 0) { const e = (i + 2) / n * 6.28319, E = [Math.sin(e), Math.cos(e)]; quad([[a, y1, d], [a + A[0] * r1, y1, d + A[1] * r1], [a + B[0] * r1, y1, d + B[1] * r1], [a + E[0] * r1, y1, d + E[1] * r1]], [0, 1, 0], c, s, [[0, 0], [r1, 0], [r1, r1], [0, r1]]); }
    }
  };
  const bulb = (a, y, d, r, c) => { for (let i = 0; i < 4; i++) { const p = i * 1.5708, q = p + 1.5708, A = [Math.sin(p) * r, Math.cos(p) * r], B = [Math.sin(q) * r, Math.cos(q) * r], m = [Math.sin(p + .785), Math.cos(p + .785)]; quad([[a, y - r, d], [a + B[0], y, d + B[1]], [a, y + r, d], [a + A[0], y, d + A[1]]], [m[0], 0, m[1]], c, S.lamp, [[0, 0], [1, 0], [1, 1], [0, 1]]); } };
  // shrub: a dark core and leaf cards that break its outline. n cards of 4 triangles
  const bush = (a, y, d, ra, ry, rd, c, n = 14, size = .16) => {
    cyl(a, d, y - ry * .8, y + ry * .55, ra * .62, ra * .35, 5, mul(c, .35), S.leaf, false);
    for (let i = 0; i < n; i++) {
      const h = k => rnd(seed + i * 7.3 + a * 3.1, k), t = i * 2.39996, up = 1 - (i + .5) / n * 1.7, w = Math.sqrt(Math.max(0, 1 - up * up));
      const N1 = [Math.sin(t) * w, up * .8 + .35, Math.cos(t) * w], o = .8 + .3 * h(1), ca = a + Math.sin(t) * w * ra * o, cy = y + up * ry * o, cd = Math.max(.03, d + Math.cos(t) * w * rd * o);
      const p = t + (h(2) - .5) * 1.6, ux = Math.cos(p), uz = -Math.sin(p), lean = (h(3) - .4) * 1.1, s = size * (.75 + .6 * h(4)), q = Math.hypot(...N1), nn = N1.map(v => v / q), k = (.55 + .45 * up) * (.8 + .5 * h(5));
      const at = (u, v) => [ca + ux * u * s + Math.sin(p) * v * s * lean, cy + v * s, Math.max(.02, cd + uz * u * s + Math.cos(p) * v * s * lean)];
      quad([at(-.3, -1), at(.9, -.1), at(.3, 1), at(-.9, .1)], nn, mul(c, Math.max(.35, k)), S.leaf, [[0, 0], [1, 0], [1, 1], [0, 1]], true);
    }
  };
  return { P, N, C, U, F, I, quad, box, block, slope, cyl, bulb, bush,
    put(frame, s = 0) {
      f = frame; seed = s; shade = 1; foot = support = null;
      lift = 0;
    },
    // Only the standard profile has a 2.42 m door under a 3.06 m transom.
    // A fitted folding front already clears the handle and its sign.
    set standardHead(standard) {
      lift = standard ? Math.max(0, Math.min(.32 * f.ky, 2.22 - 2.42 * f.ky)) : 0;
    },
    // things on the pavement stand on the ground there, not at the foot of the wall
    stand, set closed(v) { closed = v; }, set shade(v) { shade = v; }, get triangles() { return I.length / 3; } };
}

// The glass door of the bay stands at [from, to] (public/props/shop-fronts.js): never cover it.
// The wall starts at the ground in its middle. On a slope the lower end would hang in the air: fronts reach this far below.
const FOOT = -.6;
export const doorOf = (w, bay) => ((bay % 2) + 2) % 2 === 1 ? [.325, 1.275] : [w - 1.275, w - .325];

const LEAF = [rgb('#3f5f2b'), rgb('#4d6b35'), rgb('#2f4f2c'), rgb('#5b7540')], WARM = rgb('#ffd9a0'), POT = ['#8a4b32', '#d9d6cc', '#3a3c3f', '#5f7f8f', '#b89a3a'].map(rgb), BLACK = rgb('#1f2022');

/** Ready made fronts. Every field can be overruled in the data. Fields:
 *  wall: surface, c: its colour, trim: colour of posts and window bars, win: how the window beside the door is made, sill: height of the wall under it,
 *  top: what covers the band behind the sign (surface name or null = leave the game's board), hood: canopy, hc: its colour, deep: its depth in metres,
 *  out: list of things on the pavement, lamp: lamps */
export const KINDS = {
  izakaya: { wall: 'wood', c: '#3d2517', trim: '#2a1a10', win: 'grid', sill: .7, top: 'wood', hood: 'shingle', hc: '#3a3a3c', deep: .8, out: ['bench', 'pots'], lamp: 'lanterns' },
  pub: { wall: 'planks', c: '#1d1d1f', trim: '#5c564a', win: 'dark', sill: .1, top: 'planks', hood: 'metal', hc: '#262729', deep: .9, out: ['board'], lamp: 'bulbs' },
  cafe: { wall: 'stucco', c: '#e8e2d5', trim: '#7a5534', win: 'big', sill: .45, top: 'stucco', hood: 'cloth', hc: '#d8cfbd', deep: 1, out: ['bench', 'pots', 'board'], lamp: 'goose' },
  painted: { wall: 'paint', c: '#4fb3b0', trim: '#2f8f8e', win: 'big', sill: .8, top: 'paint', hood: null, out: ['step', 'board'], lamp: 'goose' },
  bistro: { wall: 'wood', c: '#24443a', trim: '#1b332b', win: 'grid', sill: .6, top: 'wood', hood: 'cloth', hc: '#24443a', deep: 1, out: ['planter', 'board'], lamp: 'goose' },
  brick: { wall: 'brick', c: '#8a4530', trim: '#2b2420', win: 'grid', sill: .9, top: 'brick', hood: 'flat', hc: '#2b2420', deep: .7, out: ['pots'], lamp: 'globes' },
  grill: { wall: 'steel', c: '#8b8d8c', trim: '#6e716f', win: 'fold', sill: .25, top: 'corrugated', hood: 'metal', hc: '#7d8a92', deep: 1.1, out: ['crates', 'board'], lamp: 'bulbs' },
  snack: { wall: 'tile', c: '#e9e6dc', trim: '#c23a2b', win: 'counter', sill: .95, top: 'paint', hood: 'stripes', hc: '#c4352b', deep: 1.1, out: ['crates'], lamp: 'strip' },
  noodle: { wall: 'planks', c: '#b98a52', trim: '#6b4a2a', win: 'grid', sill: .75, top: 'planks', hood: 'shingle', hc: '#5a4a3f', deep: .75, out: ['bench', 'pots'], lamp: 'lanterns' },
  shop: { wall: 'paint', c: '#f0eee8', trim: '#33363a', win: 'big', sill: .3, top: null, hood: 'cloth', hc: '#33506b', deep: .9, out: ['planter'], lamp: null },
  workshop: { wall: 'tile', c: '#b4afa0', c2: '#879795', trim: '#3b514e', win: 'roller', top: 'paint', hood: null, out: [], lamp: null },
  old: { wall: 'tile', c: '#b9b3a4', trim: '#9aa0a0', win: 'fold', sill: .3, top: null, hood: 'metal', hc: '#5f87a0', deep: .9, out: ['pots', 'crates'], lamp: null },
  clean: { wall: 'stone', c: '#b7b2a8', trim: '#2c2e31', win: 'big', sill: .2, top: null, hood: null, out: ['step'], lamp: null },
  // decades-old eating places (노포) and tea rooms: brown brick, small beige tiles or cement under sash doors with a paper for every dish
  nopo: { wall: 'brick', c: '#7a4a36', trim: '#a3a6a6', win: 'sash', sill: .72, top: null, hood: 'tarp', hc: '#3d6a50', deep: 1, out: ['stools', 'basins'], lamp: null },
  nopotile: { wall: 'tile', c: '#cbbf9f', trim: '#6a4a30', win: 'sash', sill: .85, top: null, hood: null, out: ['gas', 'chairs'], lamp: null },
  nopowood: { wall: 'stucco', c: '#cfc4a8', trim: '#5b3b24', win: 'sash', sill: .6, top: 'wood', tc: '#4a3020', hood: 'metal', hc: '#6d7f84', deep: .8, out: ['basins', 'briquettes'], lamp: null },
  daepo: { wall: 'tile', c: '#8ea397', trim: '#9b9f9f', win: 'sash', sill: .3, top: null, hood: 'tarp', hc: '#2f5d8c', deep: 1.2, out: ['drum', 'stools'], lamp: 'bulbs' },
  dabang: { wall: 'brick', c: '#5c3728', trim: '#2c1d15', win: 'grid', sill: .95, top: 'wood', tc: '#2f1e15', hood: 'flat', hc: '#2c1d15', deep: .5, out: ['pots'], lamp: 'globes' },
  dark: { wall: 'steel', c: '#2a2c2f', trim: '#1b1c1e', win: 'dark', sill: .1, top: 'steel', hood: 'flat', hc: '#1b1c1e', deep: .7, out: ['planter'], lamp: 'strip' },
};
export const WINDOWS = ['grid', 'big', 'fold', 'dark', 'counter', 'solid', 'none', 'lowfold', 'slats', 'showcase', 'sash', 'books', 'tank', 'bags', 'surf', 'steamer', 'gallery', 'vintage', 'jewels', 'textiles', 'pastry', 'floats', 'dryfish', 'produce', 'espresso', 'loaves', 'cycle', 'brazier', 'press', 'propeller', 'roaster', 'eomuk', 'scuba', 'livewell', 'onggi', 'noodles', 'photobooth', 'copier', 'bowls', 'florist', 'taps', 'sofa', 'stationery', 'tteok', 'claw', 'banchan', 'laundry', 'desktop', 'tyres', 'tools', 'optics', 'bed', 'chest', 'herbs', 'mackerel', 'waffle', 'piano', 'twists', 'paintcans', 'sot', 'rods', 'gelato', 'butcher', 'lattice', 'aquarium', 'denim', 'shoes', 'quilts', 'lobby', 'roller', 'capsule', 'lanternRack', 'oculus', 'bamboo', 'blinds', 'brickarch'], HOODS = ['shingle', 'metal', 'cloth', 'stripes', 'flat', 'tarp', 'continuous', 'inset'], OUT = ['stools', 'chairs', 'basins', 'gas', 'briquettes', 'drum', 'bench', 'pots', 'planter', 'board', 'banner', 'crates', 'step', 'deck', 'menu', 'tub', 'hedge', 'terrace'], LAMPS = ['goose', 'bulbs', 'lanterns', 'globes', 'strip'];

// Many of the game's signs are bare white letters. On a pale front the band behind them is a darker shade of the wall, or the colour of the posts.
const light = c => c[0] * .3 + c[1] * .59 + c[2] * .11;
export const behindSign = (c, trim) => light(c) < .3 ? c : Math.min(...c) < Math.max(...c) * .45 ? mul(c, .42) : light(trim) < .2 ? trim : rgb('#3a3c3f');

/** Leaves of the sash window of an old eating place, left to right: [middle, width, paper]. A paper with one dish hangs in most of them. The letters are put
 *  on by glass-words.js, SHEET metres off the wall, just before the paper. */
export const SHEET = .034, PAPER = [1.12, 2.16];
export function sashes(o, w, bay) {
  const k = { ...KINDS[o.k], ...o }; if (k.win !== 'sash') return [];
  const [da, db] = doorOf(w, bay), left = da < w / 2, x0 = left ? db + .05 : .19, x1 = left ? w - .19 : da - .05, n = Math.max(1, Math.round((x1 - x0) / .78));
  return x1 - x0 > .4 ? Array.from({ length: n }, (_, i) => [x0 + (x1 - x0) * (i + .5) / n, (x1 - x0) / n, i === (n >> 1) || rnd(bay * 3.1 + i * 7.7 + w, 6) < .68]) : [];
}

/** One bay. w its width, bay its number (which side the door is on), lv 2 near, 1 middle, 0 far.
 *  can(a, d): may something stand there (not on the carriageway). open: false while the shutter is down. */
export function front(W, o, w, bay, lv = 2, can = () => true, open = true, height = 4.2, grade) {
  W.closed = !open;
  const k = { ...KINDS[o.k], ...o }, wall = S[k.wall] ?? 0, c = rgb(k.c), trim = rgb(k.trim), [da, db] = doorOf(w, bay), left = da < w / 2, e = .19;
  W.standardHead = k.win !== 'lowfold';
  if (lv && (k.fit === 'atriumLeft' || k.fit === 'atriumRight')) return teaHouse(W, w, k.fit === 'atriumLeft', da, db, lv > 1, can);
  if (k.win === 'lowfold') return lowFoldingFront(W, k, w, da, db, lv, can, open);
  const near = lv > 1, x0 = left ? db + .05 : e, x1 = left ? w - e : da - .05, seed = o.s || 0, H = 3.06, dep = .11;
  let hood = k.hood && k.hood !== 'none' ? k.hood : null, deep = hood ? k.deep || .9 : 0;
  const continuous = hood === 'continuous', recessed = hood === 'inset';
  const fabric = continuous || recessed || hood === 'cloth' || hood === 'stripes';
  const fabricSurface = hood === 'stripes' ? S.stripes : S.cloth;
  const valance = recessed ? .065 : .22;
  while (deep > .4 && !can(w / 2, deep)) deep -= .2;
  // The uphill edge of a level shop can be more than a metre below
  // the pavement. Flatten the cloth first, shorten its hanging edge next,
  // then leave it rolled up if even a shallow pitch cannot clear the walk.
  let hem = 3.1 - (recessed ? .35 : .52) * deep - valance, inset = false;
  if (fabric && grade && deep > .4) {
    const high = Math.max(0, grade(.04, deep, true), grade(w / 2, deep, true), grade(w - .04, deep, true));
    const clear = (1.98 + high) * 4.2 / height;
    inset = clear > hem && clear > 2.55;
    hem = Math.max(hem, clear);
    if (hem > 2.96) hood = null;
  }
  if (hood) W.shade = .72; // the canopy's own shade on the wall
  // Posts at both ends, a strip between the door and the end, the head over door and window.
  W.box(0, e, FOOT, H, 0, dep, c, wall, 'b'); W.box(w - e, w, FOOT, H, 0, dep, c, wall, 'b');
  if (left) W.box(e, da - .03, FOOT, H, 0, dep - .02, c, wall, 'btlr'); else W.box(db + .03, w - e, FOOT, H, 0, dep - .02, c, wall, 'btlr');
  W.box(e, w - e, 2.42, H, 0, dep - .01, c, wall, 'lrt');
  // The sign may continue over a neighbouring bay with a different finish.
  // Recess this band behind both 7.5 cm trays and 10 cm halo boxes (src/signs.js).
  if (k.top) { W.shade = 1; W.box(0, w, H, 4.12, 0, .06, k.tc ? rgb(k.tc) : behindSign(c, trim), S[k.top] ?? 0, near ? '' : 'b'); if (hood) W.shade = .72; }
  else W.box(0, w, H, 3.2, 0, .12, trim, 0);
  // The window beside the door.
  const win = k.win, sill = Math.min(1.3, k.sill ?? .4), span = x1 - x0;
  if (span > .4 && win !== 'none') {
    if (win === 'roller') rollingFront(W, x0, x1, trim, rgb(k.c2 || k.c), lv, open);
    else if (win === 'oculus') courtyardWindow(W, x0, x1, c, trim, lv);
    else if (win === 'brickarch') brickArch(W, x0, x1, c, rgb(k.c2 || k.c), near);
    else if (win === 'solid') {
      W.box(x0, x1, FOOT, 2.42, 0, dep - .01, c, wall, 'btlr');
      if (near) { const m = (x0 + x1) / 2; W.box(m - .5, m + .5, 1.15, 1.85, dep - .01, dep + .03, trim, S.wood); W.box(m - .42, m + .42, 1.22, 1.78, dep, dep + .035, rgb('#2a241c'), S.glass, 'lrtb'); }
    } else {
      if (sill > .05) W.box(x0, x1, FOOT, sill, 0, dep - .01, win === 'counter' && k.c2 ? rgb(k.c2) : c, wall, 'blr');
      const n = win === 'grid' ? Math.max(2, Math.round(span / .62)) : win === 'fold' ? Math.max(2, Math.round(span / .72)) : win === 'dark' ? Math.max(1, Math.round(span / .95)) : win === 'sash' ? Math.max(1, Math.round(span / .78)) : 1, b = win === 'fold' ? .045 : win === 'big' ? .04 : .032;
      if (win === 'dark') W.box(x0, x1, sill, 2.42, 0, .035, rgb('#0d1012'), S.glass, 'btlr');
      if (lv > 0) {
        for (let i = 0; i <= n; i++) { const m = x0 + span * i / n, q = i && i < n ? b : b * 1.5; W.box(Math.max(x0, m - q), Math.min(x1, m + q), sill, 2.42, 0, .075, trim, 0, near ? 'bt' : 'btlr'); }
        W.box(x0, x1, 2.34, 2.42, 0, .08, trim, 0, 'tlr'); W.box(x0, x1, sill, sill + .07, 0, .1, trim, 0, 'blr');
        if (near && win === 'grid') for (const y of [sill + (2.38 - sill) * .36, sill + (2.38 - sill) * .7]) W.box(x0, x1, y - .016, y + .016, 0, .06, trim, 0, 'btlr');
        if (near && win === 'fold') W.box(x0, x1, .82, .86, 0, .07, trim, 0, 'btlr');
        if (near && win === 'dark') for (let i = 0; i < n; i++) { const m = x0 + span * (i + .5) / n + (i & 1 ? -1 : 1) * span / n * .36; W.box(m - .015, m + .015, .9, 1.5, .09, .115, rgb('#a58a55'), 0, 'bt'); }
        if (win === 'capsule' && open) capsuleWindow(W, x0, x1, sill, trim, near);
        if (win === 'lanternRack' && open) lanternRack(W, x0, x1, sill, trim, near, can);
        if (win === 'blinds' && open) blinds(W, x0, x1, sill, rgb(k.c2 || k.c), near);
        if (win === 'sash') papers(W, sashes(k, w, bay), sill, trim, near, open, seed);
        if (win === 'slats') screen(W, x0, x1, sill, da, db, c, trim, near, open);
        if (win === 'pastry') pastryWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'floats') floatsWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'dryfish') dryfishWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'produce') produceWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'espresso') espressoWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'loaves') loavesWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'cycle') cycleWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'brazier') brazierWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'press') pressWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'propeller') propellerWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'roaster') roasterWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'eomuk') eomukWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'scuba') scubaWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'onggi') onggiWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'noodles') noodlesWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'photobooth') photoboothWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'copier') copierWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'bowls') bowlsWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'florist') floristWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'taps') tapsWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'sofa') sofaWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'stationery') stationeryWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'tteok') tteokWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'claw') clawWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'banchan') banchanWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'laundry') laundryWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'desktop') desktopWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'tyres') tyresWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'tools') toolsWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'optics') opticsWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'bed') bedWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'chest') chestWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'herbs') herbsWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'mackerel') mackerelWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'waffle') waffleWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'piano') pianoWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'twists') twistsWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'paintcans') paintcansWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'sot') sotWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'rods') rodsWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'gelato') gelatoWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'butcher') butcherWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'lattice') latticeWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'aquarium') aquariumWindow(W, x0, x1, sill, trim, near, open, seed, can);
        if (win === 'denim') denimWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'shoes') shoesWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'quilts') quiltsWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'bamboo' && open) bambooWindow(W, x0, x1, near, can, seed);
        if (win === 'lobby') lobbyWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'textiles') textilesWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'jewels') jewelsWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'vintage') vintageWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'gallery') galleryWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'steamer') steamerWindow(W, x0, x1, sill, near, open, can);
        if (win === 'surf') surfWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'bags') bagWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'tank' || win === 'livewell') seafoodWindow(W, x0, x1, near, open, can, win === 'livewell');
        if (win === 'books') bookWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'showcase') servingCase(W, x0, x1, sill, trim, near, open, can);
        if (win === 'counter') { W.box(x0 - .02, x1 + .02, sill + .02, sill + .08, 0, .38, rgb('#b8a37c'), S.wood); }
      }
    }
  }
  if (k.fit && lv > 0 && span > .42) fittings(W, k, x0, x1, near, can, open);
  // Canopy: below the sign, so the sign stays readable.
  if (hood === 'tarp') tarp(W, w, deep, rgb(k.hc || '#3d6a50'), near, seed);
  else if (hood) {
    // Meet the adjoining canopy at the seam or expose a stone pier between shades.
    const edge = continuous ? 0 : recessed ? .23 : .04;
    const hc = rgb(k.hc || '#444444'), a0 = edge, a1 = w - edge, y0 = 3.1, drop = hood === 'flat' ? 0 : hood === 'metal' ? .22 : .38, y1 = fabric ? Math.min(3.04, hem + valance) : y0 - drop * deep;
    W.shade = 1;
    if (hood === 'flat') W.box(a0, a1, y0 - .1, y0, 0, deep, hc, S.paint);
    else W.slope(a0, a1, y0, .1, y1, deep, fabric ? .02 : .06, hc, hood === 'metal' ? S.corrugated : hood === 'shingle' ? S.shingle : fabricSurface, hood === 'shingle' ? rgb('#5a3d26') : hc);
    // The slope already closes its 2 cm edge. Start the valance immediately below it.
    if (fabric) W.quad([[a0, hem, deep], [a1, hem, deep], [a1, y1 - .02, deep], [a0, y1 - .02, deep]], [0, 0, 1], hc, fabricSurface, [[a0, 9], [a1, 9], [a1, 8.8], [a0, 8.8]], near);
    else if (near && hood !== 'flat') for (const a of [a0 + .25, a1 - .25]) W.box(a - .025, a + .025, y1 - .16, y1 - .06, .1, deep - .08, rgb('#2f2620'), S.wood, 't');
    if (lv && (continuous || recessed)) {
      for (const a of [.095, w - .095]) {
        W.box(a - .091, a + .091, FOOT, H, .11, .17, recessed ? c : trim, recessed ? S.stone : S.wood, 'b');
        if (recessed) W.box(a - .095, a + .095, 2.91, 3.05, .17, .22, mul(c, .88), S.stone);
      }
      if (near && !inset && deep > .45) for (const a of [a0 + .15, a1 - .15])
        W.slope(a - .014, a + .014, 2.43, .12, y1 - .05, deep - .04, .025, trim, S.steel);
    }
    // Keep the diagonal supports below the board, even on narrow shop fronts.
    if (near && hood === 'flat' && deep > .2) for (const a of [a0 + .3, a1 - .3]) W.slope(a - .012, a + .012, y0 - .49, .10, y0 - .096, deep - .075, .024, hc, 0);
  }
  if (lv < 1) return;
  // Lamps.
  // Keep the light inside the jamb clearance when its awning was raised.
  const lampD = hood ? Math.min(deep - .1, inset ? .24 : .75) : .3, ly = hood ? 2.62 : 2.9, L = fabric && !hood ? null : k.lamp;
  W.shade = 1;
  if (L === 'goose' && near) for (const a of [w * .25, w * .75]) {
    const h = hood ? 2.82 : 3.01, d = inset ? .24 : .42;
    W.slope(a - .014, a + .014, h - .082, .075, h, d - .1, .028, BLACK, S.steel);
    W.box(a - .014, a + .014, h - .028, h, d - .1, d + .014, BLACK, S.steel, 'l');
    W.cyl(a, d, h - .17, h - .022, .1, .03, 8, BLACK, 0, false);
    W.bulb(a, h - .17, d, .045, WARM);
  }
  if (L === 'bulbs') { const n = Math.round(w / .55); for (let i = 0; i < n; i++) { const a = w * (i + .5) / n; if (near) W.box(a - .004, a + .004, ly, ly + .28, lampD, lampD + .008, BLACK, 0, 'btlr'); W.bulb(a, ly - .03, lampD, .05, WARM); } }
  if (L === 'lanterns') { const col = rgb(k.lc || '#e8512f'), n = Math.max(2, Math.round(w / 1.3)); for (let i = 0; i < n; i++) { const a = w * (i + .5) / n; W.cyl(a, lampD, ly - .27, ly, .1, .1, 6, col, S.lamp, false); if (near) { W.cyl(a, lampD, ly, ly + .035, .07, .07, 6, BLACK); W.cyl(a, lampD, ly - .3, ly - .27, .07, .07, 6, BLACK); } } }
  if (L === 'globes') for (const a of [.123, w - .123]) { W.box(a - .02, a + .02, 2.16, 2.2, .1, .26, BLACK, 0); W.bulb(a, 2.3, .24, .11, WARM); }
  if (L === 'strip') W.box(x0, x1, 2.44, 2.48, .1, .14, WARM, S.lamp, 'lrt');
  // Things on the pavement, from the end post towards the door. They never stand before the door.
  const far = left ? w - .12 : .12, sgn = left ? -1 : 1, room = (left ? w - .1 : da - .1) - (left ? db + .15 : .1);
  let at = 0;
  // The clear spot includes elbow room. Fit the actual feet inside it.
  const place = (len, d, half, back, front) => {
    if (at + len > room) return null;
    const a = far + sgn * (at + len / 2);
    if (!can(a - len / 2, d) || !can(a + len / 2, d)) return null;
    at += len + .08;
    return W.stand(a, d * .6, half, back, front) ? a : null;
  };
  const list = [k.out, ...(k.more ? [k.more] : [])].flat().filter(Boolean);
  if (list.includes('deck') && can(w / 2, 1.1)) W.box(Math.min(x0, x1) - .1, Math.max(x0, x1) + .1, -.3, .1, 0, 1.05, rgb('#7c5a3a'), S.planks);
  // Keep both treads below the door clearance and retreat on narrow pavements.
  if (list.includes('terrace')) {
    const across = [.04, w / 2, w - .04];
    const fits = d => across.every(a => can(a, d));
    const levels = grade ? across.map(a => grade(a, .66)) : [0];
    const high = Math.max(...levels), low = Math.min(...levels);
    const raised = high < -.08, landing = raised ? .64 : .33, edge = raised ? .92 : .66;
    // A raised doorway already has narrow automatic steps. Extend the landing
    // over their .62 m lip and follow the pavement at the door, not the low end.
    if (low >= -.48 && high <= .04 && high - low <= .28 && fits(landing)) {
      const wide = fits(edge), stone = rgb('#958f84'), mat = rgb(k.c2 || '#38553c');
      const lower = raised ? Math.max(-.15, Math.min(high, grade((da + db) / 2, .66)) / 2 + .015) : .05;
      const upper = raised ? .012 : .105;
      W.box(0, w, FOOT, wide ? lower : upper, 0, wide ? edge : landing, stone, S.stone, 'b');
      if (wide) {
        W.box(0, w, lower, upper, 0, landing, stone, S.stone, 'b');
        for (const a of [0, w - .16]) W.box(a, a + .16, lower, upper + .175, .12, edge, c, S.stone, 'b');
        W.box(.17, w - .17, lower, lower + .009, landing, edge - .005, mat, S.cloth, 'b');
        W.box(.17, w - .17, upper, upper + .009, 0, landing - .005, mat, S.cloth, 'b');
      }
    }
  } else if (list.includes('step')) W.box(0, w, -.3, .06, 0, .34, k.wall === 'paint' ? mul(c, .9) : rgb('#8f8c86'), k.wall === 'paint' ? 0 : S.stone);
  for (const [i, t] of list.entries()) {
    if (!open && (t === 'board' || t === 'menu' || t === 'banner' || t === 'crates' || t === 'drum' || t === 'basins')) continue;
    const h = q => rnd(seed + i * 17.7, q);
    if (t === 'bench') { const a = place(1.25, .5, .53, .2, .44); if (a === null) continue; const b = rgb(h(1) < .5 ? '#9a6b3c' : '#5a3c24'); W.block(a - .6, a + .6, .38, .43, .16, .48, b, S.wood); for (const q of [-.5, .5]) W.block(a + q - .03, a + q + .03, 0, .38, .2, .44, mul(b, .7), S.wood); }
    if (t === 'pots') for (let j = 0, m = 1 + (h(2) < .7) + (h(3) < .35); j < m; j++) {
      const r = .13 + .07 * h(10 + j), a = place(r * 2 + .12, .5); if (a === null) break; const y = .2 + .22 * h(20 + j), col = POT[Math.floor(h(30 + j) * POT.length)], d = .3 + .06 * h(5 + j), g = LEAF[Math.floor(h(40 + j) * 4)], tall = .22 + .4 * h(50 + j);
      W.cyl(a, d, 0, y, r * .75, r, near ? 8 : 5, col, S.paint, false); if (near) W.cyl(a, d, y - .04, y - .03, r * .95, r * .95, 8, rgb('#2c211a')); W.bush(a, y + tall * .8, d, r * 1.25, tall, r * 1.2, g, near ? 13 : 5, near ? .12 : .2);
    }
    if (t === 'hedge' && !at && span > .8 && [x0, (x0 + x1) / 2, x1].every(a => can(a, .9))) {
      // Reserve the whole window. End shrubs stay back from both door jambs.
      at = room;
      const n = Math.min(9, 1 + Math.ceil((span - .8) / .38));
      const pos = j => x0 + .4 + (span - .8) * j / (n - 1);
      // On a hill step the bed between shrubs, keeping every rim level.
      // Stop at a single shrub if even its own footing straddles a kerb.
      function bed(lo, hi, left, right) {
        if (!W.stand((left + right) / 2, .55, (right - left) / 2, .39, .73)) {
          if (hi - lo === 1) return;
          const mid = (lo + hi) >> 1, edge = pos(mid - .5);
          bed(lo, mid, left, edge);
          bed(mid, hi, edge, right);
          return;
        }
        W.block(left, right, 0, .22, .39, .73, rgb('#938879'), S.stone);
        for (let j = lo; j < hi; j++)
          W.bush(pos(j), .39, .56, .22, .21 + h(j) * .07, .16, LEAF[j % 4], near ? 7 : 3, .14);
      }
      bed(0, n, x0, x1);
    }
    if (t === 'planter') { const len = Math.min(1.6, room - at - .05); if (len < .7) continue; const a = place(len, .45, len / 2, .12, .45); if (a === null) continue; const col = k.pc ? rgb(k.pc) : h(1) < .5 ? BLACK : rgb('#6b4a2e'); W.block(a - len / 2, a + len / 2, 0, .46, .12, .45, col, S.planks); for (let j = 0, m = Math.round(len / .4); j < m; j++) W.bush(a - len / 2 + len * (j + .5) / m, .62, .28, .24, .2 + .1 * h(6 + j), .18, LEAF[Math.floor(h(7) * 4)], near ? 9 : 4, near ? .12 : .2); }
    if (t === 'tub') { const a = place(.75, .7); if (a === null) continue; W.cyl(a, .42, 0, .42, .24, .3, near ? 10 : 6, POT[Math.floor(h(1) * 5)], 0, false); W.cyl(a, .42, .42, .75, .03, .025, 4, rgb('#5a4632'), 0, false); W.bush(a, 1.15, .42, .36, .5, .32, LEAF[Math.floor(h(2) * 4)], near ? 26 : 8, near ? .15 : .28); }
    if (t === 'board') { const a = place(.62, 1, .27, .42, .82); if (a === null) continue; const col = h(1) < .6 ? BLACK : rgb('#7a5534'); for (const q of [-1, 1]) W.quad([[a - .27 * q, 0, .62 + q * .2], [a + .27 * q, 0, .62 + q * .2], [a + .27 * q, .95, .62 + q * .03], [a - .27 * q, .95, .62 + q * .03]], [0, .2 * q, .98 * q], col, 0, [[0, 0], [1, 0], [1, 1], [0, 1]], true); W.quad([[a - .22, .12, .81], [a + .22, .12, .81], [a + .22, .88, .665], [a - .22, .88, .665]], [0, .19, .98], rgb(h(2) < .5 ? '#22312a' : '#efe9da'), S.print, [[0, 0], [1, 0], [1, 1], [0, 1]]); }
    if (t === 'banner') { const a = place(.7, .8); if (a === null) continue; const col = rgb(k.bc || ['#c22f4f', '#2f7a55', '#e4b23a', '#f2efe8'][Math.floor(h(1) * 4)]); W.quad([[a - .3, .12, .45], [a + .3, .12, .45], [a + .3, 1.85, .4], [a - .3, 1.85, .4]], [0, 0, 1], col, S.print, [[0, 0], [1, 0], [1, 2.6], [0, 2.6]], true); W.block(a - .3, a + .3, 0, .07, .3, .6, BLACK); W.box(a - .012, a + .012, .07, 1.9, .38, .4, rgb('#8b8d8f'), 15, 'bt'); }
    if (t === 'crates') { const a = place(.5, .5, .21, .14, .46); if (a === null) continue; const m = 1 + Math.floor(h(1) * 3); for (let j = 0; j < m; j++) W.block(a - .21, a + .21, j * .255, (j + 1) * .255, .14, .46, rgb(['#1f6b45', '#b3392c', '#d4a127', '#2f5f9a'][Math.floor(h(2 + (j >> 1)) * 4)]), S.corrugated); }
    if (OLD[t]) OLD[t](W, place, h, near);
    if (t === 'menu') { W.stand(null); const a = left ? w - e / 2 - .28 : e / 2 + .28; W.box(a - .3, a + .3, 1.15, 1.95, dep, dep + .03, BLACK); W.box(a - .26, a + .26, 1.19, 1.91, dep, dep + .034, rgb('#f1ead9'), S.print, 'btlr'); }
  }
}

// Workshop service opening beside the door. The room behind the glass stays
// visible until the shop closes. Side tracks guide the moving slats
// and the weighted bottom bar. Keep the casing clear of the projecting sign tray.
function rollingFront(W, l, r, trim, metal, level, open) {
  const left = l + .07, right = r - .07, span = right - left;
  const edge = open ? 2.21 : .13, shade = mul(trim, .4);
  W.box(l, r, 2.36, 2.66, 0, .244, metal, S.steel, 'lrt');
  W.box(left, right, edge, 2.36, 0, .081, metal, S.steel, 'tlr');
  W.box(left, right, edge - .073, edge, 0, .12, trim, S.steel, 'tlr');
  if (!level) return;
  for (const x of [l, right]) {
    W.box(x, x + .07, .02, 2.36, 0, .135, trim, S.steel, 'bt');
    if (level > 1) W.box(x + .023, x + .04, .02, 2.36, .135, .141, metal, S.steel, 'btlr');
  }
  if (open) {
    // The rail separates the fixed transom from the sliding leaves.
    const n = Math.max(2, Math.round(span / 1.12));
    for (let i = 1; i < n; i++) {
      const x = left + span * i / n;
      W.box(x - .024, x + .024, .05, 2.13, 0, .063, trim, S.steel, 'bt');
    }
    W.box(left, right, 1.76, 1.81, 0, .075, trim, S.steel, 'lr');
    W.box(left, right, .03, .14, 0, .09, metal, S.steel, 'blr');
    W.box(left + span * .18, right - span * .18, 2.32, 2.36, .154, .202, rgb('#c7e2df'), S.lamp, 'tlr');
  } else {
    const n = level === 2 ? 19 : 9;
    for (let j = 1; j <= n; j++) {
      const y = edge + (2.36 - edge) * j / (n + 1);
      W.box(left, right, y - .014, y, .081, .096, shade, S.steel, 'btlr');
      if (level === 2) W.box(left, right, y, y + .017, .081, .096, mul(metal, 1.23), S.steel, 'blr');
    }
    if (level === 2) for (const x of [left + span * .22, right - span * .22]) {
      W.box(x - .092, x + .092, .27, .296, .096, .136, shade, S.steel, 'lr');
      for (const u of [x - .092, x + .072]) W.box(u, u + .02, .242, .297, .081, .132, trim, S.steel, 't');
    }
  }
}

// The rail across a sash window, frosted glass below it and a yellowed paper in each leaf.
function papers(W, list, sill, trim, near, open, seed) {
  for (const [i, [m, b, paper]] of list.entries()) {
    const l = m - b / 2, r = m + b / 2, rail = Math.max(sill + .1, .98);
    W.box(l, r, rail, rail + .05, 0, .065, trim, 0, near ? 'lr' : 'btlr');
    if (rail - sill > .16) W.box(l, r, sill + .07, rail, 0, .02, rgb('#aeb8b6'), S.paint, 'btlr');
    if (near && i % 2) W.box(l + .055, l + .08, 1.2, 1.42, .06, .08, rgb('#3a3c3d'), S.steel, 'bt');
    if (!open || !paper) continue;
    const e = Math.min(.17, b * .27), q = (rnd(seed + i * 3.7, 2) - .5) * .018, c = rgb(['#e9e2cc', '#f0ecdf', '#e3d9bd'][Math.floor(rnd(seed + i, 4) * 3)]);
    W.quad([[m - e, PAPER[0], .026], [m + e, PAPER[0] + q, .026], [m + e, PAPER[1] + q, .026], [m - e, PAPER[1], .026]], [0, 0, 1], c, S.paint, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  }
}

// A tarpaulin over a frame of steel pipe: it sags between the pipes and hangs down in front.
function tarp(W, w, deep, c, near, seed) {
  const a0 = .05, a1 = w - .05, y0 = 3.08, n = near ? Math.max(2, Math.round(w / 1.1)) : 1, fall = .3 * deep, edge = y0 - fall;
  W.shade = 1;
  for (let i = 0; i < n; i++) {
    const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n, m = (a + b) / 2, sag = near ? .05 + .03 * rnd(seed + i, 7) : 0, ny = deep / Math.hypot(deep, fall), nd = fall / Math.hypot(deep, fall);
    const y = d => y0 - fall * d / deep;
    for (const [p, q, yp, yq] of near ? [[a, m, 0, sag], [m, b, sag, 0]] : [[a, b, 0, 0]]) {
      W.quad([[p, y(deep) - yp * .5, deep], [q, y(deep) - yq * .5, deep], [q, y0 - yq, .1], [p, y0 - yp, .1]], [0, ny, nd], c, S.cloth, [[p, deep], [q, deep], [q, 0], [p, 0]], true);
      const low = edge - .24 - .05 * rnd(seed + i + p, 8);
      W.quad([[p, low, deep + .02], [q, low, deep + .02], [q, edge - yq * .5, deep], [p, edge - yp * .5, deep]], [0, .05, .99], mul(c, .92), S.cloth, [[p, 9], [q, 9], [q, 8.8], [p, 8.8]], near);
    }
  }
  if (!near) return;
  const pipe = rgb('#7f8482');
  for (const a of [a0 + .03, w / 2, a1 - .03]) W.slope(a - .014, a + .014, y0 - .09, .1, edge - .09, deep - .02, .028, pipe, S.steel);
  W.box(a0, a1, edge - .1, edge - .072, deep - .04, deep - .012, pipe, S.steel);
}

// Things that stand before old eating places. place(length, depth) gives the middle of a free spot, or null.
const STEEL = rgb('#a9adab'), PLASTIC = ['#c23b2e', '#2f62a8', '#c23b2e', '#d9d6cc'].map(rgb), CLAY = rgb('#8a3b26');
const stool = (W, a, d, y, c, legs) => {
  W.block(a - .15, a + .15, y + .4, y + .43, d - .15, d + .15, c);
  if (legs) for (const i of [-1, 1]) for (const j of [-1, 1]) W.block(a + i * .135 - .018, a + i * .135 + .018, y, y + .4, d + j * .135 - .018, d + j * .135 + .018, c);
};
const OLD = {
  stools(W, place, h, near) { const a = place(.42, .5, .16, .167, .473); if (a === null) return; const c = PLASTIC[Math.floor(h(1) * 4)], n = 2 + Math.floor(h(2) * 4); for (let j = 0; j < n; j++) stool(W, a + (h(j + 3) - .5) * .02, .32, j * .075, c, near && !j || near && j === n - 1); },
  chairs(W, place, h, near) {
    const a = place(.56, .6, .22, .14, .52); if (a === null) return; const c = h(1) < .55 ? rgb('#2f62a8') : rgb('#c9c6ba'), n = 3 + Math.floor(h(2) * 3);
    for (const i of [-1, 1]) for (const d of [.16, .5]) W.block(a + i * .2 - .02, a + i * .2 + .02, 0, .42, d - .02, d + .02, c);
    for (let j = 0; j < n; j++) { const y = .42 + j * .085; W.block(a - .23, a + .23, y, y + .035, .12 + j * .012, .54 + j * .012, c); if (near || j === n - 1) W.block(a - .22, a + .22, y + .1, y + .42, .11 + j * .012, .135 + j * .012, c); }
  },
  basins(W, place, h, near) {
    for (let j = 0, n = 1 + Math.round(h(1) * 2); j < n; j++) {
      const r = .2 + .06 * h(4 + j), a = place(r * 2 + .04, .55); if (a === null) return;
      W.cyl(a, .32, 0, .24, r * .72, r, near ? 9 : 5, CLAY, 0, false); W.cyl(a, .32, .19, .2, r * .9, r * .9, near ? 8 : 6, rgb('#33261b'));
      W.bush(a, .36, .32, r * .95, .18 + .14 * h(8 + j), r * .9, LEAF[(j + 1) % 4], near ? 10 : 4, .11);
    }
  },
  gas(W, place, h, near) {
    for (let j = 0, n = 1 + (h(1) < .5); j < n; j++) {
      const a = place(.4, .5), m = near ? 10 : 6; if (a === null) return;
      const c = rgb('#9fa3a0'); W.cyl(a, .3, .02, .78, .165, .165, m, c, 0, false); W.cyl(a, .3, .78, .88, .165, .08, m, c, 0); W.cyl(a, .3, .88, .98, .09, .09, near ? 8 : 4, rgb('#6f7472')); W.cyl(a, .3, .36, .5, .168, .168, m, rgb('#b8b9b2'), 0, false);
    }
  },
  briquettes(W, place, h, near) {
    const a = place(.5, .5); if (a === null) return; const n = 3 + Math.floor(h(1) * 3);
    for (const i of [-1, 1]) for (let j = 0; j < n - (i > 0 ? 1 : 0); j++) W.cyl(a + i * .1, .26, j * .145, j * .145 + .138, .075, .075, near ? 8 : 5, j % 3 === 2 ? rgb('#b9a28c') : rgb('#242426'));
  },
  drum(W, place, h, near) {
    const a = place(1.1, 1.05); if (a === null) return; const c = rgb(h(1) < .5 ? '#6d2c22' : '#2f4a52'), n = near ? 12 : 7;
    for (const [y, q] of [[0, .26], [.27, .52], [.53, .7]]) W.cyl(a, .56, y, q, .25, .25, n, c, S.steel, false);
    for (const y of [.265, .525]) W.cyl(a, .56, y - .012, y + .012, .262, .262, n, mul(c, .8), S.steel, false);
    W.cyl(a, .56, .7, .725, .43, .43, near ? 14 : 8, STEEL, S.steel); W.cyl(a, .56, .725, .74, .13, .13, near ? 10 : 6, rgb('#3b3531'));
    if (near) for (const i of [-1, 1]) stool(W, a + i * .37, .85, 0, PLASTIC[Math.floor(h(3) * 3)], true);
  },
};

// A low, single-storey front at 69 Gwanak-ro 14-gil. The worker scales
// the 4.2 m profile to 2.737 m here. A normal 2.42 m head would come
// down to 1.58 m. Keep both doors, the open shop windows and the original
// lit sign. The narrow metal cap sits above the sign, the lip below it.
function lowFoldingFront(W, k, w, da, db, lv, can, open) {
  const jamb = rgb(k.trim), metal = rgb(k.c), wood = rgb(k.c2), board = rgb(k.tc);
  const light = rgb('#e3d8c6'), left = da < w / 2;
  const l = left ? db + .08 : .158, r = left ? w - .158 : da - .08;
  const frame = (a, b, y, top, d, c, skip = 'bt') => W.box(a, b, y, top, 0, d, c, S.steel, skip);
  // Recessed backing for the existing game sign. Even the halo casing
  // stands 10 cm proud. The new face stops at 6 cm.
  W.box(.002, w - .002, 2.848, 4.072, 0, .06, board, S.paint, 'bt');
  frame(.002, w - .002, 2.788, 2.841, .108, light, '');
  frame(.002, w - .002, 4.122, 4.174, .121, light, '');
  for (const [a, b] of [[.004, .15], [w - .15, w - .004]]) frame(a, b, FOOT, 2.78, .124, metal);
  frame(da - .076, da - .008, FOOT, 2.78, .107, jamb);
  frame(db + .008, db + .076, FOOT, 2.78, .107, jamb);
  frame(left ? .154 : db + .08, left ? da - .08 : w - .154, FOOT, 2.78, .092, jamb);
  frame(l, r, 2.665, 2.78, .098, jamb);
  frame(l, r, .167, .27, .09, jamb);
  if (!lv) return;

  // The window is divided into sliding leaves, with the steel track
  // and hinges fitted on the outside. No new glass covers the lit room.
  const n = Math.max(2, Math.round((r - l) / .66));
  for (let j = 1; j < n; j++) {
    const x = l + (r - l) * j / n;
    frame(x - .033, x + .033, .275, 2.66, .082, jamb);
    if (lv === 2) {
      W.box(x - .025, x - .011, .28, 2.65, .082, .09, metal, S.steel, 'bt');
      for (const y of [.49, 2.19]) W.box(x + .002, x + .029, y, y + .11, .082, .108, metal, S.steel);
    }
  }
  W.box(l, r, 2.717, 2.747, .098, .126, WARM, S.lamp, 'lr');
  const fits = (a, b, d) => can(a, d) && can((a + b) / 2, d) && can(b, d);
  if (k.out.includes('step') && fits(.01, w - .01, .29)) {
    W.box(.006, w - .006, -.34, .153, 0, .27, wood, S.planks, 'b');
    if (lv === 2) W.box(.015, w - .015, .126, .155, .27, .286, mul(wood, .77), S.wood, 'b');
    if (fits(da, db, .515)) W.box(da, db, -.22, .081, .29, .51, wood, S.planks, 'b');
  }
  if (!open || lv < 2 || r - l < 1.14) return;
  // Two different poster sizes on the outer leaves. Keep the path from
  // both doors to the road clear. The print shader uses no actual copy.
  const a = left ? l + .134 : .14, b = left ? r - .11 : a + .62;
  if (k.out.includes('banner') && fits(a, b, .48)) {
    W.stand((a + b) / 2, .4);
    const bottom = left ? .29 : .13, top = left ? 1.52 : 1.719;
    W.quad([[a, bottom, .411], [b, bottom, .411], [b, top, .39], [a, top, .39]],
      [0, .016, 1], rgb(k.bc), S.print, [[0, 0], [1, 0], [1, 1], [0, 1]], true);
    for (const x of [a, b]) {
      W.block(x - .014, x + .014, .027, top + .014, .35, .378, jamb, S.steel);
      W.block(x - .065, x + .065, -.01, .026, .308, .477, metal, S.steel);
    }
    W.stand(null);
  }
  const stand = left ? db + .375 : da - .375;
  if (k.out.includes('menu') && fits(stand - .19, stand + .19, .61)) {
    W.stand(stand, .483);
    W.cyl(stand, .483, -.011, .036, .142, .137, 8, metal, S.steel);
    W.cyl(stand, .483, .036, .926, .016, .016, 6, metal, S.steel, false);
    W.block(stand - .181, stand + .181, .926, 1.347, .45, .512, jamb, S.steel);
    W.box(stand - .159, stand + .159, .95, 1.323, .512, .522, light, S.print, 'btlr');
    W.stand(null);
  }
}

// Upright cedar battens on the outside of the existing lit glazing.
// Use the same spacing at both close distances so the screen does not
// change phase on approach. The split fabric stops above the door.
function screen(W, l, r, sill, da, db, wood, trim, near, open) {
  const count = Math.min(24, Math.max(3, Math.round((r - l) / .158)));
  const pitch = (r - l) / count, pw = Math.min(pitch * .22, .033);
  const pale = mul(wood, 1.27);
  for (let i = 0; i < count; i++) {
    const a = l + pitch * (i + .5);
    W.box(a - pw, a + pw, sill + .06, 2.415, .061, .126, i % 3 ? wood : pale, S.wood, near ? 'bt' : 'btlr');
  }
  W.box(l, r, 2.398, 2.492, .098, .14, trim, S.planks, 'lr');
  if (near) {
    W.box(l, r, .812, .872, .059, .104, trim, S.planks, 'lr');
    W.box(l, r, 2.492, 2.77, .1, .112, trim, S.wood, 'btlr');
    for (let i = 0; i < count; i++) {
      const a = l + pitch * (i + .5);
      W.box(a - pw, a + pw, 2.492, 2.77, .11, .135, wood, S.wood, 'bt');
    }
  }
  if (!open) return;
  const fabric = rgb('#efe2c7');
  W.box(da - .08, db + .08, 2.621, 2.663, .1, .183, trim, S.wood, 'lr');
  for (let i = 0; i < 3; i++) {
    const a = da + (db - da) * i / 3, b = a + (db - da) / 3, y = 2.22 + (i === 1 ? .054 : 0);
    W.quad([[a + .018, y, .208], [b - .018, y, .204], [b, 2.64, .185], [a, 2.64, .185]], [0, .052, .999],
      fabric, S.cloth, [[a, 1], [b, 1], [b, 0], [a, 0]], true);
  }
}

// A takeout window. No pane is overpainted. The open counter projects
// only where all three sample points have room on the pavement.
function servingCase(W, l, r, sill, trim, near, open, can) {
  const steel = rgb('#b7bec0'), y = sill + .078, span = r - l;
  W.box(l, r, 1.99, 2.049, .014, .119, trim, S.steel, 'lr');
  if (!open || span < 1 || ![l, l + span * .5, r].every(a => can(a, .366))) return;
  const end = y + .465;
  W.box(l - .012, r + .012, sill, y, 0, .364, steel, S.steel);
  W.box(l, r, end - .056, end, 0, .356, trim, S.steel);
  const n = Math.max(1, Math.min(4, Math.round(span / 1.04)));
  for (let i = 0; i <= n; i++) {
    const a = l + .02 + i * (span - .04) / n;
    W.box(a - .018, a + .018, y, end - .056, .301, .342, steel, S.steel, near ? 'bt' : 'btlr');
  }
  if (!near) return;
  W.box(l + .044, r - .044, end - .084, end - .056, .218, .267, WARM, S.lamp, 'tlr');
  for (let i = 0; i < n; i++) {
    const a = l + span * i / n + .056, b = l + span * (i + 1) / n - .056;
    W.box(a, b, y, y + .043, .074, .289, steel, S.steel, 'b');
    for (let j = 0; j < 4; j++) {
      const x = a + j * (b - a) * .25;
      W.box(x + .009, x + (b - a) * .25 - .009, y + .043, y + .116 + .024 * ((j + i) % 3), .09, .25,
        (i + j) % 3 ? rgb('#b6692c') : rgb('#e4b36d'), S.paint, 'b');
    }
    W.box(a + .02, a + .145, y - .016, y + .068, .293, .306, rgb('#eee5d1'), S.print, 'btlr');
  }
}

// A shallow window display, behind the jambs. At middle distance only the
// shelves and the rows of books remain. The closed shop keeps its shutter.
function bookWindow(W, l, r, sill, trim, near, open, seed) {
  if (!open || r - l < .55) return;
  const a = l + .06, b = r - .06, y0 = sill + .08, h = (2.34 - y0) / 4;
  const ink = ['#763c30', '#b79b68', '#3f5146', '#d9c9a6', '#3b4656', '#926548'].map(rgb);
  W.box(a, b, y0, 2.34, 0, .02, rgb('#352d27'), S.wood, 'btlr');
  for (let row = 0; row < 4; row++) {
    const y = y0 + row * h, n = near ? Math.min(30, Math.ceil((b - a) / .09)) : 3;
    W.box(a, b, y, y + .035, .02, .098, trim, S.wood, 'blr');
    for (let i = 0; i < n; i++) {
      const x = a + (b - a) * i / n, end = a + (b - a) * (i + 1) / n;
      const key = row * 32 + i, top = y + h * (.57 + .36 * rnd(seed, key));
      const c = ink[Math.floor(rnd(seed + 1, key) * ink.length)];
      W.box(x, end - .004, y + .035, top, .02, .073, c, S.paint, 'btlr');
      if (near && i % 4 === 1) W.box(x + .008, end - .012, top - .05, top - .03, .073, .076, ink[3], S.print, 'btlr');
    }
  }
}

// Jagalchi. A pair of shallow seafood tanks under the window. Keep the
// footway clear where even the ends of the display would reach the road.
function seafoodWindow(W, l, r, near, open, can, live) {
  const a = l + .06, b = r - .06, span = b - a;
  if (!open || span < .8 || ![a, (a + b) / 2, b].every(x => can(x, .46))) return;
  const rim = rgb('#b7c3c3'), base = rgb('#31555d'), water = rgb('#397e86');
  const n = Math.min(3, Math.ceil(span / 1.45));
  W.box(a, b, .06, .42, .11, .435, base, S.steel, 'bt');
  for (let i = 0; i < n; i++) {
    const x = a + span * i / n, end = a + span * (i + 1) / n;
    W.box(x, end, .42, .99, .11, .43, water, S.glass, 'bt');
    W.box(x, end, .97, 1.03, .11, .45, rim, S.steel, 'b');
    W.box(x, x + .04, .42, .97, .43, .45, rim, S.steel, 'bt');
    if (!near) continue;
    // Myeongji live seafood sellers keep shallow draining baskets on the rim.
    if (live) {
      const m = (x + end) / 2, tray = rgb(i % 2 ? '#8c432d' : '#295c70');
      W.cyl(m, .27, 1.03, 1.16, .122, .16, 12, tray, S.paint);
      W.cyl(m, .27, 1.16, 1.184, .164, .164, 12, rim, S.steel);
      W.cyl(m, .27, 1.184, 1.19, .142, .142, 12, base, S.paint);
      for (let j = -2; j <= 2; j++) {
        const u = m + j * .042, d = .27 + Math.sqrt(.146 ** 2 - (j * .042) ** 2);
        W.box(u - .008, u + .008, 1.06, 1.137, d - .02, d + .009, water, S.paint, 'btlr');
      }
      W.box(end - .155, end - .128, .5, .94, .431, .439, base, S.steel, 'btlr');
      for (let j = 0; j < 5; j++) {
        const u = end - .23 + (j % 2) * .035, y = .54 + j * .065;
        W.box(u, u + .014, y, y + .017, .431, .437, rim, S.paint, 'btlr');
      }
    }
    W.box(x + .04, end, .88, .9, .43, .435, rgb('#98c8c8'), S.paint, 'btlr');
    W.box(end - .04, end, .42, .97, .43, .45, rim, S.steel, 'bt');
    W.cyl(x + .13, .21, 1.03, 1.22, .024, .024, 6, rim, S.steel);
    W.box(x + .105, x + .155, 1.19, 1.24, .2, .36, rim, S.steel);
    for (let j = 0; j < 4; j++) {
      const p = x + .09 + j * .05;
      W.box(p, p + .021, .16, .33, .435, .441, rgb('#1a363d'), S.paint, 'btlr');
    }
  }
}

// Two narrow display shelves inside a bag shop window. Handles stand
// clear of the shelf above. No lettering or marks on the leather.
function bagWindow(W, l, r, sill, trim, near, open, seed) {
  const a = l + .07, b = r - .07, span = b - a;
  if (!open || span < .55) return;
  const n = Math.min(5, Math.max(1, Math.floor(span / .56)));
  const colours = ['#6d4532', '#ab7845', '#433735', '#b3a18b', '#465350'].map(rgb);
  const step = (2.31 - sill) / 2;
  for (let row = 0; row < 2; row++) {
    const y = sill + .13 + row * step, h = Math.min(.38, step * .46);
    W.box(a, b, y - .035, y, .015, .11, trim, S.wood, 'lr');
    for (let i = 0; i < n; i++) {
      const x = a + span * (i + .5) / n, w = Math.min(.23, span / n * .4);
      const c = colours[Math.floor(rnd(seed + row, i + 1) * colours.length)];
      const top = y + h * (.76 + .24 * rnd(seed + 3, i));
      W.box(x - w, x + w, y, top, .025, .085, c, S.paint, near ? 'b' : 'btlr');
      if (!near) continue;
      W.box(x - w, x + w, top - .095, top, .085, .097, c, S.paint, 'tlr');
      W.box(x - .024, x + .024, top - .12, top - .072, .097, .105, rgb('#b39a62'), S.steel, 'btlr');
      for (const dx of [-.085, .085]) W.box(x + dx - .01, x + dx + .01, top, top + .095, .05, .07, c, S.paint, 'bt');
      W.box(x - .095, x + .095, top + .095, top + .115, .05, .07, c, S.paint, 'lr');
    }
  }
}

// Short boards stored upright in a surf shop window, behind the jambs.
// The profile narrows toward the tail and rises to a round nose.
function surfWindow(W, l, r, sill, trim, near, open, seed) {
  const a = l + .07, b = r - .07, span = b - a;
  if (!open || span < .56) return;
  const n = Math.min(4, Math.floor(span / .56)), y = sill + .12;
  const rail = rgb('#e8ddbf'), colours = ['#d36b48', '#4a9ba7', '#deb25b', '#779887'].map(rgb);
  const profile = near ? [.52, .79, .91, .96, 1, .99, .94, .84, .72, .49, .09] : [.52, .94, 1, .77, .1];
  W.box(a, b, y - .04, y, .02, .115, trim, S.wood, 'lr');
  W.box(a, b, y + .61, y + .66, .015, .04, trim, S.wood, 'lr');
  for (let i = 0; i < n; i++) {
    const x = (a + b) / 2 + (i - (n - 1) / 2) * .55;
    const h = (2.3 - y) * (.87 + rnd(seed, i) * .12);
    const c = colours[(i + seed) % colours.length];
    for (let j = 1; j < profile.length; j++) {
      const lo = y + h * (j - 1) / (profile.length - 1), hi = y + h * j / (profile.length - 1);
      const u = .24 * profile[j - 1], v = .24 * profile[j];
      const deck = (scale, d, col) => W.quad([[x - u * scale, lo, d], [x + u * scale, lo, d], [x + v * scale, hi, d], [x - v * scale, hi, d]],
        [0, 0, 1], col, S.paint, [[-u, lo], [u, lo], [v, hi], [-v, hi]]);
      if (near) deck(1, .074, rail);
      deck(near ? .9 : 1, .08, j === 3 && near ? rail : c);
    }
    if (near) W.box(x - .008, x + .008, y, y + h, .08, .084, trim, S.wood, 'btlr');
  }
}

// A Gijang market cooking counter. Both pot handles fit within the
// window. Leave the plain sill if the ledge would obstruct the street.
function steamerWindow(W, l, r, sill, near, open, can) {
  const m = (l + r) / 2;
  if (!open || r - l < .9 || ![l, m, r].every(x => can(x, .59))) return;
  const steel = rgb('#b5b9b7'), band = rgb('#6a7479'), handle = rgb('#323033');
  const y = sill + .08, n = near ? 12 : 6;
  W.box(l, r, sill + .02, y, .03, .57, steel, S.steel, 'b');
  W.box(m - .29, m + .29, y, y + .12, .07, .56, band, S.steel, 'b');
  W.cyl(m, .315, y + .12, y + .55, .218, .235, n, steel, S.steel, false);
  W.cyl(m, .315, y + .55, y + .65, .247, .06, n, band, S.steel);
  if (!near) return;
  W.cyl(m, .315, y + .65, y + .7, .041, .046, 8, handle);
  W.cyl(m, .315, y + .32, y + .35, .235, .235, n, band, S.steel, false);
  for (const dx of [-.28, .28]) W.box(m + dx - .065, m + dx + .065, y + .43, y + .47, .25, .38, handle, S.paint);
  W.box(m - .04, m + .04, y + .035, y + .085, .56, .578, handle, S.paint);
}

// Small framed studies of the sea for a studio window. The panes face
// the street and fit between the two jambs, above the plinth.
function galleryWindow(W, l, r, sill, trim, near, open, seed) {
  const a = l + .085, b = r - .085;
  if (!open || b - a < .56) return;
  const count = Math.max(1, Math.min(3, Math.floor((b - a) / 1.03)));
  const size = Math.min(1.16, (b - a) / count * .86, (2.3 - sill) * .88);
  const paper = rgb('#e6e2d4'), sea = rgb('#467884'), sun = rgb('#c26946');
  for (let i = 0; i < count; i++) {
    const x = a + (i + .5) * (b - a) / count, y = (sill + 2.34) / 2;
    const odd = (seed + i) % 2, w = size * (odd ? .37 : .5), h = size * (odd ? .5 : .37);
    W.box(x - w, x + w, y - h, y + h, .02, .066, trim, S.wood);
    W.box(x - w + .026, x + w - .026, y - h + .026, y + h - .026, .066, .07, paper, S.paint, 'btlr');
    W.box(x - w * .8, x + w * .8, y - h * .77, y + h * .77, .07, .075, rgb(odd ? '#c2d4c9' : '#ebc8a5'), S.paint, 'btlr');
    if (!near) continue;
    const horizon = y + (rnd(seed, i + 1) - .5) * h * .55;
    W.box(x - w * .8, x + w * .8, y - h * .77, horizon, .075, .08, sea, S.paint, 'btlr');
    const sx = x + (odd ? .4 : -.36) * w;
    W.box(sx - .13 * w, sx + .13 * w, y + .33 * h, y + .59 * h, .075, .08, sun, S.paint, 'btlr');
    for (let j = 0; j < 3; j++) {
      const z = horizon - (.1 + j * .115) * h, d = w * (.17 - .037 * j);
      W.box(sx - d, sx + d, z, z + .013, .08, .085, paper, S.paint, 'btlr');
    }
  }
}

// Gukje Market. Shirts on a rail behind the door line. Keep the shoulders
// inside the window even on a narrow bay. The colour order is estimated.
function vintageWindow(W, l, r, sill, trim, near, open, seed) {
  const a = l + .06, b = r - .06, span = b - a;
  if (!open || span < .55) return;
  const n = Math.min(7, Math.max(1, Math.floor(span / .58)));
  const rail = rgb('#837f75'), cloth = ['#795047', '#496172', '#d7c7a7', '#70785b', '#e4dbcc', '#383b40'].map(rgb);
  const y = 2.13, h = Math.min(.84, y - sill - .18);
  W.box(a, b, y, y + .03, .04, .072, rail, S.steel, 'lr');
  for (let i = 0; i < n; i++) {
    const x = a + span * (i + .5) / n, w = Math.min(span / n * .31, .194);
    const c = cloth[(i + seed) % cloth.length], hem = y - h * (.85 + .15 * rnd(seed, i + 1));
    W.box(x - .013, x + .013, y - .12, y, .046, .065, rail, S.steel, 'bt');
    W.box(x - w, x + w, hem, y - .115, .04, .082, c, S.cloth, 'btlr');
    for (const dir of [-1, 1]) {
      const x0 = x + dir * w, x1 = x + dir * w * 1.48;
      const p = [[x0, y - .36, .081], [x1, y - .405, .081], [x1, y - .19, .081], [x0, y - .115, .081]];
      if (dir < 0) p.reverse();
      W.quad(p, [0, 0, 1], c, S.cloth, [[0, 0], [.1, 0], [.1, .22], [0, .22]]);
    }
    if (!near) continue;
    W.box(x - w * .38, x + w * .38, y - .18, y - .108, .082, .092, trim, S.cloth, 'btlr');
    if (i % 2) W.box(x - .009, x + .009, hem, y - .18, .082, .09, trim, S.cloth, 'btlr');
    else W.box(x - w, x + w, y - .35, y - .305, .082, .09, cloth[(i + seed + 2) % cloth.length], S.cloth, 'btlr');
  }
}

// Beomil jewellery street. A lit window with tapered necklace stands.
// Use simple silhouettes at middle distance. Nothing projects past the jamb.
function jewelsWindow(W, l, r, sill, trim, near, open, seed) {
  const a = l + .07, b = r - .07, span = b - a;
  if (!open || span < .55) return;
  const warm = rgb('#f3d79f'), gold = rgb('#dfa948'), pearl = rgb('#eee5d1'), dark = rgb('#303032');
  const n = Math.min(5, Math.max(1, Math.floor(span / .56))), y = sill + .13;
  W.box(a, b, sill + .065, y, .025, .114, trim, S.wood, 'blr');
  W.box(a, b, 2.25, 2.29, .025, .09, warm, S.lamp, 'btlr');
  for (let i = 0; i < n; i++) {
    const x = a + (i + .5) * span / n, h = .4 + .14 * rnd(seed, i + 1);
    const c = (i + seed) % 2 ? dark : pearl;
    const face = (p, depth, col, surface) => W.quad(p.map(([u, v]) => [x + u, y + v * h, depth]),
      [0, 0, 1], col, surface, [[0, 0], [.4, 0], [.4, h], [0, h]]);
    face([[-.13, 0], [.13, 0], [.2, .74], [-.2, .74]], .076, c, S.paint);
    face([[-.2, .74], [.2, .74], [.1, 1], [-.1, 1]], .076, c, S.paint);
    if (!near) continue;
    W.box(x - .16, x + .16, y, y + .035, .025, .095, trim, S.wood, 'blr');
    face([[-.009, .32], [.009, .32], [-.11, .91], [-.128, .91]], .085, gold, S.steel);
    face([[-.009, .32], [.009, .32], [.128, .91], [.11, .91]], .086, gold, S.steel);
    face([[0, .2], [.034, .29], [0, .38], [-.034, .29]], .09, gold, S.steel);
  }
}

// Busanjin textile shops. Bolts stand upright behind a narrow sill.
// Gaps in the stacks and the ends of the rolls appear only at close range.
function textilesWindow(W, l, r, sill, trim, near, open, seed) {
  const a = l + .07, b = r - .07, span = b - a;
  if (!open || span < .55) return;
  const dye = ['#a85146', '#c79555', '#517c73', '#d1bb9d', '#505875', '#855563', '#e2d5b7'].map(rgb);
  const y = sill + .1, n = Math.min(14, Math.max(2, Math.floor(span / .17)));
  W.box(a, b, y - .04, y, .012, .16, trim, S.wood, 'lr');
  W.box(a, b, y + .43, y + .47, .01, .024, trim, S.wood, 'lr');
  for (let i = 0; i < n * .55; i++) {
    const x = a + (i + .5) * span / n, top = y + (2.28 - y) * (.61 + .3 * rnd(seed, i + 1));
    const c = dye[(seed + i * 3) % dye.length];
    if (!near) W.box(x - .067, x + .067, y, top, .02, .14, c, S.cloth, 'btlr');
    else {
      W.cyl(x, .086, y, top, .065, .065, 8, c, S.cloth);
      W.cyl(x, .086, top, top + .027, .026, .026, 6, trim, S.wood);
      W.box(x - .024, x + .024, top - .14, top - .09, .148, .155, dye[6], S.print, 'btlr');
    }
  }
  const left = a + Math.ceil(n * .55) * span / n + .025;
  if (b - left < .24) return;
  const stacks = Math.min(3, Math.max(1, Math.floor((b - left) / .5)));
  for (let i = 0; i < stacks; i++) {
    const x = left + (b - left) * i / stacks, end = left + (b - left) * (i + 1) / stacks;
    const nFold = near ? 7 - i : 3, step = Math.min(.82, 2.24 - y) / nFold;
    for (let j = 0; j < nFold; j++) W.box(x, end - .024, y + j * step, y + (j + 1) * step - .007, .02, .14, dye[(i + j + seed) % dye.length], S.cloth, near ? 'b' : 'btlr');
  }
}

// Two shallow pastry trays between the jambs. Drop the cream layers and fruit at distance.
function pastryWindow(W, l, r, sill, trim, near, open, seed) {
  const a = l + .09, b = r - .09, span = b - a;
  if (!open || span < .48) return;
  const n = Math.min(5, Math.max(1, Math.floor(span / .32)));
  const cream = rgb('#f5e6c9'), fruit = rgb('#b33634');
  const sponge = ['#ce8b42', '#7b4831', '#b1b267', '#dbab6b'].map(rgb);
  for (let row = 0; row < 2; row++) {
    const y = sill + .14 + .37 * row;
    W.box(a, b, y - .035, y, .015, .193, trim, S.wood, 'lr');
    for (let i = 0; i < n; i++) {
      const x = a + (i + .5) * span / n, c = sponge[(seed + i + row) % 4];
      const h = y + .105 + .035 * rnd(seed, i + 2 * row);
      W.box(x - .105, x + .105, y, h, .034, .17, c, S.print, 'lr');
      if (!near) continue;
      W.box(x - .105, x + .105, y + .045, y + .062, .17, .174, cream, S.print, 'btlr');
      W.box(x - .109, x + .109, h, h + .024, .033, .174, cream, S.print, 'lr');
      W.cyl(x + .039, .108, h + .024, h + .075, .032, .011, 5, fruit, S.print);
    }
  }
}

// Yeonhwa. Hanging orange floats over dark mesh bags inside the window frame.
function floatsWindow(W, l, r, sill, trim, near, open, seed) {
  const a = l + .08, b = r - .08;
  if (!open || b - a < .48) return;
  const rope = rgb('#dbcaa3'), net = rgb('#28564d'), orange = rgb('#e6651a');
  const n = Math.min(3, Math.max(1, Math.floor((b - a) / .63)));
  W.box(a, b, 2.15, 2.2, .02, .16, trim, S.wood, 'lr');
  for (let i = 0; i < n; i++) {
    const x = a + (b - a) * (i + .5) / n, y = 1.73 + rnd(seed, i) * .18;
    W.box(x - .01, x + .01, y + .12, 2.15, .13, .15, rope, S.cloth, 'bt');
    W.cyl(x, .15, y - .13, y, .065, .145, 8, orange, S.paint);
    W.cyl(x, .15, y, y + .13, .145, .065, 8, orange, S.paint);
    W.cyl(x, .15, y - .65, y - .13, .13, .075, 7, net, S.cloth);
    if (!near) continue;
    W.cyl(x, .15, y - .025, y + .025, .146, .146, 8, rope, S.cloth);
    for (let j = 0; j < 5; j++) {
      const h = y - .23 - j * .096, radius = .09 + .01 * j;
      W.cyl(x, .15, h, h + .012, radius, radius, 7, trim, S.cloth);
    }
  }
}

// Port grocers. Two tiers of wooden trays, with individual fish only up close.
function dryfishWindow(W, l, r, sill, trim, near, open, seed) {
  const a = l + .08, b = r - .08, span = b - a;
  if (!open || span < .48) return;
  const n = Math.min(4, Math.max(1, Math.floor(span / .52)));
  const wood = rgb('#bf894d'), fish = rgb('#ccc5ab'), back = rgb('#4a5554');
  for (let tier = 0; tier < 2; tier++) {
    const y = sill + .12 + tier * .41;
    W.box(a, b, y - .06, y, .015, .22, trim, S.wood, 'lr');
    for (let i = 0; i < n; i++) {
      const x = a + i * span / n + .018, end = a + (i + 1) * span / n - .018;
      W.box(x, end, y, y + .34, .03, .13, wood, S.wood, 'b');
      W.box(x + .025, end - .025, y + .065, y + .315, .13, .14, near ? back : fish, S.paint, 'btlr');
      W.box(x, end, y, y + .06, .13, .2, wood, S.wood, 'lr');
      if (!near) continue;
      for (let j = 0; j < 6; j++) {
        const u = x + .03 + j * (end - x - .06) / 6, w = (end - x - .06) / 6;
        const v = y + .25 + .055 * rnd(seed, j + i * 6);
        W.quad([[u, v - .01, .151], [u + w * .8, v - .01, .151], [u + w * .64, v + .015, .151], [u + w * .14, v + .015, .151]],
          [0, 0, 1], fish, S.paint, [[0, 0], [.03, 0], [.03, .02], [0, .02]]);
        W.quad([[u, y + .08, .15], [u + w * .68, y + .08, .15], [u + w * .52, v, .15], [u + w * .35, v, .15]],
          [0, 0, 1], fish, S.paint, [[0, 0], [.03, 0], [.03, .2], [0, .2]]);
      }
    }
  }
}

// Produce crates at the market window. The distance mesh keeps one colour per bin.
function produceWindow(W, l, r, sill, trim, near, open, seed) {
  const a = l + .08, b = r - .08, span = b - a;
  if (!open || span < .48) return;
  const n = Math.min(4, Math.max(1, Math.floor(span / .52)));
  const bins = ['#51804b', '#a8422c', '#32636b'].map(rgb);
  const crop = ['#e3922b', '#c55039', '#c8cc72', '#78924a', '#e8d9b5'].map(rgb);
  W.box(a, b, sill, sill + .08, .02, .22, trim, S.wood, 'lr');
  for (let i = 0; i < n; i++) {
    const x = a + i * span / n + .018, end = a + (i + 1) * span / n - .018;
    const y = sill + .36, c = bins[(seed + i) % 3], fruit = crop[(seed + 2 * i) % 5];
    W.box(x, end, y - .28, y, .02, .208, c, S.paint, 'b');
    if (!near) {
      W.box(x + .01, end - .01, y, y + .11, .04, .18, fruit, S.paint, 'b');
      continue;
    }
    W.box(x, end, y - .035, y, .208, .225, c, S.paint, 'lr');
    for (let j = 0; j < 5; j++) {
      const u = x + (end - x) * (j + .5) / 5;
      W.box(u - .022, u + .022, y - .21, y - .08, .21, .215, trim, S.paint, 'btlr');
    }
    for (let j = 0; j < 5; j++) {
      const u = x + (end - x) * (j < 3 ? (j + .5) / 3 : (j - 2) / 3);
      const v = y + (j < 3 ? .048 : .139), d = j < 3 ? .14 : .095;
      W.cyl(u, d, v - .052, v, .038, .067, 6, fruit, S.paint, false);
      W.cyl(u, d, v, v + .055, .067, .032, 6, fruit, S.paint);
    }
  }
}

// Small coffee counter with a raised machine, two group heads and a cup rail.
function espressoWindow(W, l, r, sill, trim, near, open, seed) {
  const a = l + .075, b = r - .075, span = b - a;
  if (!open || span < .48) return;
  const x = (a + b) / 2, half = Math.min(.43, span * .46), y = sill + .14;
  const steel = rgb('#a4aaa5'), dark = rgb('#373636'), white = rgb('#f3ebd6');
  const enamel = rgb(seed % 2 ? '#943c2a' : '#426358');
  W.box(a, b, y - .08, y, .016, .2, trim, S.wood, 'lr');
  W.box(x - half, x + half, y, y + .045, .026, .19, steel, S.steel, 'b');
  W.box(x - half, x + half, y + .045, y + .29, .025, .06, dark, S.steel, 'bt');
  W.box(x - half, x + half, y + .29, y + .49, .024, .17, enamel, S.paint, 'lr');
  W.box(x - half, x + half, y + .49, y + .52, .024, .18, steel, S.steel, 'b');
  if (!near) return;
  for (const sign of [-1, 1]) {
    const m = x + sign * half * .52;
    W.cyl(m, .112, y + .223, y + .29, .046, .06, 8, steel, S.steel);
    W.box(m - .017, m + .017, y + .234, y + .265, .15, .24, dark, S.paint);
    W.cyl(m, .12, y + .045, y + .138, .035, .05, 8, white, S.paint);
    W.box(m - .06, m + .06, y + .388, y + .415, .17, .18, steel, S.steel, 'btlr');
  }
  const cups = Math.min(6, Math.floor(half * 2 / .118));
  for (let i = 0; i < cups; i++) W.cyl(x + (i - (cups - 1) / 2) * .114, .103, y + .52, y + .607, .046, .034, 7, white, S.paint);
}

// Bread shop. Rounded loaves and a slotted baguette rack share a single frame.
function loavesWindow(W, l, r, sill, trim, near, open, seed) {
  const a = l + .08, b = r - .08;
  if (!open || b - a < .5) return;
  const end = b - a > 1.1 ? b - .48 : b;
  const n = Math.min(5, Math.max(1, Math.floor((end - a) / .29)));
  const y = sill + .12, crust = rgb('#b76529'), pale = rgb('#e6ad5b'), flour = rgb('#f3d9a6');
  for (let j = 0; j < 2; j++) {
    const h = y + j * .35;
    W.box(a, end, h - .04, h, .02, .22, trim, S.wood, 'lr');
    for (let i = 0; i < n; i++) {
      const x = a + (i + .5) * (end - a) / n, c = (seed + i + j) % 3 ? crust : pale;
      W.cyl(x, .12, h, h + .078, .086, .112, 8, c, S.paint, false);
      W.cyl(x, .12, h + .078, h + .16, .112, .05, 8, c, S.paint);
      if (near) W.box(x - .033, x + .033, h + .108, h + .124, .20, .212, flour, S.paint, 'btlr');
    }
  }
  if (end === b) return;
  W.box(end, b, y - .04, y + .19, .025, .22, trim, S.wood, 'lr');
  for (let i = 0; i < 4; i++) {
    const x = end + .06 + i * .12, top = y + .65 + .15 * rnd(seed, i);
    W.cyl(x, .125, y + .19, top, .044, .04, 6, pale, S.paint);
    if (!near) continue;
    W.cyl(x, .125, top, top + .038, .04, .019, 6, crust, S.paint);
    for (let j = 1; j <= 4; j++) W.box(x - .026, x + .026, top - j * .1, top - j * .1 + .02, .161, .17, crust, S.paint, 'btlr');
  }
}

// A side-on bicycle behind the shop window. Local coordinates in metres from the crank.
function cycleWindow(W, l, r, sill, trim, near, open, seed) {
  if (!open || r - l < .64) return;
  const s = Math.min(1, (r - l - .14) / 1.86), x = (l + r) / 2, y = sill + .1 + .35 * s;
  const ink = rgb('#181b20'), rim = rgb('#b6b9b4'), enamel = rgb(seed % 2 ? '#d48136' : '#67a595');
  W.box(l + .04, r - .04, sill + .055, sill + .1, .02, .16, trim, S.steel, 'lr');
  const tube = (a, b, u, v, width, d, c) => {
    const length = Math.hypot(u - a, v - b), dx = (b - v) * width / length, dy = (u - a) * width / length;
    const p = (i, j) => [x + s * i, y + s * j, d];
    W.quad([p(a - dx, b - dy), p(u - dx, v - dy), p(u + dx, v + dy), p(a + dx, b + dy)],
      [0, 0, 1], c, S.steel, [[0, 0], [length, 0], [length, width * 2], [0, width * 2]]);
  };
  for (const hub of [-.52, .52]) {
    const n = near ? 24 : 12;
    for (let i = 0; i < n; i++) {
      const a = i * 2 * Math.PI / n, b = (i + 1) * 2 * Math.PI / n;
      const arc = (radius, width, depth, c) => tube(hub + radius * Math.cos(a), radius * Math.sin(a),
        hub + radius * Math.cos(b), radius * Math.sin(b), width, depth, c);
      arc(.325, .025, .075, ink);
      if (!near) continue;
      arc(.297, .008, .078, rim);
      if (i % 3 === 0) tube(hub, 0, hub + .3 * Math.cos(a), .3 * Math.sin(a), .004, .07, rim);
    }
  }
  for (const [a, b, u, v] of [[-.52, 0, -.1, -.065], [-.52, 0, -.23, .43], [-.1, -.065, -.23, .43],
    [-.23, .43, .33, .48], [-.1, -.065, .35, .37], [.52, 0, .31, .56]]) tube(a, b, u, v, .021, .092, enamel);
  tube(-.23, .43, -.27, .58, .014, .095, rim);
  tube(-.365, .58, -.18, .58, .026, .1, ink);
  tube(.31, .56, .47, .61, .019, .099, rim);
  if (near) tube(-.18, -.145, -.02, .015, .014, .105, rim);
}

// Munhyeon grill tables. Suspend a steel extractor over each round brazier.
function brazierWindow(W, l, r, sill, trim, near, open, seed) {
  const a = l + .08, b = r - .08, span = b - a;
  if (!open || span < .58) return;
  const n = Math.min(3, Math.max(1, Math.floor(span / 1.08)));
  const steel = rgb('#a6a8a2'), dark = rgb('#505256'), copper = rgb('#a56f49');
  const y = Math.max(.76, sill + .07), hood = seed % 2 ? copper : steel;
  for (let i = 0; i < n; i++) {
    const x = a + (i + .5) * span / n, h = 1.49 + .19 * rnd(seed, i);
    W.cyl(x, .22, sill, y, .174, .174, 10, trim, S.steel, false);
    W.cyl(x, .22, y, y + .045, .235, .235, 12, steel, S.steel);
    W.cyl(x, .22, y + .045, y + .11, .132, .145, 10, dark, S.steel);
    W.cyl(x, .22, h, h + .19, .19, .063, 10, hood, S.steel, false);
    W.cyl(x, .22, h + .19, 2.31, .063, .063, 8, steel, S.steel, false);
    if (!near) continue;
    W.cyl(x, .22, h - .029, h, .191, .191, 10, dark, S.steel, false);
    W.cyl(x, .22, h + .32, h + .37, .074, .074, 8, dark, S.steel);
    for (let j = -3; j <= 3; j++) {
      const t = j * .035, d = Math.sqrt(.14 ** 2 - t ** 2);
      W.box(x - d, x + d, y + .11, y + .122, .215 + t, .225 + t, steel, S.steel, 'blr');
    }
  }
}

// Print alley. Cut paper on the left and a small four-colour proof in the rear.
function pressWindow(W, l, r, sill, trim, near, open, seed) {
  const a = l + .075, b = r - .075, span = b - a;
  if (!open || span < .52) return;
  const sheet = rgb('#e3dfcf'), board = rgb('#b49469'), ink = ['#3289ad', '#ae4567', '#d9b747', '#383636'].map(rgb);
  const y = sill + .1, m = a + span * .55;
  W.box(a, b, y - .05, y, .018, .205, trim, S.steel, 'lr');
  const n = Math.min(3, Math.max(1, Math.floor((m - a) / .48)));
  for (let i = 0; i < n; i++) {
    const x = a + i * (m - a) / n, end = a + (i + 1) * (m - a) / n - .035;
    const top = y + .26 + .3 * rnd(seed, i);
    W.box(x, end, y, top, .03, .18, sheet, S.print, 'b');
    if (!near) continue;
    for (let j = 1; j <= 3; j++) {
      const h = y + (top - y) * j / 4;
      W.box(x, end, h, h + .013, .18, .184, board, S.print, 'btlr');
    }
    W.box(x + .058, x + .09, y, top, .184, .19, ink[(seed + i) % 4], S.print, 'btlr');
  }
  const w = Math.min(.54, b - m), u = (b + m - w) / 2;
  W.box(u, u + w, y, y + .63, .03, .06, sheet, S.print, 'lr');
  for (let i = 0; i < 4; i++) {
    const x = u + (.08 + .21 * i) * w;
    W.box(x, x + w * .19, y + .13, y + .55, .06, .066, ink[i], S.print, 'btlr');
    if (near) W.box(x, x + w * .19, y + .05, y + .105, .06, .066, ink[3 - i], S.print, 'btlr');
  }
}

// Daepyeong ship repair district. A small bronze propeller on a display stand.
function propellerWindow(W, l, r, sill, trim, near, open, seed) {
  const a = l + .08, b = r - .08, x = (a + b) / 2;
  if (!open || b - a < .5) return;
  const size = Math.min(.58, (b - a) * .43), y = sill + .17 + size;
  const bronze = rgb('#b48543'), edge = rgb('#deb977'), shade = rgb('#785630');
  W.box(a, b, sill, sill + .065, .012, .24, trim, S.steel, 'lr');
  W.box(x - .045, x + .045, sill + .065, y, .02, .08, trim, S.steel, 'bt');
  const blades = seed % 2 ? 3 : 4;
  const profile = near ? [[.1, -.1, .1], [.45, -.22, .26], [.74, -.2, .39], [.92, -.065, .36], [.98, .11, .22]]
    : [[.1, -.1, .1], [.67, -.22, .35], [.96, .06, .25]];
  for (let i = 0; i < blades; i++) {
    const t = 2 * Math.PI * i / blades, c = Math.cos(t), s = Math.sin(t);
    const point = (u, v, d) => [x + size * (u * c - v * s), y + size * (u * s + v * c), d];
    for (let j = 1; j < profile.length; j++) {
      const [u, p, q] = profile[j - 1], [v, m, n] = profile[j];
      W.quad([point(u, p, .09), point(v, m, .09), point(v, n, .175), point(u, q, .175)],
        [0, 0, 1], j === 1 ? shade : j === 4 ? edge : bronze, S.steel, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    }
  }
  const hub = size * .19, sides = near ? 16 : 8;
  const ring = (i, r, d) => [x + Math.cos(i * Math.PI * 2 / sides) * r, y + Math.sin(i * Math.PI * 2 / sides) * r, d];
  for (let j = 0; j < sides; j++) {
    W.quad([ring(j, hub, .18), ring(j + 1, hub, .18), ring(j + 1, hub * .4, .22), ring(j, hub * .4, .22)],
      [0, 0, 1], edge, S.steel, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  }
}

// Coffee roaster in a converted warehouse, with a hopper, flue and cooling pan.
function roasterWindow(W, l, r, sill, trim, near, open, seed) {
  const a = l + .08, b = r - .08, span = b - a;
  if (!open || span < .54) return;
  const x = (a + b) / 2, y = sill + .085, radius = Math.min(.235, span * .41);
  const steel = rgb('#abb1ac'), black = rgb('#28292a'), brass = rgb('#ad7b44');
  W.box(a, b, sill, y, .018, .25, trim, S.steel, 'lr');
  W.box(x - radius, x + radius, y, y + .94, .018, .18, black, S.steel, 'b');
  W.cyl(x, .142, y + .94, y + 1.1, .055, .055, 8, steel, S.steel, false);
  W.cyl(x, .142, y + 1.1, y + 1.36, .055, .147, 10, brass, S.steel);
  W.cyl(x, .213, y + .27, y + .39, radius, radius, 12, steel, S.steel);
  if (span > 1.1) {
    const u = x + (seed % 2 ? -.37 : .37);
    W.cyl(u, .107, y, 2.32, .075, .075, 8, steel, S.steel);
    W.box(Math.min(x, u), Math.max(x, u), y + .74, y + .84, .06, .14, steel, S.steel, 'lr');
  }
  if (!near) return;
  const point = (i, d) => [x + d * Math.cos(i * Math.PI / 6), y + .65 + d * Math.sin(i * Math.PI / 6), .19];
  for (let i = 0; i < 12; i++) W.quad([point(i, .174), point(i + 1, .174), point(i + 1, .134), point(i, .134)],
    [0, 0, 1], brass, S.steel, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  W.box(x - .086, x + .086, y + .61, y + .68, .19, .228, steel, S.steel);
  W.cyl(x, .213, y + .39, y + .4, radius * .93, radius * .93, 12, rgb('#62402a'), S.wood);
}

// Busan market counter. Alternating folded fish cakes and round skewers in a divided pan.
function eomukWindow(W, l, r, sill, trim, near, open, seed) {
  const a = l + .09, b = r - .09, span = b - a;
  if (!open || span < .5) return;
  const n = Math.min(8, Math.floor(span / .2)), y = sill + .26;
  const steel = rgb('#a5aca9'), stock = rgb('#9c6b36'), stick = rgb('#ead2a3');
  W.box(a, b, sill, y - .2, .016, .26, trim, S.wood, 'lr');
  W.box(a, b, y - .2, y, .02, .245, steel, S.steel, 'b');
  W.box(a + .018, b - .018, y, y + .006, .038, .222, stock, S.paint, 'b');
  for (let i = 0; i < n; i++) {
    const x = a + (i + .5) * span / n, h = y + .5 + .11 * rnd(seed, i);
    W.box(x - .009, x + .009, y, h, .115, .133, stick, S.wood, 'b');
    if (!near) {
      W.box(x - .045, x + .045, y, y + .29, .08, .17, stick, S.paint, 'b');
      continue;
    }
    if (i % 2) W.box(x - span / n / 2 - .01, x - span / n / 2 + .01, y, y + .04, .026, .242, steel, S.steel, 'b');
    for (let j = 0; j < 4; j++) {
      const v = y + j * .073;
      if ((i + seed) % 2) W.cyl(x, .122, v, v + .072, .044, .05, 6, stick, S.paint);
      else {
        const dx = j % 2 ? .02 : -.02;
        W.box(x + dx - .067, x + dx + .067, v, v + .071, .055, .184, j % 2 ? stick : rgb('#d6a45d'), S.paint, 'b');
      }
    }
  }
}

// Dive shop. Short cylinder boots, shoulder bands and valves above a low rack.
function scubaWindow(W, l, r, sill, trim, near, open, seed) {
  const a = l + .08, b = r - .08, span = b - a;
  if (!open || span < .48) return;
  const n = Math.min(5, Math.floor(span / .34)), y = sill + .12;
  const black = rgb('#23282d'), steel = rgb('#b2b7b5'), yellow = rgb('#edc039');
  W.box(a, b, y - .07, y, .02, .26, trim, S.steel, 'lr');
  W.box(a, b, y + .38, y + .46, .02, .04, trim, S.steel, 'lr');
  for (let i = 0; i < n; i++) {
    const x = (a + b) / 2 + (i - (n - 1) / 2) * .32;
    const c = (i + seed) % 3 ? steel : yellow, h = y + .72 + (i % 2) * .11;
    W.cyl(x, .146, y, y + .11, .126, .126, 8, black, S.paint, false);
    W.cyl(x, .146, y + .11, h, .116, .116, 8, c, S.steel, false);
    W.cyl(x, .146, h, h + .087, .116, .043, 8, c, S.steel);
    W.cyl(x, .146, h + .087, h + .177, .032, .032, 6, steel, S.steel);
    if (!near) continue;
    W.cyl(x, .146, h - .095, h - .043, .119, .119, 8, black, S.paint, false);
    W.box(x - .081, x + .025, h + .117, h + .16, .123, .17, steel, S.steel);
    W.box(x - .098, x - .067, h + .107, h + .169, .11, .178, black, S.paint);
  }
}

// Glazed crocks on a timber shelf at the port. Keep the shoulder wider than the lid.
function onggiWindow(W, l, r, sill, trim, near, open, seed) {
  const a = l + .085, b = r - .085, span = b - a;
  if (!open || span < .49) return;
  const n = Math.min(5, Math.floor(span / .46)), y = sill + .09;
  const glazes = ['#55312a', '#69422d', '#44342e'].map(rgb), ochre = rgb('#b78852');
  W.box(a, b, y - .065, y, .018, .33, trim, S.wood, 'lr');
  for (let i = 0; i < n; i++) {
    const x = a + (i + .5) * span / n, h = .37 + .21 * rnd(seed, i);
    const clay = glazes[(seed + i) % glazes.length], sides = near ? 12 : 6;
    W.cyl(x, .18, y, y + h * .54, .117, .175, sides, clay, S.paint, false);
    W.cyl(x, .18, y + h * .54, y + h * .94, .175, .116, sides, clay, S.paint, false);
    W.cyl(x, .18, y + h * .94, y + h, .14, .126, sides, clay, S.paint);
    if (!near) continue;
    W.cyl(x, .18, y + h * .48, y + h * .53, .174, .178, 12, ochre, S.paint, false);
    W.cyl(x, .18, y + h, y + h + .033, .037, .029, 8, clay, S.paint);
    for (const s of [-1, 1]) W.box(x + s * .17 - .027, x + s * .17 + .027, y + h * .63, y + h * .69, .155, .216, clay, S.paint);
  }
}

// Gupo. Folded strands hanging over a horizontal wooden drying pole.
function noodlesWindow(W, l, r, sill, trim, near, open, seed) {
  const a = l + .08, b = r - .08, span = b - a;
  if (!open || span < .48) return;
  const n = Math.min(8, Math.max(1, Math.floor(span / .23))), y = 2.04;
  const flour = rgb('#eddaaa'), shade = rgb('#bfa674');
  W.box(a, b, y - .05, y, .046, .117, trim, S.wood, 'lr');
  W.box(a, a + .046, sill, y, .033, .136, trim, S.wood, 'bt');
  W.box(b - .046, b, sill, y, .033, .136, trim, S.wood, 'bt');
  for (let i = 0; i < n; i++) {
    const x = (a + b) / 2 + (i - (n - 1) / 2) * .22, h = sill + .12 + .18 * rnd(seed, i);
    W.box(x - .074, x + .074, h + .052, y + .022, .03, .119, near ? shade : flour, S.paint, 'b');
    if (!near) continue;
    for (let j = 0; j < 6; j++) {
      const u = x - .073 + j * .025;
      W.box(u, u + .02, h + .05 * rnd(seed + i, j), y + .023, .119, .125, flour, S.paint, 'btlr');
    }
    W.box(x - .077, x + .077, y - .12, y - .099, .125, .136, trim, S.cloth, 'btlr');
  }
}

// Four-cut photo booth. Small empty frames and the bellows of the privacy curtain.
function photoboothWindow(W, l, r, sill, trim, near, open, seed) {
  const a = l + .075, b = r - .075, span = b - a;
  if (!open || span < .58) return;
  const shell = rgb('#e7dfce'), tint = rgb(seed % 2 ? '#bc7b79' : '#718b87');
  const dark = rgb('#42373e'), y = sill + .05, end = a + Math.min(span * .5, .58);
  W.box(a, b, 2.14, 2.22, .02, .18, shell, S.paint, 'lr');
  W.box(a, end, y, 2.14, .03, .14, shell, S.paint, 'b');
  W.box(a + .035, end - .035, 1.17, 1.91, .14, .15, dark, S.paint, 'btlr');
  const n = near ? Math.min(12, Math.max(3, Math.floor((b - end) / .095))) : 2;
  for (let i = 0; i < n; i++) {
    const x = end + (b - end) * i / n;
    W.box(x, x + (b - end) / n, y + .08, 2.14, .03, i % 2 ? .105 : .156, i % 2 ? trim : tint, S.cloth, 'bt');
  }
  if (!near) return;
  const m = (a + end) / 2;
  W.box(m - .039, m + .039, 1.99, 2.07, .14, .164, dark, S.paint, 'lr');
  for (let i = 0; i < 4; i++) {
    const h = 1.207 + i * .171;
    W.box(a + .061, end - .061, h, h + .15, .15, .16, i % 2 ? shell : tint, S.print, 'btlr');
  }
}

// Campus copy shop. The feeder, output recess and paper drawers face the window.
function copierWindow(W, l, r, sill, trim, near, open, seed) {
  const span = r - l - .16;
  if (!open || span < .5) return;
  const x = l + .08, w = Math.min(span, .81), y = sill + .035;
  const warm = rgb('#dedad0'), dark = rgb('#30383a'), paper = rgb('#faf5e8');
  W.box(x, x + w, y, y + .72, .02, .15, warm, S.paint, 'b');
  W.box(x, x + w, y + .72, y + .99, .02, .06, dark, S.paint, 'bt');
  W.box(x, x + w * .23, y + .72, y + .99, .06, .15, warm, S.paint, 'bt');
  W.box(x, x + w, y + .99, y + 1.13, .02, .17, warm, S.paint, 'b');
  W.box(x + .04, x + w * .76, y + 1.13, y + 1.24, .02, .12, dark, S.paint, 'b');
  if (!near) return;
  for (let i = 1; i < 4; i++) {
    const h = y + i * .18;
    W.box(x + .02, x + w - .02, h, h + .009, .15, .155, trim, S.paint, 'btlr');
    W.box(x + .34 * w, x + .66 * w, h - .049, h - .021, .15, .159, dark, S.paint, 'b');
  }
  W.box(x + w * .3, x + w - .05, y + .72, y + .755, .06, .143, paper, S.print, 'b');
  W.box(x + w * .59, x + w - .02, y + 1, y + 1.115, .17, .19, dark, S.paint, 'b');
  W.box(x + w * .63, x + w - .08, y + 1.02, y + 1.094, .19, .197, rgb('#69a5aa'), S.glass, 'btlr');
  if (span - w < .36) return;
  const u = x + w + .045;
  for (let i = 0; i < 5 + seed % 4; i++) {
    const h = y + .07 * i;
    W.box(u, u + .3, h, h + .068, .02, .125, i % 2 ? paper : trim, S.print, 'b');
  }
}

// Crockery shop in Seodong. A foot ring, a flared bowl and nested rims.
function bowlsWindow(W, l, r, sill, trim, near, open, seed) {
  const a = l + .08, b = r - .08, span = b - a;
  if (!open || span < .32) return;
  const n = Math.min(4, Math.floor(span / .3)), y = sill + .07;
  const glazes = ['#eae3d1', '#91ac9a', '#e1d6c3', '#657c8b'].map(rgb);
  W.box(a, b, y - .05, y, .02, .285, trim, S.wood, 'lr');
  for (let i = 0; i < n; i++) {
    const x = a + span * (i + .5) / n, size = .093 + .039 * rnd(seed, i);
    const glaze = glazes[(seed + i) % 4], count = 2 + Math.floor(3 * rnd(seed + 7, i));
    const low = y + .135, high = low + .043 * count;
    if (!near) {
      W.cyl(x, .15, y, high, size * .5, size, 6, glaze, S.paint);
      continue;
    }
    W.cyl(x, .15, y, y + .022, size * .48, size * .48, 8, trim, S.paint, false);
    W.cyl(x, .15, y + .022, low, size * .5, size, 10, glaze, S.paint, false);
    for (let j = 0; j < count; j++) {
      const h = low + .043 * j;
      W.cyl(x, .15, h, h + .043, size * .83, size, 10, glaze, S.paint, j === count - 1);
    }
    W.cyl(x, .15, high, high + .003, size * .84, size * .84, 10, mul(glaze, .63), S.paint);
  }
}

// Oncheoncheon. Cut stems fan out of tapered florist buckets.
function floristWindow(W, l, r, sill, trim, near, open, seed) {
  const span = r - l - .16;
  if (!open || span < .38) return;
  const n = Math.min(4, Math.floor(span / .37)), y = sill + .075;
  const petals = ['#e49287', '#efd995', '#f2e8d8', '#af7186'].map(rgb);
  const leaf = rgb('#537147'), dark = rgb('#365036'), uv = [[0, 0], [.1, 0], [.1, .1], [0, .1]];
  W.box(l + .06, r - .06, y - .06, y, .02, .29, trim, S.wood, 'lr');
  for (let i = 0; i < n; i++) {
    const x = l + .08 + span * (i + .5) / n, base = y + .26 + .1 * rnd(seed, i);
    const tint = petals[(seed + i) % 4];
    W.cyl(x, .15, y, base, .084, .12, near ? 10 : 6, rgb('#abaea1'), S.steel);
    for (let j = -1; j <= 1; j++) {
      const u = x + j * .113, top = base + .23 + .15 * rnd(i + seed, 5 + j);
      const d = j ? .125 : .188, point = (a, h) => [a, h, d];
      W.quad([point(x - .009, base), point(x + .009, base), point(u + .008, top), point(u - .008, top)], [0, 0, 1], dark, S.leaf, uv);
      W.cyl(u, d, top - .021, top + .054, .026, .058, near ? 7 : 4, tint, S.paint);
      if (!near) continue;
      W.cyl(u, d, top + .054, top + .078, .047, .033, 6, mul(tint, .81), S.paint);
      for (const side of [-1, 1]) {
        const m = x + j * .052, h = (base + top) * .5;
        W.quad([point(m, h), point(m + .038 * side + .017, h + .035), point(m + .072 * side, h + .113),
          point(m + .038 * side - .017, h + .035)], [0, 0, 1], leaf, S.leaf, uv, true);
      }
    }
  }
}

// Yeonsan pub. A brass draught tower, tap handles and a slotted drain.
function tapsWindow(W, l, r, sill, trim, near, open, seed) {
  const span = r - l - .14;
  if (!open || span < .45) return;
  const n = Math.min(5, Math.floor(span / .195)), y = sill + .065;
  const x = (l + r) / 2, w = .085 * n, h = y + .43;
  const brass = rgb('#c69f59'), steel = rgb('#95968d'), dark = rgb('#272327');
  W.box(l + .05, r - .05, y - .06, y, .015, .26, trim, S.wood, 'lr');
  for (const dir of [-1, 1]) {
    const u = x + dir * (w - .045);
    W.cyl(u, .085, y, h, .041, .041, near ? 10 : 5, brass, S.steel, false);
  }
  W.box(x - w, x + w, h - .046, h + .046, .03, .134, brass, S.steel);
  W.box(x - w, x + w, y, y + .015, .143, .24, steel, S.steel, 'b');
  for (let i = 0; i < n; i++) {
    const u = x - w + .085 + i * .17, enamel = (seed + i) % 3 ? dark : rgb('#9a3e29');
    W.cyl(u, .165, h, h + .194, .016, .034, near ? 8 : 4, enamel, S.paint);
    W.box(u - .025, u + .025, h - .029, h + .022, .133, .204, steel, S.steel);
    if (!near) continue;
    W.cyl(u, .182, h - .102, h - .029, .012, .018, 6, brass, S.steel, false);
    W.cyl(u, .165, h + .056, h + .076, .024, .025, 8, brass, S.steel, false);
    for (let j = -1; j <= 1; j++) {
      const a = u + .04 * j;
      W.box(a - .009, a + .009, y + .015, y + .018, .155, .228, dark, S.steel, 'blr');
    }
  }
}

// Yangjeong showroom. Keep the seats behind the projecting sill.
function sofaWindow(W, l, r, sill, trim, near, open, seed) {
  const span = r - l - .16;
  if (!open || span < .62) return;
  const n = Math.min(3, Math.max(1, Math.floor((span - .19) / .58)));
  const w = Math.min(span, n * .74 + .2), x = (l + r - w) / 2, y = sill + .05;
  const cloth = rgb(['#b6936e', '#67847c', '#a3a09a'][seed % 3]), dark = mul(cloth, .67);
  W.box(x, x + w, y - .05, y, .02, .37, trim, S.wood, 'lr');
  W.box(x, x + w, y + .1, y + .31, .02, .316, dark, S.cloth, 't');
  W.box(x, x + w, y + .29, y + .78, .02, .097, dark, S.cloth, 'b');
  for (const u of [x, x + w - .099]) {
    W.box(u + .017, u + .082, y, y + .1, .209, .274, trim, S.wood, 'bt');
    W.box(u, u + .099, y + .31, y + .595, .023, .32, cloth, S.cloth, 'b');
  }
  if (!near) {
    W.box(x + .1, x + w - .1, y + .31, y + .432, .097, .347, cloth, S.cloth, 'b');
    return;
  }
  const pitch = (w - .2) / n;
  for (let i = 0; i < n; i++) {
    const a = x + .106 + pitch * i, b = a + pitch - .012;
    W.box(a, b, y + .31, y + .432, .097, .347, cloth, S.cloth, 'b');
    W.box(a, b, y + .432, y + .853, .075, .175, cloth, S.cloth, 'b');
    W.box(a, b, y + .399, y + .407, .347, .354, dark, S.cloth, 'btlr');
    for (const f of [.3, .7]) {
      const u = a + f * (b - a);
      W.box(u - .018, u + .018, y + .667, y + .703, .175, .184, dark, S.cloth);
    }
  }
}

function stationeryWindow(W, l, r, sill, trim, near, open, seed) {
  const a = l + .07, b = r - .07, span = b - a;
  if (!open || span < .45) return;
  const n = Math.min(5, Math.floor(span / .32)), y = sill + .07;
  const colours = ['#b95344', '#e8b852', '#45756b', '#557390', '#e9deae'].map(rgb);
  const paper = rgb('#ebe1c8');
  for (const h of [y, y + .55]) W.box(a, b, h - .045, h, .025, .225, trim, S.wood, 'lr');
  for (let i = 0; i < n; i++) {
    const x = a + (i + .5) * span / n, paint = colours[(seed + i) % 5];
    // Upright sketch pads on the top shelf.
    W.box(x - .12, x + .12, y + .55, y + .886, .036, .119, paint, S.print, 'b');
    W.box(x - .075, x + .075, y + .727, y + .831, .119, .125, paper, S.paint, 'btlr');
    W.cyl(x, .12, y, y + .17, .066, .084, near ? 8 : 4, paint, S.paint);
    if (!near) continue;
    for (let j = -2; j <= 2; j++) {
      const u = x + .027 * j, h = y + .272 + .102 * rnd(seed + i, j + 3);
      W.box(u - .011, u + .011, y + .17, h, .108, .133, colours[j + 2], S.paint, 'bt');
      W.cyl(u, .12, h, h + .038, .013, .002, 4, paper, S.wood, false);
    }
    for (let j = -3; j <= 3; j++) {
      const u = x + j * .031;
      W.box(u - .005, u + .005, y + .865, y + .902, .093, .133, trim, S.steel, 'blr');
    }
  }
}

function tteokWindow(W, l, r, sill, trim, near, open, seed) {
  const a = l + .08, b = r - .08, span = b - a;
  if (!open || span < .44) return;
  const n = Math.min(4, Math.floor(span / .405)), y = sill + .086;
  const rice = rgb('#f3ead4'), bean = rgb('#814838'), mugwort = rgb('#83904f'), powder = rgb('#d9b36d');
  W.box(a, b, y - .07, y, .016, .302, trim, S.wood, 'lr');
  for (let i = 0; i < n; i++) {
    const x = a + (i + .5) * span / n, p = (seed + i) % 3;
    const cake = p === 1 ? mugwort : rice, dust = p === 2 ? powder : bean;
    W.box(x - .19, x + .19, y, y + .037, .026, .287, rgb('#b48a5b'), S.wood, 'b');
    if (!near) {
      W.box(x - .163, x + .163, y + .037, y + .208, .05, .244, cake, S.paint, 'b');
      continue;
    }
    // Three rows of sliced rice cake, with a thin bean or soybean flour layer.
    for (let j = 0; j < 3; j++) for (let k = 0; k < 3 - j; k++) {
      const u = x + (k - 1 + j * .5) * .112, h = y + .037 + j * .074;
      W.box(u - .053, u + .053, h, h + .062, .047, .243, cake, S.paint, 'bt');
      W.box(u - .054, u + .054, h + .062, h + .074, .046, .245, dust, S.paint, 'b');
    }
    W.box(x - .057, x + .057, y + .004, y + .072, .287, .295, rice, S.print, 'btlr');
  }
}

function clawWindow(W, l, r, sill, trim, near, open, seed) {
  if (!open || r - l < .66) return;
  const w = Math.min(.92, r - l - .12), x = (l + r) / 2;
  const a = x - w / 2, b = x + w / 2, y = sill + .035;
  const shell = rgb(seed % 2 ? '#e9b468' : '#73b5af'), milk = rgb('#efe8d8'), ink = rgb('#33363d');
  const toys = ['#b06959', '#efd393', '#679889', '#c393ae'].map(rgb);
  W.box(a, b, y, y + .57, .015, .223, shell, S.paint, 'b');
  W.box(a + .054, x, y + .1, y + .41, .223, .232, ink, S.paint, 'btlr');
  W.box(a, b, y + .57, y + .638, .02, .29, milk, S.steel, 'b');
  W.box(a, b, y + 1.595, y + 1.827, .018, .22, shell, S.paint);
  for (const u of [a, b - .038]) W.box(u, u + .038, y + .638, y + 1.595, .135, .21, milk, S.steel, 'bt');
  W.box(x - .012, x + .012, y + 1.36, y + 1.595, .07, .094, ink, S.steel, 'bt');
  W.box(x - .051, x + .051, y + 1.284, y + 1.36, .046, .124, trim, S.steel);
  for (const side of [-1, 1]) {
    const u = x + side * .108;
    W.box(Math.min(x, u), Math.max(x, u), y + 1.281, y + 1.303, .073, .091, milk, S.steel);
    W.box(u - .012, u + .012, y + 1.162, y + 1.3, .076, .098, milk, S.steel);
    W.box(u - .032, u + .032, y + 1.157, y + 1.174, .071, .103, milk, S.steel);
  }
  for (let i = 0; i < 5; i++) {
    const u = x + (i < 3 ? i - 1 : i - 3.5) * .165, h = y + (i < 3 ? .638 : .777);
    const c = toys[(i + seed) % 4];
    W.cyl(u, .112, h, h + .138, .061, .074, near ? 8 : 4, c, S.cloth);
    if (!near) continue;
    for (const sign of [-1, 1]) {
      const e = u + .035 * sign;
      W.box(e - .019, e + .019, h + .135, h + .173, .096, .129, c, S.cloth, 'b');
      W.box(e - .008, e + .008, h + .077, h + .093, .169, .181, ink, S.paint, 'btlr');
    }
  }
  if (!near) return;
  W.cyl(x + .1, .229, y + .638, y + .697, .01, .01, 6, ink, S.steel, false);
  W.cyl(x + .1, .229, y + .697, y + .736, .028, .027, 8, toys[0], S.paint);
  W.box(a + .045, b - .045, y + 1.654, y + 1.767, .22, .233, milk, S.lamp, 'btlr');
}

function banchanWindow(W, l, r, sill, trim, near, open, seed) {
  const a = l + .08, b = r - .08, span = b - a;
  if (!open || span < .405) return;
  const n = Math.min(5, Math.floor(span / .375)), y = sill + .058;
  const steel = rgb('#bcbfbb'), shadow = rgb('#666963');
  const sides = ['#bc4a2d', '#5c8043', '#d3a548', '#764737', '#d6c5a2'].map(rgb);
  W.box(a, b, y - .058, y, .023, .32, trim, S.steel, 'lr');
  for (const edge of [a, b - .025]) W.box(edge, edge + .025, y, y + .596, .04, .108, steel, S.steel, 'bt');
  W.box(a, b, y + .596, y + .653, .04, .305, shadow, S.steel, 'lr');
  for (let j = 0; j < 2; j++) {
    const h = y + .192 * j, d = j ? .164 : .307;
    const pitch = (span - .058) / n;
    W.box(a + .029, b - .029, j ? y + .102 : h, h + .102, .037, d, steel, S.steel, 'b');
    for (let i = 0; i < n; i++) {
      const x = a + .029 + (i + .5) * pitch;
      const c = sides[(i + j * 2 + seed) % sides.length];
      W.box(x - .146, x + .146, h + .102, h + .144, d - .12, d - .014, c, S.paint, 'b');
      if (!near) continue;
      for (let k = -2; k <= 2; k++) {
        const u = x + k * .054, t = .015 + .038 * rnd(seed + j, i * 5 + k);
        W.box(u - .022, u + .022, h + .144, h + .144 + t, d - .109, d - .026, mul(c, k % 2 ? .76 : 1.14), S.paint, 'b');
      }
      W.box(x - .056, x + .056, h + .023, h + .079, d, d + .006, rgb('#f3e5c0'), S.print, 'btlr');
    }
  }
}

function laundryWindow(W, l, r, sill, trim, near, open, seed) {
  const span = r - l - .14;
  if (!open || span < .55) return;
  const n = Math.min(4, Math.max(1, Math.floor(span / .74)));
  const pitch = Math.min(.84, span / n), y = sill + .05;
  const white = rgb('#e0e0d8'), rim = rgb('#9a9f9d'), glass = rgb('#293b42'), blue = rgb('#6d9eaa');
  const uv = [[0, 0], [.1, 0], [.1, .1], [0, .1]];
  for (let i = 0; i < n; i++) {
    const x = (l + r) / 2 + (i - (n - 1) / 2) * pitch;
    const a = x - pitch / 2 + .01, b = x + pitch / 2 - .01, radius = pitch * .365;
    W.box(a, b, y, y + 1.14, .02, .155, (seed + i) % 2 ? white : rim, S.steel);
    W.box(a + .02, b - .02, y + .92, y + 1.1, .155, .18, trim, S.steel, 'b');
    // The door lies in the vertical plane of the casing.
    const sides = near ? 16 : 8;
    const p = (j, scale, d) => [x + radius * scale * Math.cos(j * Math.PI * 2 / sides),
      y + .502 + radius * scale * Math.sin(j * Math.PI * 2 / sides), d];
    for (let j = 0; j < sides; j++) {
      W.quad([p(j, 1, .181), p(j + 1, 1, .181), p(j + 1, .81, .193), p(j, .81, .193)], [0, 0, 1], trim, S.steel, uv);
      if (!(j % 2)) W.quad([p(0, 0, .171), p(j, .84, .171), p(j + 1, .84, .171), p(j + 2, .84, .171)], [0, 0, 1], glass, S.glass, uv);
      if (near && j >= 3 && j < 7) W.quad([p(j, .71, .176), p(j + 1, .71, .176), p(j + 1, .62, .176), p(j, .62, .176)], [0, 0, 1], blue, S.glass, uv);
    }
    if (!near) continue;
    W.box(x - .084, x + .084, y + .968, y + 1.046, .18, .188, blue, S.glass, 'btlr');
    W.box(b - .088, b - .054, y + .973, y + 1.043, .18, .194, white, S.steel);
    W.box(a + .04, b - .04, y + .066, y + .105, .155, .167, trim, S.paint, 'btlr');
  }
}

function desktopWindow(W, l, r, sill, trim, near, open, seed) {
  const a = l + .08, b = r - .08, span = b - a;
  if (!open || span < .56) return;
  const n = Math.min(4, Math.max(1, Math.floor(span / .8))), y = sill + .065;
  const frame = rgb('#232427'), blue = rgb('#497682'), green = rgb('#65847b');
  W.box(a, b, y - .065, y, .02, .327, trim, S.wood, 'lr');
  for (let i = 0; i < n; i++) {
    const x = a + span * (i + .5) / n, w = Math.min(.343, span / n * .46), h = y + .121;
    W.box(x - .104, x + .104, y, y + .019, .033, .169, frame, S.steel, 'b');
    W.box(x - .026, x + .026, y + .019, h, .056, .094, frame, S.steel, 'bt');
    W.box(x - w, x + w, h, h + w * 1.18, .036, .09, frame, S.paint);
    W.box(x - w + .016, x + w - .016, h + .026, h + w * 1.18 - .014, .09, .1,
      (seed + i) % 2 ? blue : green, S.glass, 'btlr');
    if (!near) continue;
    W.box(x - .218, x + .124, y, y + .018, .175, .291, frame, S.paint, 'b');
    W.box(x + .161, x + .211, y, y + .036, .198, .277, frame, S.paint, 'b');
    for (let j = 0; j < 4; j++) {
      const d = .184 + j * .026;
      W.box(x - .209, x + .116, y + .018, y + .029, d, d + .018, trim, S.paint, 'blr');
    }
  }
}

function tyresWindow(W, l, r, sill, trim, near, open, seed) {
  const a = l + .08, b = r - .08, span = b - a;
  if (!open || span < .54) return;
  const n = Math.min(3, Math.floor(span / .49)), y = sill + .073;
  const rubber = rgb('#2c2c2c'), edge = rgb('#444342'), label = rgb('#e6dec4');
  const uv = [[0, 0], [.1, 0], [.1, .1], [0, .1]];
  W.box(a, b, y - .061, y, .02, .396, trim, S.steel, 'lr');
  for (let i = 0; i < n; i++) {
    const x = a + span * (i + .5) / n, count = 3 + (seed + i) % 2;
    for (let k = 0; k < count; k++) {
      const h = y + k * .178;
      W.cyl(x, .207, h, h + (near ? .146 : .178), .183, .183, near ? 12 : 6, rubber, S.paint, false);
      if (!near) continue;
      W.cyl(x, .207, h + .146, h + .178, .184, .165, 12, edge, S.paint, false);
      if (k === 1) W.box(x - .052, x + .052, h + .023, h + .123, .377, .395, label, S.print, 'btlr');
    }
    // Leave the centre of the top tyre hollow.
    const m = near ? 12 : 6, h = y + count * .178;
    const p = (j, radius) => [x + radius * Math.sin(j * Math.PI * 2 / m), h, .207 + radius * Math.cos(j * Math.PI * 2 / m)];
    for (let j = 0; j < m; j++) {
      W.quad([p(j, near ? .165 : .183), p(j + 1, near ? .165 : .183), p(j + 1, .109), p(j, .109)], [0, 1, 0], rubber, S.paint, uv);
    }
  }
}

function toolsWindow(W, l, r, sill, trim, near, open, seed) {
  const span = r - l - .16;
  if (!open || span < .47) return;
  const w = Math.min(1.87, span), a = (l + r - w) / 2, y = sill + .12;
  const n = Math.min(9, Math.floor(w / .195)), steel = rgb('#bfbfb4'), ink = rgb('#474744');
  W.box(a, a + w, y, y + .93, .026, .065, trim, S.paint);
  W.box(a + .022, a + w - .022, y + .749, y + .787, .065, .116, steel, S.steel, 'b');
  const grip = rgb(seed % 2 ? '#c35b32' : '#d49a36');
  for (let i = 0; i < n; i++) {
    const x = a + w * (i + .5) / n, low = y + .127 + i * .024;
    if (i % 3 === 0) {
      W.box(x - .023, x + .023, low, y + .719, .121, .167, grip, S.paint);
      W.box(x - .078, x + .078, y + .688, y + .786, .114, .181, ink, S.steel);
    } else {
      W.box(x - .02, x + .02, low, y + .718, .124, .152, steel, S.steel);
      W.box(x - .064, x + .064, y + .677, y + .736, .12, .162, steel, S.steel, 'b');
      for (const side of [-1, 1]) {
        const u = x + .048 * side;
        W.box(u - .016, u + .016, y + .736, y + .795, .12, .162, steel, S.steel, 'b');
      }
    }
    if (!near) continue;
    W.box(x - .009, x + .009, y + .754, y + .789, .112, .19, ink, S.steel);
    W.box(x - .028, x + .028, low, low + .142, .118, .177, i % 2 ? grip : ink, S.paint);
    W.box(x - .045, x + .045, y + .038, y + .097, .065, .076, rgb('#eee1c8'), S.print, 'btlr');
  }
}

function opticsWindow(W, l, r, sill, trim, near, open, seed) {
  const span = r - l - .16;
  if (!open || span < .39) return;
  const a = l + .08, b = r - .08, n = Math.min(4, Math.floor(span / .336));
  const brass = rgb('#b3955a'), ink = rgb('#29282c'), ivory = rgb('#e3dac6');
  const uv = [[0, 0], [.1, 0], [.1, .1], [0, .1]];
  for (let row = 0; row < 3; row++) {
    const h = sill + .14 + row * .265;
    W.box(a, b, h - .11, h - .086, .03, .179, trim, S.steel, 'lr');
    for (let i = 0; i < n; i++) {
      const x = a + (i + .5) * span / n, colour = (seed + i + row) % 2 ? brass : ink;
      W.box(x - .129, x + .129, h - .086, h + .083, .035, .081, ivory, S.paint, 'b');
      if (!near) {
        W.box(x - .094, x + .094, h - .016, h + .018, .081, .094, colour, S.paint, 'btlr');
        continue;
      }
      W.box(x - .014, x + .014, h, h + .009, .099, .11, colour, S.steel, 'btlr');
      for (const side of [-1, 1]) {
        const u = x + side * .053;
        const p = (j, k) => [u + .045 * k * Math.cos(j * Math.PI / 4), h + (.028 + .004 * row) * k * Math.sin(j * Math.PI / 4), .11];
        for (let j = 0; j < 8; j++) W.quad([p(j, 1), p(j + 1, 1), p(j + 1, .77), p(j, .77)], [0, 0, 1], colour, S.steel, uv);
      }
    }
  }
}

function bedWindow(W, l, r, sill, trim, near, open, seed) {
  const span = r - l - .17;
  if (!open || span < .67) return;
  const w = Math.min(span, 1.94), a = (l + r - w) / 2, b = a + w, y = sill + .035;
  const quilt = rgb(seed % 2 ? '#b5a590' : '#91aaa3'), linen = rgb('#eee8da');
  W.box(a, b, y, y + 1.05, .024, .093, trim, S.wood);
  W.box(a + .018, b - .018, y + .078, y + .302, .093, .336, trim, S.wood);
  W.box(a + .026, b - .026, y + .302, y + .512, .093, .328, linen, S.cloth, 'b');
  W.box(a + .015, b - .015, y + .375, y + .553, .209, .349, quilt, S.cloth, 'b');
  if (!near) return;
  W.box(a + .046, b - .046, y + .635, y + .987, .093, .113, mul(trim, 1.34), S.wood, 'b');
  W.box(a + .014, b - .014, y + .5, y + .528, .348, .355, linen, S.cloth, 'btlr');
  const n = w < 1.16 ? 1 : 2;
  for (let i = 0; i < n; i++) {
    const x = a + w * (i + .5) / n, d = Math.min(.307, w / n * .425);
    W.box(x - d, x + d, y + .512, y + .713, .117, .205, linen, S.cloth, 'b');
    W.box(x - d + .024, x - d + .042, y + .56, y + .708, .205, .213, quilt, S.cloth, 'btlr');
  }
}

function chestWindow(W, l, r, sill, trim, near, open, seed) {
  if (!open || r - l < .68) return;
  const w = Math.min(1.91, r - l - .16), a = (l + r - w) / 2, b = a + w, y = sill + .035;
  const finish = rgb(seed % 2 ? '#784938' : '#604338'), brass = rgb('#bf9a59');
  for (const u of [a + .06, b - .06]) W.box(u - .035, u + .035, y, y + .122, .175, .245, trim, S.wood, 'bt');
  W.box(a, b, y + .122, y + .894, .024, .26, trim, S.wood);
  W.box(a - .021, b + .021, y + .894, y + .949, .016, .317, finish, S.wood, 'b');
  const n = w > 1.34 ? 2 : 1;
  for (let i = 0; i < n; i++) {
    const u = a + w * i / n, v = u + w / n;
    for (let j = 0; j < 3; j++) {
      const h = y + .139 + .25 * j, x = (u + v) / 2;
      W.box(u + .012, v - .012, h, h + .231, .26, .285, finish, S.wood);
      if (!near) continue;
      W.box(x - .079, x + .079, h + .092, h + .145, .285, .308, brass, S.steel);
      W.box(x - .054, x + .054, h + .102, h + .116, .308, .318, trim, S.steel, 'btlr');
    }
  }
}

function herbsWindow(W, l, r, sill, trim, near, open, seed) {
  const span = r - l - .16;
  if (!open || span < .42) return;
  const n = Math.min(6, Math.floor(span / .199)), w = Math.min(span, .258 * n);
  const a = (l + r - w) / 2, y = sill + .065, paper = rgb('#e8d4a5'), brass = rgb('#b99965');
  W.box(a - .018, a + w + .018, y - .045, y + 1.073, .027, .135, trim, S.wood);
  for (let j = 0; j < 6; j++) {
    const h = y + .171 * j;
    for (let i = 0; i < n; i++) {
      const u = a + i * w / n, x = u + w / n * .5, finish = mul(trim, 1.55 + .56 * rnd(seed + i, j));
      W.box(u + .006, u + w / n - .006, h, h + .162, .135, .167, finish, S.wood, 'btlr');
      if (!near) continue;
      W.box(x - .053, x + .053, h + .085, h + .134, .167, .174, paper, S.print, 'btlr');
      W.box(x - .026, x + .026, h + .037, h + .063, .167, .202, brass, S.steel, 'blr');
    }
  }
}

function mackerelWindow(W, l, r, sill, trim, near, open, seed) {
  const a = l + .07, b = r - .07, span = b - a;
  if (!open || span < .49) return;
  const n = Math.min(4, Math.floor(span / .47)), y = sill + .08;
  const silver = rgb('#c5d1cb'), back = rgb('#476976'), ice = rgb('#d7e3dc'), ink = rgb('#272729');
  const uv = [[0, 0], [.36, 0], [.36, .1], [0, .1]];
  W.box(a, b, y - .057, y, .022, .321, trim, S.steel, 'lr');
  for (let i = 0; i < n; i++) {
    const x = a + (i + .5) * span / n, d = .293;
    W.box(x - .224, x + .224, y, y + .083, .025, .312, ice, S.paint, 'b');
    W.box(x - .21, x + .21, y + .083, y + .403, .021, .07, ice, S.paint, 'b');
    W.quad([[x - .21, y + .083, .319], [x + .21, y + .083, .319], [x + .21, y + .403, .085],
      [x - .21, y + .403, .085]], [0, .59, .807], ice, S.paint, uv);
    for (let j = 0; j < (near ? 3 : 2); j++) {
      const h = y + .135 + j * (near ? .101 : .165), depth = d - .074 * j;
      // A sloped display: silver belly, darker back and the fork of the tail.
      const p = (u, v) => [x + u, h + v, depth - v * .72];
      const face = (a, b, c, e, col) => W.quad([a, b, c, e], [0, .584, .812], col, S.paint, uv);
      face(p(-.193, 0), p(-.098, -.045), p(.123, -.009), p(.123, .009), silver);
      face(p(-.193, 0), p(.123, .009), p(.008, .04), p(-.106, .047), back);
      face(p(.116, -.009), p(.194, -.041), p(.173, .003), p(.116, .009), back);
      face(p(.116, 0), p(.173, .003), p(.194, .044), p(.116, .009), back);
      if (!near) continue;
      W.box(x - .153, x - .136, h - .003, h + .014, depth, depth + .008, ink, S.paint, 'btlr');
      for (let k = 0; k < 4; k++) {
        const u = x - .081 + k * .03;
        W.box(u, u + .009, h + .009, h + .029, depth - .008, depth, ink, S.paint, 'btlr');
      }
    }
  }
}

function waffleWindow(W, l, r, sill, trim, near, open, seed) {
  const span = r - l - .14;
  if (!open || span < .49) return;
  const n = Math.min(3, Math.floor(span / .45)), y = sill + .055;
  const iron = rgb('#393833'), steel = rgb('#acaea8'), dough = rgb('#cf883e'), edge = rgb('#e9b666');
  W.box(l + .06, r - .06, y - .055, y, .02, .36, trim, S.wood, 'lr');
  for (let i = 0; i < n; i++) {
    const x = l + .07 + (i + .5) * span / n, hot = (seed + i) % 2;
    W.box(x - .19, x + .19, y, y + .127, .025, .344, steel, S.steel, 'b');
    W.box(x - .162, x + .162, y + .127, y + .162, .044, .331, iron, S.steel, 'b');
    W.box(x - .166, x + .166, y + .162, y + .486, .03, .074, iron, S.steel, 'b');
    W.box(x - .092, x + .092, y + .486, y + .523, .033, .072, trim, S.wood, 'b');
    if (hot) W.box(x - .134, x + .134, y + .162, y + .185, .077, .318, dough, S.paint, 'b');
    if (!near) continue;
    for (let j = -2; j <= 2; j++) {
      const u = x + j * .052, v = y + .324 + j * .052;
      W.box(u - .006, u + .006, y + .184, y + .464, .074, .084, steel, S.steel, 'btlr');
      W.box(x - .14, x + .14, v - .006, v + .006, .074, .088, steel, S.steel, 'btlr');
      if (hot) {
        W.box(u - .006, u + .006, y + .185, y + .196, .08, .314, edge, S.paint, 'blr');
        W.box(x - .13, x + .13, y + .185, y + .198, .192 + j * .047, .204 + j * .047, edge, S.paint, 'blr');
      }
    }
    W.box(x + .11, x + .149, y + .05, y + .088, .344, .351, hot ? edge : iron, S.lamp, 'btlr');
  }
}

function pianoWindow(W, l, r, sill, trim, near, open, seed) {
  const w = Math.min(1.48, r - l - .16);
  if (!open || w < .5) return;
  const a = (l + r - w) / 2, b = a + w, y = sill + .037;
  const black = rgb('#252326'), white = rgb('#e7dfc8'), brass = rgb('#ae8d55');
  W.box(a, b, y, y + 1.142, .025, .133, trim, S.wood);
  W.box(a - .017, b + .017, y + 1.142, y + 1.196, .02, .18, black, S.wood);
  W.box(a, b, y + .639, y + .712, .133, .305, black, S.wood);
  for (const u of [a, b - .059]) W.box(u, u + .059, y, y + .64, .19, .289, trim, S.wood, 'bt');
  W.box(a + .039, b - .039, y + .714, y + .757, .132, .302, white, S.paint, 'b');
  if (!near) return;
  const count = w > 1.22 ? 52 : w > .85 ? 36 : 22, pitch = (w - .078) / count;
  for (let j = 1; j < count; j++) {
    const x = a + .039 + pitch * j;
    W.box(x - .0025, x + .0025, y + .716, y + .758, .3, .306, black, S.paint, 'btlr');
    if (j % 7 !== 2 && j % 7 !== 5) W.box(x - .007, x + .007, y + .757, y + .791, .133, .246, black, S.wood, 'b');
  }
  for (const offset of [-.051, 0, .051]) {
    const u = (a + b) / 2 + offset;
    W.box(u - .013, u + .013, y + .034, y + .055, .133, .227, brass, S.steel);
  }
}

function twistsWindow(W, l, r, sill, trim, near, open, seed) {
  const a = l + .08, b = r - .08, span = b - a;
  if (!open || span < .46) return;
  const n = Math.min(5, Math.floor(span / .23)), y = sill + .089;
  const oil = rgb('#aa5726'), sugar = rgb('#f0d3a3'), uv = [[0, 0], [.07, 0], [.07, .04], [0, .04]];
  W.box(a, b, y - .08, y, .02, .285, trim, S.steel, 'lr');
  W.box(a, b, y, y + .083, .04, .268, rgb('#b1aca0'), S.steel, 'b');
  // Each pair of strands leans back against the draining rack.
  for (let i = 0; i < n; i++) {
    const x = a + (i + .5) * span / n, height = .31 + .086 * rnd(seed, i);
    if (!near) {
      W.box(x - .052, x + .052, y + .083, y + .082 + height, .06, .159, oil, S.paint, 'b');
      continue;
    }
    for (const dir of [-1, 1]) {
      const p = (j, u) => {
        const f = j / 14, t = f * Math.PI * 4;
        return [x + .031 * dir * Math.sin(t) + u, y + .082 + f * height, .211 - .1 * f + .03 * dir * Math.cos(t)];
      };
      for (let j = 0; j < 14; j++) {
        const light = 1.35 + .57 * dir * Math.cos((j + .5) * Math.PI / 3.5);
        W.quad([p(j, -.025), p(j, .025), p(j + 1, .025), p(j + 1, -.025)], [0, .3, .954], mul(oil, light), S.paint, uv, true);
      }
    }
    W.box(x - .043, x + .043, y + .034, y + .055, .268, .274, sugar, S.print, 'btlr');
  }
}

function paintcansWindow(W, l, r, sill, trim, near, open, seed) {
  const a = l + .072, b = r - .072, span = b - a;
  if (!open || span < .362) return;
  const n = Math.min(5, Math.floor(span / .349)), y = sill + .067;
  const tin = rgb('#a5a9a5'), paper = rgb('#eee7d2');
  const tint = ['#995334', '#476c6c', '#bf944a', '#8d554e', '#647a83'].map(rgb);
  W.box(a, b, y - .063, y, .019, .328, trim, S.steel, 'lr');
  for (let i = 0; i < n; i++) {
    const x = a + (i + .5) * span / n;
    const colour = tint[(seed + i) % 5];
    const count = 1 + i % 2;
    for (let j = 0; j < count; j++) {
      const h = y + j * .348;
      W.cyl(x, .167, h, h + .319, .132, .148, near ? 10 : 6, colour, S.paint, false);
      W.cyl(x, .167, h + .319, h + .348, .153, .153, near ? 10 : 6, tin, S.steel);
      if (!near) continue;
      W.box(x - .059, x + .059, h + .113, h + .216, .298, .317, paper, S.print, 'btlr');
      W.box(x - .042, x + .042, h + .134, h + .154, .317, .322, trim, S.print, 'btlr');
      for (const sign of [-1, 1]) {
        const u = x + sign * .142;
        W.box(u - .012, u + .012, h + .221, h + .26, .141, .194, tin, S.steel, 'b');
      }
    }
  }
}

function sotWindow(W, l, r, sill, trim, near, open, seed) {
  const a = l + .081, b = r - .081, span = b - a;
  if (!open || span < .425) return;
  const n = Math.min(4, Math.floor(span / .41)), y = sill + .066;
  const iron = rgb('#474748'), lid = rgb('#72716b'), clay = rgb('#96543c');
  W.box(a, b, y - .06, y, .023, .363, trim, S.wood, 'lr');
  for (let i = 0; i < n; i++) {
    const x = a + (i + .5) * span / n, d = .188, sides = near ? 12 : 6;
    const h = y + .224 + .047 * rnd(seed, i);
    W.cyl(x, d, y, y + .086, .134, .161, sides, clay, S.brick, false);
    W.cyl(x, d, y + .086, h - .06, .115, .161, sides, iron, S.steel, false);
    W.cyl(x, d, h - .06, h, .161, .142, sides, iron, S.steel, false);
    W.cyl(x, d, h, h + .048, .164, .051, sides, lid, S.steel);
    if (!near) continue;
    W.cyl(x, d, h - .006, h + .011, .166, .166, 12, iron, S.steel, false);
    W.cyl(x, d, h + .048, h + .082, .019, .036, 8, trim, S.wood);
    for (const sign of [-1, 1]) {
      const u = x + sign * .167;
      W.box(u - .025, u + .025, h - .064, h - .034, d - .036, d + .036, iron, S.steel);
    }
    W.box(x - .059, x + .059, y + .009, y + .06, .307, .343, iron, S.paint, 'btlr');
  }
}

function rodsWindow(W, l, r, sill, trim, near, open, seed) {
  const a = l + .085, b = r - .085, span = b - a;
  if (!open || span < .42) return;
  const n = Math.min(8, Math.floor(span / .192)), y = sill + .081;
  const brass = rgb('#b9995d'), graphite = rgb('#525958'), cork = rgb('#bc8d5d'), white = rgb('#e4e0cb');
  W.box(a, b, y - .069, y, .02, .221, trim, S.wood, 'lr');
  W.box(a, b, y + .581, y + .64, .035, .153, trim, S.wood, 'lr');
  for (let i = 0; i < n; i++) {
    const x = a + (i + .5) * span / n, tip = Math.min(2.286, y + 1.43 + .39 * rnd(seed, i));
    const colour = (i + seed) % 2 ? white : brass;
    W.box(x - .024, x + .024, y, y + .4, .081, .131, cork, S.wood, 'b');
    W.box(x - .011, x + .011, y + .4, tip, .096, .118, graphite, S.paint, 'b');
    W.box(x - .013, x + .013, tip - .115, tip, .093, .122, colour, S.paint, 'btlr');
    if (!near) continue;
    W.box(x - .015, x + .064, y + .277, y + .302, .114, .147, graphite, S.steel, 'b');
    W.cyl(x + .051, .138, y + .3, y + .366, .041, .041, 8, colour, S.steel);
    for (let j = 1; j < 4; j++) {
      const h = y + .64 + (tip - y - .64) * j / 4;
      W.box(x - .016, x + .029, h, h + .023, .114, .127, colour, S.steel, 'btlr');
    }
  }
}

function gelatoWindow(W, l, r, sill, trim, near, open, seed) {
  const a = l + .071, b = r - .071, span = b - a;
  if (!open || span < .42) return;
  const n = Math.min(8, Math.floor(span / .199)), w = Math.min(span, .26 * n);
  const x = (a + b - w) / 2, y = sill + .108;
  const pan = rgb('#bbc2bc'), milk = rgb('#f1e4c5'), uv = [[0, 0], [.16, 0], [.16, .1], [0, .1]];
  const flavours = ['#d49192', '#eee1ac', '#92b780', '#754536', '#dda15c'].map(rgb);
  W.box(x, x + w, y - .104, y, .02, .32, trim, S.steel, 'b');
  W.box(x, x + w, y + .459, y + .492, .04, .321, pan, S.steel);
  for (const u of [x, x + w - .016]) W.box(u, u + .016, y, y + .459, .28, .316, pan, S.steel, 'bt');
  for (let j = 0; j < n; j++) {
    const u = x + w * (j + .5) / n, colour = flavours[(seed + j) % 5];
    W.box(u - .09, u + .09, y, y + .07, .036, .286, pan, S.steel, 'b');
    if (!near) {
      W.box(u - .078, u + .078, y + .07, y + .145, .048, .266, colour, S.paint, 'b');
      continue;
    }
    // Five angled facets follow the ridges left by a spatula.
    const p = (k, d) => [u - .08 + k * .032, y + .074 + .08 * Math.sin(Math.PI * k / 5), d];
    for (let k = 0; k < 5; k++) {
      W.quad([p(k, .267), p(k + 1, .267), p(k + 1, .05), p(k, .05)], [0, 1, 0], mul(colour, 1 - k * .065), S.paint, uv);
      W.quad([[p(k, 0)[0], y + .07, .267], [p(k + 1, 0)[0], y + .07, .267], p(k + 1, .267), p(k, .267)], [0, 0, 1], colour, S.paint, uv);
    }
    W.box(u - .006, u + .006, y + .143, y + .212, .147, .163, trim, S.wood, 'bt');
    W.box(u - .054, u + .054, y + .2, y + .258, .144, .171, milk, S.print, 'btlr');
  }
}

function butcherWindow(W, l, r, sill, trim, near, open, seed) {
  const a = l + .07, b = r - .07, span = b - a;
  if (!open || span < .416) return;
  const y = sill + .32, n = Math.min(5, Math.floor(span / .398));
  const steel = rgb('#b5b5ac'), milk = rgb('#f5dfc8'), shades = ['#b6594a', '#9d403c', '#b86359'].map(rgb);
  W.box(a, b, sill + .025, y, .022, .307, trim, S.steel, 'b');
  W.box(a, b, y - .055, y, .308, .32, steel, S.steel, 'btlr');
  W.box(a, b, y + .573, y + .641, .03, .32, steel, S.steel);
  for (const x of [a, b - .02]) W.box(x, x + .02, y, y + .573, .267, .308, steel, S.steel, 'bt');
  for (let j = 0; j < 2; j++) {
    const h = y + .237 * j;
    W.box(a, b, h, h + .026, .026, .301, steel, S.steel, 'b');
    for (let i = 0; i < n; i++) {
      const x = a + span * (i + .5) / n, beef = shades[(i + seed + j) % 3];
      W.box(x - .169, x + .169, h + .026, h + .052, .047, .257, milk, S.paint, 'b');
      W.box(x - .155, x + .155, h + .052, h + .135, .061, .243, beef, S.paint, 'b');
      if (!near) continue;
      for (let k = -2; k <= 2; k++) {
        const u = x + k * .058;
        W.box(u - .004, u + .004, h + .054, h + .136, .242, .249, milk, S.paint, 'btlr');
      }
      W.box(x - .061, x + .061, h + .004, h + .064, .3, .311, milk, S.print, 'btlr');
    }
  }
}

// Arcade Coffee courtyard, Bongmyeong-dong, Kakao Map 1215428325.
// Cross each corner exactly, then turn the brickwork back into the opening.
// The room glass and shutter are still behind the hole.
function courtyardWindow(W, l, r, c, trim, level) {
  const x = (l + r) / 2, y = 1.38, radius = Math.min(.72, (r - l) * .39);
  const count = [12, 20, 36][level], lining = mul(c, .59);
  const vertex = i => {
    const t = Math.PI * (.25 + i * 2 / count), u = Math.cos(t), v = Math.sin(t);
    const scale = Math.max(Math.abs(u), Math.abs(v));
    return {
      edge: [x + (r - l) * .5 * u / scale, FOOT + (2.42 - FOOT) * (.5 + .5 * v / scale), .1],
      rim: [x + radius * u, y + radius * v, .1],
      inner: [x + radius * u, y + radius * v, .01],
      lip: [x + (radius - .024) * u, y + (radius - .024) * v, .01],
    };
  };
  let a = vertex(0);
  for (let i = 1; i <= count; i++) {
    const b = vertex(i), panel = [a.rim, a.edge, b.edge, b.rim];
    W.quad(panel, [0, 0, 1], c, S.brick, panel.map(([u, v]) => [u, v]));
    if (level) {
      const dx = b.rim[0] - a.rim[0], dy = b.rim[1] - a.rim[1], length = Math.hypot(dx, dy);
      const normal = [-dy / length, dx / length, 0];
      W.quad([a.rim, b.rim, b.inner, a.inner], normal, lining, S.brick, [[0,0],[length,0],[length,.09],[0,.09]]);
      if (level === 2) {
        W.quad([a.lip, a.inner, b.inner, b.lip], [0,0,1], trim, S.steel, [[0,0],[.024,0],[.024,length],[0,length]]);
      }
    }
    a = b;
  }
}

// A row of planted screens flanks the Stendhal entrance. Keep the glass
// visible between stalks and leave the entire door bay free.
function bambooWindow(W, l, r, near, can, seed) {
  if (r - l < .78 || !can(l, .49) || !can(r, .49) || !can((l + r) / 2, .49)) return;
  const n = Math.min(8, Math.floor((r - l) / .35));
  const pot = rgb('#383935'), stem = rgb('#7e8754'), green = rgb('#4c6a37');
  W.box(l + .04, r - .04, FOOT, .36, .12, .46, pot, S.stone, 'b');
  W.box(l + .02, r - .02, .36, .4, .1, .48, mul(pot, 1.35), S.stone);
  for (let i = 0; i < n; i++) {
    const x = l + .3 + (r - l - .6) * (i + .5) / n, d = .24 + .08 * (i % 2);
    const h = 1.84 + .65 * rnd(seed, i + 3);
    W.cyl(x, d, .4, h, .023, .012, 4, stem, S.wood, false);
    for (let j = 0; j < (near ? 12 : 5); j++) {
      const y = h - j * (near ? .082 : .18), dir = (i + j) % 2 ? 1 : -1;
      const length = dir * (.15 + rnd(seed + i, j) * .14);
      const mid = x + length * .5, dz = .09 * Math.sin(i + j);
      W.quad([[x,y,d],[mid,y-.08,d+dz],[x+length,y-.09,d+dz],[mid,y+.063,d+dz]],
        [0,0,dir], mul(green, .7 + .6 * rnd(i, j)), S.leaf, [[0,.5],[.5,0],[1,.5],[.5,1]], true);
    }
  }
}

// Four shelves of pale lanterns on a dark frame, panorama 1215712165.
// Omit the assembly when the pavement is too narrow.
function lanternRack(W, l, r, sill, trim, near, can) {
  if (!can(l, .35) || !can((l + r) / 2, .35) || !can(r, .35)) return;
  const n = Math.min(6, Math.max(1, Math.floor((r - l) / .4)));
  const pitch = (r - l) / n, row = (2.32 - sill) / 4;
  const paper = rgb('#ede4cb'), radius = Math.min(row * .31, .139);
  for (let i = 0; i <= 4; i++) {
    const y = sill + i * row;
    W.box(l, r, y, y + .03, .08, .34, trim, S.wood, 'lr');
    if (i === 4) break;
    for (let j = 0; j < n; j++) {
      const x = l + (j + .5) * pitch;
      W.cyl(x, .19, y + .057, y + row - .027, radius, radius, near ? 8 : 4, paper, S.cloth, false);
      if (near) {
        W.box(x - .023, x + .023, y + row * .31, y + row * .76,
          .19 + radius, .196 + radius, trim, S.print, 'btlr');
      }
    }
  }
}

// Daeheung-dong, panorama 1215713042. Timber panels surround clear,
// round-ended panes. Only fill the shoulders, leaving the room visible.
function capsuleWindow(W, l, r, sill, trim, near) {
  const lo = sill + .08, hi = 2.33, count = Math.max(1, Math.round((r - l) / .63));
  const pitch = (r - l) / count, radius = Math.min(.29, pitch * .40, (hi - lo) * .33);
  const segments = near ? 10 : 4, edge = mul(trim, .52);
  for (let i = 0; i < count; i++) {
    const x = l + pitch * (i + .5);
    for (const side of [-1, 1]) {
      const a = x + side * radius, b = x + side * pitch * .5;
      W.box(Math.min(a, b), Math.max(a, b), lo, hi, .045, .104, trim, S.wood, 'btlr');
      if (near) W.box(a - .009, a + .009, lo + radius, hi - radius, .048, .111, edge, S.wood, 'bt');
    }
    for (const sign of [-1, 1]) {
      const end = sign > 0 ? hi : lo, centre = end - sign * radius;
      // Reverse the bottom arc so both strips wind toward the street.
      const point = j => {
        const angle = Math.PI * j / segments;
        return [x - sign * radius * Math.cos(angle), centre + sign * radius * Math.sin(angle), .104];
      };
      for (let j = 0; j < segments; j++) {
        const a = point(j), b = point(j + 1);
        const panel = [a, b, [b[0], end, .104], [a[0], end, .104]];
        W.quad(panel, [0, 0, 1], trim, S.wood, panel.map(([u, v]) => [u, v]));
        if (near) {
          const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
          W.quad([a, [a[0], a[1], .048], [b[0], b[1], .048], b],
            [dy / len, -dx / len, 0], edge, S.wood, [[0,0],[0,.056],[len,.056],[len,0]]);
        }
      }
    }
  }
}

function latticeWindow(W, l, r, sill, trim, near, open, seed) {
  const a = l + .055, b = r - .055, bottom = sill + .051, top = 2.374;
  if (!open || b - a < .44 || bottom >= top - .65) return;
  const n = Math.max(1, Math.min(5, Math.floor((b - a) / .596))), w = (b - a) / n;
  const wood = mul(trim, 1.48 + .25 * rnd(seed, 1));
  // Open centres let the light of the game window through.
  for (let i = 0; i < n; i++) {
    const u = a + i * w, v = u + w, d = i % 2 ? .115 : .086;
    for (const x of [u, v - .038]) W.box(x, x + .038, bottom, top, .036, d, trim, S.wood, 'bt');
    for (const h of [bottom, top - .058]) W.box(u + .038, v - .038, h, h + .058, .036, d, trim, S.wood, 'lr');
    for (const h of [bottom + .296, top - .336]) W.box(u + .038, v - .038, h, h + .032, .047, d, wood, S.wood, 'lr');
    if (!near) continue;
    for (const x of [u + .107, v - .128]) W.box(x, x + .021, bottom + .058, top - .058, .044, d - .006, wood, S.wood, 'bt');
    for (const y of [bottom + .1, top - .29]) {
      for (const h of [y, y + .172]) W.box(u + .038, v - .038, h, h + .018, .05, d, wood, S.wood, 'lr');
      const pitch = (w - .239) / 4;
      for (let j = 1; j <= 3; j++) {
        const x = u + .119 + j * pitch;
        W.box(x - .009, x + .009, y + .018, y + .172, .047, d - .005, wood, S.wood, 'bt');
      }
    }
  }
}

function aquariumWindow(W, l, r, sill, trim, near, open, seed, can) {
  const a = l + .065, b = r - .065, span = b - a;
  if (!open || span < .69 || ![a, (a + b) / 2, b].every(x => can(x, .48))) return;
  const n = Math.min(3, Math.max(1, Math.floor(span / .952)));
  const silver = rgb('#abc2bb'), pipe = rgb('#e0ded2'), blue = rgb('#397988');
  W.box(a, b, .07, .325, .029, .435, trim, S.steel, 'b');
  for (let i = 0; i < n; i++) {
    const x = a + span * i / n, z = x + span / n;
    for (let j = 0; j < 2; j++) {
      const y = .325 + j * .565, d = .419 - .095 * j;
      W.box(x, z, y, y + .516, .037, d, mul(blue, .83 + .33 * rnd(i + seed, j)), S.glass, 'bt');
      W.box(x, z, y + .516, y + .565, .029, d + .025, silver, S.steel, 'b');
      for (const u of [x, z - .031]) W.box(u, u + .031, y, y + .516, d, d + .018, trim, S.steel, 'bt');
      if (!near) continue;
      W.box(x + .044, z - .044, y + .443, y + .458, d, d + .008, silver, S.glass, 'btlr');
      W.box(z - .118, z - .086, y + .059, y + .506, d, d + .025, pipe, S.steel, 'b');
      for (let k = 0; k < 6; k++) {
        const u = z - .198 + .043 * rnd(seed + j, k), h = y + .109 + .054 * k;
        W.box(u, u + .014, h, h + .018, d, d + .01, pipe, S.glass, 'btlr');
      }
    }
    W.box(x + .06, x + .124, 1.455, 1.65, .103, .16, pipe, S.steel, 'b');
    W.box(x + .124, x + .294, 1.601, 1.65, .103, .16, pipe, S.steel, 'l');
  }
}

function denimWindow(W, l, r, sill, trim, near, open, seed) {
  const a = l + .076, b = r - .076, span = b - a;
  if (!open || span < .394) return;
  const n = Math.min(4, Math.floor(span / .384)), h = Math.min(2.148, sill + 1.397);
  const brass = rgb('#b28a4d'), steel = rgb('#b2ada6'), denim = ['#435573', '#71899e', '#303b4e', '#656668'].map(rgb);
  W.box(a, b, h, h + .037, .077, .131, steel, S.steel, 'lr');
  for (let i = 0; i < n; i++) {
    const x = a + (i + .5) * span / n, bottom = h - 1.12 + .105 * rnd(seed, i);
    const fabric = denim[(seed + i) % 4], wash = mul(fabric, 1.45);
    W.box(x - .161, x + .161, h - .316, h - .052, .07, .132, fabric, S.cloth, 'b');
    for (const sign of [-1, 1]) {
      const u = x + sign * .085;
      W.box(u - .075, u + .075, bottom, h - .313, .07, .132, fabric, S.cloth, 't');
      W.box(u - .022, u + .022, h - .089, h + .025, .124, .151, steel, S.steel);
      if (!near) continue;
      W.box(u - .077, u + .077, bottom, bottom + .054, .067, .143, wash, S.cloth, 'b');
      W.box(u - .052, u + .052, h - .256, h - .159, .131, .145, wash, S.cloth, 'btlr');
      W.box(u - .043, u + .043, h - .241, h - .167, .144, .149, fabric, S.cloth, 'btlr');
    }
    if (!near) continue;
    W.box(x - .162, x + .162, h - .134, h - .095, .13, .149, wash, S.cloth, 'b');
    W.box(x + .044, x + .137, h - .144, h - .093, .149, .155, brass, S.paint, 'btlr');
  }
}

function shoesWindow(W, l, r, sill, trim, near, open, seed) {
  const a = l + .072, b = r - .072, span = b - a;
  if (!open || span < .377) return;
  const n = Math.min(4, Math.floor(span / .354));
  const colours = ['#454650', '#8a513e', '#ddd6c5', '#627878'].map(rgb), sole = rgb('#e8dec5');
  for (let j = 0; j < 3; j++) {
    const y = sill + .074 + j * .32;
    W.box(a, b, y - .036, y, .024, .201, trim, S.wood, 'lr');
    for (let i = 0; i < n; i++) {
      const x = a + (i + .5) * span / n, upper = colours[(seed + i + j) % 4];
      W.box(x - .141, x + .141, y, y + .028, .063, .176, sole, S.paint, 'b');
      W.box(x - .135, x + .127, y + .028, y + .066, .071, .168, upper, S.cloth, 'b');
      W.box(x - .129, x + .006, y + .066, y + .119, .067, .171, upper, S.cloth, 'b');
      if (!near) continue;
      W.box(x - .097, x - .04, y + .119, y + .129, .078, .158, trim, S.cloth, 'b');
      for (let k = 0; k < 3; k++) {
        const u = x + .006 + k * .018, h = y + .114 - .016 * k;
        W.box(u, u + .018, y + .066, h, .081, .163, upper, S.cloth, 'blr');
        W.box(u, u + .01, h, h + .006, .081, .164, sole, S.cloth, 'btlr');
      }
    }
  }
}

// Folded quilts with a rolled edge and a cloth binding on the outer fold.
function quiltsWindow(W, l, r, sill, trim, near, open, seed) {
  const a = l + .07, b = r - .07, span = b - a;
  if (!open || span < .37) return;
  const n = span > 1.18 ? 2 : 1, white = rgb('#eee4ce');
  const fabrics = ['#907d74', '#af7974', '#668482', '#b3ac93', '#575b6c'].map(rgb);
  W.box(a, b, sill, sill + .085, .015, .251, trim, S.wood, 'b');
  for (let j = 0; j < n; j++) {
    const x = a + (j + .5) * span / n, half = Math.min(.418, span / n * .46);
    for (let i = 0; i < 4 + (j + seed) % 2; i++) {
      const y = sill + .085 + i * .176, c = fabrics[(seed + i + j * 2) % 5];
      const left = x - half + (i % 2) * .029, right = x + half - (i % 3) * .018;
      W.box(left, right, y, y + .176, .04, .201, c, S.cloth, 'b');
      W.box(left, right, y + .027, y + .149, .201, .236, c, S.cloth);
      if (!near) continue;
      W.box(left + .034, right - .034, y + .084, y + .093, .236, .241, trim, S.cloth, 'btlr');
      for (const u of [left + .037, right - .057]) {
        W.box(u, u + .02, y + .027, y + .15, .236, .244, white, S.cloth, 'btlr');
        W.box(u, u + .02, y + .15, y + .176, .201, .207, white, S.cloth, 'btlr');
      }
    }
  }
}

// Stone reception counter, shaded lamp and a small call bell.
function lobbyWindow(W, l, r, sill, trim, near, open, seed) {
  const a = l + .076, b = r - .076, width = b - a;
  if (!open || width < .39) return;
  const brass = rgb('#ba9157'), stone = rgb('#d4c5ab'), wood = rgb(seed % 2 ? '#674736' : '#59463f');
  const x = a + width * .27, y = sill + .793;
  W.box(a, b, sill, y - .05, .02, .217, wood, S.wood, 'bt');
  W.box(a - .026, b + .026, y - .05, y, .015, .27, stone, S.stone);
  W.cyl(x, .146, y, y + .026, .073, .073, 8, brass, S.steel);
  W.cyl(x, .146, y + .026, y + .294, .014, .014, 6, brass, S.steel, false);
  W.cyl(x, .146, y + .294, y + .458, .117, .076, near ? 12 : 6, rgb('#f4da9e'), S.lamp);
  if (!near) return;
  const n = Math.min(18, Math.floor(width / .083));
  for (let i = 0; i < n; i++) {
    const t = a + width * (i + .5) / n;
    W.box(t - .016, t + .016, sill + .052, y - .064, .217, .232, trim, S.wood, 'bt');
  }
  const z = a + width * .74;
  W.cyl(z, .161, y, y + .023, .066, .066, 10, trim, S.steel);
  W.cyl(z, .161, y + .023, y + .066, .057, .027, 10, brass, S.steel);
  W.cyl(z, .161, y + .066, y + .085, .008, .013, 6, brass, S.steel);
}

// Storefront details sit below the real sign tray, in the window or in the 64 cm head above it.
// Keep projecting pieces inside the window jambs even where the road crowds the entrance.
// Two modules of a single two-storey shop on Gunam-ro. Keep the original
// clickable doors clear. Only the outside piers reach the pavement.
// Photo: https://www.osulloc.com/kr/ko/store-introduction (Haeundae)
function teaHouse(W, w, first, da, db, near, can) {
  const frame = rgb('#dfd9d0'), metal = rgb('#272a2e'), pane = rgb('#48515a');
  const part = (a, b, y, t, d, c, s = S.steel) => {
    W.box(first ? a : w - b, first ? b : w - a, y, t, 0, d, c, s, 'b');
  };
  part(0, .30, FOOT, 7.36, .055, frame, S.stone);
  part(.30, w, 6.96, 7.36, .12, frame, S.stone);
  // Spandrel behind the truss. Above and below it the lit shop and
  // reflections of the game's window material remain visible.
  part(.30, w, 2.47, 4.19, .022, pane, S.glass);
  for (let i = 0; i < 3; i++) {
    const u = .30 + i * (w - .30) / 2.5;
    part(u, u + .035, 2.43, 6.96, .05, metal);
  }
  for (const y of [2.46, 3.07, 3.43, 6.05]) part(.30, w, y, y + .045, .05, metal);
  part(w - .026, w, FOOT, 2.46, .085, metal);
  for (const a of [da - .028, db]) W.box(a, a + .028, FOOT, 2.46, 0, .09, metal, S.steel);
  const l = da < w / 2 ? db + .12 : .35, r = da < w / 2 ? w - .13 : da - .12;
  if (r - l < .72 || !can((l + r) / 2, .5)) return;
  for (let i = 0; i < 2; i++) {
    const a = l + i * (r - l) / 2, b = a + (r - l) / 2 - .045, h = i === +first ? .31 : .41;
    W.box(a, b, -.22, h, .04, .46, frame, S.tile);
    if (near) {
      for (let u = a + .04; u < b - .02; u += .063) W.box(u, u + .014, 0, h, .46, .47, metal, S.paint, 'lrtb');
      for (let y = .05; y < h; y += .065) W.box(a, b, y, y + .012, .47, .475, metal, S.paint, 'lrtb');
    }
    for (let j = 0; j < 3; j++) W.bush(a + (b - a) * (j + .5) / 3, h + .14, .26,
      Math.min(.19, (b - a) * .22), .22 + .09 * ((j + i + +first) % 3), .16, LEAF[(i + j) % 4], near ? 10 : 4, .085);
  }
}

export const FITTINGS = ['atriumLeft', 'atriumRight', 'stoneGate', 'dome', 'cornerSkewers', 'skewers', 'tea', 'clerestory', 'brickArch', 'fringe', 'louvres', 'tiles', 'float', 'menuStrip', 'tubes', 'steel', 'timber'];
// Juk-dong. Keep the brick bond continuous through the curved recess.
function brickArch(W, l, r, plaster, brick, near) {
  const mid = (l + r) / 2, radius = Math.min(.9, (r - l) * .4), steps = near ? 16 : 8;
  W.box(l, mid - radius, FOOT, 2.42, .03, .1, plaster, S.paint, 'blt');
  W.box(mid + radius, r, FOOT, 2.42, .03, .1, plaster, S.paint, 'brt');
  const edge = i => [mid - radius * Math.cos(i * Math.PI / steps), 1.36 + radius * Math.sin(i * Math.PI / steps)];
  const panel = (pts, depth, colour, material) => W.quad(pts.map(([x, y]) => [x, y, depth]), [0, 0, 1], colour, material, pts);
  for (let i = 0; i < steps; i++) {
    const a = edge(i), b = edge(i + 1), dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy);
    panel([[a[0], FOOT], [b[0], FOOT], b, a], .03, brick, S.brick);
    panel([a, b, [b[0], 2.42], [a[0], 2.42]], .1, plaster, S.paint);
    W.quad([[...a, .03], [...b, .03], [...b, .1], [...a, .1]], [dy / length, -dx / length, 0], plaster, S.paint,
      [[0, 0], [length, 0], [length, .07], [0, .07]]);
  }
}

// Chunhaeru's bamboo blinds stop inside the frame. Leave gaps for the room
// behind them and let the standard metal shutter take over after closing.
function blinds(W, l, r, sill, colour, near) {
  const rows = near ? 28 : 12, bottom = sill + .18, pitch = (2.33 - bottom) / rows;
  for (let i = 0; i < rows; i++) {
    const y = bottom + pitch * i;
    W.box(l + .05, r - .05, y, y + pitch * .64, .028, .049, colour, S.wood, 'btlr');
  }
  if (near) for (const fraction of [.18, .82]) {
    const x = l + (r - l) * fraction;
    W.box(x - .009, x + .009, bottom, 2.33, .05, .056, mul(colour, .45), S.cloth, 'btlr');
  }
}

function fittings(W, k, l, r, near, can, open) {
  const w = r - l, x = (l + r) / 2, face = rgb(k.hc || k.c), trim = rgb(k.trim);
  const plate = (a, b, y, z, d, c, s = S.paint) => W.box(a, b, y, z, d - .032, d, c, s, 'bt');
  const count = Math.min(12, Math.ceil(w / .34));
  if (k.fit === 'stoneGate') {
    const stone = rgb('#b6ad9e'), d = Math.min(.23, w * .2);
    for (const u of [l, r - d]) {
      W.box(u, u + d, FOOT, 2.84, .02, .22, stone, S.stone);
      W.box(u - .015, u + d + .015, 2.51, 2.73, .22, .26, stone, S.stone);
    }
    W.box(l, r, 2.73, 3.06, .06, .25, stone, S.stone);
    plate(l + d, r - d, 2.51, 2.73, .155, rgb('#6e4e34'), S.wood);
  } else if (k.fit === 'dome' && can(x, .60)) {
    // Curved valance, swept out from the window in narrow fabric panels.
    const arc = (j, d) => {
      const t = Math.PI * j / 12;
      return [x - .48 * w * Math.cos(t), 2.36 + .59 * Math.sin(t), d];
    };
    for (let i = 0; i < 12; i++) {
      const t = Math.PI * (i + .5) / 12;
      W.quad([arc(i, .59), arc(i + 1, .59), arc(i + 1, .04), arc(i, .04)],
        [-Math.cos(t), Math.sin(t), 0], face, S.cloth, [[0,0],[.2,0],[.2,.55],[0,.55]], true);
      const a = arc(i, .59), b = arc(i + 1, .59);
      W.quad([[a[0],2.30,.59],[b[0],2.30,.59],b,a], [0,0,1], face, S.cloth, [[0,0],[.2,0],[.2,.5],[0,.5]]);
    }
  } else if ((k.fit === 'skewers' || k.fit === 'cornerSkewers') && w > .69 && can(x, .58)) {
    // The three different food sculptures outside Goraesa. Alternate folds around the bamboo.
    const tall = k.fit === 'cornerSkewers';
    const gap = Math.min(tall ? .62 : .45, w * .31), a = gap * .41;
    W.box(x - gap * 1.5, x + gap * 1.5, -.2, .22, .04, .56, trim, S.stone);
    for (let i = -1; i <= 1; i++) {
      const u = x + i * gap, h = tall ? 7.72 - Math.abs(i) * .88 : 2.98 - Math.abs(i) * .35;
      W.cyl(u, .325, .2, h, .022, .024, 6, rgb('#bc9056'), S.wood);
      const n = i < 0 ? 3 : i ? 5 : 8, step = (h - (tall ? 4.6 : .8)) / n;
      for (let j = 0; j < n; j++) {
        const y = (tall ? 4.24 : .46) + j * step;
        if (i === 0) {
          const dx = a * (j % 2 ? .14 : -.14);
          W.block(u - .83 * a + dx, u + .83 * a + dx, y, y + step, .19, .46, rgb(j % 2 ? '#dea04c' : '#f2c776'));
        } else {
          const c = rgb(i < 0 ? '#ba5d29' : '#e7b472'), sides = near ? 8 : 6;
          W.cyl(u, .325, y, y + step * .76, a * .82, a, sides, c);
          W.cyl(u, .325, y + step * .76, y + step * .98, a, a * .63, sides, c);
        }
      }
    }
  } else if (k.fit === 'tea' || k.fit === 'clerestory') {
    plate(l, r, 2.45, 3, .116, trim);
    for (let i = 0; i < 3; i++) {
      const u = l + w * i / 3;
      plate(u + .028, u + w / 3 - .028, 2.49, 2.96, .135, rgb('#748583'), S.glass);
    }
    if (k.fit === 'tea' && w > .65 && can(x, .46)) {
      W.box(l + .06, r - .06, -.18, .38, .02, .43, rgb('#e3dfd2'), S.stone);
      for (let i = 0; i < Math.min(count, 5); i++) {
        const u = l + .12 + (w - .24) * (i + .5) / Math.min(count, 5);
        W.bush(u, .52, .23, .16, .25 + .06 * (i % 2), .15, LEAF[i % 4], near ? 9 : 3, .085);
      }
    }
  } else if (k.fit === 'brickArch') {
    // Segmental arch of wedge-shaped bricks above the lintel.
    for (let i = 0; i < 11; i++) {
      const p = i / 11, q = (i + .96) / 11;
      const at = (t, h) => [l + w * t, 2.47 + 1.38 * t * (1 - t) + h, .137];
      W.quad([at(p, 0), at(q, 0), at(q, .17), at(p, .17)], [0, 0, 1], i === 5 ? face : trim, S.paint, [[0,0],[1,0],[1,1],[0,1]]);
    }
  } else if (k.fit === 'float') {
    const d = .256;
    for (const u of [l + .14, r - .14]) {
      W.box(u - .009, u + .009, 2.24, 2.95, .096, d, trim, S.steel);
      W.cyl(u, d, 2.24, 2.45, .046, .125, 8, face);
      W.cyl(u, d, 2.45, 2.51, .125, .125, 8, rgb('#fff3da'));
      W.cyl(u, d, 2.51, 2.7, .125, .046, 8, face);
    }
  } else if (k.fit === 'tubes' || k.fit === 'steel') {
    for (const y of [2.49, 2.91]) {
      W.box(l, r, y, y + .065, .09, .21, trim, S.steel);
      if (k.fit === 'tubes') plate(l + .035, r - .035, y + .013, y + .046, .228, face, S.lamp);
    }
    if (near) for (const u of [l + .08, r - .08]) plate(u - .02, u + .02, 2.43, 3.03, .236, trim, S.steel);
  } else if (k.fit === 'louvres' || k.fit === 'timber') {
    for (let i = 0; i < 4; i++) W.box(l, r, 2.47 + i * .14, 2.55 + i * .14, .09, .18, trim, k.fit === 'timber' ? S.wood : S.steel, 'lt');
  } else if (open && k.fit === 'menuStrip') {
    for (let i = 0; i < count; i++) {
      const u = l + w * (i + .5) / count, a = w * .45 / count;
      plate(u - a, u + a, 2.45, 2.96, .145, i % 3 ? rgb('#ecdfbf') : face);
      if (near) plate(u - .027, u + .027, 2.54, 2.89, .16, trim, S.print);
    }
  } else if (k.fit === 'tiles' || k.fit === 'fringe') {
    for (let i = 0; i < count; i++) {
      const u = l + i * w / count, y = k.fit === 'tiles' ? 2.53 : 2.25 + .042 * (i % 2);
      plate(u, u + w / count - .013, y, 2.96, .174, i % 2 ? face : trim, k.fit === 'tiles' ? S.tile : S.cloth);
    }
  }
}
