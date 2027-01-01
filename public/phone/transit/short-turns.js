// A short working has its own service days, origin and terminal. Share
// only the exact consecutive platform indices with its longer sibling.
// Never inherit the parent's through service, turnaround or offsets.
export function expandShortTurns(pack) {
  const { routes, shortTurns = [], extensions = [] } = pack;
  if (!shortTurns.length && !extensions.length) return routes;
  const ids = new Set(routes.map(route => route.id));
  // The catalog validates all native indices before this conversion.
  const small = pack.stops.length <= 65536;
  // Keep all parent sequences in one column. Short turns can share their
  // ranges both here and in the route worker's private copy.
  let length = routes.reduce((n, r) => n + r.stops.length, 0);
  for (const [id, parent, prepend, extra, service] of extensions) {
    if (!Number.isInteger(parent) || parent < 0 || parent >= routes.length ||
        typeof prepend !== 'boolean' || !Array.isArray(extra) || !extra.length ||
        extra.some(i => !Number.isInteger(i) || i < 0 || i >= pack.stops.length) ||
        !id || typeof id !== 'string' || ids.has(id) || !service?.wd) {
      throw new RangeError('Invalid extended working');
    }
    ids.add(id);
    length += routes[parent].stops.length + extra.length;
  }
  const calls = small ? new Uint16Array(length) : null;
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
  // Append after all short workings to preserve saved indices. A trip
  // with a different origin needs its own offsets and departure time.
  for (const [id, parent, prepend, extra, service] of extensions) {
    const { name, kind, stops } = result[parent];
    // Keep the column contiguous in route order. A hole before the
    // parent would force the worker to copy every short working.
    const sequence = small ? calls.subarray(cursor, cursor + stops.length + extra.length)
      : prepend ? extra.concat(stops) : stops.concat(extra);
    if (small) {
      sequence.set(stops, prepend ? extra.length : 0);
      sequence.set(extra, prepend ? 0 : stops.length);
      cursor += sequence.length;
    }
    result.push({ id, name, kind, direction: kind === 'loop' ? 'loop' : 'unknown',
      stops: sequence, orderEstimated: true, service });
  }
  return result;
}
