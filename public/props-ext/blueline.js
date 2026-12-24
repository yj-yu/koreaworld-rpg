// Haeundae Blueline Park, Busan: the beach train and the sky capsules on the old coast railway from Mipo to Cheongsapo.
//   Track on the ground with a timber walk on the sea side, above it on the hill side the two rails of the capsules on single columns, small
//   coloured cabins that roll slowly (one direction on each rail), a platform with a roof at Mipo and Cheongsapo, a train standing at each.
//   Lines and stops: OpenStreetMap (ODbL). Estimates: heights (never steeper than TRAM_UP / SKY_UP, always clear of the ground), column spacing, cabin spacing and
//   colours, size of the roofs, the shape of the train. No operator names or marks.
import { shapes, toGeometry, walk } from './site-kit.js';

const TRAM = [[193645, 267183], [193687, 267226], [193724, 267258], [193798, 267314], [193869, 267367], [193954, 267431], [194003, 267466], [194025, 267478], [194066, 267496], [194084, 267504], [194129, 267516], [194177, 267522], [194278, 267528], [194322, 267530], [194365, 267530], [194404, 267524], [194442, 267514], [194469, 267505], [194496, 267493], [194527, 267474], [194558, 267452], [194605, 267402], [194673, 267289], [194738, 267180], [194773, 267122], [194799, 267088], [194832, 267057], [194875, 267024], [194936, 266991], [194982, 266973], [195018, 266961], [195073, 266944], [195137, 266920], [195206, 266895], [195303, 266862], [195331, 266852], [195359, 266839], [195408, 266812], [195458, 266773], [195494, 266745]];
const STEP = 8, TRAM_UP = .07, SKY_UP = .035, OFF = 3.7, SIDE = 1.35;
export const STOPS = [34, 1990]; // metres along the line: Mipo, Cheongsapo
export const CABINS = 56, SPEED = 1.15; // m/s, about 4 km/h
const COL = [0xd4493e, 0xe9b52f, 0x3f9a63, 0x3a78bd];
const STEEL = 0xc9cccd, STEEL2 = 0xa7abad, DECK = 0x7d705f, DECK2 = 0x716554, RAILW = 0x5f5449;

// lowest line above need[] that never climbs faster than `up`
export function envelope(need, step, up) { const y = need.slice(); for (let i = 1; i < y.length; i++) y[i] = Math.max(y[i], y[i - 1] - up * step); for (let i = y.length - 2; i >= 0; i--) y[i] = Math.max(y[i], y[i + 1] - up * step); return y; }
export function profile(ground) {
  const R = walk(TRAM, STEP), n = R.length; // side directions averaged so ribbons do not fold at the bends
  const N = R.map((r, i) => { const a = R[Math.max(0, i - 1)], b = R[Math.min(n - 1, i + 1)], u = b[0] - a[0], v = b[1] - a[1], l = Math.hypot(u, v) || 1; return [-v / l, u / l]; });
  const P = (i, o) => [R[i][0] + N[i][0] * o, R[i][1] + N[i][1] * o], G = (i, o) => ground(...P(i, o));
  const tram = envelope(R.map((r, i) => Math.max(G(i, 0), G(i, -1.6), G(i, 1.6)) + .35), STEP, TRAM_UP);
  const sky = envelope(R.map((r, i) => Math.max(tram[i] + 5.6, G(i, -OFF) + 4.6, G(i, -OFF - 2.4) + 4.2)), STEP, SKY_UP);
  return { R, N, P, G, tram, sky, n };
}
function ribbon(K, L, a, b, col, t0 = 1) { for (let i = t0; i < L.n; i++) K.quad(a(i - 1), b(i - 1), b(i), a(i), typeof col === 'function' ? col(i) : col); }

