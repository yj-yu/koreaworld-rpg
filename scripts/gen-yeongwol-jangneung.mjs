// Yeongwol Jangneung, the tomb of King Danjong, with the shrine on its mapped T plan and the mound at its real
// distance up the ridge. Evidence and estimates: contributions/assets/yeongwol-jangneung.json.
// Model +X is east, +Z is south.
import { range, Site, terrain } from './gen-taebaek-kit.mjs';

// Sampled terrain above the origin elevation 242.44 m, 10 m grid from x -80, z -130.
const land = terrain(-80, -130, 10, 13, [234,247,243,231,215,195,176,155,137,127,127,135,142,228,244,247,243,230,207,184,161,142,129,125,129,135,215,236,246,249,241,219,192,166,149,134,125,125,129,196,224,245,247,241,224,198,174,156,141,130,125,125,171,201,230,234,227,215,201,183,163,145,131,121,115,143,175,205,207,203,200,197,187,166,145,127,114,105,117,147,171,172,173,179,181,174,158,138,119,108,100,93,115,128,132,136,144,150,147,136,123,109,96,92,64,75,82,90,97,105,111,112,107,103,95,84,82,30,35,43,50,61,71,74,76,80,81,79,77,72,0,3,8,14,23,33,39,48,59,64,67,66,59,-24,-20,-20,-14,-8,-1,12,28,40,48,53,52,46,-41,-40,-40,-33,-27,-20,-7,8,20,28,34,38,33,-53,-56,-55,-52,-48,-40,-27,-12,0,7,13,19,20,-62,-66,-66,-67,-65,-57,-45,-32,-19,-11,-5,2,11,-69,-73,-73,-73,-71,-63,-55,-48,-39,-27,-17,-10,-3,-78,-84,-79,-79,-76,-69,-62,-59,-55,-45,-36,-32,-27,-89,-96,-87,-86,-84,-76,-68,-65,-65,-60,-57,-58,-54,-100,-102,-93,-93,-91,-83,-75,-71,-71,-71,-71,-72,-67,-104,-104,-99,-96,-92,-88,-84,-84,-87,-86,-81,-75,-68,-104,-104,-104,-98,-95,-96,-96,-100,-105,-101,-89,-76,-67]);
const s = new Site('yeongwol-jangneung', { seed: 1698 });
const C = { granite: '#a39c8f', granite2: '#8d877b', dark: '#6c675e', red: '#8a3427', wood: '#7b3a2a', green: '#3f6d5b', plaster: '#d8cfbb', turf: '#52613a', turfSun: '#7b8a4c', turfDry: '#77734a', brick: '#7f6a5a', path: '#b0a893', earth: '#80745c' };

const steps = (x, z, w, y0, y1, n, run) => range(n, i => s.box(x, y0 - 1.5, z + run * (n - i - .5), w, y0 + (y1 - y0) * (i + 1) / n, run + .02, C.granite, { vary: .12, lo: .8 }));
function post(x, z, y0, y1, r, color = C.wood) { s.turn(x, z, [[y0 - .3, r * 1.7], [y0 + .16, r * 1.55]], C.granite, { sides: 6 }); s.turn(x, z, [[y0 + .16, r], [y0 + (y1 - y0) * .4, r * 1.06], [y1, r * .88]], color, { sides: r > .15 ? 8 : 6, cap: false, vary: .06, shade: [1, 1, .72] }); }
// Painted beam pair with bracket arms at the posts.
function beams(hx, hz, y, xs, zs) {
  for (const z of [-hz, hz]) { s.box(0, y - .32, z, hx * 2 + .3, y, .2, C.green, { hi: .7 }); s.box(0, y + .02, z, hx * 2 + .5, y + .16, .3, C.red, { hi: .7 }); for (const x of xs) { s.box(x, y - .12, z + Math.sign(z) * .28, .2, y + .1, .55, '#4b7b68', { bottom: true }); s.box(x, y + .16, z, .34, y + .36, .5, '#b98a4a', { hi: .7 }); } }
  for (const x of [-hx, hx]) { s.box(x, y - .32, 0, .2, y, hz * 2, C.green, { hi: .7 }); s.box(x, y + .02, 0, .3, y + .16, hz * 2 + .3, C.red, { hi: .7 }); }
}
// Pair of panelled doors with lattice in the upper half, facing +z.
function doors(x, y, z, w, h, n = 2) {
  s.face([[x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z]], C.wood, { shade: [1, 1, .6, .6] });
  for (let i = 0; i < n; i++) {
    const c = x - w / 2 + w * (i + .5) / n, q = w / n - .1;
    s.face([[c - q / 2, y + h * .36, z + .02], [c + q / 2, y + h * .36, z + .02], [c + q / 2, y + h - .08, z + .02], [c - q / 2, y + h - .08, z + .02]], '#c9b88f', { glow: false, shade: [.8, .8, .6, .6] });
    s.face([[c - q / 2, y + .08, z + .02], [c + q / 2, y + .08, z + .02], [c + q / 2, y + h * .32, z + .02], [c - q / 2, y + h * .32, z + .02]], C.green, { shade: [1, 1, .8, .8] });
    for (let k = 1; k < 4; k++) s.box(c - q / 2 + q * k / 4, y + h * .36, z + .04, .035, y + h - .08, .03, C.red, { top: false });
    for (let k = 1; k < 4; k++) s.box(c, y + h * (.36 + .16 * k) - .02, z + .045, q, y + h * (.36 + .16 * k) + .02, .02, C.red);
  }
}

