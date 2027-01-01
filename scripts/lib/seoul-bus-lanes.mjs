// Seoul OA-22396, metres relative to Seoul City Hall. Deltas continue across features.
export function decodeBusLanes(bytes) {
  if (!bytes?.length) throw new Error('Missing Seoul bus lane geometry');
  let offset = 0, x = 0, z = 0;
  function read() {
    let value = 0;
    for (let shift = 0; shift <= 28 && offset < bytes.length; shift += 7) {
      const b = bytes[offset++];
      value += (b & 127) * 2 ** shift;
      if (b < 128 && value <= 0xffffffff) return value;
    }
    throw new Error('Invalid bus lane integer at byte ' + offset);
  }
  const delta = v => v % 2 ? -(v + 1) / 2 : v / 2;
  const lines = [];
  while (offset < bytes.length) {
    const code = read(), n = read(), pts = [];
    // Bits above the median flag hold the style (0 unspecified or 1..4).
    if (code > 9 || n < 2 || 2 * n > bytes.length - offset) throw new Error('Invalid bus lane record at byte ' + offset);
    for (let i = 0; i < n; i++) {
      x += delta(read());
      z += delta(read());
      // Reject a damaged delta before using the bounds as grid indices.
      if (Math.abs(x) > 50000 || Math.abs(z) > 50000) throw new Error('Bus lane outside the Seoul area');
      pts.push(x, z);
    }
    lines.push({ code, pts });
  }
  return lines;
}

// Allow round-off from splitting a line exactly on the inclusive cutoff.
export function enoughLane(length, total, share, minimum = 0) {
  return total > 0 && length + 1e-9 >= minimum && length / total >= share - 1e-12;
}

// For a road parameterized by distance s, the nearest point on a lane lies
// either on its interior or at an endpoint. Intersect the road with the
// lane's parallel strip and both end discs, clipping to [0, length].
function overlap(ranges, lane, x, z, ux, uz, length, radius, travel) {
  const dot = ux * lane.vx + uz * lane.vz;
  if (Math.abs(dot) < 0.9 - 1e-12) return;
  const dx = x - lane.ax, dz = z - lane.az;
  const along = dx * lane.vx + dz * lane.vz;
  const across = dx * lane.vz - dz * lane.vx;
  const slope = ux * lane.vz - uz * lane.vx;
  const start = ranges.length;
  const a = -along / dot, b = (lane.length - along) / dot;
  let lo = Math.max(0, Math.min(a, b)), hi = Math.min(length, Math.max(a, b));
  if (Math.abs(slope) < 1e-12) {
    if (Math.abs(across) > radius + 1e-9) hi = 0;
  } else {
    const c = (-radius - across) / slope, d = (radius - across) / slope;
    lo = Math.max(lo, Math.min(c, d));
    hi = Math.min(hi, Math.max(c, d));
  }
  if (hi > lo) ranges.push([lo, hi]);
  for (let end = 0; end < 2; end++) {
    const px = end ? lane.bx - x : -dx, pz = end ? lane.bz - z : -dz;
    const center = px * ux + pz * uz;
    const half2 = radius * radius - (px * uz - pz * ux) ** 2;
    if (half2 <= 0) continue;
    const half = Math.sqrt(half2);
    lo = Math.max(0, center - half);
    hi = Math.min(length, center + half);
    if (hi > lo) ranges.push([lo, hi]);
  }

  // Direction refers to the road, never to the digitizing order of a stripe.
  // The nearest point moves monotonically along the stripe (including the
  // end discs), so its rightmost position is at an end of a covered interval.
  if (!travel) return;
  const rightmost = travel * dot * slope >= 0 ? 1 : 0;
  for (let i = start; i < ranges.length; i++) {
    const s = ranges[i][rightmost];
    const t = Math.max(0, Math.min(lane.length, along + s * dot));
    const right = travel * (uz * dx - ux * dz + slope * t);
    // Allow 2.5 m for two paths rounded to metres plus 1 m simplification.
    if (right >= -2.5 - 1e-9) return true;
  }
}

function covered(ranges) {
  if (!ranges.length) return 0;
  ranges.sort((a, b) => a[0] - b[0]);
  let end = 0, sum = 0;
  for (const [lo, hi] of ranges) {
    if (hi > end) sum += hi - Math.max(lo, end);
    end = Math.max(end, hi);
  }
  return sum;
}

// Build the OA-22396 index once per bake. Each lane can occur in multiple
// cells. Also merge overlapping paint of the same kind before summing metres.
export function busLaneCoverage(lines) {
  const cell = x => Math.floor(x / 40), key = (i, j) => i * 100003 + j;
  const grid = new Map();
  for (const { code, pts } of lines) {
    for (let k = 2; k < pts.length; k += 2) {
      const ax = pts[k - 2], az = pts[k - 1], bx = pts[k], bz = pts[k + 1];
      const length = Math.hypot(bx - ax, bz - az);
      if (!length) continue;
      const lane = { ax, az, bx, bz, length, vx: (bx - ax) / length, vz: (bz - az) / length, median: code & 1, seen: 0 };
      for (let i = cell(Math.min(ax, bx)); i <= cell(Math.max(ax, bx)); i++) {
        for (let j = cell(Math.min(az, bz)); j <= cell(Math.max(az, bz)); j++) {
          const id = key(i, j);
          if (!grid.has(id)) grid.set(id, []);
          grid.get(id).push(lane);
        }
      }
    }
  }
  let visit = 0;
  return function measure(points, radius, start = 0, travel = 0) {
    if (!Number.isFinite(radius) || radius < 0) throw new Error('Invalid bus lane matching radius');
    let total = 0, median = 0, curb = 0, keepCurb = !travel;
    const medianRanges = [], curbRanges = [];
    for (let k = start + 2; k + 1 < points.length; k += 2) {
      const ax = points[k - 2], az = points[k - 1], bx = points[k], bz = points[k + 1];
      const dx = bx - ax, dz = bz - az, length = Math.hypot(dx, dz);
      if (!Number.isFinite(length)) throw new Error('Invalid road segment');
      if (!length) continue;
      const ux = dx / length, uz = dz / length;
      total += length;
      visit++;
      medianRanges.length = curbRanges.length = 0;
      for (let i = cell(Math.min(ax, bx) - radius); i <= cell(Math.max(ax, bx) + radius); i++) {
        for (let j = cell(Math.min(az, bz) - radius); j <= cell(Math.max(az, bz) + radius); j++) {
          const local = grid.get(key(i, j));
          if (!local) continue;
          for (const lane of local) {
            if (lane.seen === visit) continue;
            lane.seen = visit;
            if (lane.median) overlap(medianRanges, lane, ax, az, ux, uz, length, radius, 0);
            else if (overlap(curbRanges, lane, ax, az, ux, uz, length, radius, keepCurb ? 0 : travel)) keepCurb = true;
          }
        }
      }
      median += covered(medianRanges);
      curb += covered(curbRanges);
    }
    // A map entry describes the whole road. Drop only unambiguous left-side
    // matches. Mixed evidence keeps the existing length and threshold.
    return { total, median, curb: keepCurb ? curb : 0 };
  };
}
