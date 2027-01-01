// The timber hall that the eight places share: columns (straight or grown crooked), tie beams, bracket rows, wall bays, gable
// boards and the roof of ../../gangwon/wonju-hanok.mjs. What makes a building itself (bays, palette, tongues, doors) is passed in.
import { C, roof } from '../../gangwon/wonju-hanok.mjs';
import { bay } from './parts-doors.mjs';
import { bracketSet, setSize, paintedBuddha } from './parts-brackets.mjs';

const { PI, cos, sin, abs, max, round } = Math;

// Painted halls in the green and red of dancheong. Places override what differs.
export const DANCHEONG = {
  column: '#8a3327', beam: '#7c2e22', plaster: '#d8cdb6', transom: '#6f3a2c', door: '#3f7565', lattice: '#3f7565', paper: '#d9d0ba', panel: '#4d8371', motif: '#b7603f',
  lintel: '#2f6656', bands: ['#b98a3f', '#8d3a2c', '#2c5f74'], tongue: ['#2f6656', '#3d7a66', '#2c5f74'], arms: ['#4f8f78', '#8d3a2c', '#37705f'], lip: '#c9b27a', under: '#7a3327', block: '#c08a4a',
  infill: '#5b2f25', rafter: '#7c3226', tip: '#4f8f78', gable: '#6d2a26', stone: '#aaa498', soffit: '#5d6a55',
};
// Bare timber whose paint has gone.
export const BARE = {
  column: '#6d5442', beam: '#735945', plaster: '#e2ddd0', transom: '#7d6552', door: '#5f4a3b', lattice: '#5f4a3b', paper: '#cfc6b2', panel: '#6b5545', motif: '#7d6552', lintel: '#84694f',
  bands: ['#8a7a5e', '#74604c', '#6c7466'], tongue: ['#8b7b66', '#7e7a68', '#867058'], arms: ['#8f7f69', '#7d6a56', '#74786a'], lip: '#a5967d', under: '#5e4c3d', block: '#94836c', infill: '#6b5a49',
  rafter: '#74604e', barge: '#5d4837', tip: '#a3937c', gable: '#a2744a', stone: '#aaa498', soffit: '#8a7a66',
};

// Column through rings [x, y, z, r] from the ground up, smooth all round.
export function trunk(k, R, hex, sides = 7) {
  const c = k.v(hex, .07), d = c.map(v => v * .8), N = Array.from({ length: sides + 1 }, (_, i) => [sin(i / sides * 2 * PI), 0, cos(i / sides * 2 * PI)]);
  for (let j = 0; j + 1 < R.length; j++) for (let i = 0; i < sides; i++) {
    const P = (r, n) => [r[0] + n[0] * r[3], r[1], r[2] + n[2] * r[3]], [a, b] = [R[j], R[j + 1]], lo = j ? c : d;
    k.poly([P(a, N[i]), P(a, N[i + 1]), P(b, N[i + 1]), P(b, N[i])], [lo, lo, c, c], 0, [N[i], N[i + 1], N[i + 1], N[i]]);
  }
}
// Rough field stone under a column.
function baseStone(k, x, z, r, hex, y0 = -.05, y1 = .2) {
  const n = 6, a = Array.from({ length: n }, (_, i) => { const t = (i + k.rng() * .5) / n * 2 * PI, s = r * (1.6 + k.rng() * .5); return [sin(t) * s, cos(t) * s]; }), c = k.v(hex, .15);
  for (let i = 0; i < n; i++) { const [p, q] = [a[i], a[(i + 1) % n]]; k.poly([[x + p[0], y0, z + p[1]], [x + q[0], y0, z + q[1]], [x + q[0] * .8, y1, z + q[1] * .8], [x + p[0] * .8, y1, z + p[1] * .8]], c); }
  k.poly(a.map(p => [x + p[0] * .8, y1, z + p[1] * .8]), c);
}

export const roofLine = (eave, rise) => s => eave + rise * (.62 * s + .38 * s * s);
// Vertical boards that shelter an open gable, with cover strips and a bottom that follows the eaves.
export function gableBoards(k, { EX, EZ, eave, rise, hex, reach = .94, low = .1, board = .3 }) {
  const Y = roofLine(eave, rise), zb = EZ * reach, n = round(2 * zb / board), top = z => Y(1 - abs(z) / EZ) - .1, foot = z => eave - low + .34 * (abs(z) / zb) ** 3;
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const a = -zb + 2 * zb * i / n, c = a + 2 * zb / n, x = s * (EX - .14), P = [[x, foot(a), a], [x, foot(c), c], [x, max(foot(c), top(c)), c], [x, max(foot(a), top(a)), a]], h = k.v(hex, .16);
    k.poly(s < 0 ? P : [...P].reverse(), h);
    if (i && top(a) - foot(a) > .3) k.box(s > 0 ? x : x - .035, s > 0 ? x + .035 : x, foot(a), top(a) - .04, a - .035, a + .035, h.map(v => v * .7), { skip: s > 0 ? 'wtbns' : 'etbns' });
  }
}

