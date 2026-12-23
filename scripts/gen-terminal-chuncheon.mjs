// Chuncheon intercity bus terminal: two-storey hall, the boarding canopy round the bays, and the bus yard toward the main road.
// Plans follow the mapped footprints beside the large store it shares the block with. +Z faces the main road, +X the side street.
// Green roof decks and the low office beside the hall follow satellite imagery. Storeys, cladding, canopy section, bay count and signs are estimated.
import { createKit, lerp } from './regional-landmarks/gangwon/chuncheon-kit.mjs';
import { sampleDemPoints } from './lib/heritage-park-kit.mjs';

const K = createKit({ seed: 2341, emissive: [.8, .76, .62], rough: .55, metal: .1 });
const X0 = 65340.4, Z0 = -32914.5, RY = -.4657, EL = 89, c = Math.cos(RY), s = Math.sin(RY);
const ground = pts => sampleDemPoints(pts.map(([x, z]) => [X0 + x * c + z * s, Z0 - x * s + z * c])).map(h => h - EL);
const PANEL = '#c9cdcc', PANEL_D = '#8f989c', BLUE = '#2a5f94', STONE = '#8f8a81', FRAME = '#5b656b', STEEL = '#b4bbbd', ROOF = '#dfe2df', KERB = '#b2ada1';

