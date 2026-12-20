// The legacy road signature samples every seventh number. A straight
// two-point road contributes only its class. Include every decimetre and
// road boundary to detect same-size map changes when loading indexed data.
export function roadOrder(roads, n = roads.length, mapOW, mapW) {
  let h = 2166136261;
  for (let i = 0; i < n; i++) {
    const road = roads[i];
    // The same vertices with reversed one-way traffic can change the kerb.
    h = Math.imul(h ^ (mapOW?.[i] | 0), 16777619);
    // An updated carriageway width changes the matching radius even
    // when the class width and coordinates have not moved.
    h = Math.imul(h ^ Math.round((mapW?.[i] || 0) * 10), 16777619);
    h = Math.imul(h ^ road.length, 16777619);
    for (const x of road) h = Math.imul(h ^ Math.round(x * 10), 16777619);
  }
  return (h >>> 0).toString(36);
}

// The game appends tunnel roads, local links and turn connectors after
// loading the indexed map. Check every road the table describes in order.
// The appended roads have no surveyed bus-lane flags.
export function matchingBusLanes(roads, table, mapOW, mapW) {
  const n = table?.n;
  if (!roads || !Number.isInteger(n) || n <= 0 || n > roads.length ||
      (mapOW != null && (typeof mapOW !== 'string' || mapOW.length < n)) ||
      typeof table.v !== 'string' || table.v.length !== n || /[^0-3]/.test(table.v)) return null;
  return table.order === roadOrder(roads, n, mapOW, mapW) ? table.v : null;
}
