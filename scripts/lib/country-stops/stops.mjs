// The bus stops outside Seoul as the game has them, public/korea/bs_{gx}_{gz}.json (scripts/build-korea-bus-stops.mjs): { x, z, name } in metres, in a fixed order.
import fs from 'node:fs';
import path from 'node:path';

const DIR = path.resolve(import.meta.dirname, '../../../public/korea');
const HOME = 13000; // the area of Seoul, public/countryside/index.js

let list = null;
export function koreaStops() {
  list ||= fs.readdirSync(DIR).filter(f => /^bs_-?\d+_-?\d+\.json$/.test(f)).sort()
    .flatMap(f => JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')).map(([x, z, , , name]) => ({ x: x / 10, z: z / 10, name })))
    .filter(s => Math.hypot(s.x, s.z) > HOME)
    .sort((a, b) => a.x - b.x || a.z - b.z || (a.name < b.name ? -1 : 1));
  return list;
}
