// The reduced copy of the fetched restrictions kept in the repository (data/roads/osm-turns-kr.json.gz), so that the bake and
// its --check run without the network. One row a movement: [x, z (quarter metres), in, out, kind, relation id].
import { gunzipSync, gzipSync } from 'node:zlib';
import { SCALE } from '../../../public/traffic-ext/turn-rules/codec.js';
import { KINDS } from './parse.mjs';

export function encodeSnapshot(note, rules) {
  const rows = rules.map(r => [Math.floor(r.x * SCALE), Math.floor(r.z * SCALE), r.in, r.out, KINDS.indexOf(r.kind), r.id]);
  rows.sort((a, b) => a[5] - b[5] || a[2] - b[2] || a[3] - b[3]);
  return gzipSync(JSON.stringify({ ...note, kinds: KINDS, rows }), { level: 9 });
}
export function decodeSnapshot(bytes) {
  const { rows, kinds, ...note } = JSON.parse(gunzipSync(bytes));
  return { note, rules: rows.map(([x, z, a, b, k, id]) => ({ x: x / SCALE, z: z / SCALE, in: a, out: b, kind: kinds[k], id })) };
}
