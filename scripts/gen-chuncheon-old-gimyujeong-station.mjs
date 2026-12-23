// The preserved former Gimyujeong (Sinnam) station: a cream gabled house under orange roof tiles with a long wing,
// its station park and the retired train beyond the lane. +Z faces the old track, where the entrance is.
import { createKit, lerp } from './regional-landmarks/gangwon/chuncheon-kit.mjs';

const K = createKit({ seed: 1939, emissive: [.84, .62, .32] });
const WALL = '#e6d6b4', TRIM = '#84b3c4', GREEN = '#2f5a57', WOOD = '#6b4b35', STONE = '#a7a49c', ROOF = '#d26f3f', RIDGE = '#c05f33', F = .22, H = 3.25;
const wall = (a, c, holes) => K.face(a, c, F, w => { // holes: [x0, x1, y0, y1, 'door' | 'window' | 'ticket']
  let x = 0;
  for (const [x0, x1, y0, y1, kind] of [...holes, [w, w, 0, 0, null]]) {
    if (x0 > x) K.q([x, 0, 0], [x0, 0, 0], [x0, H, 0], [x, H, 0], WALL); x = x1; if (!kind) continue;
    if (y0 > 0) K.q([x0, 0, 0], [x1, 0, 0], [x1, y0, 0], [x0, y0, 0], WALL); K.q([x0, y1, 0], [x1, y1, 0], [x1, H, 0], [x0, H, 0], WALL);
    for (const s of [x0, x1]) { K.q([s, y0, 0], [s, y0, -.18], [s, y1, -.18], [s, y1, 0], WALL, .7); K.box(s - .06, s + .06, y0 - .06, y1 + .06, -.05, .06, TRIM, 'sewt'); }
    K.box(x0 - .1, x1 + .1, y1, y1 + .12, -.18, .09, TRIM, 'stbew'); K.box(x0 - .1, x1 + .1, y0 - .1, y0, -.18, .1, TRIM, 'stew');
    const g = [[x0, y0, -.18], [x1, y0, -.18], [x1, y1, -.18], [x0, y1, -.18]], n = Math.max(2, Math.round((x1 - x0) / .55));
    if (kind === 'door') { K.q([x0, y0, -.17], [x1, y0, -.17], [x1, y0 + .75, -.17], [x0, y0 + .75, -.17], TRIM, .8); K.glow([x0, y0 + .75, -.18], [x1, y0 + .75, -.18], [x1, y1, -.18], [x0, y1, -.18], '#cbb68c', .5); } else kind === 'lit' ? K.glow(...g, '#d6ac6c', .6) : K.q(...g, '#37474d');
    for (let i = 0; i <= n; i++) { const m = lerp(x0, x1, i / n); K.box(m - .03, m + .03, y0, y1, -.17, -.1, TRIM, 's'); } for (const t of [.36, .7]) K.box(x0, x1, lerp(y0, y1, t) - .025, lerp(y0, y1, t) + .025, -.17, -.11, TRIM, 's');
  }
  K.box(0, w, -1.4, .32, 0, .05, '#cdbd9c', 'st');
});