export function cabin(K) {
  const W = 1.62, L = 2.25, G = 0x27333c;
  K.box(0, .12, 0, W * .92, .26, L * .9, 0x8a8d8f, { skip: 't' });
  K.box(0, .38, 0, W, .82, L, 0xffffff, { skip: 'tb' });
  K.box(0, 1.2, 0, W * .97, .72, L * .97, G, { top: .9, skip: 'tb', g: .12 });
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) K.box(a * W * .455, 1.2, b * L * .46, .12, .74, .12, 0xffffff, { skip: 'tb', top: .9 });
  K.box(0, 1.92, 0, W * .92, .2, L * .92, 0xffffff, { top: .78, skip: 'b' });
  K.box(0, .52, L / 2 + .01, .5, .16, .04, 0xfff0c8, { g: .9, skip: 'n' });
}
// two joined cars, z along the track
function train(K, col) {
  for (const s of [-1, 1]) K.at(0, 0, s * 6.35, s > 0 ? 0 : Math.PI, () => {
    K.box(0, .25, 0, 2.2, .5, 11.4, 0x3a3d40); K.box(0, .7, -.2, 2.45, .95, 11.8, col, { skip: '' }); K.box(0, 1.65, -.2, 2.4, 1.0, 11.7, 0x24323b, { g: .1, top: .985 }); K.box(0, 2.65, -.2, 2.42, .42, 11.7, 0xf1ece0, { top: .88 });
    for (let i = 0; i < 6; i++) for (const e of [-1, 1]) K.box(e * 1.19, 1.62, -5.9 + i * 2.28, .07, 1.05, .2, 0xf1ece0);
    K.box(0, .75, 5.75, 2.3, .85, .5, col, { top: .85 }); K.box(0, 1.65, 5.6, 2.1, .95, .3, 0x24323b, { top: .8 }); for (const e of [-1, 1]) K.box(e * .8, 1.05, 6.0, .28, .2, .06, 0xfff2cf, { g: 1 });
  });
  K.box(0, .6, 0, 2.0, 2.0, 1.0, 0x4a4d50);
}
export const site = {
  id: 'blueline', x: 194480, z: 267180, show: 1130, near: 1130, shadow: false,
  probes: [[193690, 267230], [194130, 267516], [194470, 267505], [194800, 267088], [195303, 266862]],
  *build(K, { ground }) {
    const L = profile(ground), { R, N, P, G, tram, sky, n } = L, at = (o, y) => i => { const p = P(i, o); return [p[0], y(i), p[1]]; };
    this.line = L; yield;
    // ballast bed, rails, retaining sides
    ribbon(K, L, at(-1.6, i => tram[i]), at(1.6, i => tram[i]), i => i % 2 ? 0x8f8a82 : 0x87827a);
    for (const s of [-1, 1]) { const a = at(s * .66, i => tram[i] + .13), b = at(s * .78, i => tram[i] + .13), lo = at(s * 1.62, i => Math.min(G(i, s * 2.2), tram[i]) - .4), hi = at(s * 1.6, i => tram[i]); ribbon(K, L, a, b, 0x9b7a63); if (s < 0) ribbon(K, L, lo, hi, 0x8d877c); }
    yield; // timber walk on the sea side, with a rail at the edge
    const dk = i => tram[i] + .12; ribbon(K, L, at(1.75, dk), at(4.15, dk), i => i % 2 ? DECK : DECK2); ribbon(K, L, at(4.15, dk), at(4.15, i => dk(i) - .38), RAILW);
    K.near(() => {
      for (const h of [.55, 1.05]) ribbon(K, L, at(4.1, i => dk(i) + h - .05), at(4.1, i => dk(i) + h + .04), RAILW);
      for (let i = 0; i < n; i++) { const p = P(i, 4.1), y = dk(i), g = G(i, 4.1); K.box(p[0], Math.min(y, g) - .2, p[1], .12, y - Math.min(y, g) + 1.3, .12, RAILW, { skip: 'bt' }); }
    });
    yield; // capsule rails: two box beams, columns with a cross arm
    for (const s of [-1, 1]) { const o = -OFF + s * SIDE, y = i => sky[i], q = i => sky[i] - .42; ribbon(K, L, at(o - .24, y), at(o + .24, y), STEEL); ribbon(K, L, at(o + .24, y), at(o + .24, q), STEEL2); ribbon(K, L, at(o - .24, q), at(o - .24, y), STEEL2); ribbon(K, L, at(o + .24, q), at(o - .24, q), 0x8f9395); }
    for (let i = 1; i < n; i += 3) { const p = P(i, -OFF), g = ground(p[0], p[1]) - .6, top = sky[i] - .42, yaw = Math.atan2(R[i][2], R[i][3]); K.at(p[0], g, p[1], yaw, () => { K.box(0, 0, 0, .52, top - g - .3, .52, STEEL, { skip: 'bt' }); K.box(0, top - g - .42, 0, SIDE * 2 + .6, .42, .42, STEEL2, { skip: 't' }); K.block(0, 0, .6, .6, top - g); }); }
    yield; // stops: platform on the hill side of the track for the train, an upper deck for the cabins, one long roof
    STOPS.forEach((s, k) => { const i = Math.round(s / STEP), p = P(i, 0), y = tram[i], h = sky[i] - y; K.at(p[0], y, p[1], Math.atan2(R[i][2], R[i][3]), () => {
      const X = OFF; // local +x is the hill side
      K.box(X + .1, -2.5, 0, 3.6, 2.95, 26, 0xb7b0a4); K.box(X, h - .5, 0, 5.6, .22, 18, 0xa98660, { skip: '' }); K.box(X, h + 3.1, 0, 6.6, .28, 20, 0xf0efea, { skip: '', top: .96 });
      for (const z of [-8.5, -3, 3, 8.5]) for (const e of [-1, 1]) K.box(X + e * 2.6, 0, z, .22, h + 3.1, .22, STEEL2, { skip: 'bt' });
      for (const e of [-1, 1]) for (const v of [.35, .8]) K.box(X + e * 2.7, h - .3 + v, 0, .06, .09, 18, 0x6f7a80, { skip: '' });
      for (const z of [-6, 0, 6]) K.box(X, h + 3.0, z, .3, .08, 2.4, 0xfff1d0, { g: 1, skip: '' });
      K.at(0, .13, k ? -2 : 0, 0, () => train(K, k ? 0x3f8f9c : 0xc8503f));
    }); });
  },
  // cabins: one instanced mesh, moved when it is drawn
  after(mesh, THREE, mat) {
    const { P, sky, n } = this.line, ox = mesh.position.x, oz = mesh.position.z, len = (n - 1) * STEP, K = shapes(0, 0); cabin(K);
    const m = new THREE.InstancedMesh(toGeometry(THREE, K), mat, CABINS), E = m.instanceMatrix.array, half = CABINS / 2, gap = len / half, c = new THREE.Color(); m.name = 'site-blueline-cabins'; m.frustumCulled = false;
    for (let i = 0; i < CABINS; i++) m.setColorAt(i, c.set(COL[i % 4]));
    const line = [-1, 1].map(s => Array.from({ length: n }, (_, i) => P(i, -OFF + s * SIDE)));
    const move = t => { for (let i = 0; i < CABINS; i++) { const s = i < half ? 0 : 1, d = ((i % half + s * .5) * gap + t * SPEED) % len, q = (s ? len - d : d) / STEP, j = Math.min(n - 2, Math.floor(q)), f = q - j, a = line[s][j], b = line[s][j + 1], u = (b[0] - a[0]) / STEP, v = (b[1] - a[1]) / STEP, w = s ? -1 : 1, o = i * 16, l = Math.hypot(u, v) || 1, cs = v / l * w, sn = u / l * w; E[o] = cs; E[o + 1] = 0; E[o + 2] = -sn; E[o + 3] = 0; E[o + 4] = 0; E[o + 5] = 1; E[o + 6] = 0; E[o + 7] = 0; E[o + 8] = sn; E[o + 9] = 0; E[o + 10] = cs; E[o + 11] = 0; E[o + 12] = a[0] + (b[0] - a[0]) * f - ox; E[o + 13] = sky[j] + (sky[j + 1] - sky[j]) * f; E[o + 14] = a[1] + (b[1] - a[1]) * f - oz; E[o + 15] = 1; } m.instanceMatrix.needsUpdate = true; };
    move(0); m.onBeforeRender = () => move(performance.now() / 1000); mesh.add(m);
  },
};
