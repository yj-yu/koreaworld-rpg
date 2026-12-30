// Dangjin's municipal route numbers are not national route identifiers.
// Match both named endpoints in both feeds before consulting the national
// platform IDs. A guess- prefix on an open leg refers to intermediate calls.
const key = r => JSON.stringify([r.no, r.from, r.to]);
const meters = (a, b) => Math.hypot((a.lat - b.lat) * 111195, (a.lon - b.lon) * 90000);

function nearby(current, registered, name) {
  return registered && current.name === name && registered.name === name &&
    (current.id === registered.id || registered.city?.split(' ').at(-1) === '당진시') &&
    meters(current, registered) < 100;
}

export function dangjinPlatforms(routes, official, stops) {
  const byId = new Map(stops.map(p => [p.id, p]));
  const registered = Map.groupBy(official.filter(r => r.city === '당진시'), key);
  const local = Map.groupBy(routes, key);
  return routes.map(line => {
    if (!/^(?:guess-)?29020\d{3}$/.test(line.id) || line.turn != null ||
        line.dailyId || line.sat || line.sun || line.stops.length < 3 ||
        !['hours', 'runs', 'stops'].every(tag => line.est?.includes(tag))) return line;
    const k = key(line), sources = registered.get(k);
    if (sources?.length !== 1 || local.get(k).length !== 1) return line;
    const [source] = sources;
    if (!source.daily || !/^300\d{6}$/.test(source.id) || source.fromId === source.toId) return line;

    const first = line.stops[0], last = line.stops.at(-1);
    if (first.id === last.id || (first.id === source.fromId && last.id === source.toId)) return line;
    const a = byId.get(source.fromId), b = byId.get(source.toId);
    if (!nearby(first, a, line.from) || !nearby(last, b, line.to)) return line;
    const middle = line.stops.slice(1, -1);
    if (middle.some(p => p.id === a.id || p.id === b.id)) return line;
    return { ...line, stops: [a, ...middle, b] };
  });
}
