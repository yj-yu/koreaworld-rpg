// Timber frame of a temple hall: natural footing stones, columns, tie and plate beams, bracket sets, gable walls and the tiled roof.
// The roof itself is the shared one of the Wonju kit; colours of its eave boards are set per building.
import { C, roof } from '../../gangwon/wonju-hanok.mjs';
import { bracketSet, cornerSet } from './parts-brackets.mjs';

export const sum = a => a.reduce((s, v) => s + v, 0);
const cum = w => w.reduce((s, v) => [...s, s.at(-1) + v], [-sum(w) / 2]);

/** Colours: bare old timber, and the red and green paint of a decorated hall. */
export const BARE = {
  col: '#7b5a3f', beam: '#80603f', plate: '#735338', wall: '#c9b896', rafter: '#8a6643', tip: '#a98a62', hip: '#6e4f36', eave: '#5d422e', barge: '#4b3626', soffit: '#927b5c', gable: '#6d5039',
  cap: '#8a6846', arm: ['#8b6847', '#7d5c3e'], side: ['#84623f', '#765538'], block: '#947350', end: '#a88860',
};
export const PAINTED = {
  col: '#8c3427', beam: '#2f7560', plate: '#2c6a58', wall: '#a58a55', rafter: '#7e3527', tip: '#4f9a80', hip: '#2f7560', eave: '#8a3226', barge: '#5a2018', soffit: '#6f6a52', gable: '#7a2a20',
  cap: '#8c3a2a', arm: ['#2f7560', '#3f8f74'], side: ['#4a9a80', '#2f7560'], block: '#b0503a', end: '#d8b45c', bands: ['#d8b45c', '#c4553c', '#e9dfc6'],
};

// The kit reads its colours when it draws, so they are swapped for one call.
function coloured(colours, draw) { const old = { ...C }; Object.assign(C, colours); try { return draw(); } finally { Object.assign(C, old); } }

/** The four walls in the order a viewer sees them: turn, half widths, bay widths from his left to his right. */
function sides(bx, bz) {
  const X = sum(bx) / 2, Z = sum(bz) / 2;
  return { s: [0, bx, Z], n: [Math.PI, [...bx].reverse(), Z], e: [Math.PI / 2, [...bz].reverse(), X], w: [-Math.PI / 2, bz, X] };
}

/**
 * bx, bz bay widths, colH top of the tie beam above the floor (y 0), r column radius, over / overEnd eave depth at the front and at the ends.
 * walls = { s: [fill, ...], n, e, w } from parts-doors.mjs (null leaves a bay open), sets = { s: [sets between the columns of each bay], ... },
 * a side without sets gets a plain wall up to the plate. set = options for bracketSet, bh = height of the bracket zone.
 * pillar(k, x, z, y0, y1, r) draws another kind of column. between(f, x, w, d, y, h, side, bay) fills the wall between two sets.
 * stones, plateBeam: false leaves out the footing stones or the plate beam. relief: false is for small side buildings, round = sides of a column,
 * sideLod = detail of the bracket sets on the end walls.
 */
