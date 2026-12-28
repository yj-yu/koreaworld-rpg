// Additional underground stops with numbered OSM entrances. The service
// positions are shared by research/nationsim/data/regional_rail.json and
// the national urban rail standard timetable (KOGL 1, via iseohyun/transit).
// Keep the timetable's current names, even when the older map differs.
const matches = [
  // Older route map name, published name, previous and next station.
  ['문양', '문양', null, '다사'],
  ['신남', '청라언덕', '반고개', '반월당'],
  ['대공원', '수성알파시티', '연호', '고산'],
];

export function addDaeguStops({ timetable, railway, geo, stations, positions, lineIndex }) {
  const line = railway.lines.find(l => l.id === 'daegu-2');
  const published = timetable.lines[line.id].st;
  const map = line.stations.map(i => railway.stations[i]);
  if (timetable.city !== 'daegu' || lineIndex == null || map.length !== published.length) {
    throw new Error('Review Daegu line 2 alignment');
  }

  for (const [old, name, before, after] of matches) {
    const order = published.indexOf(name);
    if (order < 0 || published.lastIndexOf(name) !== order || map[order].name !== old ||
        (published[order - 1] ?? null) !== before || (map[order - 1]?.name ?? null) !== before ||
        published[order + 1] !== after || map[order + 1]?.name !== after) {
      throw new Error('Review Daegu line 2 near ' + name);
    }
    const candidates = geo.s.flatMap(([label, , , kind, city], i) =>
      label === name && city === 'daegu' && kind === 'subway' ? [i] : []);
    if (candidates.length !== 1) throw new Error('Ambiguous underground station ' + name);
    const si = candidates[0], [, lat, lon] = geo.s[si], ref = map[order];
    const distance = Math.hypot((lat - ref.lat) * 111, (lon - ref.lon) * 111 * Math.cos(lat * Math.PI / 180));
    // Munyang's approximate railway point is 2.7 km west of the OSM
    // station. Only this named terminus can use the larger tolerance.
    const radius = name === '문양' && ref.src === 'approx' ? 3 : 1.5;
    if (!(distance < radius)) throw new Error('Check coordinates of ' + name);

    const entrances = geo.e.filter(e => e[0] === si);
    if (!entrances.length || entrances.some(e => !e[4] || e[5] !== 0)) {
      throw new Error('Check mapped entrances of ' + name);
    }
    // Regional station numbers are used in room IDs. Append, never insert
    // between existing stations. Only the service array uses line order.
    if (stations.some(s => s[0] === name && s[1] === 'daegu')) {
      throw new Error('Already matched by the main collector: ' + name);
    }
    const station = [name, 'daegu', [lineIndex], entrances.flatMap(e => [e[1], e[2]])];
    stations.push(station);
    positions.set(station, new Map([[line.id, order]]));
  }
  return matches.map(([, name]) => name);
}
