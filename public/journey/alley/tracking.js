// A reading is a partition of the possible hiding places. Both the
// notebook and the solver derive the survivor set from the same evidence.
// The rendering code never needs to ask for the hidden position.
export const searchActions = ['investigate', 'reunite'];

function distances(block, origin) {
  // A bell carries along dry passages in either direction. A drop can
  // carry sound uphill even when the cat cannot leap back up the wall.
  const cost = new Map([[origin, 0]]);
  const queue = [origin];
  const graph = block.edges[0];
  for (const at of queue) {
    for (const to of graph.keys()) {
      if (cost.has(to)) continue;
      if (!graph.get(at).get(to).path && !graph.get(to).get(at).path) continue;
      cost.set(to, cost.get(at) + 1);
      queue.push(to);
    }
  }
  return cost;
}

function measure(block, station) {
  const origin = block.byId.get(station.at);
  switch (station.kind) {
    case 'bell': {
      const hops = distances(block, station.at);
      return p => hops.get(p.id) ?? 'silentBell';
    }
    case 'fur':
      return p => Math.abs(p.y - origin.y) < .25 ? 'sameShelf' : p.y > origin.y ? 'aboveShelf' : 'belowShelf';
    case 'prints':
      return p => p.shelter ? 'dryPrint' : p.kind === 'yard' ? 'mudPrint' : 'dustPrint';
    case 'shadow':
      return p => Math.abs(p.x - origin.x) < .75 ? 'sameColumn' : p.x > origin.x ? 'sunrise' : 'sunset';
    default:
      throw Error('Unknown observation');
  }
}

const cache = new WeakMap();
function table(block) {
  if (cache.has(block)) return cache.get(block);
  const { places, stations, hidden } = block.search;
  const answers = stations.map(station => {
    const read = measure(block, station);
    const groups = new Map();
    for (const id of places) {
      const value = read(block.byId.get(id));
      if (!groups.has(value)) groups.set(value, []);
      groups.get(value).push(id);
    }
    const value = read(block.byId.get(hidden));
    return { station, value, matches: groups.get(value), groups };
  });
  const data = { answers, sets: new Map([[0, places]]) };
  cache.set(block, data);
  return data;
}

export function suspects(block, mask) {
  const { answers, sets } = table(block);
  if (!sets.has(mask)) {
    const bit = mask & -mask;
    const reading = answers[Math.log2(bit)];
    sets.set(mask, suspects(block, mask ^ bit).filter(id => reading.matches.includes(id)));
  }
  return sets.get(mask);
}

export function observations(block, mask) {
  const { answers } = table(block);
  const options = suspects(block, mask);
  return answers.map(({ station, value, groups }, i) => {
    if (mask & (1 << i)) return { ...station, value };
    // Only reveal what can be inferred before taking a reading.
    const partitions = [...groups.values()].map(group => group.filter(id => options.includes(id)).length);
    return { ...station, worst: Math.max(...partitions) };
  });
}

export function stationAt(block, id) {
  return block.search.stations.findIndex(s => s.at === id);
}

export function investigate(block, state, action, next) {
  if (action === 'investigate') {
    const i = stationAt(block, state.at);
    if (i < 0) return { error: 'notLookout' };
    if (state.found & (1 << i)) return { error: 'readAlready' };
    const station = block.search.stations[i];
    if (station.window && (state.turn < station.window[0] || state.turn > station.window[1])) {
      return { error: 'wrongLight' };
    }
    next.found |= 1 << i;
    const count = suspects(block, next.found).length;
    return { event: count === 1 ? 'identified' : 'newLead', scent: station.note };
  }
  if (action === 'reunite') {
    const options = suspects(block, state.found);
    if (options.length !== 1) return { error: 'stillSearching' };
    if (options[0] !== state.at) return { error: 'moveCloser' };
    next.result = 'home';
    return { event: 'foundFriend' };
  }
  return { error: 'missing' };
}
