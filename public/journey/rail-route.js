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
