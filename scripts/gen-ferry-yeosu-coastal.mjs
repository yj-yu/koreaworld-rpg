// Run node scripts/gen-ferry-yeosu-coastal.mjs with Blender 4.3 on PATH.
// The original terminal's measured footprint, datum and rotation stay external.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { weldPrimitive } from '@gltf-transform/functions';
import { validateBytes } from 'gltf-validator';
import { checkGlbStats, inspectGlb } from '../public/contribute/asset-checks.mjs';
import { markHeritageGlb } from './lib/heritage-watermark.mjs';

import { syllable } from './lib/hangul-mesh.mjs';

async function terminal() {
  const id = 'ferry-yeosu-coastal', root = path.resolve(import.meta.dirname, '..');
  const source = path.join(root, 'scripts/blender/gen_hero_ferry_yeosu_coastal.py');
  const file = path.join(process.env.HERO_OUT || path.join(root, 'public/models/heroes'), id + '.glb');
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'yeosu-')), raw = path.join(temp, id + '.glb');
  const io = new NodeIO().registerExtensions([KHRMeshQuantization]);
  let doc;
  try {
    execFileSync('blender', ['-b', '--factory-startup', '--disable-autoexec', '-t', '1',
      '--python-exit-code', '1', '-P', source, '--', raw,
      JSON.stringify([...'여수연안여객선터미널'].map(syllable))], { stdio: 'inherit' });
    doc = await io.read(raw);
  } finally {
    if (fs.existsSync(raw)) fs.unlinkSync(raw);
    fs.rmdirSync(temp);
  }

  const [node] = doc.getRoot().listNodes(), [prim] = node.getMesh().listPrimitives();
  const p = prim.getAttribute('POSITION'), n = prim.getAttribute('NORMAL');
  const uv = prim.getAttribute('TEXCOORD_0'), scale = 1/512;
  if (p.getArray().some(v => Math.abs(v) > scale*32767)) throw Error('Terminal outside the local grid');
  doc.createExtension(KHRMeshQuantization).setRequired(true);
  p.setArray(Int16Array.from(p.getArray(), v => Math.round(v/scale)));
  n.setArray(Int8Array.from(n.getArray(), v => Math.round(v*127))).setNormalized(true);
  uv.setArray(Uint8Array.from(uv.getArray(), v => Math.round(v*255))).setNormalized(true);
  node.setScale([scale, scale, scale]);
  weldPrimitive(prim, { overwrite: true });
  const material = prim.getMaterial();
  material.getMetallicRoughnessTextureInfo().setMinFilter(9728);
  material.setExtras({ receiveShadow: true });

  // Put every complete structural surface before the thin metalwork. The
  // existing runtime draws a prefix of the very same index buffer at distance.
  const detail = prim.getAttribute('_DETAIL'), tier = detail.getArray();
  const idx = prim.getIndices(), rawIndices = idx.getArray(), parts = [[], []];
  for (let i = 0; i < rawIndices.length; i += 3) {
    const a = rawIndices[i], b = rawIndices[i+1], c = rawIndices[i+2], t = tier[a];
    if (!parts[t] || t !== tier[b] || t !== tier[c]) throw Error('Bad terminal detail boundary');
    parts[t].push(a, b, c);
  }
  detail.dispose();
  idx.setArray(rawIndices.constructor.from(parts.flat()));
  node.setExtras({ standardCount: parts[0].length, detailWithin: 225, everyDevice: true });
  const packed = await io.writeBinary(doc), stats = inspectGlb(packed);
  const { errors } = checkGlbStats(stats, 'landmark', id), { issues } = await validateBytes(packed);
  if (errors.length || issues.numErrors || issues.numWarnings) {
    throw Error(JSON.stringify([errors, issues.messages.slice(0,5)]));
  }
  const standard = parts[0].length / 3;
  if (!standard || standard > 5120 || stats.tris > 13120 || stats.drawCalls !== 1 ||
      packed.length > 620000 || Math.abs(stats.max[1] - 15.4) > .01) throw Error('Terminal shape or budget changed ' + JSON.stringify(stats));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, packed);
  const bytes = markHeritageGlb(id, file);
  return { id, standard, full: stats.tris, drawCalls: stats.drawCalls, bytes, min: stats.min, max: stats.max };
}

console.log(await terminal());
