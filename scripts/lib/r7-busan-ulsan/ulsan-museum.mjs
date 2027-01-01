// Ulsan Museum in Ulsan Grand Park: a stone wall with carved whales and deer facing the forecourt, a long metal
// box thrust out over the entrance, and a grass roof with two courts that runs into the hill.
// Published: 2011, 16.4 m high, granite and stainless sheet: https://www.jungle.co.kr/magazine/7415 .
// Outline, box, courts and roof panels from aerial views beside the OSM footprint (ODbL); the front from visitor
// photos (Korea Tourism Organization), looked at only. Estimated: wall and box heights within the published total,
// the chosen carved figures, court interiors, the east terraces.
import { attachMuseum } from './ulsan-forecourt.mjs';
import { createLeveled, edge, ribbon, slab, GLASS, GLOW } from '../leveled-kit.mjs';
import { tone } from './kit.mjs';
import { grow, range, ringWall } from './shared.mjs';

const OX = 8, OZ = -20, G = [0xa8a5a0, 0x9c9995, 0xb0ada7, 0xa3a09c], METAL = 0xb4babc, GRASS = 0x98935f;
const p = (x, z) => [x - OX, z - OZ];
const T = 12.4;

/** Stone face in long courses of slightly different greys, dirtier at the foot. */
function stone({ b, d }, e, s0, s1, y0, y1, k = 0, front = false) {
  const n = Math.max(1, Math.round((y1 - y0) / 1.55));
  for (const i of range(n)) { const a = y0 + (y1 - y0) * i / n, c = y0 + (y1 - y0) * (i + 1) / n; e.quad(b, s0, s1, i === 0 && y0 < 0 ? -5 : a, c, 0, front ? 0xc9c2b7 : tone(G[(i * 3 + k) % 4], a < .8 ? .88 : 1)); for (const j of [0, 1, 2]) { const y = a + (c - a) * j / 3; e.quad(d, s0, s1, y, y + .035, .012, 0x7f7c78); } for (let s = s0 + 1 + (i * 1.7) % 2.4; s < s1; s += 4.8) e.quad(d, s, s + .03, a, a + (c - a) / 3, .013, 0x7f7c78); }
}
/** Pecked figures: whales, deer and a boat as flat dark outlines on the wall. */
const WHALE = [[-1, 0], [-.6, .28], [0, .36], [.6, .16], [.95, .3], [1.05, 0], [.95, -.26], [.6, -.08], [0, -.3], [-.6, -.24]], DEER = [[-.8, .1], [-.55, .32], [.35, .3], [.55, .7], [.75, .66], [.62, .1], [.5, -.6], [.38, -.6], [.35, 0], [-.45, 0], [-.55, -.6], [-.68, -.6]], BOAT = [[-1, .25], [-.7, -.1], [.7, -.1], [1, .25], [.6, .08], [-.6, .08]];
function figure(to, e, s, y, r, shape, a, hex) {
  const c = Math.cos(a), q = Math.sin(a), f = shape.map(([u, v]) => e.p(s + (u * c - v * q) * r, y + (u * q + v * c) * r, .02)), n = e.p(0, 0, 1).map((v, k) => v - e.p(0, 0, 0)[k]), m = shape.length;
  for (let i = 1; i < m - 1; i++) { const j = i % 2 ? (i + 1) / 2 : m - i / 2, k = i % 2 ? m - (i + 1) / 2 : i / 2 + 1, o = i % 2 ? m - (i - 1) / 2 : i / 2; to.pushTri(0, f[j % m], f[k % m], f[o % m], hex, n); }
}

