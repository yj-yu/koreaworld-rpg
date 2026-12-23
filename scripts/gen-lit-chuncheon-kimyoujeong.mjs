// Kim You-jeong literary village: the restored thatched birthplace around its inner court, the
// memorial hall, the entrance gate, a pond with a thatched pavilion and a farm shed in one walled yard.
// +Z faces the road. The courtyard plan is documented, positions and sizes are estimated.
import { createKit, lerp } from './regional-landmarks/gangwon/chuncheon-kit.mjs';

const K = createKit({ seed: 1908, emissive: [.86, .62, .3] });
const MUD = '#b08a5c', LIME = '#d9cfb8', WOOD = '#6a4a33', STONE = '#938b7e', EARTH = '#a8916c', TILE = '#4e5459', PAPER = '#e2c58e', G = .15, B = 21.5, TAU = Math.PI * 2;

// yard: ground, granite path and boundary wall with a tiled cap
K.box(-B, B, G - .3, G, -B, B, EARTH, 't');
for (const [a, c] of [[[-B, B], [B, B]], [[B, B], [B, -B]], [[B, -B], [-B, -B]], [[-B, -B], [-B, B]]]) K.face(a, c, 0, w => K.masonry(w, 6.1, { base: G - 6.1, course: 1.5, len: 3.8, hex: '#978d7c' }));
for (let i = 0; i < 15; i++) for (let j = 0; j < 14; j++) { const x = -20 + i * 2.85, z = -20 + j * 3; if ((i * 7 + j * 5) % 3) K.box(x, x + 2.3, G, G + .01 + ((i + j) % 2) * .008, z, z + 2.1, (i + j) % 4 ? '#ab946e' : '#88865a', 't'); }
const flag = (x, z, s = .5) => K.cyl(x, z, G - .05, G + .06, s, s * .94, 7, STONE, { off: x * 3 + z, k: .92 + K.rng() * .25 });
for (let i = 0; i < 15; i++) for (const d of [-.62, .55]) flag(lerp(4, -7.5, Math.max(0, (i - 4) / 10)) + d, 19 - i * 1.15, .52 + K.rng() * .12);
for (let i = 0; i < 11; i++) flag(lerp(3.5, 11, i / 10), lerp(7, -5.5, i / 10), .5); for (let i = 0; i < 5; i++) flag(5 + i * 1.05, 10 - i * .3, .45);
const fence = (a, c) => K.face(a, c, G, w => {
  for (const [s, y0] of [[1, 0], [-1, 0]]) K.in(s > 0 ? 0 : w, 0, s * .22, s > 0 ? 0 : Math.PI, () => K.masonry(w, 1.35, { base: y0, course: s > 0 ? .45 : .68, len: s > 0 ? 2.2 : 4.4, hex: '#978d7c', joint: '#a18a66', relief: .05 }));
  for (const s of [-1, 1]) K.slope(u => [s > 0 ? u * w : w - u * w, 1.36, s * .5], u => [s > 0 ? u * w : w - u * w, 1.68, 0], w, { sag: 0, segs: 1, pitch: 1.7, hex: TILE, lift: .07 });
  K.beam([0, 1.72, 0], [w, 1.72, 0], .2, .16, '#394047', 1, true);
});
fence([-B + .3, B - .5], [.2, B - .5]); fence([7.8, B - .5], [B - .3, B - .5]);
fence([-B + .3, -B + .3], [-B + .3, B - .5]); fence([B - .3, B - .5], [B - .3, -B + .3]);

