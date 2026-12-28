// Yeosu Expo Marine Aquarium. The original three folded blocks, roofs and
// service details follow the previous satellite and OpenStreetMap comparison.
// Build the two exterior approaches in Blender and pack with the original shell.
// See audit/regional-landmarks/aqua-yeosu-expo.md for photos and estimates.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ShapeUtils, Vector2 } from 'three';
import { GLOW, addBox, addPolyFrustum, addQuad, addTri, bar, jitter, shade } from './lib/honam-kit.mjs';
import { createLeveled, exportLeveled } from './lib/leveled-kit.mjs';
import { markHeritageGlb } from './lib/heritage-watermark.mjs';
import { aquariumFinish } from './lib/yeosu-aquarium/finish.mjs';
import { id, plan, registerEntrance } from './lib/yeosu-aquarium/site.mjs';

const L=createLeveled({flat:'all',seed:2011});
const b=L.b, G=plan.datum, C=Math.cos(plan.ry), S=Math.sin(plan.ry);

// Preserve the polygon fold. Map lighter stone bands continuously across
// its ridge. The byte payload is restored to colour and UV in aquariumFinish.
function stone(a,b0,c,d,shade=7,builder=b) {
  const face=builder.buckets[0],n=face.pos.length;
  addQuad(builder,a,b0,c,d,0xffffff);
  if(face.pos.length-n!==12)throw Error('Degenerate folded stone face');
  for(const [i,[u,v]] of [[66,61],[125,61],[125,2],[66,2]].entries()){
    face.color[n+i*3]=(248+shade)/255;
    face.color[n+i*3+1]=u/255;
    face.color[n+i*3+2]=v/255;
  }
}
const U = (e, s) => [e * C - s * S, e * S + s * C];              // metres east and south of the pivot to the model
const pale = 0x637182, grey = 0x667280, deck = 0x8b8780, brown = 0x82705f, orange = 0xe77027, glass = 0x456476, frame = 0x596369, dark = 0x3c4146;
const sub = (p, q) => p.map((v, i) => v - q[i]), dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
const tri = (p, q, r, dir, hex, k = 0) => dot(cross(sub(q, p), sub(r, p)), dir) > 0 ? addTri(b, p, q, r, hex, k) : addTri(b, p, r, q, hex, k);
const quad = (p, q, r, s, dir, hex, k = 0) => dot(cross(sub(r, p), sub(s, q)), dir) > 0 ? addQuad(b, p, q, r, s, hex, k) : addQuad(b, s, r, q, p, hex, k);
const UP = [0, 1, 0], at = ([u, v], h) => [u, G + h, v];
const roof = (pts, hex) => { for (const [i, j, k] of ShapeUtils.triangulateShape(pts.map(p => new Vector2(p[0], p[2])), [])) tri(pts[i], pts[j], pts[k], UP, hex); };
const ccw = p => p.reduce((s, v, i) => { const w = p[(i + 1) % p.length]; return s + v[0] * w[2] - w[0] * v[2]; }, 0) < 0 ? p : [...p].reverse();

