// Time is the smoothed CPU cost of both ambient tiers together, in ms.
// The outer ring should not refill while the inner ring is shedding load.
// Keep a dead band so neither population oscillates around the target.
const recover = .45;
const busy = .60;
const overload = .75;

// Keep a distant walker within 0.28 s of a fresh path
// sample. A slow frame restores the ordinary stepping schedule.
export function outsideStride(previous, dt, ms) {
  if (!(ms > (previous ? recover : busy)) || !(dt > 0 && dt <= .28 / 4)) return 0;
  return dt <= .28 / 8 ? 8 : 4;
}

// The two depths where a two-metre figure projects to 22 or 15
// vertical pixels. Read the lens each frame so that zoom, a detached
// camera and a change in render resolution take effect immediately.
export function walkerProjection(E, camera, height) {
  const scale = camera?.isPerspectiveCamera ? height * Math.abs(camera.projectionMatrix.elements[5]) : 0;
  E.walkerView = scale > 0 ? camera.matrixWorldInverse.elements : null;
  E.smallDepth = scale / 22;
  E.tinyDepth = scale / 15;
}

export function fullWalkerLimit(limit, maximum, floor, ms) {
  // Drop faster on sustained overload. Candidate streets refresh every
  // two seconds, so a one-person correction can take several refreshes.
  if (ms > busy) return Math.min(maximum, Math.max(floor, limit - (ms > overload ? 5 : 2)));
  if (ms < recover) return Math.min(maximum, limit + 1);
  return limit;
}

export function outerWalkerLimit(limit, maximum, interval, ms) {
  if (interval > 24 || ms > busy)
    return Math.max(0, limit - (ms > overload ? 8 : 3));
  if (interval < 19 && ms < recover) return Math.min(maximum, limit + 1);
  return limit;
}
