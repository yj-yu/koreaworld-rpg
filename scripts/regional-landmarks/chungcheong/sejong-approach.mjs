// Sejong Arts Center, local metres. +x points towards the park, +z
// towards the vehicle drop-off. Vertical offsets are above the live tile.
import { toWorld } from '../../lib/modern-kit.mjs';

export const id = 'arts-sejong-center', yaw = .5018;
const c = Math.cos(yaw), s = Math.sin(yaw);
const round = x => +x.toFixed(3);
const start = [-40.7, -38.8], end = [-46.4, 6];
const skew = (start[0] - end[0]) / (end[1] - start[1]);
const foot = z => start[0] - skew * (z - start[1]);
// The stair foot lies right beside world (25560,119780). Ground falls
// one centimetre per metre along world X. Model zero is 40 cm above
// this unchanged sample, which also anchors the relative terrain pad.
const anchor = [36.54351315, -37.23495, -.4];
const datum = .1 + .01 * anchor[0] + anchor[2];
export const floor = (x, z) => datum - .01 * (c * x + s * z);
export const plan = {
  start, end, skew, datum, c, s, pitch: .258, limit: 7.5,
  fly: [[-13.2, -13.3], [8.4, -5.5], [-6.1, 34.4], [-24.9, 27]],
  room: [[-25.3, -24], [-12.6, -22], [-19.4, 5], [-32.7, -1.8]],
  yard: [[-46.2, 6.6], [-49.6, 25], [-24, 26.5], [-22, 14]],
  apron: [[-49.8, -38.8], start, end, [-49.8, 6]],
  north: [[-40.7, -39.6], [50.2, -39.6], [50.2, -34.8], [-40.7, -34.8]],
  court: [[-23, -45.9], [25, -45.9], [25, -39.6], [-23, -39.6]],
  ramp: [[-23, -47.1], [25, -47.1], [25, -45.9], [-23, -45.9]],
  east: [[43.5, -34.8], [50.2, -34.8], [50.2, 35.2], [43.5, 35.2]],
  turn: [[50.2, -18], [52.3, -18], [52.3, 25.3], [50.2, 25.3]],
  south: [[22.5, 35.2], [50.2, 35.2], [50.2, 42.8], [22.5, 42.8]],
  // x, z, tangent seen from outside, level, span.
  entrances: [[8.8, -34.8, -1, 0, 0, 7.8], [43.5, -30.2, 0, -1, 0, 5.9],
    [43.5, -6.25, 0, -1, 1.8, 6.7], [36, 35.2, 1, 0, 0, 5.2]],
  // Backless seats on the west plaza, slatted benches facing the forecourt.
  benches: [[-47, -26.1, false], [-48.1, -11.45, false], [1.85, -35.37, true], [15.7, -35.37, true]],
  stair: { toe: 50.16, count: 12, depth: .38, rise: .15, rails: [-17, -12.75, .55, 12.35, 24.25] },
};

// Only triangles touched by the paved routes. The 10 m node at
// (25560,119780) is the original surface. Fall 10 cm per grid cell to
// the east, matching the direction of fall on both terrain sets.
function grades() {
  const nodes = [[25560, 119780, 0]];
  for (const [x, a, b] of [
    [-6, -2, 1], [-5, -2, 3], [-4, -4, 3], [-3, -4, 3], [-2, -5, -2], [-2, 0, 2],
    [-1, -5, -3], [0, -6, -4], [1, -6, -4], [2, -6, -4], [3, -7, -2], [3, 2, 2],
    [4, -6, 3], [5, -5, 3], [6, -3, 2], [7, -1, 1],
  ]) for (let z = a; z <= b; z++) {
    if (x !== 4 || z !== -4) nodes.push([25520 + 10 * x, 119820 + 10 * z, 4 - x]);
  }
  return [{ nodes }];
}