// Panel wall folded outwards by D along a slanting ridge (from r0 at the foot to r1 at the top).
function wall(p, q, { D = 0, r0 = .3, r1 = .7, w = 5.2, h = 3.4, hex = pale, y0 = 0, lift = .9, inside = false, banded = false, skip } = {}) {
  const l = Math.hypot(q[0] - p[0], q[2] - p[2]), t = [(q[0] - p[0]) / l, (q[2] - p[2]) / l];
  const f = (u, y, d = 0) => [p[0] + t[0] * u - t[1] * d, y, p[2] + t[1] * u + t[0] * d], top = u => p[1] + (q[1] - p[1]) * u / l + lift, Y = (u, k) => y0 + (top(u) - y0) * k;
  const rows = Math.max(1, Math.round((Math.min(top(0), top(l)) - y0) / h)), ridge = k => l * (r0 + (r1 - r0) * k), rm = (r0 + r1) / 2, n1 = Math.max(1, Math.round(l * rm / w)), n2 = Math.max(1, Math.round(l * (1 - rm) / w));
  const dep = (u, k) => D * Math.max(0, u <= ridge(k) ? u / ridge(k) : (l - u) / (l - ridge(k))) + .04;
  addQuad(b, f(0, y0), f(l, y0), f(l, top(l)), f(0, top(0)), shade(hex, .45));
  // Broad courses on the distant wings. A recessed strip with the same
  // ridge line supports the detailed joints without flattening the folds.
  if (banded) for (let j=0;j<rows;j++) {
    const P=(i,k)=>{
      const u=[0,ridge(k),l][i];
      return f(u,Y(u,k),dep(u,k)-.11);
    };
    for (let i=0;i<2;i++) stone(P(i,j/rows),P(i+1,j/rows),
      P(i+1,(j+1)/rows),P(i,(j+1)/rows),i?4:5);
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < n1 + n2; i++) { if (skip?.(i, j)) continue; const k0 = j / rows, k1 = (j + 1) / rows - .004;
    const uu = (m, k) => m <= n1 ? ridge(k) * m / n1 : ridge(k) + (l - ridge(k)) * (m - n1) / n2, P = (m, k, e) => { const u = uu(m, k) + e; return f(u, Y(u, k), dep(u, k)); };
    stone(P(i,k0,.014),P(i+1,k0,-.014),P(i+1,k1,-.014),P(i,k1,.014),i<n1?7:6,inside||banded?L.d:b); }
  const R = ridge(1), a = f(0, top(0) + .05, .1), m = f(R, top(R) + .05, D + .1), z = f(l, top(l) + .05, .1), low = v => [v[0], v[1] - .45, v[2]], out = f(0, 0, 1).map((v, i) => v - f(0, 0)[i]);
  for (const [c, d, u0, u1] of [[a, m, 0, R], [m, z, R, l]]) { quad(low(c), low(d), d, c, out, shade(hex, .82)); quad(c, d, f(u1, top(u1) + .05, -.5), f(u0, top(u0) + .05, -.5), UP, shade(hex, .9)); quad(f(u0, top(u0) + .05, -.5), f(u1, top(u1) + .05, -.5), f(u1, top(u1) - lift, -.5), f(u0, top(u0) - lift, -.5), out.map(v => -v), shade(hex, .6)); }
  return { f, l, top, dep };
}
function glazing(f, u0, u1, y0, y1, cols, rows, d = .1, lit = .35) {
  const w = (u1 - u0) / cols, h = (y1 - y0) / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) addQuad(b, f(u0 + i * w, y0 + j * h, d), f(u0 + (i + 1) * w, y0 + j * h, d), f(u0 + (i + 1) * w, y0 + (j + 1) * h, d), f(u0 + i * w, y0 + (j + 1) * h, d), jitter(b, glass, .16), b.rng() < lit ? GLOW : 0);
  for (let i = 0; i <= cols; i++) bar(L.d, f, u0 + i * w - .06, u0 + i * w + .06, y0, y1, d, d + .16, frame);
  for (let j = 0; j <= rows; j++) bar(L.d, f, u0, u1, y0 + j * h - .05, y0 + j * h + .05, d, d + .1, frame);
}
const face = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; return { l, f: (u, y, d = 0) => [p[0] + t[0] * u - t[1] * d, y, p[1] + t[1] * u + t[0] * d] }; };
// Prism on a plan polygon, slanting tops allowed.
const prism = (pts, h0, hex, side = hex, k = 0) => { const t = ccw(pts); roof(t, hex); t.forEach((p, i) => { const q = t[(i + 1) % t.length]; addQuad(L.d, [p[0], G + h0, p[2]], [q[0], G + h0, q[2]], q, p, side, k); }); };
const onRoof = (e0, s0, e1, s1, w, h0, h1, hex, side) => { const l = Math.hypot(e1 - e0, s1 - s0), n = [-(s1 - s0) / l * w / 2, (e1 - e0) / l * w / 2]; prism([at(U(e0 - n[0], s0 - n[1]), h1), at(U(e1 - n[0], s1 - n[1]), h1), at(U(e1 + n[0], s1 + n[1]), h1), at(U(e0 + n[0], s0 + n[1]), h1)], h0, hex, side); };

