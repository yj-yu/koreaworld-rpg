// Kim You-jeong literary village: the restored thatched birthplace on its upper yard, the painted memorial hall,
// the pond with an octagonal thatched pavilion, and the large thatched visitor house round a court across the road.
// +Z faces the road. The terraces follow the slope of the terrain.
import { createKit, lerp } from './regional-landmarks/gangwon/chuncheon-kit.mjs';

const K = createKit({ seed: 1908, emissive: [.86, .62, .3] });
const MUD = '#cf8d54', WOOD = '#3a2d26', FRAME = '#b98a4c', LIME = '#dcd5c4', STONE = '#968d80', EARTH = '#c2ab8c', TILE = '#444a50', PAPER = '#dfc28c', RED = '#8d3b30', TEAL = '#3f9c88', GRASS = '#6f8a4a', TAU = Math.PI * 2;
/** Terrace with a stone front and sides. */
const terrace = (x0, x1, z0, z1, y, deep, hex, sides = 'sew') => {
  K.box(x0, x1, y - .3, y, z0, z1, hex, 't');
  const F = { s: [[x0, z1], [x1, z1]], e: [[x1, z1], [x1, z0]], w: [[x0, z0], [x0, z1]] };
  for (const f of sides) K.face(...F[f], y, w => K.masonry(w, deep, { base: -deep, course: 1.55, len: 4.4, hex: '#9a9082', relief: .08 }));
};
const YARD = 2.2; terrace(-31, 8.5, -19, 2.6, YARD, 8, EARTH); terrace(11, 35, -18, 12, -4.5, 6.5, '#a9a497'); terrace(-33, 13, 12.4, 29, -9, 5.5, '#b5ab97'); terrace(-33, 0, 12.4, 26.5, -6.6, 2.5, '#b5ab97', 'se');
// planted bank between the yard and the pond, hedge along its top
for (let i = 0; i < 8; i++) { const a = lerp(-31, 8.5, i / 8), c = lerp(-31, 8.5, (i + 1) / 8); K.q([a, -8.9, 13], [c, -8.9, 13], [c, -3.2, 5.6], [a, -3.2, 5.6], GRASS, .9 + (i % 3) * .07); K.q([a, -3.2, 5.6], [c, -3.2, 5.6], [c, YARD + .1, 2.7], [a, YARD + .1, 2.7], GRASS, .84); if (i !== 6) K.box(a + .1, c - .1, YARD - .2, YARD + .8 + (i % 2) * .15, 1.6, 2.5, '#56753b', 'nsewt'); }

