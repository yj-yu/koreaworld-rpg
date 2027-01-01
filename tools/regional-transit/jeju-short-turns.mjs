// Match the actual platform sequence, never a pair of display names.
// A short turn shares the parent's ordering storage but has its own ID,
// operating days, origin times and terminal. No recursive references.
function sliceOf(routes, name, kind, sequence) {
  for (const [index, parent] of routes.entries()) {
    if (parent.name !== name || parent.kind !== kind) continue;
    const end = parent.stops.length - sequence.length;
    for (let start = 0; start <= end; start++) {
      if (parent.stops[start] !== sequence[0]) continue;
      if (sequence.every((value, offset) => value === parent.stops[start + offset])) {
        return [index, start, sequence.length];
      }
    }
  }
}

// Jeju's compact schedules encode a complete list for zero, one or
// two departures. Longer schedules must enumerate all departure times.
function exactDay(day, schedule) {
  schedule(day);
  if (typeof day[2] !== 'number') return day;
  const [first, last, count] = day;
  if (count > 2 || (count === 1 && first !== last) || (count === 2 && first >= last)) {
    throw Error('Cannot infer a short-turn timetable');
  }
  return day;
}

// An extended trip must contain every call of a base route in order,
// with the additional platforms all at one end. Prefer the longest match.
function extended(routes, name, kind, sequence) {
  let match;
  for (const [index, route] of routes.entries()) {
    if (route.name !== name || route.kind !== kind || route.turn != null) continue;
    const n = sequence.length - route.stops.length;
    if (n <= 0 || (match && match[2].length <= n)) continue;
    if (route.stops.every((stop, i) => stop === sequence[i])) {
      match = [index, false, sequence.slice(-n)];
    } else if (route.stops.every((stop, i) => stop === sequence[i + n])) {
      match = [index, true, sequence.slice(0, n)];
    }
  }
  return match;
}

export function jejuShortTurns(routes, omitted, used, schedule, extensions) {
  const ids = new Set();
  const departures = new Set();
  function register(id, number, origin, service) {
    if (ids.has(id)) throw Error('Repeated short-turn ID ' + id);
    ids.add(id);
    for (const day of ['wd', 'sat', 'sun']) {
      const times = service[day] ?? service.wd;
      const count = typeof times[2] === 'number' ? times[2] : times.length;
      for (let i = 0; i < count; i++) {
        const key = [day, number, origin, times[i]].join('/');
        if (departures.has(key)) throw Error('Duplicate Jeju departure ' + key);
        departures.add(key);
      }
    }
  }
  if (!omitted.length) return [];
  for (const route of routes) register(route.id, route.name, route.stops[0], route.service);
  const turns = [];
  for (const source of omitted) {
    if (source.est?.length !== 1 || source.est[0] !== 'stops' || source.turn != null) continue;
    const sequence = source.stops.map(index => used.get(index));
    if (sequence.length < 2 || sequence.includes(undefined)) continue;
    const kind = source.kind === 'city' ? 'bus' : source.kind;
    const match = sliceOf(routes, source.no, kind, sequence);
    const extension = !match && extensions && extended(routes, source.no, kind, sequence);
    if (!match && !extension) continue;
    const id = 'jeju-' + source.id;
    const service = { wd: exactDay(source.wd, schedule) };
    for (const key of ['sat', 'sun']) {
      if (source[key]) service[key] = exactDay(source[key], schedule);
    }
    register(id, source.no, sequence[0], service);
    if (match) turns.push([id, ...match, service]);
    else extensions.push([id, ...extension, service]);
  }
  return turns;
}
