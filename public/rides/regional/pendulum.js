// OSM contributors (ODbL), ways 693915541 and 1523983906, checked against Esri World Imagery.
// The park photos show a blue six-spoke inward-facing gondola on purple A-frames and
// an outward-facing red ring on striped yellow legs. Dimensions, timings and lights are estimates.
// https://www.gjw.co.kr/Contents/contents.php?cmsNo=DB0200/view/10 and /13, reviewed 2026-12-26.
import { swing, SWING, raised } from '../cycle.js';
import { turns, ramp, about, axisTurn, spin, add, mul, STILL } from '../everland/turns.js';
import { boarding } from './boarding.js';
import { BULB } from './parts.js';
import { chairs } from './seat-faces.js';

const { PI, sin, cos } = Math;
const tornadoAxle = 4.66; // half the span, estimated from the swing clearance
const X = [1, 0, 0], sides = [-1, 1], iron = 0x414250, silver = 0xd6d5da;
const violet = 0x943f9e, blue = 0x098ad6, gold = 0xffaf23, red = 0xbf233a, orange = 0xf7851a;

// Tornado, six sets of four seats facing each other. 230 degrees from side to side.
// Shorter pendulum than the island's Gyro Swing, with the same smooth rise and wind-down.
export const tornado = pendulum({
  kind: 'tornado', name: '경주월드 토네이도', at: [35.8368500, 129.2800913], yaw: -.919,
  gate: [-7.9, 0], deck: [11.2, 24.4], T: 74, groups: 6, row: 4, radius: 3.39, arm: 10.5,
  motion(t) {
    const { a, turn } = swing(t * SWING / this.T);
    return [a * 115 / 60, turn];
  },
});

// Klake, 30 seats looking out. Build up a swing, then three full revolutions,
// slowing at each inversion, before the decreasing swings back into the station.
export const klake = pendulum({
  kind: 'klake', name: '경주월드 크라크', at: [35.8380897, 129.2823901], yaw: -.008,
  gate: [-9.8, 0], deck: [15, 24], T: 88, groups: 30, row: 1, radius: 3.45, arm: 13.65,
  motion(t) {
    const u = turns(t - 24, 40, 3, 8);
    const rock = v => 1.58 * ramp(v, 14, 24, 6) * sin(v * PI / 4.4);
    return [rock(t) + u + .33 * sin(u) - rock(this.T - t), turns(t, this.T, 8, 12)];
  },
});

function pendulum(config) {
  const { kind, groups, row, radius, arm } = config, inward = row > 1;
  const disc = kind + '-disc', pivot = [0, arm + 2.36, 0];
  const seats = Array.from({ length: row * groups }, (_, i) => {
    const a = 2 * PI * Math.floor(i / row) / groups, offset = (i % row - (row - 1) / 2) * .665;
    return { part: disc, p: spin(about(a), [offset, 0, radius]), q: about(inward ? a + PI : a) };
  });
  return {
    ...config, seats, motor: 14,
    pose(s) {
      const [angle, turn] = this.motion(s.t), a = axisTurn(X, angle), q = mul(a, about(turn));
      const p = add(pivot, spin(a, [0, -arm, 0])), lift = raised(s);
      return {
        [kind + '-arm']: { p: pivot, q: a },
        [disc]: { p, q },
        [disc + '-bars']: { p: add(p, [0, .62 * lift, 0]), q },
        [kind + '-floor']: { p: [0, 1.48 * lift, 0], q: STILL },
      };
    },
    build(model) {
      supports(model, config, inward, pivot[1]);
      const { part, rod, face } = model;
      part(kind + '-arm');
      const axle = inward ? tornadoAxle : 3.3;
      rod(iron, [-axle,0,0], [axle,0,0], .4, 10);
      // Stripes are part of the shaft, without overlapping pipes.
      const p = (i, t) => [.64 * cos(i * PI / 6), -arm * t, .64 * sin(i * PI / 6)];
      // Close the two exposed ends of the rim either side of the horizontal axle.
      for (const i of [1,7]) {
        face(iron, p(i,0), p(i+3,0), p(i+2,0), p(i+1,0));
        face(iron, p(i,0), p(i+4,0), p(i+3,0));
      }
      const shaft = (u, v, colors) => {
        for (let i = 0; i < 12; i++) {
          face(colors[i % colors.length], p(i,u), p(i+1,u), p(i+1,v), p(i,v));
        }
      };
      if (inward) shaft(0, .85, [gold, silver, orange]);
      else {
        const stripe = [0xe73d43, red, red];
        shaft(0, .37, stripe); shaft(.37, .58, [orange, gold, gold]); shaft(.58, .85, stripe);
      }
      const collar = inward ? 1.98 : 1.23;
      rod(inward ? gold : red, [0, -arm+collar+1.45, 0], [0, -arm+collar, 0], 1.04, 12, 1.04, true);
      rod(silver, [0, -arm+collar, 0], [0, -arm+collar-.29, 0], .83, 12);
      part(disc);
      rod(inward ? blue : red, [0,inward ? 1.2 : .29,0], [0,inward ? 1.92 : 1.06,0], .85, 12, .85, true);
      for (let i = 0; i < 6; i++) {
        const q = about(i * PI / 3);
        const ray = (x, y, z) => spin(q, [x,y,z]);
        if (inward) tornadoSpoke(face, ray);
        else rod(gold, ray(0,.64,.52), ray(0,.89,3.12), .43, 4, .3);
      }
      if (!inward) klakeRing(face, groups);
      chairs(model, seats, disc, i => i < 5 ? iron : i < 10 ? inward ? blue : orange : gold,
        i => i >= 16 ? silver : inward ? 0xc22e65 : 0x2d2330);
    },
  };
}

