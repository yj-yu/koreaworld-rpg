// Shapes of the Bukchon city hanok: tiled roofs, street and courtyard walls, tiled boundary walls and gates.
// World metres: x east, z south, y up. A house works in its own frame (u, v), turned by `a` about (x, z).
// Two pictures: bukchon-atlas.jpg (scripts/bukchon/atlas.py) and the shared roof tile palace-giwa.jpg.
// Every size here is an estimate from the usual proportions of 1930s city hanok, not a survey.

/** Rows of bukchon-atlas.jpg in pixels, the same as ROWS in atlas.py. Drawn 1024 px wide = 4 m, stored at half that width. */
const ROWS = { street: [0, 112], sago: [112, 176], brick: [176, 232], doors: [232, 336], shop: [336, 408], raft: [408, 436], tile: [436, 456], gate: [456, 512], plank: [456, 512], white: [470, 498],
  // Lower half of namsangol-atlas.jpg (scripts/bukchon/atlas-namsangol.py): only for areas with `atlas` in their file
  rubble: [512, 620], dan: [620, 660], danraft: [660, 688], rail: [688, 740], grid: [740, 780], board: [780, 820], needle: [820, 880], sand: [880, 964], sign: [964, 1000] };
const AW = 1024, SPAN = 4;
let AH = 512;
/** Height of the picture in rows. A place with a picture of its own (Jeonju) keeps these rows on top and adds below. */
export const pictureRows = n => { AH = n; };
export const lin = h => [h >> 16 & 255, h >> 8 & 255, h & 255].map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
export const COL = { white: 0xffffff, wood: 0x7a5b40, woodDark: 0x553d2a, tile: 0xaeb2b7, ridge: 0x484c51, ridgeCap: 0x3d4146, stone: 0xb3aea3, step: 0xa39d92, mortar: 0xd9d3c6 };

