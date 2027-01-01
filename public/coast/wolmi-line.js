// Wolmi Sea Train, static guideway and elevated station shells. No vehicles or interactions.
// Alignment and pier provenance in wolmi-way.js. Heights are estimates above the local game terrain.
// Visual references: Incheon Transit Corporation /main/wst/facility.jsp, Incheon report 10773493,
// iTour 160_spot_82_01.jpg and OhmyNews IE002555861. Station lettering uses hand-drawn strokes.
import { model, at, lettering, hidden } from './steel.js';
import { way, piers } from './wolmi-way.js';

const ranges = [[[0, 42], [226, 281]], [[42, 109]], [[109, 162]], [[162, 226]]];
// The out-and-back section ends at Wolmi Park. Node 226 is the return face of 42.
// [stop, lateral positions of the columns, limits of the platform, track elevation above grade]
const stations = [
  [1, -13.4, 4.3, -21.7, 17.8, 13.5], [42, 0, 0, -23, 12.8, 10.5],
  [87, -13.8, 6.4, -19.6, 21, 7.8], [145, -17.3, 2.4, -19.4, 20.2, 8.4]
];
const platformRun = 22;
const lerp = (a, b, t) => a + (b - a) * t;
function frame(x, z, u, v) {
  const d = Math.hypot(u, v);
  return { x, z, u: u / d, v: v / d };
}
function layout(section, xz) {
  const nodes = way.map(([a, b]) => xz((a + 374700000) / 1e7, (b + 1266000000) / 1e7));
  const parts = ranges[section].map(([a, b]) => {
    const path = [];
    let s = 0;
    for (let i = a; i <= b; i++) {
      const [x, z] = nodes[i], [ax, az] = nodes[i - 1] || nodes[i], [bx, bz] = nodes[i + 1] || nodes[i];
      const pre = frame(x, z, i ? x - ax : bx - x, i ? z - az : bz - z);
      const next = frame(x, z, nodes[i + 1] ? bx - x : x - ax, nodes[i + 1] ? bz - z : z - az);
      // Same miter at a boundary even if the next section is still asleep.
      const d = 1 + pre.u * next.u + pre.v * next.v;
      const ux = (pre.u + next.u) / d, uz = (pre.v + next.v) / d;
      const length = Math.hypot(bx - x, bz - z), n = i < b ? Math.ceil(length / 38) : 1;
      for (let j = 0; j < n; j++) {
        const t = j / n;
        path.push({ i, node: j === 0, x: lerp(x, bx, t), z: lerp(z, bz, t), s: s + length * t,
          u: j ? next.u : ux, v: j ? next.v : uz });
      }
      s += length;
    }
    const knots = path.filter(p => p === path[0] || p === path.at(-1) ||
      p.node && stations.some(([i]) => i === p.i));
    const controls = [knots[0]];
    for (let k = 1; k < knots.length; k++) {
      for (const p of path) if (p.s - controls.at(-1).s > 40 && knots[k].s - p.s > platformRun) controls.push(p);
      controls.push(knots[k]);
    }
    return { path, controls };
  });
  const [a, b] = ranges[section][0];
  const feet = piers.filter(([i]) => i >= a && i < b).map(([i, t, w, other = 0]) => {
    const [x, z] = nodes[i], [u, v] = nodes[i + 1];
    const base = frame(lerp(x, u, t), lerp(z, v, t), u - x, v - z);
    const origin = parts[0].path.find(p => p.i === i);
    return { base, pos: at(base, 0, w), w, other, s: origin.s + t * Math.hypot(u - x, v - z) };
  });
  // Assign the park building to the section starting there. Both spans
  // use the same grade. This keeps the two large terminals in separate meshes.
  const stops = stations.filter(([i]) => i >= a && i < b).map(([i, left, right, start, end]) => {
    const [x, z] = nodes[i], [u, v] = nodes[i - 1], [w, h] = nodes[i + 1];
    const base = frame(x, z, w - u, h - v), legs = [];
    // At Wolmi Park the platform sits inside the station itself.
    if (i !== 42) for (const s of [-17, -1, 16]) for (const n of [left, right]) {
      // The enclosed stair itself supports this corner. A separate column cuts across its doors.
      if (s === 16 && n === left && (i === 87 || i === 145)) continue;
      if (s === -17 && n === right && i === 1) continue;
      legs.push({ s, n, pos: at(base, s, n) });
    }
    const door = i === 42 ? at(base, 8, 1.24) : i === 1 ? at(base, -19.915, 5.91)
      : at(base, 16.58, i === 87 ? -13.47 : -16.85);
    return { i, base, left, right, start, end, legs, door };
  });
  const controls = parts[0].controls;
  for (const c of controls) c.pos = c.i === 226 ? nodes[42] : [c.x, c.z];
  return { parts, feet, stops, controls };
}

