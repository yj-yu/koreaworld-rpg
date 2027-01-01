// Journey cards estimate a ride in either direction. Use only stops served
// both ways by a specific pair, never the union of two branching services.
// These are corridors in the bundled timetable, not live departures.
const pairs = [
  ['ch', '충북선 호남선', 1331, 1332],
  ['cj', '충북선 전라선', 1541, 1542],
  ['db', '대구선 부전 연결', 1841, 1842],
  ['dy', '대구선 영동선', 1771, 1772],
  ['dd', '대구선 동해선', 1821, 1824],
  ['gm', '경전선 부전 목포', 1931, 1932],
  ['cy', '충북선 영주 연결', 4301, 4304],
  ['gb', '경전선 벌교 경유', 1981, 1982],
  ['dj', '경전선 동대구 진주', 1953, 1954],
  ['jb', 'ITX 중앙선 부전', 1601, 1602],
  ['td', '태백선 동해 연결', 1673, 1674],
];

const aliases = new Map([['대전', '대전역'], ['동대구', '동대구역'], ['여수EXPO', '여수엑스포'], ['경주', '신경주']]);

export function throughLines({ stations, trains }, index) {
  function calls(number) {
    const rows = trains.filter(row => row[1] === number);
    if (rows.length !== 1 || !rows[0][2]) throw Error('Review service ' + number);
    const [, , , , stops] = rows[0];
    const points = new Map();
    for (const [id, arrival, departure] of stops) {
      const [name] = stations[id];
      const key = aliases.get(name) ?? name;
      if (!index.has(key)) continue;
      if (points.has(key)) throw Error('Ambiguous stop ' + key);
      points.set(key, (arrival + departure) / 2);
    }
    return points;
  }
  return pairs.map(([id, label, out, back]) => {
    const a = calls(out), b = calls(back);
    const names = [...a.keys()].filter(name => b.has(name));
    if (names.length < 2) throw Error('No common corridor for ' + out);
    // Average the two elapsed times at each stop, including half the
    // dwell at each end. Unmapped intermediate stops still cost time.
    const start = names[0];
    const seconds = names.map((name, i) => {
      const previous = names[i - 1];
      if (i && !(a.get(name) > a.get(previous) && b.get(name) < b.get(previous))) {
        throw Error('Review through service ' + out + ' at ' + name);
      }
      return Math.round(30 * (a.get(name) - a.get(start) + b.get(start) - b.get(name)));
    });
    return [id, label, names.map(name => index.get(name)), seconds];
  });
}