const post = (x, z, y0, y1, r = .11) => { K.cyl(x, z, y0 - .18, y0 + .03, .24, .19, 8, STONE); K.box(x - r, x + r, y0, y1, z - r, z + r, WOOD, 'nsew'); };
const lattice = (x0, x1, y0, y1, z, on = true) => { K.box(x0 - .06, x1 + .06, y0 - .07, y1 + .07, z - .02, z + .03, WOOD, 'nsewtb'); const g = [[x0, y0, z + .04], [x1, y0, z + .04], [x1, y1, z + .04], [x0, y1, z + .04]]; on ? K.glow(...g, PAPER, .6) : K.q(...g, '#d6ccb2'); const n = Math.max(3, Math.round((x1 - x0) / .3)); for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n); K.q([x - .014, y0, z + .055], [x + .014, y0, z + .055], [x + .014, y1, z + .055], [x - .014, y1, z + .055], WOOD); } for (const t of [.24, .5, .76]) { const y = lerp(y0, y1, t); K.q([x0, y - .014, z + .06], [x1, y - .014, z + .06], [x1, y + .014, z + .06], [x0, y + .014, z + .06], WOOD); } K.box((x0 + x1) / 2 - .035, (x0 + x1) / 2 + .035, y0, y1, z + .04, z + .075, WOOD, 'sew'); };
const planks = (x0, x1, y0, y1, z) => { const n = Math.round((x1 - x0) / .3); for (let i = 0; i < n; i++) K.box(lerp(x0, x1, i / n) + .008, lerp(x0, x1, (i + 1) / n) - .008, y0, y1, z - .02, z + .04, WOOD, 'sew', .85 + K.rng() * .35); for (const t of [.2, .8]) K.box(x0, x1, lerp(y0, y1, t) - .04, lerp(y0, y1, t) + .04, z + .04, z + .08, '#553a28', 'stb'); };
/** Mud wall in bays; kinds: d paper door, w small paper window, k plank door, m plain, o open floor. */
const mud = (a, c, y, h, kinds, skin = MUD) => K.face(a, c, y, w => {
  const cw = w / kinds.length;
  [...kinds].forEach((k, i) => { const x = i * cw, m = x + cw / 2;
    if (k !== '.') { if (k === 'o') { K.box(x, x + cw, .28, .4, -.9, .25, '#8a6540', 'st'); K.box(x, x + cw, 0, .28, -.85, .1, STONE, 's'); } else { K.q([x, 0, 0], [x + cw, 0, 0], [x + cw, h, 0], [x, h, 0], skin, .97); K.box(x, x + cw, 0, .42, 0, .07, STONE, 'st'); K.q([x, .42, .012], [x + cw, .42, .012], [x + cw, .62, .012], [x, .62, .012], '#8f6e49'); }
      if (k === 'd') { lattice(m - .52, m + .52, .5, 1.88, .02); K.box(m - .85, m + .85, .3, .4, 0, .75, '#8a6540', 'nsewtb'); for (const e of [-.75, .75]) K.box(m + e - .05, m + e + .05, 0, .3, .6, .7, WOOD, 'nsew'); }
      if (k === 'w') lattice(m - .36, m + .36, .95, 1.6, .02, K.rng() < .7); if (k === 'k') planks(m - .62, m + .62, .1, 1.95, .02);
      if (k !== 'o' && k !== 'k') K.box(x, x + cw, 1.98, 2.08, 0, .05, WOOD, 'stb'); }
    K.box(x - .08, x + .08, 0, h, -.1, .09, WOOD, 'sew'); });
  K.box(w - .08, w + .08, 0, h, -.1, .09, WOOD, 'sew'); K.box(-.1, w + .1, h - .1, h + .1, -.1, .11, WOOD, 'stbew');
});
const ringLine = (hx, hz, r, step) => { const out = []; const arc = (cx, cz, a0) => { for (let i = 0; i <= 2; i++) { const a = a0 + i / 2 * Math.PI / 2; out.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } }; const run = (p, q) => { const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / step)); for (let i = 1; i < n; i++) out.push([lerp(p[0], q[0], i / n), lerp(p[1], q[1], i / n)]); };
  arc(hx - r, hz - r, 0); run([hx - r, hz], [-hx + r, hz]); arc(-hx + r, hz - r, Math.PI / 2); run([-hx, hz - r], [-hx, -hz + r]); arc(-hx + r, -hz + r, Math.PI); run([-hx + r, -hz], [hx - r, -hz]); arc(hx - r, -hz + r, Math.PI * 1.5); run([hx, -hz + r], [hx, hz - r]); return out; };

