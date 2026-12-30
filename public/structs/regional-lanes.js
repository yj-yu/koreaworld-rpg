// Vector ways are repeated in the buffers around neighbouring map tiles.
// Work in world metres and preserve the mapped order (including one-way roads).
// A segment on a grid line belongs to the cell on its positive side.
export function tileWays(maps, tx, tz, size) {
  const x0 = tx * size, z0 = tz * size, x1 = x0 + size, z1 = z0 + size;
  // A clipped endpoint ranges from 0 to 5000 decimetres on each axis,
  // inclusive. Two endpoints fit exactly in 52 bits. Keep the flag and
  // class outside the number, and round in world space before rebasing.
  const packed = size === 500 && Number.isSafeInteger(x0*10) && Number.isSafeInteger(z0*10);
  const groups = new Map(), ways = [];
  for (const map of maps) for (const road of map.r) {
    if (road.x1 < x0 || road.x0 >= x1 || road.z1 < z0 || road.z0 >= z1) continue;
    const { pts: p, c, w, fl } = road;
    let run, seen;
    for (let i = 2; i < p.length; i += 2) {
      const a = p[i-2], b = p[i-1], x = p[i], z = p[i+1];
      if (a === x && b === z) continue;
      if (Math.max(a,x) < x0 || Math.min(a,x) >= x1 ||
          Math.max(b,z) < z0 || Math.min(b,z) >= z1) {
        run = null;
        continue;
      }
      const dx = x-a, dz = z-b;
      let start = 0, end = 1;
      if (dx) {
        start = Math.max(start, ((dx > 0 ? x0 : x1)-a)/dx);
        end = Math.min(end, ((dx > 0 ? x1 : x0)-a)/dx);
      }
      if (dz) {
        start = Math.max(start, ((dz > 0 ? z0 : z1)-b)/dz);
        end = Math.min(end, ((dz > 0 ? z1 : z0)-b)/dz);
      }
      if (!(end > start)) { run = null; continue; }
      const ax = start ? a+start*dx : a, az = start ? b+start*dz : b;
      const bx = end < 1 ? a+end*dx : x, bz = end < 1 ? b+end*dz : z;
      // Endpoints, not the midpoint: two crossing streets often share that point.
      let key;
      if (packed) {
        const u = (Math.round(ax*10)-x0*10)*8192 + (Math.round(az*10)-z0*10);
        const v = (Math.round(bx*10)-x0*10)*8192 + (Math.round(bz*10)-z0*10);
        if (u === v) continue;
        key = Math.min(u,v)*67108864 + Math.max(u,v);
      } else {
        const u = Math.round(ax*10)+','+Math.round(az*10);
        const v = Math.round(bx*10)+','+Math.round(bz*10);
        if (u === v) continue;
        key = u < v ? u+';'+v : v+';'+u;
      }
      if (!seen) {
        const group = Number.isInteger(c) && c >= 0 && c < 256 &&
          Number.isInteger(fl) && fl >= 0 && fl < 256 ? c*256+fl : c+':'+fl;
        seen = groups.get(group);
        if (!seen) groups.set(group, seen = new Set());
      }
      if (seen.has(key)) { run = null; continue; }
      seen.add(key);
      if (!run || start || run.pts.at(-2) !== ax || run.pts.at(-1) !== az) {
        run = { c, w, flags: fl, pts: [ax, az], continuation: start > 0, length: 0 };
        ways.push(run);
      }
      run.pts.push(bx,bz);
      run.length += Math.hypot(bx-ax,bz-az);
      if (end < 1) { run.continuation = true; run = null; }
    }
  }
  return ways;
}

// Keep only measured approaches. Walking along a mapped lane until its centre
// reaches the kerb avoids an empty band at the edge of the main road. Do not
// extrapolate a dead end or continue along a parallel duplicate sidewalk.
export function uncoveredWays(way, near, out) {
  const { pts:p, c, w, flags } = way;
  const margin = w/2 + (c > 5 ? 4.5 : c < 4 ? 6 : 1.5);
  const limit = c < 4 ? 30 : 6;
  let run, lastX, lastZ, covered = false, length = 0;
  function append(x,z) {
    if (!run) run = [];
    else length += Math.hypot(x-run.at(-2),z-run.at(-1));
    run.push(x,z);
  }
  function finish() {
    if (!run) return;
    // A short piece cut from a through street can be the only link across
    // the seam. An isolated stub still has to pass the normal length check.
    const seam = way.continuation && (run[0] === p[0] && run[1] === p[1] ||
      run.at(-2) === p.at(-2) && run.at(-1) === p.at(-1));
    if (length >= limit || seam && length >= .1) out.push({ c,w,flags,pts:run });
    run = null;
    length = 0;
  }
  for (let i = 2; i < p.length; i += 2) {
    const ax = p[i-2], az = p[i-1], dx = p[i]-ax, dz = p[i+1]-az;
    const n = Math.ceil(Math.hypot(dx,dz)/3);
    for (let k = i === 2 ? 0 : 1; k <= n; k++) {
      const x = k === n ? p[i] : ax+dx*k/n, z = k === n ? p[i+1] : az+dz*k/n;
      if (near(x,z,margin,dx,dz)) {
        if (run) { append(x,z); finish(); }
        lastX = x; lastZ = z; covered = true;
      } else {
        if (!run) {
          if (covered) append(lastX,lastZ);
          if (!covered || k === n) append(x,z);
        } else if (k === n) append(x,z);
        covered = false;
      }
    }
  }
  finish();
}