export function hall(k, o) {
  const { bx, bz, colH = 3.2, r = .23, over = 2, overEnd = over, rise = 3, kind = 'paljak', bh = 1.15, walls = {}, sets = {}, set = {}, pal = BARE, lift = .4, split = .45, pitch = .37, rows = 3,
    rafters = .48, double = true, gableWall = pal.wall, footing = .16, pillar = null, between = null, plasterRidge = false, colLow = .85, boardsLow = .3, stones = true, plateBeam = true, relief = true, round = 9, sideLod = 1 } = o;
  const X = sum(bx) / 2, Z = sum(bz) / 2, xs = cum(bx), zs = cum(bz), top = colH + .16, plate = top + bh, tiers = set.tiers ?? 3, step = set.step ?? .3;
  xs.forEach((x, i) => zs.forEach((z, j) => {
    if (i && j && i < bx.length && j < bz.length) return;
    if (stones) k.cyl(x, z, -.12, footing, r * (1.75 + .3 * k.rng()), r * 1.4, round - 2, '#a39c8e', { cap: true });
    if (pillar) pillar(k, x, z, footing - .02, colH, r); else k.cyl(x, z, footing - .02, colH, r * 1.05, r * .9, round, pal.col, { low: colLow });
  }));
  for (const [s, [ang, b, d]] of Object.entries(sides(bx, bz))) {
    const f = k.at(0, 0, ang), P = cum(b), hw = sum(b) / 2, between0 = sets[s];
    b.forEach((w, i) => { const x = (P[i] + P[i + 1]) / 2; walls[s]?.[i]?.(f.at(x, d - .04), w - r * 1.7, .02, colH - .3); });
    f.beam([-hw - .28, colH - .15, d], [hw + .28, colH - .15, d], .2, .3, pal.beam, { ends: 'both', top: false });
    if (plateBeam) f.beam([-hw - .34, colH + .08, d], [hw + .34, colH + .08, d], .42, .16, pal.plate, { ends: 'both' });
    if (pal.bands && s !== 'n') for (let i = 0; i < b.length; i++) for (const [e, q] of [[P[i] + r, 1], [P[i + 1] - r, -1]]) pal.bands.forEach((c, j) => {
      const a = e + q * (.06 + j * .15), g = a + q * .11, L = Math.min(a, g), R = Math.max(a, g); f.poly([[L, colH - .28, d + .106], [R, colH - .28, d + .106], [R, colH - .02, d + .106], [L, colH - .02, d + .106]], c);
    });
    f.poly([[-hw, plateBeam ? top : colH - .02, d - .03], [hw, plateBeam ? top : colH - .02, d - .03], [hw, plate + .3, d - .03], [-hw, plate + .3, d - .03]], f.v(between0 ? pal.wall : gableWall, .03));
    if (!between0) continue;
    const at = [P[0]]; b.forEach((w, i) => { for (let j = 1; j <= between0[i]; j++) at.push(P[i] + w * j / (between0[i] + 1)); at.push(P[i + 1]); });
    for (const x of at) bracketSet(f, x, d, top, bh - .1, { pal, lod: { s: 0, n: 2 }[s] ?? sideLod, ...set });
    if (between) for (let i = 0; i + 1 < at.length; i++) between(f, (at[i] + at[i + 1]) / 2, at[i + 1] - at[i], d, top, bh, s, i);
    const reach = step * tiers, e = kind === 'paljak' ? hw + reach : X + overEnd - .4;
    f.beam([-e, plate - .03, d + reach], [e, plate - .03, d + reach], .2, .22, pal.plate, { ends: 'both' });
  }
  const eave = plate + .42 - over * .12, EX = X + overEnd, EZ = Z + over;
  if (kind === 'paljak') for (const s of [1, -1]) { // closes the ledge between the gable boards and the end roof
    const y = eave + rise * (.62 * split + .38 * split * split) - .03, a = EX - split * EZ, w = EZ * (1 - split), P = [[s * (a + .06), y, w], [s * (a + .06), y, -w], [s * (a - .55), y, -w], [s * (a - .55), y, w]];
    k.poly(s > 0 ? P : P.reverse(), '#33383f');
  }
  if (kind === 'paljak') for (const x of [X, -X]) for (const z of [Z, -Z]) cornerSet(k, x, z, top, bh - .1, { pal, ...set });
  else gables(k, { X, Z, EX, EZ, eave, rise, top, pal, gableWall, boardsLow, purlins: relief ? [0, EZ * .32, -EZ * .32, Z * .97, -Z * .97] : [0, Z * .97, -Z * .97] });
  const rf = coloured({ red: pal.eave, redDark: pal.barge, green: pal.hip, ochre: pal.tip, soffit: pal.soffit, board: pal.gable }, () =>
    roof(k, { EX, EZ, eave, rise, kind, split, lift, pitch, rows, plate, wallX: X, wallZ: Z, rafters, double, relief, rafterCol: pal.rafter, tip: pal.tip, gable: pal.gable, plasterRidge, buried: kind === 'matbae' }));
  return { X, Z, EX, EZ, eave, plate, top, ridge: rf.top, xs, zs, colH };
}

// End walls above the plate under a gable roof, the purlin ends that carry the overhang, and the boards that keep the rain off (pungpan),
// their lower edge a shallow curve that hangs boardsLow deeper in the middle than at the eaves.
function gables(k, { X, Z, EX, EZ, eave, rise, top, pal, gableWall, boardsLow, purlins }) {
  const under = z => { const s = 1 - Math.abs(z) / EZ; return eave + rise * (.62 * s + .38 * s * s) - .22; }, N = 6, zs = Array.from({ length: N + 1 }, (_, i) => -Z + 2 * Z * i / N);
  for (const s of [1, -1]) {
    const f = k.at(0, 0, s * Math.PI / 2), P = [[-Z, top, X - .02], [Z, top, X - .02], ...[...zs].reverse().map(z => [z, under(z), X - .02])];
    f.poly(P, f.v(gableWall, .04));
    for (const y of [.36, .68]) { const h = top + (under(0) - top) * y, w = Math.min(Z, EZ * (1 - y) * 1.02); f.box(-w, w, h - .15, h + .15, X - .02, X + .1, pal.beam, { skip: 'n' }); }
    f.box(-.13, .13, top, under(0) - .1, X - .02, X + .08, pal.beam, { skip: 'ntb' });
    for (const z of purlins) f.beam([z, under(z) - .1, X], [z, under(z) - .1, EX - .32], .24, .24, pal.beam, { top: false });
    const W = EZ - .25, n = Math.round(2 * W / .42), low = z => Math.min(eave - .12 - boardsLow * Math.cos(z / W * Math.PI / 2), under(z) + .05), g = k.at(0, 0, s * Math.PI / 2);
    for (let i = 0; i < n; i++) { const a = -W + 2 * W * i / n, c = a + 2 * W / n, d = EX - .28; g.poly([[a, low(a), d], [c, low(c), d], [c, under(c) + .1, d], [a, under(a) + .1, d]], g.v(pal.gable, .16)); if (i) g.box(a - .035, a + .035, low(a) + .04, under(a) + .05, d, d + .03, pal.barge, { skip: 'ntbew' }); }
  }
}
