// Two road edits can change disjoint hashes in the same compact JSON line.
// Resolve only if the building assignments agree and the installed chunk
// and ARCH instance independently pick the same side for each changed tile.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual, parseArgs } from 'node:util';
import { CHUNK_MAGIC, CHUNK_VERSION } from '../src/chunk-format.js';

export function resolveIndex(conflict, root) {
  const parts = conflict.trimEnd().split(/\r?\n/);
  const marker = 'Expected one whole-file arch-map conflict';
  assert.ok(parts.length === 5 || parts.length === 7, marker);
  assert.ok(parts[0].startsWith('<<<<<<< ') && parts.at(-3) === '=======' &&
    parts.at(-1).startsWith('>>>>>>> '), marker);
  if (parts.length === 7) assert.ok(parts[2].startsWith('||||||| '), marker);
  const a = JSON.parse(parts[1]), b = JSON.parse(parts.at(-2));
  assert.ok(JSON.stringify(a) === parts[1] && JSON.stringify(b) === parts.at(-2), marker);
  const manifest = JSON.parse(fs.readFileSync(join(root, 'chunks/manifest.json')));
  let changes = 0;
  assert.equal(Object.keys(a.chunks).length, Object.keys(manifest.chunks).length);
  for (const [key, tile] of Object.entries(manifest.chunks)) {
    const { tx, tz, file } = tile;
    assert.ok(Number.isInteger(tx) && Number.isInteger(tz) && key === tx + ',' + tz);
    assert.equal(file, 'c_' + tx + '_' + tz + '.bin');
    const x = a.chunks[file], y = b.chunks[file];
    assert.ok(x && y, file);
    if (x.chunkSha256 !== y.chunkSha256) changes++;
    assert.ok([x,y].every(r => /^[a-f0-9]{64}$/.test(r.chunkSha256)), file);
    const chunk = fs.readFileSync(join(root, 'chunks', file));
    const inst = fs.readFileSync(join(root, 'data/arch-inst', file.slice(2)));
    const digest = createHash('sha256').update(chunk).digest('hex');
    assert.equal(chunk.readUInt32LE(0), CHUNK_MAGIC, file);
    assert.equal(chunk.readUInt16LE(4), CHUNK_VERSION, file);
    assert.equal(chunk.readInt16LE(6), tx, file);
    assert.equal(chunk.readInt16LE(8), tz, file);
    assert.equal(chunk.readUInt16LE(10), tile.b, file);
    assert.equal(chunk.readUInt16LE(12), tile.r, file);
    assert.equal(chunk.length, tile.bytes, file);
    assert.equal(inst.toString('ascii',0,4), 'ARCH', file);
    assert.equal(inst.readUInt16LE(4), 2, file);
    assert.equal(inst.readUInt16LE(6), 48, file);
    assert.equal(inst.length, 48 + 28 * inst.readUInt16LE(12), file);
    assert.equal(inst.readInt16LE(8), tx, file);
    assert.equal(inst.readInt16LE(10), tz, file);
    assert.equal(inst.readUInt16LE(14), tile.b, file);
    assert.equal(inst.toString('hex',16,48), digest, file);
    assert.equal(x.count, tile.b, file);
    assert.ok(digest === x.chunkSha256 || digest === y.chunkSha256, 'Neither side matches ' + file);
    x.chunkSha256 = y.chunkSha256 = digest;
  }
  assert.ok(changes && isDeepStrictEqual(a,b), 'Indexes must differ only in chunk hashes');
  return { changes, text: JSON.stringify(a) };
}

export function resolveFile(root, write) {
  const file = join(root, 'data/arch-map/index.json');
  const before = fs.readFileSync(file, 'utf8');
  const { changes, text } = resolveIndex(before, root);
  if (write) {
    const tmp = file + '.' + process.pid + '.tmp';
    const fd = fs.openSync(tmp, 'wx');
    try {
      try { fs.writeFileSync(fd, text); } finally { fs.closeSync(fd); }
      assert.ok(fs.readFileSync(file, 'utf8') === before, 'Index changed during verification');
      fs.renameSync(tmp, file);
    } finally {
      fs.rmSync(tmp, { force: true });
    }
  }
  return changes;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { values } = parseArgs({ options: { write: { type: 'boolean' } } });
  const changes = resolveFile('public', values.write);
  console.log(values.write ? 'Updated' : 'Verified', changes, 'arch-map entries.');
}