// birthplace: four wings round a square court
K.in(-9, G, -8.6, 0, () => {
  const ox = 6.6, oz = 6.1, ix = 3.1, iz = 2.6, y = .42, h = 2.2;
  for (const [x0, x1, z0, z1] of [[-ox - .55, ox + .55, -oz - .55, -iz + .35], [-ox - .55, -ix + .35, -iz + .35, oz + .55], [ix - .35, ox + .55, -iz + .35, oz + .55], [-ix + .35, -.95, iz - .35, oz + .55], [.95, ix - .35, iz - .35, oz + .55]]) { K.box(x0, x1, -.1, y, z0, z1, '#9d9484', 't'); for (const [a, c] of [[[x0, z1], [x1, z1]], [[x1, z1], [x1, z0]], [[x1, z0], [x0, z0]], [[x0, z0], [x0, z1]]]) K.face(a, c, 0, w => K.masonry(w, y, { course: .42, len: 1.1, hex: STONE, relief: .04 })); }
  mud([-ox, oz], [-1.15, oz], y, h, 'wdm'); mud([1.15, oz], [ox, oz], y, h, 'kwm'); mud([ox, oz], [ox, -oz], y, h, 'mkmwm'); mud([ox, -oz], [-ox, -oz], y, h, 'mwdwm'); mud([-ox, -oz], [-ox, oz], y, h, 'mwdmw');
  mud([ix, iz], [ix, -iz], 0 + y, h, 'kd'); mud([-ix, -iz], [-ix, iz], y, h, 'dw'); mud([-ix, -iz], [ix, -iz], y, h, 'doo'); K.box(-1, ix, y + .4, y + h, -iz - 1.6, -iz - 1.5, '#6c4c34', 's');
  mud([-1.15, iz], [-ix, iz], y, h, 'd'); mud([ix, iz], [1.15, iz], y, h, 'm');
  for (const s of [-1, 1]) { K.box(s * 1.15 - .08, s * 1.15 + .08, 0, y + h, iz, oz, MUD, 'ew'); for (const z of [iz, oz]) post(s * 1.15, z, .1, y + h, .12); } K.beam([-1.2, y + 2.05, oz], [1.2, y + 2.05, oz], .16, .2, WOOD);
  for (const s of [-1, 1]) K.in(s * 1.02, 0, oz - .5, s * 1.25, () => planks(s > 0 ? 0 : -.95, s > 0 ? .95 : 0, .12, 2.2, 0));
  const line = ringLine((ox + ix) / 2, (oz + iz) / 2, 1.3, 1.9);
  K.thatch(line, 2.75, y + h + .28, 1.35, { closed: true, inner: 2.45, bands: 4 });
  for (const s of [-1, 1]) for (let i = 0; i < 11; i++) { const x = lerp(-ox, ox, i / 10); K.beam([x, y + h + .16, s * (oz - .2)], [x, y + h + .02, s * (oz + .92)], .1, .1, WOOD, .9); } for (const s of [-1, 1]) for (let i = 0; i < 10; i++) { const z = lerp(-oz, oz, i / 9); K.beam([s * (ox - .2), y + h + .16, z], [s * (ox + .92), y + h + .02, z], .1, .1, WOOD, .9); }
  K.cyl(-ox - 1.35, -3, -.1, 2.1, .36, .27, 8, '#9c7d56'); K.cyl(-ox - 1.35, -3, 2.1, 2.35, .4, .34, 8, '#6b645a'); // clay chimney
  for (let i = 0; i < 5; i++) { const x = ox + 1.6 + (i % 3) * .85, z = -4.8 + Math.floor(i / 3) * .9, r = .3 + (i * 5 % 4) * .035; K.cyl(x, z, 0, .32 + r, r * .62, r, 9, '#5e3d2c', { cap: false }); K.cyl(x, z, .32 + r, .95 + r * .5, r, r * .66, 9, '#6a4632', { cap: false }); K.cyl(x, z, .95 + r * .5, 1.05 + r * .5, r * .78, r * .3, 9, '#543626'); }
  K.box(ox + 1.1, ox + 3.9, -.05, .12, -5.4, -2.4, STONE, 'nsewt');
});

