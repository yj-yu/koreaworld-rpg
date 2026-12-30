// A short working has its own service days, origin and terminal. Share
// only the exact consecutive platform indices with its longer sibling.
// Never inherit the parent's through service, turnaround or offsets.
export function expandShortTurns(pack) {
  const { routes, shortTurns } = pack;
  if (!shortTurns?.length) return routes;
  const ids = new Set(routes.map(route => route.id));
  // The catalog validates all native indices before this conversion.
  const small = pack.stops.length <= 65536;
  // Keep all parent sequences in one column. Short turns can share their
  // ranges both here and in the route worker's private copy.
  const calls = small ? new Uint16Array(routes.reduce((n, r) => n + r.stops.length, 0)) : null;
  let cursor = 0;
  const result = routes.map(route => {
    if (!calls) return route;
    const start = cursor;
    calls.set(route.stops, start);
    cursor += route.stops.length;
    return { ...route, stops: calls.subarray(start, cursor) };
  });
  for (const [id, parent, start, count, service] of shortTurns) {
    if (!Number.isInteger(parent) || parent < 0 || parent >= routes.length ||
        !Number.isInteger(start) || start < 0 || !Number.isInteger(count) || count < 2 ||
        !id || typeof id !== 'string' || ids.has(id) || !service) {
      throw new RangeError('Invalid short working');
    }
    const { name, kind, stops } = result[parent];
    if (start + count > stops.length) throw new RangeError('Invalid short working range');
    ids.add(id);
    const sequence = small ? stops.subarray(start, start + count) : stops.slice(start, start + count);
    result.push({
      id, name, kind, direction: 'unknown', stops: sequence, orderEstimated: true, service
    });
  }
  return result;
}
