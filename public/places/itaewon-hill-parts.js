// Things that stand in the streets of Itaewon, built into the merged mesh of a zone (shapes.js).
//   Every part is drawn in the frame of a wall: x to the right of somebody facing the wall, y up from the ground, z out from the wall.
//   Sizes are those of real furniture and shop fittings (estimates), designs are plain types without a maker.
import { uv, board, blade, disc, menu, GLOW, BULB, LAMP, RUG, RUG2, PICS, SHELF, SUIT } from './itaewon-hill-art.js';

const { sin, cos, PI } = Math;
export function parts(THREE, S) {
  const M = new THREE.Matrix4(), dot = c => { const [a, b] = uv(c); return [a, b, a, b]; }, G = dot(GLOW), B = dot(BULB), L = dot(LAMP);
  const at = (x, y, z, ry = 0, rx = 0, rz = 0) => new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationY(ry)).multiply(new THREE.Matrix4().makeRotationX(rx)).multiply(M.makeRotationZ(rz));
  const put = (g, col, m, cell) => { S.geo(g, col, m, cell); g.dispose(); };
  const P = {
    at,
    /** round body from a list of [radius, height]; cell: a glowing texel */
    turn(x, y, z, prof, col, seg = 10, cell) { for (let i = 1; i < prof.length; i++) { const [r0, y0] = prof[i - 1], [r1, y1] = prof[i]; if (Math.abs(y1 - y0) < 1e-4) continue; put(new THREE.CylinderGeometry(r1, r0, y1 - y0, seg, 1, i > 1 && i < prof.length - 1), col, new THREE.Matrix4().makeTranslation(x, y + (y0 + y1) / 2, z), cell); } },
    lit(x, y, z, r, cell = B, seg = 6) { put(new THREE.SphereGeometry(r, seg, 4), '#ffffff', new THREE.Matrix4().makeTranslation(x, y, z), cell); },
    pic(x, y, z, w, h, cell, yaw = 0, col = '#ffffff') { S.face(x, y, z, w, h, yaw, uv(cell), col); },
    lean(x, y, z, w, h, cell, tilt, yaw = 0, col = '#ffffff') { put(new THREE.PlaneGeometry(w, h), col, at(x, y, z, yaw, -tilt).multiply(new THREE.Matrix4().makeTranslation(0, h / 2, 0)), cell && uv(cell)); },
    slab(x, y, z, w, h, d, col, ry, rx = 0, rz = 0) { put(new THREE.BoxGeometry(w, h, d), col, at(x, y, z, ry, rx, rz)); },

    // ---- on the wall
    fascia(u, y, w, i) { const h = w / 4; S.box(u, y - .05, .13, w + .1, h + .1, .24, '#3b3835'); P.pic(u, y, .262, w, h, board(i)); for (const k of [-.36, 0, .36]) { S.bar([u + k * w, y + h + .05, .1], [u + k * w, y + h + .22, .5], .012, '#2b2b2b', 4); P.lit(u + k * w, y + h + .2, .52, .035, G, 5); } },
    sign(u, y, w, i) { const h = w / 4; S.box(u, y, .06, w, h, .1, '#45413c'); P.pic(u, y, .116, w, h, board(i)); },
    blade(u, y, h, i, out = .12) { const w = h / 3; S.box(u, y, out + w / 2, .16, h, w, '#3a3734'); const m = out + w / 2; P.pic(u + .084, y + .03, m, w - .04, h - .06, blade(i), PI / 2); P.pic(u - .084, y + .03, m, w - .04, h - .06, blade(i), -PI / 2); S.box(u, y + h * .82, out / 2, .05, .05, out + .04, '#2c2c2c').box(u, y + h * .15, out / 2, .05, .05, out + .04, '#2c2c2c'); },
    disc(u, y, i, r = .42) { S.bar([u, y + r + .12, 0], [u, y + r + .12, .95], .018, '#26241f', 5); for (const z of [.3, .74]) S.bar([u, y + r + .12, z], [u, y + r * .7, z], .008, '#26241f', 4); for (const s of [1, -1]) put(new THREE.CircleGeometry(r, 16), '#ffffff', at(u + s * .025, y, .52, s * PI / 2), uv(disc(i))); S.geo(new THREE.CylinderGeometry(r, r, .046, 16, 1, true), '#2a2722', at(u, y, .52, 0, 0, PI / 2)); },
    awning(u, w, y, out, a, b, drop = .42) { const n = Math.max(4, Math.round(w / .34)); for (let i = 0; i < n; i++) { const x0 = u - w / 2 + w * i / n, x1 = x0 + w / n, c = i % 2 ? b : a; S.quad([x0, y - drop, out], [x1, y - drop, out], [x1, y, .08], [x0, y, .08], c); S.quad([x0, y - drop - .2, out + .01], [x1, y - drop - .2, out + .01], [x1, y - drop, out], [x0, y - drop, out], c); } for (const s of [-1, 1]) S.bar([u + s * w / 2, y - drop, .06], [u + s * w / 2, y - drop, out], .014, '#55524c', 4); },
    lantern(u, y) { S.bar([u, y + .3, 0], [u, y + .3, .34], .014, '#26241f', 4); P.turn(u, y, .34, [[.05, 0], [.1, .04], [.1, .22], [.02, .3]], '#2a2722', 6, null); P.lit(u, y + .13, .34, .095, L, 8); },
    window(u, y, w, h, cell = SHELF) { S.box(u, y - .05, .03, w + .12, h + .1, .08, '#4a4036'); P.pic(u, y, .078, w, h, cell); },
    flagpole(u, y, f) { S.bar([u, y, .02], [u, y + .75, .95], .016, '#8b8880', 5); const a = [u, y + .36, .47], b = [u, y + .75, .95]; S.quad([a[0], a[1] - .5, a[2] + .1], [b[0], b[1] - .52, b[2] + .04], b, a, '#ffffff', uv(f)); },
    stair(u, w, h, dir, z0 = .15) { // steel stairs along the wall up to a door
      const n = Math.round(h / .19), run = .25; for (let i = 0; i < n; i++) S.box(u + dir * i * run, h * (i + 1) / n - .04, z0 + w / 2, run + .03, .04, w, i % 2 ? '#5c5a56' : '#66635e');
      const e = u + dir * n * run; for (const z of [z0, z0 + w]) S.quad([u - dir * .15, 0, z], [u + dir * .15, 0, z], [e, h, z], [e - dir * .25, h, z], '#3d3b38');
      S.box(e + dir * .55, h - .06, z0 + w / 2, 1.3, .07, w, '#5c5a56'); for (const x of [e, e + dir * 1.15]) S.box(x, 0, z0 + w - .05, .07, h, .07, '#3d3b38');
      const y1 = .95, z = z0 + w; S.bar([u, y1, z], [e, h + y1, z], .02, '#8e2f26', 5).bar([e, h + y1, z], [e + dir * 1.2, h + y1, z], .02, '#8e2f26', 5); for (let i = 0; i <= 5; i++) S.bar([u + (e - u) * i / 5, h * i / 5, z], [u + (e - u) * i / 5, h * i / 5 + y1, z], .012, '#8e2f26', 4); S.bar([e + dir * 1.2, h, z], [e + dir * 1.2, h + y1, z], .016, '#8e2f26', 4);
      for (let i = 1; i < 9; i++) P.lit(u + (e - u) * i / 9, h * i / 9 + y1 + .03, z, .035, B, 5); S.box(e + dir * .55, h, .05, .92, 2.05, .08, '#5a1f1c'); P.window(e + dir * .55, h + 1.05, .5, .7); return e;
    },

    // ---- food
    stall(u, i, w, a, b, m) {
      S.box(u, 0, 1.18, w, .92, .52, '#5a4634').box(u, .92, 1.2, w + .12, .05, .64, '#b9a88c').box(u, .1, 1.45, w - .2, .72, .02, a); for (let k = 0; k < 7; k++) S.box(u - w / 2 + .2 + k * (w - .4) / 6, .1, 1.462, .03, .72, .015, b);
      P.window(u, 1.1, w - .3, 1.15); for (const s of [-1, 1]) S.box(u + s * (w / 2), 0, 1.42, .07, 2.35, .07, '#3b352f').box(u + s * w / 2, 2.3, .74, .06, .06, 1.4, '#3b352f');
      P.awning(u, w + .3, 2.86, 1.72, a, b, .5); P.sign(u, 2.98, w, i); for (const s of [-.3, .3]) { S.bar([u + s * w, 2.4, 1.1], [u + s * w, 2.16, 1.1], .008, '#222', 4); P.turn(u + s * w, 1.98, 1.1, [[.15, 0], [.05, .16]], '#2c2a27', 8); P.lit(u + s * w, 2, 1.1, .055, B); }
      if (m != null) P.pic(u - w / 2 + .36, .16, 1.475, .46, .575, menu(m));
    },
    tray(u, y, z, col, kind) { S.box(u, y, z, .36, .025, .26, '#9b9a95'); for (let i = 0; i < 6; i++) { const x = u - .11 + i % 3 * .11, q = z - .055 + (i / 3 | 0) * .11; if (kind === 'tri') P.turn(x, y + .02, q, [[.05, 0], [.008, .06]], col, 4); else if (kind === 'stick') { S.bar([x, y + .035, q - .05], [x + .01, y + .035, q + .05], .014, col, 5); } else if (kind === 'cup') P.turn(x, y + .02, q, [[.022, 0], [.03, .07]], col, 7); else S.ball(x, y + .04, q, .042, col, 6, .6); } },
    pot(u, y, z) { P.turn(u, y, z, [[.06, 0], [.11, .05], [.1, .15], [.035, .2], [.04, .25], [.004, .31]], '#b9b6ae', 10); S.bar([u + .09, y + .07, z], [u + .2, y + .2, z], .014, '#b9b6ae', 5).bar([u - .1, y + .06, z], [u - .16, y + .13, z], .01, '#a5a29b', 4).bar([u - .16, y + .13, z], [u - .08, y + .19, z], .01, '#a5a29b', 4); },
    sack(x, z, col, r = .2) { P.turn(x, 0, z, [[r * .9, 0], [r * 1.06, .14], [r * .95, .34], [r * 1.02, .38]], '#b8a582', 9); P.turn(x, .3, z, [[r * .9, 0], [r * .2, .15]], col, 9); },
    crate(x, y, z, col, w = .46) { S.box(x, y, z, w, .2, .34, '#8a6a45').box(x, y + .03, z + .174, w, .05, .01, '#a9865a').box(x, y + .12, z + .174, w, .05, .01, '#a9865a'); for (let i = 0; i < 8; i++) S.ball(x - w * .36 + i % 4 * w * .24, y + .21, z - .08 + (i >> 2) * .16, .058, col, 6); },
    loaves(x, y, z) { S.box(x, y, z, .7, .04, .4, '#7d5a38'); for (let i = 0; i < 6; i++) S.ball(x - .24 + i % 3 * .24, y + .06, z - .1 + (i / 3 | 0) * .2, .1, i % 2 ? '#b9803f' : '#c4914e', 8, .5); },

    // ---- seats and lights of the terraces
    chair(x, z, ry, col = '#4a3426') { // bentwood: round seat, four splayed legs, hooped back
      const c = cos(ry), s = sin(ry), w = (a, y, b) => [x + a * c + b * s, y, z - a * s + b * c]; P.turn(x, .43, z, [[.2, 0], [.205, .03]], col, 10); for (const [a, b] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) S.bar(w(a * .19, 0, b * .19), w(a * .14, .43, b * .14), .015, col, 5);
      let q = w(-.17, .43, -.15); for (let i = 1; i <= 6; i++) { const t = PI * i / 6, p = w(-.17 * cos(t), .45 + .43 * sin(t) ** .6, -.17 - .06 * sin(t)); S.bar(q, p, .014, col, 5); q = p; }
      S.bar(w(-.06, .45, -.17), w(-.06, .84, -.22), .009, col, 4).bar(w(.06, .45, -.17), w(.06, .84, -.22), .009, col, 4);
    },
    table(x, z, r = .38, top = '#6e4b30') { P.turn(x, 0, z, [[.23, 0], [.2, .03], [.03, .06], [.028, .7]], '#2c2a28', 9); P.turn(x, .71, z, [[r, 0], [r, .035]], top, 16); },
    glass(x, y, z, col) { P.turn(x, y, z, [[.026, 0], [.034, .12]], col, 7); S.ball(x, y + .12, z, .03, '#efe9db', 6, .4); },
    candle(x, y, z) { P.turn(x, y, z, [[.035, 0], [.042, .07]], '#8a3f2a', 7); P.lit(x, y + .075, z, .026); },
    planter(x, z, w, ry = 0) { P.slab(x, .24, z, w, .48, .34, '#544a40', ry); for (let i = 0; i < Math.round(w / .16); i++) { const u = (i + .5) / Math.round(w / .16) * w - w / 2, h = .1 + .07 * ((i * 7) % 5) / 5; S.geo(new THREE.SphereGeometry(.13 + h * .3, 6, 4), ['#38492f', '#46583a', '#50603f'][i % 3], at(x + u * cos(ry), .53 + h * .5, z - u * sin(ry), i)); } },
    bulbs(a, b, n, sag = .35) { let q = a; for (let i = 1; i <= n; i++) { const t = i / n, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; S.bar(q, p, .008, '#1d1d1d', 3); if (i < n) P.lit(p[0], p[1] - .06, p[2], .042, B, 5); q = p; } },

    // ---- shops of the main street
    rail(u, z, w, n, cols) { for (const s of [-1, 1]) S.bar([u + s * w / 2, 0, z], [u + s * w / 2, 1.5, z], .017, '#8f9194', 5).bar([u + s * w / 2, .03, z - .25], [u + s * w / 2, .03, z + .25], .02, '#8f9194', 5); S.bar([u - w / 2, 1.5, z], [u + w / 2, 1.5, z], .017, '#a4a6a8', 5); for (let i = 0; i < n; i++) { const x = u - w / 2 + .1 + (w - .2) * i / (n - 1), c = cols[i % cols.length], j = .02 * (i % 3 - 1); S.box(x, .72 + j, z, .055, .7, .44, c, .12 * (i % 3 - 1)); S.box(x, .82 + j, z + .24, .06, .5, .1, c, .2); } },
    dummy(x, z, ry, coat, shirt, trousers) { // tailor's dummy on a stand
      const w = (a, y, b) => [x + a * cos(ry) + b * sin(ry), y, z - a * sin(ry) + b * cos(ry)]; P.turn(x, 0, z, [[.17, 0], [.15, .03], [.02, .05], [.02, .8]], '#2b2826', 8);
      const oval = (y, a, b, h, a2, b2, c) => { const g = new THREE.CylinderGeometry(1, 1, h, 10, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const up = p.getY(i) > 0; p.setXYZ(i, p.getX(i) * (up ? a2 : a), p.getY(i), p.getZ(i) * (up ? b2 : b)); } g.computeVertexNormals(); put(g, c, at(x, y + h / 2, z, ry)); };
      if (trousers) { oval(.12, .1, .1, .74, .17, .13, trousers); } oval(.8, .2, .15, .32, .185, .13, coat); oval(1.12, .185, .13, .28, .235, .14, coat); oval(1.4, .235, .14, .08, .08, .07, coat); P.turn(x, 1.46, z, [[.055, 0], [.05, .08], [.02, .1]], '#c9b08a', 8); for (const s of [-1, 1]) S.bar(w(s * .24, 1.4, 0), w(s * .3, .88, .03), .05, coat, 6); const f = w(0, 1.06, .148); P.slab(f[0], f[1] + .17, f[2], .09, .34, .02, shirt, ry, -.02);
    },
    capTable(u, z, w) { S.box(u, .7, z, w, .04, .7, '#6d675e'); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) S.box(u + a * (w / 2 - .05), 0, z + b * .3, .04, .7, .04, '#77736c'); S.box(u, .42, z + .355, w, .3, .015, '#3a4152'); for (let i = 0; i < 12; i++) { const x = u - w * .42 + i % 6 * w * .168, q = z - .17 + (i / 6 | 0) * .32, c = ['#20304e', '#7f2b2a', '#23231f', '#c7bfae', '#4a5a3c', '#8c6a3a'][(i * 5) % 6]; S.ball(x, .75, q, .095, c, 8, .85); S.box(x, .75, q + .11, .14, .012, .12, c); } },
    bags(u, y, z, w, cols) { S.bar([u - w / 2, y, z], [u + w / 2, y, z], .014, '#77746e', 4); const n = Math.round(w / .4); for (let i = 0; i < n; i++) { const x = u - w / 2 + (i + .5) * w / n; S.box(x, y - .52, z, .3, .24, .12, cols[i % cols.length]).box(x, y - .36, z + .066, .28, .1, .012, cols[(i + 1) % cols.length]); S.bar([x - .1, y - .28, z], [x, y - .01, z], .008, '#2b2019', 4).bar([x + .1, y - .28, z], [x, y - .01, z], .008, '#2b2019', 4); } },
    aframe(x, z, ry, m) { P.lean(x + sin(ry) * .22, .02, z + cos(ry) * .22, .56, .8, menu(m), .2, ry); P.lean(x - sin(ry) * .22, .02, z - cos(ry) * .22, .56, .8, menu(m), .2, ry + PI); },

    // ---- antiques
    armchair(x, z, ry, cloth, wood = '#5a3621') { const w = (a, b) => [x + a * cos(ry) + b * sin(ry), z - a * sin(ry) + b * cos(ry)], bx = (a, y, b, W, H, D, c, rx = 0) => { const [p, q] = w(a, b); P.slab(p, y + H / 2, q, W, H, D, c, ry, rx); };
      for (const [a, b] of [[-.27, .25], [.27, .25], [-.25, -.25], [.25, -.25]]) { const [p, q] = w(a, b); P.turn(p, 0, q, [[.015, 0], [.03, .1], [.022, .28]], wood, 6); } bx(0, .27, 0, .62, .07, .58, wood); bx(0, .34, .02, .54, .11, .5, cloth); bx(0, .5, -.27, .5, .5, .09, cloth, -.16); bx(0, .97, -.33, .58, .07, .07, wood, -.16); for (const s of [-1, 1]) { bx(s * .28, .5, -.27, .05, .5, .07, wood, -.16); bx(s * .29, .6, .0, .06, .05, .5, wood); bx(s * .29, .34, .21, .04, .27, .04, wood); } },
    chest(u, z, w, h, d, col, n = 3) { S.box(u, .1, z, w, h - .14, d, col).box(u, h - .04, z, w + .06, .04, d + .05, col); for (const s of [-1, 1]) for (const e of [-1, 1]) P.turn(u + s * (w / 2 - .05), 0, z + e * (d / 2 - .05), [[.022, 0], [.035, .1]], col, 6); const H = (h - .24) / n; for (let i = 0; i < n; i++) { S.box(u, .15 + i * H, z + d / 2 + .008, w - .1, H - .035, .018, '#8a5d38'); for (const s of [-.26, .26]) S.ball(u + s * w, .15 + i * H + H * .45, z + d / 2 + .028, .018, '#b08d4c', 6); } },
    wardrobe(u, z, w = 1.05, h = 1.95) { const c = '#4b2c1c'; S.box(u, .1, z, w, h - .2, .5, c).box(u, h - .1, z, w + .12, .07, .58, '#5a3723').box(u, h - .03, z, w * .55, .12, .4, c).box(u, 0, z, w + .06, .1, .54, '#3c2316'); for (const s of [-1, 1]) { S.box(u + s * w * .24, .2, z + .255, w * .44, h - .42, .02, '#6b4229'); S.quad([u + s * w * .24 - w * .15, .55, z + .268], [u + s * w * .24 + w * .15, .55, z + .268], [u + s * w * .24 + w * .15, h - .4, z + .268], [u + s * w * .24 - w * .15, h - .4, z + .268], s > 0 ? '#9fb0b4' : '#7c5133'); } S.ball(u + .03, .95, z + .285, .02, '#b08d4c', 6); },
    mirror(x, z, ry, w = .7, h = 1.6) { const c = '#a5813f', T = .14; const m = at(x, 0, z, ry, -T), add = (a, y, b, W, H, D, k) => put(new THREE.BoxGeometry(W, H, D), k, m.clone().multiply(new THREE.Matrix4().makeTranslation(a, y + H / 2, b))); add(0, .02, 0, w - .1, h - .06, .02, '#a9babe'); for (const s of [-1, 1]) add(s * (w / 2 - .03), 0, .015, .08, h, .05, c); for (const y of [0, h - .06]) add(0, y, .015, w, .08, .05, c); add(0, h, .015, w * .45, .1, .045, c); add(0, h + .08, .015, w * .2, .07, .04, '#b8944c'); add(-w * .12, .1, .016, .02, h * .8, .004, '#cfdadb'); },
    clock(u, z) { const c = '#50301d'; S.box(u, 0, z, .46, .4, .3, c).box(u, .4, z, .34, 1.05, .24, '#5d3a24').box(u, 1.45, z, .46, .46, .3, c).box(u, 1.91, z, .52, .05, .34, '#3f2517'); S.geo(new THREE.CircleGeometry(.16, 18), '#e6dcc0', at(u, 1.68, z + .153)); S.bar([u, 1.68, z + .158], [u, 1.79, z + .158], .006, '#1c1814', 4).bar([u, 1.68, z + .158], [u + .07, 1.63, z + .158], .006, '#1c1814', 4); S.quad([u - .1, .55, z + .123], [u + .1, .55, z + .123], [u + .1, 1.35, z + .123], [u - .1, 1.35, z + .123], '#2a1c14'); S.bar([u, 1.3, z + .13], [u, .8, z + .13], .006, '#b08d4c', 4); S.geo(new THREE.CircleGeometry(.055, 12), '#c49d55', at(u, .76, z + .134)); },
    floorLamp(x, z, h = 1.5, r = .24) { P.turn(x, 0, z, [[.15, 0], [.13, .03], [.02, .07], [.014, .5], [.026, .56], [.012, .62], [.012, h - .1]], '#8c6c38', 8); P.turn(x, h - .16, z, [[r, 0], [r * .55, .3]], '#e9cf9e', 12, L); },
    tableLamp(x, y, z, k = 1) { P.turn(x, y, z, [[.08 * k, 0], [.07 * k, .03 * k], [.025 * k, .06 * k], [.05 * k, .15 * k], [.012 * k, .26 * k], [.012 * k, .32 * k]], '#8c6c38', 8); P.turn(x, y + .28 * k, z, [[.17 * k, 0], [.09 * k, .2 * k]], '#e9cf9e', 12, L); },
    chandelier(x, y, z) { S.bar([x, y + .55, z], [x, y, z], .01, '#8c6c38', 4); P.turn(x, y - .1, z, [[.01, 0], [.05, .06], [.02, .14]], '#a07d42', 7); for (let i = 0; i < 6; i++) { const a = i * PI / 3, p = [x + .26 * sin(a), y + .02, z + .26 * cos(a)]; S.bar([x, y - .04, z], p, .009, '#a07d42', 4); P.turn(p[0], p[1], p[2], [[.03, 0], [.012, .02], [.012, .08]], '#e6dcc4', 5); P.lit(p[0], p[1] + .11, p[2], .024, B, 5); S.ball(p[0], p[1] - .06, p[2], .014, '#cdd6d8', 5, 1.8); } },
    globe(x, y, z) { P.turn(x, y, z, [[.1, 0], [.08, .02], [.015, .05], [.015, .1]], '#4b2c1c', 8); S.ball(x, y + .26, z, .15, '#7d8d80', 12); S.geo(new THREE.TorusGeometry(.172, .007, 4, 16), '#a5813f', at(x, y + .26, z, .6, 0, .4)); },
    horn(x, y, z) { S.box(x, y, z, .34, .16, .34, '#5a3621'); P.turn(x, y + .16, z, [[.13, 0], [.13, .012]], '#1b1a19', 14); const g = new THREE.CylinderGeometry(.2, .02, .42, 10, 1, true); put(g, '#a5813f', at(x - .03, y + .46, z + .06, -.3, .75)); S.bar([x - .1, y + .16, z - .12], [x - .06, y + .32, z - .07], .014, '#a5813f', 5); },
    vase(x, y, z, col, h = .3) { P.turn(x, y, z, [[h * .18, 0], [h * .36, h * .4], [h * .3, h * .65], [h * .12, h * .85], [h * .18, h]], col, 9); },
    frames(u, z, n = 3) { for (let i = 0; i < n; i++) { const w = .52 + .12 * (i % 2), h = .66 + .1 * (i % 3), x = u + (i - (n - 1) / 2) * .3, d = z + i * .09; P.lean(x, .02, d, w, h, null, .2, .06 * i, '#8c6a34'); P.lean(x, .07, d + .012, w - .1, h - .1, PICS(i % 3), .2, .06 * i); } },
    rugs(u, z) { const m = (x, y, c) => { S.geo(new THREE.CylinderGeometry(.1, .1, 1.5, 10), c, at(x, y, z, 0, 0, PI / 2)); for (const s of [-1, 1]) S.geo(new THREE.CircleGeometry(.055, 8), '#d2c3a2', at(x + s * .753, y, z, s * PI / 2)); }; m(u, .1, '#6f2a24'); m(u + .05, .1, '#6f2a24'); S.geo(new THREE.CylinderGeometry(.1, .1, 1.45, 10), '#2f4358', at(u, .1, z + .21, 0, 0, PI / 2)); S.geo(new THREE.CylinderGeometry(.1, .1, 1.4, 10), '#8d6b3c', at(u + .03, .275, z + .1, 0, 0, PI / 2)); },
    carpet(u, y, w, h, k = 0) { S.bar([u - w / 2 - .08, y + h, .1], [u + w / 2 + .08, y + h, .1], .018, '#5a3621', 5); P.pic(u, y, .09, w, h, k ? RUG2 : RUG); },

    // ---- a small delivery van, 4.4 m, along x, its back doors open at -x
    van(u, z, col = '#d8d6cf') {
      const w = 1.66, h = .42, side = [[-2.15, h], [2.05, h], [2.2, .75], [2.12, 1.02], [1.72, 1.12], [1.22, 1.86], [-2.12, 1.9]], Q = (a, b, c, d, k) => S.quad(a, b, c, d, k);
      for (const s of [-1, 1]) { const b = side.map(([x, y]) => [u + x, y, z + s * w / 2]); for (let i = 1; i < b.length - 1; i++) { const t = s > 0 ? [b[0], b[i], b[i + 1]] : [b[0], b[i + 1], b[i]]; Q(t[0], t[1], t[2], t[2], col); } const y = z + s * (w / 2 + .006), q = (x0, y0, x1, y1, x2, y2, x3, y3, k) => Q([u + x0, y0, y], [u + x1, y1, y], [u + x2, y2, y], [u + x3, y3, y], k); q(.55, 1.14, 1.58, 1.14, 1.16, 1.74, .55, 1.74, '#20282c'); q(.42, .5, .45, .5, .45, 1.8, .42, 1.8, '#8d8b85'); q(-.9, .5, -.87, .5, -.87, 1.8, -.9, 1.8, '#8d8b85'); q(-2.1, .62, 1.9, .62, 1.9, .7, -2.1, .7, '#77756f');
        for (const x of [-1.35, 1.35]) { S.geo(new THREE.CylinderGeometry(.31, .31, .2, 16), '#1d1d1e', at(u + x, .31, z + s * (w / 2 - .09), 0, PI / 2)); S.geo(new THREE.CylinderGeometry(.18, .18, .205, 10), '#94979a', at(u + x, .31, z + s * (w / 2 - .086), 0, PI / 2)); } S.box(u + 1.5, 1.02, z + s * (w / 2 + .1), .1, .17, .16, '#2a2b2c'); }
      for (let i = 1; i < side.length - 1; i++) { const [a, b] = side[i], [c, d] = side[i + 1], k = i === 4 ? '#263036' : col; Q([u + a, b, z + w / 2], [u + a, b, z - w / 2], [u + c, d, z - w / 2], [u + c, d, z + w / 2], k); }
      S.box(u, .3, z, 4.1, .13, w - .1, '#2b2b2b').box(u + 2.16, .42, z, .1, .2, w - .06, '#3a3b3c'); for (const s of [-1, 1]) { S.box(u + 2.17, .72, z + s * .6, .06, .17, .28, '#e4e4dd'); S.box(u - 2.14, .8, z + s * .79, .04, .3, .08, '#8c2420'); }
      // the open back: a dark hold with a blanket and a chest, doors swung out to the sides
      Q([u - 2.16, .5, z - .74], [u - 2.16, .5, z + .74], [u - 2.16, 1.8, z + .74], [u - 2.16, 1.8, z - .74], '#17181a'); S.box(u - 2.36, .46, z, .42, .05, 1.4, '#4c4f52'); for (const s of [-1, 1]) P.slab(u - 2.52, 1.14, z + s * .86, .74, 1.32, .04, col, s * -.35); P.pic(u - 2.17, .52, z + .3, .6, .5, RUG, -PI / 2);
    },
    suits(u, y, w, h) { P.window(u, y, w, h, SUIT); },
  };
  return P;
}
