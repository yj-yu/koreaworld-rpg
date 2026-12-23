// Open the covered hotel drive in the original worker lot. Run only alongside the
// fitted canopy in lotte-hotel-jamsil.glb. Anchor, signs and road ids stay fixed.
// Overhead evidence: Esri Wayback z19 x447244..447248 y203130..203134 in
// releases 13851 and 51127. Ground: https://blog.naver.com/mirtorymart/224463800216
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { decodeChunk, decodeHLOD } from '../src/chunk-format.js';
import { hideBuildings } from './lib/hide-buildings.mjs';
import { propHostTest } from './lib/carriageway-buildings.mjs';

const ROOT = process.cwd(), ck = '21,12', bi = 2;
const file = key => resolve(ROOT, 'public', key);
const bytes = key => readFileSync(file(key)), digest = data => createHash('sha256').update(data).digest('hex');
const manifestFile = 'chunks/manifest.json', manTxt = bytes(manifestFile).toString('utf8');
const manifest = JSON.parse(manTxt), meta = manifest.chunks[ck];
assert.equal(meta.file, 'c_21_12.bin');
assert.equal(meta.sFile, 's_21_12.json');
assert.equal(manifest.hlod.file, 'chunks/hlod.bin');
assert.equal(manifest.roofParts?.[ck]?.[bi], undefined);
const raw = 'chunks/' + meta.file, signs = 'chunks/' + meta.sFile;
const inst = 'data/arch-inst/21_12.bin', index = 'data/arch-map/index.json';
const cat = 'data/building-archetypes.json';
const buf = bytes(raw), dec = decodeChunk(buf), { pts: P, h, k } = dec.buildings[bi];
const before = '0620e360a9c013aa156a9c7575291b4c3df95453c522d0f6d0f8e83e96ab7318';
const after = '3ad0bc47f6ca480bf17669e15deffc3a3cb94ac93d801264298bd4614589fb23';
const sha = digest(buf);
const assertResult = () => {
  assert.equal(digest(bytes(raw)), after);
  assert.equal(JSON.parse(bytes(index)).chunks[meta.file].chunkSha256, after);
  assert.equal(bytes(inst).subarray(16, 48).toString('hex'), after);
};
if (sha === after) {
  assertResult();
  console.log('Hotel drive already open.');
} else {
  assert.equal(sha, before, 'Recheck lot, signs, drive geometry and neighbours');
  assert.deepEqual([dec.buildings.length, dec.roads.length, k, h, P.length], [47, 112, 2, 7, 8]);
  assert.equal(propHostTest(ROOT, manifest.origin)(P), false, 'Attached prop');
  const cx = (P[0] + P[2] + P[4] + P[6]) / 4, cz = (P[1] + P[3] + P[5] + P[7]) / 4;
  const labels = bytes(signs);
  assert.ok(JSON.parse(labels).every(([x, z]) => Math.hypot(x - cx, z - cz) > 25), 'Recheck sign hosts');
  const far = bytes(manifest.hlod.file);
  assert.ok(!decodeHLOD(Uint8Array.from(far).buffer).some(b => Math.abs(b.cx - cx) < 1 &&
    Math.abs(b.cz - cz) < 1 && Math.abs(b.h - h) < .2), 'Recheck a new HLOD proxy');
  const active = bytes(inst);
  assert.equal(active.subarray(16, 48).toString('hex'), before);
  assert.equal(JSON.parse(bytes(index)).chunks[meta.file].chunkSha256, before);
  const matches = [];
  for (let i = 48; i < active.length; i += 28) {
    if (active.readUInt16LE(i + 26) === bi) matches.push(active.readUInt16LE(i + 24));
  }
  assert.deepEqual(matches, [8]);
  if (process.argv.includes('--write')) {
    for (const name of [raw, inst, index, cat, manifest.hlod.file, manifestFile]) {
      const path = file(name);
      assert.equal(realpathSync(path), path);
      assert.equal(lstatSync(path).nlink, 1);
    }
    const targets = [{ ck, bi, P, h, cx, cz }], chunks = new Map([[ck, { ck, meta, dec, buf }]]);
    hideBuildings({ ROOT, manifest, manTxt, chunks, targets, keepSigns: true, tag: 'Jamsil hotel' });
    assertResult();
    assert.equal(bytes(inst).length, active.length - 28);
    assert.ok(labels.equals(bytes(signs)) && far.equals(bytes(manifest.hlod.file)));
    assert.equal(bytes(manifestFile).toString('utf8'), manTxt);
    // The playground index fingerprints all building footprints, including
    // this non-school lot. Recompute it and allow only that fingerprint to move.
    execFileSync(process.execPath, [resolve(import.meta.dirname, 'build-playgrounds.mjs'), '--dir', file('chunks')], { stdio: 'inherit' });
    const updated = JSON.parse(bytes(manifestFile));
    updated.playgroundsMeta.inputSha256 = manifest.playgroundsMeta.inputSha256;
    assert.deepEqual(updated, manifest);
  } else {
    if (process.argv.includes('--check')) throw Error('The hotel drive is still occupied');
    console.log('One generic lot above the hotel drive. Pass --write to replace it with the canopy.');
  }
}