// memorial hall: tiled, five bays with a railed floor
K.in(11.8, G, -14, 0, () => {
  const X = [-6.6, -3.96, -1.32, 1.32, 3.96, 6.6], y = .75, h = 2.7, z = 2.7;
  K.box(-7.6, 7.6, -.1, y, -3.7, 3.9, '#a49b8d', 't'); for (const [a, c] of [[[-7.6, 3.9], [7.6, 3.9]], [[7.6, 3.9], [7.6, -3.7]], [[7.6, -3.7], [-7.6, -3.7]], [[-7.6, -3.7], [-7.6, 3.9]]]) K.face(a, c, 0, w => { K.masonry(w, y - .14, { course: .32, len: 1.9, hex: '#a79e90' }); K.box(-.05, w + .05, y - .14, y + .01, -.25, .08, '#b5ada0', 'stb'); });
  K.steps(-1.6, 1.6, 0, y, 3.95, 5.1, '#b5ada0', { n: 4, cheek: .25 });
  for (const x of X) for (const s of [-1, 1]) { K.cyl(x, s * z, y, y + .16, .32, .26, 10, STONE); K.cyl(x, s * z, y + .15, y + h, .17, .15, 10, WOOD, { cap: false }); K.beam([x, y + h + .05, s * (z - .5)], [x, y + h + .12, s * (z + .72)], .14, .22, WOOD, 1, true); }
  K.face([-6.6, z], [6.6, z], y, w => { for (let i = 0; i < 5; i++) { const x = i * 2.64; K.box(x, x + 2.64, 0, .32, -.08, .06, WOOD, 'st'); K.q([x, .32, -.02], [x + 2.64, .32, -.02], [x + 2.64, h, -.02], [x, h, -.02], LIME); for (const d of [.42, 1.36]) lattice(x + d, x + d + .86, .38, 2.12, 0); K.box(x, x + 2.64, 2.18, 2.3, -.02, .05, WOOD, 'stb'); } });
  for (const [a, c, n] of [[[6.6, z], [6.6, -z], 2], [[6.6, -z], [-6.6, -z], 5], [[-6.6, -z], [-6.6, z], 2]]) K.face(a, c, y, w => { K.q([0, 0, 0], [w, 0, 0], [w, h, 0], [0, h, 0], LIME); K.box(0, w, 0, .7, 0, .06, '#9a8f7e', 'st'); for (let i = 0; i < n; i++) { K.box((i + 1) * w / n - .08, (i + 1) * w / n + .08, 0, h, 0, .09, WOOD, 'sew'); lattice((i + .5) * w / n - .45, (i + .5) * w / n + .45, 1, 1.85, .01, i % 2 === 0); } for (const t of [.72, 2.25]) K.box(0, w, t, t + .12, 0, .07, WOOD, 'stb'); });
  for (const s of [-1, 1]) for (const [t, c] of [[.12, WOOD], [-.18, WOOD]]) K.beam([-6.85, y + h + t, s * z], [6.85, y + h + t, s * z], .2, .24, c, 1, true);
  K.paljak({ hx: 8.2, hz: 4.3, eave: y + h + .25, ridge: y + h + 2.75, corner: .45, sag: .2, pitch: .66, segs: 3, hex: TILE, rafters: .82, rafter: WOOD, under: '#7d5d42', board: '#6b4b36' });
  K.in(0, y + 2.42, z + .2, 0, () => { K.box(-1.25, 1.25, -.02, .5, -.1, .04, '#3b2b21', 'nsewtb'); K.sign('기념전시관', 0, .07, .33, .06, '#e8e0cb', { gap: .28 }); });
});

// entrance gate in the front wall
K.in(4, G, B - .9, 0, () => {
  const h = 2.95; for (const x of [-3.5, -1.45, 1.45, 3.5]) for (const z of [-1.1, 1.1]) post(x, z, .12, h, .13);
  for (const s of [-1, 1]) { const x0 = Math.min(s * 1.45, s * 3.5), x1 = Math.max(s * 1.45, s * 3.5); for (const z of [-1.1, 1.1]) { K.box(x0, x1, .05, .8, z - .1, z + .1, '#978d7c', 'nst'); K.box(x0, x1, .8, h - .15, z - .05, z + .05, LIME, 'ns'); K.box(x0, x1, .78, .9, z - .09, z + .09, WOOD, 'nstb'); K.box((x0 + x1) / 2 - .06, (x0 + x1) / 2 + .06, .9, h, z - .08, z + .08, WOOD, 'nsew'); } K.box(s * 3.5 - .05, s * 3.5 + .05, .1, h, -1.1, 1.1, LIME, 'ew'); K.in(s * 1.38, 0, 0, s * 1.3, () => planks(s > 0 ? 0 : -1.25, s > 0 ? 1.25 : 0, .12, 2.5, 0)); }
  for (const z of [-1.1, 1.1]) K.beam([-3.7, h + .02, z], [3.7, h + .02, z], .22, .28, WOOD, 1, true); K.beam([-1.45, 2.36, 1.1], [1.45, 2.36, 1.1], .14, .14, WOOD); K.beam([-1.5, .16, 0], [1.5, .16, 0], .16, .12, WOOD);
  K.gable({ hx: 4.5, hz: 2.1, eave: h + .18, ridge: h + 1.55, upEnd: .16, sag: .1, pitch: .46, segs: 3, hex: TILE, rafters: .6, rafter: WOOD, under: '#7d5d42', board: '#6b4b36', wall: LIME, wallX: 3.52, plate: h + .1, ridgeH: .26 });
  K.in(0, 2.5, 1.24, 0, () => { K.box(-1.4, 1.4, -.08, .5, -.06, .05, '#3b2b21', 'nsewtb'); K.sign('김유정문학촌', 0, .04, .34, .07, '#e8e0cb', { gap: .26 }); });
  for (const x of [-2.5, 2.5]) { K.box(x - .13, x + .13, 2.3, 2.34, 1.35, 1.61, WOOD, 'nsewtb'); K.beam([x, 2.34, 1.48], [x, h, 1.48], .03, .03, '#333333'); for (const [a, c] of [[[-.11, .11], [.11, .11]], [[.11, .11], [.11, -.11]], [[-.11, -.11], [-.11, .11]]]) K.glow([x + a[0], 1.96, 1.48 + a[1]], [x + c[0], 1.96, 1.48 + c[1]], [x + c[0], 2.3, 1.48 + c[1]], [x + a[0], 2.3, 1.48 + a[1]], '#ffdd9e'); }
});

