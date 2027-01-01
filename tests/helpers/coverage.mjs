import assert from 'node:assert/strict';

// Explicit opt-in only. Direct file runs and the manual full suite use all sites.
export const sampled = ['pr', 'nightly'].includes(process.env.KOOP_TEST_SCOPE);

export function representativeStations(stations) {
  if (!sampled) return stations;
  return ['서울역', '강남', '성수', '여의도'].map(name => {
    const station = stations.find(s => s.name === name);
    assert.ok(station, 'Missing station fixture ' + name);
    return station;
  });
}

// Spread the probes across the dataset, including both endpoints.
export function spread(items, count) {
  assert.ok(Number.isInteger(count) && count >= 2, 'sample must include both endpoints');
  if (!sampled || items.length <= count) return items;
  return Array.from({ length: count }, (_, i) => items[Math.round(i * (items.length - 1) / (count - 1))]);
}
