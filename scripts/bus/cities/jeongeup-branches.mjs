// The Jeolla importer uses a route family to infer intermediate stops.
// A shared inferred path does not imply the same public route number.
// Only split an existing exact list when every original departure is
// accounted for on all three days. Keep the original order and stop ids.
function explicit({ wd, sat, sun }) {
  if (!wd || !sat || !sun || wd.length !== 3 ||
      !wd.every((v,i) => v === sat[i] && v === sun[i])) return null;
  const [a,b,n] = wd;
  if (![a,b].every(t => /^(?:0[3-9]|1\d|2\d):[0-5]\d$/.test(t))) return null;
  if (n === 1 && a === b) return [a];
  if (n === 2 && a < b) return [a,b];
  return null;
}

function partition(route, rows) {
  const start = route.stops[0], end = route.stops.at(-1);
  if (route.turn != null || route.sat || route.sun || start.id === end.id ||
      route.est?.some(k => k !== 'stops') || !route.wd.every(t => typeof t === 'string')) return;
  const numbers = new Map();
  for (const row of rows) {
    if (row.city !== '정읍시' || row.fromId !== start.id || row.toId !== end.id ||
        row.from !== route.from || row.to !== route.to || !/^\d+(?:-\d+)?$/.test(row.no) ||
        row.no.split('-')[0] !== route.no.split('-')[0]) return;
    const times = explicit(row);
    if (!times) return;
    if (!numbers.has(row.no)) numbers.set(row.no,{ id: 'je'+row.id, no: row.no, wd: [] });
    numbers.get(row.no).wd.push(...times);
  }
  const all = [...numbers.values()].flatMap(s => s.wd).sort();
  if (numbers.size < 2 || numbers.get(route.no)?.id !== route.id ||
      new Set(all).size !== all.length || all.length !== route.wd.length ||
      !all.every((t,i) => t === route.wd[i])) return;
  for (const line of numbers.values()) line.wd.sort();
  return numbers;
}

export function separateJeongeup(routes, groups) {
  const used = new Set(routes.map(r => r.id));
  for (const [route, rows] of groups) {
    const choices = partition(route, rows);
    if (!choices) continue;
    route.wd = choices.get(route.no).wd;
    for (const line of choices.values()) {
      if (line.id === route.id) continue;
      if (used.has(line.id)) throw Error('Duplicate Jeongeup service '+line.id);
      used.add(line.id);
      routes.push({ ...route, ...line });
    }
  }
}