const post = (x, z, y0, y1, r = .11) => { K.cyl(x, z, y0 - .18, y0 + .03, .24, .19, 8, STONE); K.box(x - r, x + r, y0, y1, z - r, z + r, WOOD, 'nsew'); };
const lattice = (x0, x1, y0, y1, z, on = true) => { K.box(x0 - .06, x1 + .06, y0 - .07, y1 + .07, z - .02, z + .03, FRAME, 's'); const g = [[x0, y0, z + .04], [x1, y0, z + .04], [x1, y1, z + .04], [x0, y1, z + .04]]; on ? K.glow(...g, PAPER, .6) : K.q(...g, '#d6ccb2'); const n = Math.max(3, Math.round((x1 - x0) / .36)); for (let i = 1; i < n; i++) { const x = lerp(x0, x1, i / n); K.q([x - .014, y0, z + .055], [x + .014, y0, z + .055], [x + .014, y1, z + .055], [x - .014, y1, z + .055], FRAME); } for (const t of [.3, .7]) { const y = lerp(y0, y1, t); K.q([x0, y - .014, z + .06], [x1, y - .014, z + .06], [x1, y + .014, z + .06], [x0, y + .014, z + .06], FRAME); } K.box((x0 + x1) / 2 - .035, (x0 + x1) / 2 + .035, y0, y1, z + .04, z + .075, FRAME, 's'); };
const planks = (x0, x1, y0, y1, z) => { const n = Math.round((x1 - x0) / .3); for (let i = 0; i < n; i++) K.box(lerp(x0, x1, i / n) + .008, lerp(x0, x1, (i + 1) / n) - .008, y0, y1, z - .02, z + .04, WOOD, 'sew', .85 + K.rng() * .35); for (const t of [.2, .8]) K.box(x0, x1, lerp(y0, y1, t) - .04, lerp(y0, y1, t) + .04, z + .04, z + .08, '#553a28', 'stb'); };
/** Mud wall in bays; kinds: d paper door, w small paper window, k plank door, m plain, o open floor. */
const mud = (a, c, y, h, kinds, skin = MUD) => K.face(a, c, y, w => {
  const cw = w / kinds.length;
  [...kinds].forEach((k, i) => { const x = i * cw, m = x + cw / 2;
    if (k !== '.') { if (k === 'o') { K.box(x, x + cw, .28, .4, -.9, .25, '#8a6540', 'st'); K.box(x, x + cw, 0, .28, -.85, .1, STONE, 's'); } else { K.q([x, 0, 0], [x + cw, 0, 0], [x + cw, h, 0], [x, h, 0], skin, .97); K.box(x, x + cw, .3, .42, 0, .05, WOOD, 's'); }
      if (k === 'd') { lattice(m - .52, m + .52, .5, 1.88, .02); K.box(m - .8, m + .8, .28, .38, 0, .6, '#5b4636', 'sewtb'); }
      if (k === 'w') lattice(m - .36, m + .36, .95, 1.6, .02, K.rng() < .7); if (k === 'k') planks(m - .62, m + .62, .1, 1.95, .02);
      if (k !== 'o' && k !== 'k') K.box(x, x + cw, 1.98, 2.08, 0, .05, WOOD, 's'); }
    K.box(x - .08, x + .08, 0, h, 0, .09, WOOD, 'sew'); });
  K.box(w - .08, w + .08, 0, h, -.1, .09, WOOD, 'sew'); K.box(-.1, w + .1, h - .1, h + .1, -.1, .11, WOOD, 'stbew');
});
const ringLine = (hx, hz, r, step) => { const out = []; const arc = (cx, cz, a0) => { for (let i = 0; i <= 2; i++) { const a = a0 + i / 2 * Math.PI / 2; out.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } }; const run = (p, q) => { const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / step)); for (let i = 1; i < n; i++) out.push([lerp(p[0], q[0], i / n), lerp(p[1], q[1], i / n)]); };
  arc(hx - r, hz - r, 0); run([hx - r, hz], [-hx + r, hz]); arc(-hx + r, hz - r, Math.PI / 2); run([-hx, hz - r], [-hx, -hz + r]); arc(-hx + r, -hz + r, Math.PI); run([-hx + r, -hz], [hx - r, -hz]); arc(hx - r, -hz + r, Math.PI * 1.5); run([hx, -hz + r], [hx, hz - r]); return out; };


/** Orange mud walls on a stone base round a closed plan. */
const base = (x0, x1, z0, z1, y, h) => { K.box(x0, x1, y - .3, y + h, z0, z1, '#a89d8c', 't'); for (const [a, c] of [[[x0, z1], [x1, z1]], [[x1, z1], [x1, z0]], [[x1, z0], [x0, z0]], [[x0, z0], [x0, z1]]]) K.face(a, c, y, w => K.masonry(w, h + .3, { base: -.3, course: .85, len: 2.2, hex: STONE, relief: .04 })); };
const ends = (ox, oz, y, n, m) => { for (const s of [-1, 1]) { for (let i = 0; i < n; i++) { const x = lerp(-ox, ox, (i + .5) / n); K.beam([x, y + .12, s * (oz - .1)], [x, y - .06, s * (oz + .75)], .14, .14, WOOD, .9); } for (let i = 0; i < m; i++) { const z = lerp(-oz, oz, (i + .5) / m); K.beam([s * (ox - .1), y + .12, z], [s * (ox + .75), y - .06, z], .14, .14, WOOD, .9); } } };

