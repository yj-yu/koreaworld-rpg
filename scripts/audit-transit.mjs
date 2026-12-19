#!/usr/bin/env node
// Audit the actual deployed files without a network connection or raw data.
// node scripts/audit-transit.mjs [--json] [--public=public]
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { decTimes, encTimes, stnKey } from '../public/journey/seoul-transit-core.js';

const files = {
  seoul: 'subway-stations', regional: 'regional-transit', rail: 'seoul-subway-real',
  bus: 'seoul-bus-real', national: 'korea-bus-stops',
};
const list = Array.isArray, int = Number.isSafeInteger;
const record = x => x && typeof x === 'object' && !list(x);
const text = x => typeof x === 'string' && x.trim().length > 0;
const rows = x => list(x) && x.length > 0;
const unique = xs => new Set(xs).size === xs.length;
const count = v => int(v) && v >= 0;
const arc = (a, b) => a + '>' + b;
const pair = (a, b) => a < b ? arc(a, b) : arc(b, a);
const metric = (a, b) => Math.hypot((a.lat - b.lat) * 111200, (a.lon - b.lon) * 111200 * Math.cos((a.lat + b.lat) * Math.PI / 360));
const refList = str => typeof str === 'string' && /^(?:0|[1-9]\d*)(?:,(?:0|[1-9]\d*))*$/.test(str) ? str.split(',').map(Number) : [];

