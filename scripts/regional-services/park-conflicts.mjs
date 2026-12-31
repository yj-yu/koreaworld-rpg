import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { edgeDistance } from './area-distance.mjs';
import { xz } from '../lib/korea-cells.mjs';

const read = path => readFileSync(new URL('../../data/places/' + path, import.meta.url));

export function parkConflicts(group, areas) {
  const evidence = JSON.parse(readFileSync(new URL('./park-review.json', import.meta.url)));
  if (group.url !== 'https://www.data.go.kr/data/15012890/standard.do' ||
      group.license !== '이용허락범위 제한 없음' || evidence.length !== 9) throw Error('Review park provenance');
  const { districts } = JSON.parse(gunzipSync(read('regional-areas.json.gz'), { maxOutputLength: 16 << 20 }));
  const ids = new Set();
  const conflicts = new Map();
  for (const [id, date, name, lat, lon] of evidence) {
    const district = districts.find(([code]) => code === id.slice(0, 5));
    if (!district || ids.has(id) || !/^\d{5}-\d{5}$/.test(id) ||
        new Date(date).toISOString().slice(0, 10) !== date) throw Error('Review park identifier ' + id);
    ids.add(id);
    const [, expected, shapes] = district;
    const match = r => r[0] === name && r[1] === lat && r[2] === lon;
    const row = group.rows.findIndex(match);
    if (row < 0 || row !== group.rows.findLastIndex(match)) throw Error('Review archived park ' + id);
    const [x, z] = xz(lon, lat);
    const projected = areas.names[areas.at(x, z)];
    const actual = areas.names[areas.at(Math.round(x), Math.round(z))];
    const gap = edgeDistance(x, z, shapes);
    if (!actual || actual !== projected || expected === actual ||
        !Number.isFinite(gap) || gap <= 2000 || conflicts.has(row)) throw Error('Review park conflict ' + id);
    conflicts.set(row, { id, date, name, actual, expected, gap: Math.round(gap) });
  }
  return conflicts;
}

// The same park can be returned by name, proximity, or a sports activity.
// Retain its exact source row for deterministic partitioning. Never suppress
// a namesake, or a different venue that happens to occupy the same metre.
export function rejectedParks(rows, areas) {
  const group = JSON.parse(read('portal-leisure.json')).groups.park;
  const matches = parkConflicts(group, areas);
  const rejected = new Set();
  for (const [i] of matches) {
    const [name, lat, lon] = group.rows[i];
    const [x, z] = xz(lon, lat).map(Math.round);
    const hit = rows.filter(r => r[0] === name && r[1] === x && r[2] === z && r[3] === 'park');
    if (hit.length !== 1) throw Error('Review ambiguous or stale park evidence ' + name);
    rejected.add(hit[0]);
  }
  return rejected;
}
