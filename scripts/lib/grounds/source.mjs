// The mapped grounds as scripts/fetch-overture-grounds.py wrote them (data/grounds/<group>.json.gz)
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

const DIR = new URL('../../../data/grounds/', import.meta.url);

/** { id, kind, tags, points: [[x, z] ...] in metres, closed ring for areas (last point not repeated) } */
export function readGrounds(group) {
  const { source, release, rows } = JSON.parse(gunzipSync(readFileSync(new URL(group + '.json.gz', DIR))));
  return {
    source, release,
    items: rows.map(([id, kind, tags, line]) => {
      let [x, z] = [0, 0];
      return { id, kind, tags, points: Array.from({ length: line.length / 2 }, (_, i) => [(x += line[2 * i]) / 10, (z += line[2 * i + 1]) / 10]) };
    }),
  };
}
