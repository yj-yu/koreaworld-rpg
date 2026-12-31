// A radar return from a roof or a steep bank can put a short hump in a
// ground road. Fit along the actual line, including bends. Never infer an
// absolute lane height from the HD survey (its vertical datum is unknown).
const { min, max, abs, floor, ceil, hypot } = Math;

// Regional terrain has a 10 m grid and two halo rows. Work on the four
// owner slots only. Neighbour slots depend on the water/greenery pass.
export function easeRoadGrades(n, x0, z0, slots, h, cover, missing, built, mouths) {
  let sums, weights, blocked;
  const edge = n - 5;
  function protect(x, z, radius) {
    blocked ??= new Uint8Array(n * n);
    for (let j = max(0, ceil(z-radius)); j <= min(n-1, z+radius); j++)
      for (let i = max(0, ceil(x-radius)); i <= min(n-1, x+radius); i++)
        if ((i-x)**2 + (j-z)**2 <= radius*radius) blocked[j*n+i] = 1;
  }
  if (mouths) for (const t of mouths) for (const [x,z] of [t.P[0], t.P.at(-1)])
    protect((x-x0)/10, (z-z0)/10, 10 + t.w/20);

  // A separate level, a ramp or a tunnel must not supply ground samples.
  // Also leave the tie-ins alone where open roads meet a structure.
  for (let s = 0; s < 4; s++) if (slots[s]) for (const r of slots[s]) {
    const p = r.pts;
    if (r.flags & 193) {
      for (const k of [0, p.length-2]) protect((p[k]-x0)/10, (p[k+1]-z0)/10, 3+r.w/20);
      continue;
    }
    if (r.c > 5 || p.length < 4) continue;
    // Equally spaced stations, including both ends so reversing a road
    // gives the same estimate.
    let length = 0;
    for (let k = 2; k < p.length; k += 2) length += hypot(p[k]-p[k-2], p[k+1]-p[k-1]);
    if (length < 40) continue;
    const count = Math.round(length / 10), step = length / count;
    let k = 2, start = 0, len = hypot(p[2]-p[0], p[3]-p[1]);
    const xs = [], zs = [], ys = [];
    for (let a = 0; a <= count; a++) {
      const d = a * step;
      while (k+2 < p.length && start+len < d) {
        start += len; k += 2; len = hypot(p[k]-p[k-2], p[k+1]-p[k-1]);
      }
      const t = len ? min(1, (d-start)/len) : 0;
      const x = xs[a] = (p[k-2]+(p[k]-p[k-2])*t-x0)/10;
      const z = zs[a] = (p[k-1]+(p[k+1]-p[k-1])*t-z0)/10;
      const i = floor(x), j = floor(z), q = j*n+i;
      if (i<0 || j<0 || i>=n-1 || j>=n-1 || unsafe(q) || unsafe(q+1) || unsafe(q+n) || unsafe(q+n+1)) {
        ys[a] = NaN; continue;
      }
      const u = x-i, v = z-j;
      ys[a] = (1-v)*((1-u)*h[q]+u*h[q+1]) + v*((1-u)*h[q+n]+u*h[q+n+1]);
    }
    for (let a = 2; a <= count-2; a++) {
      const y = ys[a], left = ys[a-2], right = ys[a+2];
      if (!Number.isFinite(left+right+y+ys[a-1]+ys[a+1])) continue;
      // About 20 m either way. A sustained climb cancels out, even when
      // steep. Fade in at a 12% flank and a metre of local deviation.
      const steep = max(abs(y-left),abs(y-right))/(2*step);
      if (steep <= .12) continue;
      const error = (left+right)*.5-y;
      // A spike two stations away must not pull up a flat shoulder.
      if (abs(error) <= 1 || (ys[a-1]+ys[a+1]-2*y)*Math.sign(error) <= .2) continue;
      const change = max(-3,min(3,error*.65)) * min(1,(steep-.12)*10,abs(error)-1);
      sums ??= new Float32Array(n*n);
      weights ??= new Float32Array(n*n);
      const x = xs[a], z = zs[a], radius = 1.5 + min(1.5,r.w/20);
      for (let j = max(5,ceil(z-radius)); j < edge && j <= z+radius; j++)
        for (let i = max(5,ceil(x-radius)); i < edge && i <= x+radius; i++) {
          const w = 1-((i-x)**2+(j-z)**2)/(radius*radius);
          if (w <= 0) continue;
          const q = j*n+i;
          sums[q] += change*w*w;
          weights[q] += w*w;
        }
    }
  }
  // Accumulate before writing so intersections do not acquire successive
  // cuts. Leave the entire overlap with neighbouring tiles unchanged.
  if (!weights) return 0;
  // Reuse the two work planes for the original and proposed decimetres.
  for (let q = 0; q < weights.length; q++) {
    let dy = 0;
    if (weights[q] && !unsafe(q) && !built[q] && !blocked?.[q]) {
      const i = q%n, j = floor(q/n);
      dy = sums[q]/max(1,weights[q]) * min(1,(min(i,j,n-1-i,n-1-j)-4)/3);
    }
    weights[q] = Math.round(h[q]*10);
    sums[q] = abs(dy) < .05 ? weights[q] : Math.round(max(2.6,h[q]+dy)*10);
  }
  // Check every ground leg, including crossing roads and short records.
  // Undo a patch if it creates a >20% grade or worsens one already there.
  // Restoring a corner can affect the next leg. Bound the retries and
  // leave the original tile intact when the changes cannot be reconciled.
  for (let pass = 0; pass < 4; pass++) {
    let undone = false;
    for (let s = 0; s < 4; s++) if (slots[s]) for (const r of slots[s]) {
      if (r.flags & 193 || r.c > 5) continue;
      const p = r.pts;
      for (let k = 2; k < p.length; k += 2) {
        const x = p[k-2], z = p[k-1], dx = p[k]-x, dz = p[k+1]-z;
        const length = hypot(dx,dz), steps = ceil(length/10);
        let a = (x-x0)/10, b = (z-z0)/10;
        for (let m = 1; m <= steps; m++) {
          const c = (x+dx*m/steps-x0)/10, d = (z+dz*m/steps-z0)/10;
          if (min(a,b,c,d)>=0 && max(a,b,c,d)<n-1) {
            const rise = abs(level(sums,c,d)-level(sums,a,b));
            if (rise > 2*length/steps-1e-6 && rise > abs(level(weights,c,d)-level(weights,a,b))+1e-6) {
              undo(floor(a)+floor(b)*n); undo(floor(c)+floor(d)*n);
              undone = true;
            }
          }
          a = c; b = d;
        }
      }
    }
    if (!undone) {
      let changed = 0;
      for (let q = 0; q < sums.length; q++) if (weights[q] !== sums[q]) {
        h[q] = sums[q]*.1; changed++;
      }
      return changed;
    }
  }
  return 0;
  function undo(q) {
    sums[q] = weights[q]; sums[q+1] = weights[q+1];
    sums[q+n] = weights[q+n]; sums[q+n+1] = weights[q+n+1];
  }
  // Same triangles as the dry ground in chunk-base.js.
  function level(H,x,z) {
    const i = floor(x), j = floor(z), q = j*n+i, u = x-i, v = z-j;
    return u+v <= 1 ? H[q]+(H[q+1]-H[q])*u+(H[q+n]-H[q])*v
      : H[q+n+1]+(H[q+n]-H[q+n+1])*(1-u)+(H[q+1]-H[q+n+1])*(1-v);
  }
  function unsafe(q) { return missing[q] || cover[q] === 3 || h[q] <= 2.6; }
}
