// Cheoram coal preparation plant, Taebaek. Original massing on the mapped building footprints; see
// contributions/assets/taebaek-cheoram-coal-yard.json for what is sourced and what is estimated.
// Model +X runs north along the tracks, +Z faces the railway.
import { mix, range, Site } from './gen-taebaek-kit.mjs';

const s = new Site('taebaek-cheoram-coal-yard', { seed: 1935 });
const C = { slate: '#8b8a82', slate2: '#77786f', rust: '#7a5140', roof: '#5d625f', roofRust: '#74594a', steel: '#4a4d4c', pale: '#a5a79c', green: '#5f7a72', coal: '#1c1b1a', conc: '#8c877b', concDark: '#5c5850', glass: '#22292b', frame: '#6a6f6c', dirt: '#4a443c', ballast: '#6b655c', wood: '#4c3e31' };
const lit = [];

// Corrugated or slate clad hall with a gable roof along x (or z), window bands and a dusty foot.
function shed(cx, cz, w, d, base, wall, rise, { along = 'x', color = C.slate, roof = C.roof, bands = [], lantern = 0, pitch = 1.45, foot = 3 } = {}) {
  s.at(cx, base, cz, along === 'x' ? 0 : Math.PI / 2, () => {
    const L = along === 'x' ? w : d, D = along === 'x' ? d : w, a = L / 2, b = D / 2, gab = t => wall + rise * (1 - Math.abs(2 * t - 1));
    const sides = [[[-a, b], [a, b]], [[a, -b], [-a, -b]], [[a, b], [a, -b]], [[-a, -b], [-a, b]]];
    sides.forEach(([p, q], i) => {
      s.ribbed(p, q, -foot, .9, C.concDark, { pitch: 3, depth: .02, vary: .12, lo: .6 });
      s.ribbed(p, q, .9, i < 2 ? wall : gab, color, { pitch, vary: .13, lo: .62, hi: 1 });
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      for (const y of bands) {
        const n = Math.max(1, Math.floor(len / 3.1));
        for (let k = 0; k < n; k++) {
          if (s.rng() < .12) continue;
          const t = (k + .5) / n, x = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t;
          if (y + 1.4 > (i < 2 ? wall : gab(t)) - .2) continue;
          s.at(x, y, z, Math.atan2(-(q[1] - p[1]), q[0] - p[0]), () => {
            s.face([[-1.05, -.1, .15], [1.05, -.1, .15], [1.05, 1.35, .15], [-1.05, 1.35, .15]], C.frame, { vary: .1 });
            const glow = s.rng() < .1;
            for (const m of [-.66, 0, .66]) for (const r of [0, .62]) s.face([[m - .29, r, .185], [m + .29, r, .185], [m + .29, r + .55, .185], [m - .29, r + .55, .185]], glow ? '#e9b765' : s.rng() < .2 ? C.pale : C.glass, { vary: .25, glow });
          });
        }
      }
    });
    // Roof sheets, rust streaked, with an open eave.
    for (const k of [1, -1]) {
      const n = Math.max(4, Math.round(L / 1.6)), e = b + .45, y0 = wall - rise * .45 / b;
      for (let i = 0; i < n; i++) {
        const x0 = -a - .4 + (L + .8) * i / n, x1 = -a - .4 + (L + .8) * (i + 1) / n, col = mix(roof, C.roofRust, s.rng() ** 2);
        const f = (h, v) => k > 0 ? h : [...h].reverse();
        s.face(f([[x0, y0 + .12, k * e], [x1, y0 + .12, k * e], [x1, wall + rise + .12, 0], [x0, wall + rise + .12, 0]]), col, { vary: .1, shade: [.8, .8, 1.05, 1.05] });
        s.face(f([[x1, y0, k * e], [x0, y0, k * e], [x0, wall + rise, 0], [x1, wall + rise, 0]]), C.steel, { shade: [.6, .6, .6, .6] });
      }
      s.bar([-a - .4, y0 + .05, k * e], [a + .4, y0 + .05, k * e], .1, .2, C.steel);
      for (const g of [-1, 1]) s.bar([g * (a + .42), y0 + .04, k * e], [g * (a + .42), wall + rise + .04, 0], .1, .24, C.steel);
    }
    if (lantern) {
      const l = L * lantern / 2, y = wall + rise - .5;
      for (const k of [1, -1]) {
        s.box(0, y, k * 1.25, l * 2, y + 1.35, .1, C.slate2, { lo: .6 });
        range(Math.round(l / 1.1), i => { const x = -l + 1.1 + i * 2.2; s.face(k > 0 ? [[x - .8, y + .55, 1.32], [x + .8, y + .55, 1.32], [x + .8, y + 1.15, 1.32], [x - .8, y + 1.15, 1.32]] : [[x + .8, y + .55, -1.32], [x - .8, y + .55, -1.32], [x - .8, y + 1.15, -1.32], [x + .8, y + 1.15, -1.32]], C.glass, { vary: .3 }); });
        s.face(k > 0 ? [[-l - .3, y + 1.3, 1.6], [l + .3, y + 1.3, 1.6], [l + .3, y + 2, 0], [-l - .3, y + 2, 0]] : [[l + .3, y + 1.3, -1.6], [-l - .3, y + 1.3, -1.6], [-l - .3, y + 2, 0], [l + .3, y + 2, 0]], C.roofRust, { vary: .1 });
      }
      for (const g of [-1, 1]) { const f = [[g * l, y, 1.25], [g * l, y, -1.25], [g * l, y + 1.4, -1.25], [g * l, y + 1.95, 0], [g * l, y + 1.4, 1.25]]; s.face(g > 0 ? f : f.reverse(), C.slate2); }
    }
  });
}

