// Passenger side of the fixed deck. Work across the entrance (x) and out towards
// the E-key landing (z). Keep the whole apron inside the existing collision ring.
// The inlaid slabs, gate dimensions and queue arrows are illustrative.
import { BULB } from './parts.js';
const sides = [-1,1], cream = 0xffe7bf, gold = 0xffbf35, steel = 0xc5ced4, slate = 0x34394c;

// A side view of the Tornado queue shows red rails with yellow edging.
// https://japanryan.blogspot.com/2014/07/gyeongju-world-amusement-park-gyeongju.html
// The Seoul Land approach uses low steel rails. https://travelwithkarla.com/2016/08/02/seoul-land/
export function boarding({ face, rod, box }, { kind, deck: [w,d], gate }) {
  const top = kind === 'top', tornado = kind === 'tornado';
  const edge = (top ? d : w) / 2, wide = (top ? w : d) / 2;
  const start = top ? gate[0] : gate[1], split = top ? 1.08 : 1.28, end = top ? 7.18 : wide - 2.47;
  const rail = top ? 0x31436b : tornado ? 0xc13767 : 0xac2633;
  const tile = top ? 0xcb896c : tornado ? 0xc16c8d : 0xc68052;
  const trim = top ? steel : gold, y = top ? .28 : .01;
  const turn = (x, h, z) => top ? [x,h,z] : [-z,h,x];
  const beam = (t, a, b, r = .05) => rod(t, turn(...a), turn(...b), r, 4);
  const block = (t, x, h, z, a, b, c) => box(t, ...turn(x,h,z), top ? a : c, b, top ? c : a);
  const floor = (t, x, z, width, depth, h) => {
    const p = (i,j) => turn(x + i*width/2, h, z + j*depth/2);
    face(t, p(-1,1), p(1,1), p(1,-1), p(-1,-1));
  };
  // An inset colour band on the concrete plinth continues past the queue.
  const band = (t, a, b) => face(t, turn(-wide,a,edge+.01), turn(wide,a,edge+.01), turn(wide,b,edge+.01), turn(-wide,b,edge+.01));
  band(slate, -.74, -.13);
  band(gold, -.13, -.04);
  const line = edge - .18, back = top ? 4.45 : edge - 1.32;
  const high = y + 1.08;
  for (const side of sides) {
    const x = start + side * split, far = end * side, mid = (far + x)/2, length = Math.abs(far - x);
    floor(tile, mid, (line + back)/2, length, line-back+.12, y+.02);
    floor(cream, mid, back+.09, length, .085, y+.04);
    floor(gold, mid, line-.08, length, .1, y+.04);
    // Separate the waiting lane from both the boarding steps and the sweep of the ride.
    const post = (u, v) => beam(rail, [u,y,v], [u,high,v], .074);
    post(x,back);
    for (const u of [(x+mid)/2, mid, (far+mid)/2, far]) { post(u,line); post(u,back); }
    beam(trim, [x,high,line], [far,high,line], .065);
    beam(rail, [x,y+.51,line], [far,y+.51,line]);
    beam(trim, [x,high,back], [far,high,back], .064);
    beam(rail, [x,y+.52,back], [far,y+.52,back]);
    if (top) {
      beam(rail, [x,y+.15,line], [far,y+.15,line]);
      const n = 4 * Math.ceil(length / .88);
      for (let j = 1; j < n; j++) {
        if (!(j % (n / 4))) continue;
        const u = x + j * (far - x) / n;
        beam(steel, [u,y+.15,line], [u,high,line], .026);
      }
    }
    // The incoming queue is on the left, the return lane on the right.
    for (let i = 1; i <= 4; i++) {
      const u = x + (far - x) * i / 5, v = (line+back)/2;
      const p = (a,b) => turn(u - a, y+.04, v - b);
      face(cream, p(.16,.24), p(.16,-.24), p(-.16,0));
    }
    // A fixed admission reader and a small cap light at each edge of the opening.
    block(rail, x, (y+1.18)/2, line, .29, y+1.18, .24);
    block(slate, x, y+1.04, line+.028, .32, .35, .23);
    const lens = (a,b) => turn(x+a, y+1.06+b, line+.18);
    face(BULB, lens(-.1,-.05), lens(.1,-.05), lens(.1,.05), lens(-.1,.05));
  }
  if (top) {
    // Wide steel loading apron with a recessed two-step entrance.
    block(0x80848d, 0, .14, 3.65, 15.1, .28, 2.92);
    for (const i of sides) {
      const x = start + split*i, v = 7.55*i;
      block(0x80848d, (x+v)/2, .14, 5.43, Math.abs(x-v), .28, .64);
      for (const h of [.38,1.05]) beam(rail, [i*7.82,h,-5.68], [0,h,-5.68]);
    }
    for (let i = -7; i <= 7; i++) {
      floor(slate, i, 3.31, .032, 2.13, .3);
      beam(steel, [i,0,-5.68], [i,1.05,-5.68]);
    }
    floor(gold, 0, 2.39, 14.8, .14, .31);
    for (let i = -20; i <= 20; i++) floor(slate, i*.35, 2.39, .16, .14, .33);
    block(0x646674, start, .07, 5.43, split*2, .14, .64);
    floor(gold, start, 5.69, split*2, .08, .15);
    floor(gold, start, 5.04, split*2, .08, .29);
  } else {
    // Seven treads meet the rising floor. Anchor the handrails to the bottom and top risers.
    const inner = 4.37, depth = (edge - inner)/7;
    for (let i = 0; i < 7; i++) {
      const z = edge - i*depth, h = (i+1)*.21;
      floor(i%2 ? slate : 0x606274, 0, z-depth/2, 2.32, depth, h);
      floor(trim, 0, z-.04, 2.32, .067, h+.01);
      face(slate, turn(-1.16,h-.21,z), turn(1.16,h-.21,z), turn(1.16,h,z), turn(-1.16,h,z));
      for (const j of sides) {
        const p = (a,b) => turn(1.16*j,b,z+a*j-depth/2);
        face(slate, p(depth/2,0), p(-depth/2,0), p(-depth/2,h), p(depth/2,h));
      }
    }
    for (const i of sides) {
      const x = i * split;
      beam(steel, [x,1.16,line], [x,2.48,inner], .065);
      beam(rail, [x,0,inner], [x,2.48,inner], .064);
    }
    // Ten contrasting wedges pick out the edge of the round retracting floor.
    for (const side of sides) for (let i = -2; i <= 2; i++) {
      const p = (a,r) => turn(side*r*Math.cos(a), .04, side*r*Math.sin(a));
      const a = i * .27;
      face(i % 2 ? slate : tile, p(a+.12,4.49), p(a+.07,7.1), p(a-.07,7.1), p(a-.12,4.49));
    }
    // Paint the ends of the sweep and close the rear railing.
    const far = .5 * d - .18;
    for (const i of sides) {
      const x = i*far;
      floor(tile, x-i*1.5, 0, 3, w-.18, .024);
      floor(trim, x-i*3.02, 0, .13, w-.18, .04);
      for (const z of [-edge+.16, 0, edge-.16]) beam(rail,[x,0,z],[x,1.13,z],.073);
      for (const h of [.47,1.13]) beam(trim,[x,h,-edge+.16],[x,h,edge-.16]);
    }
    for (let i = -3; i<=3; i++) beam(rail,[i*end/3,0,-line],[i*end/3,1.14,-line],.07);
    for (const h of [.47,1.14]) beam(trim,[-end,h,-line],[end,h,-line]);
  }
}
