// Ulsan Onggi Museum in the pottery village: a brick drum like a jar, a long glazed corridor on columns
// along the square, a dark slatted block with a pale crescent, and a green frame holding a giant jar.
// Plan from an aerial view, front from a public photo (for reference only). Estimated: all heights
// (scaled from the photo), the rear walls, the colours and the ground floor behind the columns. No lettering.
import { createLeveled, lathe, ribbon, tube, slab } from '../leveled-kit.mjs';
import { loft, mix } from './crane.mjs';
import { addPortico, seatFrame, shelters } from './onggi-portico.mjs';

const U = [.369, .930], N = [-.930, .369], C = [1.2, -13.8];
// u along the front to the south, v out to the square, metres; the origin is the drum centre.
export const at = (u, v, y = 0) => [U[0] * u + N[0] * v - C[0], y, U[1] * u + N[1] * v - C[1]];
const BEIGE = 0xb9ab98, DARK = 0x43342d, STONE = 0x9f978a;

export function build() {
  const L = createLeveled({ flat: 'all', matte: { rough: .7, metal: .03 }, seed: 7 }), { b, d } = L;
  const ring = (pts, y) => pts.map(([u, v]) => at(u, v, y));
  const block = (k, pts, y0, y1, hex, o = {}) => loft(k, ring(pts, y0), ring(pts, y1), hex, { caps: 2, ...o });
  const rect = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  const front = (k, u0, u1, y0, y1, v, hex) => k.pushQuad(0, at(u0, v, y0), at(u1, v, y0), at(u1, v, y1), at(u0, v, y1), hex, [N[0], 0, N[1]]);
  const bar = (k, u0, u1, y, h, v, hex) => ribbon(k, [at(u0, v, y), at(u1, v, y)], h, hex);
  const post = (k, u, y0, y1, w, v, hex) => ribbon(k, [at(u, v, y0), at(u, v, y1)], w, hex, { across: [U[0], 0, U[1]] });
  const wall = (k, p, q, o, hex) => { // panel on any wall, s0..s1 along it
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], g = (s, y, depth = .06) => at(p[0] + e[0]*s + e[1]*depth, p[1] + e[1]*s - e[0]*depth, y);
    const [a, c, y, top] = o, m = (a+c)/2;
    k.pushQuad(0, g(a,y), g(c,y), g(c,top), g(a,top), hex);
    // Follow each of the original rear openings, even on the angled wing.
    const detail = (l, r, v, w, colour) =>
      d.pushQuad(0, g(l,v,.095), g(r,v,.095), g(r,w,.095), g(l,w,.095), colour);
    detail(m-.035, m+.035, y, top, 0x424a47);
    detail(a, c, top-.52, top-.46, 0x404b48);
    for (const x of [a,c]) {
      d.pushQuad(0, g(x,y), g(x,y,.19), g(x,top,.19), g(x,top), 0x736e64);
    }
    d.pushQuad(0, g(a-.08,y-.02,.21), g(c+.08,y-.02,.21), g(c+.08,y), g(a-.08,y), 0xbcb7a8);
    d.pushQuad(0, g(a-.08,y-.1,.21), g(c+.08,y-.1,.21), g(c+.08,y-.02,.21), g(a-.08,y-.02,.21), 0x908678);
  };

  // Drum: brick courses in slowly changing tones, a little wider at the top, pale parapet.
  const tone = [0xb06e4c, 0xb5724c, 0xba754e, 0xc07d54, 0xc68158, 0xca875d], H = 19.6, R = y => 10.7 + .75 * y / H;
  for (let i = 0; i < 6; i++) { const y0 = i ? H * i / 6 : -3, y1 = H * (i + 1) / 6; lathe(b, 0, 0, [[R(y0), y0], [R(y1), y1]], tone[i], { sides: 40 }); }
  lathe(b, 0, 0, [[R(H), H], [R(H) - .55, H], [R(H) - .55, H - .9]], 0xc4bfb4, { sides: 40, hard: false });
  slab(b, Array.from({ length: 40 }, (_, i) => [Math.cos(i * Math.PI / 20) * (R(H) - .55), Math.sin(i * Math.PI / 20) * (R(H) - .55)]), H - .9, 0xb7b4aa);
  for (const y of [3.25, 12.64, 12.82, 18.9, 19.31]) lathe(d, 0, 0, [[R(y) + .02, y], [R(y) + .02, y + .063]], 0x91543b, { sides: 40 });
  // Roof plant.
  const uv = (x, z) => [(x + C[0]) * U[0] + (z + C[1]) * U[1], (x + C[0]) * N[0] + (z + C[1]) * N[1]];
  const [du, dv] = uv(0, 0);
  block(b, rect(du + 5, du + 7.6, dv - 1, dv + 1.4), H - .9, H + 1, 0xc9c8c0);

  // Green copper frame at the front edge of the drum with a ribbed jar.
  const gu = du + 2.3, gv = dv + 8.4, green = 0x5d8a7a, deep = 0x47705f;
  for (const o of [-1, 1]) loft(b, ring(rect(gu + o * 2.35 - .22, gu + o * 2.35 + .22, gv - 2, gv + 2), H - 1), ring(rect(gu + o * 2.75 - .22, gu + o * 2.75 + .22, gv - 2.3, gv + 2.6), H + 6.9), green, { caps: 0 });
  loft(b, ring(rect(gu - 3.1, gu + 3.1, gv - 2.4, gv + 2.8), H + 6.7), ring(rect(gu - 3.1, gu + 3.1, gv - 2.4, gv + 2.8), H + 7.2), deep, { caps: 3 });
  { const p = at(gu, gv + .1), prof = [[1, 0], [1.35, .5], [1.75, 1.5], [1.85, 2.5], [1.75, 3.4], [1.35, 4.2], [1.05, 4.55], [1.2, 4.8]].map(([r, y]) => [r * .98, H + .9 + y]);
    lathe(b, p[0], p[2], [[1.5, H - .9], [1.5, H + .6], [1, H + .9]], 0x6b6258, { sides: 10 });
    lathe(b, p[0], p[2], prof, 0x7a3b2a, { sides: 14 });
    // Raised, glazed coils catch highlights even without a painted sign.
    for (let i = 1; i <= 11; i++) {
      const y = H + .98 + i*.38;
      const j = prof.findIndex(([, z]) => z >= y), [r, a] = prof[j-1], [s, c] = prof[j];
      const h = r+(s-r)*(y-a)/(c-a);
      lathe(d, p[0], p[2], [[h+.055,y-.08], [h+.126,y], [h+.072,y+.079]], i % 2 ? 0x9b4c33 : 0xbb784d, { sides: 14 });
    }
    for (const side of [-1, 1]) {
      const u = gu+side*2.34;
      for (let i = 0; i < 6; i++) {
        const y = H+i*1.09, s = side*(i+.5)*.059;
        bar(d, u+s-.21, u+s+.21, y, .046, gv+2.61, 0x84a997);
      }
    }
    for (let i = 0; i < 7; i++) {
      const u = gu-2.94+i*.98;
      post(d, u, H+6.74, H+7.19, .037, gv+2.82, 0x7ca891);
    }
    bar(b, gu-3.1, gu+3.1, H+6.73, .062, gv+2.83, 0x8db49f);
  }

  // The sloping gallery, entrance and matching surfaces share the original axes.
  const V = 9.6, back = 5.4, end = 42.6;
  const tint = [0x566b70, 0x5d7378, 0x506468, 0x657c80, 0x596f73];
  addPortico(L, at);
  {
    const [x, , z] = at(-17.6, V - 2.2);
    lathe(b, x, z, [[.75, .64], [1.35, 1.64], [1.45, 2.34], [1.1, 3.24], [.85, 3.49], [.95, 3.64]], 0xa0522f, { sides: 16 });
    lathe(b, x, z, [[1.1, -1.25], [1.1, .66], [.60, .66]], 0x8d877b, { sides: 16 });
    lathe(b, x, z, [[.94, 3.57], [.98, 3.71], [.80, 3.71], [.78, 3.38]], 0x9c532f, { sides: 16 });
    slab(b, Array.from({ length: 16 }, (_, i) => [x + .8 * Math.cos(i*Math.PI/8), z + .8 * Math.sin(i*Math.PI/8)]), 3.39, 0x472a23);
    for (const [r, y] of [[1.4, 1.9], [1.46, 2.25], [1.27, 2.87]]) {
      lathe(d, x, z, [[r, y], [r+.01, y+.045]], 0xbb784d, { sides: 16 });
    }
  }

  // South wing under a green roof behind the corridor.
  const wing = [[6, back], [7.6, -9.2], [21.6, -9.6], [22.6, -12.6], [39.5, -5.4], [end, back]], wt = 10.2;
  block(b, wing, -5, wt, mix(BEIGE, 0x7d7263, .15), { caps: 0, skip: [5] });
  slab(b, wing.map(([u, v]) => { const p = at(u, v); return [p[0], p[2]]; }), wt - .5, 0x5f6b46);
  for (const [i, n] of [[1, 5], [3, 6]]) { const p = wing[i], q = wing[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]); for (let k = 0; k < n; k++) for (const y of [1.2, 5.6]) wall(b, p, q, [l * (k + .2) / n, l * (k + .8) / n, y, y + 2.2], tint[(k + i) % 5]); }

  // Copings return inward over both exposed roof edges.
  const coping = (points, high) => {
    for (let i = 0; i < points.length; i++) {
      const p = points[i], q = points[(i+1) % points.length];
      const len = Math.hypot(q[0]-p[0], q[1]-p[1]);
      const du = (p[1]-q[1]) / len, dv = (q[0]-p[0]) / len;
      const edge = (t, w, h=high) => at(t[0] + du*w, t[1] + dv*w, h);
      b.pushQuad(0, edge(p,-.05), edge(q,-.05), edge(q,.24), edge(p,.24), 0xbdb4a4);
      d.pushQuad(0, edge(p,.24), edge(q,.24), edge(q,.24,high-.85), edge(p,.24,high-.85), 0x938776);
      d.pushQuad(0, edge(p,-.05), edge(q,-.05), edge(q,-.05,high-.11), edge(p,-.05,high-.11), 0x796f64);
    }
  };
  coping(wing, wt+.012);

  // North block: beige walls, a terrace roof, a recessed grille and the dark slatted front.
  const nb = [[-44.4, V], [-49, -22.8], [-30, -22.8], [-30, V - 4.2], [-34, V - 4.2], [-34, V]];
  block(b, nb, -3, 13.6, BEIGE, { caps: 0 });
  coping(nb, 13.612);
  slab(b, nb.map(([u, v]) => { const p = at(u, v); return [p[0], p[2]]; }), 12.8, 0xb3aca0);
  block(b, rect(-43.5, -32, -8, 1), 12.8, 16.6, mix(BEIGE, 0xffffff, .05));
  front(b, -41, -33.6, 13.8, 16, 1.05, 0x3c4144);
  for (let u = -40.6; u < -33.6; u += .6) post(d, u, 13.8, 16, .16, 1.12, 0xa99b87);
  for (const y of [2, 6, 10]) { for (let k = 0; k < 6; k++) wall(b, nb[1], nb[2], [1.6 + k * 3.1, 3.6 + k * 3.1, y - .6, y + 1.5], tint[(k + y) % 5]); for (let k = 0; k < 5; k++) wall(b, nb[0], nb[1], [9 + k * 4.6, 12 + k * 4.6, y - .6, y + 1.5], tint[(k * 2 + y) % 5]); }
  const f0 = -45.2, f1 = -34.6, fv = V + .9;
  block(b, rect(f0, f1, V, fv), -2, 14.4, DARK, {});
  for (let k = 0; k < 40; k++) bar(k % 4 ? d : b, f0, f1, .2 + k * .355, .16, fv + .05, [0x5c4639, 0x6a5142, 0x523e33][k % 3]);
  // Crescent: pale band between two arcs.
  { const c = [f1 + 1.2, 4.6], arc = (r, a, o) => at(c[0] - Math.cos(a) * r - o, fv + .1, c[1] + Math.sin(a) * r);
    for (let i = 0; i < 14; i++) { const a = -.62 + i * .155, e = a + .155, th = x => .9 * Math.sin((x + .62) / 2.17 * Math.PI) ** .7 || 0; b.pushQuad(0, arc(7.6, a, 0), arc(7.6, e, 0), arc(7.6 - th(e), e, 0), arc(7.6 - th(a), a, 0), 0xd6d2c8, [N[0], 0, N[1]]); } }
  // Fine slat ends return around the pale crescent on the north wall.
  for (let k = 0; k < 28; k++) {
    const y = .45 + k*.407;
    const u = f1 + 1.2 - Math.sqrt(7.6**2 - (y - 4.6)**2) + 1.04;
    if (u < f1) bar(d, u, f1, y, .086, fv + .128, 0x2c2826);
  }
  for (const u of [-39.5, -36.9, -34.3]) { tube(b, [at(u, V + 5, -1.5), at(u, V + 5, 13)], .09, 0xb8bcbc, { sides: 4 }); }

  // Timber shelters with benches at the south edge of the square.
  for (const site of shelters) {
    const q = seatFrame(...site);
    const bx = (k, s0, s1, t0, t1, y0, y1, hex, caps = 3) => loft(k, [q(s0, t0, y0), q(s1, t0, y0), q(s1, t1, y0), q(s0, t1, y0)], [q(s0, t0, y1), q(s1, t0, y1), q(s1, t1, y1), q(s0, t1, y1)], hex, { caps });
    for (const s of [-2.9, 2.9]) for (const t of [-1.5, 1.5]) bx(b, s - .12, s + .12, t - .12, t + .12, -2.5, 2.9, 0x6a5242, 0);
    bx(b, -3.7, 3.7, -2.2, 2.2, 2.9, 3.12, 0x7a6050); bx(b, -2.4, 2.4, .7, 1.2, .38, .48, 0x7f6550);
    for (const s of [-1.9, 1.9]) bx(d, s - .08, s + .08, .75, 1.15, -.75, .38, 0x4c4a47, 0);
    for (const t of [-1.5, 1.5]) {
      bx(d, -2.94, 2.94, t-.09, t+.09, 2.43, 2.54, 0x544237);
      for (let i = 0; i < 18; i++) {
        const s = -2.87 + i * .31;
        for (const [y, h] of [[2.53, 2.92], [2.92, 2.53]]) {
          ribbon(d, [q(s,t,y), q(s+.34,t,h)], .048, 0x725946, { across: [1, 0, -.382] });
        }
      }
    }
    for (let s = -3.4; s < 3.6; s += .62) bx(d, s, s + .14, -2.35, 2.35, 3.12, 3.24, 0x5f4a3c, 2);
  }
  return L;
}