K.box(2.4, 5.6, -.9, .02, B, B + .5, STONE, 'sewt'); K.box(2.4, 5.6, -.9, -.18, B + .5, B + 1, STONE, 'sewt');
// pond, lotus and the thatched pavilion
{
  const c = [13.2, 6.5], R = a => 4.7 + .55 * Math.sin(2 * a + .6) + .3 * Math.cos(3 * a), n = 30, p = (a, k, y) => [c[0] + Math.cos(a) * R(a) * k, y, c[1] + Math.sin(a) * R(a) * k * .86];
  K.jitter = .03; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU; K.t([c[0], G + .05, c[1]], p(b, .6, G + .05), p(a, .6, G + .05), '#2f4f52'); K.q(p(a, .6, G + .05), p(b, .6, G + .05), p(b, 1, G + .05), p(a, 1, G + .05), '#456a66'); } K.jitter = .07;
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, q = p(a, 1.05, 0), r = .46 + K.rng() * .2; K.cyl(q[0], q[2], G - .1, G + .22 + K.rng() * .16, r, r * .7, 6, STONE, { off: K.rng() * 3, k: .85 + K.rng() * .35 }); }
  for (let i = 0; i < 8; i++) { const q = p(K.rng() * TAU, .3 + K.rng() * .55, 0); K.cyl(q[0], q[2], G + .06, G + .08, .28 + K.rng() * .14, .3, 7, '#5a7d44', { off: i }); if (i % 4 === 0) K.cyl(q[0], q[2], G + .08, G + .32, .04, .15, 6, '#d9a3b0'); }
  K.in(17.2, G, -.6, .5, () => {
    const s = 1.65, y = .62; for (const x of [-s, s]) for (const z of [-s, s]) { K.cyl(x, z, -.1, .2, .26, .21, 8, STONE); K.cyl(x, z, .2, 3, .12, .1, 8, '#80603f', { cap: false }); }
    K.box(-s - .35, s + .35, y - .12, y, -s - .35, s + .35, '#8f6c47', 'nsewtb'); for (let i = 0; i < 11; i++) K.box(-s - .32 + i * .36, -s + .01 + i * .36, y, y + .015, -s - .32, s + .32, '#97734d', 't', .85 + K.rng() * .3);
    K.rail([[-.7, y, s + .25], [-s - .25, y, s + .25], [-s - .25, y, -s - .25], [s + .25, y, -s - .25], [s + .25, y, s + .25], [.7, y, s + .25]], .5, WOOD, { step: .8, bars: 2, r: .035 }); K.box(-.6, .6, -.1, .32, s + .35, s + .9, STONE, 'nsewt');
    for (const v of [-s, s]) { K.beam([-s - .4, 3, v], [s + .4, 3, v], .16, .2, WOOD, 1, true); K.beam([v, 3.1, -s - .4], [v, 3.1, s + .4], .16, .18, WOOD, 1, true); }
    const N = 16, T = [[2.95, 2.88], [2.6, 3.35], [1.9, 3.95], [1, 4.45], [.2, 4.75]], q = (a, r, h) => { const k = .86 + .14 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); return [Math.cos(a) * r * k, h, Math.sin(a) * r * k]; };
    for (let i = 0; i < N; i++) { const a = i / N * TAU, b = (i + 1) / N * TAU; for (let k = 1; k < 5; k++) K.q(q(b, ...T[k - 1]), q(a, ...T[k - 1]), q(a, ...T[k]), q(b, ...T[k]), '#b39a67', .84 + k * .06); K.q(q(b, 2.95, 2.6), q(a, 2.95, 2.6), q(a, ...T[0]), q(b, ...T[0]), '#7f6a44'); K.t([0, 3.5, 0], q(a, 2.95, 2.6), q(b, 2.95, 2.6), '#6a553a', .6); if (i % 2) for (let k = 1; k < 5; k++) K.beam(q(a, T[k - 1][0], T[k - 1][1] + .05), q(a, T[k][0], T[k][1] + .05), .05, .05, '#8b7548'); }
    K.cyl(0, 0, 4.7, 5.1, .3, .08, 8, '#96804f');
  });
}
// farm shed with a treadle mill, open to the yard
K.in(-16.2, G, 8.4, Math.PI / 2, () => {
  for (const x of [-3.4, 0, 3.4]) for (const z of [-1.7, 1.7]) post(x, z, .1, 2.35, .1); mud([3.4, -1.7], [-3.4, -1.7], 0, 2.3, 'mm'); mud([-3.4, -1.7], [-3.4, 1.7], 0, 2.3, 'm'); mud([3.4, 1.7], [3.4, -1.7], 0, 2.3, 'm'); mud([0, 1.7], [3.4, 1.7], 0, 2.3, 'k');
  K.thatch([-3.9, -2, 0, 2, 3.9].map(x => [x, 0]), 2.55, 2.55, 1.25, { bands: 5 });
  K.beam([-3, .5, .3], [-.5, .75, .3], .22, .2, '#7c5a3c', 1, true); K.box(-1.5, -1.3, 0, .75, .05, .55, WOOD, 'nsewt'); K.beam([-2.85, .5, .3], [-2.85, .12, .3], .16, .16, WOOD); K.cyl(-2.85, .3, 0, .22, .42, .36, 10, STONE); K.beam([-.4, 1.55, .3], [-2, 1.55, .3], .05, .05, WOOD);
});
// plain plinth beside the path, a well, lamps, straw stack and planting
K.box(-2.2, -.6, G, G + .3, 9.4, 11, '#a79e90', 'nsewt'); K.box(-1.95, -.85, G + .3, G + 1.5, 9.65, 10.75, '#b5ada0', 'nsewt'); K.box(-2.02, -.78, G + 1.5, G + 1.62, 9.58, 10.82, '#a79e90', 'nsewtb');
K.in(1.6, G, -3.5, 0, () => { for (let k = 0; k < 4; k++) { const y = k * .2; for (const s of [-1, 1]) { K.box(-.75, .75, y, y + .18, s * .55 - .08, s * .55 + .08, WOOD, 'nsewtb', .85 + k * .06); K.box(s * .55 - .08, s * .55 + .08, y + .02, y + .2, -.75, .75, WOOD, 'nsewtb', .95); } } K.box(-.5, .5, .3, .34, -.5, .5, '#2f4a4c', 't'); });
K.cyl(-18, -1.6 + G, G, G + 1.5, 1.05, 1.15, 10, '#b89f66', { cap: false }); K.cyl(-18, -1.45, G + 1.5, G + 2.9, 1.35, .1, 10, '#a88f59', { under: true });
for (const [x, z] of [[1.4, 15], [6.4, 13], [-6.8, 4.2], [7.6, -4]]) { K.box(x - .22, x + .22, G, G + .12, z - .22, z + .22, STONE, 'nsewt'); K.box(x - .1, x + .1, G + .12, G + .7, z - .1, z + .1, STONE, 'nsew'); for (const [a, c] of [[[-.15, .15], [.15, .15]], [[.15, .15], [.15, -.15]], [[.15, -.15], [-.15, -.15]], [[-.15, -.15], [-.15, .15]]]) K.glow([x + a[0], G + .7, z + a[1]], [x + c[0], G + .7, z + c[1]], [x + c[0], G + .96, z + c[1]], [x + a[0], G + .96, z + a[1]], '#ffd792'); K.box(x - .24, x + .24, G + .96, G + 1.08, z - .24, z + .24, STONE, 'nsewtb'); }
for (const [x, z, h, hex] of [[-18.6, 17.6, 6.6, '#5b7a42'], [19, 17.2, 5.2, '#c9ae3c'], [2.2, -18, 7, '#4f7040'], [-1.4, 3, 3, '#c9ae3c'], [-19, -18.6, 6.4, '#5b7a42'], [-12.6, 16.6, 3.4, '#c9ae3c']]) K.tree(x, G, z, h, h * .31, { hex });
await K.save('lit-chuncheon-kimyoujeong');
