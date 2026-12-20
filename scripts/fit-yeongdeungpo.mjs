// Reapply after a source chunk rebuild. Keep #137, its entire polygon, shops,
// searches, roads and neighbours. Only the height word of this building changes.
// The height previously shared by the whole mall is now the top of office A.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { landmarkPlan } from './lib/landmark-plan.mjs';

const root = path.resolve(import.meta.dirname, '..');
const check = process.argv.includes('--check');
const plan = landmarkPlan('scripts/blender/times_square_plan.py');
const { site, chunk, index } = plan;
const edits = new Map();
function file(name) {
  const f = path.join(root, 'public', name);
  const b = readFileSync(f);
  edits.set(f, b);
  return b;
}
function json(name) {
  const text = file(name).toString(), obj = JSON.parse(text);
  const serialize = () => JSON.stringify(obj, (_k, v) => Object.is(v, -0) ? '__NEG_ZERO__' : v,
    text.startsWith('{\n') ? 2 : undefined).replaceAll('"__NEG_ZERO__"', '-0') + (text.endsWith('\n') ? '\n' : '');
  assert.ok(serialize() === text, 'Refusing to reformat unrelated data in ' + name);
  return [obj, () => edits.set(path.join(root, 'public', name), Buffer.from(serialize()))];
}
const hash = b => createHash('sha256').update(b).digest('hex');
const buf = file('chunks/' + chunk), oldHash = hash(buf);
assert.equal(buf.toString('ascii', 0, 4), 'SEOU');
assert.ok(index < buf.readUInt16LE(10));
let pos = 20;
for (let j = 0; j < index; j++) pos += 6 + 4 * buf.readUInt16LE(pos + 4);
const n = buf.readUInt16LE(pos + 4);
assert.equal(hash(buf.subarray(pos + 2, pos + 6 + 4*n)), plan.ringHash);
const target = Math.round(plan.height * 10);
assert.ok([948, target].includes(buf.readUInt16LE(pos)), 'Check the new Times Square height');
buf.writeUInt16LE(target, pos);
const digest = hash(buf);

const hlod = file('chunks/hlod.bin'), blocks = [];
assert.equal(hlod.toString('ascii', 0, 4), 'HLOD');
assert.equal(hlod.length, 12 + 24 * hlod.readUInt32LE(8));
for (let i = 12; i < hlod.length; i += 24) {
  if (Math.hypot(hlod.readFloatLE(i) + 6543.905, hlod.readFloatLE(i+4) - 5437.344) < .1) blocks.push(i);
}
assert.equal(blocks.length, 1, 'Expected one Times Square silhouette');
const at = blocks[0] + 16;
assert.ok([948, target].includes(Math.round(hlod.readFloatLE(at) * 10)));
hlod.writeFloatLE(plan.height, at);

// There is no archetype on the mall. Preserve every placement and refresh
// both SHA references without touching any indices or HLOD orientation bytes.
const [arch, saveArch] = json('data/arch-map/index.json');
const record = arch.chunks[chunk];
const inst = file('data/arch-inst/-14_10.bin');
assert.equal(inst.toString('ascii', 0, 4), 'ARCH');
assert.equal(inst.length, 48 + inst.readUInt16LE(12)*28);
assert.equal(record.count, buf.readUInt16LE(10));
assert.ok([oldHash, digest].includes(record.chunkSha256));
assert.ok([oldHash, digest].includes(inst.toString('hex', 16, 48)));
for (let i = 48; i < inst.length; i += 28) {
  assert.ok(![index,153].includes(inst.readUInt16LE(i+26)), 'New mall archetype requires review');
}
record.chunkSha256 = digest;
saveArch();
inst.write(digest, 16, 'hex');

const [meta, saveMeta] = json('data/landmarks-meta.json');
const [world, saveWorld] = json('data/world-static.json');
assert.ok(!world.heroLandmarks.some(m => m.id === site.id), 'Do not exclude the podium');
const existing = meta.meta.filter(m => m.id === site.id);
assert.ok(existing.length <= 1 && (!existing.length || existing[0].glb === site.glb));
if (existing.length) Object.assign(existing[0], site);
else meta.meta.push(site);
meta.farShapes[site.id] = plan.farShapes;
world.landmarkDemY[site.id] = plan.base;
saveMeta();
saveWorld();
const en = file('i18n/en.json').toString();
if (!JSON.parse(en)[site.name]) {
  const next = en.replace(/\n}(\n?)$/, ',\n  ' + JSON.stringify(site.name) + ': "Yeongdeungpo Times Square"\n}$1');
  assert.ok(JSON.parse(next)[site.name]);
  edits.set(path.join(root, 'public/i18n/en.json'), Buffer.from(next));
}

const changed = [...edits].filter(([f, bytes]) => !readFileSync(f).equals(bytes));
if (check && changed.length) throw Error('Times Square out of sync: ' + changed.map(([f]) => path.relative(root, f)));
for (const [f, bytes] of changed) writeFileSync(f, bytes);
console.log(site.id, 'podium', plan.height, 'm, upper limit', site.h, 'm, files changed', changed.length);
