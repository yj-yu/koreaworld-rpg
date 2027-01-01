import { stopUse, PICKUP_ONLY, DROP_OFF_ONLY } from '../../app-ext/regional-transit/planner-walk.js';
import { matchRoadLeg } from '../../app-ext/regional-transit/roads.js';

export function clock(minute) {
  if (!Number.isFinite(minute)) return '';
  const pad = n => String(n).padStart(2, '0');
  return (minute >= 1440 ? '+1 ' : '') + pad(Math.floor(minute / 60) % 24) + ':' + pad(minute % 60);
}

// Preserve original visit numbers for offsets and repeated stops on loops.
export function exitPositions(pack, route, start) {
  const use = stopUse(pack.stops);
  const exits = [];
  for (let i = start + 1; i < route.stops.length; i++) {
    if (use?.get(route.stops[i]) !== PICKUP_ONLY) exits.push(i);
  }
  return exits;
}

export function directLeg(pack, planner, entry, end) {
  const route = pack.routes[entry.route];
  const start = entry.index;
  if (entry.ended || !Number.isFinite(entry.depart) || end <= start || end >= route.stops.length) return null;
  const use = stopUse(pack.stops);
  if (use?.get(route.stops[start]) === DROP_OFF_ONLY || use?.get(route.stops[end]) === PICKUP_ONLY) return null;
  const times = planner.offsets(entry.route);
  return {
    type: 'bus', route: entry.route, from: route.stops[start], to: route.stops[end],
    start, end, depart: entry.depart, arrive: entry.depart + times[end] - times[start],
    estimated: entry.estimated || entry.travelEstimated
  };
}

// A phone journey advances a local travel clock. The world moves only on
// alighting, like the taxi app. A failed scene change can safely be retried.
export function createRide(pack, planner, leg, graph) {
  const route = pack.routes[leg.route];
  const times = planner.offsets(leg.route);
  let current = leg.start, end = leg.end, road, busy = false, completed = false;
  const at = i => pack.stops[route.stops[i]];
  function updateRoad() {
    road = current < end ? matchRoadLeg(graph, at(current), at(current + 1)) : null;
  }
  updateRoad();
  return {
    get current() { return at(current); },
    get next() { return current < end ? at(current + 1) : null; },
    get target() { return at(end); },
    get remaining() { return end - current; },
    get minute() { return leg.depart + times[current] - times[leg.start]; },
    get road() { return road; },
    get busy() { return busy; },
    get completed() { return completed; },
    requestStop() {
      if (busy || completed || current >= end) return;
      const use = stopUse(pack.stops);
      let next = current + 1;
      while (next < end && use?.get(route.stops[next]) === PICKUP_ONLY) next++;
      end = next;
    },
    advance(skip = false) {
      if (busy || completed || current >= end) return;
      current = skip ? end : current + 1;
      updateRoad();
    },
    async alight(move) {
      if (current !== end || busy || completed) return null;
      busy = true;
      try {
        if (await move(at(current)) === false) return null;
        completed = true;
        return { ...leg, end, to: route.stops[end], arrive: this.minute };
      } finally {
        busy = false;
      }
    }
  };
}

// Small north-up diagram of just the current matched road. No extra map
// tiles, canvas or per-frame traffic updates while the phone is closed.
export function roadDiagram(road) {
  if (!road) return '';
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  for (const [x, z] of road.points) {
    left = Math.min(left, x); right = Math.max(right, x);
    top = Math.min(top, z); bottom = Math.max(bottom, z);
  }
  const scale = Math.min(210 / Math.max(1, right - left), 68 / Math.max(1, bottom - top));
  const points = road.points.map(([x, z]) => [
    Math.round(120 + (x - (left + right) / 2) * scale), Math.round(44 + (z - (top + bottom) / 2) * scale)
  ]);
  const dot = ([x, y], color) => '<circle cx="' + x + '" cy="' + y + '" r="5" fill="' + color + '"/>';
  return '<svg viewBox="0 0 240 88" width="100%" aria-hidden="true">' +
    '<polyline points="' + points.join(' ') + '" fill="none" stroke="#62c9ff" stroke-width="3" stroke-linejoin="round"/>' +
    dot(points[0], '#fff') + dot(points[points.length - 1], '#69efaa') + '</svg>';
}