// Enclosed belt gallery from p to q (floor points) on braced steel trestles.
function gallery(p, q, { w = 2.6, h = 2.5, color = C.slate2, ground = () => 0, bents = 3, roof = C.roofRust } = {}) {
  const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], len = Math.hypot(dx, dz), ry = Math.atan2(-dz, dx), k = dy / len;
  s.at(p[0], p[1], p[2], ry, () => {
    const Y = x => k * x, n = Math.max(2, Math.round(len / 1.5));
    for (const z of [1, -1]) {
      for (let i = 0; i < n; i++) {
        const a = len * i / n, b = len * (i + 1) / n, win = i % 3 === 1, f = pts => z > 0 ? pts : [...pts].reverse();
        s.face(f([[a, Y(a), z * w / 2], [b, Y(b), z * w / 2], [b, Y(b) + h, z * w / 2], [a, Y(a) + h, z * w / 2]]), mix(color, C.rust, s.rng() ** 2 * .75), { vary: .12, shade: [.7, .7, 1, 1] });
        if (win) s.face(f([[a + .25, Y(a + .25) + 1.25, z * (w / 2 + .05)], [b - .25, Y(b - .25) + 1.25, z * (w / 2 + .05)], [b - .25, Y(b - .25) + 2, z * (w / 2 + .05)], [a + .25, Y(a + .25) + 2, z * (w / 2 + .05)]]), C.glass, { vary: .3 });
        s.face(f([[a, Y(a) + h - .1, z * (w / 2 + .3)], [b, Y(b) + h - .1, z * (w / 2 + .3)], [b, Y(b) + h + .75, 0], [a, Y(a) + h + .75, 0]]), mix(roof, C.roof, s.rng()), { vary: .1 });
        if (i % 2 === 0) s.bar([a, Y(a) - .75, z * w / 2], [b, Y(b) - .05, z * w / 2], .09, .12, C.steel); else s.bar([a, Y(a) - .05, z * w / 2], [b, Y(b) - .75, z * w / 2], .09, .12, C.steel);
      }
      s.bar([0, -.06, z * w / 2], [len, Y(len) - .06, z * w / 2], .16, .2, C.steel); s.bar([0, -.8, z * w / 2], [len, Y(len) - .8, z * w / 2], .16, .18, C.steel);
    }
    s.face([[0, -.02, -w / 2], [len, Y(len) - .02, -w / 2], [len, Y(len) - .02, w / 2], [0, -.02, w / 2]], C.steel, { shade: [.5, .5, .5, .5] });
    for (const [x, g] of [[0, -1], [len, 1]]) { const f = [[x, Y(x), w / 2], [x, Y(x), -w / 2], [x, Y(x) + h, -w / 2], [x, Y(x) + h + .72, 0], [x, Y(x) + h, w / 2]]; s.face(g > 0 ? f : f.reverse(), color, { shade: f.map(() => .8) }); }
    for (let i = 1; i <= bents; i++) {
      const x = len * i / (bents + 1), top = Y(x) - .85, foot = ground(x) - p[1] - 2.5, H = top - foot; if (H < 3) continue;
      for (const z of [1, -1]) s.bar([x, foot, z * (w / 2 + H * .07)], [x, top, z * w / 2], .26, .26, C.steel, { vary: .1 });
      const m = Math.max(1, Math.round((H - 2.5) / 3.6));
      for (let j = 0; j < m; j++) { const y0 = foot + 2.5 + (H - 2.5) * j / m, y1 = foot + 2.5 + (H - 2.5) * (j + 1) / m, r = y => w / 2 + (top - y) * .07; s.bar([x, y0, -r(y0)], [x, y1, r(y1)], .1, .1, C.steel); s.bar([x, y0, r(y0)], [x, y1, -r(y1)], .1, .1, C.steel); s.bar([x, y1, -r(y1)], [x, y1, r(y1)], .12, .14, C.steel); }
    }
  });
}

