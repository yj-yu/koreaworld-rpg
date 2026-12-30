// Pohang station (opened April 2015), main building beside the tracks. Published: ground
// station, three floors in the map data, 18 m. The angular roof outline, its fold, the two roof
// lights and the enclosed footbridge over the tracks were read off an aerial view (viewed only).
// Estimated: roof heights, glazing, wall panels, canopy, doors, lettering, bridge legs.
import { GLOW, GLASS, lathe } from '../leveled-kit.mjs';
import { createLeveled } from './common.mjs';
import { reader, slab, walls, edge, ribbon, ringWall, grow, shade, noise, prism } from '../r7-a8/blocks.mjs';

import { forecourt } from './station-front.mjs';
import { hall, bridge, deck, Q } from './station-access.mjs';

const WHITE = 0xd6d4cc, PANEL = 0xc6c5be, ROOF = 0xcbc6ba, GLASSC = 0x47667a, FRAME = 0xbfc4c4, STONE = 0xb3aea2;
const p = reader(780, 80, -16, 6);
// North part and south part meet along a fold.
export const NORTH = [p(522, 130), p(396, 385), p(338, 508), p(140, 498), p(150, 455), p(262, 217)];
export const SOUTH = [p(338, 508), p(260, 690), p(95, 650), p(140, 498)];
const LIGHTS = [[p(275, 375), p(340, 365), p(280, 505), p(212, 498)], [p(305, 288), p(378, 266), p(350, 310), p(290, 334)]];
// Roof planes: low along the fold, rising to the north tip and to the south edge.
const fold = [NORTH[2], NORTH[3]], fl = Math.hypot(fold[1][0] - fold[0][0], fold[1][1] - fold[0][1]), fn = [(fold[1][1] - fold[0][1]) / fl, -(fold[1][0] - fold[0][0]) / fl];
const off = ([x, z]) => (x - fold[0][0]) * fn[0] + (z - fold[0][1]) * fn[1];
const S = Math.sign(off(NORTH[0])) || 1;
export const roofY = q => { const t = off(q) * S; return t > 0 ? 13.6 + t * .062 : 13.6 - t * .055; };

