// Compare short Korean routes in kilometres using the local equirectangular approximation.
// No road, travel time or navigation promise is inferred.
const RAD = Math.PI / 180;
export function distanceKm(lat, lon, stop) {
  const scale = Math.cos((lat + stop[2]) * RAD / 2);
  return Math.hypot(lat - stop[2], (lon - stop[3]) * scale) * 111.195;
}

function hasLocation({ lat, lon }) {
  return Number.isFinite(lat) && Number.isFinite(lon) &&
    lat > 32 && lat < 40 && lon > 123 && lon < 133;
}

function compare(a, b) {
  // Put new deliveries first, then jobs whose pickup is due today.
  // Within the same day prefer the closest pickup or quickest calendar handoff.
  return a.finished - b.finished ||
    a.wait - b.wait ||
    a.approach - b.approach ||
    a.finish - b.finish ||
    a.km - b.km ||
    a.index - b.index;
}

export function selectRows(catalogue, context, calendar) {
  const { id, region, limit, done, todayOnly = false } = context;
  // Restoring a trip must ignore current filters, date and completion.
  if (id != null) {
    const row = catalogue.byId.get(id);
    return row ? [row] : [];
  }
  if (limit != null && (!Number.isSafeInteger(limit) || limit < 1)) return [];
  const area = region == null ? catalogue.rows : catalogue.byRegion.get(region);
  if (!area || !calendar) return [];
  const known = Array.isArray(done) ? new Set(done) : done;
  const located = hasLocation(context);
  const ranked = [];
  for (const row of area) {
    const wait = calendar.days[row.pickup[4]][0];
    if (todayOnly && wait !== 0) continue;
    const finished = known instanceof Set && known.has(row.id);
    const approach = located ? distanceKm(context.lat, context.lon, row.pickup) : 0;
    const finish = calendar.days[row.delivery[4]].find(n => n >= wait);
    ranked.push({ row, wait, finished, approach, finish, km: row.km, index: row.index });
  }
  ranked.sort(compare);
  return ranked.slice(0, limit ?? ranked.length).map(entry => entry.row);
}
