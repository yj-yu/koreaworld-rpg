// Time is the smoothed CPU cost of both ambient tiers together, in ms.
// The outer ring should not refill while the inner ring is shedding load.
// Keep a dead band so neither population oscillates around the target.
const recover = .45;
const busy = .60;
const overload = .75;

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