// T shaped shrine on the mapped plan: a three bay hall across the back, the open worship porch in front.
const SH = -.15;
s.at(0, 0, 0, SH, () => {
  const F = 1.7, hz = 3.1;
  s.box(0, -5.5, -3.6, 12.4, F - .22, 8, C.granite2, { lo: .5 }); s.box(0, F - .22, -3.6, 12.7, F, 8.3, C.granite, { vary: .05, bottom: true });
  s.box(0, -7.5, 4.3, 7, F - .22, 7.9, C.granite2, { lo: .5 }); s.box(0, F - .22, 4.3, 7.3, F, 8.1, C.granite, { bottom: true });
  s.masonry(-3.5, 3.5, -2.6, F - .24, 8.26, { course: .55, block: 1.1, color: C.granite });
  for (const k of [-1, 1]) s.at(k * 3.52, 0, 4.3, k * Math.PI / 2, () => s.masonry(-3.9, 3.9, -2.4, F - .24, .02, { course: .55, block: 1.1, color: C.granite }));
  s.masonry(-6.2, -3.55, -2, F - .24, .42, { course: .55, block: 1.1, color: C.granite }); s.masonry(3.55, 6.2, -2, F - .24, .42, { course: .55, block: 1.1, color: C.granite });
  // East side stairs, one for the spirit and one for the king.
  s.at(3.55, 0, 6, Math.PI / 2, () => { steps(-1.1, 0, 1.6, -1.7, F, 8, .32); steps(1.1, 0, 1.2, -1.7, F, 8, .32); for (const x of [-2, -.2]) s.bar([x, -1.4, 2.7], [x, F + .15, .15], .22, .5, C.granite2, { ends: true }); });
  // Hall.
  s.at(0, 0, -3.7, 0, () => {
    const xs = [-5, -1.75, 1.75, 5], top = F + 3.3;
    for (const x of xs) for (const z of [-hz, hz]) post(x, z, F, top, .19);
    s.box(0, F, -hz + .02, 10, top - .3, .16, C.plaster, { lo: .85, hi: .6 }); for (const x of [-5, 5]) s.box(x, F, 0, .16, top - .3, hz * 2, C.plaster, { lo: .85, hi: .6 });
    for (const y of [F + .06, F + 1.5]) { s.box(0, y, -hz - .02, 10.1, y + .2, .2, C.wood); for (const x of [-5, 5]) s.box(x, y, 0, .22, y + .2, hz * 2, C.wood); }
    s.box(0, F, -hz + .02, 10, F + 1.1, .22, C.dark, { vary: .1 }); for (const x of [-5, 5]) s.box(x, F, 0, .24, F + 1.1, hz * 2, C.dark);
    for (const x of [-3.38, 0, 3.38]) doors(x, F + .1, hz - .12, 3, 2.75, x ? 2 : 3);
    beams(5, hz, top, xs, [-hz, hz]);
    s.giwa({ hx: 6.5, hz: 4.8, eave: top + .32, crest: top + 3.3, kind: 'gable', lift: .22, pitch: .62, rows: 3, rafterPitch: .95 });
    for (const k of [-1, 1]) { s.at(k * 5.02, 0, 0, k * Math.PI / 2, () => { s.face([[-3.1, top + .1, .05], [3.1, top + .1, .05], [2.2, top + 1.2, .05], [0, top + 3, .05], [-2.2, top + 1.2, .05]], C.plaster, { shade: [.8, .8, .6, .5, .6] }); s.box(0, top + 1.05, .08, 4.3, top + 1.25, .14, C.wood); s.box(0, top + .2, .08, .24, top + 2.8, .14, C.wood); }); }
  });
  // Open porch, roof ridge running to the front gable.
  const top = F + 2.95; for (const x of [-2.6, 2.6]) for (const z of [1.4, 4.4, 7.4]) post(x, z, F, top, .17);
  s.at(0, 0, 4, 0, () => beams(2.6, 3.4, top, [-2.6, 2.6], []));
  s.at(0, 0, 3.6, Math.PI / 2, () => s.giwa({ hx: 5.3, hz: 4, eave: top + .3, crest: top + 2.75, kind: 'gable', lift: .18, pitch: .62, rows: 3, rafterPitch: .95 }));
  s.at(0, 0, 7.4, 0, () => { s.face([[-2.6, top + .1, .02], [2.6, top + .1, .02], [1.6, top + 1.1, .02], [0, top + 2.4, .02], [-1.6, top + 1.1, .02]], C.plaster, { shade: [.8, .8, .6, .5, .6] }); s.box(0, top + .1, .06, .2, top + 2.3, .12, C.wood); s.box(0, top + .85, .06, 3.4, top + 1.02, .12, C.wood); });
  for (const x of [-2.6, 2.6]) for (const z of [2.9, 5.9]) { s.box(x, F + .42, z, .09, F + .52, 2.8, C.red, { bottom: true }); for (let k = -1; k < 2; k++) s.box(x, F, z + k * .8, .07, F + .44, .07, C.red); }
  s.box(-1.3, F + 2.1, .72, .22, F + 2.4, .22, '#ffcf87', { glow: true, bottom: true }); s.box(1.3, F + 2.1, .72, .22, F + 2.4, .22, '#ffcf87', { glow: true, bottom: true });
});
// World point of a shrine frame point.
const W = (x, z) => [x * Math.cos(SH) + z * Math.sin(SH), -x * Math.sin(SH) + z * Math.cos(SH)];