// Enumerates every call to height(), in order. Both tracks share the Wolmi Park elevation.
export function samples({ section, xz }) {
  const { controls, feet, stops } = layout(section, xz);
  return [...controls, ...feet, ...stops.flatMap(p => [...p.legs, { pos: p.door }])].map(p => p.pos);
}

function grade(plan, height) {
  const { controls, parts } = plan;
  for (const p of controls) p.ground = height(...p.pos);
  for (let j = 0; j < controls.length; ++j) {
    const p = controls[j], i = p.i === 226 ? 42 : p.i;
    const station = stations.find(([id]) => id === i && p.node);
    let lift = 10.5;
    for (const [id, , , , , h] of stations) {
      const stop = controls.find(q => q.i === id && q.node);
      if (stop && Math.abs(p.s - stop.s) < 150) lift = lerp(h, lift, Math.max(0, Math.abs(p.s - stop.s) - platformRun) / 128);
    }
    const ground = !j || !controls[j + 1] || station ? p.ground :
      (controls[j - 1].ground + p.ground * 2 + controls[j + 1].ground) / 4;
    p.platform = !!station;
    p.y = ground + (station ? station[5] : lift);
  }
  const end = controls.at(-1).s;
  function level(s) {
    const j = controls.findIndex(p => p.s > s);
    if (j < 0) return controls.at(-1).y;
    if (!j) return controls[0].y;
    const a = controls[j - 1], b = controls[j];
    // Hold the approach level through each platform, including the terminal buffer stops.
    const from = a.s + (a.platform ? platformRun : 0), to = b.s - (b.platform ? platformRun : 0);
    if (s <= from) return a.y;
    if (s >= to) return b.y;
    return lerp(a.y, b.y, (s - from) / (to - from));
  }
  for (const [k, { path }] of parts.entries())
    for (const p of path) p.y = level(k ? end * (1 - p.s / path.at(-1).s) : p.s);
  // A bearing must touch the straight girder between vertices, including at a grade transition.
  const axis = parts[0].path;
  return s => {
    const i = axis.findIndex(p => p.s >= s);
    if (i < 0) return axis.at(-1).y;
    if (!i) return axis[0].y;
    const a = axis[i - 1], b = axis[i];
    return lerp(a.y, b.y, (s - a.s) / (b.s - a.s));
  };
}

const steel = 0x468dc4, shadow = 0x25537d, zinc = 0xd9e1e3, rail = 0xa3b2bd;
const concrete = 0xe1d4ac, sand = 0xc3ae86, glass = 0x416279, trim = 0xe4e5df;
function span({ face, solid }, path, first, last, ends) {
  const a = path[first], b = path[last];
  const end = (p, w, h) => [p.x - w * p.v, p.y + h, p.z + w * p.u];
  let lane = 0;
  const strip = (l, low, r, high, color) => {
    ends[lane] = face(end(a, l, low), end(b, l, low), end(b, r, high), end(a, r, high), color, ends[lane]);
    ++lane;
  };
  // Box girder, bottom flange, two running strips and a single service walkway.
  strip(-.58, -1.35, .58, -1.35, shadow);
  strip(-.58, -.018, -.58, -1.35, steel);
  strip(.58, -1.35, .58, -.018, steel);
  strip(.68, -.018, -.68, -.018, shadow);
  // Flat steel bands and a second guard rail share this section's mesh.
  for (const n of [-.46, .46]) strip(n + .1, 0, n - .1, 0, zinc);
  strip(1.2, .18, 1.2, .225, rail);
  strip(1.21, -.31, .6, -.31, rail);
  strip(1.21, -.43, 1.21, -.31, zinc);
  strip(1.2, .56, 1.2, .63, rail);
  // Keep the original post count and the exact collision intervals.
  const p = end(a, 1.2, -.31), q = end(b, 1.2, -.31);
  for (let k = first; k < last; ++k) {
    const l = path[k], r = path[k + 1], n = Math.ceil((r.s - l.s) / 6);
    for (let j = 0; j < n; j++) {
      const t = first + 1 === last ? j / n : (lerp(l.s, r.s, j / n) - a.s) / (b.s - a.s);
      const x = lerp(p[0], q[0], t), y = lerp(p[1], q[1], t), z = lerp(p[2], q[2], t);
      const u = .07 * l.u, v = .07 * l.v;
      face([x, y, z], [x + u, y, z + v], [x + u, y + .93, z + v], [x, y + .93, z], rail);
    }
    solid([at(l, 0, -.68), at(r, 0, -.68), at(r, 0, 1.21), at(l, 0, 1.21)],
      Math.min(l.y, r.y) - 1.35, Math.max(l.y, r.y));
  }
}