/** Triangle store: `s` standard, `d` fine parts drawn close up, left out while `bare` is set or `unseen(point, underside)` says so. `close`: raised parts are left out as early as undersides. Vertices are shared inside one grid only. */
export class Mesh {
  constructor() { this.parts = { atlas: { s: this.#new(), d: this.#new() }, giwa: { s: this.#new(), d: this.#new() } }; this.fine = this.bare = this.close = false; this.unseen = null; }
  #new() { return { pos: [], nor: [], uv: [], idx: [] }; }
  part(kind) { return this.parts[kind][this.fine ? 'd' : 's']; }
  /** Whether a whole raised part may be left out: with `close` set it only shows next to a lane. */
  away(p) { return this.fine && this.close && !!this.unseen?.(p, true); }
  /** Convex face with one normal. Plain faces take `hex` from the swatches, pictures keep their own colours. `hint` is a direction the face must look to. */
  face(kind, P, uv, hex, hint) {
    if (this.fine && (this.bare || this.unseen?.(P[0], hint[1] < 0))) return;
    const k = this.part(kind), n0 = k.pos.length / 3, [a, b, c] = P, d = P[3] ?? P[2];
    let n = cross(sub(c, a), sub(d === c ? b : d, d === c ? a : b)); if (d === c) n = cross(sub(b, a), sub(c, a));
    const l = Math.hypot(...n); if (l < 1e-7) return;
    n = n.map(v => v / l);
    const flip = n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0; if (flip) n = n.map(v => -v);
    // Winding must follow the normal: materials are single sided.
    const w = cross(sub(b, a), sub(c, a)), ccw = w[0] * n[0] + w[1] * n[1] + w[2] * n[2] > 0;
    P.forEach((p, i) => { k.pos.push(...p); k.nor.push(...n); k.uv.push(...(uv[i] === PLAIN ? swatch(hex) : uv[i])); });
    for (let i = 1; i + 1 < P.length; i++) k.idx.push(...(ccw ? [n0, n0 + i, n0 + i + 1] : [n0, n0 + i + 1, n0 + i]));
  }
  /** Smooth grid of points rows[j][i] looking up. */
  grid(kind, rows, uvs) {
    if (this.fine && this.bare) return;
    const k = this.part(kind), n0 = k.pos.length / 3, m = rows[0].length, N = rows.map(r => r.map(() => [0, 0, 0])), T = [];
    for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i + 1 < m; i++) for (const t of [[j, i, j, i + 1, j + 1, i + 1], [j, i, j + 1, i + 1, j + 1, i]]) {
      const [A, B, D] = [0, 2, 4].map(q => rows[t[q]][t[q + 1]]); let n = cross(sub(B, A), sub(D, A)); if (Math.hypot(...n) < 1e-6) continue;
      const up = n[1] < 0; if (up) n = n.map(v => -v);
      for (let q = 0; q < 6; q += 2) N[t[q]][t[q + 1]].forEach((_, c, z) => { z[c] += n[c]; });
      const q = [0, 2, 4].map(q => n0 + t[q] * m + t[q + 1]); T.push(up ? [q[0], q[2], q[1]] : q);
    }
    rows.forEach((r, j) => r.forEach((p, i) => { const n = N[j][i], l = Math.hypot(...n) || 1; k.pos.push(...p); k.nor.push(...(n[1] || n[0] || n[2] ? n.map(v => v / l) : [0, 1, 0])); k.uv.push(...uvs[j][i]); }));
    for (const t of T) k.idx.push(...t);
  }
  count() { const o = {}; for (const [k, v] of Object.entries(this.parts)) o[k] = [v.s.idx.length / 3, v.d.idx.length / 3, (v.s.pos.length + v.d.pos.length) / 3]; return o; }
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Atlas place: m metres along the row, f 0 at the foot and 1 at the top of the row. */
export const at = (row, m, f) => { const [a, b] = ROWS[row]; return [m / SPAN, (b - 1.5 - f * (b - a - 3)) / AH]; };
export const PLAIN = [992 / AW, 484 / 512];
/** Plain colours, 16 px swatches at the right end of the last row. Colours live in the picture, so the corners carry none (4 bytes each).
 *  A new colour goes at the end, here and in SWATCHES in atlas.py. */
const SWATCHES = [0x7a5b40, 0x553d2a, 0x484c51, 0x3d4146, 0xa39d92, 0xd9d3c6, 0xddd5c4, 0xe4ddcd, 0x8f897e, 0xffffff, 0xb3aea3, 0x6e3c2f];
/** Plain colours of namsangol-atlas.jpg, 64 px swatches in its last row. */
const MORE = [0x7d2f24, 0x2f6b56, 0x7fae93, 0xc6c1b5, 0x54321f, 0x38241b, 0xcdb694, 0xb59a63, 0x5d4a3c, 0x2b2a28, 0xb8292b, 0x27479b, 0x8d8a83, 0xe9e4d6, 0x9c4a2e, 0x6d6a64];
function swatch(hex) {
  const n = MORE.indexOf(hex); if (n >= 0) return [(n * 64 + 32) / AW, 1012 / AH];
  const i = SWATCHES.indexOf(hex); if (i < 0) throw Error(`colour ${hex.toString(16)} has no swatch`);
  return [(968 + i % 4 * 16) / AW, (472 + (i >> 2) * 16) / AH];
}

export class Frame {
  constructor(x, z, a) { Object.assign(this, { x, z, a, c: Math.cos(a), s: Math.sin(a) }); }
  p(u, y, v) { return [this.x + u * this.c - v * this.s, y, this.z + u * this.s + v * this.c]; }
  d(u, v) { return [u * this.c - v * this.s, 0, u * this.s + v * this.c]; }
  local(x, z) { const p = x - this.x, q = z - this.z; return [p * this.c + q * this.s, -p * this.s + q * this.c]; }
}

/** Upright rectangle from (u0, v0) to (u1, v1), looking to the side `out` ([du, dv]). m0: metres already used along the row. */
export function wall(M, F, [u0, v0], [u1, v1], y0, y1, out, row, { hex = COL.white, m0 = 0, f0 = 0, f1 = 1, scale = 1 } = {}) {
  const L0 = Math.hypot(u1 - u0, v1 - v0) * scale, L = row === 'plank' ? Math.min(L0, 1.7) : L0, plain = row === 'plain';
  const q = (m, f) => plain ? PLAIN : at(row, m0 + m, f);
  M.face('atlas', [F.p(u0, y0, v0), F.p(u1, y0, v1), F.p(u1, y1, v1), F.p(u0, y1, v0)], [q(0, f0), q(L, f0), q(L, f1), q(0, f1)], hex, F.d(...out));
}
/** Box; `skip` names faces to leave out (l r f b t). Colours are plain unless a row is given. */
export function box(M, F, u0, u1, v0, v1, y0, y1, hex, { skip = '', top = hex, row = 'plain', bottom = false } = {}) {
  if (!skip.includes('f')) wall(M, F, [u0, v1], [u1, v1], y0, y1, [0, 1], row, { hex });
  if (!skip.includes('b')) wall(M, F, [u0, v0], [u1, v0], y0, y1, [0, -1], row, { hex });
  if (!skip.includes('r')) wall(M, F, [u1, v0], [u1, v1], y0, y1, [1, 0], row, { hex });
  if (!skip.includes('l')) wall(M, F, [u0, v0], [u0, v1], y0, y1, [-1, 0], row, { hex });
  if (!skip.includes('t')) M.face('atlas', [F.p(u0, y1, v0), F.p(u1, y1, v0), F.p(u1, y1, v1), F.p(u0, y1, v1)], [PLAIN, PLAIN, PLAIN, PLAIN], top, [0, 1, 0]);
  if (bottom) M.face('atlas', [F.p(u0, y0, v0), F.p(u1, y0, v0), F.p(u1, y0, v1), F.p(u0, y0, v1)], [PLAIN, PLAIN, PLAIN, PLAIN], hex, [0, -1, 0]);
}

/** Ridge of stacked tiles along points that lie on the roof. The sides reach below the points, so no gap shows on a curved roof.
 *  flat: true gives it a level top (the main ridge), otherwise the two sides meet. */
function ridge(M, F, pts, w, h, sink, { hex = COL.ridge, ends = [true, true], flat = false } = {}) {
  const n = pts.length, top = flat ? .8 : 0, R = pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], du = b[0] - a[0], dv = b[2] - a[2], l = Math.hypot(du, dv) || 1, nu = -dv / l * w / 2, nv = du / l * w / 2;
    const q = [[p[0] + nu * 1.25, p[1] - sink, p[2] + nv * 1.25], [p[0] + nu * top, p[1] + h, p[2] + nv * top], [p[0] - nu * top, p[1] + h, p[2] - nv * top], [p[0] - nu * 1.25, p[1] - sink, p[2] - nv * 1.25]].map(v => F.p(...v));
    return { n: [nu, nv], q: flat ? q : [q[0], q[1], q[1], q[3]] };
  }), U = [PLAIN, PLAIN, PLAIN, PLAIN];
  for (let i = 0; i + 1 < n; i++) {
    const A = R[i], B = R[i + 1];
    M.face('atlas', [A.q[0], B.q[0], B.q[1], A.q[1]], U, hex, F.d(...A.n));
    if (flat) M.face('atlas', [A.q[1], B.q[1], B.q[2], A.q[2]], U, COL.ridgeCap, [0, 1, 0]);
    M.face('atlas', [A.q[2], B.q[2], B.q[3], A.q[3]], U, hex, F.d(-A.n[0], -A.n[1]));
  }
  for (const [e, i, j] of [[0, 0, 1], [1, n - 1, n - 2]]) if (ends[e]) M.face('atlas', flat ? R[i].q : [R[i].q[0], R[i].q[1], R[i].q[3]], U, COL.ridgeCap, F.d(pts[i][0] - pts[j][0], pts[i][2] - pts[j][2]));
}

const G = t => .74 * t + .26 * t * t;                 // roof line: flatter at the eaves
const TILE = 1.35;                                      // metres of roof in one repeat of the tile picture
/**
 * Tiled roof over an eave rectangle U0..U1, V0..V1 with the ridge along u.
 * ends: [left, right], each 'hip' (hipped gable, paljak), 'gable' (matbae) or 'join' (runs into another roof, `cut` = where its eaves stop).
 * y: eave height, rise: ridge above the eaves, wallIn: eaves to wall, for the underside. foot: wall top below the eaves, where a gable starts.
 * lite: a small roof over a gate.
 */
