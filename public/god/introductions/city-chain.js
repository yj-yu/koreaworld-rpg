import { ties, dist } from '../ripple.js';
import { introductionTie, closeTie } from '../../npc/citizen-ties.js';

const valid = p => p && Number.isFinite(p.lat) && Number.isFinite(p.lon) &&
  p.lat >= 37 && p.lat <= 38 && p.lon >= 126 && p.lon <= 128;
const point = p => ({ lat: p.lat, lon: p.lon });
const cityKinds = new Set(['f', 'n', 'c']);

// Only the authored Seoul cast participates. Use a loaded citizen's
// named relationships when present, otherwise the baked routine list.
// Do not turn spatial proximity, family estimates or reverse links into
// introductions. Keep only public rendezvous coordinates in this graph.
export function cityGraph(cast, relations, live = [], schedules = null, onRoster = null) {
  const active = new Map();
  const known = new Set(cast.map(c => c.uuid));
  for (const n of live) {
    if (known.has(n?.uuid) && Array.isArray(n.rel)) active.set(n.uuid, n.rel);
  }
  const roster = new Map();
  const people = [];
  for (const person of cast) {
    const { uuid, anchors, districtShort, displayName } = person;
    const places = [anchors?.shelter, anchors?.leisure].filter(valid);
    if (!uuid || roster.has(uuid) || !(+person.age >= 19) || !places.length ||
      !districtShort || !displayName || !valid(anchors?.home)) continue;
    const raw = active.get(uuid) ?? relations?.[uuid] ?? [];
    const rel = Array.isArray(raw) ? raw.filter(row => Array.isArray(row) && cityKinds.has(row[1])) : [];
    const id = people.length;
    roster.set(uuid, { uuid, anchors, displayName, rel, id });
    const contact = { id, district: districtShort, name: displayName, places: places.map(point) };
    if (schedules) contact.windows = schedules(person);
    people.push(contact);
  }
  const links = [];
  for (const n of roster.values()) {
    const edges = ties(n, { who: uuid => roster.get(uuid), implied: false });
    links.push(edges.map(({ c, k }) => {
      const kind = introductionTie(n, c);
      const metres = Math.round(dist(people[n.id].places[0], people[c.id].places[0]));
      const band = metres <= 900 ? 0 : metres <= 3500 ? 1 : 2;
      const trust = Math.max(0, band - Number(closeTie(kind) && k !== 'ff'));
      return { to: c.id, kind, trust, minutes: [1, 3, 6][trust] };
    }));
  }
  onRoster?.([...roster.keys()]);
  return { people, links, rosterKey: fingerprint([...roster.keys()]) };
}

// Detect reordered casts when decoding numbered decisions. Only the
// checksum travels with the notebook, never the underlying identifiers.
export function fingerprint(value) {
  let hash = 2166136261;
  for (const char of JSON.stringify(value)) {
    hash = Math.imul(hash ^ char.codePointAt(0), 16777619);
  }
  return hash >>> 0;
}

function eligible(graph, from, district, visited) {
  return graph.links[from].filter(edge => !visited.has(edge.to) &&
    (!district || graph.people[edge.to].district === district));
}

// Breadth-first distances guarantee that a stranger presented as a
// three-step challenge is neither a direct contact nor a two-step one.
export function challenges(graph, length, local) {
  if (!Number.isInteger(length) || length < 3 || length > 6) return [];
  const list = [];
  for (const person of graph.people) {
    const start = person.id;
    const district = local ? person.district : null;
    const visited = new Set([start]);
    let layer = [start];
    for (let i = 0; i < length && layer.length; i++) {
      const next = [];
      for (const id of layer) {
        for (const edge of eligible(graph, id, district, visited)) {
          visited.add(edge.to);
          next.push(edge.to);
        }
      }
      layer = next;
    }
    for (const target of layer) {
      list.push({ start, target, length, district, options: eligible(graph, start, district, new Set()).length });
    }
  }
  return list.sort((a, b) => b.options - a.options || a.start - b.start || a.target - b.target);
}

export function chainState(graph, mission, route) {
  if (!Array.isArray(route) || route.length > mission.length) return null;
  const path = [mission.start];
  const visited = new Set(path);
  let minutes = 0;
  for (const id of route) {
    if (path.at(-1) === mission.target) return null;
    const edge = eligible(graph, path.at(-1), mission.district, visited).find(e => e.to === id);
    if (!edge) return null;
    path.push(id);
    visited.add(id);
    minutes += edge.minutes;
  }
  const at = path.at(-1);
  const left = mission.length - route.length;
  const choices = left && at !== mission.target ? eligible(graph, at, mission.district, visited) : [];
  const status = at === mission.target ? 'done' : choices.length ? 'open' : 'blocked';
  return { at, path, minutes, left, choices, status };
}

function fastest(graph, mission, path) {
  const state = chainState(graph, mission, path);
  if (state.status === 'done') return { route: path, minutes: state.minutes };
  let best;
  for (const choice of state.choices) {
    const result = fastest(graph, mission, [...path, choice.to]);
    if (result && (!best || result.minutes < best.minutes)) best = result;
  }
  return best;
}

export function playChain(graph, mission, saved) {
  let route = [];
  let cursor = 0;
  let best = null;
  const read = () => chainState(graph, mission, route.slice(0, cursor));
  function step(id) {
    if (!read().choices.some(c => c.to === id)) return false;
    route.splice(cursor, route.length, id);
    cursor++;
    const result = read();
    if (result.status === 'done' && (!best || result.minutes < best.minutes)) {
      best = { minutes: result.minutes, route: route.slice() };
    }
    return true;
  }
  function seek(n) {
    if (!Number.isInteger(n) || n < 0 || n > route.length) return false;
    cursor = n;
    return true;
  }
  function hint() {
    for (let n = cursor; n >= 0; n--) {
      const result = fastest(graph, mission, route.slice(0, n));
      if (result) return { rewind: cursor - n, next: result.route[n], finish: result.minutes };
    }
    return null;
  }
  if (saved !== undefined) {
    if (!Array.isArray(saved) || saved.length !== 3) return null;
    const [trail, position, proof] = saved;
    if (proof !== null) {
      if (chainState(graph, mission, proof)?.status !== 'done') return null;
      for (const id of proof) step(id);
      route = [];
      cursor = 0;
    }
    if (!chainState(graph, mission, trail) || !trail.length && !best) return null;
    for (const id of trail) step(id);
    if (!seek(position)) return null;
  }
  return {
    step, seek, hint,
    save: () => route.length || best ? [route.slice(), cursor, best?.route.slice() ?? null] : null,
    recall() {
      if (!best) return false;
      route = best.route.slice();
      return seek(route.length);
    },
    snapshot: () => ({ ...read(), redo: route.length - cursor, best: best?.minutes }),
  };
}

// Public stations repeat within a district. Alternate with a leisure
// point when two successive introductions share a station.
export function meetingLine(graph, mission, route) {
  const state = chainState(graph, mission, route);
  if (state?.status !== 'done') return null;
  const points = [];
  for (const id of state.path) {
    const places = graph.people[id].places;
    const place = places.find(p => !points.length || dist(p, points.at(-1)) > 10) ?? places[0];
    points.push(point(place));
  }
  return points;
}
