// The end heights in deck-ends.json constrain the joints. Away from the
// Han bridges, the highest reachable point is the intersection of two 5%
// grades (2h = a + b + .05L). An uncapped end must not inherit the opposite
// ground-level cap. Preserve the existing lower roads below the river decks.
export function deckCap([a,b], length, nearHan) {
  if (nearHan) return ((a ?? b ?? 99) + (b ?? a ?? 99)) / 2;
  return ((a ?? 99) + (b ?? 99) + .05 * length) / 2;
}

// The regional DEM is an estimate of the lower surface. On a slope the
// absolute grade filter can remove almost all the separation, especially
// after cutting a road into short spans. Bound the rise *above the local
// ground* by the distance to each fixed end. Do not change either joint.
export function supportSpan(P,y,height,base) {
  const n=P.length-1;
  if(n<2)return;
  const rise=i=>Math.max(0,y[i]-base-height(...P[i]));
  const a=rise(0),b=rise(n);
  const d=[0];
  for(let i=1;i<=n;i++)d.push(d[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));
  for(let i=1;i<n;i++) {
    const h=Math.min(a+.05*d[i],b+.05*(d[n]-d[i]));
    // Round into the estimated 5.2 m plateau over the last 24 m.
    const floor=h<=4.6?h:h>=5.8?5.2:5.2-(5.8-h)**2/2.4;
    y[i]=Math.max(y[i],height(...P[i])+base+floor);
  }
}

// Keep both joints intact. Approach the requested height from both ends before
// the worker rounds the grade changes on its uniform 3 m grid. A short segment
// whose two fixed endpoints require a steeper grade gets a straight transition.
export function easeGrade(y, d, ground, nearHan, bridges) {
  const n = y.length - 1;
  if (!nearHan) return easeRun(y,d,ground,0,n,false);
  // Keep the existing clearance and joint profiles through a Han crossing.
  // Only ease steep approaches outside the crossing, including a 35 m buffer
  // for the smoothing pass and a margin for side ramps.
  let steep = false;
  for (let i = 0, j = 1; i < n; i++) {
    while (j < n && d[j]-d[i] < 9) j++;
    const span = d[j]-d[i];
    if (span >= 8 && Math.abs(y[j]-y[i]) > .12*span) { steep = true; break; }
  }
  if (!steep) return;
  let a=n, b=0;
  for (const bridge of bridges) {
    for (let i=0; i<=n; i++) {
      const [x,z] = nearHan[i];
      if (x<bridge.x0 || x>bridge.x1b || z<bridge.z0 || z>bridge.z1b) continue;
      const dx=x-bridge.x1, dz=z-bridge.z1, s=dx*bridge.ux+dz*bridge.uz;
      if (s >= bridge.sA-25 && s <= bridge.sB+25 &&
          Math.abs(dx*bridge.nx+dz*bridge.nz-(bridge.off?.[Math.round(s)]||0)) < bridge.w/2+16) {
        a = Math.min(a,i);
        b = Math.max(b,i);
      }
    }
  }
  if (a>b) return easeRun(y,d,ground,0,n,true);
  const start=d[a], end=d[b];
  while (a>0 && start-d[a]<35) a--;
  while (b<n && d[b]-end<35) b++;
  easeRun(y,d,ground,0,a,true);
  easeRun(y,d,ground,b,n,true);
}

function easeRun(y,d,ground,a,b,protect) {
  const length = d[b]-d[a];
  if (a+1>=b || !length) return;
  const rate = Math.max(.078, Math.abs(y[b]-y[a])/length);
  if (protect && rate>=.1) return;
  for (let i=a+1; i<b; i++) {
    const rise=(d[i]-d[i-1])*rate, floor=Math.min(y[i],ground[i]+.115);
    y[i]=Math.max(floor,Math.min(y[i-1]+rise,y[b]+(d[b]-d[i])*rate,Math.max(y[i],y[i-1]-rise)));
  }
  for (let i=b-1;i>a;i--) {
    y[i]=Math.max(y[i],Math.min(y[i+1]-(d[i+1]-d[i])*rate,y[a]+(d[i]-d[a])*rate));
  }
}

// Sadang, NGII HD map via VWorld (2023-10-24). A3 A323AD591001/2, A2
// A223AD593727/29/31/34/36/38. Mean Z of the six through lanes at world
// x=120..600 m, every 20 m. The lower road in the game is ~24.4 m here,
// whereas A2 reads ~18.5 m. Tie the survey to the local terrain at both
// approaches and the measured 8.9 m deck-to-road gap at the crossing.
// The affine datum correction and tie-ins outside A3 are estimates.
const survey = [
  23.64,24.10,24.63,25.24,25.87,26.39,27,27.46,27.73,27.79,27.60,27.26,26.74,
  26.15,25.58,24.96,24.40,23.83,23.24,22.70,22.41,22.19,22.28,22.56,23.03
];
const profile = [
  27.87,27.70,27.54,27.44,
  ...survey.map((z,i) => z + 2.5 + .0105*(120 + 20*i)),
  32.56,33.28,33.87,34.40,34.93,35.38,35.64,35.89
];
// Both endpoints identify a segment, including the pieces outside c_0_19.
// Do not match the north-south road below, or a ramp sharing only one end.
const sadang = [
  [-26,9978.5,12.6,9974.5], [12.6,9974.5,432.7,9999.8],
  [432.7,9999.8,526.2,10018.2], [526.2,10018.2,730.1,10082.9],
  [734.1,10068.8,526,10007.7], [526,10007.7,432.5,9989.4],
  [432.5,9989.4,-10.1,9962.4]
];
// Teal steel fascia in the 2018 street photo, approximate linear RGB.
// commons.wikimedia.org/wiki/File:Seoul-metro-Sadang-station-entrance-01-20181121-131842.jpg
const girder = [91,150,150].map(v => (v/255)**2.2);
export function sadangGrade(P, Y, road, terrain, offset) {
  const [x0,z0] = P[0], [x1,z1] = P.at(-1);
  if (z0 < 9960 || z0 > 10085 || x0 < -27 || x0 > 735 ||
      !sadang.some(([a,b,c,d]) => Math.abs(a-x0)<.05 && Math.abs(b-z0)<.05 &&
        Math.abs(c-x1)<.05 && Math.abs(d-z1)<.05)) return false;
  road.g = girder;
  // Uniform cubic B-spline shared across both directions and chunk joins.
  for (let i = 0; i < P.length; i++) {
    const [x,z] = P[i], g = terrain(x,z) + offset;
    const w = Math.min(1, (x-65)/45, x>700 ? (Math.max(x0,x1)-x)/26 : 1);
    if (w <= 0) { Y[i] = g; continue; }
    const t = (x-40)/20, j = Math.floor(t), u = t-j, v = 1-u;
    const h = (v**3*profile[j-1] + (4-6*u*u+3*u**3)*profile[j] +
      (4-6*v*v+3*v**3)*profile[j+1] + u**3*profile[j+2])/6;
    Y[i] = g + w*w*(3-2*w)*Math.max(0,h-g);
  }
  return true;
}