/**
 * Hall centred on k, floor at y 0, front +z.
 * bx, bz bay widths; colH column height; kind 'matbae' | 'paljak'; over [x, z] eaves beyond the walls; rise; p palette;
 * set options of bracketSet; between { s, n, e, w } sets between the columns of each bay; faces { s, n, e, w } bay specs left to right
 * as seen from outside; bend(x, z, y share) offset of a grown column; props corner posts under the hips; panels painted figures.
 */
export function timberHall(k, o) {
  const { bx, bz, colH, kind = 'matbae', over = [1.4, 2.1], rise, p = DANCHEONG, set = {}, between, faces, r = .21, bend, sides = 7, double = true, pitch = .48, rows = 3, rafters = .58, lift = kind === 'paljak' ? .55 : .28,
    split = .44, props = false, panels = false, lod = 0, drop = .28, gableReach, bases = true, bracketSides = kind === 'paljak' ? 'snew' : 'sn' } = o;
  const sum = a => a.reduce((s, v) => s + v, 0), X = sum(bx) / 2, Z = sum(bz) / 2, acc = (a, h) => a.reduce((s, v) => [...s, s.at(-1) + v], [-h]), xs = acc(bx, X), zs = acc(bz, Z);
  Object.assign(C, { red: p.rafter, greenHi: p.tip, board: p.gable, soffit: p.soffit, green: p.lintel, redDark: p.barge ?? '#4f2119' }); // the roof reads its colours from C
  const { reach, high } = setSize(set), S = set.steps ?? 2, back = { steps: S - 1, out: reach / (S - 1), h: (high - .16) / S }; // rear sets: same size, one step less
  const y1 = colH + .13, plate = y1 + high;
  for (const [i, x] of xs.entries()) for (const [j, z] of zs.entries()) {
    if (i && j && i < bx.length && j < bz.length) continue;
    if (bases) baseStone(k, x, z, r, p.stone);
    const grown = bend?.(x, z, .5), n = grown && abs(grown[0]) + abs(grown[1]) > .07 ? 5 : lod ? 2 : 3, R = Array.from({ length: n }, (_, m) => { const t = m / (n - 1), [dx, dz, f] = bend?.(x, z, t) ?? [0, 0, 1]; return [x + dx, .12 + (colH - .1) * t, z + dz, r * f * (bend ? 1 : [1, lod ? .9 : 1.03, .88][m])]; }); // slight swelling
    trunk(k, R, p.column, sides);
  }
  const side = { s: [xs, Z, 0, X], e: [zs.map(v => -v).reverse(), X, PI / 2, Z], n: [xs.map(v => -v).reverse(), Z, PI, X], w: [zs, X, -PI / 2, Z] };
  for (const [s, [P, d, turn, half]] of Object.entries(side)) {
    const f = k.at(0, 0, turn), front = s === 's', fine = !lod && front, T = faces[s];
    P.slice(1).forEach((x, i) => {
      const a = P[i], spec = Array.isArray(T) ? T[i] : T, w = x - a - r * (bend ? .7 : 1.5);
      bay(f.at((a + x) / 2, d), w, .06, colH - .33, p, spec);
      if (!lod) for (const [u, q] of [[a + r, 1], [x - r, -1]]) p.bands.forEach((c, m) => { const g = u + q * (.06 + m * .13), h = g + q * .1; f.poly([[Math.min(g, h), colH - .32, d + .122], [max(g, h), colH - .32, d + .122], [max(g, h), colH - .02, d + .122], [Math.min(g, h), colH - .02, d + .122]], c); });
    });
    f.beam([-half - .25, colH - .17, d], [half + .25, colH - .17, d], .23, .33, p.lintel, { ends: 'both', top: false });
    if (kind === 'matbae' && turn && s !== 'n') continue; // the gable wall is built with the overhang
    f.beam([-half - .3, colH + .06, d], [half + .3, colH + .06, d], bracketSides ? .44 : .24, .15, p.beam, { ends: 'both' });
    f.poly([[-half, y1, d - .03], [half, y1, d - .03], [half, plate + .35, d - .03], [-half, plate + .35, d - .03]], p.infill);
    if (!bracketSides.includes(s)) continue;
    const N = between?.[s] ?? between?.s ?? P.slice(1).map(() => 1), at = [];
    P.forEach((x, i) => { at.push(x); if (i < P.length - 1) for (let m = 1; m <= N[i]; m++) at.push(x + (P[i + 1] - x) * m / (N[i] + 1)); });
    at.forEach((x, i) => {
      bracketSet(f.at(x, d, 0, y1), p, { ...set, fine, ...(s === 'n' && back) });
      if (panels && i && !lod) paintedBuddha(f.at((x + at[i - 1]) / 2, d), y1 + .12, .5, -.015);
    });
    f.beam([-half - reach - .3, plate + .02, d + reach], [half + reach + .3, plate + .02, d + reach], .2, .2, p.beam, { ends: 'both', top: false });
  }
  if (kind === 'paljak') for (const sx of [-1, 1]) for (const sz of [-1, 1]) bracketSet(k.at(sx * X, sz * Z, Math.atan2(sx, sz), y1), p, { ...set, turn: 1.35, fine: !lod && sz > 0 });
  // Rafters lie on the outer purlin and fall to the eaves.
  const [ox, oz] = over, EX = X + ox, EZ = Z + oz, seat = plate + .02 + drop * reach, eave = plate + .36 - drop * (oz - reach);
  const rf = roof(k, { EX, EZ, eave, rise, kind, split, lift, pitch, rows, rafters, double, plate: seat - .12, wallX: X, wallZ: Z, rafterCol: p.rafter, tip: p.tip, gable: p.gable, lod, buried: kind === 'matbae' });
  k.box(.15 - rf.GX, rf.GX - .15, eave + rise - .25, eave + rise + lift * .55 + .04, -.14, .14, C.ridge, { skip: 'b' }); // tiles packed under the lifted ridge ends
  if (kind === 'matbae') {
    gableBoards(k, { EX, EZ, eave, rise, hex: p.gable, ...(gableReach && { reach: gableReach }) });
    for (const s of [-1, 1]) {
      const x0 = s * X, x1 = s * (EX - .15), q = [[x0, seat + .18, Z], [x0, seat + .18, -Z], [x1, seat + .18, -Z], [x1, seat + .18, Z]], w = [[x0, colH - .02, Z], [x0, colH - .02, -Z], [x0, seat + .2, -Z], [x0, seat + .2, Z]];
      k.poly(s > 0 ? q : q.reverse(), C.soffit); k.poly(s > 0 ? w : w.reverse(), p.gableWall ?? p.plaster);
      for (const z of zs.slice(1, -1)) k.box(Math.min(x0, x0 + s * .1), max(x0, x0 + s * .1), colH, seat + .18, z - .13, z + .13, p.beam, { skip: s > 0 ? 'wtb' : 'etb' });
      if (!lod) for (const z of [-Z, 0, Z]) k.beam([x0, seat + .02, z], [x1, seat + .02, z], .2, .22, p.beam, { ends: '', top: false }); // purlins that carry the overhang
    }
  }
  if (props) for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * (EX - .75), z = sz * (EZ - .75); trunk(k, [[x, .3, z, .13], [x - sx * .12, eave + .12, z - sz * .12, .11]], p.column, 7);
    k.box(x - .2, x + .2, -.6, .32, z - .2, z + .2, p.stone);
  }
  return { X, Z, EX, EZ, eave, plate, y1, top: rf.top, GX: rf.GX, lift, split, rise, reach };
}

// Row of small clay figures on the four corner ridges, n each, as on palace roofs.
export function ridgeFigures(k, { EX, EZ, eave, rise, split, lift }, n = 7, hex = '#6d6a63') {
  const Y = roofLine(eave, rise);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; i < n; i++) {
    const s = split * (.05 + .62 * i / n), x = sx * (EX - s * EZ), z = sz * EZ * (1 - s), y = Y(s) + lift * max(0, 1 - s / .75) + .24, f = k.at(x, z, Math.atan2(sx, sz), y);
    f.box(-.055, .055, 0, .2, -.08, .07, hex, { skip: 'bt' }); f.box(-.045, .045, .2, .33, -.01, .1, hex, { skip: 'bn' });
  }
}
