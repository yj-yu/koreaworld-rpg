import { readFileSync } from 'node:fs';
import { xz } from '../lib/korea-cells.mjs';
import { loadAreas } from '../regional-services/areas.mjs';

const areas = loadAreas();
const output = [];
for (const row of JSON.parse(readFileSync(0, 'utf8'))) {
  const [lat, lon] = row;
  const district = areas.at(...xz(lon / 1e6, lat / 1e6));
  const name = areas.names[district];
  if (district && name && !name.startsWith('서울')) output.push([...row, name]);
}
process.stdout.write(JSON.stringify(output));