export function roof(M, F, { U0, U1, V0, V1, y, rise, ends = ['gable', 'gable'], cut = [null, null], wallIn = .7, lift = .26, thick = .17, lite = false, foot = .2, raft = 'raft', gable = 'brick', full = false, rafters = !!full }) {
  const vc = (V0 + V1) / 2, hd = (V1 - V0) / 2, tg = .52, over = .3, W = U1 - U0;
  const hip = ends.map(e => e === 'hip'), gi = Math.min(tg * hd * .92, W / 2 - .35);
  const xg = [U0 + (hip[0] ? gi : 0), U1 - (hip[1] ? gi : 0)];        // ends of the upper roof
  const raise = (u, t) => {
    let q = 0;
    if (ends[0] !== 'join') q += Math.max(0, 1 - (u - U0) / Math.min(3.2, W / 2)) ** 2.4 * (hip[0] ? lift : lift * .4);
    if (ends[1] !== 'join') q += Math.max(0, 1 - (U1 - u) / Math.min(3.2, W / 2)) ** 2.4 * (hip[1] ? lift : lift * .4);
    return q * (1 - t) ** 2;
  };
  const Y = (u, t) => y + rise * G(t) + raise(u, t), giwa = (a, b) => [a / TILE, b / TILE], SL = Math.hypot(hd, rise);
  // `full` roofs carry real tiles and rafters, so their surface follows the curve in smaller steps
  const nu = lite ? 1 : full ? Math.max(4, Math.round(W / 1.5)) : Math.max(2, Math.min(4, Math.round(W / 4)));
  const any = hip[0] || hip[1];
  for (const sg of [1, -1]) {
    const row = (t, a, b) => Array.from({ length: nu + 1 }, (_, i) => { const u = a + (b - a) * i / nu; return [u, t]; });
    const emit = rows => M.grid('giwa', rows.map(r => r.map(([u, t]) => F.p(u, Y(u, t), vc + sg * hd * (1 - t)))), rows.map(r => r.map(([u, t]) => giwa(u, t * SL))));
    if (any) {
      const lo = [0, tg].map(t => row(t, U0 + (xg[0] - U0) * t / tg, U1 + (xg[1] - U1) * t / tg));
      emit(lo); emit([tg, 1].map(t => row(t, xg[0] - (hip[0] ? over : 0), xg[1] + (hip[1] ? over : 0))));
    } else emit((lite ? [0, 1] : [0, .45, 1]).map(t => row(t, U0, U1)));
    // Eaves: tile ends, then rafters up to the wall
    const c0 = cut[0] ?? U0, c1 = cut[1] ?? U1, ne = nu;
    for (let i = 0; i < ne; i++) {
      const a = c0 + (c1 - c0) * i / ne, b = c0 + (c1 - c0) * (i + 1) / ne, v = vc + sg * hd, w = v - sg * wallIn, ya = Y(a, 0), yb = Y(b, 0), k = rise * G(wallIn / hd) * .8;
      const ua = Math.max(U0 + (ends[0] === 'join' ? 0 : wallIn), Math.min(U1 - (ends[1] === 'join' ? 0 : wallIn), a)), ub = Math.max(U0 + (ends[0] === 'join' ? 0 : wallIn), Math.min(U1 - (ends[1] === 'join' ? 0 : wallIn), b));
      M.fine = true;
      M.face('atlas', [F.p(a, ya - thick, v), F.p(b, yb - thick, v), F.p(b, yb + .02, v), F.p(a, ya + .02, v)], full ? BARE : [at('tile', a, 0), at('tile', b, 0), at('tile', b, 1), at('tile', a, 1)], full ? COL.ridge : COL.white, F.d(0, sg));
      M.face('atlas', [F.p(a, ya - thick, v), F.p(b, yb - thick, v), F.p(hip[1] || ends[1] === 'gable' ? ub : b, y - thick + k, w), F.p(hip[0] || ends[0] === 'gable' ? ua : a, y - thick + k, w)], full ? BARE : [at(raft, a, 0), at(raft, b, 0), at(raft, ub, 1), at(raft, ua, 1)], full ? 0xddd5c4 : COL.white, [0, -1, 0]); M.fine = false;
    }
  }
  for (const [e, sg] of [[0, -1], [1, 1]]) {
    if (ends[e] === 'join') continue;
    const ue = e ? U1 : U0, ug = xg[e];
    if (hip[e]) {
      const pt = (s, t) => { const k = t / tg, u = ue + (ug - ue) * k; return F.p(u, y + rise * G(t) + lift * Math.abs(s) ** 2.4 * (1 - t) ** 2, vc + s * hd * (1 - t)); };
      const S = full ? [-1, -.8, -.55, -.2, .2, .55, .8, 1] : [-1, -.35, .35, 1], T = [0, tg];
      M.grid('giwa', T.map(t => S.map(s => pt(s, t))), T.map(t => S.map(s => giwa(s * hd * (1 - t), t * SL))));
      const wu = ue - sg * wallIn, k = rise * G(wallIn / hd) * .8;
      for (let i = 0; i + 1 < S.length; i++) {
        const [a, b] = [S[i], S[i + 1]], A = pt(a, 0), B = pt(b, 0), dn = (p, o) => [p[0], p[1] + o, p[2]], va = a * hd, vb = b * hd, ia = Math.max(-hd + wallIn, Math.min(hd - wallIn, va)), ib = Math.max(-hd + wallIn, Math.min(hd - wallIn, vb));
        M.fine = true;
        M.face('atlas', [dn(A, -thick), dn(B, -thick), dn(B, .02), dn(A, .02)], full ? BARE : [at('tile', va, 0), at('tile', vb, 0), at('tile', vb, 1), at('tile', va, 1)], full ? COL.ridge : COL.white, F.d(sg, 0));
        M.face('atlas', [dn(A, -thick), dn(B, -thick), F.p(wu, y - thick + k, vc + ib), F.p(wu, y - thick + k, vc + ia)], full ? BARE : [at(raft, va, 0), at(raft, vb, 0), at(raft, ib, 1), at(raft, ia, 1)], full ? 0xddd5c4 : COL.white, [0, -1, 0]); M.fine = false;
      }
    }
    // Gable: plaster panel set back under the verge, with a bargeboard
    const t0 = hip[e] ? tg : 0, uo = hip[e] ? ug + sg * over : ue, ui = hip[e] ? ug + sg * .02 : ue - sg * wallIn, zb = hd * (1 - t0) - (hip[e] ? 0 : wallIn), tb = 1 - zb / hd;
    const tm = (tb + 1) / 2, gy = t => y + rise * G(t) - .06, P = [[-zb / 2, tm], [-zb, tb], ...(hip[e] ? [[zb, tb]] : [[-zb, null], [zb, null], [zb, tb]]), [zb / 2, tm], [0, 1]].map(([v, t]) => F.p(ui, t == null ? y - foot : gy(t), vc + v));
    // Tile or brick pattern in the gable, plaster in the plain one
    M.face('atlas', P, P.map((_, i) => hip[e] ? at(gable, [-zb / 2, -zb, zb, zb / 2, 0][i], [.5, .05, .05, .5, .95][i]) : PLAIN), 0xe4ddcd, F.d(sg, 0));
    M.fine = true;
    if (full && !hip[e]) {
      // Timber in the plain gable: tie beam, purlin beam and king post
      const span = zb - .02, tall = rise * G((tb + 1) / 2);
      for (const [a, b, h0, h1, t] of [[-span, span, -foot + .02, .16, .13], [-span * .5, span * .5, tall * .62, tall * .62 + .15, .1], [-.09, .09, .16, tall * .62, .08], [-.08, .08, tall * .62 + .15, rise - .22, .08]]) if (h1 - h0 > .05) slab(M, F, [ui, vc + a], [ui, vc + b], y + h0, y + h1, [sg, 0], t, null, COL.wood);
    }
    for (const s of [-1, 1]) {
      const v = t => vc + s * hd * (1 - t), Q = t => Y(uo, t);
      for (const [a, b] of hip[e] || lite ? [[t0, 1]] : [[0, .5], [.5, 1]]) {
        M.face('atlas', [F.p(uo, Q(a) - .27, v(a)), F.p(uo, Q(b) - .27, v(b)), F.p(uo, Q(b) + .02, v(b)), F.p(uo, Q(a) + .02, v(a))], Array(4).fill(PLAIN), COL.woodDark, F.d(sg, 0));
        if (!hip[e]) M.face('atlas', [F.p(uo, Q(a) - .1, v(a)), F.p(uo, Q(b) - .1, v(b)), F.p(ui, Q(b) - .1, v(b)), F.p(ui, Q(a) - .1, v(a))], Array(4).fill(PLAIN), COL.wood, [0, -1, 0]);
      }
    }
    M.fine = false;
  }
  if (rafters) solidRoof(M, F, { tiles: !!full, U0, U1, V0, V1, y, rise, ends, cut, wallIn, lift, thick, hd, vc, tg, over, hip, xg, Y });
  // Ridges follow the real roof surface point by point
  const r0 = ends[0] === 'join' ? U0 : hip[0] ? xg[0] - over : U0, r1 = ends[1] === 'join' ? U1 : hip[1] ? xg[1] + over : U1, sway = u => { const k = (2 * u - r0 - r1) / (r1 - r0); return .1 * k * k; };
  const main = [0, .5, 1].map(k => { const u = r0 + (r1 - r0) * k; return [u, y + rise + (ends.includes('join') ? 0 : sway(u)), vc]; });
  ridge(M, F, ends.includes('join') || lite || W < 6 ? [main[0], main[2]] : main, lite ? .2 : .3, lite ? .14 : .26, .16, { flat: true, ends: ends.map(e => e !== 'join') });
  if (lite) return y + rise + .14;
  M.fine = true;
  for (const [e, sg] of [[0, -1], [1, 1]]) {
    if (ends[e] === 'join') continue;
    const ue = e ? U1 : U0;
    for (const s of [-1, 1]) {
      const down = (hip[e] ? [1, tg] : [1, .5, .04]).map(t => { const u = hip[e] ? xg[e] + sg * (over - .14) : ue - sg * .16; return [u, Y(u, t), vc + s * hd * (1 - t)]; });
      ridge(M, F, down, .24, .19, .1, { ends: [false, true] });
      if (hip[e]) ridge(M, F, [tg, tg * .5, .03].map(t => { const u = ue + (xg[e] - ue) * t / tg; return [u, y + rise * G(t) + lift * (1 - t) ** 2, vc + s * hd * (1 - t)]; }), .24, .2, .14, { ends: [false, true] });
    }
  }
  M.fine = false;
  return y + rise + .26;
}

