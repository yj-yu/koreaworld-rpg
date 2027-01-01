import { preview, replay, served, issues } from './engine.js';

// This comparison holds orders constant, including intentional waits.
// The opposite branch is replayed from its own empty queue counters.
// It is not reoptimised and it never touches a saved draft.
export function compare(scene, commands) {
  const alternate = { ...scene, hold: !scene.hold };
  const actual = replay(scene, commands);
  const other = replay(alternate, commands);
  if (!actual || !other) return null;
  const differences = actual.trips.map((trip, i) => {
    const reference = other.trips[i];
    return {
      ready: trip.bus.ready - reference.bus.ready,
      terminal: trip.stops[3].time - reference.stops[3].time,
      boarded: trip.boarded - reference.boarded,
      crowd: trip.stops.filter(stop => stop.dwell).length -
        reference.stops.filter(stop => stop.dwell).length,
      queues: trip.stops.slice(0, 3).map((stop, j) => stop.left - reference.stops[j].left)
    };
  });
  return {
    actual, other, differences,
    alternateIssues: issues(alternate, other.state),
    delay: actual.state.delay - other.state.delay,
    totalWait: actual.state.totalWait - other.state.totalWait,
    boarded: served(actual.state) - served(other.state)
  };
}

// Reconstruct the visible passenger groups from the per-stop queue
// cursor. A group may be split across several buses.
export function groupsAt(scene, state, trip, stop) {
  if (stop < 0 || stop > 2 || !Number.isInteger(stop)) return [];
  const groups = [];
  let end = 0;
  const before = state.served[stop];
  const after = trip.next.served[stop];
  for (const [tick, count, to = 3] of scene.queues[stop]) {
    end += count;
    const remaining = Math.min(count, Math.max(0, end - before));
    if (!remaining) continue;
    const later = tick > trip.stops[stop].time;
    const boarded = remaining - Math.min(count, Math.max(0, end - after));
    groups.push({tick, to, remaining, boarded, later, left: later ? 0 : remaining - boarded});
  }
  return groups;
}

export function timeline(scene, state, key) {
  const trip = preview(scene, state, key);
  if (!trip) return null;
  return {
    ...trip, groups: scene.queues.map((_, stop) => groupsAt(scene, state, trip, stop))
  };
}

export function peakLoad(trip) {
  return Math.max(...trip.stops.map(stop => stop.riders));
}

export function gapIssue(scene, value) {
  if (value === null) return '';
  if (value < scene.gap[0]) return 'close';
  if (value > scene.gap[1]) return 'far';
  return '';
}

// Exact served-party totals for the review chart. Include boarded riders
// in the denominator only when the corresponding wait is known.
export function metrics(scene, state) {
  const riders = served(state);
  return {
    riders, remaining: scene.total - riders,
    meanWait: riders ? Math.round(30 * state.totalWait / riders) : null,
    peak: state.peakQueue, misses: state.leftBehind, delayedStops: state.crowded
  };
}
