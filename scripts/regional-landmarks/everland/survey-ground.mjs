#!/usr/bin/env node
// Samples the national terrain under Everland and Caribbean Bay once, so that the models and their tests need no network.
//   node scripts/regional-landmarks/everland/survey-ground.mjs
// ground.json: heights in decimetres on a 10 m grid of world metres, row by row (x east, z south).
import fs from 'node:fs';
import path from 'node:path';
import { latLonToXZ, sampleDemPoints } from '../../lib/heritage-park-kit.mjs';

const STEP = 10, [xa, za] = latLonToXZ(37.2998, 127.1965), [xb, zb] = latLonToXZ(37.2886, 127.2080);
const x0 = Math.floor(xa / STEP) * STEP, z0 = Math.floor(za / STEP) * STEP;
const nx = Math.ceil((xb - x0) / STEP) + 1, nz = Math.ceil((zb - z0) / STEP) + 1;
const at = Array.from({ length: nx * nz }, (_, i) => [x0 + i % nx * STEP, z0 + Math.floor(i / nx) * STEP]);
const h = sampleDemPoints(at);
if (h.some(v => !Number.isFinite(v))) throw new Error('terrain tiles are missing');
fs.writeFileSync(path.join(import.meta.dirname, 'ground.json'), JSON.stringify({ step: STEP, x0, z0, nx, nz, h: h.map(v => Math.round(v * 10)) }) + '\n');
console.log(`${nx} x ${nz} nodes, ${Math.min(...h)} to ${Math.max(...h)} m`);
