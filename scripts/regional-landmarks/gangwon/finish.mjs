// Weld and quantize a freshly exported landmark, then check it against the contribution limits.
// node scripts/regional-landmarks/gangwon/finish.mjs <id> [...]
import { readFileSync, writeFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, quantize, weld } from '@gltf-transform/functions';
import { bakeTerminalLight } from '../../lib/terminal-light.mjs';
import { validateBytes } from 'gltf-validator';
import { checkGlbStats, inspectGlb } from '../../../public/contribute/asset-checks.mjs';

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
for (const id of process.argv.slice(2)) {
  if (!/^[a-z0-9-]+$/.test(id)) throw new Error('Invalid id ' + id);
  const file = new URL(`../../../public/models/heroes/${id}.glb`, import.meta.url);
  const doc = await io.readBinary(new Uint8Array(readFileSync(file)));
  let packed;
  if (id === 'culture-gangneung-arts') {
    const { finishArts, registerArts } = await import('./arts-foyers.mjs');
    await finishArts(doc);
    registerArts();
    packed = new Uint8Array(readFileSync(file));
  } else {
    await doc.transform(prune(), weld(), quantize({ quantizePosition: 16, quantizeNormal: 8, quantizeColor: 8 }));
    if (id === 'terminal-gangneung') bakeTerminalLight(doc,id);
    packed = await io.writeBinary(doc);
  }
  const stats = inspectGlb(packed);
  const { errors, warnings } = checkGlbStats(stats, 'landmark', id);
  const { issues } = await validateBytes(packed);
  if (issues.numErrors) errors.push(...issues.messages.filter(m => m.severity === 0).slice(0, 5).map(m => m.message));
  if (errors.length) throw new Error(`${id}: ${errors.join('\n')}`);
  writeFileSync(file, packed);
  console.log(id, stats.tris, 'triangles,', stats.drawCalls, 'draws,', Math.round(packed.length / 1024), 'KB, y', stats.min[1].toFixed(2), 'to', stats.max[1].toFixed(2), warnings.join('; '));
}