// Join straight runs within 4 cm of the surveyed centreline. Preserve grade
// breaks and both platform limits even on flat terrain. The return track
// follows the same grade in reverse.
function guideway(m, { parts, controls }) {
  const knots = controls.flatMap(p => p.platform ? [p.s - platformRun, p.s, p.s + platformRun] : [p.s]);
  for (const [k, { path }] of parts.entries()) {
    const cuts = k ? knots.map(s => path.at(-1).s * (1 - s / controls.at(-1).s)) : knots;
    const ends = [];
    let first = 0;
    for (let i = 1; i < path.length; ++i) {
      const a = path[first], b = path[i + 1];
      if (b && !cuts.some(s => a.s < s && s < b.s)) {
        let straight = true;
        for (let j = first + 1; j <= i; ++j) {
          const p = path[j], t = (p.s - a.s) / (b.s - a.s);
          if (Math.hypot(p.x - lerp(a.x, b.x, t), p.z - lerp(a.z, b.z, t)) > .04) {
            straight = false;
            break;
          }
        }
        if (straight) continue;
      }
      span(m, path, first, i, ends);
      first = i;
    }
  }
}

function pier({ block }, { base, w, other }, ground, y) {
  const top = y - 1.33, h = top - .44, neck = h - 1.85;
  const left = Math.min(w - 1.08, other - .61), right = Math.max(w + 1.08, .61);
  block(base, -.46, .46, w - .42, w + .42, Math.min(neck - .4, ground - 1.2), neck, concrete, true, w - .42, w + .42, true);
  for (const side of [left + .36, right - .36])
    block(base, -.4, .4, w - .35, w + .35, neck - .05, h, concrete, false, side - .26, side + .26, true);
  block(base, -.59, .59, left, right, h, top, sand, true);
}

// Flat strokes on the station fascia, in the same mesh as its windows.
// Coordinates run left to right, top to bottom in a 10 by 10 square.
function stationName(text, point, face, ink) {
  const ring = (x,y,r) => Array.from({length:9},(_,i)=>[x+r*Math.cos(i*Math.PI/4),y+r*Math.sin(i*Math.PI/4)]).flat();
  const rieul = [1,6.45,8.7,6.45,8.7,8.15,1,8.15,1,9.9,8.9,9.9];
  const wo = [ring(3,1.66,1.64),[0,4.25,6,4.25],[2.9,4.25,2.9,5.8],[5.66,5.36,8.3,5.36],[8.3,0,8.3,5.83]];
  const strokes = {
    월:[...wo,rieul],
    미:[[0,1,5.7,1,5.7,8.8,0,8.8,0,1],[8.85,.1,8.85,9.9]],
    바:[[0,.9,0,8.6,4.69,8.6,4.69,.9],[0,4.53,4.69,4.53],[7.65,.1,7.65,10],[7.65,4.65,10,4.65]],
    다:[[4.85,1,0,1,0,8.3,5.18,8.3],[7.65,.1,7.65,10],[7.65,4.65,10,4.65]],
    공:[[1,.3,8.7,.3,8.7,3.2],[0,4.65,10,4.65],[4.3,2.2,4.3,4.65],ring(5,7.98,2.08)],
    원:[...wo,[1.45,7,1.45,9.75,8.82,9.75]],
    역:[ring(2.6,2.93,2.49),[6.1,1.54,8.86,1.54],[6.1,4,8.86,4],[8.86,0,8.86,5.9],[1.11,7.2,8.86,7.2,8.86,10]],
    문:[[1,0,9,0,9,3.75,1,3.75,1,0],[0,5.45,10,5.45],[5.25,5.45,5.25,8],[1.14,7,1.14,9.8,9.24,9.8]],
    화:[[1.85,.2,4.4,.2],[.2,2,5.88,2],ring(3.04,4.8,1.74),[3,6.55,3,8.6],[.05,8.6,6.12,8.6],[7.78,0,7.78,10],[7.78,4.6,10,4.6]],
    의:[ring(3.33,3.45,2.75),[0,8.45,6.83,8.45],[9,.1,9,9.9]],
    거:[[0,1.02,4.55,1.02,4.55,8.52],[6.25,4.48,9,4.48],[9,.1,9,9.9]],
    리:[[0,1,5.54,1,5.54,4.55,0,4.55,0,8.23,5.94,8.23],[9,.1,9,9.9]],
    박:[[0,.2,0,5.3,4.72,5.3,4.72,.2],[0,2.69,4.72,2.69],[7.8,0,7.8,5.7],[7.8,2.65,10,2.65],[.92,7.2,7.8,7.2,7.8,10]],
    물:[[1,0,9,0,9,2.8,1,2.8,1,0],[0,4.4,10,4.4],[5,4.4,5,6.44],rieul],
    관:[[0,.4,5.3,.4,5.3,4.32],[2.32,2.88,2.32,5.74],[0,5.74,5.89,5.74],[7.95,0,7.95,7.54],[7.95,3.22,10,3.22],[1.4,7.25,1.4,9.8,8.4,9.8]],
  };
  lettering(text, strokes, point, face, ink);
}

