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
  let f = null, closed = false, shade = 1, seed = 0, foot = null;
  const vert = (a, y, d, na, ny, nd, c, u, v, s) => {
    const { x, z, rx, rz, nx, nz } = f;
    if (closed && (s === S.lamp || s === S.glass)) s = S.paint;
    P.push(x + rx * a + nx * d, foot === null ? f.y + y * f.ky : foot + y, z + rz * a + nz * d); N.push(rx * na + nx * nd, ny, rz * na + nz * nd); C.push(c[0], c[1], c[2]); U.push(u, v); F.push(s, seed, shade);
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
  return { P, N, C, U, F, I, quad, box, block, slope, cyl, bulb, bush, put(frame, s = 0) { f = frame; seed = s; shade = 1; foot = null; },
    // things on the pavement stand on the ground there, not at the foot of the wall
    stand(a, d) { foot = a === null ? null : f.ground ? f.ground(f.x + f.rx * a + f.nx * d, f.z + f.rz * a + f.nz * d) : f.y; }, set closed(v) { closed = v; }, set shade(v) { shade = v; }, get triangles() { return I.length / 3; } };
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
export const WINDOWS = ['grid', 'big', 'fold', 'dark', 'counter', 'solid', 'none', 'lowfold', 'slats', 'showcase', 'sash', 'bowls', 'florist', 'gallery', 'lobby', 'rods', 'tyres'], HOODS = ['shingle', 'metal', 'cloth', 'stripes', 'flat', 'tarp'], OUT = ['stools', 'chairs', 'basins', 'gas', 'briquettes', 'drum', 'bench', 'pots', 'planter', 'board', 'banner', 'crates', 'step', 'deck', 'menu', 'tub'], LAMPS = ['goose', 'bulbs', 'lanterns', 'globes', 'strip'];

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
export function front(W, o, w, bay, lv = 2, can = () => true, open = true) {
  W.closed = !open;
  const k = { ...KINDS[o.k], ...o }, wall = S[k.wall] ?? 0, c = rgb(k.c), trim = rgb(k.trim), [da, db] = doorOf(w, bay), left = da < w / 2, e = .19;
  if (k.win === 'lowfold') return lowFoldingFront(W, k, w, da, db, lv, can, open);
  const near = lv > 1, x0 = left ? db + .05 : e, x1 = left ? w - e : da - .05, seed = o.s || 0, H = 3.06, hood = k.hood && k.hood !== 'none' ? k.hood : null, dep = .11;
  let deep = hood ? k.deep || .9 : 0;
  while (deep > .4 && !can(w / 2, deep)) deep -= .2;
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
    if (win === 'solid') {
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
        if (win === 'sash') papers(W, sashes(k, w, bay), sill, trim, near, open, seed);
        if (win === 'slats') screen(W, x0, x1, sill, da, db, c, trim, near, open);
        if (win === 'bowls') bowlsWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'florist') floristWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'tyres') tyresWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'rods') rodsWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'lobby') lobbyWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'gallery') galleryWindow(W, x0, x1, sill, trim, near, open, seed);
        if (win === 'showcase') servingCase(W, x0, x1, sill, trim, near, open, can);
        if (win === 'counter') { W.box(x0 - .02, x1 + .02, sill + .02, sill + .08, 0, .38, rgb('#b8a37c'), S.wood); }
      }
    }
  }
  // Canopy: below the sign, so the sign stays readable.
  if (hood === 'tarp') tarp(W, w, deep, rgb(k.hc || '#3d6a50'), near, seed);
  else if (hood) {
    const hc = rgb(k.hc || '#444444'), a0 = .04, a1 = w - .04, y0 = 3.1, drop = hood === 'flat' ? 0 : hood === 'metal' ? .22 : hood === 'shingle' ? .38 : .52, y1 = y0 - drop * deep;
    W.shade = 1;
    if (hood === 'flat') W.box(a0, a1, y0 - .1, y0, 0, deep, hc, S.paint);
    else W.slope(a0, a1, y0, .1, y1, deep, hood === 'cloth' || hood === 'stripes' ? .02 : .06, hc, hood === 'metal' ? S.corrugated : hood === 'shingle' ? S.shingle : hood === 'cloth' ? S.cloth : S.stripes, hood === 'shingle' ? rgb('#5a3d26') : hc);
    if (hood === 'cloth' || hood === 'stripes') W.quad([[a0, y1 - .22, deep], [a1, y1 - .22, deep], [a1, y1, deep], [a0, y1, deep]], [0, 0, 1], hc, hood === 'cloth' ? S.cloth : S.stripes, [[a0, 9], [a1, 9], [a1, 8.8], [a0, 8.8]], near);
    else if (near && hood !== 'flat') for (const a of [a0 + .25, a1 - .25]) W.box(a - .025, a + .025, y1 - .16, y1 - .06, .1, deep - .08, rgb('#2f2620'), S.wood, 't');
    // Keep the diagonal supports below the board, even on narrow shop fronts.
    if (near && hood === 'flat' && deep > .2) for (const a of [a0 + .3, a1 - .3]) W.slope(a - .012, a + .012, y0 - .49, .10, y0 - .096, deep - .075, .024, hc, 0);
  }
  if (lv < 1) return;
  // Lamps.
  const lampD = hood ? Math.min(deep - .1, .75) : .3, ly = hood ? 2.62 : 2.9, L = k.lamp;
  W.shade = 1;
  if (L === 'goose' && near) for (const a of [w * .25, w * .75]) {
    const h = hood ? 2.82 : 3.01;
    W.slope(a - .014, a + .014, h - .082, .075, h, .32, .028, BLACK, S.steel);
    W.box(a - .014, a + .014, h - .028, h, .32, .434, BLACK, S.steel, 'l');
    W.cyl(a, .42, h - .17, h - .022, .1, .03, 8, BLACK, 0, false);
    W.bulb(a, h - .17, .42, .045, WARM);
  }
  if (L === 'bulbs') { const n = Math.round(w / .55); for (let i = 0; i < n; i++) { const a = w * (i + .5) / n; if (near) W.box(a - .004, a + .004, ly, ly + .28, lampD, lampD + .008, BLACK, 0, 'btlr'); W.bulb(a, ly - .03, lampD, .05, WARM); } }
  if (L === 'lanterns') { const col = rgb(k.lc || '#e8512f'), n = Math.max(2, Math.round(w / 1.3)); for (let i = 0; i < n; i++) { const a = w * (i + .5) / n; W.cyl(a, lampD, ly - .27, ly, .1, .1, 6, col, S.lamp, false); if (near) { W.cyl(a, lampD, ly, ly + .035, .07, .07, 6, BLACK); W.cyl(a, lampD, ly - .3, ly - .27, .07, .07, 6, BLACK); } } }
  if (L === 'globes') for (const a of [.123, w - .123]) { W.box(a - .02, a + .02, 2.16, 2.2, .1, .26, BLACK, 0); W.bulb(a, 2.3, .24, .11, WARM); }
  if (L === 'strip') W.box(x0, x1, 2.44, 2.48, .1, .14, WARM, S.lamp, 'lrt');
  // Things on the pavement, from the end post towards the door. They never stand before the door.
  const far = left ? w - .12 : .12, sgn = left ? -1 : 1, room = (left ? w - .1 : da - .1) - (left ? db + .15 : .1);
  let at = 0;
  const place = (len, d) => { if (at + len > room) return null; const a = far + sgn * (at + len / 2); if (!can(a - len / 2, d) || !can(a + len / 2, d)) return null; at += len + .08; W.stand(a, d * .6); return a; };
  const list = [k.out, ...(k.more ? [k.more] : [])].flat().filter(Boolean);
  if (list.includes('deck') && can(w / 2, 1.1)) W.box(Math.min(x0, x1) - .1, Math.max(x0, x1) + .1, -.3, .1, 0, 1.05, rgb('#7c5a3a'), S.planks);
  if (list.includes('step')) W.box(0, w, -.3, .06, 0, .34, k.wall === 'paint' ? mul(c, .9) : rgb('#8f8c86'), k.wall === 'paint' ? 0 : S.stone);
  for (const [i, t] of list.entries()) {
    if (!open && (t === 'board' || t === 'menu' || t === 'banner' || t === 'crates' || t === 'drum' || t === 'basins')) continue;
    const h = q => rnd(seed + i * 17.7, q);
    if (t === 'bench') { const a = place(1.25, .5); if (a === null) continue; const b = rgb(h(1) < .5 ? '#9a6b3c' : '#5a3c24'); W.block(a - .6, a + .6, .38, .43, .16, .48, b, S.wood); for (const q of [-.5, .5]) W.block(a + q - .03, a + q + .03, 0, .38, .2, .44, mul(b, .7), S.wood); }
    if (t === 'pots') for (let j = 0, m = 1 + (h(2) < .7) + (h(3) < .35); j < m; j++) {
      const r = .13 + .07 * h(10 + j), a = place(r * 2 + .12, .5); if (a === null) break; const y = .2 + .22 * h(20 + j), col = POT[Math.floor(h(30 + j) * POT.length)], d = .3 + .06 * h(5 + j), g = LEAF[Math.floor(h(40 + j) * 4)], tall = .22 + .4 * h(50 + j);
      W.cyl(a, d, 0, y, r * .75, r, near ? 8 : 5, col, S.paint, false); if (near) W.cyl(a, d, y - .04, y - .03, r * .95, r * .95, 8, rgb('#2c211a')); W.bush(a, y + tall * .8, d, r * 1.25, tall, r * 1.2, g, near ? 13 : 5, near ? .12 : .2);
    }
    if (t === 'planter') { const len = Math.min(1.6, room - at - .05); if (len < .7) continue; const a = place(len, .45); if (a === null) continue; const col = k.pc ? rgb(k.pc) : h(1) < .5 ? BLACK : rgb('#6b4a2e'); W.block(a - len / 2, a + len / 2, 0, .46, .12, .45, col, S.planks); for (let j = 0, m = Math.round(len / .4); j < m; j++) W.bush(a - len / 2 + len * (j + .5) / m, .62, .28, .24, .2 + .1 * h(6 + j), .18, LEAF[Math.floor(h(7) * 4)], near ? 9 : 4, near ? .12 : .2); }
    if (t === 'tub') { const a = place(.75, .7); if (a === null) continue; W.cyl(a, .42, 0, .42, .24, .3, near ? 10 : 6, POT[Math.floor(h(1) * 5)], 0, false); W.cyl(a, .42, .42, .75, .03, .025, 4, rgb('#5a4632'), 0, false); W.bush(a, 1.15, .42, .36, .5, .32, LEAF[Math.floor(h(2) * 4)], near ? 26 : 8, near ? .15 : .28); }
    if (t === 'board') { const a = place(.62, 1); if (a === null) continue; const col = h(1) < .6 ? BLACK : rgb('#7a5534'); for (const q of [-1, 1]) W.quad([[a - .27 * q, 0, .62 + q * .2], [a + .27 * q, 0, .62 + q * .2], [a + .27 * q, .95, .62 + q * .03], [a - .27 * q, .95, .62 + q * .03]], [0, .2 * q, .98 * q], col, 0, [[0, 0], [1, 0], [1, 1], [0, 1]], true); W.quad([[a - .22, .12, .81], [a + .22, .12, .81], [a + .22, .88, .665], [a - .22, .88, .665]], [0, .19, .98], rgb(h(2) < .5 ? '#22312a' : '#efe9da'), S.print, [[0, 0], [1, 0], [1, 1], [0, 1]]); }
    if (t === 'banner') { const a = place(.7, .8); if (a === null) continue; const col = rgb(k.bc || ['#c22f4f', '#2f7a55', '#e4b23a', '#f2efe8'][Math.floor(h(1) * 4)]); W.quad([[a - .3, .12, .45], [a + .3, .12, .45], [a + .3, 1.85, .4], [a - .3, 1.85, .4]], [0, 0, 1], col, S.print, [[0, 0], [1, 0], [1, 2.6], [0, 2.6]], true); W.block(a - .3, a + .3, 0, .07, .3, .6, BLACK); W.box(a - .012, a + .012, .07, 1.9, .38, .4, rgb('#8b8d8f'), 15, 'bt'); }
    if (t === 'crates') { const a = place(.5, .5); if (a === null) continue; const m = 1 + Math.floor(h(1) * 3); for (let j = 0; j < m; j++) W.block(a - .21, a + .21, j * .27, j * .27 + .255, .14, .46, rgb(['#1f6b45', '#b3392c', '#d4a127', '#2f5f9a'][Math.floor(h(2 + (j >> 1)) * 4)]), S.corrugated); }
    if (OLD[t]) OLD[t](W, place, h, near);
    if (t === 'menu') { W.stand(null); const a = left ? w - e / 2 - .28 : e / 2 + .28; W.box(a - .3, a + .3, 1.15, 1.95, dep, dep + .03, BLACK); W.box(a - .26, a + .26, 1.19, 1.91, dep, dep + .034, rgb('#f1ead9'), S.print, 'btlr'); }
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
  stools(W, place, h, near) { const a = place(.42, .5); if (a === null) return; const c = PLASTIC[Math.floor(h(1) * 4)], n = 2 + Math.floor(h(2) * 4); for (let j = 0; j < n; j++) stool(W, a + (h(j + 3) - .5) * .02, .32, j * .075, c, near && !j || near && j === n - 1); },
  chairs(W, place, h, near) {
    const a = place(.56, .6); if (a === null) return; const c = h(1) < .55 ? rgb('#2f62a8') : rgb('#c9c6ba'), n = 3 + Math.floor(h(2) * 3);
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
  frame(.002, w - .002, 4.082, 4.174, .121, light, '');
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

// Cheonghak market and Taejong-ro. Window displays do not change the doorway.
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