// hall x 28..43.5, z -13..23
const A = 28, B = 43.5, N = -13, S = 23, F2 = 4.6, TOP = 9.2;
K.box(A, B, -5, .02, N, S, STONE, 'nsew');
const upper = (p, q, n, lit = .35) => K.face(p, q, 0, w => {
  const cw = w / n;
  K.box(0, w, F2 - .55, F2 + .35, -.1, .22, PANEL_D, 'stb');
  for (let i = 0; i < n; i++) {
    const a = i * cw, e = a + cw;
    for (const [y0, y1] of [[F2 + .35, F2 + 1.2], [F2 + 3.05, F2 + 3.8], [F2 + 3.8, TOP + .5]]) K.q([a + .03, y0 + .02, .05], [e - .03, y0 + .02, .05], [e - .03, y1 - .02, .05], [a + .03, y1 - .02, .05], PANEL);
    const g = [[a + .1, F2 + 1.2, -.12], [e - .1, F2 + 1.2, -.12], [e - .1, F2 + 3.05, -.12], [a + .1, F2 + 3.05, -.12]];
    K.rng() < lit ? K.glow(...g, '#c2c3b0', .5) : K.q(...g, '#3f5864', .8 + K.rng() * .4);
    K.q([a + .1, F2 + 3.05, -.12], [e - .1, F2 + 3.05, -.12], [e - .1, F2 + 3.05, .05], [a + .1, F2 + 3.05, .05], PANEL_D, .5);
    K.box(a - .07, a + .07, F2 + 1.2, F2 + 3.05, -.12, .1, FRAME, 'sew'); K.box(e - cw / 2 - .035, e - cw / 2 + .035, F2 + 1.2, F2 + 3.05, -.12, 0, FRAME, 's');
  }
  K.q([0, F2, -.02], [w, F2, -.02], [w, TOP + .5, -.02], [0, TOP + .5, -.02], PANEL_D, .6);
  K.box(-.1, w + .1, F2 + 1.05, F2 + 1.2, -.1, .16, FRAME, 'stb'); K.box(-.25, w + .25, TOP + .5, TOP + .75, -.4, .3, ROOF, 'nstbew');
});
const front = (p, q, n, doors) => K.face(p, q, 0, w => {
  const cw = w / n;
  K.curtain(w, F2 - .55, { cols: n, rows: 1, lit: .55, tint: '#d6d2bd', frame: FRAME, fin: .12, glass: '#4b636c' });
  K.box(0, w, 0, .3, 0, .1, STONE, 'st'); K.box(0, w, 2.55, 2.67, 0, .12, FRAME, 'stb');
  for (const d of doors) { const x = d * cw; K.box(x + .05, x + cw * 2 - .05, 2.5, 2.8, 0, .5, STEEL, 'stbew'); for (let k = 0; k <= 4; k++) K.box(x + cw * k / 2 - .035, x + cw * k / 2 + .035, .02, 2.5, .1, .17, '#dfe3e2', 'sew'); for (let k = 0; k < 4; k++) K.box(x + cw * k / 2 + .1, x + cw * k / 2 + .16, .8, 1.7, .16, .22, '#e6e8e6', 'sew'); K.box(x, x + cw * 2, .02, .05, .1, 1.5, '#4c4f50', 't'); }
});
front([B, S], [B, N], 20, [4, 13]); front([A, S], [B, S], 8, [3]); front([A, N], [A, S], 18, [3, 8, 13]);
upper([B, S], [B, N], 12); upper([A, S], [B, S], 5); upper([A, N], [A, S], 12); upper([B, N], [A, N], 5, .2);
K.face([B, N], [A, N], 0, w => { K.q([0, 0, 0], [w, 0, 0], [w, F2, 0], [0, F2, 0], PANEL_D); for (let i = 0; i < 2; i++) { K.box(2 + i * 6, 5.4 + i * 6, 0, 3, 0, .06, '#7d868a', 's'); for (let j = 1; j < 8; j++) K.box(2 + i * 6, 5.4 + i * 6, j * .37, j * .37 + .04, .06, .09, '#5f686c', 's'); } });
K.box(A + .1, B - .1, TOP + .3, TOP + .42, N + .1, S - .1, '#62a07c', 't'); K.box(A + .1, A + 7, TOP + .3, TOP + .46, 10, S - .1, '#a8a49a', 't'); for (const [a, b, c, d] of [[A, A + .3, N, S], [B - .3, B, N, S], [A, B, N, N + .3], [A, B, S - .3, S], [A, A + 7.3, 9.7, 10], [A + 7, A + 7.3, 10, S]]) K.box(a, b, TOP + .42, TOP + 1.05, c, d, '#e3e3dc', 'nsewt');
for (const [x, z] of [[38.5, -6], [38.5, 3]]) K.box(x - 1.2, x + 1.2, TOP + .42, TOP + 1.7, z - 1.1, z + 1.1, '#aeb3b2', 'nsewt');
K.box(28.4, 34.6, TOP + .42, TOP + 3, 5.6, 9.6, PANEL, 'nsewt'); K.box(28.2, 34.8, TOP + 3, TOP + 3.2, 5.4, 9.8, ROOF, 'nsewtb');
// low office block between the hall and the bays: grey deck with a green wing round it
{
  const H = 6.6, W = '#dcdad2'; K.box(-8, 5.6, -4, H, -6.6, 6, W, 'nsew'); K.box(5.6, 21.6, -4, H - 1, -6.8, 7.6, W, 'nsew');
  K.box(-8, 5.6, H - .6, H - .5, -6.6, 6, '#a29d94', 't'); K.box(5.6, 21.6, H - 1.5, H - 1.4, -6.8, 7.6, '#62a07c', 't');
  for (const [x0, x1, z, t] of [[-8, 5.6, 6, H], [5.6, 21.6, 7.6, H - 1]]) { K.box(x0, x1, t - .5, t + .1, z - .25, z + .05, '#e6e5de', 'nst'); const n = Math.round((x1 - x0) / 2.7), w = (x1 - x0) / n; for (let i = 0; i < n; i++) for (const y of t === H ? [.9, 4] : [.9]) { const a = x0 + i * w + .5, b = a + w - 1, g = [[a, y, z + .03], [b, y, z + .03], [b, y + 1.6, z + .03], [a, y + 1.6, z + .03]]; K.rng() < .35 ? K.glow(...g, '#c2c3b0', .5) : K.q(...g, '#3f5864', .8 + K.rng() * .4); K.box(a - .08, b + .08, y - .1, y, z, z + .1, '#b9b8b0', 'st'); } }
  for (const [x, z0, z1, t] of [[-8, -6.6, 6, H], [21.35, -6.8, 7.6, H - 1], [5.35, -6.6, 6, H]]) K.box(x, x + .25, t - .5, t + .1, z0, z1, '#e6e5de', 'ewt');
}
// name boards: long one over the side-street doors, one toward the main road
K.face([B, S], [B, N], 0, w => { K.box(5, w - 5, TOP + .75, TOP + 3.05, -.5, -.2, BLUE, 'nsewt'); K.sign('춘천시외버스터미널', w / 2, TOP + 1.2, 1.5, -.16, '#f6f8f4', { glow: true, gap: .3 }); for (let i = 0; i < 9; i++) K.beam([6 + i * 3, TOP + .7, -2], [6 + i * 3, TOP + 2.8, -.5], .08, .08, FRAME); });
K.face([A, S], [B, S], 0, w => { K.box(1, w - 1, TOP + .75, TOP + 2.35, -.5, -.2, BLUE, 'nsewt'); K.sign('시외버스터미널', w / 2, TOP + 1.05, 1, -.16, '#f6f8f4', { glow: true, gap: .3 }); });
// street canopy, landing and steps on the east side, where the ground falls away
K.box(B, B + 4.4, 3.5, 3.85, N + 5, S - 3, ROOF, 'nsewtb'); for (let i = 0; i < 6; i++) { const z = lerp(N + 6, S - 4, i / 5); K.cyl(B + 3.8, z, -4, 3.5, .14, .14, 8, STEEL, { cap: false }); K.glow([B + 1.8, 3.48, z - .5], [B + 2.2, 3.48, z - .5], [B + 2.2, 3.48, z + .5], [B + 1.8, 3.48, z + .5], '#fff1d2'); }
K.box(B, B + 4.6, -4, 0, N, S + 1.5, KERB, 'nset'); K.in(B + 4.6, 0, -1, Math.PI / 2, () => { K.steps(-11, 11, -2.6, 0, 0, 5.6, KERB, { n: 15, cheek: .35, skirt: 1.6 }); for (const x of [-11, 0, 11]) K.path([[x, .95, 0], [x, -1.65, 5.6]], .07, .07, STEEL); for (const x of [-11, 0, 11]) for (const t of [0, .5, 1]) K.box(x - .035, x + .035, -2.6 * t, -2.6 * t + .95, 5.6 * t - .035, 5.6 * t + .035, STEEL, 'nsew'); });
K.box(A - 5, B + 4.6, -4, 0, S, S + 3.5, KERB, 'nsewt');

