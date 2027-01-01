// TS-BIS 15105964 and 15150451 identify one outbound service to Hosan.
// The return from Hosan to Bugu uses a different platform and route ID.
export function uljinToHosan(route, group, byId) {
  const source = group.record;
  const origin = byId.get(source.fromId);
  const [first, last, count] = source.daily ?? [];
  const stops = route.stops;
  if (source.id !== '372000149' || source.city !== '울진군' || source.no !== '울진-호산(12)' ||
      source.fromId !== 'TSB372000024' || source.toId !== 'TSB256000435' ||
      source.from !== '울진여객' || source.to !== '호산' || origin?.name !== source.from ||
      group.tag !== 'off' || group.days.length !== 1 || group.days[0] != null ||
      source.wd || source.sat || source.sun || first !== last || count !== 1 ||
      !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(first) ||
      route.no !== '12' || route.turn != null || route.sat || route.sun ||
      route.from !== source.from || route.to !== source.to ||
      !route.est?.includes('hours') || !route.est.includes('runs') ||
      stops[0].name !== source.from || stops.at(-1).id !== source.toId ||
      !['TSB372000019', source.fromId].includes(stops[0].id) ||
      stops[1]?.id !== 'TSB372000021' || stops.slice(1).some(s => s.id === source.fromId)) {
    throw Error('Review the Uljin to Hosan service against TS-BIS');
  }
  return { ...route, stops: [origin, ...stops.slice(1)], wd: [first],
    est: route.est.filter(v => v !== 'hours' && v !== 'runs') };
}
