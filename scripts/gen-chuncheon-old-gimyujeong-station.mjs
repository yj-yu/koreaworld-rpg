// The preserved former Gimyujeong (Sinnam) station of 1939 with its platform, siding and two retired coaches.
// +Z faces the village; the platform is behind. Sizes, openings and colours are estimated.
import { createKit, lerp } from './regional-landmarks/gangwon/chuncheon-kit.mjs';

const K = createKit({ seed: 1939, emissive: [.84, .62, .32] });
const WALL = '#ddd6c5', TRIM = '#5b7580', WOOD = '#6b4b35', STONE = '#8f887c', ROOF = '#4a5560', F = .4;
const X0 = -7.4, X1 = 5.8, Z0 = -3.1, Z1 = 3.1, H = 3.15;
K.box(X0 - .6, X1 + .6, -2.5, F - .14, Z0 - .7, Z1 + .9, STONE, 'nsewt'); K.box(X0 - .1, X1 + .1, F - .14, F + .5, Z0 - .1, Z1 + .1, '#a09788', 'nsewt');
const wall = (a, c, holes) => K.face(a, c, F, w => { // holes: [x0, x1, y0, y1, 'door' | 'window' | 'ticket']
  let x = 0;
  for (const [x0, x1, y0, y1, kind] of [...holes, [w, w, 0, 0, null]]) {
    if (x0 > x) K.q([x, 0, 0], [x0, 0, 0], [x0, H, 0], [x, H, 0], WALL); x = x1; if (!kind) continue;
    if (y0 > 0) K.q([x0, 0, 0], [x1, 0, 0], [x1, y0, 0], [x0, y0, 0], WALL); K.q([x0, y1, 0], [x1, y1, 0], [x1, H, 0], [x0, H, 0], WALL);
    for (const s of [x0, x1]) { K.q([s, y0, 0], [s, y0, -.18], [s, y1, -.18], [s, y1, 0], WALL, .7); K.box(s - .06, s + .06, y0 - .06, y1 + .06, -.05, .06, TRIM, 'sewt'); }
    K.box(x0 - .1, x1 + .1, y1, y1 + .12, -.18, .09, TRIM, 'stbew'); K.box(x0 - .1, x1 + .1, y0 - .1, y0, -.18, .1, TRIM, 'stew');
    const g = [[x0, y0, -.18], [x1, y0, -.18], [x1, y1, -.18], [x0, y1, -.18]], n = Math.max(2, Math.round((x1 - x0) / .55));
    if (kind === 'door') { K.q([x0, y0, -.17], [x1, y0, -.17], [x1, y0 + .75, -.17], [x0, y0 + .75, -.17], TRIM, .8); K.glow([x0, y0 + .75, -.18], [x1, y0 + .75, -.18], [x1, y1, -.18], [x0, y1, -.18], '#d6ac6c', .6); } else kind === 'lit' ? K.glow(...g, '#d6ac6c', .6) : K.q(...g, '#37474d');
    for (let i = 0; i <= n; i++) { const m = lerp(x0, x1, i / n); K.box(m - .03, m + .03, y0, y1, -.17, -.1, TRIM, 'sew'); } for (const t of [.36, .7]) K.box(x0, x1, lerp(y0, y1, t) - .025, lerp(y0, y1, t) + .025, -.17, -.11, TRIM, 'stb');
  }
  K.box(0, w, 0, .75, 0, .05, '#8f8c80', 'st');
});
wall([X0, Z1], [X1, Z1], [[1, 2.5, .95, 2.3, 'lit'], [3.3, 4.8, .95, 2.3, 'window'], [6.2, 8, .02, 2.35, 'door'], [9.3, 10.8, .95, 2.3, 'lit'], [11.4, 12.5, .95, 2.3, 'window']]);
wall([X1, Z0], [X0, Z0], [[1, 2.5, .95, 2.3, 'window'], [4.9, 6.9, .02, 2.35, 'door'], [7.7, 9.2, .95, 2.3, 'lit'], [10.4, 11.9, .95, 2.3, 'window']]);
wall([X1, Z1], [X1, Z0], [[1.1, 2.5, .95, 2.3, 'lit'], [3.7, 5.1, .95, 2.3, 'window']]); wall([X0, Z0], [X0, Z1], [[2.3, 3.9, .95, 2.3, 'window']]);
K.box(X0, X1, F + H - .1, F + H + .1, Z0, Z1, '#8a8274', 'nsew', .8);
K.gable({ hx: 7.5, hz: 4.15, eave: F + H - .3, ridge: F + H + 2.45, upEnd: 0, sag: .02, pitch: .42, segs: 4, hex: ROOF, rafters: .75, rafter: WOOD, under: WOOD, board: TRIM, wall: WALL, wallX: 6.62, plate: F + H - .1, ridgeH: .2, ridgeHex: '#39424a' });
// cross gable over the front door with the name board
K.in(-.3, 0, 3.2, Math.PI / 2, () => K.gable({ hx: 2, hz: 1.75, eave: F + 2.75, ridge: F + 4.45, upEnd: 0, sag: .01, pitch: .4, segs: 3, hex: ROOF, rafters: .7, rafter: WOOD, under: WOOD, board: TRIM, wall: WALL, wallX: 1.55, plate: F + 2.75, ridgeH: .16, ridgeHex: '#39424a' }));
for (const x of [-1.65, 1.05]) { K.box(x - .1, x + .1, F - .1, F + 2.75, 4.55, 4.75, WOOD, 'nsew'); K.box(x - .2, x + .2, F - .4, F, 4.45, 4.85, STONE, 'nsewt'); K.beam([x, F + 2.1, 4.65], [x + (x < 0 ? .55 : -.55), F + 2.7, 4.65], .09, .09, WOOD); }
K.beam([-1.9, F + 2.74, 4.65], [1.3, F + 2.74, 4.65], .16, .16, WOOD, 1, true); K.box(-1.9, 1.3, -1, F - .02, Z1 + .5, 5.3, '#a19a8d', 'sewt'); K.box(-1.6, 1, -1, F - .2, 5.3, 5.7, '#a8a194', 'sewt');
K.in(-.3, F + 2.5, 4.8, 0, () => { K.box(-1.12, 1.12, -.12, .6, -.05, .04, '#f0ead9', 'nsewtb'); K.sign('김유정역', 0, .03, .42, .06, '#22333d', { gap: .2 }); });
K.cyl(3.6, -1.2, F + H + 1.2, F + H + 3.3, .28, .25, 8, '#7e5a48'); K.cyl(3.6, -1.2, F + H + 3.3, F + H + 3.4, .34, .34, 8, '#5d5a55');
// platform canopy on timber posts
for (let i = 0; i < 6; i++) { const x = X0 + .5 + i * 2.44; K.box(x - .08, x + .08, -.4, F + 2.6, Z0 - 2.5, Z0 - 2.34, WOOD, 'nsew'); K.beam([x, F + 2.72, Z0 - 2.9], [x, F + 3.02, Z0], .1, .14, WOOD); K.beam([x, F + 1.9, Z0 - 2.42], [x, F + 2.75, Z0 - 1.5], .08, .08, WOOD); }
K.slope(u => [lerp(X1 + .4, X0 - .4, u), F + 2.85, Z0 - 3], u => [lerp(X1 + .4, X0 - .4, u), F + 3.2, Z0], 14, { sag: 0, segs: 2, pitch: .42, hex: ROOF, eave: TRIM });
K.q([X0 - .4, F + 2.76, Z0 - 3], [X1 + .4, F + 2.76, Z0 - 3], [X1 + .4, F + 3.08, Z0], [X0 - .4, F + 3.08, Z0], WOOD, .5);
// station yard and the old platform
K.box(-13, 38, -3, -.02, Z0 - .7, 9, '#a3957c', 'sewt'); K.box(-13, 38, -3, .1, -6.6, Z0 - .7, '#9c958a', 'nsewt');
for (let i = 0; i < 51; i++) K.box(-13 + i, -12.03 + i, .02, .16, -6.66, -6.2, '#c0b9ab', 'nstew', .9 + K.rng() * .2);
K.box(-13, 38, .1, .125, -6.05, -5.85, '#c9a43f', 't');
// siding: sleepers, rails, two coaches
{
  const zc = -8.6; K.box(-13, 52, -3, -.62, zc - 1.9, zc + 1.95, '#7b7368', 'nsewt');
  for (let i = 0; i < 92; i++) K.box(-12.7 + i * .7, -12.45 + i * .7, -.62, -.48, zc - 1.2, zc + 1.2, '#5b4836', 'nsewt', .8 + K.rng() * .4); for (const z of [-.75, .75]) K.box(-13, 52, -.48, -.32, zc + z - .04, zc + z + .04, '#7d5f4c', 'nst');
  const coach = x => K.in(x, -.32, zc, 0, () => {
    const L = 10.2, W = 1.42, sec = [[-W, .95], [-W, 2.95], [-1.2, 3.45], [-.6, 3.75], [.6, 3.75], [1.2, 3.45], [W, 2.95], [W, .95]];
    for (let i = 1; i < sec.length; i++) { const [z0, y0] = sec[i - 1], [z1, y1] = sec[i]; if (Math.abs(z0) === W && z0 === z1) continue; K.q([-L, y0, z0], [L, y0, z0], [L, y1, z1], [-L, y1, z1], '#8d8f8d'); }
    for (const e of [-L, L]) { K.q([e, .95, -W], [e, .95, W], [e, 2.95, W], [e, 2.95, -W], '#c9482f'); K.q([e, 2.95, -W], [e, 2.95, W], [e, 3.7, .7], [e, 3.7, -.7], '#c9482f'); K.box(e - .05, e + .05, .98, 2.95, -.45, .45, '#4b5356', 'ew'); }
    for (const s of [-1, 1]) K.in(0, 0, 0, s > 0 ? 0 : Math.PI, () => {
      const y = [[.95, 1.45, '#d3d0c6'], [1.45, 1.62, '#c9482f'], [2.45, 2.62, '#c9482f'], [2.62, 2.95, '#d3d0c6']]; for (const [a, c, h] of y) K.q([-L, a, W], [L, a, W], [L, c, W], [-L, c, W], h);
      for (let i = 0; i < 12; i++) { const a = -8.1 + i * 1.37, c = a + 1.1; K.q([a + 1.1, 1.62, W], [a + 1.37, 1.62, W], [a + 1.37, 2.45, W], [a + 1.1, 2.45, W], '#d3d0c6'); const g = [[a, 1.62, W - .05], [c, 1.62, W - .05], [c, 2.45, W - .05], [a, 2.45, W - .05]]; K.rng() < .6 ? K.glow(...g, '#d9b676', .55) : K.q(...g, '#33444c'); }
      for (const d of [-1, 1]) { K.box(d * 9.15 - .42, d * 9.15 + .42, 1, 2.85, W - .02, W + .03, '#a5482f', 'sewt'); K.q([d * 9.15 - .24, 1.9, W + .04], [d * 9.15 + .24, 1.9, W + .04], [d * 9.15 + .24, 2.6, W + .04], [d * 9.15 - .24, 2.6, W + .04], '#33444c'); for (const q of [d * 8.4, d * 9.9]) K.q([q - .33, 1.62, W], [q + .33, 1.62, W], [q + .33, 2.45, W], [q - .33, 2.45, W], '#d3d0c6'); }
    });
    K.box(-L, L, .7, .95, -1.2, 1.2, '#3b4043', 'nsewb'); for (const b of [-6.8, 6.8]) { K.box(b - 1.5, b + 1.5, .32, .7, -.95, .95, '#33383b', 'nsew'); for (const w of [-1.05, 1.05]) for (const z of [-.76, .76]) K.in(b + w, .43, z, 0, () => { const n = 12; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, c = (i + 1) / n * Math.PI * 2; K.q([0, 0, z > 0 ? .07 : -.07], [Math.cos(a) * .43, Math.sin(a) * .43, z > 0 ? .07 : -.07], [Math.cos(c) * .43, Math.sin(c) * .43, z > 0 ? .07 : -.07], [0, 0.001, z > 0 ? .07 : -.07], '#4a4f52'); } }); }
    for (const v of [-6, -2, 2, 6]) K.box(v - .5, v + .5, 3.72, 3.9, -.4, .4, '#7b7e7d', 'nsewt');
  });
  coach(19.4); coach(40.4);
  for (const x of [13.5, 34.5]) for (let i = 0; i < 3; i++) K.box(x - .9, x + .9, .1, .28 + i * .2, -7.05 + i * .02 + (2 - i) * .3, -6.5 + (2 - i) * .3, WOOD, 'nsewt');
}
// platform name post, benches, fence, trees
K.in(9.8, .1, -5, Math.PI, () => { for (const x of [-1.1, 1.1]) K.box(x - .06, x + .06, 0, 2, -.06, .06, '#6d7778', 'nsewt'); K.box(-1.3, 1.3, 1.05, 1.95, -.05, .05, '#eeeade', 'nsewtb'); K.box(-1.3, 1.3, 1.05, 1.22, .05, .06, '#2d5e80', 'stb'); K.sign('김유정', 0, 1.36, .4, .07, '#22333d', { gap: .4 }); });
for (const x of [16, 22, -9.5]) { for (const y of [.52, .7, .88]) K.box(x - .9, x + .9, y, y + .06, -4.4 + (y - .5) * .2, y > .6 ? -4.3 + (y - .5) * .2 : -3.95, '#8a6440', 'nsewtb'); for (const d of [-.7, .7]) K.box(x + d - .05, x + d + .05, .1, .85, -4.35, -3.98, '#4d5354', 'nsew'); }
for (let i = 0; i < 24; i++) { const x = 10 + i * 1.2; K.box(x - .05, x + .05, -.1, 1.05, 8.7, 8.8, '#efe9da', 'nsewt'); if (i) for (const y of [.35, .8]) K.box(x - 1.2, x, y, y + .1, 8.72, 8.78, '#efe9da', 'nstb'); }
for (const [x, z, h] of [[14.5, 5.2, 7.5], [25, 4.4, 6.2], [33.5, 5.6, 6.8], [-10.4, 4.6, 5.2]]) K.tree(x, -.1, z, h, h * .29, { hex: '#54753e' });
for (let i = 0; i < 9; i++) K.cyl(-12 + i * 1.1 + (i > 3 ? 7 : 0), 7.6, -.1, .7, .55, .4, 7, '#55743f', { off: i });
for (const x of [-9.4, 7.4]) { K.cyl(x, 7, -.1, 3.2, .06, .05, 8, '#3f4648', { cap: false }); K.cyl(x, 7, 3.2, 3.6, .16, .2, 8, '#3f4648', { cap: false, k: .5 }); K.glow([x - .2, 3.22, 7.21], [x + .2, 3.22, 7.21], [x + .22, 3.58, 7.21], [x - .22, 3.58, 7.21], '#ffe3ab'); K.cyl(x, 7, 3.6, 3.85, .32, .04, 8, '#3f4648', { under: true }); }
await K.save('chuncheon-old-gimyujeong-station');