export function approaches(site) {
  if (site.hero.id !== id || site.meta.ry !== yaw || site.hero.lat !== 36.486579 || site.hero.lon !== 127.267259)
    throw Error('Check Sejong Arts Center position before grading');
  const {pitch, limit, fly, room, yard, stair} = plan;
  const {toe, count, depth, rise, rails} = stair;
  const a = rails[0] - .17, b = rails.at(-1) + .17;
  const ridge = z => [round(foot(z) + limit), round(z)];
  const box = (l, r, a, b) => [[l, a], [r, a], [r, b], [l, b]];
  const coll = [
    { pts: [[43.66, -34.96], [43.66, 35.36], [27, 35.36], ridge(4.6), ridge(-34.96)], h: 22.34, fall: [24, 96] },
    [-33.6,-27.55,-38.72,-34.8,3.39],
    { pts: fly, h: 31.28 }, { pts: room, h: 11.4 }, { pts: yard, h: 3.5 },
  ];
  for (const [x, z, dx, dz, h, span] of plan.entrances) {
    const w = span / 2, t = floor(x, z) + h;
    const body = (a,b,r) => {
      const p = box(-r,r,a,b).map(([u,v])=>[x + dx*u - dz*v, z + dz*u + dx*v]);
      const X=p.map(v=>v[0]), Z=p.map(v=>v[1]);
      return [Math.min(...X),Math.max(...X),Math.min(...Z),Math.max(...Z)].map(round);
    };
    coll.push([...body(-.06,.39,w),round(t+3.33)]);
    coll.push([...body(0,1.23,w+.23),round(t+3.39),yaw,round(t+3.12)]);
  }
  const plat = [];
  const add = (P, slope = [datum, 0, 0, -.01]) => plat.push({ pts: P.map(p => toWorld(...p, yaw).map(round)), slope });
  for (const key of ['apron', 'north', 'court', 'east', 'turn', 'south']) add(plan[key]);

  // A 1:12 bevel takes the ten-centimetre lip down to bare ground.
  const curb = plan.ramp[2][1];
  const bevel = .10/(curb-plan.ramp[0][1]);
  add(plan.ramp, [datum-bevel*curb, bevel*c, 0, bevel*s-.01]);

  // At the west plaza the stone surface rises as far as a cross-rail.
  // Only this first bay is open to pedestrians.
  const west = z => [round(foot(z)), round(z)];
  const along = (z, gap) => [round(foot(z) + gap), round(z)];
  const u = pitch * (c + skew * s) - .01, v = pitch * (-s + skew * c);
  const y = datum - pitch * (start[0] + skew * start[1]);
  add([start, ridge(start[1]), ridge(end[1]), end], [round(y), +v.toFixed(9), 0, +u.toFixed(9)]);
  coll.push({pts: [ridge(-38.8), along(-38.8, limit+.14), along(6, limit+.14), ridge(6)], h: 3.52});
  for (const z of [-38.66, 5.86]) coll.push({
    pts: [ridge(z-.06), ridge(z+.06), west(z+.06), west(z-.06)], h: 3.42, fall: [1.86, limit],
  });

  // Twelve individual treads match the Blender mesh. The paving falls
  // along world X. Keep that crossfall on the steps and the top landing.
  for (let k=0; k<=count; ++k) {
    const hi = toe-k*depth, lo = k===count ? 43.5 : hi-depth;
    add(box(lo, hi, a, b), [round(datum+rise*Math.min(count,k+1)), 0, 0, -.01]);
  }
  for (const z of rails) coll.push({
    pts: [[45.6,z-.055],[45.6,z+.055],[toe,z+.055],[toe,z-.055]].map(p=>p.map(round)),
    h: round(floor(45.6,z)+1.8+1.02), fall: [1.8, round(toe-45.6)],
  });
  for (const z of [rails[0], rails.at(-1)]) coll.push([43.5,45.6,round(z-.053),round(z+.053),round(floor(44.5,z)+2.85)]);
  // The underside comes within a few metres of eye level at the low
  // end of the fan. Keep the walk clear below it as the camera tilts up.
  for(let i=0; i<5; ++i) {
    const l=-27.55+4.5*i, r=l+4.5;
    const underside=floor(l,-38.8)+(l-start[0])*pitch-.91;
    coll.push([round(l),round(r),-38.77,-34.92,round(underside+2.23),yaw,round(underside)]);
  }
  for (const [x,z,back] of plan.benches) {
    const [w,d,h] = back ? [1.37,.31,.9] : [.31,1.37,.48];
    coll.push([x-w,x+w,z-d,z+d,floor(x,z)+h].map(round));
  }
  site.meta = {...site.meta, coll, viewColl: coll.map((_,i)=>i), plat, walkSlope: true, groundOffset: anchor};
  site.pads = grades();
  return site;
}
