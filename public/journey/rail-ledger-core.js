// Annual flows belong to station names, independent of platform order and
// coordinates. Resolve to the live station so a moved exit keeps its stamp.
export function unpackLedger(data, rail) {
  if (data?.version !== 1 || data.year !== 2025 || !Array.isArray(data.rows) ||
      !data.rows.length || data.rows.length > 240) throw Error('Unexpected rail ledger');
  const source = new Map(rail.stations.map(s => [s.name, s]));
  if (source.size !== rail.stations.length) throw Error('Ambiguous rail station');
  const profiles = new Map();
  for (const row of data.rows) {
    if (!Array.isArray(row) || row.length < 3 || row.length > 19 || row.length % 2 !== 1) {
      throw Error('Invalid ledger record');
    }
    const station = source.get(row[0]);
    if (!station || profiles.has(station)) throw Error('Unknown station record');
    for (const n of [row[1], row[2]]) {
      if (!Number.isSafeInteger(n) || n < 0) throw Error('Expected annual passenger counts');
    }
    let previous = 0;
    for (let i = 3; i < row.length; i += 2) {
      const day = row[i], type = row[i + 1];
      if (!Number.isInteger(day) || day < 18990101 || day > 20261125 ||
          ![0, 1, 2].includes(type) || day * 10 + type <= previous) {
        throw Error('Unordered rail history');
      }
      const ymd = formatDay(day);
      if (new Date(ymd).toISOString().slice(0, 10) !== ymd) throw Error('Invalid event date');
      previous = day * 10 + type;
    }
    profiles.set(station, row);
  }
  return profiles;
}

export function formatDay(day) {
  const digits = String(day);
  return digits.slice(0, 4) + '-' + digits.slice(4, 6) + '-' + digits.slice(6);
}

// Compare stop order on lines in the game. This offers a stamp to visit,
// without making assumptions about real services, departures or prices.
export function nextStamp(origin, profiles, stamps) {
  let next;
  for (const line of origin.lines) {
    const start = line.st.indexOf(origin);
    if (start < 0) continue;
    for (let i = 0; i < line.st.length; i++) {
      const hops = Math.abs(i - start);
      if (!hops || (next && hops >= next.hops)) continue;
      const station = line.st[i];
      if (profiles.has(station) && !stamps[station.name]) next = { station, line, hops };
    }
  }
  return next;
}