// birthplace: four thatched wings closed round a small court
K.in(-3.6, YARD, -9.4, 0, () => {
  const ox = 8.9, oz = 7, ix = 3.2, iz = 1.9, y = .4, h = 2.35;
  base(-ox - .7, ox + .7, iz, oz + .8, 0, y); base(-ox - .7, -ix, -oz - .6, iz, 0, y); base(ix, ox + .7, -oz - .6, iz, 0, y); base(-ix, ix, -oz - .6, -iz, 0, y);
  mud([-ox, oz], [-1.2, oz], y, h, 'dood'); mud([1.2, oz], [ox, oz], y, h, 'wdkm'); mud([ox, oz], [ox, -oz], y, h, 'mwkwm'); mud([ox, -oz], [-ox, -oz], y, h, 'mwmwm'); mud([-ox, -oz], [-ox, oz], y, h, 'mwmm');
  mud([ix, iz], [ix, -iz], y, h, 'd'); mud([-ix, -iz], [-ix, iz], y, h, 'd'); mud([-ix, -iz], [ix, -iz], y, h, 'dod'); mud([-1.2, iz], [-ix, iz], y, h, 'w'); mud([ix, iz], [1.2, iz], y, h, 'w');
  for (const s of [-1, 1]) K.q([s * 1.2, 0, iz], [s * 1.2, 0, oz], [s * 1.2, y + h, oz], [s * 1.2, y + h, iz], MUD, .75);
  K.box(-ox + 1.9, -1.4, y + .3, y + h, oz - 2.4, oz - 2.3, MUD, 's', .55); K.box(-1.1, 1.1, y + h, y + h + .02, iz, oz, WOOD, 'b');
  K.thatch(ringLine(ox - 2.2, oz - 2.2, 1.6, 4), 3.2, y + h + .32, 1.75, { closed: true, inner: 3.2, bands: 3, hex: '#b29d79', rope: false });
  ends(ox, oz, y + h, 9, 6);
});
for (const x of [-14, -8, -2]) { K.box(x - 1.6, x + 1.6, YARD + .42, YARD + .54, -.6, 1.2, '#4c3a32', 'nsewtb'); for (const e of [-1.4, 1.4]) K.box(x + e - .09, x + e + .09, YARD, YARD + .42, -.4, 1, '#3c2e28', 'nsew'); }
// thatched shed and store on the west side of the yard
K.in(-25.6, YARD, -8.6, Math.PI / 2, () => { mud([-3.7, 2], [3.7, 2], .1, 2.2, 'kwm'); mud([3.7, 2], [3.7, -2], .1, 2.2, 'm'); mud([3.7, -2], [-3.7, -2], .1, 2.2, 'mm'); mud([-3.7, -2], [-3.7, 2], .1, 2.2, 'm'); K.thatch([-4, -2, 0, 2, 4].map(x => [x, 0]), 2.9, 2.62, 1.35, { bands: 3, hex: '#a8936f' }); });

