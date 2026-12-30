// TAGO_SERVICE_KEY in environment. Example: node tools/tago/collect.mjs --city 25 --out work/tago --arrivals 4
// https://www.data.go.kr/data/15098529/openapi.do
// https://www.data.go.kr/data/15098534/openapi.do
// https://www.data.go.kr/data/15098530/openapi.do
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { createPlanner } from '../../public/app-ext/regional-transit/planner.js';
import { createClient } from './client.mjs';
import { normalizeCity, validateArrivals } from './normalize.mjs';

export async function collectCity(client, cityCode, arrivals = 0) {
  if (!/^\d{2,5}$/.test(cityCode) || !Number.isInteger(arrivals) || arrivals < 0 || arrivals > 100) {
    throw new Error('Expected a TAGO city code and 0 to 100 arrival samples');
  }
  const cities = await client.read('cities');
  const city = cities.find(row => String(row.citycode) === cityCode);
  if (!city?.cityname) throw new Error('Unknown TAGO city');
  const routes = await client.read('routes', { cityCode });
  if (!routes.length) throw new Error('TAGO returned no routes');
  const stations = await client.read('stations', { cityCode });
  for (const route of routes) {
    const routeId = String(route.routeid ?? '').trim();
    if (!routeId) throw new Error('Missing TAGO route ID');
    route.rows = await client.read('sequence', { cityCode, routeId });
  }
  const { pack, report } = normalizeCity({ cityCode, name: city.cityname, routes, stations });
  if (!pack.routes.length) throw new Error('No complete TAGO sequences');
  createPlanner(pack);
  const samples = [];
  const count = Math.min(arrivals, pack.stops.length);
  for (let i = 0; i < count; i++) {
    const nodeId = pack.stops[Math.floor(i * pack.stops.length / count)].id;
    const rows = await client.read('arrivals', { cityCode, nodeId });
    samples.push({ nodeId, rows });
  }
  report.arrivals = validateArrivals(pack, samples);
  report.requests = client.requests;
  report.fetchedAt = new Date().toISOString();
  return { pack, report };
}

async function main() {
  const { values } = parseArgs({ options: {
    city: { type: 'string' }, out: { type: 'string', default: 'work/tago' },
    arrivals: { type: 'string', default: '0' }, list: { type: 'boolean' }
  } });
  const client = createClient();
  if (values.list) {
    for (const city of await client.read('cities')) console.log(city.citycode, city.cityname);
    return;
  }
  const { pack, report } = await collectCity(client, values.city, Number(values.arrivals));
  await mkdir(values.out, { recursive: true });
  const base = join(values.out, pack.id);
  await writeFile(base + '.audit.json', JSON.stringify(report, null, 2) + '\n');
  await writeFile(base + '.json', JSON.stringify(pack) + '\n');
  console.log(pack.id, pack.routes.length, 'variants,', pack.stops.length, 'stops,',
    report.rejected.length, 'rejected,', report.requests, 'requests');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => {
    console.error(error.code === 'ERR_PARSE_ARGS_UNKNOWN_OPTION' ? 'Invalid TAGO options' : error.message);
    process.exitCode = 1;
  });
}