/** Tiled skirt roof on one wall side below an upper storey: y is its line on the wall, `out` how far it stands off.
 *  open: whether each end turns a corner, where the next side carries on. */
export function pent(M, F, a, b, dir, y, { out = .78, fall = .4, open = [true, true] } = {}) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], e = open.map(v => v ? out : 0), thick = .13;
  const P = (k, o, h) => F.p(a[0] + d[0] * k + dir[0] * o, y + h, a[1] + d[1] * k + dir[1] * o), up = Math.hypot(out, fall);
  M.grid('giwa', [[P(0, 0, 0), P(L, 0, 0)], [P(-e[0], out, -fall), P(L + e[1], out, -fall)]], [[[0, up / TILE], [L / TILE, up / TILE]], [[-e[0] / TILE, 0], [(L + e[1]) / TILE, 0]]]);
  M.fine = true;
  M.face('atlas', [P(-e[0], out, -fall - thick), P(L + e[1], out, -fall - thick), P(L + e[1], out, -fall + .02), P(-e[0], out, -fall + .02)], [at('tile', -e[0], 0), at('tile', L + e[1], 0), at('tile', L + e[1], 1), at('tile', -e[0], 1)], COL.white, F.d(...dir));
  M.face('atlas', [P(-e[0], out, -fall - thick), P(L + e[1], out, -fall - thick), P(L, 0, -fall + .12), P(0, 0, -fall + .12)], [at('raft', -e[0], 0), at('raft', L + e[1], 0), at('raft', L, 1), at('raft', 0, 1)], COL.white, [0, -1, 0]);
  // A ridge on each turned corner, once: the side that begins there draws it
  if (open[0]) ridge(M, F, [[a[0], y + .02, a[1]], [a[0] + (dir[0] - d[0]) * out * .97, y - fall + .03, a[1] + (dir[1] - d[1]) * out * .97]], .17, .11, .1, { ends: [false, true] });
  for (const k of [0, 1]) if (!open[k]) M.face('atlas', [P(k * L, 0, 0), P(k * L, out, -fall), P(k * L, out, -fall - thick), P(k * L, 0, -fall + .12)], BARE, COL.woodDark, F.d(d[0] * (k ? 1 : -1), d[1] * (k ? 1 : -1)));
  M.fine = false;
}

