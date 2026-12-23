// Taebaek Paleozoic Natural History Museum: a white metal panel hall on a deck that the approach road runs under, a
// long green glass wing with projecting bays under a flat slab, the striped forecourt and the pole lined bridge head.
// Evidence and estimates: contributions/assets/eco-taebaek-paleozoic.json. Model +Z is the front, y = 0 the forecourt.
import { range, Resort } from './regional-landmarks/gangwon/ski-kit.mjs';
import { write } from './regional-landmarks/gangwon/hangul-strokes.mjs';

const s = new Resort('eco-taebaek-paleozoic', { seed: 2010, emissive: [.8, .86, .78] });
const C = { white: '#dfe3e5', joint: '#b9c0c4', deck: '#a4917c', deck2: '#8b7867', dark: '#2f3436', grey: '#a9b0ae', roof: '#a9b5ae', edge: '#8c9892', brick: '#a5583a', brick2: '#b9704b', pale: '#cbb695', rail: '#4b3630', pole: '#eceeec', stone: '#968b7e' };
const G = ['#4a8c7d', '#569888', '#407a6e', '#68a896'], D = 6.4;
const green = (x0, x1, y0, y1, z, n, m, fr = '#6d8a80') => {
  const w = (x1 - x0) / n, h = (y1 - y0) / m; s.face([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], fr);
  range(n, i => range(m, j => { const a = x0 + i * w + .06, b = x0 + (i + 1) * w - .06, c = y0 + j * h + .06, d = y0 + (j + 1) * h - .06, lit = s.rng() < .07; s.face([[a, c, z + .06], [b, c, z + .06], [b, d, z + .06], [a, d, z + .06]], lit ? '#a8d9c4' : G[s.rng() * 4 | 0], { glow: lit, shade: lit ? undefined : [.8, .8, 1.15, 1.15] }); }));
};
// Metal panels: one quiet tone per panel over a darker joint.
const panels = (x0, x1, y0, y1, z, w = 2.4, h = 1.1) => { const n = Math.round((x1 - x0) / w), m = Math.round((y1 - y0) / h); w = (x1 - x0) / n; h = (y1 - y0) / m; s.face([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], C.joint); range(n, i => range(m, j => s.face([[x0 + i * w + .03, y0 + j * h + .03, z + .03], [x0 + (i + 1) * w - .03, y0 + j * h + .03, z + .03], [x0 + (i + 1) * w - .03, y0 + (j + 1) * h - .03, z + .03], [x0 + i * w + .03, y0 + (j + 1) * h - .03, z + .03]], C.white, { vary: .035 }))); };

// Forecourt with pale sweeps in brick paving, on a retaining wall over the stream bank.
s.box(-29, -14, 31, 63, -.04, 17, C.stone, { lo: .6, skip: 'b' });
s.box(-38.6, -.05, 31, 10, .02, 17, '#77797a'); s.box(-16, -.05, 31.6, 34, .03, 15.6, C.brick);
for (const x of [-25, -18.5, -12, -5.5]) s.face(range(7, i => [x + 1.6 + 1.1 * Math.sin(i / 6 * 3), .06, 39 - i * 2.4]).concat(range(7, i => [x - 1.4 + 1.1 * Math.sin((6 - i) / 6 * 3), .06, 39 - (6 - i) * 2.4])), C.pale, { vary: .05 });
s.box(-52, -.05, 31, 16, .04, 16, '#6f7a4e');
// Deck over the road: slab, stepped fascia, columns, dark undercroft and the back wall.
s.box(-32, D - 1.5, 4.8, 57.4, D, 38.4, C.deck, { bottom: true, skip: 'b' }); s.box(-32, D - .5, 5, 58.4, D + .12, 39.4, C.deck, { bottom: true, skip: 'b' });
s.box(-32, D + .1, 18, 56, D + .16, 11.4, C.brick2); s.box(-55, D + .1, -1, 10, D + .15, 26, '#8b8a72');
for (let i = 0; i < 11; i++) { const x = -59 + i * 5.4; if (x > -44 && x < -33) continue; s.box(x, 0, 22.6, .9, D - 1.5, .9, C.deck2, { lo: .7, top: false }); s.box(x, 0, 16.4, .8, D - 1.5, .8, C.deck2, { lo: .6, top: false }); }
s.box(-32, -8, 4, 57, D - 1.5, 17, '#4a443e', { lo: .6, skip: 'b' }); s.box(-38.4, 0, 12.6, 9.6, 4.6, .3, '#171a1c');
range(4, i => s.box(-56 + i * 3, 1, 12.6, 2.2, 3.9, .2, '#363b3d')); s.glazing(-26, -8, .2, 4.4, 9, 2, { z: 12.6, lit: .4 });
s.box(-3.6, -8, 5, 1, D - .5, 38, C.deck2, { lo: .6 }); s.box(-60.4, -8, 5, 1, D - .5, 38, C.deck2, { lo: .6 });
for (const y of [.55, 1.05]) s.bar([-60.4, D + y, 24.4], [-3.6, D + y, 24.4], .06, .06, C.rail); range(30, i => s.box(-60.2 + i * 1.94, D + .1, 24.4, .07, D + 1.05, .07, C.rail, { skip: 'b' }));