const win = (a, c = a + .85) => [a, c, .95, 2.35, K.rng() < .4 ? 'lit' : 'window'];
// gabled entrance block, long wing in two parts
wall([-10, -4], [-10, 3.4], [win(1.6, 2.6), win(3.1, 4.1)]); wall([-5, -4], [-10, -4], [win(1, 2), win(3, 4)]);
wall([-10, 3.4], [-9, 3.4], []); wall([-5.7, 3.4], [-5, 3.4], []); wall([-9, 1.9], [-5.7, 1.9], [[.2, 1.5, .02, 2.4, 'door'], win(2.05, 3)]);
for (const [x, a, c] of [[-9, 3.4, 1.9], [-5.7, 1.9, 3.4]]) K.face([x, a], [x, c], F, w => K.q([0, 0, 0], [w, 0, 0], [w, H, 0], [0, H, 0], WALL, .8));
wall([-5, 3], [2.6, 3], [win(.35, 1.2), win(1.45, 2.3), win(3.4, 4.2), [5.6, 6.5, 1.5, 2.3, 'window']]); wall([2.6, 2.7], [10, 2.7], [win(1.2, 2.1), [4.6, 5.6, .02, 2.3, 'door']]);
wall([10, 2.7], [10, -2.9], []); wall([10, -2.9], [2.6, -2.9], [win(1, 1.9), win(3, 3.9), win(5, 5.9)]); wall([2.6, -3.2], [-5, -3.2], [win(1, 1.9), [3, 4.2, .02, 2.4, 'door'], win(5.4, 6.3)]);
const roof = { upEnd: 0, sag: 0, pitch: .36, segs: 2, hex: ROOF, under: WOOD, rafter: WOOD, board: GREEN, wall: WALL, ridgeH: .16, ridgeHex: RIDGE };
K.in(-7.5, 0, -.3, Math.PI / 2, () => K.gable({ ...roof, hx: 4.35, hz: 3.05, eave: F + 2.95, ridge: F + 6.1, rafters: 1.3, wallX: 3.71, plate: F + 3 }));
K.in(-1.3, 0, -.1, 0, () => K.gable({ ...roof, hx: 4.1, hz: 3.75, eave: F + 2.95, ridge: F + 5.05, rafters: 1.3 })); K.in(6.4, 0, -.1, 0, () => K.gable({ ...roof, hx: 3.95, hz: 3.4, eave: F + 2.85, ridge: F + 4.75, rafters: 1.3, wallX: 3.61, plate: F + 2.85 }));
// tiled lean-to over the porch, blue post, violet railings, station name board
K.slope(u => [lerp(-10.2, -4.6, u), F + 2.62, 4.75], u => [lerp(-10.2, -4.6, u), F + 3.3, 3.42], 5.6, { sag: 0, segs: 1, pitch: .36, hex: ROOF, eave: RIDGE });
K.q([-10.2, F + 2.5, 4.72], [-10.2, F + 3.16, 3.42], [-4.6, F + 3.16, 3.42], [-4.6, F + 2.5, 4.72], '#b9cdd0', .55); K.box(-10.15, -4.65, F + 2.36, F + 2.5, 4.5, 4.62, TRIM, 'nsewb');
for (const x of [-9.9, -7.55, -4.9]) { K.box(x - .07, x + .07, F, F + 2.4, 4.49, 4.63, TRIM, 'nsew'); K.cyl(x, 4.56, 0, F + .35, .17, .15, 8, '#8d7fa3'); }
for (const [a, c] of [[-9.8, -8.6], [-6.4, -5]]) { for (const y of [.12, .92]) K.box(a, c, F + y, F + y + .05, 4.53, 4.59, '#9c8db3', 'nstb'); for (let i = 0; i <= 8; i++) { const x = lerp(a, c, i / 8); K.box(x - .015, x + .015, F + .12, F + .92, 4.55, 4.58, '#9c8db3', 'nsew'); } }
K.box(-10.3, -4.5, -1.5, F, 3.3, 5.1, '#cfc7b8', 'sewt'); K.box(-9, -5.7, -1.5, F, 1.8, 3.4, '#bdb3a2', 't');
K.in(-7.5, F + 3.62, 3.62, 0, () => { K.box(-1.05, 1.05, 0, .92, -.2, .06, '#2f7fae', 'nsewtb'); K.box(-1.09, 1.09, .92, 1.02, -.2, .08, '#c79a55', 'nsewtb'); K.sign('김유정', 0, .34, .44, .09, '#f4f6f4', { gap: .25, weight: .1 }); K.box(-.7, .7, .13, .18, .06, .08, '#d9e6ea', 's'); });
K.box(.3, 1.4, F + 4.3, F + 6.1, -.6, .4, '#7fa99b', 'nsewt'); K.box(.2, 1.5, F + 6.1, F + 6.22, -.7, .5, '#6d9688', 'nsewtb');
for (const x of [-9.85, -4.85, 2.55, 9.85]) K.cyl(x, x < -5 ? 3.5 : 3.1, 0, F + 2.9, .055, .055, 6, RIDGE, { cap: false });
for (let i = 0; i < 6; i++) for (const s of [1, -1]) K.beam([10.12, F + .2 + i * .42 + (s < 0 ? .42 : 0), -2.4 + 4.4 * (s > 0 ? 0 : 1)], [10.12, F + .2 + i * .42 + (s > 0 ? .42 : 0), 2], .04, .04, '#5b4232');
// paved station park, planting beds, benches under a pergola, pine trees
K.box(-19, 17, -3.5, .02, -8.2, 10.4, '#aaa79f', 'nsewt'); for (let i = 0; i < 8; i++) K.box(-19, 17, .02, .035, -7.4 + i * 2.4, -7.3 + i * 2.4, '#8f8c85', 't');
for (const [x0, x1, z0, z1] of [[-13.6, -10.7, -2.4, 3.2], [-19, -11, 6.4, 9.6], [-3.2, 9.5, 6.2, 9.8], [-15, -10.5, -7.8, -6], [-4, 1, -7.8, -6], [7, 12, -7.8, -6]]) { K.box(x0, x1, .02, .2, z0, z1, STONE, 'nsewt'); K.box(x0 + .15, x1 - .15, .2, .28, z0 + .15, z1 - .15, '#6f8b48', 'nsewt'); }
for (const [x, z, h, p] of [[-14.5, 8, 4.6, 1], [-2, 8.2, 4.4, 1], [2.2, 8.4, 4.8, 1], [8, 7.8, 7.4, 0], [-13, -6.9, 6, 0], [9.5, -6.9, 6.4, 0], [-1.5, -6.9, 5.4, 0]]) K.tree(x, .1, z, h, h * .3, { hex: p ? '#4c6f3f' : '#6d8a45' });
for (const x of [3.6, 8.8]) for (const z of [5.4, 6.8]) K.box(x - .1, x + .1, 0, 2.5, z - .1, z + .1, '#4a3528', 'nsew'); for (let i = 0; i < 8; i++) K.box(3.2 + i * .84, 3.32 + i * .84, 2.5, 2.64, 5, 7.2, '#4a3528', 'nsewb');
for (const y of [.42, .7, .9]) K.box(3.9, 8.5, y, y + .06, y > .5 ? 6.5 : 6, 6.56, '#5a4030', 'nstb'); for (const x of [4.2, 6.2, 8.2]) K.box(x - .04, x + .04, 0, .9, 6.1, 6.5, '#3c3f41', 'ewsn');
// old track beside the park with a timber crossing
const track = (x0, x1, z, y) => { K.box(x0, x1, y - 3.4, y, z - 1.7, z + 1.7, '#857b6d', 'nsewt'); const n = Math.round((x1 - x0) / 1.2); for (let i = 0; i < n; i++) { const x = x0 + .3 + i * 1.2; K.box(x, x + .3, y, y + .12, z - 1.2, z + 1.2, '#5b4836', 'ewt', .8 + K.rng() * .4); } for (const r of [-.75, .75]) K.box(x0, x1, y + .12, y + .27, z + r - .04, z + r + .04, '#8a6a55', 'nst'); };
track(-19, 14, 13, -.35); for (let i = 0; i < 9; i++) K.box(-9.8, -5.2, -.3, .02, 11.4 + i * .36, 11.72 + i * .36, '#6a5341', 'nsewt', .85 + K.rng() * .3);
// retired train across the lane: two coaches and a diesel locomotive
{
  const TY = -1.15, zc = 29.3; track(-37.5, 27.5, zc, TY - .27);
  const coach = x => K.in(x, TY, zc, 0, () => {
    const L = 10.2, W = 1.42, sec = [[-W, .95], [-W, 2.95], [-1.2, 3.45], [-.6, 3.75], [.6, 3.75], [1.2, 3.45], [W, 2.95], [W, .95]];
    for (let i = 1; i < sec.length; i++) { const [z0, y0] = sec[i - 1], [z1, y1] = sec[i]; if (Math.abs(z0) === W && z0 === z1) continue; K.q([-L, y0, z0], [L, y0, z0], [L, y1, z1], [-L, y1, z1], '#8d8f8d'); }
    for (const e of [-L, L]) { K.q([e, .95, -W], [e, .95, W], [e, 2.95, W], [e, 2.95, -W], '#c9482f'); K.q([e, 2.95, -W], [e, 2.95, W], [e, 3.7, .7], [e, 3.7, -.7], '#c9482f'); K.box(e - .05, e + .05, .98, 2.95, -.45, .45, '#4b5356', 'ew'); }
    for (const s of [-1, 1]) K.in(0, 0, 0, s > 0 ? 0 : Math.PI, () => {
      const y = [[.95, 1.45, '#d3d0c6'], [1.45, 1.62, '#c9482f'], [2.45, 2.62, '#c9482f'], [2.62, 2.95, '#d3d0c6']]; for (const [a, c, h] of y) K.q([-L, a, W], [L, a, W], [L, c, W], [-L, c, W], h);
      for (let i = 0; i < 9; i++) { const a = -8.1 + i * 1.83, c = a + 1.5; K.q([a + 1.5, 1.62, W], [a + 1.83, 1.62, W], [a + 1.83, 2.45, W], [a + 1.5, 2.45, W], '#d3d0c6'); const g = [[a, 1.62, W - .05], [c, 1.62, W - .05], [c, 2.45, W - .05], [a, 2.45, W - .05]]; K.rng() < .6 ? K.glow(...g, '#d9b676', .55) : K.q(...g, '#33444c'); }
      for (const d of [-1, 1]) { K.box(d * 9.15 - .42, d * 9.15 + .42, 1, 2.85, W - .02, W + .03, '#a5482f', 'sewt'); K.q([d * 9.15 - .24, 1.9, W + .04], [d * 9.15 + .24, 1.9, W + .04], [d * 9.15 + .24, 2.6, W + .04], [d * 9.15 - .24, 2.6, W + .04], '#33444c'); for (const q of [d * 8.4, d * 9.9]) K.q([q - .33, 1.62, W], [q + .33, 1.62, W], [q + .33, 2.45, W], [q - .33, 2.45, W], '#d3d0c6'); }
    });
    K.box(-L, L, .7, .95, -1.2, 1.2, '#3b4043', 'nsewb'); for (const b of [-6.8, 6.8]) { K.box(b - 1.5, b + 1.5, .32, .7, -.95, .95, '#33383b', 'nsew'); for (const w of [-1.05, 1.05]) for (const z of [-.76, .76]) K.in(b + w, .43, z, 0, () => { const n = 8; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, c = (i + 1) / n * Math.PI * 2; K.q([0, 0, z > 0 ? .07 : -.07], [Math.cos(a) * .43, Math.sin(a) * .43, z > 0 ? .07 : -.07], [Math.cos(c) * .43, Math.sin(c) * .43, z > 0 ? .07 : -.07], [0, 0.001, z > 0 ? .07 : -.07], '#4a4f52'); } }); }
    for (const v of [-6, -2, 2, 6]) K.box(v - .5, v + .5, 3.72, 3.9, -.4, .4, '#7b7e7d', 'nsewt');
  });
  coach(15); coach(-6.6);
  K.in(-27.4, TY, zc, 0, () => {
    K.box(-8, 8, .7, 1.25, -1.35, 1.35, '#3a3f43', 'nsewb'); K.box(-7.2, 2.6, 1.25, 3.4, -.95, .95, '#2f5f9c', 'nsewt'); K.box(2.6, 5.4, 1.25, 4, -1.4, 1.4, '#2f5f9c', 'nsewt'); K.box(5.4, 7.6, 1.25, 2.7, -.95, .95, '#2f5f9c', 'nsewt'); K.box(-8, 8, 1.25, 1.42, -1.38, 1.38, '#d8c24a', 'nsew');
    for (const s of [-1.42, 1.42]) { K.box(3, 5, 2.6, 3.5, Math.min(s, s * .99), Math.max(s, s * .99), '#2b3a42', 'ns'); for (let i = 0; i < 6; i++) K.box(-6.8 + i * 1.5, -5.7 + i * 1.5, 1.6, 3, s * .68 - .01, s * .68 + .01, '#254b7c', 'ns'); K.rail([[-7.8, 1.42, s * .93], [2.4, 1.42, s * .93]], .95, '#d8dbd8', { step: 2, bars: 2, r: .02 }); }
    for (const x of [2.58, 5.42]) K.box(x - .01, x + .01, 2.6, 3.5, -1.1, 1.1, '#2b3a42', 'ew'); for (const b of [-5.2, 5.2]) K.box(b - 1.9, b + 1.9, .1, .75, -1, 1, '#2d3134', 'nsew'); K.glow([7.62, 2.2, -.3], [7.62, 2.2, .3], [7.62, 2.5, .3], [7.62, 2.5, -.3], '#ffe9bf');
    for (const x of [-4, -1]) K.box(x - .6, x + .6, 3.4, 3.6, -.5, .5, '#24456f', 'nsewt');
  });
}
for (const [x, z] of [[-12, 5.6], [12, 5.6]]) { K.cyl(x, z, 0, 3.2, .06, .05, 8, '#3f4648', { cap: false }); K.cyl(x, z, 3.2, 3.6, .16, .2, 8, '#3f4648', { cap: false, k: .5 }); K.glow([x - .2, 3.22, z + .21], [x + .2, 3.22, z + .21], [x + .22, 3.58, z + .21], [x - .22, 3.58, z + .21], '#ffe3ab'); K.cyl(x, z, 3.6, 3.85, .32, .04, 8, '#3f4648', { under: true }); }
await K.save('chuncheon-old-gimyujeong-station');
