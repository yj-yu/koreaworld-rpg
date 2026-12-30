// The waters beside each mapped dam (data/grounds/dam-waters.json.gz, scripts/fetch-dam-waters.py)
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

const FILE = new URL('../../../../data/grounds/dam-waters.json.gz', import.meta.url);

function points(line) {
  let [x, z] = [0, 0];
  return Array.from({ length: line.length / 2 }, (_, i) => [(x += line[2 * i]) / 10, (z += line[2 * i + 1]) / 10]);
}

/** { id: { name, waters: [{ kind, name, area, probes: [[x, z] ...], pieces: [[outline, hole ...] ...] }] } }, the largest water first */
export function readWaters() {
  const { rows } = JSON.parse(gunzipSync(readFileSync(FILE)));
  for (const row of Object.values(rows)) {
    row.waters = row.waters.map(({ rings, probes, ...w }) => ({ ...w, probes: points(probes), pieces: rings.map(piece => piece.map(points)) }));
  }
  return rows;
}
