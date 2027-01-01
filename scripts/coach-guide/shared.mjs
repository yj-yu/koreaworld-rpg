// A regional terminal can have two IDs in the coach tables. Keep both IDs
// and require matching passenger kerbs on the actual directed road paths.
// This describes game coordinates only, not a real-world interchange.
export function sharedTerminals(places, runs) {
  const kerbs = places.map(() => new Set());
  for (const { calls } of runs) {
    for (const [id, x, z] of calls) kerbs[id].add(x + ':' + z);
  }
  const groups = new Map();
  for (const [id, [label, , , departures]] of places.entries()) {
    if (!departures || !kerbs[id].size) continue;
    const town = label.replace(/(?:고속|시외)버스터미널$/, '');
    const key = [town, ...Array.from(kerbs[id]).sort()].join('|');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(id);
  }
  const pairs = [];
  for (const group of groups.values()) {
    if (group.length !== 2) continue;
    const [a, b] = group;
    const [left, x, z] = places[a], [right, u, v] = places[b];
    // Never conflate opposite directions of an identically named stop.
    if (left !== right && Math.hypot(x - u, z - v) <= 30) pairs.push(group);
  }
  return pairs;
}
