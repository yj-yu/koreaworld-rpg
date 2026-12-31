// Refresh only the national platform identities without downloading or
// reinterpreting the historical municipal and Wikipedia route material.
import { readFileSync } from 'node:fs';
import { writeCity } from './lib.mjs';
import { platformRoutes } from './cities/gangwon-platforms.mjs';

for (const slug of ['hongcheon', 'taebaek']) {
  const path = new URL('../../data/bus/routes/gangwon/' + slug + '.json', import.meta.url);
  const { city, sources, stops, routes } = JSON.parse(readFileSync(path));
  for (const code of ['15150451', '15067528']) {
    if (!sources.some(s => s.url === 'https://www.data.go.kr/data/' + code + '/fileData.do')) {
      throw Error('Review source for ' + slug + ' ' + code);
    }
  }
  const points = stops.map(([id, name, lat, lon]) => ({ id, name, lat, lon }));
  const input = routes.map(r => ({ ...r, stops: r.stops.map(i => points[i]) }));
  const updated = platformRoutes(slug, input);
  const changed = updated.filter((r, i) => r !== input[i]);
  console.log(slug, changed.length, 'routes with different terminal platforms');
  if (!changed.length) continue;
  if (process.argv.includes('--check')) throw Error('Stale terminal platform in ' + slug);
  writeCity('gangwon', slug, { city, sources, routes: updated });
}
