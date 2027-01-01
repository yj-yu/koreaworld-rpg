import { towns, roads, nextDeparture, limit, day, choices } from './south-road.js';

// Topological, north to south. The offsets keep long coach services
// outside local branches. This is a diagram, not geographic placement.
export const nodes = {
  seoul: [150, 29], sejong: [80, 104], daejeon: [219, 151],
  iksan: [66, 221], jeonju: [199, 270], gwangju: [235, 354],
  naju: [82, 375], mokpo: [58, 460], haenam: [203, 486], cape: [150, 569],
};
const turns = {
  'seoul/jeonju': [[158, 75], [158, 229]],
  'seoul/gwangju': [[286, 29], [286, 354]],
  'daejeon/gwangju': [[269, 151], [269, 321]],
  'jeonju/mokpo': [[134, 295], [134, 428]],
  'iksan/naju': [[27, 259], [27, 347]],
  'gwangju/haenam': [[235, 415]],
};
const key = r => r.from + '/' + r.to;
const paths = new Map();
for (const row of roads) {
  const id = key(row);
  if (!paths.has(id)) paths.set(id, {
    from: row.from, to: row.to, id, points: [nodes[row.from], ...(turns[id] || []), nodes[row.to]],
    services: [],
  });
  paths.get(id).services.push(row);
}
export const links = [...paths.values()];

export function marks(current, rival, plan) {
  const taken = new Set(current.log.map(key));
  const opponent = new Set(rival?.log.map(key));
  const future = new Set(plan?.log.slice(current.log.length).map(key));
  return links.map(edge => ({
    ...edge, passed: taken.has(edge.id), opponent: opponent.has(edge.id),
    next: future.has(edge.id), direct: current.at === edge.from,
  }));
}

export function fromHere(start) {
  const found = new Set([start]);
  for (const id of found) {
    for (const r of roads) if (r.from === id) found.add(r.to);
  }
  return found;
}

// Even at a late stop the clock is always the same as the trip clock.
// At a planned stop, show the time the suggested journey reaches it.
export function departureBoard(s, town, plan = null) {
  if (!Object.hasOwn(towns, town)) return null;
  const past = s.log.find(a => a.to === town && a.from !== a.to);
  const upcoming = plan?.log.slice(s.log.length).find(a => a.to === town && a.from !== a.to);
  const time = upcoming?.time ?? s.time;
  const options = town === s.at ? choices(s) : [];
  const services = roads.filter(r => r.from === town).map(r => {
    const id = r.kind + '-' + r.to;
    const next = nextDeparture(r, time);
    const today = Math.floor(time / day);
    const times = [];
    let t = next;
    while (t + r.mins <= limit && times.length < 3) {
      times.push({ depart: t, arrive: t + r.mins, tomorrow: Math.floor(t / day) > today });
      t = nextDeparture(r, t + 1);
    }
    const pick = options.find(a => a.id === id);
    return { ...r, id, times, canBoard: !!pick && !pick.reason, reason: pick?.reason };
  }).sort((a, b) => (a.times[0]?.depart ?? Infinity) - (b.times[0]?.depart ?? Infinity) || a.fare - b.fare);
  return { town, time, services, here: town === s.at, planned: !!upcoming, arrival: past?.time,
    reachable: !s.end && fromHere(s.at).has(town) };
}
