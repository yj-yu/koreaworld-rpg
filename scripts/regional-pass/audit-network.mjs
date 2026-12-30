import { meters } from './heritage-geo.mjs';
import { categories } from './audit-catalog.mjs';

// Directed end-to-start proximity only. This cannot determine whether two
// islands are linked, whether road access exists or whether services connect.
export function connections(routes, thresholdM) {
  if (!Number.isFinite(thresholdM) || thresholdM <= 0) throw RangeError('Invalid connection distance');
  const nodes = routes.map(route => ({
    id: route.id, next: [], previous: [], nearestNext: null, nearestPrevious: null,
  }));
  function consider(node, key, other, distance) {
    if (node[key] && node[key].meters <= distance) return;
    node[key] = {id: other.id, meters: distance};
  }
  for (const [i, origin] of routes.entries()) {
    const end = origin.points.at(-1);
    for (const [j, destination] of routes.entries()) {
      if (i === j) continue;
      const distance = meters(end, destination.points[0]);
      consider(nodes[i], 'nearestNext', destination, distance);
      consider(nodes[j], 'nearestPrevious', origin, distance);
      if (distance <= thresholdM) {
        nodes[i].next.push(destination.id);
        nodes[j].previous.push(origin.id);
      }
    }
  }
  for (const node of nodes) {
    for (const candidate of [node.nearestNext, node.nearestPrevious]) {
      if (candidate) candidate.meters = Math.round(candidate.meters);
    }
  }
  return nodes;
}

// These are weak components: grouping is helpful for finding isolated
// clusters, while each node's next/previous lists preserve play direction.
export function clusters(nodes) {
  const byId = new Map(nodes.map(node => [node.id, node]));
  const visited = new Set();
  const parts = [];
  for (const node of nodes) {
    if (visited.has(node.id)) continue;
    const part = [];
    const queue = [node.id];
    visited.add(node.id);
    for (const current of queue) {
      part.push(current);
      const {next, previous} = byId.get(current);
      for (const id of [...next, ...previous]) {
        if (visited.has(id)) continue;
        visited.add(id);
        queue.push(id);
      }
    }
    parts.push(part);
  }
  return parts.sort((a, b) => b.length - a.length);
}

function aggregate(rows) {
  const counts = Object.fromEntries(categories.map(category => [category, 0]));
  const coords = new Set();
  let length = 0, visits = 0, exits = 0, entries = 0;
  for (const row of rows) {
    counts[row.category]++;
    length += row.lengthM;
    visits += row.points.length;
    for (const p of row.points) coords.add([p.lat, p.lon].join());
    if (row.connection.next.length) exits++;
    if (row.connection.previous.length) entries++;
  }
  return {
    routes: rows.length, visits, uniqueLocations: coords.size, lengthM: Math.round(length),
    counts, categories: Object.values(counts).filter(Boolean).length,
    withNext: exits, withPrevious: entries,
  };
}

function areas(rows, key, expected) {
  const groups = new Map(expected.map(area => [area, []]));
  for (const row of rows) {
    const area = key(row.area);
    if (!groups.has(area)) groups.set(area, []);
    groups.get(area).push(row);
  }
  return [...groups].map(([area, group]) => {
    const totals = aggregate(group);
    const flags = [];
    if (!group.length) flags.push('uncovered');
    else {
      if (group.length === 1) flags.push('single-route');
      if (totals.categories === 1) flags.push('single-category');
      if (!totals.withNext) flags.push('no-onward-link');
      if (!totals.withPrevious) flags.push('no-inbound-link');
    }
    return {area, ...totals, flags};
  }).sort((a, b) => a.routes - b.routes || a.categories - b.categories ||
    a.withNext - b.withNext || (a.area < b.area ? -1 : 1));
}

export function coverage(rows, expected = []) {
  if (!Array.isArray(expected) || expected.some(a => typeof a !== 'string' || !/^[가-힣]+ [가-힣]+$/.test(a))) {
    throw Error('Expected an array of Korean province and district names');
  }
  const province = area => area.split(' ')[0];
  const districts = areas(rows, area => area, expected);
  const provinces = areas(rows, province, expected.map(province));
  return {total: aggregate(rows), districts, provinces};
}