// Two lane stone walk that turns at a right angle: west from the red gate, then north to the shrine.
function walk(a, b, w = 3, n = 0) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = n || Math.round(L / 1.5), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, nx = -uz, nz = ux;
  const P = (t, o, dy) => { const x = a[0] + (b[0] - a[0]) * t + nx * o, z = a[1] + (b[1] - a[1]) * t + nz * o, c = a[0] + (b[0] - a[0]) * t, e = a[1] + (b[1] - a[1]) * t; return [x, land(c, e) + dy, z]; };
  for (const [o0, o1, h] of [[-w / 2, w * .08, .42], [w * .08, w / 2, .27]]) for (let i = 0; i < k; i++) {
    const t0 = i / k + .001, t1 = (i + 1) / k - .001; for (let j = 0; j < 2; j++) { const p = o0 + (o1 - o0) * j / 2 + .01, q = o0 + (o1 - o0) * (j + 1) / 2 - .01, f = [P(t0, p, h), P(t0, q, h), P(t1, q, h), P(t1, p, h)]; s.face(f, C.path, { vary: .14 }); }
  }
  for (const [o, h, sg] of [[-w / 2, .46, -1], [w / 2, .31, 1], [w * .08, .42, 1]]) for (let i = 0; i < k; i++) { const t0 = i / k, t1 = (i + 1) / k, f = [P(t0, o, h), P(t0, o, -.9), P(t1, o, -.9), P(t1, o, h)]; s.face(sg > 0 ? f : f.reverse(), C.granite2, { vary: .14, shade: [1, .6, .6, 1] }); }
}
const turn = W(0, 36), door = W(0, 8.4), gateP = [15, W(0, 36)[1] + 1.2];
walk([gateP[0] + 5, gateP[1]], [turn[0] - 1.5, turn[1]], 3); walk([turn[0], turn[1] - 1.5], door, 3);
// Red spiked gate, seen from the east.
s.at(gateP[0], land(...gateP), gateP[1], Math.PI / 2, () => {
  for (const x of [-2.5, 2.5]) { s.box(x, -1.5, 0, .95, .42, .95, C.granite, { lo: .6 }); s.turn(x, 0, [[.42, .2], [7.1, .16], [7.5, .05]], C.red, { sides: 10, vary: .04 }); }
  for (const y of [5.5, 6.35]) s.box(0, y, 0, 6.1, y + .17, .15, C.red, { bottom: true });
  for (let i = -8; i <= 8; i++) { s.bar([i * .32, 5.35, 0], [i * .32, 7.15 + (i ? 0 : 1), 0], .055, .055, C.red, { vary: .08 }); s.turn(i * .32, 0, [[7.1 + (i ? 0 : 1), .05], [7.42 + (i ? 0 : 1), 0]], C.red, { sides: 4, cap: false }); }
  s.turn(0, 0, [[7.25, .01], [7.45, .24], [7.7, .24], [7.9, .01]], '#a3402f', { sides: 10, cap: false });
  s.box(-3.6, -.6, 1.6, 2.3, .22, 2.3, C.granite, { lo: .7 });
});