// West hall.
{ const x0 = -49.5, x1 = -13.5, z0 = -14, z1 = 12, T = 17.2;
  s.box((x0 + x1) / 2, D, (z0 + z1) / 2, x1 - x0, T, z1 - z0, C.white, { skip: 'fr', lo: .9 }); panels(x0, x1, D + 1.4, T, z1);
  s.at(x1, 0, (z0 + z1) / 2, Math.PI / 2, () => panels(-13, 13, D, T, 0)); s.at(x0, 0, (z0 + z1) / 2, -Math.PI / 2, () => panels(-13, 13, D, T, .02));
  // Base strip of glass, ribbon window, tall louvre bay and the high slots.
  s.at(0, 0, z1, 0, () => {
    s.box((x0 + x1) / 2, D, .05, x1 - x0, D + 1.4, .1, C.dark, { top: false }); green(-38.6, -14, D + .3, D + 3.2, .1, 14, 2);
    s.face([[-39.2, D + .2, .09], [-34, D + .2, .09], [-34, T - 3.4, .09], [-39.2, T - 3.4, .09]], '#3b4144'); green(-39, -34.2, D + .3, D + 3.6, .12, 3, 2); range(7, i => s.box(-36.6, D + 4 + i * .55, .16, 5, D + 4.2 + i * .55, .18, '#6f787b', { skip: 'b' }));
    range(5, i => s.box(-28.5, D + 6.6 + i * .3, .1, 7, D + 6.78 + i * .3, .14, '#474e51', { skip: 'b' }));
    s.box((x0 + x1) / 2, T - .02, -.3, x1 - x0 + .4, T + .35, 1, C.joint, { bottom: true });
    write(s, '태백고생대자연사박물관', -36.5, T - 2.1, .12, 1.15, C.dark);
  });
  // Raking side screen on the west edge, roof plant and the slatted frame.
  for (const z of [z0 + .4, z1 - .4]) s.bar([x0 - 4.4, D, z], [x0 - 5.6, T - .6, z], .35, .5, C.grey); s.bar([x0 - 5.6, T - .6, z0 + .4], [x0 - 5.6, T - .6, z1 - .4], .4, .5, C.grey);
  range(9, i => s.bar([x0 - 5.6, T - .5, z0 + 1.6 + i * 2.8], [x0, T - .2, z0 + 1.6 + i * 2.8], .3, .35, C.pole));
  s.box((x0 + x1) / 2, T, -1, x1 - x0 - 1, T + .06, z1 - z0 - 1.4, '#a5aca8');
  for (const [x, z, w, d] of [[-43, -7.6, 8, 6], [-26, -7.4, 8.5, 5.5], [-32, 6.4, 26, 4]]) { s.box(x, T, z, w, T + 1.1, d, '#5d6769'); range(Math.round(w / 1.1), i => s.box(x - w / 2 + .5 + i * 1.1, T + 1.1, z, .5, T + 1.25, d, '#848e8f', { skip: 'fb' })); }
}
// Low glass link between the two halls.
s.box(-8.6, -8, -4, 10.4, 12.6, 18, C.grey, { skip: 'f', lo: .7 }); green(-13.5, -3.6, D + .1, 12.4, 5, 5, 3); s.box(-8.6, 12.6, -3.6, 10.6, 13, 19, C.roof, { bottom: true });
range(4, i => s.box(-12 + i * 2.4, 13, -6, .8, 13.7, 10, '#6c7675'));

