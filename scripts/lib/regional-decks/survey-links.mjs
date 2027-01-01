// Lane links (A2) of the NGII HD road map with their heights, from the survey-3d folder of the data-hdmap branch.
// Heights are metres of the source. Its vertical datum is unverified, so callers may only use differences between them.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';

// RoadType, table 9.17 of the source: what the lane runs on.
export const ORDINARY = 1, TUNNEL = 2, BRIDGE = 3, UNDERPASS = 4, ELEVATED = 5;
export const isRaised = type => type === BRIDGE || type === ELEVATED;

export function surveyReader({ root, ref = 'origin/data-hdmap' } = {}) {
  const read = file => root ? readFileSync(join(root, file)) : execFileSync('git', ['show', `${ref}:survey-3d/${file}`], { maxBuffer: 1 << 28 });
  const index = JSON.parse(read('index.json'));
  if (index.format !== 'KO-OP survey 1') throw Error('Unknown survey format');
  return { index, tile(id) {
    const bytes = read(`tiles/${id}.jsonl.gz`), meta = index.tiles[id];
    if (bytes.length !== meta.bytes || createHash('sha256').update(bytes).digest('hex') !== meta.sha256) throw Error('Corrupt survey tile ' + id);
    return gunzipSync(bytes).toString('utf8');
  } };
}

// Each part of a link as { type, P: [[x, z, height], ...] }. Links the source marks as faulty are skipped.
export function* laneLinks(reader, wanted = () => true) {
  const at = reader.index.layers.A2.fields.indexOf('roadtype');
  for (const [id, meta] of Object.entries(reader.index.tiles)) {
    if (!meta.counts.A2 || !wanted(meta.bounds.map(v => v / 100))) continue;
    for (const line of reader.tile(id).split('\n')) {
      if (!line.startsWith('["A2"')) continue;
      const [, , , flags, properties, shape] = JSON.parse(line);
      if (flags) continue;
      for (const path of shape) {
        const P = []; let x = 0, z = 0, y = 0, whole = true;
        for (let i = 0; i < path.length; i += 3) {
          x += path[i]; z += path[i + 1];
          if (path[i + 2] === null) { whole = false; break; }
          y += path[i + 2]; P.push([x / 100, z / 100, y / 100]);
        }
        if (whole && P.length > 1) yield { type: Number(properties[at]), P };
      }
    }
  }
}