function tornadoSpoke(face, ray) {
  // A box section gives the silver fins a flat bearing surface.
  const spoke = (x,y,z) => ray(.34*x,1.58+.25*y,z);
  for (const s of sides) {
    face(blue,spoke(-s,s,.52),spoke(-s,s,3.77),spoke(s,s,3.77),spoke(s,s,.52));
    face(blue,spoke(s,-s,.52),spoke(s,s,.52),spoke(s,s,3.77),spoke(s,-s,3.77));
  }
  face(blue, spoke(-1,-1,3.77), spoke(1,-1,3.77), spoke(1,1,3.77), spoke(-1,1,3.77));
  // One closed fascia with three paint bands in place of overlapping boxes.
  const edge = (x,y,d) => ray(x * 1.39,y,3.8 + d * .16);
  for (const s of sides) {
    const stripe = (t,y,h) => face(t,edge(-s,y,s),edge(s,y,s),edge(s,h,s),edge(-s,h,s));
    stripe(blue,.54,1.37); stripe(gold,1.37,1.57); stripe(silver,1.57,1.75);
    face(blue, edge(s,.54,s), edge(s,.54,-s), edge(s,1.75,-s), edge(s,1.75,s));
    const y = s > 0 ? 1.75 : .54;
    face(s > 0 ? silver : blue, edge(-1,y,s), edge(1,y,s), edge(1,y,-s), edge(-1,y,-s));
  }
  for (let j = 0; j < 5; j++) {
    const d = 1 + j * .52, tip = ray(0,1.95,d+.11);
    const left = ray(-.25,1.83,d), right = ray(.25,1.83,d), end = ray(0,1.83,d+.43);
    face(silver,left,end,tip); face(silver,end,right,tip); face(silver,right,left,tip);
    for (const side of sides) {
      const u = .355 * side, a = [ray(u,1.38,d), ray(u,1.78,d), ray(u,1.58,d+.43)];
      face(j % 2 ? silver : BULB, ...(side < 0 ? a.reverse() : a));
    }
  }
}

function klakeRing(face, groups) {
  // The seat ring is continuous. Join neighbouring facets without interior walls.
  const step = PI / groups, edge = 1/cos(step);
  const p = (j,r,y) => spin(about((2*j-1)*step),[0,y,r*edge]);
  for (let i = 0; i < groups; i++) {
    const a = (r,y) => p(i,r,y), b = (r,y) => p(i+1,r,y);
    const lo = .29, hi = .87, ri = 2.89, ro = 3.11;
    face(red,a(ro,lo),b(ro,lo),b(ro,hi),a(ro,hi));
    face(red,b(ri,lo),a(ri,lo),a(ri,hi),b(ri,hi));
    face(red,a(ro,hi),b(ro,hi),b(ri,hi),a(ri,hi));
    face(red,b(ro,lo),a(ro,lo),a(ri,lo),b(ri,lo));
  }
}

