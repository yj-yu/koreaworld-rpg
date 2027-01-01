// Run from the repository root with Blender 4.3 on PATH.
// node scripts/regional-landmarks/build-modern.mjs [daejeon-expo-tower ...]
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { dropHidden } from '../lib/drop-hidden.mjs';
import { markHeritageGlb } from '../lib/heritage-watermark.mjs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { quantize, weld } from '@gltf-transform/functions';
import { checkGlbStats, inspectGlb } from '../../public/contribute/asset-checks.mjs';

const sites = [
  'daegu-the-arc', 'yeosu-sky-tower',
  'busan-maritime-museum',
  'gangneung-skybay', 'busan-nurimaru', 'gyeongju-jungdo-tower',
  'incheon-g-tower', 'sokcho-expo-tower', 'yeosu-sonocalm',
];
const selected = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
for (const id of selected.length ? selected : sites) {
  if (!sites.includes(id)) throw new Error('Unknown landmark ' + id);
  const script = 'scripts/blender/gen_hero_' + id.replaceAll('-', '_') + '.py';
  const file = 'public/models/heroes/' + id + '.glb';
  execFileSync('blender', ['-b', '--factory-startup', '-t', '2', '--python-exit-code', '1', '-P', script],
    { stdio: 'inherit' });

  // Share vertices only across identical normals and colours. Keep the standard
  // quantized glTF path so the contribution preview can load the same file.
  // Keep the projecting lips, stair rails and original quantization grid.
  const yeosu = id === 'yeosu-sky-tower';
  if (yeosu) await dropHidden(file, { indoors: 8, rims: true });
  const doc = await io.read(file);
  await doc.transform(weld(), quantize({
    quantizePosition: yeosu ? 15 : 16, quantizeNormal: 8, quantizeColor: 8,
  }));
  const packed = await io.writeBinary(doc);
  const stats = inspectGlb(packed);
  const { errors } = checkGlbStats(stats, 'landmark', file);
  if (errors.length) throw new Error(errors.join('\n'));
  writeFileSync(file, packed);
  const bytes = markHeritageGlb(id, file);
  console.log(id, stats.tris, 'triangles,', stats.drawCalls, 'draws,', bytes, 'bytes');
}