// Loading apron with its buried retaining edge.
s.mound([[-33, -12], [32, -12], [32, 15.5], [-33, 15.5]], 2.3, 7, 2.5, C.dirt, { topColor: '#3a352f' });
const Y = 2.3;
// Washery over the loading track: open concrete bays, bins and chutes, clad storeys above.
for (let i = 0; i <= 8; i++) for (const z of [-6.6, 0, 6.6]) s.box(-19.2 + i * 4.8, Y - 1, z, .8, Y + 5.2, .8, C.conc, { vary: .1, lo: .6, top: false });
s.box(0, Y + 5.1, 0, 40, Y + 6, 14.6, C.conc, { lo: .7, bottom: true });
for (let i = 0; i < 8; i++) {
  const x = -16.8 + i * 4.8;
  s.box(x, Y - .5, -3.4, 4, Y + 5.1, .3, C.concDark, { vary: .15, lo: .45 });
  for (const z of [3.3]) { // steel hopper mouth
    const a = [[x - 1.9, Y + 5.1, z + 2.3], [x + 1.9, Y + 5.1, z + 2.3], [x + 1.9, Y + 5.1, z - 2.3], [x - 1.9, Y + 5.1, z - 2.3]], b = [[x - .5, Y + 3.5, z + .5], [x + .5, Y + 3.5, z + .5], [x + .5, Y + 3.5, z - .5], [x - .5, Y + 3.5, z - .5]];
    for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; s.face([b[k], b[j], a[j], a[k]], C.rust, { vary: .2, shade: [.7, .7, 1, 1] }); }
    s.box(x, Y + 3, z, 1, Y + 3.5, 1, C.steel, { bottom: true });
  }
}
shed(0, 0, 40, 14.4, Y + 6, 8.6, 3.4, { bands: [1.3, 3.9, 6.4], lantern: .62, foot: 0, color: C.slate });
// Lean-to chute house on the track side and an outside stair.
s.box(9, Y + 6, 8.2, 12, Y + 10.2, 2, C.slate2, { lo: .7, bottom: true, top: false });
s.face([[2.8, Y + 10, 9.5], [15.2, Y + 10, 9.5], [15.2, Y + 11.5, 7.1], [2.8, Y + 11.5, 7.1]], C.roofRust);
range(4, i => s.box(4.6 + i * 2.9, Y + 7.6, 9.22, 1.7, Y + 8.9, .1, C.glass, { vary: .2 }));
for (let f = 0; f < 3; f++) {
  const y = Y + f * 3.4, x0 = f % 2 ? -11 : -17, x1 = f % 2 ? -17 : -11;
  for (const z of [8, 9.1]) { s.bar([x0, y, z], [x1, y + 3.4, z], .08, .24, C.steel); s.bar([x0, y + 1.05, z], [x1, y + 4.45, z], .05, .05, C.steel); }
  range(12, i => s.box(x0 + (x1 - x0) * (i + .5) / 12, y + 3.4 * i / 12 + .1, 8.55, .3, y + 3.4 * i / 12 + .16, 1.1, C.steel));
  s.box(x1 + (f % 2 ? -.7 : .7), y + 3.3, 8.4, 1.5, y + 3.42, 2.1, C.steel, { bottom: true });
}
for (const x of [-18.2, -10]) s.bar([x, Y - 1, 9.1], [x, Y + 10.6, 9.1], .14, .14, C.steel);
// Raw coal bins and the older sheds stepping up the hillside.
shed(4, -25.5, 34, 13, 4.2, 14.5, 3.2, { bands: [2.4, 5.2, 8, 11], color: C.slate2, lantern: .45, foot: 9 });
shed(-9, -47, 13, 21, 7, 14.2, 3.4, { along: 'z', bands: [2, 5.4, 8.8], color: C.pale, foot: 9 });
shed(13, -48, 14, 14, 7.5, 9.5, 2.9, { along: 'z', bands: [2, 5.4], color: C.green, roof: C.roofRust, foot: 9 });
shed(-6, -72, 20, 12, 14.5, 8.2, 2.8, { bands: [1.8, 4.8], color: C.slate, foot: 9 });
shed(34, -21, 9, 10, 3.2, 17.4, 2.6, { along: 'z', bands: [3, 6.8, 10.6, 14.2], color: C.slate, foot: 7 });
// Long low store north of the washery.
shed(98, -20, 33.5, 8.5, 4.2, 4.1, 1.7, { bands: [1.7], color: C.pale, foot: 7 });
// Galleries: hill to washery, store and stockpile to the transfer tower, tower to washery, washery south to the thickeners.
gallery([-6, 17.6, -66], [-6, 13.2, -56], { bents: 0 });
gallery([6, 14.6, -41], [9, 15.4, -32], { bents: 0 });
gallery([2, 14.2, -19.2], [2, 12.6, -7], { bents: 0 });
gallery([81, 6.6, -31], [38.2, 17.4, -22.5], { ground: () => 4, bents: 3 });
gallery([31, 15.8, -16.5], [18.5, 13.6, -4], { ground: () => 2, bents: 0 });
gallery([-50, 7.2, -8], [-19.6, 13.4, -2], { ground: () => 1, bents: 2 });
shed(-52.5, -8.4, 6, 6, 3, 7.4, 1.6, { bands: [4.6], color: C.green, foot: 7 });
// Settling tanks with a rake bridge.
for (const [x, z, r, y] of [[-66, -21, 8, 6.4], [-47, -27, 6.4, 6.6]]) {
  s.turn(x, z, [[-3, r], [y - .3, r]], C.conc, { sides: 24, cap: false, vary: .05, shade: [.55, .95] }); s.turn(x, z, [[y - .5, r + .22], [y, r + .22]], C.conc, { sides: 24, cap: false });
  s.turn(x, z, [[y - .35, r - .3]].concat([[y - .35, r - .3]]), '#23282a', { sides: 24 });
  range(24, i => { const a = i / 24 * Math.PI * 2, b = (i + 1) / 24 * Math.PI * 2, P = (t, q) => [x + Math.cos(t) * q, y, z + Math.sin(t) * q]; s.face([P(b, r + .22), P(a, r + .22), P(a, r - .3), P(b, r - .3)], C.conc); if (i % 2 === 0) s.bar(P(a, r + .1), [x + Math.cos(a) * (r + .1), y + 1, z + Math.sin(a) * (r + .1)], .05, .05, C.steel); s.bar([P(a, r + .1)[0], y + 1, P(a, r + .1)[2]], [P(b, r + .1)[0], y + 1, P(b, r + .1)[2]], .05, .05, C.steel); });
  for (const k of [-.55, .55]) { s.bar([x - r, y + .25, z + k], [x + r, y + .25, z + k], .12, .3, C.steel); s.bar([x - r, y + 1.2, z + k], [x + r, y + 1.2, z + k], .06, .06, C.steel); }
  s.box(x, y + .3, z, 1.3, y + 1.7, 1.3, C.green);
}
// Coal stock on the slope, dumped in overlapping cones, with a low timber wall.
const heap = (x, z, r, y0, h, n = 18) => {
  const ring = (k, y) => range(n, i => { const a = i / n * Math.PI * 2, q = k * (1 + .09 * Math.sin(i * 2.3 + x) + .05 * Math.sin(i * 5.1)); return [x + Math.cos(a) * q, y + .25 * Math.sin(i * 3.7 + k), z + Math.sin(a) * q]; });
  const R = [ring(r * 1.18, y0 - 6), ring(r * .72, y0 + h * .4), ring(r * .34, y0 + h * .76), ring(r * .07, y0 + h)];
  for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; s.face([R[k][j], R[k][i], R[k + 1][i], R[k + 1][j]], mix(C.coal, '#3a3835', s.rng() * .8), { vary: .2 }); }
};
heap(66, -42, 17, 6, 10.5); heap(88, -47, 14, 7, 8.5); heap(108, -46, 12, 8, 6.5); heap(49, -48, 10, 6, 5.5);
range(18, i => s.box(48 + i * 3, 1, -25.6 - (i % 2) * .05, 2.9, 6.4, .3, C.wood, { vary: .2, lo: .6 }));
range(10, i => s.box(48 + i * 6, 1, -25.2, .3, 7, .3, C.steel));
// Loading siding: ballast, sleepers, rails, buffer and coal hopper wagons under the bins.
s.box(16, -2, 11.6, 96, 2.55, 3.4, C.ballast, { lo: .6 });
range(64, i => s.box(-31 + i * 1.5, 2.5, 11.6, .24, 2.66, 2.4, C.wood, { vary: .2 }));
for (const z of [10.88, 12.32]) s.box(16, 2.6, z, 95, 2.8, .07, '#6d5a4c');
s.box(-31.6, 2.6, 11.6, .5, 3.9, 2.4, C.wood); 
for (let w = 0; w < 4; w++) s.at(-20 + w * 13.6, 2.8, 11.6, 0, () => {
  const rust = mix(C.rust, '#3c3430', .35 + .2 * (w % 2));
  s.box(0, .75, 0, 12.4, 1.05, 2.1, C.steel, { bottom: true });
  const T = [[-6.1, 3.3, 1.4], [6.1, 3.3, 1.4], [6.1, 3.3, -1.4], [-6.1, 3.3, -1.4]], B = [[-4.4, 1.05, 1.15], [4.4, 1.05, 1.15], [4.4, 1.05, -1.15], [-4.4, 1.05, -1.15]];
  for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; s.face([B[k], B[j], T[j], T[k]], rust, { vary: .1, shade: [.7, .7, 1, 1] }); s.bar(T[k], T[j], .12, .14, C.steel); }
  for (const z of [1, -1]) range(7, i => { const x = -5.1 + i * 1.7; s.bar([Math.max(-4.3, Math.min(4.3, x)), 1.1, z * 1.2], [x, 3.25, z * 1.45], .1, .1, C.steel); });
  s.face([[-6, 3.2, 1.3], [6, 3.2, 1.3], [0, 3.75, 0]], C.coal); s.face([[6, 3.2, 1.3], [6, 3.2, -1.3], [0, 3.75, 0]], C.coal); s.face([[6, 3.2, -1.3], [-6, 3.2, -1.3], [0, 3.75, 0]], C.coal); s.face([[-6, 3.2, -1.3], [-6, 3.2, 1.3], [0, 3.75, 0]], C.coal);
  for (const b of [-4.1, 4.1]) { s.box(b, .35, 0, 2.4, .7, 1.9, C.steel); for (const x of [-.9, .9]) for (const z of [.76, -.76]) s.at(b + x, .43, z, 0, () => { const P = range(8, i => [Math.cos(i / 4 * Math.PI) * .43, Math.sin(i / 4 * Math.PI) * .43, 0]); for (const k of [.07, -.07]) s.face((k > 0 ? P : [...P].reverse()).map(p => [p[0], p[1], k]), '#3c3a38'); }); }
});
// Yard lamps.
for (const [x, z, y] of [[-26, 14, 2.3], [26, 14, 2.3], [58, -22, 4], [-38, -4, 1.5]]) { s.bar([x, y - 2, z], [x, y + 9, z], .16, .16, C.steel); s.bar([x, y + 9, z], [x, y + 9.3, z + 1.4], .1, .1, C.steel); s.box(x, y + 9.15, z + 1.6, .5, y + 9.35, .7, C.steel); s.box(x, y + 9.08, z + 1.6, .4, y + 9.15, .55, '#ffd9a0', { glow: true, bottom: true }); }
await s.save();
