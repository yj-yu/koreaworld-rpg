#!/usr/bin/env node
// node scripts/patches/hongdae-plaza-lamps.mjs [--write]
// Hongdae's plaza has pink lamp posts of its own along the red lane (public/props-ext/red-road-plaza.js, photographs of 2024). The street model
// still carried 15 grey ones on the open paving, some of them in the middle of it. This takes those out and leaves the ones along the streets.
// Run scripts/watermark-assets.mjs --register on the file afterwards.
import { onPlaza } from '../../public/props-ext/red-road-line.js';
import { save, without } from './street-block-benches.mjs';

export const ID = 'hongdae-street', onPlazaPart = p => onPlaza(p.x, p.z);
if (process.argv[1] === import.meta.filename) {
  const [doc, n] = await without(ID, onPlazaPart, true);
  console.log(ID, n, 'parts of lamps on the plaza');
  if (n && process.argv.includes('--write')) await save(ID, doc);
}