// Slivers of warm glass on the water side (operator's exterior dusk photo).
// Spacing is approximate. A shallow dark frame sits on each folded panel.
function deckLights(w,phase) {
  for(let j=0;j<4;j++){
    const y=G+6.2+3*j;
    for(let i=0;i<4;i++){
      const u=2+i*10.2+((i*3+j+phase)%5),size=2.3+.63*((i+j*2)%4);
      if(u+size>w.l-.7 || (i+j+phase)%5===0)continue;
      const point=(x,h,d)=>w.f(x,h,w.dep(x,h/w.top(x))+d);
      addQuad(L.d,point(u-.15,y-.1,.164),point(u+size+.15,y-.1,.164),
        point(u+size+.15,y+.37,.164),point(u-.15,y+.37,.164),dark);
      addQuad(L.d,point(u,y,.194),point(u+size,y,.194),point(u+size,y+.254,.194),
        point(u,y+.254,.194),j%2?0xf6a363:0xd1dfec,GLOW);
    }
  }
}

// Tall north-west block.
const HA = 31.6, A = [[-1.8, 19.2, 0], [-1.6, 17, 0], [0, -1.1, .3], [-19.6, -21.9, .6], [-64.6, -23.5, 1.4], [-67.6, -16.4, 1.2], [-72.7, 19.2, .5]].filter((_, i) => i !== 1).map(([u, v, d]) => at([u, v], HA + d));
{ const o = { D: 2.2 }, W = [];                                  // clockwise from the road front, seen from above
  W[0] = wall(A[5], A[0], { D: 2.6, r0: .62, r1: .3 });
  W[1] = wall(A[0], A[1], { inside:true, D: .6, r0: .4, r1: .6 }); W[2] = wall(A[1], A[2], { inside:true, D: 1.2, r0: .3, r1: .6 }); W[3] = wall(A[2], A[3], { banded:true, D: 2, r0: .3, r1: .65 });
  W[4] = wall(A[3], A[4], {}); W[5] = wall(A[4], A[5], { banded:true, D: 1.4, r0: .6, r1: .35, hex: 0xb9b2a9 }); roof(A, deck);
  for (const [k, u0, u1, y] of [[0, 9, 17, 6.2], [0, 24, 38, 21.4], [0, 52, 63, 12.6], [3, 7, 16, 19], [3, 24, 36, 10.5]]) { const e = W[k], y1 = G + y; for (let i = 0; i < 4; i++) { const a = u0 + (u1 - u0) * i / 4, c = u0 + (u1 - u0) * (i + 1) / 4 - .1, K = (y1 + .7) / e.top(a), g = (u, yy, d) => e.f(u, yy, e.dep(u, K) + d); addQuad(b, g(a, y1, .12), g(c, y1, .12), g(c, y1 + 1.3, .12), g(a, y1 + 1.3, .12), jitter(b, glass, .1), i % 2 ? GLOW : 0); } addQuad(b, e.f(u0, y1 - .2, e.dep(u0, (y1 + .7) / e.top(u0)) + .3), e.f(u1, y1 - .2, e.dep(u1, (y1 + .7) / e.top(u1)) + .3), e.f(u1, y1, e.dep(u1, (y1 + .7) / e.top(u1)) + .1), e.f(u0, y1, e.dep(u0, (y1 + .7) / e.top(u0)) + .1), shade(pale, .7)); }
  deckLights(W[3],1);
  const e = face([A[4][0], A[4][2]], [A[5][0], A[5][2]]); // clay edge of the parapet towards the lawn, service doors
  addQuad(b, e.f(0, A[4][1] + 1.05, -.6), e.f(e.l, A[5][1] + 1.05, -.6), e.f(e.l, A[5][1] + .02, -1.8), e.f(0, A[4][1] + .02, -1.8), orange); }