function girder(face, rod, p, i, j) {
  // The inward-facing gondola passes at +/-4.20 m. Keep both edges of the
  // purple box girders outside that envelope, with the original four footings.
  for (const s of sides) {
    const u = .34*s, v = .67*s;
    face(violet,p(0,-u,v),p(0,u,v),p(1,u,v),p(1,-u,v));
    face(violet,p(0,u,-v),p(1,u,-v),p(1,u,v),p(0,u,v));
  }
  for (const s of sides) {
    const u = i*.36, v = i*s;
    const start = s > 0 ? .12 : .62, end = s > 0 ? .62 : .12;
    face(s > 0 ? gold : silver,p(start,u,0),p(end,u,0),p(end,u,v*.27),p(start,u,v*.27));
  }
  // The access cage on the right of the entrance runs along the top flange.
  if (i < 0 && j > 0) {
    const rail = (a,b) => rod(violet,a,b,.035,3);
    for (const x of [-.31,.31]) rail(p(.12,x,1.62),p(.81,x,1.62));
    for (const t of [.12,.35,.58,.81]) {
      for (const x of [-.31,.31]) rail(p(t,x,.66),p(t,x,1.62));
      rail(p(t,-.31,1.62),p(t,.31,1.62));
    }
  }
}

function supports({ part, box, rod, face }, config, inward, h) {
  const { kind, deck: [w,d] } = config;
  const color = inward ? violet : red, x = w/2 - .78, z = d/2 - 1.42;
  part(kind);
  box(0x75737d, 0, -2.49, 0, w, 5, d);
  for (const i of sides) {
    const a = (inward ? tornadoAxle : 3.01) * i;
    for (const j of sides) {
      const b = i * x, c = j * z;
      // The two plinths meet the deck and each other. Only the sides and tops are exposed.
      const plinth = (t,u,v,low,top) => {
        const p = (x,y,z) => [b+x*u,y,c+z*v];
        for (const s of sides) {
          face(t,p(-s,low,s),p(s,low,s),p(s,top,s),p(-s,top,s));
          face(t,p(s,low,s),p(s,low,-s),p(s,top,-s),p(s,top,s));
        }
        face(t,p(-1,top,1),p(1,top,1),p(1,top,-1),p(-1,top,-1));
      };
      plinth(iron,.71,.815,0,.8);
      plinth(silver,.615,.685,.8,.91);
      const leg = (t,u=0,v=0) => [b + (a-b)*t + u, .87 + (h-.87)*t, c*(1-t) + v];
      if (inward) {
        girder(face, rod, leg, i, j);
      } else {
        rod(color, leg(0), leg(.42), .61, 8);
        rod(gold, leg(.42), leg(.92), .61, 8);
        rod(color, leg(.92), leg(1), .61, 8);
        // Follow an outward-facing facet of the octagonal leg, including its slope.
        const dx = b-a, dy = h-.87, run = Math.hypot(dx,c), length = Math.hypot(run,dy);
        const u = [i*z/run,0,-j*Math.abs(dx)/run], v = [dx*dy/run/length,run/length,c*dy/run/length];
        for (let k = 1; k <= 20; k++) {
          const p = (m,n) => {
            const t = .5-i*j*m*.17;
            return add(leg(k/22+n*.004), u.map((x,r) => .63*(x*(1-.293*t)-v[r]*.707*t)));
          };
          face(k % 4 ? BULB : gold, p(-1,-1),p(-1,1),p(1,1),p(1,-1));
        }
      }
    }
    const level = h - (inward ? 1.91 : 1.03);
    const width = inward ? 1.62 : 2.12;
    box(color,a,level,0,width,.18,4.36);
    rod(color,[a-i*.65,h,0], [a+i*(inward ? .32 : .68),h,0], .84, 8, .84, true);
    rod(iron,[a,h,0], [a,level,0], .38, 6);
    // Paint the grid under the maintenance platform, visible from the queue.
    for (const j of sides) for (let k = -3; k <= 3; k++) {
      const p = (u,v) => [a+width*(j*.235+u*.19),level-.11,k*.6+v*.24];
      face(inward ? 0x562558 : 0xffcf77,p(-1,-1),p(1,-1),p(1,1),p(-1,1));
    }
    if (i < 0) {
      const front = inward ? -5.31 : -4.43;
      rod(iron,[a,h+.14,0],[front+.07,h+.14,0],.24,6);
      marquee(face,h,inward,front);
      if (inward) {
        const p = (z,y) => [-5.24,level+y,z];
        for (const y of [.55,1.1]) rod(color,p(-2,y),p(2,y),.047,4);
        for (const z of [-2,0,2]) rod(color,p(z,0),p(z,1.1),.055,4);
      }
    }
  }
  boarding({ box, rod, face }, config);
  part(kind + '-floor');
  rod(0x555464, [0,-1.74,0], [0,.02,0], 4.34, 24, 4.34, 'end');
  rod(gold, [0,-.13,0], [0,-.04,0], 4.35, 24);
  for (let i = 0; i < 24; i++) {
    const q = about(i * PI / 12), p = (x, r) => spin(q, [x,.033,r]);
    face(i % 2 ? iron : silver, p(-.018,.72), p(-.018,4.29), p(.018,4.29), p(.018,.72));
  }
}

