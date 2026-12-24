#!/usr/bin/env node
// node scripts/regional-landmarks/build-bespoke.mjs [--pack-only] place-id [...]
// Builds the model of a place in ./bespoke and packs it for the web.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, quantize, weld } from '@gltf-transform/functions';
import { checkGlbStats, inspectGlb } from '../../public/contribute/asset-checks.mjs';
import { dropHidden, simplifyGlb } from '../lib/drop-hidden.mjs';
import { detailLast, oneDraw } from '../lib/one-draw.mjs';
import { watermarkFile } from '../watermark-assets.mjs';

const HALLS = ['incheon-airport-t1', 'incheon-airport-t2'];
process.chdir(path.resolve(import.meta.dirname, '../..'));
const args = process.argv.slice(2), packOnly = args.includes('--pack-only');
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
for (const id of args.filter(a => !a.startsWith('--'))) {
  if (!/^[a-z0-9-]+$/.test(id)) throw new Error('Invalid id ' + id);
  const file = `public/models/heroes/${id}.glb`;
  if (!packOnly) {
    const script = `scripts/blender/gen_hero_${id.replaceAll('-', '_')}.py`;
    if (process.env.PYTHON_BPY) execFileSync(process.env.PYTHON_BPY, [script], { stdio: ['ignore', 'ignore', 'inherit'] });
    else execFileSync('blender', ['-b', '--factory-startup', '-t', '2', '--python-exit-code', '1', '-P', script], { stdio: 'inherit' });
  }
  const model = await io.read(file);
  // The moving part of a ride stays its own mesh. src/landmarks/park-motion.js turns it.
  const ride = model.getRoot().listNodes().some(n => n.getName() === 'Ride');
  if (!ride && oneDraw(model)) await io.write(file, model);
  // Nothing outside can see these, and flat neighbours of one colour need no seam.
  const { turned } = await dropHidden(file, { turn: !HALLS.includes(id), keep: HALLS.includes(id) });
  if (turned) console.log(id, turned, 'faces turned outward');
  await simplifyGlb(file, .004);
  const doc = await io.read(file);
  if (!ride) detailLast(doc);
  await doc.transform(prune({ keepAttributes: true, keepExtras: true }), weld(), quantize({ quantizePosition: 16, quantizeNormal: 8, quantizeColor: 8, quantizeTexcoord: 8 }));
  const packed = await io.writeBinary(doc), stats = inspectGlb(packed);
  const { errors } = checkGlbStats(stats, 'landmark', file);
  if (errors.length) throw new Error(errors.join('\n'));
  fs.writeFileSync(file, packed);
  const { bytes } = watermarkFile(file);
  console.log(id, stats.tris, 'triangles,', stats.drawCalls, 'draws,', bytes ?? fs.statSync(file).size, 'bytes, min', stats.min.map(v => +v.toFixed(2)).join(' '), 'max', stats.max.map(v => +v.toFixed(2)).join(' '));
}