const strip = (e0, s0, e1, s1, parts) => { let t = 0; const n = Math.round(Math.hypot(e1 - e0, s1 - s0) / 4.4); for (let i = 0; i < n; i++) { const a = i / n, c = (i + .94) / n, hex = parts[Math.min(parts.length - 1, Math.floor(a * parts.length))] ? 0x5b4540 : 0x474c52, l = Math.hypot(e1 - e0, s1 - s0), m = [(s1 - s0) / l * -1.15, (e1 - e0) / l * 1.15], P = (k, w, h) => at(U(e0 + (e1 - e0) * k + m[0] * w, s0 + (s1 - s0) * k + m[1] * w), HA + h), q = [P(a, -1, .9), P(c, -1, .9), P(c, 1, 1.75), P(a, 1, 1.75)]; roof(q, jitter(b, hex, .08)); quad(q[2], q[3], at([q[3][0], q[3][2]], HA + .5), at([q[2][0], q[2][2]], HA + .5), sub(q[2], q[1]).map((v, j) => j === 1 ? 0 : v), 0x767a7b); } return t; };
strip(-37.5, -52.6, -52.6, -34.8, [0]); strip(-30, -55, -47.6, -31.6, [0]); strip(-24.5, -51.6, -45, -26.4, [0, 1, 1, 1]); strip(-22, -44, -36.6, -21, [1]); strip(-15.8, -41.6, -31.6, -16.8, [0, 0, 1, 0]); strip(-9.6, -39.4, -27.4, -16, [0, 1, 1]);
{ const [u, v] = U(-14.6, -10.6); addPolyFrustum(b, { cx: u, cz: v, y0: G + HA, y1: G + HA + .7, r0: 7, r1: 6.6, sides: 20, hex: 0xbdbdb7 }); addPolyFrustum(L.d, { cx: u, cz: v, y0: G + HA + .7, y1: G + HA + 1.7, r0: 5, r1: 2.6, sides: 16, hex: 0xc9cbc8 }); }
for (const [e, s, w, l, h, hex] of [[-31, -55.5, 2.4, 6, 1.6, 0x7d6257], [-20, -47, 2.4, 2.6, 1.3, 0x55595a], [-37, -19, 2, 7, 1.5, 0x9da09f], [-3, -20, 2, 3, 1.2, 0x8a8d8c]]) onRoof(e - l * .33, s - l * .37, e + l * .33, s + l * .37, w, HA, HA + h, hex, shade(hex, .8));

// Seaward block with a plant well, a round terrace and a leaning south-east face.
const HB = 25.6, Bg = [[-9.3, -17.3], [3.6, .3], [36.1, -6.2], [50.6, -10.3], [57.9, -33.4], [9.1, -28.5], [-12.6, -23.8]], Bt = Bg.map((p, i) => at(i === 3 ? [46.6, -13.2] : i === 4 ? [51.6, -32.8] : p, HB + [0, 0, .3, .5, .9, .9, .5][i]));
wall(Bt[5],Bt[6],{banded:true,D:.8});
deckLights(wall(Bt[4],Bt[5],{banded:true,D:1.8,r0:.35,r1:.7}),3);
wall(Bt[6], Bt[0], { inside:true }); wall(Bt[0], Bt[1], { inside:true, D: .7 }); wall(Bt[1], Bt[2], { inside:true, D: 1.1, r0: .7, r1: .4 });
{ const g3 = [Bg[3][0], 0, Bg[3][1]], g4 = [Bg[4][0], 0, Bg[4][1]], P = (u, k) => { const lo = g3.map((v, i) => v + (g4[i] - v) * u), hi = Bt[3].map((v, i) => v + (Bt[4][i] - v) * u); hi[1] += .9; return lo.map((v, i) => v + (hi[i] - v) * k); }, out = [1, .3, .4];
  for(let i=0;i<5;i++)for(let j=0;j<8;j++)
    stone(P(i/5,j/8),P((i+1)/5-.001,j/8),P((i+1)/5-.001,(j+1)/8-.002),P(i/5,(j+1)/8-.002),i%3===1?6:7);
  { const K = v => [v[0] - .12, v[1], v[2] - .05]; quad(K(P(0, 0)), K(P(1, 0)), K(P(1, 1)), K(P(0, 1)), out, dark); }
  const lift = v => [v[0], v[1] + .9, v[2]], g2 = [Bg[2][0], 0, Bg[2][1]]; quad(g2, g3, lift(Bt[3]), lift(Bt[2]), [.2, 0, 1], shade(pale, .9)); tri(g4, [Bt[4][0], 0, Bt[4][2]], lift(Bt[4]), [0, 0, -1], pale); }
