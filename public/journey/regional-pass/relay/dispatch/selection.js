// Reproducible daily order, independent of bundle order, locale and time zone.
// Mix the day once, then score each route by its persistent id.
export function rankId(id, seed = 2166136261) {
  let h = seed;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  return (h ^ (h >>> 16)) >>> 0;
}

// At Korean latitudes these cells span about 50 km in either direction.
// Use the collection point so two long routes from the same depot compete.
export function pickupArea(stop) {
  return Math.floor((stop[2] + 90) / .45) * 1024 + Math.floor((stop[3] + 180) / .55);
}

function precedes(a, b) {
  return a.rank < b.rank || (a.rank === b.rank && a.route.id < b.route.id);
}

// Keep only the visible choices, even for a large catalogue. Losing the
// best entry in a cell must not cause a second depot in that cell to fill
// the list ahead of a more distant area.
function offer(list, limit, entry, distinctAreas) {
  const end = list.length;
  if (end === limit && !precedes(entry, list[end - 1])) return;
  let at = 0;
  while (at < end && !precedes(entry, list[at])) at++;
  let last = Math.min(end, limit - 1);
  for (let i = 0; i < end; i++) {
    if (list[i].route.id !== entry.route.id && !(distinctAreas && list[i].area === entry.area)) continue;
    if (i < at) return;
    last = i;
    break;
  }
  // Reuse the displaced slot, including when every new candidate is
  // closer than the previous one. Allocations depend on the board size.
  const slot = list[last] || {};
  for (let i = last; i > at; i--) list[i] = list[i - 1];
  slot.route = entry.route;
  slot.rank = entry.rank;
  slot.area = entry.area;
  list[at] = slot;
}

export function shortlist(limit, daily) {
  const ranked = [], spread = [];
  const entry = { route: null, rank: 0, area: 0 };
  return {
    add(route, rank) {
      entry.route = route;
      entry.rank = rank;
      entry.area = daily ? pickupArea(route.stops[0]) : 0;
      offer(ranked, limit, entry, false);
      if (daily) offer(spread, limit, entry, true);
    },
    appendTo(result) {
      // One pickup per area before offering a second nearby assignment.
      // A one-district catalogue therefore still offers a full list.
      for (const list of [spread, ranked]) {
        for (const item of list) {
          if (result.length >= limit) return;
          if (!result.some(route => route.id === item.route.id)) result.push(item.route);
        }
      }
    },
  };
}
