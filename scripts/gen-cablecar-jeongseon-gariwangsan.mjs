// Gariwangsan cable car, lower station: the pier fronted boarding hall with its silver rope hood, the first towers of
// the line, and the bent visitor hall under dark pitched roofs with a big timber gable.
// Evidence and estimates: contributions/assets/cablecar-jeongseon-gariwangsan.json. The rope climbs toward -Z.
import { range, Resort } from './regional-landmarks/gangwon/ski-kit.mjs';
import { write } from './regional-landmarks/gangwon/hangul-strokes.mjs';

const s = new Resort('cablecar-jeongseon-gariwangsan', { seed: 1381, emissive: [.92, .7, .42] }), RY = 2.614;
const C = { roof: '#3d4245', seam: '#52585b', cream: '#ddd0b0', brick: '#9c5a45', brick2: '#ad6b53', timber: '#7b3f2a', timber2: '#8f5034', stone: '#8d877c', pebble: '#8b8376', granite: '#b3aea3', dark: '#24282a', silver: '#c9cfd2', steel: '#a4acaf', white: '#e6e8e8', blue: '#2a5a9c' };
const G = 3.1, ROPE = 6.1, TOWERS = [[-46, 5.1, 9.5], [-104, 17.1, 13], [-170, 39.6, 14]];
const pts = [[-16, ROPE], ...TOWERS.map(([z, g, h]) => [z, g + h]), [-200, 67]];
const rope = z => { if (z >= -16) return ROPE; let i = 0; while (i + 2 < pts.length && z < pts[i + 1][0]) i++; const [a, b] = [pts[i], pts[i + 1]], t = (a[0] - z) / (a[0] - b[0]); return a[1] + (b[1] - a[1]) * t - 4 * t * (1 - t) * (a[0] - b[0]) * .014; };

