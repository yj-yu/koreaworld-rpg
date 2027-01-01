import { readFileSync } from 'node:fs';
import { metres } from './districts.mjs';

// The road refit moved some stop pins while retaining the same three
// deliveries. Reuse the original point only for the offline save digest.
// The playable itinerary always contains the current tile coordinates.
const origins = new Map();
const source = new URL('./stop-origins.json', import.meta.url);
for (const [district,name,lat,lon] of JSON.parse(readFileSync(source,'utf8'))) {
  const key = district + '/' + name;
  if (origins.has(key)) throw new Error('Ambiguous mail stop origin: ' + key);
  origins.set(key,{lat,lon});
}

export function identityPoint(district,stop) {
  const original = origins.get(district + '/' + stop.name);
  const point = original && metres(original,stop) <= 60 ? original : stop;
  return [stop.name,point.lat,point.lon];
}
