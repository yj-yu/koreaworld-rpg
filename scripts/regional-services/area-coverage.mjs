import { duplicateReview } from './duplicate-places.mjs';

// Use only the spatial index. The Korean and Latin indexes refer to the
// same places, and counting them as independent observations triples totals.
export function auditAreas(catalog, readPage, boundaries) {
  const { nearby, areas } = catalog;
  if (!Array.isArray(areas) || areas.length < 2 || areas[0] !== '' ||
      areas.slice(1).some(name => typeof name !== 'string' || !name.trim()) ||
      new Set(areas).size !== areas.length) throw Error('Invalid district name table');
  if (boundaries && (boundaries.names.length !== areas.length ||
      areas.some((name, i) => boundaries.names[i] !== name))) throw Error('District table differs from snapshot');
  const kinds = Object.keys(nearby).sort();
  if (!kinds.length || kinds.some(k => !/^[a-z][a-z0-9_]*$/.test(k))) throw Error('Invalid categories');
  const makeCounts = () => Object.fromEntries(kinds.map(kind => [kind, 0]));
  const totals = makeCounts();
  const districts = areas.map((name, id) => ({ id, name, count: 0, byKind: makeCounts() }));
  const read = new Set();
  const review = duplicateReview();
  let count = 0;
  for (const kind of kinds) {
    for (const [left, top, right, bottom, hash] of nearby[kind]) {
      if (!/^[a-f0-9]{20}$/.test(hash) || read.has(hash)) throw Error('Invalid or repeated spatial page ' + hash);
      read.add(hash);
      if (![left, top, right, bottom].every(Number.isFinite) || left > right || top > bottom) {
        throw Error('Invalid spatial bounds for ' + hash);
      }
      const rows = readPage(hash);
      if (!Array.isArray(rows) || !rows.length) throw Error('Empty spatial page ' + hash);
      for (const row of rows) {
        const [name, x, z, type, id] = row;
        if (type !== kind || typeof name !== 'string' || !name.trim() ||
            !Number.isFinite(x) || !Number.isFinite(z) || x < left || x > right || z < top || z > bottom) {
          throw Error('Unexpected destination in ' + hash);
        }
        if (!Number.isInteger(id) || id < 0 || id >= areas.length) throw Error('Invalid district ID in ' + hash);
        if (boundaries && boundaries.at(x, z) !== id) throw Error('District assignment changed for ' + name);
        count++;
        totals[kind]++;
        districts[id].count++;
        districts[id].byKind[kind]++;
        review.add(row);
      }
    }
  }
  const unassigned = districts.shift();
  const gaps = Object.fromEntries(kinds.map(kind =>
    [kind, districts.filter(d => !d.byKind[kind]).map(d => d.name)]));
  for (const district of districts) {
    district.missing = kinds.filter(kind => !district.byKind[kind]);
  }
  const noCoverage = districts.filter(d => d.count === 0).map(d => d.name);
  return {
    count, assigned: count - unassigned.count, totals, unassigned, districts, noCoverage, gaps,
    review: review.result()
  };
}