// Preserve the original stylised motifs. Lay them out in two groups over
// the reflecting basins, with small incisions legible only at the wall.
// This is an original arrangement, not a tracing of the stone illustration.
function carvings({ b, d }, edge) {
  const dark=0x504e4d, light=0xafa8a0;
  function icon(shape,u,h,r,a) {
    const c=Math.cos(a),s=Math.sin(a);
    figure(b,edge,u,h,r,shape,a,dark);
    const xy=(x,y)=>edge.p(u+r*(x*c-y*s),h+r*(x*s+y*c),.047);
    function stroke(x,y,p,q,w,ink=dark) {
      const length=Math.hypot(p-x,q-y);
      const v=w*(q-y)/(2*length),t=w*(x-p)/(2*length);
      d.pushQuad(0,xy(x+v,y+t),xy(p+v,q+t),xy(p-v,q-t),xy(x-v,y-t),ink);
    }
    if(shape===WHALE) {
      stroke(-.68,.04,-.58,.04,.10,light);
      stroke(-.47,.12,.42,.024,.042,light);
      for(let i=0;i<5;i++) {
        const x=i*.16-.39;
        stroke(x,.09-x*.11,x+.081,-.145+.04*i/5,.036,light);
      }
      stroke(-.34,-.17,-.06,-.47,.093);
      stroke(.57,.084,1.01,.35,.09);
    } else if(shape===DEER) {
      stroke(.52,.59,.77,.93,.071);
      stroke(.66,.78,.86,.84,.071);
      stroke(.67,.81,.55,1.04,.071);
      stroke(-.48,.16,.26,.14,.061,light);
      stroke(-.75,.12,-.99,.35,.081);
    } else {
      for(let i=0;i<5;i++) {
        const x=.27*i-.52;
        stroke(x,-.03,x-.12,.32+(i%2)*.09,.052);
      }
    }
  }
  for(const p of [
    [5.97,8.23,.76,-.9],[7.46,7.86,1.36,-1.48],[8.16,4.61,1.25,-1.1],
    [9.19,6.44,1.41,-1.85],[10.39,8.75,1.11,-1.16],[11.14,5.45,.78,-1.42],
    [14.38,7.24,.86,-1.37],[16.57,5.31,1.15,-1.36],[16.69,8.08,1.37,-1.67],
    [18.31,9.14,1.2,-1.14],[18.21,6.74,.99,-1.7],[19.87,7.22,1.54,-1.37],
    [20.95,4.99,.83,-1.11],[21.27,8.04,.92,-1.54],
  ]) icon(WHALE,...p);
  for(const p of [
    [4.89,5.81,.81,.1],[5.98,4.41,.64,-.24],[8.39,9.94,.59,.13],
    [9.96,4.21,.71,.02],[12.14,7.23,.92,-.17],[13.89,6.03,.62,-.3],
    [15.65,6.81,.57,.09],[17.58,4.07,.5,.19],[18.95,4.91,.71,-.19],
    [20.09,9.72,.48,-.09],[21.64,6.21,.63,-.18],
  ]) icon(DEER,...p);
  for(const p of [[5.63,6.76,.81,.1],[10.44,3.21,1,.12],[12.73,8.45,.71,.07],
    [15.12,5.22,.83,-.18],[17.56,3.1,1.32,-.11],[20.22,3.55,.95,.03]]) icon(BOAT,...p);
}