export function build() {
  const L = createLeveled({ flat: 'all', matte: { rough: .6, metal: .1 }, emissive: [1, .87, .64] }), { b, d } = L, FL = hall.floor, TH = 1.15;
  const lift = (ring, y, hex, up, holes = []) => { const t = { pushTri: (k, a, c, e, h) => b.pushTri(k, ...[a, c, e].map(q => [q[0], roofY([q[0], q[2]]) + y, q[2]]), h, [0, up ? 1 : -1, 0]) }; slab(t, ring, 0, hex, { down: !up, holes }); };
  const ALL = [...NORTH.slice(0, 3), ...SOUTH.slice(1, 3), ...NORTH.slice(3)];
  lift(NORTH, TH, ROOF, true, LIGHTS); lift(SOUTH, TH, shade(ROOF, .97), true); lift(NORTH, 0, 0xbebcb4, false); lift(SOUTH, 0, 0xbebcb4, false);
  walls(ALL, e => { const a = e.p(0, 0), c = e.p(e.len, 0), y = q => roofY([q[0], q[2]]); b.pushQuad(0, [a[0], y(a), a[2]], [a[0], y(a) + TH + .25, a[2]], [c[0], y(c) + TH + .25, c[2]], [c[0], y(c), c[2]], WHITE);
    // raised rim behind the edge
    const i0 = e.p(0, 0, -.5), i1 = e.p(e.len, 0, -.5); b.pushQuad(0, [a[0], y(a) + TH + .25, a[2]], [c[0], y(c) + TH + .25, c[2]], [i1[0], y(i1) + TH + .25, i1[2]], [i0[0], y(i0) + TH + .25, i0[2]], WHITE, [0, 1, 0]);
    const n = Math.round(e.len / 3); for (let k = 1; k < n; k++) { const s = e.len * k / n, q = e.p(s, 0, .02), t = y(q); ribbon(d, [[q[0], t, q[2]], [q[0], t + TH + .25, q[2]]], .04, 0x9c9c95, { across: [e.dx, 0, e.dz] }); } });
  // Roof lights: sunk glass with a kerb and bars, warm from below at night.
  for (const [k, R] of LIGHTS.entries()) {
    const G = p3 => [p3[0], roofY(p3) + TH - .35, p3[1]], n = k ? 5 : 11, m = (a, c, t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t];
    b.pushQuad(GLASS, ...R.map(G), 0x3f6d88, [0, 1, 0]);
    walls(R, e => { const a = e.p(0, 0), c = e.p(e.len, 0), y = q => roofY([q[0], q[2]]) + TH; b.pushQuad(0, [a[0], y(a) - .35, a[2]], [a[0], y(a) + .3, a[2]], [c[0], y(c) + .3, c[2]], [c[0], y(c) - .35, c[2]], WHITE); });
    for (let i = 1; i < n; i++) { const a = G(m(R[0], R[3], i / n)), c = G(m(R[1], R[2], i / n)); ribbon(b, [a, c].map(q => [q[0], q[1] + .05, q[2]]), .14, 0xa9b4b9, { across: [0, 0, 1] }); }
    for (let i = 1; i < 4; i++) { const a = G(m(R[0], R[1], i / 4)), c = G(m(R[3], R[2], i / 4)); ribbon(d, [a, c].map(q => [q[0], q[1] + .06, q[2]]), .1, 0xa9b4b9, { across: [1, 0, 0] }); }
  }
  // Standing seams of the roof, up close.
  for (const [R, holes] of [[NORTH, LIGHTS], [SOUTH, []]]) { const [a, c] = [R[R.length - 1], R[0]], dx = -fn[1], dz = fn[0], base = fold[0];
    const inside = (q, r) => { let h = 0; r.forEach((u, i) => { const v = r[(i + 1) % r.length]; if ((u[1] > q[1]) !== (v[1] > q[1]) && q[0] < (v[0] - u[0]) * (q[1] - u[1]) / (v[1] - u[1]) + u[0]) h ^= 1; }); return h; };
    for (let u = -70; u < 70; u += 2.4) { let start = null, last = null; for (let v = -40; v <= 85; v += 1) { const q = [base[0] + dx * u + fn[0] * S * v, base[1] + dz * u + fn[1] * S * v], on = inside(q, R) && !holes.some(h => inside(q, h)) ; if (on) { start ??= q; last = q; } else if (start) { if (start !== last) ribbon(d, [start, last].map(g => [g[0], roofY(g) + TH + .03, g[1]]), .07, 0xaaa69c, { across: [dx, 0, dz] }); start = null; } } } }

  // Body: set back under the roof on the town side, close to the edge on the track side.
  const inner = grow(ALL, -2.2), Y = q => roofY([q[0], q[2]]) + .02;
  ringWall(b, grow(inner, .35), -9, FL, STONE); slab(b, grow(inner, .35), FL, 0xb7b2a7);
  walls(inner, (e, i) => {
    if (i === 6) return;
    const glass = i === 5 || i === 7 || i === 4, n = Math.max(1, Math.round(e.len / (glass ? 3.4 : 6))), w = e.len / n, track = i < 2;
    for (let k = 0; k < n; k++) {
      const s0 = k * w, s1 = s0 + w, a = e.p(s0, 0), c = e.p(s1, 0), ya = Y(a), yc = Y(c);
      if (glass) {
        e.quad(d, s0, s1, -.62, -.50, .12, FRAME);
        e.quad(d, s0, s1, -2.78, -2.66, .12, FRAME);
        const lv = [FL, 4.7, 9.1]; lv.forEach((y, j) => { const t0 = j < 2 ? lv[j + 1] : ya, t1 = j < 2 ? lv[j + 1] : yc, on = noise(k, j, i) < (j ? .1 : .4);
          b.pushQuad(on ? GLOW : GLASS, [a[0], y, a[2]], [a[0], t0, a[2]], [c[0], t1, c[2]], [c[0], y, c[2]], on ? 0x5f7a88 : GLASSC);
          if (j) e.quad(b, s0, s1, y - .16, y + .16, .14, FRAME); if (j < 2) e.quad(d, s0, s1, y + 2.1, y + 2.17, .06, FRAME); });
        const t = .11; b.pushQuad(0, e.p(s0 - t, FL, .4), e.p(s0 - t, ya, .4), e.p(s0 + t, ya, .4), e.p(s0 + t, FL, .4), WHITE); for (const u of [-t, t]) b.pushQuad(0, e.p(s0 + u, FL, 0), e.p(s0 + u, ya, 0), e.p(s0 + u, ya, .4), e.p(s0 + u, FL, .4), shade(WHITE, .9), [e.dx * Math.sign(u), 0, e.dz * Math.sign(u)]);
        e.quad(d, (s0 + s1) / 2 - .03, (s0 + s1) / 2 + .03, FL, Math.min(ya, yc), .05, FRAME);
      } else {
        b.pushQuad(0, [a[0], FL, a[2]], [a[0], ya, a[2]], [c[0], yc, c[2]], [c[0], FL, c[2]], shade(PANEL, .96 + noise(k, i) * .06));
        e.quad(b, s0, s1, FL, FL + .6, .03, shade(PANEL, .7));
        for (const y of [1.6, 5.9, 10]) { if (y > 9 && !track) continue; const on = noise(k, y, i) < .16; e.quad(b, s0 + .5, s1 - .5, y, y + 2.3, .04, on ? 0x5f7a88 : 0x435b69, on ? GLOW : GLASS); e.bar(b, s0 + .4, s1 - .4, y - .14, y, 0, .16, shade(PANEL, .86)); for (const t of [.33, .67]) e.quad(d, s0 + .5 + (w - 1) * t - .035, s0 + .5 + (w - 1) * t + .035, y, y + 2.3, .07, FRAME); e.bar(d, s0 + .4, s1 - .4, y + 2.3, y + 2.4, 0, .1, FRAME); }
        ribbon(d, [e.p(s0, FL, .02), e.p(s0, ya, .02)], .04, 0x969790, { across: [e.dx, 0, e.dz] }); for (const y of [4.8, 9]) ribbon(d, [e.p(s0, y, .02), e.p(s1, y, .02)], .04, 0x969790);
      }
    }
  });
  // Accessible forecourt and folded metal arch. Keep the upper roof and
  // skylight survey, replacing only the town face and old canopy.
  const F=edge(inner[6],inner[7]);
  forecourt(L,inner,F,Y);

  // Raise the enclosed passage along the game embankment. The end pair
  // stands on the first platform centre, not in the gap between rails.
  const {start,length:l}=bridge,W=5.4;
  const br=[Q(start,-W),Q(l,-W),Q(l,W),Q(start,W)];
  const point=(u,v,h)=>{
    const [x,z]=Q(u,v);
    return [x,deck(u)+h,z];
  };
  const strip=(builder,a,c,v,y,w,h,colour)=>
    builder.pushQuad(0,point(a,v,y),point(c,v,y),point(c,w,h),point(a,w,h),colour);
  for(const [a,c] of [[start,48],[48,l]]) {
    strip(b,a,c,-W,0,W,0,0x81888a);
    strip(b,a,c,W+.18,3.2,-W-.18,3.2,WHITE);
    for(const side of [-1,1]) {
      const v=W*side,top=(W+.18)*side;
      strip(b,a,c,v,0,v,.77,PANEL);
      strip(b,a,c,v,.77,v,2.86,0x48606f);
      strip(b,a,c,v,2.86,top,3.2,WHITE);
      for(const h of [.58,1.98,2.7])strip(d,a,c,v+.036*side,h,v+.036*side,h+.047,FRAME);
      for(const h of [0,2.85])strip(d,a,c,v+.038*side,h,v+.038*side,h+.087,WHITE);
      const n=Math.round((c-a)/2.16);
      for(let k=0;k<n;k++) {
        const t=a+k*(c-a)/n,w=v+.046*side;
        strip(b,t,t+.088,w,.74,w,2.86,FRAME);
        if(k%3===1)strip(d,t+.15,t+1.36,w,2.5,w,2.63,0xffedca);
      }
    }
  }
  for(const u of [start,l])b.pushQuad(0,point(u,-W,0),point(u,W,0),point(u,W,3.19),point(u,-W,3.19),PANEL);
  for(const u of bridge.posts) {
    const h=deck(u);
    for(const v of [-bridge.offset,bridge.offset]) {
      const [x,z]=Q(u,v);
      lathe(b,x,z,[[.46,-6],[.46,h-1.14],[.68,h-.70]],0xb8b8af,{sides:10});
    }
    prism(b,[Q(u-.66,-4.55),Q(u+.66,-4.55),Q(u+.66,4.55),Q(u-.66,4.55)],h-.82,h+.12,0xb1b4af,{under:true});
  }
  L.info={inner,bridge:br,top:Math.max(deck(l)+3.2,Math.max(...ALL.map(roofY))+TH+.25)};
  return L;
}