// Two tracks run through the top of Wolmi Park station. Follow the existing
// surveyed outline in the station frame, including the offset service wing.
// Estimate the cladding, glazed galleries and open roof trusses from the
// public Incheon photographs. All heights here are relative to the track.
function parkHall({ face, solid }, f, end, y, door) {
  const west = 12.8, east = -23, side = 2.95, walk = 1.24, inner = -14.15;
  const wing = [[east,inner], [west,inner], [37.16,-13.88], [37.42,-38.26],
    [4.28,-38.64], [4.33,-43.28], [-13.97,-43.5], [-25.47,-28.82],
    [-25.55,-21.32], [-22.36,-21.29]];
  const foot = [[east,walk], [west,walk], ...wing.slice(1), wing[0]];
  const body = (p,low,high) => solid(p.map(([u,v])=>at(f,u,v)),y+low,y+high);
  const fill = (a,b,l,r,low,high) => body([[a,l],[b,l],[b,r],[a,r]],low,high);
  body(foot,-16,-1.04);
  body(wing,-1.04,5.73);
  fill(east,west,inner,side,4.4,4.57);
  fill(east,west,-8.59,-2.28,-1.04,3.44);
  const wall = (a,b,low,high,col) => face(end(...a,low),end(...b,low),end(...b,high),end(...a,high),col);
  const flat = (a,b,l,r,h,col) => face(end(a,l,h),end(a,r,h),end(b,r,h),end(b,l,h),col);
  const brown = 0x86594a, faceBrick = 0xa46d57, plinth = 0x676569, edge = 0x384953;
  // The annex roof steps down to meet the side of the track hall.
  const rim = wing.map(p => end(...p,5.73));
  const roof = (a,b,c,d) => face(rim[a],rim[b],rim[c],rim[d],zinc);
  roof(1,7,9,0); roof(9,7,8,8);
  roof(1,2,3,4); roof(7,1,4,6); roof(6,4,5,5);
  for (let i=1;i<wing.length;i++) {
    const a=wing[i], b=wing[(i+1)%wing.length];
    const len=Math.hypot(a[0]-b[0],a[1]-b[1]);
    wall(a,b,-16,-9.75,plinth);
    wall(a,b,-9.75,-6.12,brown);
    wall(a,b,-6.12,-3.68,i===3?edge:glass);
    wall(a,b,-3.68,.28,faceBrick);
    wall(a,b,.28,3.33,glass);
    wall(a,b,3.33,5.56,brown);
    wall(a,b,5.56,5.73,rail);
    // One projecting vertical mullion between bays. Keep the reveals clear of the sidewalk.
    const n=Math.ceil(len/3.55);
    const point=t=>[lerp(a[0],b[0],t)-(b[1]-a[1])*.074/len,lerp(a[1],b[1],t)+(b[0]-a[0])*.074/len];
    for(let j=1;j<n;j++)wall(point(j/n-.058/len),point(j/n+.058/len),-6.12,3.34,rail);
  }
  // Street side, three stories. The entrance windows step back between the piers.
  const sideBand=(a,b,h,k,col,d=0)=>wall([a,(h < -1.04 ? walk : side)+d],[b,(h < -1.04 ? walk : side)+d],h,k,col);
  sideBand(east,west,-16,-9.76,plinth);
  sideBand(east,west,-9.76,-6.12,glass);
  sideBand(east,west,-6.12,-5.25,brown);
  sideBand(east,west,-5.25,-2.17,0x53697b);
  sideBand(east,west,-2.17,-1.04,faceBrick);
  sideBand(east,west,-1.04,-.21,faceBrick);
  sideBand(east,west,-.21,3.56,glass);
  sideBand(east,west,3.56,4.44,brown);
  for (let j=0;j<=16;j++) {
    const u=lerp(east+.36,west-.36,j/16), w=j%4?.061:.35;
    sideBand(u-w,u+w,-9.87,-1.04,j%4?edge:faceBrick,.09);
    sideBand(u-w,u+w,-1.04,4.4,j%4?edge:faceBrick,.09);
  }
  for(const h of [-6.15,-2.24,3.5]) sideBand(east,west,h,h+.13,zinc,.12);
  // Leave a clear footpath under the overhang. Glass doors are scenery.
  sideBand(5.77,10.23,door-.54,-7.25,edge,.11);
  for(const a of [6.03,8.05]) sideBand(a,a+1.89,door,-7.81,0x5b8394,.14);
  sideBand(5.77,10.23,-7.72,-6.82,0x254769,.13);
  stationName('월미공원역',(a,b)=>end(8+a*.053,walk+.18,-7.26-b*.053),face,trim);
  wall([east,inner],[west,inner],-1.04,4.48,brown);
  for(const w of [-8.58,-2.29])wall([east,w],[west,w],-1.04,3.49,glass);
  flat(east,west,inner,side,-1.04,edge);
  flat(east,west,inner,side,4.42,0x4d5660);
  // Recessed track mouths at both ends and one shared gable. ±s face opposite directions.
  for (const [u,d] of [[east,-1],[west,1]]) {
    const panel=(l,r,lo,hi,col,z=.0)=>wall([u+d*z,l],[u+d*z,r],lo,hi,col);
    panel(inner,walk,-16,-9.8,plinth);
    panel(inner,walk,-9.8,-5.88,0x375061);
    panel(inner,walk,-5.88,-4.97,faceBrick);
    panel(inner,walk,-4.97,-2.01,glass);
    panel(inner,walk,-2.01,-1.04,brown);
    for(let j=0;j<9;j++) {
      const w=lerp(inner+.33,walk-.33,j/8);
      panel(w-.072,w+.072,-10.2,-1.03,j%2?rail:faceBrick,.07);
    }
    for(const [l,r] of [[inner,-13.05],[-8.59,-2.28],[2.07,side]]) {
      fill(u-d*.28,u,l,r,-1.04,4.4);
      panel(l,r,-1.04,3.48,l===-8.59?glass:brown,.05);
      for(const w of [l,r-.26])panel(w,w+.26,-1.05,3.53,faceBrick,.14);
    }
    for(let w=-7.6;w< -2.4;w+=1.08)panel(w,w+.075,-.97,3.46,rail,.13);
    panel(inner,side,3.46,4.43,brown,.08);
    panel(inner,side,4.43,4.53,edge,.09);
    stationName('월미공원역',(a,b)=>end(u+d*.128,-5.58-d*a*.066,3.956-b*.066),face,trim);
    for (const w of [-10.86,0]) {
      for (const r of [-1.92,1.92])wall([u,w+r],[u-d*2.5,w+r],-.86,3.45,edge);
      panel(w-1.92,w+1.92,-.85,3.45,0x182934,-2.48);
    }
  }
  flat(east,west,inner,side,4.57,trim);
  for (let i=0;i<9;i++) {
    const u=lerp(east,west,i/8);
    for (const v of [side,inner]) {
      const a=end(u,v,4.59), b=end(u,-5.6,6.91);
      face(a,b,end(u+.16,-5.6,6.91),end(u+.16,v,4.59),edge);
      face(a,end(u,v,4.42),end(u,-5.6,6.74),b,edge);
    }
  }
  wall([east,-5.6],[west,-5.6],6.73,6.95,edge);
}