export function build() {
  const L = createLeveled({ flat: 'all', seed: 72, emissive: [1, .85, .62], matte: { rough: .8, metal: .02 } }), { b, d } = L;
  const ring = [p(-17, -60), p(36, -32.1), p(33, 14), p(29.5, 46), p(28, 61), p(-41, 46), p(-31, 5)];
  const e = i => edge(ring[i], ring[(i + 1) % 7], 1), F = e(0), S0 = 27.5, S2 = 41.5; // entrance between S0 and S2, wall from the west end
  // Front: courses either side of the entrance recess and over it.
  stone(L, F, 0, S0, -2.5, T, 0, true); stone(L, F, S2, F.len, -2.5, T, 1, true); stone(L, F, S0, S2, 4.8, T, 2, true);
  // The fitted returns, door leaves and paving are generated together in Blender.
  carvings(L,F);
  // Other sides, buried more and more by the hill.
  for (const i of [1, 2, 3]) { const g = e(i); stone(L, g, 0, g.len, -3, T, i); if (i < 3) for (let s = 5; s < g.len - 4; s += 7.4) { g.quad(b, s, s + 2.6, 2.4, 6.2, .02, 0x566870, i + (s > 20) === 1 ? GLOW : GLASS); g.quad(d, s + 1.25, s + 1.35, 2.4, 6.2, .04, 0xb9bdbd); } }
  for (const i of [4, 5]) { const g = e(i); g.quad(b, 0, g.len, -3, T, 0, 0x9d9a92); for (const y of [8.5, 10, 11.4]) g.quad(d, 0, g.len, y, y + .05, .012, 0x827f79); }
  // West side: a free pale wall standing beside the roof.
  { const g = e(6); g.quad(b, 0, g.len, -2, T + .9, 1.1, 0xc9c8c4); g.quad(b, 0, g.len, T - .4, T + .9, .1, 0xbdbcb8); b.pushQuad(0, g.p(0, T + .9, 1.1), g.p(g.len, T + .9, 1.1), g.p(g.len, T + .9, .1), g.p(0, T + .9, .1), 0xd3d2ce, [0, 1, 0]); for (const s of [0, g.len]) b.pushQuad(0, g.p(s, -2, 1.1), g.p(s, T + .9, 1.1), g.p(s, T + .9, .1), g.p(s, -2, .1), 0xbdbcb8); for (let s = 3; s < g.len; s += 3) g.quad(d, s, s + .04, -2, T + .9, 1.115, 0x9c9b97); }
  // Grass roof with a stone rim, courts and the winding path.
  const cA = [p(-2, -15), p(17, -9.6), p(15.2, 4), p(-4.6, -1.4)], cB = [p(-10, 6), p(15, 12), p(11.4, 44), p(-16.6, 38)], inn = grow(ring, -.9);
  slab(b, inn, T, GRASS, { holes: [cA, cB].map(r => grow(r, .7)) }); slab(b, ring, T + .35, 0xaeaaa2, { holes: [inn] }); ringWall(b, ring, T, T + .35, 0x9e9b95); ringWall(b, inn.slice().reverse(), T, T + .35, 0x8f8c86);
  // The garden on the uphill side is one gallery level higher.
  // Avoid cutting away the hillside or burying the rear court.
  const upperCourt = 4.32;
  for (const [k, c] of [cA, cB].entries()) {
    const o = grow(c, .7), y0 = k ? upperCourt : 1.8; ringWall(b, o, T, T + .8, 0xaeaaa2); slab(b, o, T + .8, 0xc0bcb3, { holes: [c] }); slab(b, c, y0, k ? 0x8d8a63 : 0x8f8c84);
    c.forEach((v, i) => { const g = edge(v, c[(i + 1) % 4], -1); g.quad(b, 0, g.len, 6.6, T + .8, 0, 0x99968f); g.quad(b, 0, g.len, y0, 6.6, .02, 0x4f6269, GLASS); g.quad(b, 0, g.len, 6.3, 6.7, .05, 0xb5b5b0); for (let s = 2.4; s < g.len; s += 2.4) g.quad(d, s - .05, s + .05, y0, 6.3, .06, 0xaeb2b2); });
  }
  slab(b, [p(-6, 14), p(4, 16), p(9, 20), p(5, 25), p(-1, 30), p(-6, 28), p(-2, 21)], upperCourt + .05, 0xb9b4a8);
  const path = [[-9, -19], [-11, -9], [-19, 1], [-26, 14], [-25, 28], [-21, 42], [-24, 50]]; for (let i = 0; i + 1 < path.length; i++) ribbon(b, [path[i], path[i + 1]].map(([x, z]) => { const v = p(x, z); return [v[0], T + .04, v[1]]; }), 1, 0xb5a98e, { across: [.95, 0, .3] });
  // Three dark panel banks facing south on the roof.
  for (const k of [0, 1, 2]) { const z = -43 + k * 8.2, x = -16 - k * 1.1, at = (u, v, y) => { const q0 = p(x + u * 30.5 - v * 1.1, z + u * 6.4 + v * 5.2); return [q0[0], y, q0[1]]; };
    b.pushQuad(0, at(0, 0, T + 1.9), at(1, 0, T + 1.9), at(1, 1, T + .7), at(0, 1, T + .7), 0x34434a, [0, 1, .4]); b.pushQuad(0, at(0, 0, T + 1.9), at(1, 0, T + 1.9), at(1, .02, T), at(0, .02, T), 0x7f8486, [0, 0, -1]); for (const u of [0, 1]) b.pushTri(0, at(u, 0, T + 1.9), at(u, 1, T + .7), at(u, 0, T), 0x7f8486);
    for (let u = .05; u < 1; u += .05) ribbon(d, [at(u, 0, T + 1.95), at(u, 1, T + .75)], .12, 0x8f979a, { across: [1, 0, .2] }); }
  // Metal box: glazed north end in a deep frame, plain long sides with sheet joints.
  const B = [p(21, -42.5), p(36.4, -41.5), p(29.4, 43.5), p(14.6, 42.5)], y0 = 6.9, y1 = 16.4; slab(b, B, y0, 0x8d9294, { down: true }); slab(b, B, y1 - .037, 0x8a9ca6);
  [0, 1, 2, 3].forEach(i => { const g = edge(B[i], B[(i + 1) % 4], 1);
    if (!i) { for (const [a, c, u, v] of [[0, g.len, y0, y0 + .9], [0, g.len, y1 - 1, y1], [0, .7, y0 + .9, y1 - 1], [g.len - .7, g.len, y0 + .9, y1 - 1]]) g.quad(b, a, c, u, v, 0, 0xc4c9ca); g.quad(b, .7, g.len - .7, y0 + .9, y1 - 1, -1.6, 0x4a5c66, GLASS);
      b.pushQuad(0, g.p(.7, y1 - 1, 0), g.p(g.len - .7, y1 - 1, 0), g.p(g.len - .7, y1 - 1, -1.6), g.p(.7, y1 - 1, -1.6), 0x9ba1a3, [0, -1, 0]); b.pushQuad(0, g.p(.7, y0 + .9, 0), g.p(g.len - .7, y0 + .9, 0), g.p(g.len - .7, y0 + .9, -1.6), g.p(.7, y0 + .9, -1.6), 0xb9bebf, [0, 1, 0]); for (const s of [.7, g.len - .7]) b.pushQuad(0, g.p(s, y0 + .9, 0), g.p(s, y1 - 1, 0), g.p(s, y1 - 1, -1.6), g.p(s, y0 + .9, -1.6), 0xa9afb1);
      for (let k = 1; k < 8; k++) g.quad(b, .7 + k * (g.len - 1.4) / 8 - .05, .7 + k * (g.len - 1.4) / 8 + .05, y0 + .9, y1 - 1, -1.52, 0xb4babb); g.quad(b, .7, g.len - .7, y0 + 4, y0 + 4.25, -1.5, 0xb4babb); }
    else { g.quad(b, 0, g.len, y0, y1, 0, METAL); for (let s = 1.6; s < g.len; s += 1.6) g.quad(d, s, s + .04, y0, y1, .015, 0x959c9f); for (const y of [y0 + 3.1, y0 + 6.2]) g.quad(d, 0, g.len, y, y + .04, .015, 0x959c9f); if (i === 1) { g.quad(b, 14, 46, y0 + 2.4, y0 + 4.6, .02, 0x50626b, GLASS); for (let s = 14; s <= 46; s += 2) g.quad(d, s - .05, s + .05, y0 + 2.4, y0 + 4.6, .04, 0xb4babb); } } });
  for (let s = 2; s < 84; s += 3) { const u = s / 85, l = [B[0][0] + (B[3][0] - B[0][0]) * u, B[0][1] + (B[3][1] - B[0][1]) * u], r = [B[1][0] + (B[2][0] - B[1][0]) * u, B[1][1] + (B[2][1] - B[1][1]) * u]; ribbon(d, [[l[0], y1, l[1]], [r[0], y1, r[1]]], .1, 0x74868f, { across: [0, 0, 1] }); }
  // Roof exit at the south end and the low stone terraces on the east side.
  { const g = [p(17, 45.5), p(29, 46.5), p(27.4, 58.5), p(16, 57)]; ringWall(b, g, T, T + 3, 0xc4c3be); slab(b, g, T + 3, 0x5a666a); for (const i of range(6)) { const u = (i + .5) / 6; ribbon(d, [[g[0][0] + (g[3][0] - g[0][0]) * u, T + 3.05, g[0][1] + (g[3][1] - g[0][1]) * u], [g[1][0] + (g[2][0] - g[1][0]) * u, T + 3.05, g[1][1] + (g[2][1] - g[1][1]) * u]], .4, 0x8b9699, { across: [0, 0, 1] }); } }
  for (const [g, h] of [[[p(35.8, -30), p(52, -28), p(41.5, -11.5), p(34.8, -11)], 5.6], [[p(34.8, -11), p(46.5, -11), p(39, 4), p(56, 22), p(55, 25), p(33.4, 14)], 3.4]]) { g.forEach((v, i) => { const w = edge(v, g[(i + 1) % g.length], 1); stone(L, w, 0, w.len, -3, h, i); }); slab(b, g, h, h > 4 ? 0xb9b6ae : GRASS); }
  attachMuseum(L,{ ring, cA, cB, upperCourt, B, T, path:path.map(t=>p(...t)) });
  return L;
}