// memorial hall: painted timber, end gable to the front
K.in(22.7, -4.5, -2.9, -Math.PI / 2 - .09, () => {
  const X = 10.4, Z = 6.7, y = 1.15, h = 3.7;
  K.box(-X - 1.2, X + 1.2, -5, y, -Z - 1.2, Z + 1.2, '#b4aea2', 'nsewt'); K.box(-X - 1.3, X + 1.3, y - .22, y + .01, -Z - 1.3, Z + 1.3, '#c4beb2', 'nsew');
  const bay = (a, c, n, door) => K.face(a, c, y, w => {
    const cw = w / n;
    for (let i = 0; i < n; i++) {
      const x = i * cw, m = x + cw / 2;
      if (i === door) { K.glow([x + .3, .05, .02], [x + cw - .3, .05, .02], [x + cw - .3, 2.2, .02], [x + .3, 2.2, .02], '#a9b0a0', .4); for (const e of [0, .33, .67, 1]) K.box(lerp(x + .3, x + cw - .3, e) - .05, lerp(x + .3, x + cw - .3, e) + .05, 0, 2.25, .02, .12, '#c9a35c', 'sew'); K.box(x + .25, x + cw - .25, 2.2, 2.4, 0, .1, '#8fae98', 'sb'); }
      else { K.q([x, 0, 0], [x + cw, 0, 0], [x + cw, 1, 0], [x, 1, 0], '#5d666c'); for (const q of [.3, .65]) K.q([x, q, .015], [x + cw, q, .015], [x + cw, q + .03, .015], [x, q + .03, .015], '#c9cbc6'); K.box(x, x + cw, 1, 1.14, 0, .08, RED, 'st'); K.q([x, 1.14, 0], [x + cw, 1.14, 0], [x + cw, 2.4, 0], [x, 2.4, 0], RED, .85); const p = [[m - .72, 1.22, .05], [m + .72, 1.22, .05], [m + .72, 2.2, .05], [m - .72, 2.2, .05]]; K.rng() < .35 ? K.glow(...p, '#a5c3a4', .4) : K.q(...p, '#63b3a6'); for (const e of [0]) K.box(m + e - .02, m + e + .02, 1.22, 2.2, .05, .08, '#3b7f74', 's'); }
      K.q([x, 2.4, 0], [x + cw, 2.4, 0], [x + cw, 3, 0], [x, 3, 0], RED, .8); K.q([x + .3, 2.5, .04], [x + cw - .3, 2.5, .04], [x + cw - .3, 2.92, .04], [x + .3, 2.92, .04], '#4b6470');
      K.box(x, x + cw, 3, 3.62, 0, .14, TEAL, 'sb'); for (const [u, v, hex] of [[.08, .2, '#c96a45'], [.24, .3, '#d9b765'], [.7, .76, '#d9b765'], [.8, .92, '#c96a45']]) K.q([x + cw * u, 3.08, .16], [x + cw * v, 3.08, .16], [x + cw * v, 3.52, .16], [x + cw * u, 3.52, .16], hex);
      
    }
    for (let i = 0; i <= n; i++) K.cyl(i * cw, 0, 0, h, .2, .19, 6, RED, { cap: false });
    K.box(0, w, 3.62, 3.75, 0, .2, '#b9604a', 'sb');
  });
  bay([X, Z], [X, -Z], 5, 2); bay([X, -Z], [-X, -Z], 6, -1); K.box(-X - .02, -X, y, y + h, -Z, Z, RED, 'w', .8); bay([-X, Z], [X, Z], 6, -1);
  const rx = X - 1.4, hx = X + 2, hz = Z + 2, e = y + h + .3, r = y + h + 4.6;
  K.paljak({ hx, hz, eave: e, ridge: r, rx, corner: .6, sag: .5, pitch: 1.2, segs: 2, hex: TILE, rafters: 2, rafter: TEAL, under: '#9b5743', board: RED, lo: true });
  { const g = (e * .58 + r * .42) + .3, x = rx + .05; K.t([x, g + .1, 2.9], [x, g + .1, -2.9], [x, r - .5, 0], '#6d757a'); K.face([x + .04, .62], [x + .04, -.62], g + .45, w => { K.q([0, 0, 0], [w, 0, 0], [w, 1.1, 0], [0, 1.1, 0], '#b9604a'); for (const s of [-1, 1]) for (const d of [.18, .36]) K.q([w / 2 + s * d - .03, .15, .02], [w / 2 + s * d + .03, .15, .02], [w / 2 + s * d + .03, .95, .02], [w / 2 + s * d - .03, .95, .02], '#d9c8a4'); K.q([.12, .52, .025], [w - .12, .52, .025], [w - .12, .58, .025], [.12, .58, .025], '#d9c8a4'); }); }
  K.in(X + .28, y + 2.42, 0, Math.PI / 2, () => { K.box(-1.35, 1.35, 0, .56, -.1, .03, '#b98a4c', 'nsewtb'); K.sign('김유정기념전시관', 0, .15, .26, .05, '#3b2416', { gap: .14, weight: .09 }); });
  K.in(X + 1.2, 0, 0, Math.PI / 2, () => { K.steps(-2.1, 2.1, .05, y, 0, 2.5, '#aeb0ac', { n: 6, cheek: .5, skirt: .4 }); K.rail([[3, y, -.4], [3, y, .1], [3, .1, 3]], 1, '#c3c7c8', { step: 1.6, bars: 2 }); });
});

