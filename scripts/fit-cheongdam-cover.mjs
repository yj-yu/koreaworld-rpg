#!/usr/bin/env node
// Line 7 north of Cheongdam Bridge: the long box over the tracks (chunk 16,6) stood 12 m high, up to 2 m above the surveyed ramps of the
// road that come down over it (24 to 26 m). Its roof goes to TOP above the ground, an ESTIMATE that leaves the ramps free. A second run changes nothing.
// Usage: node scripts/fit-cheongdam-cover.mjs
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk } from '../src/chunk-format.js';
import { hideBuildings } from './lib/hide-buildings.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/chunks'), CK = '16,6', AT = [8012, 3392.8], TOP = 6;
const manTxt = fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8'), manifest = JSON.parse(manTxt), meta = manifest.chunks[CK];
const buf = fs.readFileSync(path.join(DIR, meta.file)), dec = decodeChunk(buf.buffer.slice(buf.byteOffset, buf.byteOffset+buf.byteLength));
const bi = dec.buildings.findIndex(b => Math.hypot(b.pts[0]-AT[0], b.pts[1]-AT[1]) < .5);
if (bi < 0) throw Error('The cover of line 7 is gone from chunk '+CK);
const b = dec.buildings[bi], P = Array.from(b.pts), mean = o => P.filter((_, i) => i%2 === o).reduce((a, v) => a+v, 0)*2/P.length;
if (b.h <= TOP) console.log('[cheongdam-cover] already low');
else hideBuildings({ ROOT, manifest, manTxt, chunks: new Map([[CK, { ck: CK, meta, buf, dec }]]), targets: [{ ck: CK, bi, h: b.h, P, cx: mean(0), cz: mean(1), to: TOP }], tag: 'cheongdam-cover' });