// Stair enclosures at the two open island stops, beyond the road edge.
// Keep the glass, doors and louvres together in the station mesh.
function stairCore(m, stop, end, y, threshold) {
  const museum = stop.i === 145;
  const [a,b,l,r] = museum ? [13.3,19.86,-19.65,-16.85] : [13.3,19.86,-16.62,-13.47];
  const bottom = Math.min(threshold-1.33,-7);
  const rim = museum ? 0x8e9899 : 0xba5d29, frame = 0x354549;
  m.block(stop.base,a,b,l,r,y+bottom,y-1.62,museum?trim:glass,true);
  const side=(u,v,z,h,k,color)=>m.face(end(u,z,h),end(v,z,h),end(v,z,k),end(u,z,k),color);
  for (const v of [r+.035,l-.035]) {
    for (let j=0;j<=4;j++) {
      const u=lerp(a+.12,b-.12,j/4);
      side(u-.094,u+.094,v,bottom,-1.77,j%4?rail:rim);
    }
    const off = v > r ? .03 : -.03;
    const sill = threshold + (v > r ? .11 : 0); // Raised pavement on the street side
    side(a+.88,b-.88,v+off,threshold-.46,threshold+2.53,frame);
    for(const u of [a+1.09,a+3.35]) side(u,u+2.12,v+off*2,sill,threshold+2.31,glass);
    side(a+.88,b-.88,v+off,threshold+2.53,threshold+2.91,rim);
    for(const h of [-3.56,-2.65])side(a,b,v+off,h,h+.115,frame);
  }
  for (const u of [a-.04,b+.04]) {
    for(const h of [-3.76,-3.29,-2.82])
      m.face(end(u,l+.3,h),end(u,r-.3,h),end(u,r-.3,h+.23),end(u,l+.3,h+.23),frame);
  }
  m.block(stop.base,a-.1,b+.1,l-.15,r+.1,y-1.91,y-1.63,rim);
}

