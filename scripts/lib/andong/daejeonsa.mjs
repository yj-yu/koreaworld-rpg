// Bogwangjeon of Daejeonsa: three by three bays, gabled roof, clustered brackets
// (two sets between columns) on a dressed granite podium.
import { createLeveled, addBox, addStrut, edge, GLOW } from '../leveled-kit.mjs';
import { C, place, giwaRoof, body, terrace, steps, tone, outEdges, balustrade } from './hanok.mjs';

export const SPEC = { ry: -.986 };
export function daejeonsa() {
  const L = createLeveled({ matte: { rough: .8, metal: 0 }, emissive: [1, .8, .5], seed: 14 });
  const RED = 0x7b3f31, GR = 0x546f64, GR2 = 0x718a7f, OC = 0xb98f4e, WH = 0xcdc6b4;
  place(L, SPEC, L => {
    const { b, d } = L, xs = [-6, -2.1, 2.1, 6], zs = [-3.9, -1.35, 1.35, 3.9], y = 1.25, wt = y + 3.6;
    terrace(b, -7.3, 7.3, -5.1, 5.3, -3, y, { course: .42, len: 1.1, hex: 0xa39c90, cap: 0xafa89c, floor: 0xaba491 });
    steps(b, -1.5, 1.5, 5.3, 7.05, -.1, y, 6, 0xaaa396); for (const s of [-1, 1]) { b.pushQuad(0, [s * 1.62, -.6, 7.25], [s * 1.62, -.6, 5.3], [s * 1.62, y + .02, 5.3], [s * 1.62, .12, 7.25], C.granite); addStrut(b, [s * 1.66, .1, 7.2], [s * 1.66, y + .02, 5.3], .2, C.granite); }
    body(L, { xs, zs, y0: y, y1: wt, r: .24, wood: RED, round: 10, head: .42, base: .22, sides: { front: 'door', back: ['plaster', 'plank', 'plaster'], left: ['plaster', 'plaster', 'plank'], right: ['plank', 'plaster', 'plaster'] }, opt: { wood: 0x5f7466, plaster: 0xbfae8c, paper: 0xd6ccb4, leaves: 4, bars: 1 } });
    // Painted head beams: green field, ochre and white bands at each column.
    outEdges(-6, 6, -3.9, 3.9).forEach((e, i) => { const cut = (i % 2 ? zs : xs).map(v => v - (i % 2 ? -3.9 : -6));
      e.quad(b, -.1, e.len + .1, wt - .4, wt - .03, .115, GR);
      for (const s of cut) for (const [o, w, c] of [[.34, .07, WH], [.45, .1, 0x9a4634], [.58, .06, OC]]) for (const q of [-1, 1]) { const m = s + q * o; if (m > 0 && m < e.len) e.quad(d, m - w / 2, m + w / 2, wt - .39, wt - .04, .125, c); }
      e.bar(b, -.35, e.len + .35, wt, wt + .16, -.24, .28, tone(RED, 1.05));
      // Diagonal lattice over the paper doors.
      if (i === 0) for (let k = 0; k < 3; k++) { const s0 = cut[k] + .28, s1 = cut[k + 1] - .28, a = y + 1, c = wt - .56; for (let j = -5; j < 12; j++) for (const q of [0, 1]) { const w = .26, x0 = s0 + (j + (q ? 5 : 0)) * w * 1.6; const t = c - a, X0 = q ? x0 : x0, X1 = q ? x0 - t : x0 + t; const cl = (x, yv) => [x, yv]; let p = cl(X0, a), r = cl(X1, c); const clip = (lim, g) => { for (const [u, v] of [[p, r], [r, p]]) if (g ? u[0] > lim : u[0] < lim) { const f = (lim - u[0]) / (v[0] - u[0]); if (f > 1 || f < 0) return false; u[1] += (v[1] - u[1]) * f; u[0] = lim; } return true; }; if ((p[0] < s0 && r[0] < s0) || (p[0] > s1 && r[0] > s1) || !clip(s0, 0) || !clip(s1, 1) || Math.abs(p[0] - r[0]) < .05) continue; d.pushQuad(0, e.p(p[0] - .022, p[1], .01), e.p(r[0] - .022, r[1], .01), e.p(r[0] + .022, r[1], .01), e.p(p[0] + .022, p[1], .01), 0x55695c); } }
    });
    // Bracket clusters, front and back.
    const by = wt + .16, H = 1.15;
    for (const f of [1, -1]) {
      const z = f * 3.9, e = edge([-6, z], [6, z], f > 0 ? -1 : 1), out = e.p(0, 0, 1)[2] * f > z * f ? 1 : -1, P = (o0, o1) => [z + f * o0, z + f * o1].sort((a, c) => a - c);
      b.pushQuad(0, [-6.2, by, z + f * .02], [6.2, by, z + f * .02], [6.2, by + H, z + f * .02], [-6.2, by + H, z + f * .02], 0xb7a888, [0, 0, f]);
      const at = []; for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) at.push(xs[k] + (xs[k + 1] - xs[k]) * j / 3); at.push(6);
      for (const x of at) {
        const bx = (B, x0, x1, y0, y1, o0, o1, c) => { const [p, q] = P(o0, o1); addBox(B, x + x0, x + x1, y0, y1, p, q, c, 0, { bottom: true }); };
        bx(b, -.2, .2, by, by + .2, -.05, .24, OC);
        for (let t = 0; t < 3; t++) { const u = by + .22 + t * .3, o = .1 + t * .27; bx(t === 1 ? b : d, -.5 + t * .04, .5 - t * .04, u, u + .15, o, o + .13, GR); for (const s of [-1, 1]) bx(d, s * .4 - .09, s * .4 + .09, u + .15, u + .28, o - .02, o + .16, tone(GR2, 1.05));
          bx(b, -.075, .075, u, u + .17, 0, o + .42, t % 2 ? RED : GR); bx(d, -.085, .085, u + .02, u + .2, o + .42, o + .5, WH); }
      }
      const [p, q] = P(.82, .98); addBox(b, -8, 8, by + H - .05, by + H + .14, p, q, GR, 0, { bottom: true }); const [p2, q2] = P(.05, .3); addBox(b, -8, 8, by + H - .05, by + H + .18, p2, q2, GR, 0, { bottom: true });
    }
    const roof = giwaRoof(L, { X: 8.4, Z: 6.35, y: by + 1.0, h: 3.9, kind: 'matbae', lift: .42, ridgeLift: .22, wx: 6.15, wz: 4.75, nu: 8, gap: .44, rafters: .4, rafterR: .085, soffit: 0x7f978a, rafter: 0x4f6f60, gable: 0xb9a886, lime: false, ridgeH: .55, ridgeW: .4, ornament: .45 });
    // Gable ends: exposed beam frame, long wind boards under the verge.
    for (const s of [-1, 1]) {
      const x = s * 6.24, bar = (z0, z1, u, v, c = RED) => addBox(b, x - .1, x + .1, u, v, z0, z1, c, 0, { bottom: true });
      b.pushQuad(0, [s * 6.14, wt, -3.95], [s * 6.14, wt, 3.95], [s * 6.14, by + 1.95, 3.95], [s * 6.14, by + 1.95, -3.95], 0xb9a886, [s, 0, 0]);
      bar(-4.1, 4.1, wt + 1.15, wt + 1.45); bar(-2.4, 2.4, wt + 2.65, wt + 2.92); bar(-.14, .14, wt + 2.9, wt + 4.5); for (const z of [-1.35, 1.35]) bar(z - .15, z + .15, wt + .16, wt + 2.65);
      for (const z of [-4.75, -2.4, 0, 2.4, 4.75]) { const t = 1 - Math.abs(z) / 6.35, v = by + 1.0 + 3.9 * (.6 * t + .4 * t * t) - .42; addBox(b, Math.min(s * 6.1, s * 8.3), Math.max(s * 6.1, s * 8.3), v - .12, v + .14, z - .12, z + .12, GR, 0, { bottom: true }); }
      const N = 11; for (let i = 0; i < N; i++) { const z0 = -4.4 + i * .8, z1 = z0 + .8, top = z => { const t = 1 - Math.abs(z) / 6.35; return by + 1.3 + 3.9 * (.6 * t + .4 * t * t); }; const low = by + 1.05;
        b.pushQuad(0, [s * 8.3, low, z0 + .012], [s * 8.3, low, z1 - .012], [s * 8.3, top(z1), z1 - .012], [s * 8.3, top(z0), z0 + .012], tone(0x8a4c3b, .95 + (i % 3) * .05), [s, 0, 0]); d.pushQuad(0, [s * 8.32, low, z0 - .035], [s * 8.32, low, z0 + .035], [s * 8.32, top(z0) - .05, z0 + .035], [s * 8.32, top(z0) - .05, z0 - .035], 0x6b392c, [s, 0, 0]); }
      addBox(b, s * 8.3 - .05, s * 8.3 + .05, by + .95, by + 1.1, -4.45, 4.45, 0x5f3227, 0, { bottom: true });
    }
    // Name board, blank, and two small lamps by the doors.
    addBox(b, -1.25, 1.25, wt - .1, wt + .72, 4.45, 4.55, 0x2c2a28); d.pushQuad(0, [-1.13, wt - .01, 4.56], [1.13, wt - .01, 4.56], [1.13, wt + .63, 4.56], [-1.13, wt + .63, 4.56], 0xc8b98c, [0, 0, 1]);
    for (const x of [-2.1, 2.1]) { addStrut(b, [x, wt - .75, 4.1], [x, wt - .75, 4.55], .03, 0x3a3835); addBox(b, x - .1, x + .1, wt - 1.1, wt - .8, 4.42, 4.62, 0xf0dcae, GLOW, { bottom: true }); }
  });
  return { L };
}