// East wing: glass front in deep bays, oversailing slab above.
{ const x0 = -3.6, x1 = 53.4, z0 = -18, z1 = 1.2, B = 4.6, T = 15.6;
  s.box((x0 + x1) / 2, -8, (z0 + z1) / 2, x1 - x0, T, z1 - z0, C.grey, { skip: 'fr', lo: .7 }); s.box((x0 + x1) / 2, -9, 1.2, x1 - x0, B, 13.6, C.stone, { lo: .55, skip: 'b' });
  s.box((x0 + x1) / 2, B - .4, 1.4, x1 - x0 + .6, B, 14.4, C.deck, { bottom: true, skip: 'b' });
  green(x0, x1, B, T - .4, z1, 36, 5); s.at(x1, 0, (z0 + z1) / 2, Math.PI / 2, () => { s.box(0, -8, -.2, 19.2, B + 1, .4, C.stone, { skip: 'b' }); green(-9.6, 9.6, B + 1, T - .4, .02, 9, 4); });
  range(8, i => { const x = x0 + 4.2 + i * 7.05, h = T - 1.6; s.at(x, 0, z1, 0, () => { s.box(0, B, 2.7, 4.2, h, 5.4, '#4a8676', { skip: 'fbrl', top: false }); s.at(0, 0, 5.4, 0, () => green(-2.1, 2.1, B, h, 0, 3, 5)); for (const k of [-1, 1]) s.at(k * 2.1, 0, 2.7, k * Math.PI / 2, () => green(-2.7, 2.7, B, h, 0, 3, 5)); s.box(0, h, 2.8, 4.7, h + .35, 6, C.pole, { bottom: true }); }); s.box(x + 3.5, B, z1 + 1.1, .22, T - .4, 2.2, C.white, { skip: 'b' }); });
  s.face([[x0 + 1.4, T + .45, z1 + 1.6], [x1 + .6, T + .45, z1 + .4], [x1 + .6, T + .45, z0 - .4], [x0 + .4, T + .45, z0 - .4]], C.roof);
  s.box((x0 + x1) / 2 + .6, T - .4, (z0 + z1) / 2 + .4, x1 - x0 - .4, T + .4, z1 - z0 + 1.6, C.edge, { bottom: true });
  for (const [x, z, w, d] of [[12, -10, 5, 3], [36, -12, 7, 3.4]]) s.box(x, T + .4, z, w, T + 1.5, d, '#7c8784');
}
// Ramp and steps from the forecourt up to the wing terrace.
range(14, i => s.box(1.6, -8, 23 - i * 1.05, 8, .16 + i * .33, 1.08, C.pale, { vary: .05, skip: 'b' })); for (const x of [-2.6, 5.8]) s.bar([x, 1, 23.4], [x, B0(), 9.2], .08, .08, C.rail);
function B0() { return 5.7; }
// Bridge head: brown rails and paired rows of white poles tied in short groups.
const cx = z => -38.2 - (z - 41) * .08;
for (const k of [-1, 1]) {
  const P = range(15, i => { const z = 27 + i * 2.6; return [cx(z) + k * 7.2, z]; }), hgt = i => 7.6 + Math.sin(i * .35) * 2.2;
  P.forEach(([x, z], i) => { s.turn(x, z, [[-9, .2], [hgt(i), .2]], C.pole, { sides: 6 }); if (i % 3 !== 2 && i < 14) s.bar([x, hgt(i) - 2.2, z], [P[i + 1][0], hgt(i) - 2.2, P[i + 1][1]], .16, .2, C.pole); });
  const a = P[0], b = P[14], q = k * -.6; s.bar([a[0] + q, -.35, a[1]], [b[0] + q, -.35, b[1]], .5, .9, C.stone); for (const y of [.4, .75, 1.1]) s.bar([a[0] + q, y, a[1]], [b[0] + q, y, b[1]], .1, .13, C.rail); range(19, i => { const z = 27 + i * 2.02; s.box(cx(z) + k * 6.6, 0, z, .24, 1.25, .24, C.rail, { skip: '' }); });
  range(3, i => { const z = 33.6 + i * 13; if (z < 66) s.box(cx(z) + k * 6.6, -14, z, .9, -.7, 1.2, C.stone, { lo: .6 }); });
}
await s.save();
