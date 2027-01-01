import { loadTransitPoints, TRANSIT_KIND } from '../transit-points.js';

// The Seoul survey is fixed for a graph. Regional roads use their own
// service data and are excluded from this match. Keep the result through
// departures as vehicles and their stop references survive a return.
export function seoulStopSurvey(graph, assetUrl, regional, disposed) {
  let pending, count = 0;
  function load() {
    if (pending) return pending;
    if (disposed()) return Promise.resolve(0);
    pending = Promise.all([loadTransitPoints(assetUrl('data/seoul-transit-points.bin')), regional])
      .then(async ([points, api]) => {
        if (disposed()) return 0;
        const n = api.fuseBusStopsAsync
          ? await api.fuseBusStopsAsync(graph, points, TRANSIT_KIND.BUS, disposed)
          : api.fuseBusStops(graph, points, TRANSIT_KIND.BUS);
        return count = n;
      }).catch(() => 0);
    return pending;
  }
  function approach(pos) {
    if (pending) return;
    // All surveyed points are inside 18 km on either axis. Leave time to
    // fetch and slice the match while crossing the outer approaches.
    if (Number.isFinite(pos?.x) && Number.isFinite(pos.z) &&
        (Math.abs(pos.x) > 30000 || Math.abs(pos.z) > 30000)) return;
    load();
  }
  return { load, approach, get count() { return count; } };
}