// Small halls on the mapped footprints: stele house, tablet hall, keeper's lodge, storehouse.
function lodge(cx, cz, ry, w, d, bays, { h = 2.6, kind = 'gable', stele = false, floor = .5, wall = C.plaster } = {}) {
  const g = land(cx, cz); s.at(cx, g, cz, ry, () => {
    s.box(0, -3.5, 0, w + 1, floor, d + 1, C.granite2, { lo: .5 }); s.box(0, floor - .12, 0, w + 1.15, floor, d + 1.15, C.granite);
    const xs = range(bays + 1, i => -w / 2 + w * i / bays), top = floor + h; for (const x of xs) for (const z of [-d / 2, d / 2]) post(x, z, floor, top, .14);
    beams(w / 2, d / 2, top, xs, []);
    if (!stele) s.box(0, floor, 0, w - .1, top - .3, d - .12, wall, { lo: .85, hi: .6, top: false });
    for (let i = 0; i < bays; i++) { const x = (xs[i] + xs[i + 1]) / 2; if (stele) for (const [q, r] of [[0, d / 2], [Math.PI, d / 2], [Math.PI / 2, w / 2], [-Math.PI / 2, w / 2]]) s.at(0, 0, 0, q, () => { const n = 6, a = (q % Math.PI ? d : w) - .35; s.box(0, floor, r, a, floor + .55, .1, C.wood); for (let k = 0; k <= n; k++) s.box(-a / 2 + a * k / n, floor + .5, r, .06, top - .3, .06, C.red, { top: false }); }); else doors(x, floor + .1, d / 2 - .04, w / bays - .5, h - .55); }
    if (stele) { s.box(0, floor, 0, 1.5, floor + .5, 1, C.granite2); s.box(0, floor + .5, 0, .85, floor + 2.2, .28, '#5e5c57'); s.box(0, floor + 2.2, 0, 1.15, floor + 2.55, .5, C.granite); }
    s.giwa({ hx: w / 2 + 1.1, hz: d / 2 + 1.1, eave: top + .28, crest: top + .28 + (d / 2 + 1.1) * .72, kind, lift: .22, pitch: .72, rows: 1, rafterPitch: 1.7, round: .12 });
  });
}
lodge(19.6, 25, .43, 3.6, 3.6, 1, { stele: true, kind: 'hipgable' });
lodge(26.7, 37.4, -1.24, 4, 3.6, 1, {});
lodge(37.6, 44.3, -.38, 7.6, 3.4, 3, { h: 2.3 });
lodge(-28.2, 9, -1.4, 4.8, 3, 2, { h: 2.2 });
// Memorial altar for the loyal subjects: a low walled terrace in four plots.
s.at(27.5, land(27.5, 58), 58, -.38, () => { s.box(0, -2, 0, 9, .5, 5.4, C.granite2, { lo: .6 }); for (const x of [-3.2, -1.07, 1.07, 3.2]) { s.box(x, .5, .6, 1.8, .92, 1.2, C.granite, { vary: .1 }); s.box(x, .92, .6, 1.95, 1.02, 1.35, '#b4ad9f'); } });
// Spirit spring: square stone kerb around the water.
s.at(9.5, land(9.5, 16), 16, .2, () => { for (const [x, z, w, d] of [[0, 1.35, 3.1, .4], [0, -1.35, 3.1, .4], [1.35, 0, .4, 2.3], [-1.35, 0, .4, 2.3]]) s.box(x, -1.5, z, w, .55, d, C.granite, { vary: .12, lo: .7 }); s.face([[-1.2, .2, 1.2], [1.2, .2, 1.2], [1.2, .2, -1.2], [-1.2, .2, -1.2]], '#263a3a'); });

