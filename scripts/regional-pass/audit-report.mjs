import { categories } from './audit-catalog.mjs';
import { compareNames, intersections, repeatedPaths } from './audit-overlap.mjs';
import { coverage, clusters, connections } from './audit-network.mjs';
import { meters, project } from './heritage-geo.mjs';

function labels(ko, en) {
  return typeof ko === 'string' && typeof en === 'string' &&
    /[가-힣]/.test(ko) && /[a-z]/i.test(en) && !/[가-힣]/.test(en);
}

function inspect(route) {
  const {id, name, en, source, area, category, stops} = route;
  if (!categories.includes(category) || !labels(name, en) || typeof source !== 'string' ||
      !source.trim() || typeof area !== 'string' || !/^[가-힣]+ [가-힣]+$/.test(area) ||
      !Array.isArray(stops) || stops.length < 2) {
    throw Error('Invalid journey metadata: ' + id);
  }
  let lengthM = 0;
  const points = [];
  for (const [index, stop] of stops.entries()) {
    const ref = id + '#' + index;
    if (!Array.isArray(stop) || !labels(stop[0], stop[1])) throw Error('Invalid labels: ' + ref);
    const [ko, en, lat, lon, day] = stop;
    if (category === 'delivery' && !(Number.isInteger(day) && day >= 1 && day <= 5)) {
      throw Error('Invalid market day: ' + ref);
    }
    let position;
    try {
      position = project(lat, lon);
    } catch (error) {
      throw Error(ref + ' ' + error.message, {cause: error});
    }
    const leg = index ? meters(points.at(-1), position) : 0;
    lengthM += leg;
    points.push({ref, id, index, category, area, ko, en, ...position, legM: Math.round(leg)});
  }
  return {id, name, en, source, category, area, lengthM, points};
}

export function audit({routes, reach}, {thresholdM = 5000, expected = []} = {}) {
  if (!routes.length) throw Error('Empty catalogue');
  const seen = new Set();
  const rows = routes.map(route => {
    const {id} = route;
    if (typeof id !== 'string' || !/^[a-z0-9-]+$/.test(id) || seen.has(id)) {
      throw Error('Invalid or duplicate journey ID: ' + id);
    }
    seen.add(id);
    return inspect(route);
  }).sort((a, b) => a.id < b.id ? -1 : 1);
  const points = rows.flatMap(row => row.points);
  const names = compareNames(points);
  const overlaps = intersections(points, reach);
  const repeats = repeatedPaths(rows);
  const links = connections(rows, thresholdM);
  const components = clusters(links);
  for (const [i, row] of rows.entries()) row.connection = links[i];
  const stats = coverage(rows, expected);
  const problems = [
    ...overlaps.filter(o => o.sameRoute).map(o => ({type: 'visit-overlap', refs: o.refs})),
    ...repeats.map(pair => ({type: 'duplicate-path', ...pair})),
  ];
  const byRef = new Map(points.map(p => [p.ref, p]));
  for (const [type, cases] of Object.entries({...names, overlaps})) {
    for (const [index, item] of cases.entries()) {
      for (const ref of item.refs) {
        const point = byRef.get(ref);
        (point.review ??= []).push(type + ':' + index);
      }
    }
  }
  for (const row of rows) row.lengthM = Math.round(row.lengthM);
  return {
    version: 1,
    method: {
      reach, thresholdM,
      units: 'Great-circle meters between checkpoints. Overlaps use projected game meters.',
      coverage: 'Journey departure or assigned district. Zero counts only for supplied comparison areas.',
      connectivity: 'End to start, excluding self. Proximity does not establish access.',
      reviews: 'Shared stops, aliases and same-name places need context. Indexes start at zero.',
    },
    problems, ...stats, names, overlaps, components, routes: rows,
  };
}

export function geojson(report, id) {
  const features = [];
  const location = p => [p.lon, p.lat];
  for (const row of report.routes) {
    if (id && row.id !== id) continue;
    const {id: route, name, en, source, area, category, lengthM, connection, points} = row;
    features.push({
      type: 'Feature', id: route,
      properties: {
        route, name, en, source, area, category, lengthM,
        nearestNext: connection.nearestNext?.id ?? null,
        gapM: connection.nearestNext?.meters ?? null,
        geometryMeaning: 'Checkpoint chords, not navigation',
      },
      geometry: {type: 'LineString', coordinates: points.map(location)},
    });
    for (const p of points) {
      features.push({
        type: 'Feature', id: p.ref,
        properties: {
          route, index: p.index, area, category, name: p.ko, en: p.en, source,
          legM: p.legM, review: p.review?.join(',') || '',
        },
        geometry: {type: 'Point', coordinates: location(p)},
      });
    }
  }
  if (!features.length) throw Error('Unknown journey: ' + id);
  return {type: 'FeatureCollection', features};
}