const BARE = [PLAIN, PLAIN, PLAIN, PLAIN], RIB = TILE / 4, RAFTER = .4;
/** Fine parts of a `full` roof: a round cover tile on every row of the tile picture with its end disc, and round rafters below the eaves. */
function solidRoof(M, F, { tiles, U0, U1, y, rise, ends, cut, wallIn, lift, thick, hd, vc, tg, over, hip, xg, Y }) {
  const was = M.fine; M.fine = true;
  // Disc of the eaves row of the picture, 6 corners round its middle
  const disc = (c, a, up, out, r) => M.face('atlas', Array.from({ length: 6 }, (_, i) => { const w = i * Math.PI / 3, k = Math.cos(w) * r, h = Math.sin(w) * r; return [c[0] + a[0] * k, c[1] + h, c[2] + a[2] * k]; }), Array.from({ length: 6 }, (_, i) => [(32 + 14 * Math.cos(i * Math.PI / 3)) / AW, (445 - 8 * Math.sin(i * Math.PI / 3)) / AH]), COL.white, out);
  // Cover tiles: three faces over the points of one row. a: direction across the row
  const rib = (pts, a, u, foot) => {
    const w = .078, h = .062, Q = pts.map(p => [[-w, -.02], [-w * .55, h], [w * .55, h], [w, -.02]].map(([k, e]) => [p[0] + a[0] * k, p[1] + e, p[2] + a[2] * k]));
    let run = 0; const uv = (j, r) => [(u + [-.075, -.04, .04, .075][j]) / TILE, r / TILE];
    for (let i = 0; i + 1 < pts.length; i++) {
      const A = Q[i], B = Q[i + 1], l = Math.hypot(...sub(pts[i + 1], pts[i])); if (l < .12) continue;
      for (const [j, hint] of [[0, [-a[0], .6, -a[2]]], [1, [0, 1, 0]], [2, [a[0], .6, a[2]]]]) M.face('giwa', [A[j], A[j + 1], B[j + 1], B[j]], [uv(j, run), uv(j + 1, run), uv(j + 1, run + l), uv(j, run + l)], COL.white, hint);
      run += l;
    }
    if (foot) disc([pts[0][0] + foot[0] * .015, pts[0][1] - .015, pts[0][2] + foot[2] * .015], a, 0, foot, .088);
  };
  const rafter = (p, q, a, out, m) => {
    if (M.away(p)) return;
    if (!tiles) { // three corners, in the colours of the pictured rafter it stands on: an alley has hundreds in reach
      const [A, B] = [p, q].map(c => [[-.07, .02], [0, -.11], [.07, .02]].map(([k, e]) => [c[0] + a[0] * k, c[1] + e, c[2] + a[2] * k]));
      for (const [j, sg] of [[0, -1], [1, 1]]) M.face('atlas', [A[j], A[j + 1], B[j + 1], B[j]], [[j, 0], [j + 1, 0], [j + 1, 1], [j, 1]].map(([i, f]) => at('raft', m + (i - 1) * .06, f)), COL.white, [a[0] * sg, -.6, a[2] * sg]);
      return M.face('atlas', A, BARE, COL.wood, out);
    }
    const r = .055, ring = c => [[-r, .02], [-r * .6, -r * 1.5], [r * .6, -r * 1.5], [r, .02]].map(([k, e]) => [c[0] + a[0] * k, c[1] + e, c[2] + a[2] * k]), A = ring(p), B = ring(q);
    for (const [j, hint] of [[0, [-a[0], -.3, -a[2]]], [1, [0, -1, 0]], [2, [a[0], -.3, a[2]]]]) M.face('atlas', [A[j], A[j + 1], B[j + 1], B[j]], BARE, COL.wood, hint);
    M.face('atlas', A, BARE, COL.wood, out);
  };
  const k = rise * G(wallIn / hd) * .8, rows = (lo, hi, step) => { const o = []; for (let i = Math.ceil(lo / step - .5); (i + .5) * step < hi; i++) o.push((i + .5) * step); return o; };
  // Light: over every second rafter of the picture (13 in 4 m, the first .129 m in), which keeps the others
  const spots = (lo, hi) => { if (tiles) return rows(lo, hi, RAFTER); const o = []; for (let i = Math.ceil((lo - .129) * 13 / 8); .129 + i * 8 / 13 < hi; i++) o.push(.129 + i * 8 / 13); return o; };
  for (const sg of [1, -1]) {
    const P = (u, t) => F.p(u, Y(u, t), vc + sg * hd * (1 - t)), a = F.d(1, 0), out = F.d(0, sg), c0 = cut[0] ?? U0, c1 = cut[1] ?? U1;
    if (tiles) for (const u of rows(U0 + .06, U1 - .06, RIB)) {
      const top = (hip[0] && u < xg[0] ? (u - U0) / (xg[0] - U0) : hip[1] && u > xg[1] ? (U1 - u) / (U1 - xg[1]) : 1) * tg, whole = top >= tg - 1e-6;
      // Where another roof runs in, only the part above its eaves shows; the rest lies inside it
      const eaves = u > c0 && u < c1;
      const T = whole ? [0, tg, .99] : top > .08 ? [0, top * .96] : null;
      if (T) rib(T.map(t => P(u, t)), a, u, eaves && out);
      if (!whole && u > xg[0] - over && u < xg[1] + over) rib([tg, .99].map(t => P(u, t)), a, u, null);
    }
    const lo = ends[0] === 'join' ? c0 : U0 + wallIn, hi = ends[1] === 'join' ? c1 : U1 - wallIn;
    for (const u of spots(c0 + .1, c1 - .1)) { const e = P(u, 0), n = F.p(Math.max(lo, Math.min(hi, u)), y - thick + k, vc + sg * (hd - wallIn)); rafter([e[0] - out[0] * .1, e[1] - thick + .01, e[2] - out[2] * .1], n, a, out, u); }
  }
  for (const [e, sg] of [[0, -1], [1, 1]]) if (hip[e]) {
    const ue = e ? U1 : U0, a = F.d(0, 1), out = F.d(sg, 0), pt = (v, t) => { const s = Math.min(1, Math.abs(v) / (hd * (1 - t))); return F.p(ue + (xg[e] - ue) * t / tg, y + rise * G(t) + lift * s ** 2.4 * (1 - t) ** 2, vc + v); };
    if (tiles) for (const v of rows(-hd + .06, hd - .06, RIB)) { const top = Math.min(tg, (1 - Math.abs(v) / hd)); if (top > .08) rib([0, top * .97].map(t => pt(v, t)), a, v, out); }
    for (const v of spots(-hd + .1, hd - .1)) { const q = pt(v, 0), n = F.p(ue - sg * wallIn, y - thick + k, vc + Math.max(-hd + wallIn, Math.min(hd - wallIn, v))); rafter([q[0] - out[0] * .1, q[1] - thick + .01, q[2] - out[2] * .1], n, a, out, v); }
  }
  M.fine = was;
}