// pond with a stone rim, fountain, lily pads and the octagonal pavilion on its west side
{
  const Y = -6.6, c = [-9.3, 19.6], R = a => 7 + .8 * Math.sin(2 * a + .6) + .5 * Math.cos(3 * a), n = 20, p = (a, k, y) => [c[0] + Math.cos(a) * R(a) * k * 1.15, y, c[1] + Math.sin(a) * R(a) * k * .82];
  K.jitter = .03; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU; K.t([c[0], Y + .05, c[1]], p(b, .6, Y + .05), p(a, .6, Y + .05), '#34504f'); K.q(p(a, .6, Y + .05), p(b, .6, Y + .05), p(b, 1, Y + .05), p(a, 1, Y + .05), '#4a6a5e'); } K.jitter = .07;
  for (let i = 0; i < 11; i++) { const q = p(i / 11 * TAU, 1.04, 0), r = .68 + K.rng() * .25; K.cyl(q[0], q[2], Y - .1, Y + .3 + K.rng() * .25, r, r * .75, 5, '#a39a8b', { off: K.rng() * 3, k: .8 + K.rng() * .4 }); }
  for (let i = 0; i < 9; i++) { const q = p(.2 + K.rng() * 1.6, .35 + K.rng() * .55, 0); K.cyl(q[0], q[2], Y + .06, Y + .09, .35 + K.rng() * .2, .4, 6, '#6c9147', { off: i }); }
  for (let i = 0; i < 10; i++) { const x = -5 + K.rng() * 3.4, z = 13.8 + K.rng() * 1.6; K.t([x - .15, Y, z], [x + .15, Y, z], [x + (K.rng() - .5) * .8, Y + 1.5, z], i % 4 ? '#5f8f3c' : '#d7b93c'); }
  K.in(-17.4, Y, 17, TAU / 16, () => {
    const at = (i, r) => { const a = i / 8 * TAU; return [Math.cos(a) * r, Math.sin(a) * r]; }, fl = 1.15;
    for (let i = 0; i < 8; i++) {
      const [x, z] = at(i, 3.2), [u, v] = at(i + 1, 3.2), a = at(i, 3.75), b = at(i + 1, 3.75);
      K.cyl(x, z, -.6, fl - .3, .24, .22, 7, '#b0aba1', { cap: false }); K.cyl(x, z, fl, 3.65, .13, .12, 5, WOOD, { cap: false });
      K.q([b[0], fl - .35, b[1]], [a[0], fl - .35, a[1]], [a[0], fl, a[1]], [b[0], fl, b[1]], '#4a3c34'); K.t([0, fl, 0], [b[0], fl, b[1]], [a[0], fl, a[1]], '#8a6f55'); K.beam([x, 3.6, z], [u, 3.6, v], .16, .22, WOOD);
      if (i !== 5) { for (const y of [.12, .7]) K.beam([a[0], fl + y, a[1]], [b[0], fl + y, b[1]], .06, y > .7 ? .1 : .06, '#6e5a4c'); for (let j = 0; j < 3; j++) { const t = j / 3; K.box(lerp(a[0], b[0], t) - .035, lerp(a[0], b[0], t) + .035, fl, fl + .75, lerp(a[1], b[1], t) - .035, lerp(a[1], b[1], t) + .035, '#6e5a4c', 'nsew'); } }
    }
    const T = [[4.7, 3.7], [4.2, 4.15], [2.4, 5.15], [.35, 6.15]], N = 12, q = (i, r, h) => { const a = i / N * TAU; return [Math.cos(a) * r, h, Math.sin(a) * r]; };
    for (let i = 0; i < N; i++) { for (let k = 1; k < 4; k++) K.q(q(i + 1, ...T[k - 1]), q(i, ...T[k - 1]), q(i, ...T[k]), q(i + 1, ...T[k]), '#c0a77a', .86 + k * .05); K.q(q(i + 1, 4.65, 3.4), q(i, 4.65, 3.4), q(i, ...T[0]), q(i + 1, ...T[0]), '#8f7a55'); K.t([0, 4.4, 0], q(i, 4.65, 3.4), q(i + 1, 4.65, 3.4), '#5c4a3a', .6); }
    K.cyl(0, 0, 6.1, 6.6, .36, .06, 8, '#a58e62');
  });
}
// tiled house by the road and the boundary wall with its gate gap and steps
K.in(9.4, -9, 20.6, .33, () => {
  for (const [a, c, n] of [[[-4.9, 2.4], [4.9, 2.4], 4], [[4.9, 2.4], [4.9, -2.4], 2], [[4.9, -2.4], [-4.9, -2.4], 4], [[-4.9, -2.4], [-4.9, 2.4], 2]]) K.face(a, c, 0, w => { K.masonry(w, 5, { base: -4.6, course: 1.6, len: 3.2, hex: STONE }); K.q([0, .4, .06], [w, .4, .06], [w, 2.9, .06], [0, 2.9, .06], LIME); for (let i = 0; i <= n; i++) K.box(i * w / n - .08, i * w / n + .08, .4, 2.9, .06, .14, WOOD, 'sew'); for (let i = 0; i < n; i++) if (i % 2 === 0) lattice((i + .5) * w / n - .5, (i + .5) * w / n + .5, .7, 2.1, .07); K.box(0, w, 2.3, 2.42, .06, .13, WOOD, 'stb'); });
  K.gable({ hx: 5.9, hz: 3.5, eave: 2.95, ridge: 4.9, upEnd: .2, sag: .12, pitch: .8, segs: 1, hex: TILE, rafters: 0, rafter: WOOD, under: '#6d5140', board: WOOD, wall: LIME, wallX: 4.95, plate: 2.9, lo: true });
});
for (const [x0, x1] of [[-33, -6], [-2.6, 13]]) { K.box(x0, x1, -9, -7.9, 28.5, 28.9, '#a79c8b', 'nsew'); K.slope(u => [lerp(x0, x1, u), -7.92, 29.2], u => [lerp(x0, x1, u), -7.55, 28.7], x1 - x0, { sag: 0, segs: 1, pitch: 1.7, hex: TILE, lo: true }); K.slope(u => [lerp(x1, x0, u), -7.92, 28.2], u => [lerp(x1, x0, u), -7.55, 28.7], x1 - x0, { sag: 0, segs: 1, pitch: 1.7, hex: TILE, lo: true }); }
K.steps(.2, 2.2, -9, YARD, 2.6, 13, '#a89f90', { n: 12 }); K.steps(11.2, 12.9, -9, -4.5, 12, 16.2, '#a89f90', { n: 7 });
K.steps(-5.4, -3.2, -9, -6.6, 26.5, 28.9, '#b0a99c', { n: 9 }); K.steps(-5.8, -2.8, -13.4, -9, 28.9, 36.5, '#b0a99c', { n: 14, cheek: .4, skirt: 1.2 });
// yard trees: zelkovas on the upper yard, pines by the water
for (const [x, z, y, h, r, hex] of [[-20, .4, YARD, 11, 4.2, '#5c7f3d'], [-10.5, .9, YARD, 10, 3.8, '#688b45'], [5.5, .6, YARD, 7.5, 2.4, '#5c7f3d'], [15, 9, -4.5, 5.2, 1.7, '#57823f'], [30.5, 9, -4.5, 5.4, 1.7, '#57823f']]) K.tree(x, y, z, h, r, { hex });
for (const [x, z, h, y] of [[2.5, 15.5, 9, -9], [-26.5, 15.5, 9.5, -6.6], [-28, 25, 8, -6.6]]) { K.cyl(x, z, y - .4, y + h * .62, .3, .18, 5, '#7a5442', { cap: false }); for (const [f, r, d] of [[.56, .32, 0], [.8, .28, .5]]) K.cyl(x + d, z - d, y + h * f, y + h * (f + .16), h * r, h * r * .3, 8, '#4d6f3d', { under: true, off: f * 5 }); }
K.box(-24.6, -23, -6.6, -5.2, 24.2, 25.6, '#d0c9bb', 'nsewt'); K.box(-24.4, -23.2, -5.2, -5, 24.4, 25.4, '#4a4744', 'nsewt');