function auditNetwork({ seoul, regional }, { check, stats, warnings }) {
  const stations = new Map(), graph = new Map(), directed = new Map(), longLinks = [];
  for (const [scope, data] of Object.entries({ seoul, regional })) {
    const file = files[scope];
    if (!check(rows(data?.stations) && record(data.lines) && record(data.links) && record(data.seconds), 'network.shape', file)) continue;
    check(text(data.stationsSource || data.source), 'network.source', file);
    stats[scope + 'Stations'] = data.stations.length;
    for (const [i, s] of data.stations.entries()) {
      const where = file + '.stations[' + i + ']';
      if (!check(text(s?.id) && text(s.name) && rows(s.lines) && s.lines.every(text), 'station.shape', where)) continue;
      check(!stations.has(s.id), 'station.duplicate', where, s.id);
      check(Number.isFinite(s.lat) && s.lat >= 33 && s.lat <= 39 && Number.isFinite(s.lon) && s.lon >= 124 && s.lon <= 132, 'station.coordinates', where, s.id);
      check(unique(s.lines) && s.lines.every(l => Object.hasOwn(data.lines, l)), 'station.lines', where, s.id);
      if (scope === 'regional') {
        check(text(s.region) && [0, 1].includes(s.est), 'station.region', where, s.id);
        if (s.est === 1) stats.regionalEstimatedLocations++;
      }
      stations.set(s.id, s);
    }
    for (const group of ['links', 'seconds', 'oneWay', 'branch', 'turnback', 'coverageEnds']) {
      if (data[group] == null) continue;
      if (!check(record(data[group]), 'line.metadata', file, group)) continue;
      for (const l of Object.keys(data[group])) check(Object.hasOwn(data.lines, l), 'line.unknown', file + '.' + group, l);
    }
    for (const [l, line] of Object.entries(data.lines)) {
      const where = file + '.lines.' + l, links = data.links[l], seconds = data.seconds[l];
      if (!check(line?.id === l && text(line.name) && /^#[\da-f]{6}$/i.test(line.color) && rows(links), 'line.shape', where)) continue;
      check(list(seconds) && seconds.length === links.length && seconds.every(count), 'line.seconds', where);
      if (list(seconds)) stats[scope + 'MissingSeconds'] += seconds.filter(t => t === 0).length;
      if (scope === 'regional') {
        check(['metro', 'bus'].includes(line.mode) && text(line.region), 'line.mode', where);
        if (line.mode === 'bus') stats.regionalBusServices++;
        if (line.partial) stats.partialServices++;
        if (line.estimatedSeconds) stats.estimatedTimeServices++;
        for (const field of ['partial', 'estimatedSeconds']) {
          if (Object.hasOwn(line, field)) check(typeof line[field] === 'boolean', 'line.flag', where, field);
        }
        check(list(line.hours) && line.hours.length === 3 && line.hours.every(h => list(h) && h.length === 4 &&
          h.every(Number.isFinite) && h[0] >= 0 && h[0] <= h[1] && h[1] < 1620 && h[2] > 0 && h[3] > 0), 'line.hours', where);
      }
      if (!graph.has(l)) { graph.set(l, new Map()); directed.set(l, new Set()); }
      const nodes = graph.get(l), arcs = directed.get(l);
      const connect = (a, b) => {
        if (!nodes.has(a)) nodes.set(a, new Set());
        nodes.get(a).add(b);
      };
      const pairs = new Set(), oneWay = new Set();
      for (const [field, len] of [['oneWay', 2], ['branch', 2], ['turnback', 3]]) {
        const markers = data[field]?.[l] ?? [];
        if (!check(list(markers), 'line.markers', where, field)) continue;
        const seen = new Set();
        for (const item of markers) {
          if (!check(list(item) && item.length === len && item.every(text) && unique(item), 'line.marker', where, field)) continue;
          check(!seen.has(item.join()), 'line.duplicateMarker', where, field);
          seen.add(item.join());
          if (field === 'oneWay') oneWay.add(arc(...item));
        }
      }
      for (const [i, link] of links.entries()) {
        const location = where + '.links[' + i + ']';
        if (!check(list(link) && link.length === 2 && link.every(text) && unique(link), 'link.shape', location)) continue;
        const [a, b] = link;
        if (!check(link.every(id => stations.get(id)?.lines.includes(l)), 'link.membership', location, link.join())) continue;
        // A long non-stop service can be intentional. Flag for review without dropping the link.
        if (metric(stations.get(a), stations.get(b)) > 30000) longLinks.push(location);
        check(!nodes.get(a)?.has(b), 'link.duplicate', location, link.join());
        pairs.add(arc(a, b));
        connect(a, b); connect(b, a);
        arcs.add(arc(a, b));
        if (!oneWay.has(arc(a, b))) arcs.add(arc(b, a));
      }
      for (const a of oneWay) check(pairs.has(a), 'link.direction', where, a);
      for (const field of ['branch', 'turnback']) {
        const markers = data[field]?.[l];
        if (list(markers)) for (const m of markers) if (list(m) && m.every(text))
          check(m.slice(1).every((b, i) => nodes.get(m[i])?.has(b)), 'link.junction', where, m.join());
      }
      if (line.mode === 'bus') {
        const seq = line.stops;
        check(rows(seq) && seq.length === links.length + 1 && unique(seq) && line.towards === seq.at(-1) &&
          links.every((e, i) => e?.[0] === seq[i] && e?.[1] === seq[i + 1] && oneWay.has(arc(seq[i], seq[i + 1]))), 'bus.direction', where);
      }
      stats[scope + 'Links'] += links.length;
    }
  }
  if (longLinks.length) warnings.push({ code: 'link.over30km', count: longLinks.length, examples: longLinks.slice(0, 5) });
  // Audit after joining the shared lines at Seoul's boundary with Incheon.
  for (const [l, nodes] of graph) {
    const reached = new Set([...nodes.keys()].slice(0, 1));
    for (const a of reached) for (const b of nodes.get(a)) reached.add(b);
    check(reached.size === nodes.size, 'line.disconnected', l, [...nodes.keys()].filter(id => !reached.has(id)).slice(0, 5).join());
  }
  const ends = new Set();
  for (const [l, ids] of Object.entries(seoul?.coverageEnds || {})) {
    if (!check(list(ids) && ids.every(text) && unique(ids), 'boundary.shape', l)) continue;
    for (const id of ids) {
      check(stations.get(id)?.lines.includes(l) && !graph.get(l)?.has(id), 'boundary.invalid', l, id);
      ends.add(l + '/' + id);
    }
  }
  stats.boundaryMemberships = ends.size;
  for (const [id, s] of stations) {
    check(s.lines.some(l => graph.get(l)?.has(id)), 'station.isolated', id);
    for (const l of s.lines) check(graph.get(l)?.has(id) || ends.has(l + '/' + id), 'station.unlinked', id, l);
  }
  const walks = new Set();
  if (check(list(regional?.walks), 'walks.shape', files.regional)) for (const w of regional.walks) {
    if (!check(list(w) && w.length === 2 && unique(w) && w.every(id => stations.has(id)), 'walk.stops', files.regional)) continue;
    check(!walks.has(pair(...w)) && metric(...w.map(id => stations.get(id))) <= 702, 'walk.connection', files.regional, w.join());
    walks.add(pair(...w));
  }
  stats.walkTransfers = walks.size;
  return { stations, directed, local: seoul?.links };
}

function auditRail(data, network, { check, stats }) {
  if (!check(record(data?.st) && rows(data.runs), 'rail.shape', files.rail)) return;
  const { stations, directed } = network, covered = new Set(), identities = new Set();
  for (const [k, v] of Object.entries(data.st)) {
    const line = k.split('|')[0], s = stations.get(v?.id);
    check(s?.lines.includes(line) && k === line + '|' + stnKey(s.name), 'rail.station', k, v?.id);
    if (v?.on != null || v?.off != null) {
      check([v.on, v.off].every(x => list(x) && x.length === 24 && x.every(count)), 'rail.profile', k);
      stats.railProfiles++;
    }
  }
  for (const [i, r] of data.runs.entries()) {
    const where = files.rail + '.runs[' + i + ']';
    if (!check(list(r) && r.length === 4 && directed.has(r[0]) && [1,2,3].includes(r[1]) && rows(r[2]) && r[2].length >= 2 && rows(r[3]), 'rail.pattern', where)) continue;
    const [l, day, stops, clocks] = r;
    for (const [k, id] of stops.entries()) {
      const s = stations.get(id);
      check(s && data.st[l + '|' + stnKey(s.name)]?.id === id, 'rail.stop', where, id);
      if (!k || !text(id) || !text(stops[k - 1])) continue;
      const a = arc(stops[k - 1], id);
      check(directed.get(l).has(a), 'rail.direction', where, a);
      covered.add([l, day, a].join());
    }
    let prev;
    for (const [j, encoded] of clocks.entries()) {
      const location = where + '.trips[' + j + ']';
      if (!check(text(encoded) && /^[0-9a-z]{3}(?:[0-9a-z]|~[0-9a-z]{3})*$/.test(encoded), 'rail.encoding', location)) continue;
      const times = decTimes(encoded);
      check(times.length === stops.length && encTimes(times) === encoded &&
        times[0] >= 180 * 12 && times.at(-1) < 1620 * 12, 'rail.times', location);
      check(!prev || times.every((t, n) => t >= prev[n]), 'rail.order', location);
      prev = times;
      const key = JSON.stringify([l, day, stops, encoded]);
      check(!identities.has(key), 'rail.duplicate', location);
      identities.add(key);
      stats.trainRuns++;
    }
  }
  // Only Seoul 1..9 use the local train CSV. Neighboring cities have separate service windows.
  for (const [l, edges] of Object.entries(network.local || {})) if (/^[1-9]$/.test(l) && list(edges)) {
    for (const e of edges) if (list(e) && e.every(text)) for (const a of [arc(e[0], e[1]), arc(e[1], e[0])]) {
      if (!directed.get(l)?.has(a)) continue;
      for (const day of [1, 2, 3]) check(covered.has([l, day, a].join()), 'rail.missingService', l, day + '/' + a);
    }
  }
}

function auditBus(data, { check, stats, warnings }) {
  if (!check(rows(data?.routes) && rows(data.stops), 'bus.shape', files.bus)) return;
  const refs = data.stops.map(() => new Set()), numbers = new Set(), unknown = [];
  stats.busStops = data.stops.length;
  stats.busRoutes = data.routes.length;
  for (const [i, route] of data.routes.entries()) {
    const where = files.bus + '.routes[' + i + ']';
    if (!check(list(route) && route.length === 9, 'bus.route', where)) continue;
    const [no, type, term, first, last, from, to, raw, duration] = route;
    check(text(no) && !numbers.has(no), 'bus.number', where, no);
    numbers.add(no);
    check(text(from) && text(to) && count(type) && count(term) && count(duration), 'bus.service', where);
    if (first === null && last === null) unknown.push(no);
    else check(count(first) && first < 1440 && int(last) && last >= first && last - first <= 1440, 'bus.clock', where);
    const seq = refList(raw);
    // A return visit to a stop is legal. Visiting it twice in succession is not.
    check(seq.length >= 2 && seq.every((id, n) => id < refs.length && seq[n - 1] !== id), 'bus.sequence', where);
    for (const id of seq) refs[id]?.add(i);
  }
  stats.busUnknownHours = unknown.length;
  if (unknown.length) warnings.push({ code: 'bus.hoursUnavailable', count: unknown.length, examples: unknown.slice(0, 5) });
  for (const [i, s] of data.stops.entries()) {
    const where = files.bus + '.stops[' + i + ']';
    if (!check(list(s) && s.length === 9, 'bus.stop', where)) continue;
    const [x, z, name, ars, routes, on, off, p, q] = s;
    check(Number.isFinite(x) && Number.isFinite(z) && Math.abs(x) < 100000 && Math.abs(z) < 70000, 'bus.coordinates', where);
    check(text(name) && typeof ars === 'string' && /^\d*$/.test(ars), 'bus.label', where);
    const actual = refList(routes);
    check(actual.length && unique(actual) && actual.length === refs[i].size && actual.every(r => refs[i].has(r)), 'bus.references', where);
    for (const [total, shape] of [[on, p], [off, q]]) {
      check(count(total) && (shape === '' && total === 0 || typeof shape === 'string' && /^[a-z0-9]{24}$/.test(shape) && shape.includes('z')), 'bus.profile', where);
    }
    if (p || q) stats.busProfiles++;
  }
}

function auditTiles(index, tiles, { check, stats, warnings }) {
  if (!check(text(index?.src) && rows(index.k) && !(index.k.length % 2) && index.k.every(int), 'tile.index', files.national)) return;
  const expected = new Set(), seen = new Set(), duplicates = [];
  for (let i = 0; i < index.k.length; i += 2) {
    const gx = index.k[i], gz = index.k[i + 1], file = 'bs_' + gx + '_' + gz + '.json';
    check(!expected.has(file), 'tile.duplicate', file);
    expected.add(file);
    const group = tiles.get(file);
    if (!check(rows(group), 'tile.missing', file)) continue;
    for (const [j, tuple] of group.entries()) {
      const where = file + '[' + j + ']';
      if (!check(list(tuple) && tuple.length === 7 && tuple.slice(0, 4).every(int) && tuple.slice(4).every(x => typeof x === 'string'), 'tile.row', where)) continue;
      const [x, z, tx, tz] = tuple;
      // Units are decimeters. The tile uses the original OSM point, before the shift to the curb.
      check(Math.abs(x - (gx + .5) * 160000) <= 81000 && Math.abs(z - (gz + .5) * 160000) <= 81000, 'tile.bounds', where);
      check(Math.abs(Math.hypot(tx, tz) - 1000) <= 1, 'tile.heading', where);
      const key = JSON.stringify(tuple);
      if (seen.has(key)) duplicates.push(where);
      seen.add(key);
      stats.shelterRows++;
    }
  }
  for (const file of tiles.keys()) check(expected.has(file), 'tile.unlisted', file);
  stats.tiles = expected.size;
  if (duplicates.length) warnings.push({ code: 'tile.repeatedRows', count: duplicates.length, examples: duplicates.slice(0, 5) });
}

export function auditTransit(data, tiles = new Map()) {
  const report = { ok: false, stats: { seoulLinks: 0, regionalLinks: 0, seoulMissingSeconds: 0, regionalMissingSeconds: 0,
    regionalEstimatedLocations: 0, partialServices: 0, estimatedTimeServices: 0, regionalBusServices: 0,
    trainRuns: 0, railProfiles: 0, busProfiles: 0, shelterRows: 0 }, errorCount: 0, errors: [], warnings: [] };
  const check = (ok, code, path, detail) => {
    if (!ok && ++report.errorCount <= 100) report.errors.push({ code, path, detail });
    return !!ok;
  };
  const ctx = { stats: report.stats, warnings: report.warnings, check };
  for (const k of ['bus', 'rail']) {
    const d = data[k];
    check(text(d?.src) && /^\d{4}(0[1-9]|1[0-2])$/.test(d.ym) && list(d.q) && d.q.length === 3 &&
      d.q.every((v, i) => count(v) && (!i || v >= d.q[i - 1])), 'service.metadata', files[k]);
  }
  auditRail(data.rail, auditNetwork(data, ctx), ctx);
  auditBus(data.bus, ctx);
  auditTiles(data.national, tiles, ctx);
  report.ok = report.errorCount === 0;
  return report;
}

export function auditDirectory(root) {
  function json(file) {
    try { return JSON.parse(readFileSync(join(root, file), 'utf8')); }
    catch (err) { throw new Error(file + ' (' + (err.code || 'invalid JSON') + ')'); }
  }
  const data = Object.fromEntries(Object.entries(files).map(([k, name]) => [k, json('data/' + name + '.json')]));
  const names = readdirSync(join(root, 'korea')).filter(n => /^bs_-?\d+_-?\d+\.json$/.test(n)).sort();
  return auditTransit(data, new Map(names.map(n => [n, json('korea/' + n)])));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const args = process.argv.slice(2);
  let result;
  try {
    if (args.some(a => a !== '--json' && !/^--public=.+/.test(a))) throw Error('Usage: node scripts/audit-transit.mjs [--json] [--public=public]');
    result = auditDirectory(args.find(a => a.startsWith('--public='))?.slice(9) || fileURLToPath(new URL('../public/', import.meta.url)));
  } catch (err) {
    result = { ok: false, errorCount: 1, errors: [{ code: 'audit.input', detail: err.message }], warnings: [], stats: {} };
  }
  if (args.includes('--json')) console.log(JSON.stringify(result));
  else {
    console.log(result.ok ? '[PASS]' : '[FAIL]', 'Transit audit', result.stats);
    for (const issue of result.warnings) console.warn('[WARN]', issue.code, issue.count, issue.examples.join(', '));
    for (const issue of result.errors) console.error(issue.code, issue.path || '', issue.detail ?? '');
    if (result.errorCount) console.error(result.errorCount, 'errors');
  }
  if (!result.ok) process.exitCode = 1;
}