/** Raised parts of one bay (512 pixels, 2 m) of a wall picture: [x0, x1, y0, y1, depth in metres], pixels from the top of the row. */
const bars = (x0, x1, y0, y1, step, cross) => [...Array.from({ length: Math.floor((x1 - x0) / step) }, (_, i) => [x0 + (step >> 1) + i * step, x0 + (step >> 1) + i * step + 2, y0, y1, .022]), ...cross.map(f => [x0, x1, y0 + (y1 - y0) * f - 3, y0 + (y1 - y0) * f + 3, .03])];
const RAISED = {
  doors: [0, 1].map(odd => [[0, 512, 0, 9, .1], [0, 512, 100, 104, .12], [0, 12, 9, 104, .13], [498, 512, 9, 104, .13], ...[0, 1, 2, 3].flatMap(i => {
    const x0 = 14 + i * 122, x1 = x0 + 116, paper = (i === 0 || i === 3) === !odd;
    return [[x0, x0 + 8, 12, 100, .06], [x1 - 8, x1, 12, 100, .06], [x0 + 8, x1 - 8, 12, 18, .06], [x0 + 8, x1 - 8, 70, 77, .06], [x0 + 8, x1 - 8, 94, 100, .06],
      ...(paper ? bars(x0 + 8, x1 - 8, 18, 70, 10, [.12, .5, .88]) : [[(x0 + x1) / 2 - 2, (x0 + x1) / 2 + 2, 18, 70, .035], [x0 + 8, x1 - 8, 44, 46, .035]])];
  })]),
  street: [[[150, 162, 40, 103, .07], [350, 362, 40, 103, .07], [252, 260, 47, 92, .05], [162, 350, 40, 47, .07], [162, 350, 92, 103, .09], [20, 492, 34, 40, .08], ...bars(162, 252, 47, 92, 9, [.12, .5, .88]), ...bars(260, 350, 47, 92, 9, [.12, .5, .88])],
    [[20, 492, 60, 66, .08], [250, 262, 18, 103, .08]]].map(v => [[0, 512, 0, 16, .1], [0, 512, 103, 112, .1], [0, 20, 16, 103, .13], [492, 512, 16, 103, .13], ...v]),
};
/** The same for ordinary houses in an alley, with a quarter of the triangles: posts, one board for the two stiles where leaves meet, long rails. */
const LIGHT = {
  doors: [0, 1].map(() => [[0, 12, 9, 104, .09], [498, 512, 9, 104, .09], [14, 22, 12, 100, .04], [488, 496, 12, 100, .04], ...[1, 2, 3].map(i => [6 + i * 122, 22 + i * 122, 12, 100, .04]), [14, 496, 70, 77, .03]]),
  street: [[[150, 162, 40, 103, .06], [350, 362, 40, 103, .06], [162, 350, 40, 47, .06], [162, 350, 92, 103, .07], [252, 260, 47, 92, .04]], [[250, 262, 18, 103, .05], [20, 492, 60, 66, .05]]].map(v => [[0, 20, 16, 103, .09], [492, 512, 16, 103, .09], ...v]),
  shop: [0, 1].map(() => [[0, 9, 9, 61, .08], [247, 265, 9, 61, .06], [503, 512, 9, 61, .08]]),
};
/** Rails that run along a whole wall: [row, top, bottom, depth]. */
const LONG = { doors: [[0, 9, .07], [98, 104, .08]], street: [[0, 16, .07], [103, 112, .08]], shop: [[0, 9, .07], [63, 72, .1]] };
/** Real depth on a wall that otherwise has only its picture. The front of each part keeps its place in the picture. */
function raised(M, F, [u0, v0], [u1, v1], y0, y1, out, row, { scale = 1, m0 = 0 }, light = false) {
  const L = Math.hypot(u1 - u0, v1 - v0), d = [(u1 - u0) / L, (v1 - v0) / L], [r0, r1] = ROWS[row], H = r1 - r0, was = M.fine; M.fine = true;
  if (light) for (const [q0, q1, t] of LONG[row]) { const e = [u0 - d[0] * t, v0 - d[1] * t], g = [u1 + d[0] * t, v1 + d[1] * t], y = q => y0 + (y1 - y0) * (1 - q / H), m = [m0 - t * scale, m0 + (L + t) * scale]; slab(M, F, e, g, y(q1), y(q0), out, t, [at(row, m[0], 1 - q1 / H), at(row, m[1], 1 - q1 / H), at(row, m[1], 1 - q0 / H), at(row, m[0], 1 - q0 / H)], COL.wood, COL.white, q0 ? 'b' : 't'); }
  for (let b = 0; b * 512 / AW * SPAN < L * scale - .3; b++) for (const [x0, x1, q0, q1, t] of (light ? LIGHT : RAISED)[row][(b + Math.round(m0 / 2)) % 2]) {
    let s0 = (b * 512 + x0) / AW * SPAN / scale, s1 = Math.min(L, (b * 512 + x1) / AW * SPAN / scale); if (s1 - s0 < .005) continue;
    const m = [m0 + s0 * scale, m0 + s1 * scale], f = [1 - q1 / H, 1 - q0 / H], h = f.map(v => y0 + (y1 - y0) * v), side = x1 - x0 > 5 ? COL.wood : COL.woodDark;
    // At a corner both walls grow outwards: the parts meet there
    if (s0 < .01) s0 = -t; if (s1 > L - .01) s1 = L + t;
    slab(M, F, [u0 + d[0] * s0, v0 + d[1] * s0], [u0 + d[0] * s1, v0 + d[1] * s1], h[0], h[1], out, t, [at(row, m[0], f[0]), at(row, m[1], f[0]), at(row, m[1], f[1]), at(row, m[0], f[1])], side, COL.white, t < .04 && !light ? 'all' : x1 - x0 < 24 ? 'tb' : x1 - x0 < 200 ? 'lr' : q1 >= H ? 'b' : '');
  }
  M.fine = was;
}
/** A board of depth t on a wall: front, two ends, top and bottom, no back. `skip` names faces to leave out (l r t b), 'all' keeps the front only. */
export function slab(M, F, [u0, v0], [u1, v1], y0, y1, out, t, uv, side, front = side, skip = '') {
  const o = [out[0] * t, out[1] * t], A = [u0, v0], B = [u1, v1], A1 = [u0 + o[0], v0 + o[1]], B1 = [u1 + o[0], v1 + o[1]], P = (q, y) => F.p(q[0], y, q[1]); if (M.away(P([(u0 + u1) / 2, (v0 + v1) / 2], y0))) return;
  const l = Math.hypot(u1 - u0, v1 - v0), d = [(u1 - u0) / l, (v1 - v0) / l];
  M.face('atlas', [P(A1, y0), P(B1, y0), P(B1, y1), P(A1, y1)], uv ?? BARE, front, F.d(...out));
  if (skip === 'all') return; // a lattice bar: thin, seen from the front only
  if (!skip.includes('l')) M.face('atlas', [P(A, y0), P(A1, y0), P(A1, y1), P(A, y1)], BARE, side, F.d(-d[0], -d[1]));
  if (!skip.includes('r')) M.face('atlas', [P(B, y0), P(B1, y0), P(B1, y1), P(B, y1)], BARE, side, F.d(...d));
  if (!skip.includes('t')) M.face('atlas', [P(A, y1), P(B, y1), P(B1, y1), P(A1, y1)], BARE, side, [0, 1, 0]);
  if (!skip.includes('b')) M.face('atlas', [P(A, y0), P(B, y0), P(B1, y0), P(A1, y0)], BARE, side, [0, -1, 0]);
}