roof(Bt, brown);
{ const [u, v] = U(41, 10); addPolyFrustum(b, { cx: u, cz: v, y0: G + HB, y1: G + HB + .55, r0: 9.6, r1: 9.6, sides: 22, hex: 0x868c8e }); }
prism([[10, -27.4], [28, -11.6], [28.6, 10], [9.6, -4]].map(([e, s]) => at(U(e, s), HB + .35)), HB, dark);
for (const [e, s, w, l, h, hex] of [[12, -9.6, 5.4, 7, 2.6, 0xa9adad], [20, -2.6, 5, 9, 2.8, 0xb2b6b6], [24.4, 2, 3.4, 6, 2.2, 0x546a86], [18.6, -12.6, 2.4, 9, 2, 0xa8673f], [29.6, -4.4, 1.6, 8, 1.4, 0xa8673f], [14.6, -16.4, 3, 3, 1.6, 0x8d9191], [31.6, 8, 2.4, 6, 1.2, 0x7e8384]]) onRoof(e - l * .37, s - l * .33, e + l * .37, s + l * .33, w, HB + .3, HB + .3 + h, hex, shade(hex, .82));

// Low block along the road.
const HC = 18.6, Ct = [[1.7, 3.1], [2.1, 12.7], [2.3, 18.5], [18.1, 19.8], [34.2, 20.5], [60.6, 18.4], [48.6, -2.5], [37.2, -2.4], [19, -.1]].map((p, i) => at(p, HC + [0, 0, 0, .1, .3, .9, .9, .5, .2][i]));
const Wc = [wall(Ct[2], Ct[3], {}), wall(Ct[3], Ct[4], { D: .9, r0: .3, r1: .6 }), wall(Ct[4], Ct[5], { D: 1.2, r0: .65, r1: .35 })]; wall(Ct[7], Ct[8], { inside:true }); wall(Ct[8], Ct[0], { inside:true }); wall(Ct[6], Ct[7], { inside:true }); wall(Ct[0], Ct[1], { inside:true }); wall(Ct[1], Ct[2], { inside:true });
roof(Ct, deck);
{ const tip = [71, 0, 17.7], hi = [Ct[5], Ct[6]].map(p => [p[0], p[1] + .9, p[2]]), foot = [Ct[5][0], 0, Ct[5][2]], back = [50, 0, -2.6], n = 6; // leaning wedge towards the Expo square
  const lerp = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);
  const P=(u,k)=>lerp(lerp(tip,back,u),lerp(hi[0],hi[1],u),k);
  for(let i=0;i<n;i++)for(let j=0;j<7;j++)
    stone(P(i/n,j/7),P((i+1)/n,j/7),P((i+1)/n,(j+1)/7),P(i/n,(j+1)/7),i===3?6:7);
  tri(foot,tip,hi[0],[0,0,1],pale); tri([hi[1][0],0,hi[1][2]],back,hi[1],[0,0,-1],pale); }
for (let i = 0; i < 8; i++) for (const [de, ds, l] of [[0, 0, 7.4], [-3.4, 7.6, i % 3 ? 6.2 : 4]]) { const e = 3 + i * 3.9 + de, s = 8.7 + i * 3.4 + ds; if (i === 7 && de) continue; onRoof(e + l * .28, s - l * .42, e - l * .28, s + l * .42, 2, HC + .6, HC + 1.25, jitter(b, 0x44494e, .1), 0x74787a); }

