// Select one ride in each direction for each service class. Prefer the
// same interchange for access and exit. Days describe service patterns,
// never a promise that two departures fit a particular walker's pace.
export function selectRides(records, bit) {
  const directions = [new Map(),new Map()];
  for (const link of records) {
    if (!(link.days & bit)) continue;
    const side = directions[Number(link.back)];
    const hub = link.terminal.id;
    if (!side.has(hub) || side.get(hub).cost > link.cost) side.set(hub,link);
  }
  let pair, best = Infinity;
  for (const [hub,out] of directions[0]) {
    const home = directions[1].get(hub);
    if (home && out.cost + home.cost < best) {
      pair = [out,home];
      best = out.cost + home.cost;
    }
  }
  return pair || directions.map(side => [...side.values()].sort((a,b) => a.cost-b.cost)[0]);
}

export function selectCalls(records, bit, side, ride) {
  const numbers = new Set(ride ? [ride.route.no] : []);
  const calls = [];
  const sorted = records.filter(c => c.site.side === side && (c.days & bit))
    .sort((a,b) => a.gap - b.gap || a.route.est - b.route.est);
  for (const c of sorted) {
    if (numbers.has(c.route.no)) continue;
    numbers.add(c.route.no);
    calls.push(c);
    if (calls.length === 2) break;
  }
  return calls;
}

// Store only the selected days, not the full schedule of a ride that
// might be outranked by another option on weekends.
export function choices(rides, calls) {
  const chosen = new Map();
  const use = (row,bit) => chosen.set(row,(chosen.get(row) || 0) | bit);
  for (const bit of [1,2,4]) {
    const pair = selectRides(rides,bit);
    pair.forEach((ride,side) => {
      if (ride) use(ride,bit);
      for (const call of selectCalls(calls,bit,side,ride)) use(call,bit);
    });
  }
  return chosen;
}
