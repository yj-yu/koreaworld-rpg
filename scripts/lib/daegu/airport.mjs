// Daegu Airport terminal, middle hall: the game's side wings continue it at u = +-44.
import { createLeveled, addStrut, surface, tube, ribbon } from '../leveled-kit.mjs';
import { panelWall, doors, edge, walls, slab, grow, rectOf, GLASS, GLOW } from './facade.mjs';

// u runs along the kerb, v toward the car park (south-west); turned like the runway.
const A = .6099, c = Math.cos(A), q = Math.sin(A), at = (u, v) => [u * c - v * q, u * q + v * c];
const U = 44, V0 = -29, V1 = 21, Y = .15;
// Roof section: high eave over the kerb, a long shallow curve down to the apron.
const R0 = -33, R1 = 29, roof = v => { const t = (v - R0) / (R1 - R0); return 10.6 + 8.2 * Math.sin(t * Math.PI * .62) + .9 * t; };
export function airport() {
  const L = createLeveled({ flat: true, matte: { rough: .7, metal: .08 }, emissive: [1, .95, .84] }), { b, d } = L;
  const C = { white: 0xd3d4d1, panel: 0xbcc1c3, dark: 0x7f898e, glass: 0x53748a, frame: 0xbfc6c8, stone: 0x9d9a93, metal: 0xaab4ba, soff: 0xbcbfbe };
  const P = (u, y, v) => { const [x, z] = at(u, v); return [x, y, z]; };
  const body = rectOf(at, -U, U, V0, V1); walls(grow(body, .25), e => e.quad(b, 0, e.len, -4, Y, 0, C.stone)); slab(b, grow(body, .25), Y, C.stone);
  // Kerb front (edge 2) and apron front (edge 0): full height glass, floor bands, round columns.
  walls(body, (e, i) => {
    if (i % 2) {
      const n = 14; for (let k = 0; k < n; k++) { const s = e.len * k / n, t = e.len * (k + 1) / n, vv = o => i === 1 ? V0 + o : V1 - o, y0 = roof(vv(s)) - .8, y1 = roof(vv(t)) - .8;
        e.quad(b, s, t, Y, 10, 0, k % 2 ? C.panel : 0xc4c8c9); b.pushQuad(0, e.p(s, 10, 0), e.p(s, y0, 0), e.p(t, y1, 0), e.p(t, 10, 0), C.glass); e.bar(b, s - (k ? .06 : 0), s + .06, 10, Math.min(y0, y1), 0, .12, C.white); }
      return e.bar(b, 0, e.len, 9.7, 10.1, 0, .25, C.white);
    }
    const front = i === 2, top = roof(front ? V1 : V0) - .8, n = 16, w = e.len / n, mid = [5.4, 6.4], up = front ? [10.6, 11.4] : null;
    e.quad(b, 0, e.len, Y, top, 0, C.glass, GLASS); e.bar(b, 0, e.len, ...mid, 0, .5, C.white); if (up) e.bar(b, 0, e.len, ...up, 0, .35, C.white); e.bar(b, 0, e.len, Y, .7, 0, .2, C.dark);
    for (let k = 0; k <= n; k++) { const s = Math.min(e.len - .12, Math.max(.12, k * w)); e.bar(b, s - .12, s + .12, Y, top, 0, .4, C.white); }
    for (let k = 0; k < n; k++) for (const t of [1, 2, 3]) e.quad(d, (k + t / 4) * w - .035, (k + t / 4) * w + .035, .7, top, .08, C.frame);
    for (const y of [2.9, 8, front ? 13.4 : 9.6, ...(front ? [15.4] : [])]) if (y < top) e.quad(d, 0, e.len, y, y + .07, .1, C.frame);
    for (let k = 0; k < n; k += 2) { e.quad(b, k * w + .3, (k + 1) * w - .3, front ? 3.1 : 4.3, front ? 3.6 : 4.8, .22, 0xdfddd2, GLOW); if (front) e.quad(b, k * w + .3, (k + 1) * w - .3, 9.3, 9.9, .22, 0xdfddd2, GLOW); if (front) e.quad(b, k * w + .3, (k + 1) * w - .3, top - 2.6, top - 2, .22, 0xdfddd2, GLOW); }
    if (!front) return;
    for (const s of [17, 44, 71]) { const w2 = 5; doors(L, e, s, 2 * w2, Y, 2.7, 2.2); e.bar(b, s - w2 - .6, s + w2 + .6, 3.7, 4.5, 0, 2.9, C.white); for (const k of [-1, 1]) b.pushQuad(0, e.p(s + k * (w2 + .2), Y, 0), e.p(s + k * (w2 + .2), 3.7, 0), e.p(s + k * (w2 + .2), 3.7, 2.2), e.p(s + k * (w2 + .2), Y, 2.2), C.glass, [e.dx * k, 0, e.dz * k]); }
    // Kerb canopy: thin slab on the floor band, held by rods.
    e.bar(b, 0, e.len, 4.62, 5, .5, 7, C.white); for (let k = 1; k < 9; k++) { const s = k * e.len / 9; addStrut(b, e.p(s, 5, 6.4), e.p(s, 8.6, .4), .06, C.dark); }
    for (let k = 0; k < 8; k++) e.bar(b, 4 + k * 10.6, 6 + k * 10.6, 4.54, 4.62, 4.2, 4.5, 0xdfddd2, GLOW);
    e.bar(b, 33, 55, 11.9, 13.9, .4, .65, 0x4d687c); // blank name panel
  });
  // Roof skin with seams, soffit, edges.
  const u0 = -U - .6, u1 = U + .6, vv = t => R0 + (R1 - R0) * t, th = t => .5 + .5 * Math.sin(Math.PI * t), N = 18;
  surface(b, (s, t) => P(u0 + (u1 - u0) * (1 - t), roof(vv(s)), vv(s)), N, 1, C.metal); surface(b, (s, t) => P(u0 + (u1 - u0) * t, roof(vv(s)) - th(s), vv(s)), N, 1, C.soff);
  for (const u of [u0, u1]) for (let i = 0; i < N; i++) { const a = i / N, z = (i + 1) / N; b.pushQuad(0, P(u, roof(vv(a)) - th(a), vv(a)), P(u, roof(vv(a)) + .1, vv(a)), P(u, roof(vv(z)) + .1, vv(z)), P(u, roof(vv(z)) - th(z), vv(z)), C.white, at(Math.sign(u), 0).toSpliced(1, 0, 0)); }
  for (const t of [0, 1]) b.pushQuad(0, P(u0, roof(vv(t)) - .55, vv(t)), P(u0, roof(vv(t)) + .1, vv(t)), P(u1, roof(vv(t)) + .1, vv(t)), P(u1, roof(vv(t)) - .55, vv(t)), C.white, at(0, t ? 1 : -1).toSpliced(1, 0, 0));
  for (let i = 1; i < 30; i++) { const u = u0 + (u1 - u0) * i / 30; ribbon(i % 3 ? d : b, Array.from({ length: N + 1 }, (_, k) => P(u, roof(vv(k / N)) + .1, vv(k / N))), .2, 0x98a3a9); }
  // Roof lights in two rows.
  for (let k = 0; k < 7; k++) for (const v of [-16, 2]) { const u = -36 + k * 12, y = o => roof(v + o) + .35; b.pushQuad(GLASS, P(u - 2.2, y(-3.4), v - 3.4), P(u + 2.2, y(-3.4), v - 3.4), P(u + 2.2, y(3.4), v + 3.4), P(u - 2.2, y(3.4), v + 3.4), 0x6f8b9b, [0, 1, 0]); for (const s of [-2.2, 2.2]) ribbon(b, [P(u + s, y(-3.4) - .15, v - 3.4), P(u + s, y(3.4) - .15, v + 3.4)], .4, C.white); for (const o of [-3.4, 3.4]) ribbon(b, [P(u - 2.2, y(o) - .15, v + o), P(u + 2.2, y(o) - .15, v + o)], .4, C.white); }
  // Leaning masts carry the kerb eave; a steel tie between them.
  for (let k = 0; k <= 8; k++) { const u = -U + 1 + (2 * U - 2) * k / 8; tube(b, [P(u, 4.9, 22.2), P(u, roof(27) - .9, 27)], .17, C.white, { sides: 6 }); for (const o of [-2.4, 2.4]) if (Math.abs(u + o) < U) addStrut(b, P(u, 11.6, 24.6), P(u + o, roof(26) - .9, 26), .09, C.white); addStrut(d, P(u, 11.6, 24.6), P(u, 11.2, 21.3), .06, C.dark); }
  // Apron side: three gate stubs on legs with stairs left out.
  for (const u of [-28, 0, 28]) { const r = rectOf(at, u - 1.8, u + 1.8, -38, V0); walls(r, (e, i) => { if (i === 2) return; e.quad(b, 0, e.len, 4.6, 5.4, 0, C.white); e.quad(b, 0, e.len, 5.4, 7, 0, C.glass, GLASS); e.quad(b, 0, e.len, 7, 7.7, 0, C.white); for (let k = 0; k <= 4; k++) { const s = Math.min(e.len - .06, Math.max(.06, e.len * k / 4)); e.quad(d, s - .06, s + .06, 5.4, 7, .05, C.white); } }); slab(b, r, 7.7, C.metal); slab(b, r, 4.6, C.soff, { down: true }); for (const o of [-1.1, 1.1]) addStrut(b, P(u + o, -4, -36), P(u + o, 4.6, -36), .2, C.dark); }
  // Plant deck on the low side of the roof.
  for (let k = 0; k < 4; k++) { const u = -33 + k * 20; walls(rectOf(at, u, u + 5, -27, -23), e => { e.quad(b, 0, e.len, 10, 16.2, 0, C.panel); for (let y = 14.4; y < 16; y += .4) e.quad(d, .2, e.len - .2, y, y + .15, .03, C.dark); }); slab(b, rectOf(at, u, u + 5, -27, -23), 16.2, C.dark); }
  const r1 = v => +v.toFixed(1), ring = r => r.map(p => p.map(r1));
  L.coll = [{ pts: ring(body), h: 17 }];
  // The whole mapped terminal is replaced by this hall and the game's wings.
  L.site = [[-128.5, -47.5], [-102, -116.5], [11, -38], [-15, 3], [31, 20], [34, 15.5], [124, 78.5], [124.6, 93.5], [117, 89], [79.5, 103], [75, 109.5], [37.5, 90], [-49, 25], [-137, -35.5]];
  return L;
}