// Low sloping links between the blocks, glazed where they reach the outside.
const link = (pts, h, hex) => roof(pts.map((p, i) => at(p, h[i])), hex);
link([[0, -1.1], [-19.6, -21.9], [-12.6, -23.8], [-9.3, -17.3]], [10.5, 17, 17, 13], 0x969b9c); link([[0, -1.1], [-9.3, -17.3], [3.6, .3]], [10.5, 13, 10.5], 0xa6a9a8);
link([[0, -1.1], [3.6, .3], [1.7, 3.1]], [10.5, 10.5, 10], 0x969b9c); link([[3.6, .3], [36.1, -6.2], [37.2, -2.4], [19, -.1], [1.7, 3.1]], [10.5, 9.4, 9.2, 9.8, 10], 0xa2a5a4); link([[36.1, -6.2], [50.6, -10.3], [50, -2.6], [37.2, -2.4]], [9.4, 7.2, 7, 9.2], 0x8f9596);
link([[-1.8, 19], [0, -1.1], [1.7, 3.1], [2.3, 18.4]], [9.4, 10.5, 10, 9.4], 0x969b9c);
{ const k = face([-19.6, -21.9].map((v, i) => i ? v : -12.6).map((v, i) => i ? -23.8 : v), [-19.6, -21.9]); glazing(k.f, 0, k.l, 0, G + 16.6, 3, 7, 0); }
for (const [e, u0, u1, y0, y1, n] of [[Wc[0], 10, 15, 1.9, 5.5, 4], [Wc[1], 2, 14, 1.9, 5.5, 7], [Wc[2], 3, 23, 1.9, 5.5, 10]]) { const d = u => e.dep(u, .3); glazing((u, y, t = 0) => e.f(u, y, d(u) + t), u0, u1, G + y0, G + y1, n, 2, .15); }
// Service doors and louvres on the seaward side.
for (const u of [-58, -46, -34]) { const v = -23.5 + (u + 64.6) * .0356, hy = G + 5.4; addBox(b, u - 2.6, u + 2.6, 0, hy, v - 2.4, v - .2, 0x6d7374); addBox(L.d, u - 3, u + 3, hy, hy + .3, v - 3.2, v, 0x5b6062); }

// Author both ranges in a clean Blender process. Preserve HERO_OUT for
// isolated previews: only the shipped path may change the site rows.
const folder=mkdtempSync(join(tmpdir(),'expo-yeosu-'));
try {
  const script=fileURLToPath(new URL('./blender/gen_hero_aqua_yeosu_expo.py',import.meta.url));
  const layout=join(folder,'plan.json'),mesh=join(folder,'entrances.json');
  writeFileSync(layout,JSON.stringify(plan));
  execFileSync('blender',['-b','--factory-startup','--disable-autoexec','-t','1',
    '--python-exit-code','1','-P',script,'--',layout,mesh],{stdio:'inherit'});
  for(const [tier,[p,idx]] of JSON.parse(readFileSync(mesh,'utf8')).entries()){
    const n=(tier?L.d:L.b).pushIndexedMesh(0,p.map(v=>v.slice(0,3)),p.map(v=>v.slice(3,6)),
      p.map(v=>[(248+v[6])/255,v[7]/255,v[8]/255]),idx);
    if(n*3!==idx.length)throw Error('Incomplete aquarium entrance');
  }
} finally {
  rmSync(folder,{recursive:true,force:true});
}

L.everyDevice=true;
L.fineMargin=345; // Original 420 m cutoff, including 74.75 m of approach.
const root=process.env.HERO_OUT||'public',file=(process.env.HERO_OUT?'':'models/heroes/')+id+'.glb';
const out=join(root,file);
const stats=await exportLeveled(L,id,{file,root,finish:aquariumFinish(L)});
stats.bytes=markHeritageGlb(id,out);
if(!process.env.HERO_OUT)registerEntrance();
console.log(JSON.stringify(stats));
