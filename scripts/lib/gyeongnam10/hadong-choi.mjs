// Tiled timber house of the novel's landlord family on terraces. x east, z south, origin in the inner court.
import { edge, slab, ribbon } from '../leveled-kit.mjs';
import { paljak } from './giwa.mjs';

const TILE = [0x4b4f52, 0x54585a, 0x45494c, 0x505356], WOOD = 0x5c4433, PLASTER = 0xd6cdb9, STONE = 0x9c8a72, PAPER = 0xcfc2a2, DARK = 0x2e2722;

export function choiHouse(L) {
  const { b, d } = L, rnd = b.rng;
  const tone = (h, a = .06) => { const k = 1 - a + rnd() * a * 2; return [16, 8, 0].reduce((s, n) => s | Math.min(255, Math.round((h >> n & 255) * k)) << n, 0); };
  /**
   * One hall. c centre, turn in degrees (clockwise from above), len along the ridge, dep, y floor, h wall height,
   * open: bays without a wall per side, faces: 'S' stone and plaster, 'D' doors, 'M' open floor, '.' nothing.
   */
  const hall = ({ c, turn = 0, len, dep, y, h = 2.7, rise = 2.3, over = 1, faces, foot = 2.6, plinth = .45, w = 2.8, seg = 2 }) => {
    const a = turn * Math.PI / 180, C = Math.cos(a), S = Math.sin(a);
    const at = ([x, v, z]) => [c[0] + x * C - z * S, v, c[1] + x * S + z * C], P = (x, z) => { const p = at([x, 0, z]); return [p[0], p[2]]; };
    const W = len / 2, D = dep / 2, u = W - over, v = D - over, f = y + plinth, top = f + h;
    // Stone base.
    const o = .45, ring = [[-u - o, -v - o], [u + o, -v - o], [u + o, v + o], [-u - o, v + o]].map(p => P(...p));
    ring.forEach((p, i) => { const e = edge(p, ring[(i + 1) % 4], 1); e.quad(b, 0, e.len, y - foot, f, 0, tone(0x9a9184)); });
    slab(b, ring, f, 0xa59c8d);
    const cor = [[-u, -v], [u, -v], [u, v], [-u, v]].map(p => P(...p));
    // faces run back, right, front, left; each string goes along the wall seen from outside, right to left.
    cor.forEach((p, i) => {
      const s = faces[i]; if (!s) return;
      const e = edge(p, cor[(i + 1) % 4], 1), n = s.length, bw = e.len / n;
      for (let k = 0; k < n; k++) {
        const s0 = k * bw, s1 = s0 + bw, t = s[k];
        if (t === 'S') { e.quad(b, s0, s1, f, f + 1.15, .05, tone(STONE, .08)); e.quad(b, s0, s1, f + 1.15, top, 0, tone(PLASTER, .03));
          for (let j = 0; j < 2; j++) { const x = s0 + rnd() * (bw - .5), z = f + rnd() * .95; e.quad(d, x, x + .25 + rnd() * .25, z, z + .12 + rnd() * .08, .06, tone(0xb09d84, .15)); } }
        if (t === 'D') { const g = .22; e.quad(b, s0, s1, f, top, 0, tone(PLASTER, .03)); e.quad(b, s0 + g, s1 - g, f + .3, f + 2.05, .02, tone(PAPER, .04));
          e.quad(b, s0, s1, f, f + .3, .04, tone(WOOD)); e.quad(d, s0 + g - .08, s1 - g + .08, f + 2.05, f + 2.15, .05, WOOD);
          for (let j = 0; j <= 4; j++) { const x = s0 + g + (s1 - s0 - 2 * g) * j / 4; e.quad(d, x - (j % 2 ? .015 : .04), x + (j % 2 ? .015 : .04), f + .3, f + 2.05, .04, WOOD); }
          for (const z of [.85, 1.45]) e.quad(d, s0 + g, s1 - g, f + z, f + z + .035, .035, WOOD); }
        if (t === 'M') { e.quad(b, s0, s1, f, f + .45, .05, tone(WOOD)); e.quad(b, s0, s1, f + .45, top, -1.25, tone(0x6b5847)); b.pushQuad(0, e.p(s0, f + .45, .05), e.p(s1, f + .45, .05), e.p(s1, f + .45, -1.25), e.p(s0, f + .45, -1.25), 0x8b6a4c, [0, 1, 0]);
          e.quad(d, s0 + .35, s1 - .35, f + .6, f + 2.1, -1.22, tone(PAPER, .04)); for (const j of [.2, .4, .6, .8]) e.quad(d, s0 + (s1 - s0) * j - .02, s0 + (s1 - s0) * j + .02, f + .6, f + 2.1, -1.19, WOOD); }
        if (t === 'G') { e.quad(b, s0, s1, f, top, -.6, tone(0x4a372a)); e.quad(b, s0, s1, top - .5, top, 0, PLASTER); e.quad(d, (s0 + s1) / 2 - .03, (s0 + s1) / 2 + .03, f, top - .5, -.55, DARK); }
      }
      for (let k = 0; k <= n; k++) { const x = Math.min(e.len - .12, Math.max(.12, k * bw)); e.quad(i === 2 || s.includes('D') ? b : d, x - .12, x + .12, f, top, .08, tone(WOOD)); }
      e.quad(b, 0, e.len, top - .28, top, .09, tone(WOOD));
    });
    const Y = ([x, q, z]) => { const p = at([x, 0, z]); return [p[0], q, p[2]]; };
    paljak(L, Y, { W, D, L: Math.max(W - D * .62, W * .45), g: D * .48, ye: top + .12, yr: top + rise, lift: .42, w, seg, sag: .38, tile: TILE, wallW: u, wallD: v, soffit: 0x7d6a55, fascia: 0x6d6a64, gable: 0x8c7d68, thick: .2, rw: .34, ridge: 0x7c7d7a, rafters: 2.6, rafter: 0x4d392b, N: len > 19.6 ? 4 : 3, lite: true, line: 0x2f3336, back: seg });
    return { P, f, top, u, v, at: Y };
  };
  // Raised open floor at the end of a wing: posts on stones, plank floor, railing on three sides.
  const loft = (H, x0, x1, z0, z1) => {
    const { P, f, top } = H, fl = f + .75, r = [[x1, z0], [x1, z1], [x0, z1], [x0, z0]].map(p => P(...p));
    slab(b, r, fl, 0x8b6a4c);
    for (let i = 0; i < 3; i++) {
      const e = edge(r[i], r[i + 1], 1);
      e.quad(b, 0, e.len, fl - .3, fl, .02, tone(WOOD)); e.quad(b, 0, e.len, fl + .12, fl + .3, .03, tone(0x6b5140)); e.quad(b, 0, e.len, fl + .52, fl + .6, .04, tone(0x6b5140));
      e.quad(b, 0, e.len, top - .28, top, .02, tone(WOOD));
      const n = Math.max(1, Math.round(e.len / 2.2));
      for (let k = 0; k <= n; k++) { const s = Math.min(e.len - .1, Math.max(.1, k / n * e.len)); e.quad(b, s - .11, s + .11, f, top, .06, tone(WOOD)); e.quad(d, s - .2, s + .2, f, f + .25, .1, 0xb0a99b); ribbon(d, [e.p(s, f, -.05), e.p(s, top, -.05)], .22, WOOD, { across: [-e.dz, 0, e.dx] }); }
      for (let k = 0; k < n * 3; k++) { const s = (k + .5) / (n * 3) * e.len; e.quad(d, s - .03, s + .03, fl + .3, fl + .52, .035, WOOD); }
    }
  };
  // Stone and clay wall with a tiled cap.
  const fence = (pts, y, h = 1.55) => { for (let i = 0; i + 1 < pts.length; i++) {
    for (const s of [1, -1]) { const e = edge(pts[i], pts[i + 1], s); e.quad(b, 0, e.len, y[i] - 1.6, y[i] + h, .2, tone(STONE)); b.pushQuad(0, e.p(0, y[i] + h - .02, .42), e.p(e.len, y[i] + h - .02, .42), e.p(e.len, y[i] + h + .38, 0), e.p(0, y[i] + h + .38, 0), tone(0x505456), [e.dz * s, 1.2, -e.dx * s]);
      for (let k = 0; k < e.len * .3; k++) { const x = rnd() * (e.len - .5), z = y[i] + .1 + rnd() * (h - .4); e.quad(d, x, x + .25 + rnd() * .25, z, z + .13 + rnd() * .1, .21, tone(0xb09d84, .15)); } }
  } };

  // Inner court: main house with its west wing, row with the middle gate, east storehouse.
  hall({ c: [.4, -4.6], turn: 3.5, len: 19.5, dep: 8.6, y: .7, h: 2.9, rise: 3.2, over: 1.15, faces: ['SSSS', 'SS', 'DDMMMDD', 'SSS'] });
  hall({ c: [-7.1, 3.4], turn: 94, len: 14, dep: 6, y: .6, h: 2.55, rise: 2.2, w: 3.6, faces: ['DDMMD', '', 'SSS', ''] });
  hall({ c: [-2.4, 12.4], turn: 4.5, len: 20, dep: 6, y: -.8, h: 2.5, rise: 2.2, faces: ['SDDGDDS', 'S', 'SSSGSSS', 'S'] });
  hall({ c: [9, 7.6], turn: 95, len: 13, dep: 6, y: -.6, h: 2.6, rise: 2.3, faces: ['SSS', 'S', 'DDDD', 'S'] });
  // Long front row with the gate, and the two service wings behind it.
  hall({ c: [-13.8, 27.4], turn: 6, len: 38.6, dep: 5.4, y: -3, h: 2.5, rise: 2.1, faces: ['DDDDSGSDDDD', 'SS', 'SSSSSSGSSSSSS', 'SS'], foot: 3, w: 2.9 });
  hall({ c: [-31, 18.2], turn: 96, len: 13, dep: 5, y: -1.6, h: 2.4, rise: 1.9, faces: ['DDDD', 'S', 'SSS', 'S'], foot: 3 });
  hall({ c: [-12.4, 21], turn: 96, len: 12, dep: 5.8, y: -2.4, h: 2.5, rise: 2.1, w: 3.6, faces: ['DDDD', '', 'SSS', 'S'], foot: 3 });
  // Detached house beside the square lotus pond, its open floor toward the water.
  hall({ c: [-19.4, -7.8], turn: 4, len: 13.6, dep: 8.2, y: 2.2, h: 2.7, rise: 2.8, faces: ['SSS', 'SS', 'DMMDD', 'SS'], foot: 3.6 });
  { const H = hall({ c: [-23.6, -2.4], turn: 95, len: 9.5, dep: 5.8, y: 2.1, h: 3, rise: 2.2, faces: ['', '', '', ''], foot: 3.6 }); loft(H, -.4, H.u, -H.v, H.v); }
  const pond = [[-30, 1.6], [-22.4, 2.2], [-23, 9.6], [-30.6, 9]];
  slab(b, pond, 1.75, 0x3c4a42);
  pond.forEach((p, i) => { const e = edge(p, pond[(i + 1) % 4], 1); e.bar(b, -.35, e.len + .35, -1.6, 2.15, -.12, .45, tone(0x9a9184)); });
  { const n = 7, r = 1.35, cx = -26.5, cz = 5.6; for (let i = 0; i < n; i++) { const q = k => [cx + Math.cos(k / n * 6.2832) * r, cz + Math.sin(k / n * 6.2832) * r], p = q(i), s = q(i + 1); b.pushQuad(0, [p[0], 1.7, p[1]], [s[0], 1.7, s[1]], [s[0] * .9 + cx * .1, 2.25, s[1] * .9 + cz * .1], [p[0] * .9 + cx * .1, 2.25, p[1] * .9 + cz * .1], tone(0x948b7d, .1)); b.pushTri(0, [cx, 2.5, cz], [p[0] * .9 + cx * .1, 2.25, p[1] * .9 + cz * .1], [s[0] * .9 + cx * .1, 2.25, s[1] * .9 + cz * .1], 0x7f8055); } }
  // Study of the master with its raised floor, and the shrine behind.
  hall({ c: [26.6, 11.6], turn: 5, len: 18.6, dep: 7.4, y: -2.6, h: 2.8, rise: 2.7, faces: ['SSSS', 'SS', 'DDMMDS', 'SS'], foot: 3 });
  { const H = hall({ c: [31.2, 16.6], turn: 95, len: 10, dep: 6.6, y: -2.9, h: 3.1, rise: 2.4, faces: ['', '', '', ''], foot: 3 }); loft(H, -.6, H.u, -H.v, H.v); }
  hall({ c: [27.4, -2.4], turn: 3, len: 11.6, dep: 7.6, y: -.6, h: 2.8, rise: 2.7, faces: ['SS', 'SS', 'DDD', 'SS'], foot: 3 });
  fence([[-9.8, -11.5], [-10.9, -4]], [.9]); fence([[12.4, -9.6], [13.4, 1.5], [17.4, 8]], [.6, -.8]);
  fence([[19.4, -6.6], [20.6, 5.2], [34, 6.2]], [-.8, -1.4]); fence([[36.6, 8.6], [36.2, 25.4], [18, 27]], [-3, -4]); fence([[5.4, 29.4], [12.5, 30], [17.4, 27]], [-3.6, -4]);
}