// Gate-facing marquees and maintenance platforms in the two park photos above.
// Use plain block letters. Dimensions, slope and bulb spacing are estimates.
function marquee(face, h, inward, offset) {
  const front = (u,v,d=0) => [offset-.2*v+d,h+.14+v,u];
  const rim = inward ? orange : gold, tint = inward ? 0xffcf74 : red;
  const border = [[-2.48,-.48],[-1.7,-.93],[0,-1.14],[1.7,-.93],[2.48,-.48],
    [2.48,.48],[1.7,.93],[0,1.14],[-1.7,.93],[-2.48,.48]];
  for (let i = 0; i < border.length; i++) {
    const p = (s=1,d=0) => front(border[i][0]*s,border[i][1]*s,d);
    const [u,v] = border[(i+1)%border.length], q = (s=1,d=0) => front(u*s,v*s,d);
    face(rim,p(),q(),q(.91),p(.91));
    face(tint,front(0,0),p(.91),q(.91));
    face(iron,p(),p(1,.13),q(1,.13),q());
    face(iron,front(0,0,.13),q(1,.13),p(1,.13));
  }
  for (const side of sides) for (let j = -6; j <= 6; j++) {
    const x = .31*j, y = side*(1.08-Math.abs(x)*.128-Math.max(0,Math.abs(x)-1.58)*.5);
    const p = (u,v) => front(x+u*.052,y+v*.052,-.025);
    face(BULB,p(-1,-1),p(1,-1),p(1,1),p(-1,1));
  }
  const word = inward ? 'TORNADO' : 'KLAKE';
  // Line segments in a four by six character cell.
  const strokes = {
    T:[[0,6,4,6],[2,6,2,0]], O:[[0,0,0,6],[0,6,4,6],[4,6,4,0],[4,0,0,0]],
    R:[[0,0,0,6],[0,6,4,6],[4,6,4,3],[4,3,0,3],[2,3,4,0]],
    N:[[0,0,0,6],[0,6,4,0],[4,0,4,6]], A:[[0,0,2,6],[2,6,4,0],[1,2,3,2]],
    D:[[0,0,0,6],[0,6,3,6],[3,6,4,5],[4,5,4,1],[4,1,3,0],[3,0,0,0]],
    K:[[0,0,0,6],[0,3,4,6],[0,3,4,0]], L:[[0,6,0,0],[0,0,4,0]],
    E:[[0,0,0,6],[0,6,4,6],[0,3,3,3],[0,0,4,0]],
  };
  const step = 4.36/word.length;
  for (let j = 0; j < word.length; j++) for (const [x,y,u,v] of strokes[word[j]]) {
    const length = Math.hypot(u-x,v-y), a = (u-x)/length, b = (v-y)/length;
    const p = (i,k) => front(step*(j+.5-word.length/2 + ((i<0?x:u)-2+.48*(a*i-b*k))/6),
      ((i<0?y:v)-3+.48*(b*i+a*k))*.14,-.03);
    face(inward ? 0x0967bb : BULB,p(-1,-1),p(1,-1),p(1,1),p(-1,1));
  }
}
