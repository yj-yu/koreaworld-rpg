// Overlay timetable data on the walkable network. Never reorder the station
// catalogue: saved games and multiplayer rooms use its physical indices.
import { capitalNetwork } from '../../public/metro/capital-network.js';
import { localTimes, branch, oneWay } from './rail-times.mjs';

const arc = (l, a, b) => l + '/' + a + '/' + b;
const signs = { 'osm-6048953567': 'Cheolsan', 'osm-6048953566': 'Gwangmyeongsageori' };

// A same-colour junction may still require changing trains (e.g. Geumcheon-gu Office).
// A through train must use both edges. The Line 2 shuttles and the Eungam loop
// already have explicit flags. Keep services too, for longer shared trunks.
function junctions(services) {
  const stations = new Map(), turnback = {};
  function add(line, at, next, service) {
    const key = line + '/' + at;
    if (!stations.has(key)) stations.set(key, { line, at, neighbours: new Map() });
    const { neighbours } = stations.get(key);
    if (!neighbours.has(next)) neighbours.set(next, new Set());
    neighbours.get(next).add(service);
  }
  for (const { line, stops } of services) {
    if (line === '2' || line === '6') continue;
    for (let i = 1; i < stops.length; i++) {
      add(line, stops[i - 1], stops[i], stops);
      add(line, stops[i], stops[i - 1], stops);
    }
  }
  for (const { line, at, neighbours } of stations.values()) {
    const ids = [...neighbours.keys()];
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
      const a = ids[i], b = ids[j];
      if (![...neighbours.get(a)].some(path => neighbours.get(b).has(path)))
        (turnback[line] ||= []).push([a, at, b]);
    }
  }
  return turnback;
}

export function capitalPlan(city) {
  const data = city.lines['인천1'] ? city : capitalNetwork(city);
  const stations = data.stations.map(s => signs[s.id] && !s.signEn ? { ...s, signEn: signs[s.id] } : s);
  const seconds = {};
  for (const [line, links] of Object.entries(data.links)) {
    const times = localTimes[line];
    if (times && links.length !== times.length) throw new Error('Rebuild rail-times.mjs for line ' + line);
    seconds[line] = links.map((_, i) => times?.[i] > 0 ? times[i] : 0);
  }
  return { ...data, stations, seconds, oneWay, branch, turnback: junctions(data.services), coverageEnds: {},
    stationsSource: city.stationsSource || 'OpenStreetMap contributors (ODbL), Seoul Metro OA-12034' };
}

// Clip services at the CSV boundary, never drawing a direct leg across a gap.
// Only this view is used to import and audit the original Seoul timetable.
export function localPlan(city) {
  const data = capitalPlan(city);
  const lines = {}, links = {}, seconds = {}, routes = {}, services = [];
  const eligible = new Set(), seen = new Set(), members = new Map();
  function member(id, line) {
    if (!members.has(id)) members.set(id, new Set());
    members.get(id).add(line);
  }
  for (const [line, row] of Object.entries(localTimes)) {
    lines[line] = data.lines[line];
    links[line] = [];
    seconds[line] = [];
    row.forEach((sec, i) => {
      if (sec < 0) return;
      const edge = data.links[line][i];
      links[line].push(edge);
      seconds[line].push(sec);
      for (const id of edge) member(id, line);
      eligible.add(arc(line, ...edge));
    });
  }
  // Southbound GTX-A trains out of Suseo are outside this extract.
  const coverageEnds = { 'GTX-A': ['ov-191'] };
  member('ov-191', 'GTX-A');
  const stations = data.stations.filter(s => members.has(s.id)).map(s => {
    const lines = s.lines.filter(line => members.get(s.id).has(line));
    return { ...s, lines, codes: Object.fromEntries(lines.map(l => [l, s.codes[l]])) };
  });
  const names = new Map(stations.map(s => [s.id, s.name]));
  for (const { line, stops } of data.services) {
    if (!lines[line]) continue;
    let first = 0;
    for (let i = 1; i <= stops.length; i++) {
      if (i < stops.length && eligible.has(arc(line, stops[i - 1], stops[i]))) continue;
      if (i - first >= 2) {
        const part = stops.slice(first, i), key = line + '/' + part.join('/');
        // The Seodongtan and Sinchang trains share the same local section.
        if (!seen.has(key)) services.push({ line, stops: part });
        seen.add(key);
        routes[line] ||= part.map(id => names.get(id));
      }
      first = i;
    }
  }
  return { stations, lines, links, seconds, services, routes, oneWay, branch, turnback: junctions(services),
    coverageEnds, stationsSource: data.stationsSource };
}
