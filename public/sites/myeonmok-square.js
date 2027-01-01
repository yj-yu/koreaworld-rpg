// The square of Myeonmok station (면목역 광장), north-west corner of 겸재로 and 면목로: a stone stage with a white wall and its screen, the dark two-storey house at the north-west, a white pergola,
// the glass lift house, glass fences round the shafts, grey booths with green roofs along the kerb, a green shade over a round bench at the corner, planes, pines and zelkovas.
//   Looked at, never stored: aerial picture of Kakao Map for places and sizes, road view 1212504276, 1212504278, 1212504281, 1212248671, 1212248674, 1212249612 (June 2026) and 1198251544 (July 2025).
//   Heights, the back of the white wall and the single trees are by eye (추정). One mesh, one draw. Loaded by ../visit/places.js.
import { KIND, mesher, roofMaterial } from '../markets/mangwon-roof.js';
const { PI, sin, cos, min, max, hypot } = Math;
const lin = h => [h >> 16 & 255, h >> 8 & 255, h & 255].map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
const STONE = lin(0xbdb8ac), EDGE = lin(0xa19c92), WALL = lin(0xe3e2dc), DARK = lin(0x3d4043), DARK2 = lin(0x2b2d30), FRAME = lin(0x54585b), BLACK = lin(0x17191b), PANE = lin(0x4f6c6e), GLASS = lin(0x8fa9a3), STEEL = lin(0xa4a8a8), WHITE = lin(0xeceded), BOOTH = lin(0x6b6f72), ROOF = lin(0x3c645f), GRATE = lin(0x5c7f78), WOOD = lin(0x8a6b4a), SCREEN = lin(0x35608c);
const O = [9626, -2456];
/** kind, x, z, height: trees by the crowns of the aerial picture */
export const TREES = [['zelk', 9643.5, -2478, 9], ['zelk', 9645.5, -2469, 10], ['zelk', 9649.5, -2450.5, 9.5], ['zelk', 9642.5, -2443.3, 8], ['zelk', 9648, -2440.8, 8.5], ['zelk', 9603.5, -2463.5, 9], ['zelk', 9606, -2457, 9], ['zelk', 9608.5, -2446, 9.5], ['zelk', 9612, -2438, 9], ['zelk', 9617.5, -2431.5, 8.5], ['zelk', 9635.8, -2444.2, 5], ['zelk', 9637.3, -2435.6, 5], ['pine', 9611, -2480.4, 9], ['pine', 9617, -2480.8, 8.5]];
/** Everything that stands there as outlines on the ground: { at: [x, z], yaw, w, d, h }. yaw 0 looks south */
export const PARTS = {
  stage: { at: [9618, -2453.4], yaw: PI / 2 + .26, w: 19.4, d: 8.6, h: .42 }, wall: { at: [9613.3, -2452.2], yaw: PI / 2 + .26, w: 18.6, d: .5, h: 3.7 }, house: { at: [9606.9, -2472.4], yaw: PI / 2 + .16, w: 9.2, d: 4.6, h: 6.7 },
  pergola: { at: [9645.7, -2456.9], yaw: PI / 2 + .2, w: 12.2, d: 3.4, h: 2.9 }, lift: { at: [9641.2, -2436.2], yaw: -.14, w: 2.7, d: 5.1, h: 5.3 }, shade: { at: [9652.4, -2437.6], yaw: .5, w: 5.2, d: 5.2, h: 3.1 }, shaft: { at: [9655.6, -2446.6], yaw: PI / 2 + .12, w: 8.6, d: 2.3, h: 1.65 },
  booths: [[9650.4, -2476.5], [9651.5, -2470], [9652.5, -2463.5]].map(at => ({ at, yaw: PI / 2 + .15, w: 5.2, d: 2.2, h: 2.75 })).concat([{ at: [9628.5, -2427.2], yaw: -.2, w: 3.6, d: 2, h: 2.75 }]),
};
/** y(x, z): ground. Returns solids [pts, top] */
export function build(M, y) {
  const solids = [], floors = [];
  const on = p => { const s = sin(p.yaw), c = cos(p.yaw), at = (r, f) => [p.at[0] + c * r + s * f, p.at[1] - s * r + c * f], a = p.w / 2, b = p.d / 2, ring = [[-a, -b], [a, -b], [a, b], [-a, b]].map(q => at(...q)), H = ring.map(q => y(...q)), lo = min(...H), hi = max(...H); // r to the right, f out of the front
    return { p, at, ring, lo, hi, pt: (r, v, f, base = hi) => { const q = at(r, f); return [q[0], base + v, q[1]]; }, box: (r, v, f, w, h, d, col, k, skip, base = hi) => { const q = at(r, f); M.box(q[0], base + v, q[1], p.yaw, w, h, d, col, k, skip); } }; };
  const stand = (S, top = S.p.h) => solids.push([S.ring.flat(), S.hi + top]);

  { // the stage: granite slabs on a step
    const S = on(PARTS.stage), { w, d, h } = S.p; S.box(0, S.lo - S.hi - .3, 0, w, h + S.hi - S.lo + .3, d, STONE, 0, 'b'); S.box(0, S.lo - S.hi - .3, d / 2 + .2, w, h / 2 + S.hi - S.lo + .3, .4, EDGE, 0, 'b'); floors.push([S.ring.flat(), S.hi + h]);
    for (let i = 1; i < 8; i++) M.bar(S.pt(-w / 2 + w * i / 8, h + .002, -d / 2), S.pt(-w / 2 + w * i / 8, h + .002, d / 2), .006, EDGE);
  }
  { // white wall: lower to the south, joints, a screen on two legs that looks over the stage
    const S = on(PARTS.wall), { w, d, h } = S.p, e = d / 2, P = (r, v, f) => S.pt(r, v, f), lowR = 2.7;
    M.quad(P(-w / 2, -.3, e), P(w / 2, -.3, e), P(w / 2, h, e), P(-w / 2, lowR, e), WALL, 0, [0, 0, w, h]); M.quad(P(w / 2, -.3, -e), P(-w / 2, -.3, -e), P(-w / 2, lowR, -e), P(w / 2, h, -e), WALL, 0, [0, 0, w, h]);
    M.quad(P(-w / 2, lowR, e), P(w / 2, h, e), P(w / 2, h, -e), P(-w / 2, lowR, -e), EDGE); M.quad(P(w / 2, -.3, e), P(w / 2, -.3, -e), P(w / 2, h, -e), P(w / 2, h, e), WALL); M.quad(P(-w / 2, -.3, -e), P(-w / 2, -.3, e), P(-w / 2, lowR, e), P(-w / 2, lowR, -e), WALL);
    for (let i = 1; i < 10; i++) { const r = -w / 2 + w * i / 10, t = lowR + (h - lowR) * i / 10; M.bar(P(r, .45, e + .002), P(r, t - .02, e + .002), .007, EDGE); } M.bar(P(-w / 2, 1.9, e + .002), P(w / 2, 1.9, e + .002), .007, EDGE);
    S.box(1.2, 2.5, e + .12, 5.2, 3.1, .28, BLACK); S.box(1.2, 2.6, e + .265, 5, 2.9, .01, SCREEN, KIND.lamp); for (const r of [-.8, 3.2]) M.bar(P(r, 0, -e - .15), P(r, 5.4, -e - .15), .09, FRAME, 0, 8);
    stand(S);
  }
  { // the dark house: slate panels in a thick black frame, a folded edge to the lane, doors and windows to the square
    const S = on(PARTS.house), { w, d, h } = S.p, e = d / 2; S.box(0, S.lo - S.hi - .2, 0, w, h + S.hi - S.lo + .2, d, DARK, 0, 'b');
    S.box(0, h, 0, w + .3, .28, d + .3, DARK2); S.box(0, 3.15, 0, w + .1, .3, d + .1, FRAME);
    for (const k of [-1, 1]) { const r = k * (w / 2 + .12); for (const f of [-e, e]) S.box(r, 0, f * .97, .3, h, .3, DARK2); S.box(r, 3.5, 0, .1, 2.9, d - .8, FRAME); for (let i = 1; i < 4; i++) M.bar(S.pt(k * (w / 2 + .18), 3.5 + i * .72, -e + .4), S.pt(k * (w / 2 + .18), 3.5 + i * .72, e - .4), .008, DARK2); } // ends
    for (let i = 0; i < 5; i++) { const r = -w / 2 + .95 + i * 1.82; if (i === 1) { S.box(r, 0, e + .03, 1.1, 2.3, .06, ROOF); S.box(r + .38, 1, e + .08, .04, .2, .04, STEEL); } else { S.box(r, .1, e + .03, 1.6, 2.6, .05, PANE); S.box(r, 1.35, e + .06, 1.6, .05, .03, DARK2); M.bar(S.pt(r, .1, e + .07), S.pt(r, 2.7, e + .07), .025, DARK2); } if (i % 2 === 0) { S.box(r, 4.2, e + .03, 1.2, 1.3, .05, PANE); S.box(r, 4.15, e + .05, 1.35, .07, .08, STEEL); } }
    S.box(0, 2.85, e + .45, w, .1, .9, DARK2); stand(S);
  }
  { // pergola: white posts, two beams, a lattice, benches under it
    const S = on(PARTS.pergola), { w, d, h } = S.p; for (let i = 0; i < 5; i++) for (const f of [-1, 1]) { const r = -w / 2 + .3 + (w - .6) * i / 4, q = S.at(r, f * (d / 2 - .25)), g = y(...q); M.bar([q[0], g, q[1]], [q[0], S.hi + h, q[1]], .07, WHITE); solids.push([[q[0] - .09, q[1] - .09, q[0] + .09, q[1] - .09, q[0] + .09, q[1] + .09, q[0] - .09, q[1] + .09], S.hi + h]); }
    for (const f of [-1, 1]) S.box(0, h - .2, f * (d / 2 - .25), w, .2, .1, WHITE); for (let i = 0; i <= 13; i++) S.box(-w / 2 + w * i / 13, h, 0, .07, .13, d, WHITE); for (let i = 0; i <= 4; i++) S.box(0, h + .13, -d / 2 + .2 + (d - .4) * i / 4, w, .06, .07, WHITE);
    for (const r of [-3.6, 0, 3.6]) { S.box(r, .4, -d / 2 + .7, 2, .06, .42, WOOD); for (const q of [-.8, .8]) S.box(r + q, 0, -d / 2 + .7, .08, .4, .36, FRAME); const a = [[-1, .48], [1, .48], [1, .92], [-1, .92]].map(([u, v]) => S.at(r + u, -d / 2 + v)); solids.push([a.flat(), S.hi + .46]); }
  }
  { // lift house: green glass in steel, a white flat roof, the door to the corner
    const S = on(PARTS.lift), { w, d, h } = S.p; S.box(0, S.lo - S.hi - .2, 0, w, .5 + S.hi - S.lo, d, STONE); S.box(0, h, 0, w + .5, .22, d + .5, WHITE); for (const r of [-1, 1]) for (const f of [-1, 0, 1]) M.bar(S.pt(r * w / 2, .3, f * d / 2), S.pt(r * w / 2, h, f * d / 2), .06, STEEL);
    for (const v of [2.5, 3.9]) { for (const r of [-1, 1]) M.bar(S.pt(r * w / 2, v, -d / 2), S.pt(r * w / 2, v, d / 2), .035, STEEL); for (const f of [-1, 1]) M.bar(S.pt(-w / 2, v, f * d / 2), S.pt(w / 2, v, f * d / 2), .035, STEEL); }
    for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) M.quad(S.pt(a[0] * w / 2, .3, a[1] * d / 2), S.pt(b[0] * w / 2, .3, b[1] * d / 2), S.pt(b[0] * w / 2, h, b[1] * d / 2), S.pt(a[0] * w / 2, h, a[1] * d / 2), PANE, KIND.glass);
    S.box(w / 2 + .03, .3, .9, .05, 2.1, 1.3, STEEL); S.box(0, .3, 0, 1.7, 4.4, 1.8, FRAME); stand(S, h);
  }
  { // shade at the corner: a tilted green square on one leg, a round bench
    const S = on(PARTS.shade), { w, d, h } = S.p, q = S.at(0, 0), g = y(...q), c = (r, f, v) => S.pt(r * w / 2, h + v + (r + f) * .12, f * d / 2); M.bar([q[0], g, q[1]], [q[0], S.hi + h, q[1]], .11, FRAME, 0, 10);
    M.quad(c(-1, 1, .1), c(1, 1, .1), c(1, -1, .1), c(-1, -1, .1), ROOF); M.quad(c(-1, -1, 0), c(1, -1, 0), c(1, 1, 0), c(-1, 1, 0), ROOF); for (const [a, b] of [[[-1, 1], [1, 1]], [[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]]]) { M.bar(c(...a, .05), c(...b, .05), .05, FRAME); M.bar([q[0], S.hi + h - .5, q[1]], c(...a, 0), .03, FRAME); }
    M.bar([q[0], g + .38, q[1]], [q[0], g + .45, q[1]], .75, WOOD, 0, 16); M.bar([q[0], g + .45, q[1]], [q[0], g + .452, q[1]], .75, WOOD, 0, 16, .01); M.bar([q[0], g, q[1]], [q[0], g + .38, q[1]], .5, FRAME, 0, 12); solids.push([Array.from({ length: 8 }, (_, i) => [q[0] + cos(i * PI / 4) * .75, q[1] + sin(i * PI / 4) * .75]).flat(), g + .45]);
  }
  { // shaft: granite kerb, glass, a grating
    const S = on(PARTS.shaft), { w, d } = S.p, L = .52; for (const f of [-1, 1]) S.box(0, -.3, f * (d / 2 - .08), w, L + .3, .16, STONE); for (const r of [-1, 1]) S.box(r * (w / 2 - .08), -.3, 0, .16, L + .3, d, STONE); S.box(0, L - .12, 0, w - .3, .06, d - .3, GRATE); for (let i = 1; i < 14; i++) S.box(-w / 2 + w * i / 14, L - .07, 0, .03, .03, d - .3, FRAME);
    const go = (r0, f0, r1, f1, n) => { for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, p = t => [r0 + (r1 - r0) * t, f0 + (f1 - f0) * t], A = p(a), B = p(b); M.quad(S.pt(A[0], L, A[1]), S.pt(B[0], L, B[1]), S.pt(B[0], 1.6, B[1]), S.pt(A[0], 1.6, A[1]), GLASS, KIND.clear); M.bar(S.pt(A[0], L, A[1]), S.pt(A[0], 1.66, A[1]), .025, STEEL); } M.bar(S.pt(r0, 1.62, f0), S.pt(r1, 1.62, f1), .025, STEEL); }, a = w / 2 - .08, b = d / 2 - .08; go(-a, b, a, b, 6); go(a, b, a, -b, 2); go(a, -b, -a, -b, 6); go(-a, -b, -a, b, 2); stand(S, 1.6);
  }
  for (const B of PARTS.booths) { // booths: grey sheets, a green band for a roof, a sliding window, a door, an air conditioner
    const S = on(B), { w, d, h } = S.p, e = d / 2; S.box(0, S.lo - S.hi - .1, 0, w, h - .35 + S.hi - S.lo + .1, d, BOOTH, 0, 'b'); S.box(0, h - .42, 0, w + .3, .42, d + .3, ROOF); for (let r = -w / 2 + .6; r < w / 2; r += .6) for (const f of [-e - .003, e + .003]) M.bar(S.pt(r, .05, f), S.pt(r, h - .45, f), .006, FRAME);
    for (const k of [1, -1]) { const f = k * (e + .03); S.box(-w * .2, 1.05, f, 1.5, 1, .05, WHITE); S.box(-w * .2 - .35, 1.12, f + k * .02, .64, .86, .05, PANE); S.box(-w * .2 + .35, 1.12, f + k * .02, .64, .86, .05, PANE); } S.box(w * .3, .05, e + .03, .8, 2, .06, DARK2); S.box(w * .3, 1.1, e + .07, .56, .8, .02, PANE); S.box(w * .05, .05, -e - .2, .75, .6, .32, WHITE); stand(S, h);
  }
  // black railing along 겸재로 from the booth to the lift house
  { const a = [9631.2, -2428], b = [9639.2, -2430.3], n = 6; for (let i = 0; i <= n; i++) { const t = i / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, g = y(x, z); M.bar([x, g, z], [x, g + 1, z], .03, BLACK); if (i < n) { const X = a[0] + (b[0] - a[0]) * (i + 1) / n, Z = a[1] + (b[1] - a[1]) * (i + 1) / n, G = y(X, Z); for (const v of [.15, .95]) M.bar([x, g + v, z], [X, G + v, Z], .022, BLACK); for (let k = 1; k < 9; k++) { const u = k / 9; M.bar([x + (X - x) * u, g + (G - g) * u + .15, z + (Z - z) * u], [x + (X - x) * u, g + (G - g) * u + .95, z + (Z - z) * u], .009, BLACK); } } }
    const l = hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * .05, nz = (b[0] - a[0]) / l * .05; solids.push([[a[0] + nx, a[1] + nz, b[0] + nx, b[1] + nz, b[0] - nx, b[1] - nz, a[0] - nx, a[1] - nz], y(...a) + 1]); }
  return { solids, floors };
}
/** Trees for streamer.addTrees */
function grove(list, y) {
  const m = new Float32Array(list.length * 16), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; list.forEach(([, x, z, h], i) => { const g = y(x, z), r = (x * 7.3 + z * 3.1) % 6.28, c = cos(r) * h, s = sin(r) * h; m.set([c, 0, -s, 0, 0, h, 0, 0, s, 0, c, 0, x, g, z, 1], i * 16); [x, g, z].forEach((v, k) => { lo[k] = min(lo[k], v); hi[k] = max(hi[k], v + (k === 1 ? h : 0)); }); });
  return [m, [...lo.map((v, k) => (v + hi[k]) / 2), hypot(...lo.map((v, k) => hi[k] - v)) / 2 + 4]];
}
export function create(K) {
  const { THREE } = K, G = K.G, look = roofMaterial(THREE), solid = [], free = []; let mesh = null, wait = 0;
  const coll = () => G()?.streamer?.collider, ring = (P, top, more) => { const X = P.filter((_, i) => !(i % 2)), Z = P.filter((_, i) => i % 2); return { pts: new Float32Array(P), x0: min(...X), z0: min(...Z), x1: max(...X), z1: max(...Z), top, ...more }; };
  function raise() {
    const g = G(), y = (x, z) => K.ground(x, z), C = [O[0], g.heightAt(...O), O[1]], M = mesher(C), R = build(M, y);
    mesh = new THREE.Mesh(M.geometry(THREE), look.m); mesh.position.set(...C); mesh.name = 'myeonmok-square'; mesh.castShadow = mesh.receiveShadow = true; mesh.customDepthMaterial = look.depth; K.scene.add(mesh);
    for (const [P, top] of R.solids) solid.push(ring(P, top)); for (const [P, top] of R.floors) solid.push(ring(P, top, { walkableRoof: true, ledge: 1, lb: top - .42 }));
    for (const [x, z, h] of TREES.map(t => t.slice(1))) solid.push(ring([x - .18, z - .18, x + .18, z - .18, x + .18, z + .18, x - .18, z + .18], y(x, z) + h * .5));
    const ex = coll()?.extra; if (ex) for (const s of solid) ex.push(s);
    if (g.streamer.addTrees) for (const kind of ['zelk', 'pine']) free.push(g.streamer.addTrees(kind, ...grove(TREES.filter(t => t[0] === kind), y)));
  }
  return {
    get on() { return !!mesh; },
    step(dt) { if (mesh || (wait -= dt) > 0) return; wait = .5; const S = G().streamer; if (S.isChunkLoaded(19, -5)) raise(); },
    dispose() { for (const f of free) f?.(); const ex = coll()?.extra; if (ex) for (const s of solid) { const i = ex.indexOf(s); if (i >= 0) ex.splice(i, 1); } if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh = null; } look.m.dispose(); look.depth?.dispose?.(); },
  };
}
