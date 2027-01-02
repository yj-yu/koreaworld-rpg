// A card represents a journey along one corridor or via one shared station.
// Work only on the two endpoints' lines. No all-pairs transfer table or
// per-frame path search. Prefer a direct ride even if a transfer looks faster.
const index = (line, stop) => line.position ? line.position[stop.i] - 1 : line.st.indexOf(stop);

export function planRailTrip(a, b, data) {
  if (a === b) return null;
  let first, second, via, best = Infinity;
  for (const l of a.lines) {
    const end = index(l, b);
    if (end < 0) continue;
    const time = Math.abs(l.seconds[end] - l.seconds[index(l, a)]);
    if (time < best) { first = l; best = time; }
  }
  if (!first) {
    for (const left of a.lines) {
      const start = left.seconds[index(left, a)];
      for (const right of b.lines) {
        if (right.bit && !(left.changes & right.bit)) continue;
        const end = right.seconds[index(right, b)];
        for (let i = 0; i < left.st.length; i++) {
          // Most calls are local stops. Only a shared station can offer
          // a change. Keep the departure line's order for equal times.
          const stop = left.st[i];
          const j = index(right, stop);
          if (j < 0) continue;
          const time = Math.abs(left.seconds[i] - start) + data.transfer + Math.abs(end - right.seconds[j]);
          if (time < best) {
            first = left;
            second = right;
            via = left.st[i];
            best = time;
          }
        }
      }
    }
  }
  if (!first) return null;
  const trip = { line: first.name, from: a.name, to: b.name, min: Math.round((data.access + best) / 60) };
  if (second) { trip.via = via.name; trip.nextLine = second.name; }
  return trip;
}

// Only for a confirmed station-to-station journey with no simpler route.
// Traverse the endpoint corridors and only middle lines at actual junctions.
// Keep timetable order on ties. No persistent station-pair table.
export function twoChanges(a, b, data) {
  let best = Infinity, first, middle, last, via, onward;
  for (const left of a.lines) {
    const start = left.seconds[index(left, a)];
    for (const right of b.lines) {
      const end = right.seconds[index(right, b)];
      if (!(left.changes & right.changes)) continue;
      for (let i = 0; i < left.st.length; i++) {
        const x = left.st[i];
        if (x === a || x === b || x.lines.length < 2) continue;
        const initial = Math.abs(left.seconds[i] - start);
        if (initial >= best) continue;
        for (const bridge of x.lines) {
          if (bridge === left || bridge === right) continue;
          // Bit collisions are possible. Verify the second stop below.
          if (right.bit && !(bridge.changes & right.bit)) continue;
          const board = bridge.seconds[bridge.position[x.i] - 1];
          for (let j = 0; j < right.st.length; j++) {
            const y = right.st[j];
            if (y === b || y === a || y === x) continue;
            const k = bridge.position[y.i] - 1;
            if (k < 0) continue;
            const time = initial + Math.abs(bridge.seconds[k] - board) + Math.abs(right.seconds[j] - end);
            if (time >= best) continue;
            best = time;
            first = left;
            middle = bridge;
            last = right;
            via = x;
            onward = y;
          }
        }
      }
    }
  }
  if (!first) return null;
  return {
    from: a.name, to: b.name, via: via.name, onward: onward.name,
    line: first.name, nextLine: middle.name, lastLine: last.name,
    min: Math.round((data.access + 2 * data.transfer + best) / 60),
  };
}