// Boarding hall on the mapped 24 x 36 m plan: three wide bays between brick piers on the arrival side.
const pebbled = (x0, x1, y0, y1, z = 0) => { s.face([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], C.pebble, { shade: [.6, .6, 1, 1] }); const n = Math.round((x1 - x0) * 1.1), m = Math.max(1, Math.round((y1 - y0) / .8)); range(n, i => range(m, j => { const x = x0 + (i + .5 + (j % 2) * .4 - .2) * (x1 - x0) / n, y = y0 + (j + .5) * (y1 - y0) / m, r = .24 + s.rng() * .12; s.face([[x - r, y - r * .3, z + .07], [x, y - r * .7, z + .07], [x + r, y - r * .2, z + .07], [x + r * .7, y + r * .6, z + .07], [x - r * .6, y + r * .6, z + .07]], ['#a79d8d', '#736c62', '#b5a68f', '#8e7a68'][s.rng() * 4 | 0], { vary: .1 }); })); };
{ const X = 12, Z0 = -5, Z1 = 18.4, H = 6.4, R = 3.4, zc = (Z0 + Z1) / 2, L = Z1 - Z0;
  s.box(0, -6, .4, 24.8, .06, 36.8, C.granite, { lo: .6 });
  s.at(X, 0, zc, Math.PI / 2, () => {
    s.face([[-L / 2, 4.3, 0], [L / 2, 4.3, 0], [L / 2, H, 0], [-L / 2, H, 0]], C.cream); s.box(0, 4.1, .2, L + .4, 4.4, .6, C.brick2, { bottom: true, skip: 'b' });
    range(4, i => { const x = -L / 2 + 1.3 + i * (L - 2.6) / 3; s.box(x, 0, .1, 2.6, 4.2, 1, i % 2 ? C.brick : C.brick2, { lo: .75, vary: .05 }); range(5, k => s.box(x, .7 + k * .75, .12, 2.64, .75 + k * .75, 1.02, '#7f4636', { skip: 'b', top: false })); });
    range(3, i => { const w = (L - 2.6) / 3, x = -L / 2 + 1.3 + (i + .5) * w; s.glazing(x - w / 2 + 1.2, x + w / 2 - 1.2, .1, 4.1, 4, 2, { z: -1.6, lit: .4, frame: C.dark }); s.face([[x - w / 2 + 1.2, .08, 0], [x + w / 2 - 1.2, .08, 0], [x + w / 2 - 1.2, .08, -1.6], [x - w / 2 + 1.2, .08, -1.6]], C.granite); });
    write(s, '가리왕산케이블카', -1, 5.35, .08, .95, C.blue, { gap: .12 }); s.box(0, 4.55, .05, 12, 4.62, .1, '#ffe2ae', { glow: true, skip: 'b' });
    for (const y of [.55, 1]) s.bar([-L / 2, y, 5], [L / 2 - 6, y, 5], .07, .07, C.timber); range(10, i => s.box(-L / 2 + i * 1.9, 0, 5, .1, 1.05, .1, C.timber)); s.box(0, -3, 3.4, L + 4, .05, 6.4, C.granite, { lo: .6 });
  });
  s.at(-X, 0, zc, -Math.PI / 2, () => { s.box(0, -4, -.1, L, H, .2, C.cream, { lo: .7, skip: 'b' }); range(5, i => s.glazing(-10 + i * 4.4, -7.4 + i * 4.4, 1.4, 3.8, 2, 1, { lit: .2, frame: C.dark })); pebbled(-L / 2, L / 2, -.5, .9, .12); });
  for (const [z, r] of [[Z1, 0], [Z0, Math.PI]]) s.at(0, 0, z, r, () => { s.face([[-X, -4, 0], [X, -4, 0], [X, H, 0], [0, H + R, 0], [-X, H, 0]], C.cream, { shade: [.7, .7, 1, 1, 1] }); s.box(0, H - .2, .06, X * 2, H + .1, .24, C.timber, { bottom: true, skip: 'b' }); if (!r) { s.glazing(-8, -2, .2, 3.6, 4, 2, { lit: .4, frame: C.dark }); s.glazing(2, 8, 1, 3.6, 4, 1, { lit: .3, frame: C.dark }); } });
  s.at(0, 0, zc, Math.PI / 2, () => s.gable(L / 2, X, H, R, { color: C.roof, trim: C.timber, wall: C.cream, pitch: 1.6, over: 1.7, window: false }));
}
// Silver rope hood behind it, open toward the line, with bullwheel and waiting cabins.
{ const sec = [[-5.2, 1], [-8, 1.02], [-13, 1.02], [-17, .96], [-19.4, .8]], prof = [[-6, 3.6], [-6.4, 5.4], [-5.8, 7.4], [-4, 8.8], [0, 9.4], [4, 8.8], [5.8, 7.4], [6.4, 5.4], [6, 3.6]], pt = ([x, y], [z, k]) => [x * k, 5.4 + (y - 5.4) * k, z];
  for (let i = 0; i + 1 < sec.length; i++) for (let k = 0; k + 1 < prof.length; k++) { const q = [pt(prof[k], sec[i]), pt(prof[k + 1], sec[i]), pt(prof[k + 1], sec[i + 1]), pt(prof[k], sec[i + 1])], win = k === 1 || k === 6; s.face(q, win ? '#4b5a63' : C.silver, { vary: .03, shade: k === 0 || k === 7 ? [.8, .8, .8, .8] : undefined }); s.face(q.map(p => [p[0] * .97, p[1] - .12, p[2]]).reverse(), '#6d7579', { shade: [.6, .6, .6, .6] }); }
  for (const z of [-7.5, -16]) for (const x of [-4.4, 4.4]) s.box(x, 0, z, .7, 4.6, 1, C.steel, { top: false }); for (const z of [-7.5, -16]) s.box(0, 4.4, z, 10.6, 5, .8, C.steel, { bottom: true });
  s.turn(0, -9, [[5.7, 3.1], [6.05, 3.1]], '#c79a35', { sides: 18 }); s.box(0, 5, -9, 1.2, 7, 1.2, C.dark); for (const k of [-1, 1]) s.bar([k * G, ROPE + .2, -6], [k * G, ROPE + .2, -19], .4, .4, C.dark); s.box(0, 0, -20.4, 13, .9, .3, C.steel);
}
function cabin(x, z) {
  s.at(x, rope(z) - 4.1, z, 0, () => {
    const a = [[-.85, .1], [-1.06, .9], [-1.02, 1.7], [-.8, 2.25]], W = i => a[i][0] * -1; range(3, i => { const p = W(i), q = W(i + 1), y0 = a[i][1], y1 = a[i + 1][1]; range(4, r => s.at(0, 0, 0, r * Math.PI / 2, () => s.face([[-p, y0, p], [p, y0, p], [q, y1, q], [-q, y1, q]], i === 2 && r % 2 ? C.white : '#15191c', { shade: [.9, .9, 1.4, 1.4] }))); });
    for (const k of [-1, 1]) for (const m of [-1, 1]) { s.bar([k * .86, .1, m * .86], [k * 1.08, .9, m * 1.08], .16, .16, C.white); s.bar([k * 1.08, .9, m * 1.08], [k * .82, 2.25, m * .82], .16, .16, C.white); }
    s.box(0, 2.2, 0, 1.66, 2.42, 1.66, C.white, { bottom: true }); s.box(0, 0, 0, 1.8, .14, 1.8, C.white, { bottom: true }); s.bar([0, 2.4, 0], [0, 3.9, .25], .12, .16, C.steel); s.box(0, 3.85, .1, .3, 4.2, 1, C.steel, { bottom: true });
  });
}
for (const [x, z] of [[-G, -8], [G, -13], [-G, -17], [-G, -30], [G, -72], [-G, -88], [G, -135], [-G, -150], [G, -188]]) cabin(x, z);
// Single tube towers with sheave trains, walkways and ladders.
for (const [z, g, h] of TOWERS) {
  const top = g + h; s.box(0, g - 5, z, 2.8, g + .7, 2.8, C.granite, { lo: .6 }); s.turn(0, z, [[g + .6, .95], [g + h * .5, .8], [top + .9, .58]], C.steel, { sides: 12 });
  s.box(0, top + .75, z, G * 2 + 1.6, top + 1.25, .6, C.silver, { bottom: true }); s.bar([-G, top + 2.3, z], [G, top + 2.3, z], .14, .14, C.silver);
  const sl = (rope(z - 3) - rope(z + 3)) / 6;
  for (const k of [-1, 1]) { const x = k * G; s.bar([x, top + .9, z], [x, top + 2.4, z], .16, .16, C.silver); s.bar([x, top + .25 - 2.6 * sl, z + 2.6], [x, top + .25 + 2.6 * sl, z - 2.6], .2, .34, C.dark, { ends: true }); s.box(x + k * .6, top + .95, z, .5, top + 1, 5.2, C.seam, { bottom: true }); s.bar([x + k * .8, top + 1.9, z + 2.6], [x + k * .8, top + 1.9, z - 2.6], .05, .05, C.steel); for (const d of [-2.5, 0, 2.5]) s.bar([x + k * .8, top + 1, z + d], [x + k * .8, top + 1.9, z + d], .05, .05, C.steel); }
  for (const x of [-.24, .24]) s.bar([x, g + .7, z + 1.1], [x, top + .7, z + .78], .05, .05, C.seam); range(Math.floor(h / 1.6), i => s.box(0, g + 1 + i * 1.6, z + 1 - .025 * i, .46, g + 1.05 + i * 1.6, .07, C.seam));
}
for (const k of [-1, 1]) { const Z = [-6, -16, ...range(26, i => -16 - 184 * (i + 1) / 26)]; range(Z.length - 1, i => { const a = Z[i], b = Z[i + 1]; for (const [v, w] of [[.05, 0], [0, .05]]) for (const f of [1, -1]) { const q = [[k * G - w, rope(a) - v, a], [k * G - w, rope(b) - v, b], [k * G + w, rope(b) + v, b], [k * G + w, rope(a) + v, a]]; s.face(f > 0 ? q : q.reverse(), C.dark); } }); }

