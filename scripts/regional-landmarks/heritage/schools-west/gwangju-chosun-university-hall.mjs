// Regenerate the existing school in place. Placement, ground samples, rotation
// and collisions are owned by the bespoke site JSON, not by a second blockout.
// node scripts/regional-landmarks/heritage/schools-west/gwangju-chosun-university-hall.mjs
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { weldPrimitive } from '@gltf-transform/functions';
import { validateBytes } from 'gltf-validator';
import { checkGlbStats, inspectGlb } from '../../../../public/contribute/asset-checks.mjs';
import { markHeritageGlb } from '../../../lib/heritage-watermark.mjs';

const id = 'gwangju-chosun-university-hall', root = path.resolve(import.meta.dirname, '../../../..');
const source = path.join(root, 'scripts/blender/gen_hero_gwangju_chosun_university_hall.py');
const out = path.join(process.env.HERO_OUT || path.join(root, 'public/models/heroes'), id + '.glb');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'hall-')), raw = path.join(temp, id + '.glb');
const io = new NodeIO().registerExtensions([KHRMeshQuantization]);
let doc;
try {
  execFileSync('blender', ['-b', '--factory-startup', '--disable-autoexec', '-t', '1',
    '--python-exit-code', '1', '-P', source, '--', raw], { stdio: 'inherit' });
  doc = await io.read(raw);
} finally {
  if (fs.existsSync(raw)) fs.unlinkSync(raw);
  fs.rmdirSync(temp);
}

// The same centimetre grid and distance switch as the previous site. Keep
// the frame atlas in its own UV cells, also in the simplified triangle list.
const [node] = doc.getRoot().listNodes(), [prim] = node.getMesh().listPrimitives();
const pos = prim.getAttribute('POSITION'), normals = prim.getAttribute('NORMAL');
const uv = prim.getAttribute('TEXCOORD_0'), unit = .01;
if (pos.getArray().some(v => Math.abs(v) > unit * 32767)) throw Error('Position outside the centimetre grid');
doc.createExtension(KHRMeshQuantization).setRequired(true);
pos.setArray(Int16Array.from(pos.getArray(), v => Math.round(v / unit)));
normals.setArray(Int8Array.from(normals.getArray(), v => Math.round(v * 127))).setNormalized(true);
uv.setArray(Uint8Array.from(uv.getArray(), v => Math.round(v * 255))).setNormalized(true);
node.setScale([unit, unit, unit]);
weldPrimitive(prim, { overwrite: true });
const mat = prim.getMaterial();
mat.getMetallicRoughnessTextureInfo().setMinFilter(9728);
mat.setExtras({ receiveShadow: true });

// Author the two index lists together. The renderer reads the accessor named
// far and still has only one material, one set of vertices and one draw.
const tier = prim.getAttribute('_TIER').getArray(), indices = prim.getIndices().getArray();
const near = [], far = [];
for (let i = 0; i < indices.length; i += 3) {
  const a = indices[i], b = indices[i+1], c = indices[i+2], level = tier[a];
  if (level !== tier[b] || level !== tier[c] || ![0, 1, 2].includes(level)) throw Error('Invalid triangle tier');
  if (level !== 2) near.push(a, b, c);
  if (level !== 1) far.push(a, b, c);
}
prim.getAttribute('_TIER').dispose();
prim.getIndices().setArray(indices.constructor.from(near));
doc.createAccessor('far').setBuffer(doc.getRoot().listBuffers()[0]).setType('SCALAR')
  .setArray(indices.constructor.from(far));
node.setExtras({ detailRange: 493 });
const bytes = await io.writeBinary(doc), stats = inspectGlb(bytes);
const report = await validateBytes(bytes), { errors } = checkGlbStats(stats, 'landmark', id);
if (errors.length || report.issues.numErrors || report.issues.numWarnings) {
  throw Error(JSON.stringify([errors, report.issues.messages.slice(0, 5)]));
}
if (stats.tris > 18000 || stats.drawCalls !== 1 || bytes.length > 900000 || !far.length || far.length >= stats.tris * 3) {
  throw Error('University hall exceeds its near or far budget');
}
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, bytes);
const size = markHeritageGlb(id, out);
console.log(id, stats.tris, 'triangles,', far.length/3, 'from 493 m, 1 draw,', size, 'bytes', stats.min, stats.max);
