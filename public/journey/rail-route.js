// A card represents a journey along one corridor or via one shared station.
// Work only on the two endpoints' lines. No all-pairs transfer table or
// per-frame path search. Prefer a direct ride even if a transfer looks faster.
export function planRailTrip(a, b, data) {
  if (a === b) return null;
  let first, second, via, best = Infinity;
  for (const l of a.lines) {
    const end = l.st.indexOf(b);
    if (end < 0) continue;
    const time = Math.abs(l.seconds[end] - l.seconds[l.st.indexOf(a)]);
    if (time < best) { first = l; best = time; }
  }
  if (!first) {
    for (const left of a.lines) {
      const start = left.seconds[left.st.indexOf(a)];
      for (const right of b.lines) {
        const end = right.seconds[right.st.indexOf(b)];
        for (let i = 0; i < left.st.length; i++) {
          // Most calls are local stops. Only a shared station can offer
          // a change. Keep the departure line's order for equal times.
          const stop = left.st[i];
          if (stop.lines.length < 2 || !stop.lines.includes(right)) continue;
          const j = right.st.indexOf(stop);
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
