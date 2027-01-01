import {readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {registry,decode} from '../atlas-poi/palette.mjs';
import {gzipSync} from 'node:zlib';

function load(path) {
  const data = readFileSync(path);
  try {
    return {rows: JSON.parse(data), bytes: data.length, gzipBytes: gzipSync(data).length};
  } catch (error) {
    throw Error(path + ' - ' + error.message);
  }
}

// The renderer hides names longer than 26 UTF-16 code units.
// Exclude unusable rows from coverage even when collecting multiple errors.
function validate(row, bounds, tile) {
  if (!Array.isArray(row) || (tile && row.length !== 4)) return 'invalid tuple';
  const [name, kind, x, z, lines] = row;
  if (typeof name !== 'string' || !name.trim() || name.length > 26) return 'invalid label';
  if (typeof kind !== 'string' || !kind.trim()) return 'invalid kind';
  if (kind === 'metro' && (!Array.isArray(lines) || !lines.length)) return 'missing metro lines';
  if (!Number.isFinite(x) || !Number.isFinite(z)) return 'invalid coordinates';
  const [left, top, width, height] = bounds;
  if (x < left || x >= left + width || z < top || z >= top + height) return 'outside ground bounds';
  if (tile) {
    const expected = Math.floor(x / 32000) + '_' + Math.floor(z / 32000) + '.json';
    if (tile !== expected) return 'expected shard ' + expected;
  }
}

function indexLabel(index, row, where, issues, nearby) {
  const [name, kind, x, z] = row;
  const key = name.normalize('NFC').replace(/\s/g, '');
  const matches = index.get(key) || [];
  // Opposite bus platforms and interchange lines legitimately share names.
  // Flag proximity only when at least one entry comes from a new shard.
  let closest;
  for (const old of matches) {
    const metres = Math.hypot(old.x - x, old.z - z);
    if (!metres && old.kind === kind) {
      issues.push({where, reason: 'duplicate of ' + old.where, name});
      return false;
    }
    if (metres <= 75 && (!closest || metres < closest.metres))
      closest = {where, name, other: old.where, metres};
  }
  if (closest && nearby) nearby.push(closest);
  matches.push({x, z, kind, where});
  index.set(key, matches);
  return true;
}

function summarize(files) {
  const sizes = files.map(f => f.bytes).sort((a, b) => a - b);
  return {
    files: files.length,
    bytes: files.reduce((n, f) => n + f.bytes, 0),
    gzipBytes: files.reduce((n, f) => n + f.gzipBytes, 0),
    p95Bytes: sizes[Math.ceil(sizes.length * .95) - 1] ?? 0,
    largest: files.reduce((a, b) => !a || a.bytes < b.bytes ? b : a, null)
  };
}

export function readDirectory(base, shards, maxBytes) {
  const {rows: {bounds, names}, bytes, gzipBytes} = load(base);
  if (!Array.isArray(bounds) || bounds.length !== 4 || !bounds.every(Number.isFinite) ||
      bounds[2] <= 0 || bounds[3] <= 0 || !Array.isArray(names) || !names.length)
    throw Error('Invalid baseline directory ' + base);

  const issues = [], nearby = [], baseline = [], additions = [], files = [];
  const index = new Map();
  function collect(rows, tile, target) {
    if (!Array.isArray(rows) || !rows.length) {
      issues.push({where: tile, reason: 'expected nonempty array'});
      return;
    }
    rows.forEach((row, i) => {
      const where = (tile || 'base') + '#' + (i + 1);
      const reason = validate(row, bounds, tile);
      if (reason) issues.push({where, reason});
      else if (indexLabel(index, row, where, issues, tile ? nearby : null)) target.push(row);
    });
  }
  collect(names, null, baseline);
  if (shards) {
    const indexBySheet = registry(shards);
    const paths = readdirSync(shards).filter(path => path.endsWith('.json')).sort();
    if (!paths.length) throw Error('No JSON shards in ' + shards);
    for (const file of paths) {
      const {rows, bytes, gzipBytes} = load(join(shards, file));
      files.push({file, bytes, gzipBytes});
      if (bytes > maxBytes) issues.push({where: file, reason: 'exceeds ' + maxBytes + ' bytes'});
      collect(decode(file.slice(0,-5), rows, indexBySheet), file, additions);
    }
  }
  return {baseline, additions, issues, nearby, baseSize: {bytes, gzipBytes}, shards: summarize(files)};
}