// visitor house across the road: long thatched wings round a court, gate passage to the north
K.in(-117.9, -13, 63.7, 0, () => {
  const ox = 14.6, oz = 13.2, ix = 6, iz = 4.6, y = .55, h = 2.6;
  for (const s of [-1, 1]) { K.box(Math.min(s * 1.8, s * (ox + 1)), Math.max(s * 1.8, s * (ox + 1)), 0, y, -oz - 1, oz + 1, '#a89d8c', 'nsewt'); K.face([s > 0 ? ox + 1 : -1.8, -oz - 1.02], [s > 0 ? 1.8 : -ox - 1, -oz - 1.02], 0, w => K.masonry(w, y, { course: .3, len: 1.1, hex: '#a98d6c', relief: .04 })); } K.box(-ox - .95, ox + .95, -5, 0, -oz - .95, oz + .95, STONE, 'nsew'); K.box(-1.8, 1.8, -1, .35, -oz - 2, -iz, '#b08a76', 'nst'); K.box(-1.8, 1.8, 0, y, -iz, oz + 1, '#b3a48f', 't');
  mud([ox, -oz], [2, -oz], y, h, 'mwmwm'); mud([-2, -oz], [-ox, -oz], y, h, 'mwmwm'); mud([-ox, -oz], [-ox, oz], y, h, 'mwmwm'); mud([ox, oz], [ox, -oz], y, h, 'mwmmm'); mud([-ox, oz], [ox, oz], y, h, 'mwdmdwm');
  mud([-ix, -iz], [-2, -iz], y, h, 'w'); mud([2, -iz], [ix, -iz], y, h, 'w'); mud([ix, iz], [-ix, iz], y, h, 'wdw'); mud([-ix, -iz], [-ix, iz], y, h, 'dw'); mud([ix, iz], [ix, -iz], y, h, 'wd');
  for (const s of [-2, 2]) { K.q([s, .3, -oz], [s, .3, -iz], [s, y + h, -iz], [s, y + h, -oz], MUD, .8); for (const t of [.35, 1.5, 2.9]) K.box(s - .04, s + .04, t, t + .14, -oz, -iz, WOOD, 'ew'); K.box(s - .16, s + .16, .3, y + h, -oz - .1, -oz + .2, WOOD, 'nsew'); }
  K.box(-2, 2, y + h - .2, y + h + .1, -oz - .1, -iz, WOOD, 'nsb'); K.in(0, 2.35, -oz + 2.6, Math.PI, () => { K.box(-1.35, 1.35, 0, .56, -.05, .05, '#b98a4c', 'nsewtb'); K.sign('김유정문학촌', 0, .12, .33, .07, '#2c1c12', { gap: .16, weight: .09 }); });
  K.thatch(ringLine(ox - 3.7, oz - 3.7, 1.8, 6), 4.8, y + h + .32, 2.6, { closed: true, inner: 5.1, bands: 3, hex: '#c9ad6c', rope: false });
  ends(ox, oz, y + h, 9, 7);
});
await K.save('lit-chuncheon-kimyoujeong');