/** Heights inside a hanok wall, from the floor. */
export const HW = 2.35, LOW = 1;

/**
 * One wall side between two corners, looking out.
 * style: 'street' (stone or brick to 1 m, plaster and a high window above), 'court' (glazed and latticed doors),
 *        'shop' (wide glass), 'plain' (plaster only, for sides nobody sees).
 */
export function side(M, F, a, b, out, y, { style = 'street', base = 'sago', seed = 0, hw = HW, full = false, ground = y }) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .12) return;
  const m0 = (seed % 7) * .5, P = k => [a[0] + (b[0] - a[0]) * k / L, a[1] + (b[1] - a[1]) * k / L], top = y + hw;
  // Whole bays: the picture is stretched a little so that a post stands on each corner.
  const run = (s0, s1, fn) => { const n = Math.max(1, Math.round((s1 - s0) / 2)), sc = (s1 - s0) < 1.2 ? 1 : n * 2 / (s1 - s0); fn(P(s0), P(s1), { scale: sc, m0: 2 * (seed % 2) }); };
  if (style === 'court') return run(0, L, (p, q, o) => { wall(M, F, p, q, y, top, out, 'doors', o); if (full) raised(M, F, p, q, y, top, out, 'doors', o, full === 'light'); });
  if (style === 'shop') return run(0, L, (p, q, o) => { wall(M, F, p, q, y, top - .3, out, 'shop', o); if (full) raised(M, F, p, q, y, top - .3, out, 'shop', o, true); wall(M, F, p, q, top - .3, top, out, 'plank', { m0: 2 }); });
  if (style === 'plain') return wall(M, F, a, b, y, top, out, 'plain', { hex: 0xddd5c4 });
  const solid = (s0, s1) => {
    if (s1 - s0 < .05) return;
    wall(M, F, P(s0), P(s1), y, y + LOW, out, base, { m0, ...(base === 'plain' && { hex: 0xe4ddcd }) });
    run(s0, s1, (p, q, o) => {
      wall(M, F, p, q, y + LOW, top, out, 'street', o); if (!full) return;
      const light = full === 'light', t = light ? .05 : .07, w = light ? .09 : .13; raised(M, F, p, q, y + LOW, top, out, 'street', o, light);
      // The stone foot stands proud of the plaster between posts that go down to the floor, or to `ground` where a slope leaves the floor high
      const was = M.fine, l = Math.hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = Math.max(1, Math.round(l / 2)); M.fine = true;
      slab(M, F, [p[0] - d[0] * t, p[1] - d[1] * t], [q[0] + d[0] * t, q[1] + d[1] * t], y, y + LOW, out, t, base === 'plain' ? null : [at(base, m0, 0), at(base, m0 + l, 0), at(base, m0 + l, 1), at(base, m0, 1)], base === 'plain' ? 0xe4ddcd : COL.stone, base === 'plain' ? 0xe4ddcd : COL.white, 'b');
      for (let i = 0; i <= n; i++) { const c = l * i / n, e = i === 0 ? [-w, .08] : i === n ? [-.08, w] : [-.08, .08]; slab(M, F, [p[0] + d[0] * (c + e[0]), p[1] + d[1] * (c + e[0])], [p[0] + d[0] * (c + e[1]), p[1] + d[1] * (c + e[1])], ground, y + LOW, out, w, null, COL.wood, COL.wood, 'tb'); }
      M.fine = was;
    });
  };
  solid(0, L);
}
/** Double plank gate in a wall, 0.18 m back, with frame and lintel. Its foot y stands on the lane, its head at the wall top. */
export function doorway(M, F, p, q, out, y, top) {
  const back = k => [k[0] - out[0] * .18, k[1] - out[1] * .18], h = Math.min(top - y, 2.1), pb = back(p), qb = back(q), L = Math.hypot(q[0] - p[0], q[1] - p[1]), s = [(q[0] - p[0]) / L, (q[1] - p[1]) / L];
  wall(M, F, pb, qb, y, y + h, out, 'gate', { scale: 2 / L });
  wall(M, F, p, pb, y, y + h, s, 'plain', { hex: COL.wood }); wall(M, F, qb, q, y, y + h, [-s[0], -s[1]], 'plain', { hex: COL.wood });
  wall(M, F, p, q, y + h - .02, Math.min(top, y + h + .22), out, 'plank', { m0: 2 });
  if (top > y + h + .25) wall(M, F, p, q, y + h + .22, top, out, 'plain', { hex: 0xe4ddcd });
  M.face('atlas', [F.p(p[0], y + h - .02, p[1]), F.p(q[0], y + h - .02, q[1]), F.p(qb[0], y + h - .02, qb[1]), F.p(pb[0], y + h - .02, pb[1])], Array(4).fill(PLAIN), COL.woodDark, [0, -1, 0]);
}