// platform canopy: west run, link and south run, on the mapped L; its deck climbs with the yard
const deck = x => x > -8 ? -.25 : lerp(-.25, 3, (-8 - x) / 50.5), HC = 4.9;
const roof = (x0, x1, z0, z1, n, back) => {
  for (let i = 0; i < n; i++) {
    const a = lerp(x0, x1, i / n), e = lerp(x0, x1, (i + 1) / n), y = deck((a + e) / 2), t = y + HC, m = (z0 + z1) / 2;
    for (const [p, q, k] of [[z0 - 1, m, .92], [m, z1 + 1, 1.04]]) { const yp = p === m ? .0 : .7, yq = q === m ? 0 : .7; K.q([a, t + yq + .22, q], [e, t + yq + .22, q], [e, t + yp + .22, p], [a, t + yp + .22, p], ROOF, k); K.q([a, t + yp, p], [e, t + yp, p], [e, t + yq, q], [a, t + yq, q], '#a9b0b1', .6); }
    for (const z of [z0 - 1, z1 + 1]) K.box(a, e, t + .68, t + .98, z - .06, z + .06, BLUE, 'ns');
    for (const x of i === n - 1 ? [a, e] : [a]) for (const z of [z0 - 1, z1 + 1]) K.beam([x, t + .56, z], [x, t - .12, m], .12, .22, STEEL, .85);
    const x = (a + e) / 2; K.cyl(x, m, y - 2, t - .2, .2, .17, 8, STEEL, { cap: false }); for (const z of [z0 + .3, z1 - .3]) K.beam([x, t - 1.3, m], [x, t + .3, z], .14, .14, STEEL);
    K.glow([x - .9, t - .3, m + .5], [x + .9, t - .3, m + .5], [x + .9, t - .3, m + .75], [x - .9, t - .3, m + .75], '#fff3d6');
    K.box(a, e, y - 3.5, y, z0, z1, KERB, i === 0 ? 'nswt' : 'nst'); K.box(a, e, y, y + .015, z1 - .75, z1 - .4, '#d0ae44', 't');
    // bench, bay post and number plate
    K.box(x - 1.3, x + 1.3, y + .42, y + .5, m + (back ? -1.4 : 1), m + (back ? -.95 : 1.45), '#5d7484', 'nsewtb'); for (const d of [-1.1, 1.05]) K.box(x + d, x + d + .06, y, y + .42, m + (back ? -1.35 : 1.05), m + (back ? -1 : 1.4), FRAME, 'nsew');
    const bz = z1 - .25; K.box(a + .3, a + .4, y, y + 3.1, bz - .05, bz + .05, FRAME, 'nsew'); K.box(a - .1, a + 1.5, y + 2.45, y + 3.1, bz - .06, bz + .06, BLUE, 'nsewtb'); K.glow([a + .02, y + 2.6, bz + .07], [a + .5, y + 2.6, bz + .07], [a + .5, y + 2.96, bz + .07], [a + .02, y + 2.96, bz + .07], '#f2f4ef');
  }
};
roof(-58, -11, -13.2, -7.4, 11, true); roof(-10.8, 24.5, -12.6, -7.8, 8, true);
// yard draped on the slope, with bay lines
{
  const nx = 17, nz = 9, pts = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = lerp(-57, A - .2, i / nx), far = lerp(25, 48, i / nx); pts.push([x, lerp(-7.4, far, j / nz)]); }
  const g = ground(pts), P = pts.map(([x, z], n) => [x, Math.min(Math.max(g[n] + .22, -3), z < -2 ? deck(x) - .16 : 99), z]);
  K.jitter = .04; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const o = j * (nx + 1) + i; K.q(P[o + nx + 1], P[o + nx + 2], P[o + 1], P[o], '#5f6264'); }
  const at = (x, z) => { const i = Math.min(nx - 1, Math.max(0, Math.floor((x + 57) / (A - .2 + 57) * nx))), t = (x + 57) / (A - .2 + 57) * nx - i, far = lerp(25, 48, (x + 57) / 84.8), v = Math.min(nz - 1e-6, (z + 7.4) / (far + 7.4) * nz), j = Math.floor(v), o = j * (nx + 1) + i; return lerp(lerp(P[o][1], P[o + 1][1], t), lerp(P[o + nx + 1][1], P[o + nx + 2][1], t), v - j) + .06; };
  const line = (x0, z0, x1, z1, w, hex) => { const n = 4; for (let k = 0; k < n; k++) { const p = [lerp(x0, x1, k / n), lerp(z0, z1, k / n)], q = [lerp(x0, x1, (k + 1) / n), lerp(z0, z1, (k + 1) / n)], d = [Math.abs(x1 - x0) > Math.abs(z1 - z0) ? 0 : w, Math.abs(x1 - x0) > Math.abs(z1 - z0) ? w : 0]; K.q([p[0] - d[0], at(...p), p[1] + d[1]], [q[0] - d[0], at(...q), q[1] + d[1]], [q[0] + d[0], at(...q), q[1] - d[1]], [p[0] + d[0], at(...p), p[1] - d[1]], hex); } };
  for (let i = 0; i <= 19; i++) { const x = lerp(-54, 23, i / 19); line(x, -6.6, x + 2.2, 5.6, .07, '#d9dbd6'); }
  line(-52, 12, 22, 14, .08, '#d3b04c');
  // unbranded coaches nosed into the bays
  const coach = (x, z, ry, hex, band) => K.in(x, at(x, z), z, ry, () => {
    const L = 5.8, w = 1.25; K.box(-w, w, .38, 1.35, -L, L, hex, 'nsew'); K.box(-w + .03, w - .03, 1.35, 2.75, -L + .05, L - .12, '#26343c', 'nsew'); K.box(-w, w, 2.75, 3.3, -L, L - .1, hex, 'nsewtb'); K.box(-w - .02, w + .02, .95, 1.15, -L, L, band, 'ew');
    for (let k = 0; k < 7; k++) for (const e of [-1, 1]) K.box(e * w - .02, e * w + .02, 1.35, 2.75, -L + .3 + k * 1.75, -L + .42 + k * 1.75, hex, 'ew');
    for (const e of [-1, 1]) for (const t of [-3.3, 3.6]) { const a = e * (w + .01); for (let k = 0; k < 8; k++) { const p = k / 8 * Math.PI * 2, q = (k + 1) / 8 * Math.PI * 2; K.t([a, .5, t], [a, .5 + Math.sin(p) * .5, t + Math.cos(p) * .5], [a, .5 + Math.sin(q) * .5, t + Math.cos(q) * .5], k % 2 ? '#1d1f20' : '#252829'); } }
    for (const e of [-.85, .85]) K.glow([e - .25, .75, L + .02], [e + .25, .75, L + .02], [e + .25, .95, L + .02], [e - .25, .95, L + .02], '#e8e6da', .8); K.box(-.9, .9, 2.8, 3.05, L - .1, L - .05, '#1f2426', 's');
  });
  coach(-41.3, 0, Math.PI + .18, '#d8dad6', '#3f6f9b'); coach(-24.7, .3, Math.PI + .18, '#d9d4c6', '#a34a3c'); coach(-9.5, 25, .1, '#d8dad6', '#4d7d5b'); coach(-5, 26, .1, '#cfd6da', '#2f5f91');
  // retained edge and light masts toward the road
  for (const [x, z] of [[-46, 24], [-16, 32], [14, 40]]) { const y = at(x, z); K.cyl(x, z, y - 1, y + 9, .14, .09, 8, STEEL, { cap: false }); K.box(x - 1.1, x + 1.1, y + 9, y + 9.15, z - .25, z + .25, STEEL, 'nsewt'); K.glow([x - 1, y + 8.98, z - .2], [x + 1, y + 8.98, z - .2], [x + 1, y + 8.98, z + .2], [x - 1, y + 8.98, z + .2], '#fff3d8'); }
}
await K.save('terminal-chuncheon');