// Visitor hall, in map axes on its mapped outline.
s.at(0, 0, 0, -RY, () => {
  const P = [[-55.7, -84.3], [-61.5, -74.6], [-75.6, -74.2], [-75.2, -63.8], [-56.9, -64.2], [-47.2, -56.1], [-49, -52.8], [-26.4, -46.7], [-17.6, -30.4], [-4.4, -37], [-13.2, -53.9], [-11.5, -57.4], [-43.5, -80]], y = 1, h = 9.6, F = 2.6;
  s.block(P, { y, skirt: 7, h, ground: F + 1.4, floor: 3.2, bay: 5, wall: C.cream, base: C.pebble, trim: C.timber, style: 'window', piers: false, shop: 0, lit: .2, short: 5 }); s.cap([...P].reverse(), y + h, C.roof);
  const roof = (x, z, a, hx, hz, rise, o = {}) => s.at(x, y + h, z, a, () => s.gable(hx, hz, 0, rise, { color: C.roof, trim: C.timber, wall: C.cream, timber: C.timber2, pitch: 2, over: 1.6, ...o }));
  const A = -Math.atan2(22, 32); roof(-35, -65.2, A, 24, 10.6, 5.4); roof(-66, -69, 0, 10.5, 5.2, 3.6); roof(-13.8, -44.4, -Math.atan2(16.6, 8.6), 12.5, 7.4, 4.4);
  // Great cross gable: glazed under a king post truss, deep timber soffit, on both long sides.
  s.at(-35.6, y, -65.8, A + Math.PI / 2, () => {
    const w = 10.4, d = 15, e = h + .8, r = 7.6; s.gable(d, w, e, r, { color: C.roof, trim: C.timber, wall: C.timber2, pitch: 2, over: 2.4, window: false });
    for (const k of [0, Math.PI]) s.at(0, 0, 0, k + Math.PI / 2, () => {
      const z = d, B = F + 4.4; s.box(0, -7, z - 2.4, w * 2 - 1, F, 5.4, C.pebble, { lo: .6, skip: 'b' }); s.box(0, F, z - 1.4, w * 2 - 1.4, B, 3, C.cream, { skip: 'b' }); s.box(0, B, z - 1, w * 2 - .8, B + .9, 3, C.cream, { skip: 'b', bottom: true }); s.box(0, B + .9, z - 1.2, w * 2 - .6, e, 2.4, '#33251f', { skip: 'b' });
      s.glazing(-5, 5, F + .1, B - .5, 6, 1, { z: z + .16, lit: .5, frame: C.dark }); s.glazing(-w + 1.6, w - 1.6, B + 1.3, e - .3, 8, 1, { z: z + .02, lit: .35, frame: C.dark });
      for (const x of [-6.4, 6.4]) { s.box(x, B + .9, z + 1.2, .7, e + 2, .7, C.timber2, { top: false }); s.box(x, F, z + 1.2, 1, B, 1, C.cream, { top: false }); }
      s.bar([-w, e + .5, z + 1.6], [w, e + .5, z + 1.6], .5, .6, C.timber2); s.bar([-7, e + 1.9, z + 1.6], [7, e + 1.9, z + 1.6], .4, .45, C.timber2); s.bar([0, e - .2, z + 1.6], [0, e + r - .6, z + 1.6], .6, .6, C.timber2, { ends: true }); for (const m of [-1, 1]) s.bar([m * .2, e + 2.2, z + 1.6], [m * 4.2, e + r * .55, z + 1.6], .36, .4, C.timber2);
      for (const y1 of [1.5, 1.9]) s.bar([-w + .6, B + y1 - .1, z + 1], [w - .6, B + y1 - .1, z + 1], .1, .1, C.timber); range(14, i => s.box(-w + 1 + i * 1.44, B + .9, z + 1, .1, B + 1.85, .1, C.timber, { top: false }));
      if (!k) write(s, '알파인플라자', 0, B + .45, z + .56, .74, C.blue, { gap: .16 });
      // Wide granite flight between pebble faced cheeks.
      range(16, i => s.box(0, -7, z + 2.2 + i * .5, 12.4, F - .1 - i * .28, .52, C.granite, { vary: .05, skip: 'b' })); s.box(0, -7, z + 1, 14.4, F, 2.2, C.granite, { skip: 'b' });
      for (const x of [-6.8, 6.8]) { s.bar([x, F + .2, z + 1.8], [x, -1.9, z + 10], 1, 1.4, C.granite, { ends: true }); s.box(x, -7, z + 4.4, 1.2, F - 1.6, 5, C.pebble, { lo: .6 }); }
      for (const m of [-1, 1]) s.at(m * (w - 1.8), 0, z + 2.6, 0, () => { s.box(0, -7, -1, 3, F + .9, 2.4, C.pebble, { lo: .6 }); pebbled(-1.5, 1.5, -1.6, F + .9, .22); });
    });
  });
});
await s.save(); console.log(JSON.stringify(s.colliders()));