// The tomb on the ridge: two grass levels, a small mound without railings, a low wall on three sides.
const TM = [-46, -108], TR = .42, ty = 25.3;
s.at(TM[0], ty, TM[1], TR, () => {
  s.mound([[-13, -11], [-7, -14], [7, -14], [13, -11], [13.5, 6], [-13.5, 6]], 0, 6.5, 7, C.turf, { topColor: C.turfDry });
  s.mound([[-11.5, 5.5], [11.5, 5.5], [10.5, 14], [4, 16.5], [-4, 16.5], [-10.5, 14]], -.75, 6.5, 9, C.turf, { topColor: C.turfDry });
  s.masonry(-11.5, 11.5, -.75, .02, 6.05, { course: .38, block: 1.6, color: C.granite2 });
  s.turn(0, -4.6, [[-.3, 4.35], [.55, 4.05], [1.35, 3.45], [2.15, 2.4], [2.7, 1.15], [2.86, 0]], C.turf, { sides: 20, cap: false, shade: [.75, .9, 1, 1.12, 1.25, 1.32] });
  s.turn(0, -4.6, [[-.3, 4.5], [.14, 4.45]], C.granite2, { sides: 24 });
  // Low wall of banded brick and stone with a tiled coping.
  const wp = [[-9.6, 1.4], [-10, -6], [-7, -10.6], [0, -12], [7, -10.6], [10, -6], [9.6, 1.4]];
  for (let i = 0; i < 6; i++) { const [a, b] = [wp[i], wp[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); s.at((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, Math.atan2(-(b[1] - a[1]), b[0] - a[0]), () => {
    s.box(0, -.6, 0, L + .3, .55, .62, C.granite2, { vary: .06, lo: .7 }); for (let k = 0; k < 4; k++) s.box(0, .55 + k * .26, 0, L + .25, .79 + k * .26, .5, k % 2 ? '#9a8266' : C.brick, { vary: .08 }); s.box(0, .5, 0, L + .2, 1.6, .44, C.plaster);
    for (const z of [1, -1]) { const n = Math.round(L / .75); for (let k = 0; k < n; k++) { const x0 = -L / 2 - .1 + (L + .2) * k / n, x1 = -L / 2 - .1 + (L + .2) * (k + 1) / n, f = [[x0, 1.55, z * .52], [x1, 1.55, z * .52], [x1, 1.95, 0], [x0, 1.95, 0]]; s.face(z > 0 ? f : f.reverse(), '#454a51', { vary: .22 }); } } s.box(0, 1.9, 0, L + .3, 2.06, .2, '#30343a'); }); }
  // Offering stone, posts, square lantern, one pair of officials with horses, sheep and tigers behind.
  for (const [x, z] of [[-.8, 1.2], [.8, 1.2], [-.8, 2.1], [.8, 2.1]]) s.turn(x, z, [[-.1, .2], [.2, .28], [.4, .2]], C.granite2, { sides: 7 });
  s.box(0, .38, 1.65, 2.6, .78, 1.6, C.granite, { bottom: true, vary: .05 });
  for (const x of [-4.6, 4.6]) s.turn(x, 3.2, [[-.2, .42], [.3, .4], [.32, .22], [1.5, .2], [1.55, .27], [1.7, .27], [1.78, .16], [2, .19], [2.2, .02]], C.granite, { sides: 8, cap: false });
  s.at(0, -.75, 8.6, 0, () => {
    s.box(0, -.2, 0, 1.3, .3, 1.3, C.granite2); s.box(0, .3, 0, .85, .95, .85, C.granite); s.box(0, .95, 0, 1.15, 1.12, 1.15, C.granite);
    for (const x of [-.35, .35]) for (const z of [-.35, .35]) s.box(x, 1.12, z, .18, 1.72, .18, C.granite); s.box(0, 1.2, 0, .3, 1.5, .3, '#ffcf87', { glow: true });
    const e = .85; for (let k = 0; k < 4; k++) s.at(0, 0, 0, k * Math.PI / 2, () => { s.face([[-e, 1.72, e], [e, 1.72, e], [e, 1.86, e], [-e, 1.86, e]], C.granite); s.face([[-e, 1.86, e], [e, 1.86, e], [.16, 2.35, .16], [-.16, 2.35, .16]], C.granite, { vary: .06 }); s.face([[e, 1.72, e], [-e, 1.72, e], [0, 1.7, 0]], C.dark); });
    s.turn(0, 0, [[2.3, .15], [2.5, .2], [2.75, .02]], C.granite, { sides: 8 });
  });
  for (const k of [-1, 1]) {
    s.at(k * 5.3, -.75, 9.2, -k * Math.PI / 2, () => { // civil official: long robe, joined sleeves with tablet, flat cap
      s.box(0, -.2, 0, 1, .16, .9, C.granite2); s.turn(0, 0, [[.16, .4], [.6, .36], [1.15, .39], [1.45, .33], [1.55, .13], [1.62, .15], [1.72, .19], [1.92, .19], [1.98, .13]], C.granite, { sides: 10, sz: .8, shade: [.75, .9, 1, 1, .7, .9, 1, 1, 1] });
      s.box(0, 1.9, 0, .5, 2.02, .42, C.granite2); s.box(0, 2, -.05, .34, 2.2, .3, C.granite2);
      s.bar([-.38, 1.32, .02], [-.1, 1.02, .36], .2, .26, C.granite, { ends: true }); s.bar([.38, 1.32, .02], [.1, 1.02, .36], .2, .26, C.granite, { ends: true }); s.box(0, .95, .4, .13, 1.5, .06, '#b9b2a4');
    });
    const beast = (x, z, ry, l, h, neck, headL) => s.at(x, z > 5 ? -.75 : 0, z, ry, () => { s.box(0, -.2, 0, .8, .12, l + .4, C.granite2); s.box(0, .12, 0, .46, .12 + h * .5, l * .8, C.dark, { top: false }); s.turn(0, 0, [[.12 + h * .42, .22], [.12 + h * .62, .33], [.12 + h * .85, .3], [.12 + h, .1]], C.granite, { sides: 8, sz: l * 1.45 }); for (const a of [-.2, .2]) for (const b of [-.36, .36]) s.box(a, .12, b * l, .16, .12 + h * .6, .18, C.granite); s.bar([0, h * .8, l * .4], [0, h * .8 + neck, l * .52], .26, .34, C.granite, { ends: true }); s.bar([0, h * .8 + neck, l * .44], [0, h * .74 + neck, l * .52 + headL], .24, .28, C.granite, { ends: true }); });
    beast(k * 7.6, 9.6, -k * Math.PI / 2, 1.5, 1, .55, .42); beast(k * 6.8, -2.6, k * Math.PI / 2, 1.1, .75, .3, .3); beast(k * 6.6, -6.6, k * Math.PI / 2, 1.2, .7, .22, .28);
  }
});
// Old pines leaning toward the mound and beside the walk.
[[-66, -96, 12, 0], [-28, -120, 12, 2.6], [-24, -96, 11, 3.2], [-20, 22, 11, .4]].forEach(([x, z, h, d], i) => s.pine(x, land(x, z) - .2, z, h, { dir: d, lean: .1, seed: 11 + i, pads: 3 }));
await s.save();