// The street runs under the terminal. Use only the small L-shaped footprint's
// north wing at grade. A glazed upper bay connects it to the platform.
function seaEntrance(m, f, end, y, sill) {
  const a = -23.09, b = -16.74, l = 5.91, r = 13.73;
  const metal = 0x83a8b2, gold = 0xd4a65d, dark = 0x273942;
  const { face, block } = m;
  const front = (u, v, low, high, color, depth = .04) => face(
    end(u,l-depth,low),end(v,l-depth,low),end(v,l-depth,high),end(u,l-depth,high),color);
  const side = (u, v, w, low, high, color) => face(
    end(u,v,low),end(u,w,low),end(u,w,high),end(u,v,high),color);
  block(f, a, b, l, r, y+sill-1.22, y+6.64, glass, true);
  // Link above the pavement. The frame replaces the column in front of the doors.
  block(f, a+.35, b-.35, 4.21, l+.05, y-1.89, y+5.41, metal, true);
  for (const h of [sill+3.53, -5.89, -1.87, 1.98, 6.17]) {
    if (h < -2 || h > 6) front(a,b,h,h+.47,dark);
    for (const u of [a-.04,b+.04]) side(u,l,r,h,h+.47,h===6.17?gold:metal);
    face(end(a,r+.04,h),end(b,r+.04,h),end(b,r+.04,h+.47),end(a,r+.04,h+.47),metal);
  }
  for (const u of [a+.13,b-.25]) {
    front(u,u+.12,sill-.24,6.52,trim,.09);
    side(u < a+1 ? a-.07 : b+.07,l+3.46,l+3.59,sill-.21,6.39,trim);
  }
  front(a+.46,b-.46,sill-.56,sill+3.62,gold,.14);
  front(a+.81,b-.81,sill-.35,sill+2.96,dark,.17);
  for (let i=0; i<4; i++) {
    const u = a+.92+i*1.15;
    front(u,u+1.05,sill,sill+2.73,metal,.21);
    front(u,u+1.05,sill+2.21,sill+2.28,dark,.242);
    front(u,u+1.05,sill+.95,sill+1.012,trim,.242);
    const handle = u + (i % 2 ? .15 : .85);
    front(handle,handle+.046,sill+.66,sill+1.35,dark,.256);
  }
  front(a+.85,b-.85,sill+3.02,sill+3.54,0x17539a,.21);
  stationName('월미바다역', (x,z) => end((a+b)/2-x*.041,l-.251,sill+3.28-z*.041), face, trim);
}

