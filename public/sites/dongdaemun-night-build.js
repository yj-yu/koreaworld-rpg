// Shapes of the Dongdaemun night: a yellow tent, a big bundle, a one ton lorry, a coach, a loaded motorbike and a hand cart.
//   Sizes: tents 2.7 x 2.2 m with eaves at 2.05 m, one ton lorry 5.1 x 1.74 m, coach 11.6 x 2.5 m (usual sizes, estimates here).
import { hash } from './dongdaemun-night-rules.js';
const { sin, cos, sign, abs, PI, sqrt, max, min } = Math;

export function builder(s, A, T, ground) {
  // a frame: metres to the right, up and to the front of a thing that stands at (x, z) and looks along yaw
  const frame = (x, z, yaw, y = ground(x, z)) => { const c = cos(yaw), n = sin(yaw); return Object.assign((a, b, d) => [x + a * c + d * n, y + b, z - a * n + d * c], { yaw, x, z, y }); };
  const box = (P, a, b, d, w, h, l, o = {}) => { const p = P(a, b, d); s.box(p[0], p[1], p[2], w, h, l, { ...o, yaw: P.yaw + (o.turn || 0) }); };
  // a stuffed vinyl bag: a ball pressed towards a box
  const lump = new T.SphereGeometry(1, 8, 4), pos = lump.attributes.position, uv = lump.attributes.uv, soft = v => sign(v) * sqrt(sqrt(abs(v)));
  for (let i = 0; i < pos.count; i++) { const x = soft(pos.getX(i)), y = max(-1, min(1, soft(pos.getY(i)) * 1.09)), z = soft(pos.getZ(i)); pos.setXYZ(i, x * .5, y * .5 + .5, z * .5); uv.setXY(i, .5 + .36 * x + .13 * z, .5 + .36 * y - .13 * z); }
  lump.computeVertexNormals();
  const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), S = new T.Vector3();
  const bag = (p, w, h, d, yaw, k = 0, lean = 0) => s.add(lump, M.compose(V.set(...p), Q.setFromEuler(E.set(lean, yaw, 0, 'YXZ')), S.set(w, h, d)), { cell: A.bags[k] });

  function tent(x, z, yaw, k) {
    const P = frame(x, z, yaw), H = 2.05, w = 1.35, d = 1.1, wall = { cell: A.wall }, r = q => hash(k, q), tilt = .06 * (r(1) - .5), top = [P(-.45, H + .62, tilt), P(.45, H + .62, tilt)];
    const c = [P(-w - .08, H, d + .12), P(w + .08, H, d + .12), P(w + .08, H, -d), P(-w - .08, H, -d)], shade = [0xffffff, 0xf4ead0, 0xfff6dd, 0xe9d9b4][k & 3];
    s.quad(c[0], c[1], top[1], top[0], { cell: A.roof, color: shade }).quad(c[2], c[3], top[0], top[1], { cell: A.roof, color: shade }).quad(c[1], c[2], top[1], top[1], { cell: A.roof, color: shade, normal: [cos(yaw), .6, -sin(yaw)] }).quad(c[3], c[0], top[0], top[0], { cell: A.roof, color: shade, normal: [-cos(yaw), .6, sin(yaw)] });
    for (let i = 0; i < 4; i++) { const a = c[i], b = c[(i + 1) % 4]; s.quad([a[0], a[1] - .24, a[2]], [b[0], b[1] - .24, b[2]], b, a, { cell: A.hem, color: shade }); }
    // three walls, the back one hung with clothes
    s.quad(P(w, -.1, -d), P(-w, -.1, -d), P(-w, H, -d), P(w, H, -d), wall); if (r(2) < .78) s.quad(P(-w, .5, .05 - d), P(w, .5, .05 - d), P(w, H - .1, .05 - d), P(-w, H - .1, .05 - d), { cell: A.back });
    s.quad(P(-w, -.1, d - .7), P(-w, -.1, -d), P(-w, H, -d), P(-w, H, d - .7), wall).quad(P(w, -.1, -d), P(w, -.1, d - .7), P(w, H, d - .7), P(w, H, -d), wall);
    for (const a of [-w, w]) s.quad(P(a - .03, -.3, d), P(a + .03, -.3, d + .02), P(a + .03, H, d + .02), P(a - .03, H, d), { color: 0xb9bdc0 });
    // the table with its cloth, tilted goods, stacks at the back of it
    const g = A.goods[k % 4], y = .72; box(P, 0, -.1, d - .38, 2.3, y + .1, .9, { cell: A.cloth, skip: 'bnt', color: [0xffffff, 0x9fb0d8, 0xb8d0a8, 0x8a8a92][(r(3) * 4) | 0] });
    s.quad(P(-1.2, y, d + .1), P(1.2, y, d + .1), P(1.2, y + .16, d - .85), P(-1.2, y + .16, d - .85), { cell: g });
    for (let i = 0; i < 3; i++) if (r(10 + i) < .7) box(P, -.85 + i * .85 + .2 * (r(20 + i) - .5), y + .1, d - .72, .34, .16 + .2 * r(30 + i), .26, { cell: A.stack, turn: .3 * (r(40 + i) - .5) });
    // a rail of clothes on one side of the front, bulbs on a sagging wire
    if (r(4) < .72) { const a = r(5) < .5 ? -1 : 1, x0 = a * (w - .18); s.quad(P(x0, .62, d + .62), P(x0, .62, d - .5), P(x0, 1.86, d - .5), P(x0, 1.86, d + .62), { cell: A.rail }); }
    else s.quad(P(-1.15, .98, d + .02), P(.05, .98, d + .02), P(.05, 1.92, d + .02), P(-1.15, 1.92, d + .02), { cell: A.rail });
    for (const a of [-.72, .1, .82]) { const b = 1.66 + .1 * abs(a), e = d - .28; s.quad(P(a - .07, b, e), P(a + .07, b, e), P(a + .07, b + .2, e), P(a - .07, b + .2, e), { cell: A.bulb }).quad(P(a, b, e - .07), P(a, b, e + .07), P(a, b + .2, e + .07), P(a, b + .2, e - .07), { cell: A.bulb }); }
    s.quad(P(-w, H - .16, d - .28), P(w, H - .16, d - .28), P(w, H - .145, d - .28), P(-w, H - .145, d - .28), { color: 0x222222 });
    return P;
  }
  const wheel = (P, a, b, d, r) => { s.quad(P(a, b - r, d - r), P(a, b - r, d + r), P(a, b + r, d + r), P(a, b + r, d - r), { cell: A.wheel }); };
  function lorry(x, z, yaw, k, load) { // front is +d
    const P = frame(x, z, yaw), c = 0xffffff;
    box(P, 0, .45, 1.72, 1.7, 1.45, 1.55, { cell: A.cab, skip: 'bnst' }); box(P, 0, .45, 1.72, 1.7, 1.45, 1.55, { cell: A.front, skip: 'bnewt' }); box(P, 0, .45, 1.72, 1.7, 1.45, 1.55, { color: 0xdfe0dd, skip: 'bsew' });
    box(P, 0, .5, -.75, 1.62, .28, 3.3, { color: 0x24272a, skip: 't' });
    for (const a of [-.83, .83]) box(P, a, .78, -.8, .05, .38, 3.2, { cell: A.bed, tile: 1.6, tileY: .4 });
    box(P, 0, .78, -.8, 1.62, .04, 3.2, { color: 0x4c5560 }); box(P, 0, .55, -2.42, 1.7, .24, .05, { cell: A.bed }); // the tailgate hangs open
    for (const a of [-.87, .87]) for (const d of [1.55, -1.5]) wheel(P, a, .34, d, .34);
    for (const a of [-.8, .8]) box(P, a, .1, -1.5, .16, .48, .62, { color: 0x151618, skip: 't' });
    box(P, 0, .12, 1.55, 1.5, .4, .6, { color: 0x151618, skip: 't' });
    for (let i = 0; i < load; i++) { const lay = i / 8 | 0, j = i % 8; bag(P(-.4 + (j & 1) * .8, .82 + lay * .55, .4 - (j >> 1) * .78 - lay * .1), .78, .58, .74, P.yaw + (hash(k, i) - .5) * .3, hash(k, i, 3) * 4 | 0); }
    return P;
  }
  function coach(x, z, yaw) {
    const P = frame(x, z, yaw), L = 11.6, W = 2.5, H = 2.95, y = .32, a = W / 2, l = L / 2;
    s.quad(P(a, y, l), P(a, y, -l), P(a, y + H, -l), P(a, y + H, l), { cell: [A.coach[2], A.coach[1], A.coach[0], A.coach[3]] }).quad(P(-a, y, -l), P(-a, y, l), P(-a, y + H, l), P(-a, y + H, -l), { cell: A.coach });
    s.quad(P(-a, y, l), P(a, y, l), P(a, y + H, l), P(-a, y + H, l), { cell: A.nose }).quad(P(a, y, -l), P(-a, y, -l), P(-a, y + H, -l), P(a, y + H, -l), { cell: A.nose, color: 0x8f949a });
    s.quad(P(-a, y + H, l), P(a, y + H, l), P(a, y + H, -l), P(-a, y + H, -l), { color: 0xcfd3d6 }); box(P, 0, y + H, -1, 1.7, .2, 3.4, { color: 0xc3c7ca });
    for (const q of [-a - .01, a + .01]) for (const d of [3.6, -2.9]) wheel(P, q, .5, d, .5);
    return P;
  }
  function bike(x, z, yaw, k) { // a porter's motorbike with a tall rack behind the seat
    const P = frame(x, z, yaw), dark = { color: 0x1b1c1f }, red = { color: k & 1 ? 0x7c1d1a : 0x1f3f63 }, tyre = new T.CylinderGeometry(.29, .29, .1, 10); tyre.rotateZ(PI / 2);
    for (const d of [.62, -.62]) { s.add(tyre, [...P(0, .29, d), yaw], { color: 0x17181a }); wheel(P, .055, .29, d, .27); wheel(P, -.055, .29, d, .27); } tyre.dispose();
    s.bar(P(0, .3, .64), P(0, .98, .4), .035, dark); s.bar(P(-.34, 1.02, .34), P(.34, 1.02, .34), .02, dark); s.bar(P(0, .75, .42), P(0, .42, -.1), .05, red);
    box(P, 0, .3, -.02, .26, .3, .42, { color: 0x5a5d60 }); box(P, 0, .62, .1, .28, .2, .42, red); box(P, 0, .74, -.25, .28, .1, .5, dark); box(P, 0, .62, -.72, .6, .04, .62, { color: 0x3c3f42, skip: '' });
    for (const a of [-.29, .29]) s.bar(P(a, .64, -1), P(a, 1.35, -1), .015, { color: 0x8c8f92, sides: 4 });
    box(P, 0, .84, .55, .16, .14, .1, { cell: A.bulb }); bag(P(0, .66, -.7), .74, .5, .62, yaw, k % 4); bag(P(.02, 1.13, -.72), .7, .46, .58, yaw + .1, (k + 2) % 4);
  }
  function cart(x, z, yaw, k, load) { // the flat hand cart of the market
    const P = frame(x, z, yaw), m = { color: 0x35608c }; box(P, 0, .2, 0, .72, .05, 1.15, { ...m, skip: '' });
    for (const a of [-.32, .32]) { s.bar(P(a, .22, -.56), P(a, 1.02, -.66), .02, m); for (const d of [-.42, .42]) wheel(P, a, .1, d, .1); } s.bar(P(-.32, 1.02, -.66), P(.32, 1.02, -.66), .02, m);
    for (let i = 0; i < load; i++) bag(P((hash(k, i) - .5) * .06, .25 + i * .52, .03), .8, .56, .98, P.yaw + (hash(k, i, 2) - .5) * .16, (k + i) % 4);
  }
  function board(x, z, yaw, i) { // the name of a place, lit, on a stand
    const P = frame(x, z, yaw); for (const a of [-.6, .6]) s.bar(P(a, 0, 0), P(a, 2.5, 0), .02, { color: 0x8b8f93, sides: 4 });
    box(P, 0, 1.96, 0, 1.6, .5, .09, { cell: A.signs[i], skip: 'tbew' }); box(P, 0, 1.96, 0, 1.6, .5, .09, { color: 0x3a3d40, skip: 'sn' });
  }
  return { frame, box, bag, tent, lorry, coach, bike, cart, board, lump, done() { lump.dispose(); } };
}
