// Three roof profiles are visible from the station. The oldest group
// has an open cage above a short lift core. The square uses blue fins.
// The two later towers end at a landing deck and a crossed screen.
import { walls, slab } from '../leveled-kit.mjs';
import { panel } from '../regional-highrises/windows.mjs';
import { frame, rectangle } from './plans.mjs';
const stone = 0xf1eee8, steel = 0xb8c2c7, shade = 0x39464e, slate = 0x29384b;

function cabinet(L, ring, low, high, colour) {
  slab(L.b, ring, high, colour);
  walls(ring, ({len,quad}) => quad(L.b, 0, len, low, high, 0, colour));
}

function grille(L, { key, top }, x, z) {
  const { b, d } = L;
  const park = key >= 400, sharp = key === 301;
  const steelwork = (u,v) => rectangle(x-u,z-v,x+u,z+v);
  const low = top - 10;
  cabinet(L, steelwork(4.32,3.1), low, top - 1.44, shade);
  const ring = steelwork(park ? 7.38 : 6.52, park ? 6.1 : 5.75);
  walls(ring, (e,i) => {
    const { len,bar,quad,p } = e;
    const end = park && i % 2 ? top - 2.1 : top;
    const n = Math.ceil(len / 2.1);
    const lit = key < 300 ? 'amber' : 'pearl';
    if (park || sharp) {
      L.screen(b, panel(e, 0, len, low, end - .62), 0, 62, 22, 22, 0xffffff);
      for (let j = 0; j < 15; j++) {
        const y = low + (end - low - 1) * j / 15;
        quad(d, .13, len - .13, y, y + .15, .19, slate);
      }
    } else {
      L.screen(b, panel(e, .33, len - .33, low, low + 5.64, -.42), 0, 62, 21, 21, 0xffffff);
      for (let j = 1; j < n; j++) {
        const k = j * len / n;
        const step = (j % 2 ? 1 : -1) * .94;
        d.pushQuad(0, p(k,low+5,.07), p(k+.16,low+5,.07),
          p(k+step+.16,top-.37,.07), p(k+step,top-.37,.07), steel);
      }
      quad(b, 0, len, low + 5.09, low + 5.37, .09, steel);
    }
    bar(b, 0, len, end - .65, end, -.26, .26, stone);
    L.light(b, panel(e, 0, len, end - .76, end - .52, .3), lit);
    for (let j = 0; j < n; j++) {
      const u = j * len / n;
      if (!j || j === Math.floor(n/2)) {
        bar(b, u, u + .38, low, end, -.18, .44, steel);
        L.light(d, panel(e, u + .1, u + .19, low + .23, end - .8, .48), lit);
      } else quad(d, u, u + .19, low, end, .27, stone);
    }
    if (i % 2 === 0) L.light(b, panel(e, .51, 1.16, end - .41, end, .48), 'red');
  });
  if (!sharp) {
    // The narrow service spine joins the two high rails over the lift
    // core. The daylight between the braces is visible from below.
    const reach = park ? 6.31 : 5.98;
    cabinet(L, rectangle(x-.44,z-reach,x+.44,z+reach), top-.58, top, steel);
    for (const offset of [-2.29,2.29]) {
      const a = rectangle(x+offset-.143,z-reach,x+offset+.143,z+reach);
      slab(d, a, top-.16, steel);
    }
  }
  if (park) {
    // The white uprights project above the two lower side rails.
    for (const k of [-1,1])
      cabinet(L, rectangle(x+k*7.52-.36,z-6.48,x+k*7.52+.36,z+6.48), low, top, stone);
  }
  if (sharp) {
    for (const arm of [rectangle(x-10.4,z-2.29,x+10.4,z+2.29), rectangle(x-2.2,z-12.7,x+2.2,z+12.7)]) {
      walls(arm, e => {
        const { quad,len } = e;
        quad(b, 0, len, low, top - .32, 0, 0x586a8a);
        L.light(b, panel(e, 0, len, top - .41, top - .09, .05), 'pearl');
      });
    }
    slab(b, rectangle(x-10.4,z-2.29,x+10.4,z+2.29), top-.09, slate);
    for (const sign of [-1,1]) for (let i = 0; i < 6; i++) {
      const q = 1.71 * i;
      const cell = rectangle(x-2.15, z+sign*q, x+2.15, z+sign*(q+1.47));
      slab(b, cell, top, 0x1c3f67);
    }
  }
}

function landing(L, top) {
  const { b, d } = L;
  const y = top - .81, white = 0xf1f1ef;
  cabinet(L, rectangle(-8.4,-6.73,8.47,7.4), top - 10, y, shade);
  const [x,z] = frame(0,.41);
  const ring = r => Array.from({length:36}, (_, i) => [x+r*Math.cos(i*Math.PI/18),z+r*Math.sin(i*Math.PI/18)]);
  const edge = ring(8.45);
  walls(edge, (e,i) => {
    e.quad(b, 0, e.len, y, top - .04, 0, white);
    if (i % 3 === 0) L.light(d, panel(e, .12, .44, y + .38, top, .08), 'green');
  });
  slab(b, edge, top - .04, 0x698682);
  slab(d, ring(7.47), top - .02, white, { holes: [ring(7.14)] });
  for (const a of [-2.57,1.49])
    slab(b, rectangle(a,-3.32,a+1.08,4.14), top, white);
  slab(b, rectangle(-1.49,-.12,1.49,.94), top, white);
}

export function cap(L, unit, plan, centre) {
  const { top, key } = unit;
  const roof = top - 10;
  slab(L.b, plan, roof, 0x7a8484);
  walls(plan, e => {
    const { len, quad } = e;
    quad(L.b, 0, len, roof - .38, roof + .84, .06, steel);
    quad(L.d, len, 0, roof, roof + .84, -.12, shade);
    if (len > 2.44)
      L.light(L.b, panel(e, .14, len - .14, roof + .32, roof + .56, .09), key < 300 ? 'lobby' : 'pearl');
  });
  if (key === 302) landing(L, top);
  else grille(L, unit, ...centre);
}