function station(m, stop, height, y) {
  const { face, block } = m;
  const { i, base: f, start: a, end: b, legs } = stop;
  const box = (...args) => block(f, ...args);
  const panel = (u, v, left, right, low, high, color, omit, open = false) =>
    block(f, u, v, left, right, low, high, color, false, left, right, open, omit);
  const end = (s, w, h) => [f.x + s * f.u - w * f.v, y + h, f.z + s * f.v + w * f.u];
  if (i === 42) return parkHall(m, f, end, y, height(...stop.door) + .27 - y);
  const l = stop.left - .54, r = stop.right + .54;
  const rim = i === 87 ? 0xe6914b : i === 1 ? 0xcca763 : 0x657d8c;
  const top = y + (i === 1 ? 5.2 : 4.1);
  // End bays completely inside the museum stair tower have no exposed faces.
  const back = b - 7.1, right = -5.74;
  const enclosed = (u, w) => i === 145 && u >= back && w <= right;
  // Leave the street open between the outer posts and the stair cores.
  for (const { pos, s, n } of legs)
    box(s - .53, s + .53, n - .45, n + .45, Math.min(height(...pos) - .7, y - 2.4), y - 1.86, concrete, true, n - .45, n + .45, true);
  if (i === 1) seaEntrance(m, f, end, y, height(...stop.door) + .27 - y);
  else stairCore(m, stop, end, y, height(...stop.door) + .16 - y);
  box(a, b, l, r, y - 1.9, y - .18, trim, true);
  box(a - .28, b + .28, l - .22, r + .22, top, top + .38, trim, true);
  for (const w of [l + .25, r - .25]) {
    // Sill and lintel meet the slabs and end columns. The fascia's inner side
    // is buried in the deck. The sea terminal's glazed link encloses two posts.
    const inside = w < 0 ? hidden.right : hidden.left;
    const link = i === 1 && w > 0;
    const ends = hidden.start | hidden.end;
    panel(a, b, w - .22, w + .22, y - .18, y + .84, rail, ends | hidden.bottom);
    panel(a, b, w - .31, w + .31, y - 1.76, y - 1.54, rim,
      inside | (link ? hidden.start : enclosed(b, w) ? hidden.end : 0));
    panel(a, b, w - .25, w + .25, top - .65, top, rim, ends | hidden.top);
    let prev = a;
    for (let j = 0; j <= 10; ++j) {
      const u = lerp(a, b, j / 10);
      if (!(link && j < 2) && !enclosed(u - .12, w + .3))
        panel(u - .12, u + .12, w - .3, w + .3, y - .17, top + .08, j % 5 ? trim : rim,
          j === 0 || j === 10 ? inside : 0, true);
      // Equal panes meet inside a post. Draw their continuous plane in one piece.
      if (!j || (j % 3 === 1 && j < 10)) continue;
      if (!enclosed(prev, w)) face(end(prev, w, .8), end(u, w, .8),
        end(u, w, top - y - .5), end(prev, w, top - y - .5), j % 3 ? glass : 0x52788c);
      prev = u;
    }
  }
  for (const u of [a, b]) {
    box(u - .3, u + .3, l, r, top - .8, top + .3, zinc);
    for (const w of [l + .45, r - .45]) if (!enclosed(u - .39, w + .42))
      box(u - .39, u + .39, w - .42, w + .42, y - 1.27, top + 1.34, rim);
    if (i === 1 && u === a)
      panel(u - .25, u + .25, l + .45, r - .45, y - .17, top - .75, glass,
        hidden.left | hidden.right | hidden.top);
    else {
      const edge = i === 1 ? -6.7 : -2.4;
      panel(u - .2, u + .2, l + .48, edge, y - .18, y + .52, zinc, hidden.left);
      // The sill and lintel close the ends. Internal bars lie entirely inside opaque panels.
      panel(u - .17, u + .17, l + .48, edge, y + .52, top - .79, glass, hidden.left, true);
      for (const t of [.3, .6, .9]) {
        const w = lerp(l + .5, edge, t);
        if (!enclosed(u - .27, w + .08))
          panel(u - .27, u + .27, w - .08, w + .08, y + .45, top - .78, trim, hidden.top);
      }
    }
  }
  const blue = 0x17539a;
  const caption = (name,u,d,w,h,sz,col) => stationName(name,(x,z)=>end(u,w-d*x*sz,h-z*sz),face,col);
  if (i === 1) {
    // The approach from Incheon station has gold trim and a blue enamel fascia.
    face(end(b+.34,l+1,.62),end(b+.34,r-11.84,.62),end(b+.34,r-11.84,1.95),end(b+.34,l+1,1.95),blue);
    caption('월미바다역',b+.395,1,(l+r-10.84)/2,1.3,.071,trim);
    for (const w of [l+1,r-1]) {
      box(b+.16,b+.62,w-.26,w+.26,y-1.68,top+1.25,rim);
      box(a+.7,b+.66,w-.24,w+.24,top+1.08,top+1.3,rim);
    }
    for (let j=0;j<4;j++) {
      const x=lerp(a+.75,b+.41,j/3);
      face(end(x,l+1,6.38),end(x+.19,l+1,6.38),end(x+.19,r-1,6.38),end(x,r-1,6.38),zinc);
    }
  } else if (i === 87) {
    // Raise the orange portal above the running strips. The aisle behind the
    // circular ribs remains open to the road on the ground floor.
    box(b+.31,b+.47,l+.5,-3.62,y+3.11,y+4.31,trim);
    caption('월미문화의거리역',b+.525,1,(l-3.12)/2,3.71,.079,blue);
  } else {
    // The Museum station stair tower is on the wooded, inland side.
    const front = b+.56, left = -19.7;
    box(back,front,left,right,y-1.76,y+8.12,trim,true);
    for (const side of [-1,1]) {
      const u=side===1?front:back;
      for (const w of [left+2.43,right-2.33]) {
        for(const h of [.2,4.48]) {
          face(end(u+side*.05,w-.61,h),end(u+side*.05,w+.61,h),
            end(u+side*.05,w+.61,h+1.86),end(u+side*.05,w-.61,h+1.86),glass);
        }
      }
      for(const h of [-1.19,2.5,3.85,6.83])
        face(end(u+side*.038,left,h),end(u+side*.038,right,h),
          end(u+side*.038,right,h+.064),end(u+side*.038,left,h+.064),rail);
    }
    // Tilted canopy and mustard-yellow coping.
    for (const [v,w,h,k] of [[left-.72,left,7.98,8.52],[left,right,8.52,8.13],[right,right+.45,8.13,7.16]]) {
      face(end(back-.3,v,h),end(front+.45,v,h),end(front+.45,w,k),end(back-.3,w,k),rail);
      face(end(front+.46,v,h),end(front+.46,w,k),end(front+.46,w,k-.19),end(front+.46,v,h-.19),0xd0933f);
    }
    box(b+.31,b+.39,right,r-.32,y+2.77,y+4.25,trim);
    caption('박물관역',b+.45,1,(right+r-.32)/2,3.5,.092,blue);
    const arc = (h,r) => end(b+.43, r*Math.cos(h)-.14, 1.2+r*Math.sin(h));
    for(let j=0;j<7;j++) {
      const h=Math.PI*j/14,k=Math.PI*(j+1)/14;
      face(arc(h,2.91),arc(h,3.18),arc(k,3.18),arc(k,2.91),rail);
    }
  }
  if (i === 87) {
    // Copper-coloured concentric fins around the western platform opening.
    for (let j = 0; j < 3; ++j) {
      const u = b + .38 + j * .46;
      const arc = (a, r) => end(u, Math.sin(a) * r, 1.18 + Math.cos(a) * r);
      for (let k = 0; k < 24; ++k) {
        const a = k * Math.PI / 12, c = (k + 1) * Math.PI / 12;
        face(arc(a, 3.24), arc(c, 3.24), arc(c, 3.55), arc(a, 3.55), j === 1 ? 0xad592c : rim);
      }
    }
    for (const w of [-3.32, 3.32]) box(b - .02, b + 1.38, w - .12, w + .12, y + .98, y + 1.36, rim);
    box(b - .28, b + .28, l + .46, r - .46, top + 1.34, top + 1.49, zinc);
    for (let j = 0; j < 9; ++j) {
      const w = lerp(l + 1, r - 1, j / 8);
      box(b - 4, b + .15, w - .05, w + .05, top + .45, top + 1.35, rail);
    }
  }
}

export function build({ THREE, section, x, z, xz, height }) {
  const plan = layout(section, xz), level = grade(plan, height), m = model(THREE, x, z);
  guideway(m, plan);
  for (const foot of plan.feet) pier(m, foot, height(...foot.pos), level(foot.s));
  for (const stop of plan.stops) station(m, stop, height, plan.controls.find(p => p.i === stop.i && p.node).y);
  return m.finish();
}
