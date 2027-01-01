#!/usr/bin/env node
// Roof crosses of the Seoul churches (rows of slot church-cross in public/chunks/bake.json, placed by scripts/bake-church-crosses.mjs from
//   Overture places) as a small table for public/props/church-blocks.js: public/props/seoul-churches.js. Run again after that bake.
// node scripts/bake-seoul-churches.mjs
import fs from 'node:fs';
const slot = JSON.parse(fs.readFileSync('public/chunks/bake-meta.json', 'utf8')).names.indexOf('church-cross');
const rows = JSON.parse(fs.readFileSync('public/chunks/bake.json', 'utf8')).filter(r => r[0] === slot);
if (slot < 0 || !rows.length) throw Error('no church-cross rows');
const flat = rows.flatMap(([, x, y, z, yaw, s = 1]) => [Math.round(x * 10), Math.round(y * 10), Math.round(z * 10), Math.round(yaw * 100), Math.round(s * 10)]);
fs.writeFileSync('public/props/seoul-churches.js', `// Made by scripts/bake-seoul-churches.mjs from public/chunks/bake.json, do not edit. Church positions: Overture Maps places (CDLA-Permissive-2.0, ODbL).
// Five integers for each roof cross: x, y, z in 0.1 m, yaw in 0.01 rad, size in tenths
export default [${flat.join(',')}];
`);
console.log(rows.length, 'crosses', fs.statSync('public/props/seoul-churches.js').size, 'B');