/** Tiled boundary wall between two points of the frame. low/high: ground at the deepest and highest place along it. */
export function tiledWall(M, F, a, b, low, high, { h = 1.9, base = 'sago', upper = 'plaster', t = .34, caps = [true, true] } = {}) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .2) return high + h;
  const d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], f = new Frame(...[0, 1].map(k => k ? F.p(a[0], 0, a[1])[2] : F.p(a[0], 0, a[1])[0]), F.a + Math.atan2(d[1], d[0]));
  const y0 = low - .4, y1 = high + .15, ym = y1 + LOW, y2 = high + h - .2, hw = t / 2;
  for (const s of [1, -1]) {
    if (y1 - y0 > .06) stone(M, f, [0, s * hw], [L, s * hw], y0, y1, [0, s]);
    wall(M, f, [0, s * hw], [L, s * hw], y1, ym, [0, s], base);
    if (upper === 'plaster') wall(M, f, [0, s * hw], [L, s * hw], ym, y2, [0, s], 'plain', { hex: 0xe4ddcd });
    // One row of the picture is 1 m high: a taller wall repeats it, so that the blocks keep their size
    else for (let y = ym; y < y2 - .01; y += .85) { const top = Math.min(y2, y + .85); wall(M, f, [0, s * hw], [L, s * hw], y, top, [0, s], upper, { f0: .15, f1: .15 + top - y, m0: (y - ym) * .6 }); }
    // Coping: a small tiled roof
    const e = hw + .17, ye = y2 + .02, yr = y2 + .24;
    M.face('giwa', [f.p(0, ye, s * e), f.p(L, ye, s * e), f.p(L, yr, 0), f.p(0, yr, 0)], [[0, 0], [L / TILE, 0], [L / TILE, .3], [0, .3]], COL.tile, [0, 1, 0]);
    M.fine = true;
    M.face('atlas', [f.p(0, ye - .1, s * e), f.p(L, ye - .1, s * e), f.p(L, ye + .01, s * e), f.p(0, ye + .01, s * e)], [at('tile', 0, .1), at('tile', L, .1), at('tile', L, 1), at('tile', 0, 1)], COL.white, f.d(0, s));
    M.fine = false;
  }
  ridge(M, f, [[0, y2 + .24, 0], [L, y2 + .24, 0]], .2, .1, .07, { ends: [false, false] });
  for (const [k, u, s] of [[0, 0, -1], [1, L, 1]]) if (caps[k]) {
    const e = hw + .17;
    M.face('atlas', [f.p(u, y0, -hw), f.p(u, y0, hw), f.p(u, y2, hw), f.p(u, y2, -hw)], Array(4).fill(PLAIN), 0x8f897e, f.d(s, 0));
    M.fine = true;
    M.face('atlas', [f.p(u, y2 - .08, -e), f.p(u, y2 - .08, e), f.p(u, y2 + .02, e), f.p(u, y2 + .25, 0), f.p(u, y2 + .02, -e)], Array(5).fill(PLAIN), COL.mortar, f.d(s, 0)); M.fine = false;
  }
  return y2 + .3;
}
/** Retaining stone below a floor, in bands of about 1 m so that the blocks keep their size. */
export function stone(M, F, a, b, y0, y1, out) {
  const n = Math.max(1, Math.round((y1 - y0) / 1.5 - .1)), h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) wall(M, F, a, b, y0 + i * h, y0 + (i + 1) * h, out, 'sago', { f0: Math.max(0, .84 - h * .7), f1: .84, scale: .62, m0: i * .7 });
}

/**
 * Free standing gate with its own roof: 'pyeong' (level with the wall) or 'soseul' (raised above rooms at both sides).
 * Centre (u, v), opening along the u axis of `f`, looking to +v.
 */
export function gateHouse(M, f, y, low, { kind = 'pyeong', w = 1.8 } = {}) {
  const tall = kind === 'soseul', h = tall ? 2.9 : 2.2, dp = tall ? .85 : .42, p = .1, W = tall ? Math.max(w, 2.4) : w;
  box(M, f, -W / 2 - .3, W / 2 + .3, -dp, dp, low - .4, y, COL.step);
  for (const s of [-1, 1]) for (const v of tall ? [-dp + .14, dp - .14] : [0]) box(M, f, s * W / 2 - p, s * W / 2 + p, tall ? v - p : -.2, tall ? v + p : .2, y, y + h, COL.wood, { skip: 't' });
  box(M, f, -W / 2 - .12, W / 2 + .12, -.09, .09, y + h - .34, y + h, COL.wood, { skip: 'lr', bottom: true });
  for (const s of [1, -1]) wall(M, f, [-W / 2, s * .04], [W / 2, s * .04], y + .06, y + h - .3, [0, s], 'gate', { scale: 2 / W });
  // Above the lintel, up to the roof
  if (tall) for (const q of [1, -1]) wall(M, f, [-W / 2, q * .05], [W / 2, q * .05], y + h, y + h + .1 + .85 * .72, [0, q], 'plain', { hex: 0xe4ddcd });
  return roof(M, f, { U0: -W / 2 - .5, U1: W / 2 + .5, V0: -dp - .42, V1: dp + .42, y: y + h + .1, rise: tall ? .85 : .5, wallIn: .4, lift: .12, thick: .12, lite: !tall, foot: .12 });
}
/** Stone steps climbing from `low` to `y`, against the line v = v0 and going out along +v. */
export function steps(M, f, u0, u1, v0, y, low) {
  const n = Math.min(9, Math.max(0, Math.ceil((y - low) / .19) - 1)), r = (y - low) / (n + 1);
  for (let i = 0; i < n; i++) box(M, f, u0, u1, v0 + i * .28, v0 + (i + 1) * .28, low - .3, y - r * (i + 1), COL.step, { skip: 'b' });
  return n * .28;
}
