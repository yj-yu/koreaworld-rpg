// One record per stop pattern, offset vector, operator label and service week.
// Use the same projected metres as the world, never a fuzzy join by town name.
export function groupTrips(feed) {
  const groups = new Map();
  const { trips, stops } = feed;
  for (const trip of trips) {
    const { line, days, calls, estimated } = trip;
    if (!line || !Number.isInteger(days) || days < 1 || days > 127 || calls.length < 2) {
      throw Error('Invalid trip ' + line);
    }
    const origin = calls[0][2];
    const pattern = [];
    let last = -1;
    for (const [id, arrival, departure] of calls) {
      if (!Number.isInteger(id) || !stops[id] || !Number.isInteger(arrival) ||
          !Number.isInteger(departure) || arrival < last || departure < arrival ||
          departure >= 4320 || arrival < 0) throw Error('Invalid call on ' + line + ' ' + [id, arrival, departure]);
      pattern.push(id, arrival - origin, departure - origin);
      last = departure;
    }
    if (origin >= 2880 || last - origin >= 1440) throw Error('Trip exceeds search span: ' + line);
    const flags = (estimated ? 1 : 0) | (trip.departureEstimated ? 2 : 0);
    const key = JSON.stringify([line, days, flags, pattern]);
    let group = groups.get(key);
    if (!group) {
      group = { line, days, flags, pattern, runs: new Set() };
      groups.set(key, group);
    }
    group.runs.add(origin);
  }
  return [...groups.values()].map(({ line, days, flags, pattern, runs }) =>
    [line, days, flags, pattern, [...runs].sort((a, b) => a - b)]);
}

// The reader can operate on the response buffer. Counts and absolute offsets
// are little endian. Only the stop patterns and departure lists vary in length.
export function encodeServices(groups) {
  const labels = [...new Set(groups.map(g => g[0]))];
  const ids = new Map(labels.map((s, i) => [s, i]));
  const length = groups.reduce((n, [, , , pattern, runs]) => n + 4 + pattern.length + runs.length, 0);
  const offset = 8 + 4 * (groups.length + 1);
  const bytes = Buffer.alloc(offset + 2 * length);
  bytes.write('KWI1');
  bytes.writeUInt32LE(groups.length, 4);
  let pos = offset;
  function word(n) {
    bytes.writeUInt16LE(n, pos);
    pos += 2;
  }
  for (const [i, [line, days, flags, pattern, runs]] of groups.entries()) {
    bytes.writeUInt32LE(pos, 8 + i * 4);
    word(ids.get(line));
    word(days | flags << 8);
    word(pattern.length / 3);
    word(runs.length);
    for (const [j, n] of pattern.entries()) word(j === 1 && n < 0 ? 0 : n);
    for (const n of runs) word(n);
  }
  bytes.writeUInt32LE(pos, 8 + 4 * groups.length);
  return { labels, bytes };
}

export function walkLinks(stops, radius = 750) {
  const links = [];
  for (let i = 0; i < stops.length; i++) {
    const [, x, z] = stops[i];
    if (!Number.isFinite(x) || !Number.isFinite(z)) throw Error('Invalid station coordinates');
    for (let j = i + 1; j < stops.length; j++) {
      const d = Math.ceil(Math.hypot(stops[j][1] - x, stops[j][2] - z));
      if (d <= radius) links.push([i, j, d]);
    }
  }
  return links;
}
