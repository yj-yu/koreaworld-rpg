#!/usr/bin/env node
// Writes the road and pavement props (scripts/lib/prop-kit/road.mjs) in their three versions to public/models.
//   node scripts/bake-road-props.mjs [name ...]     (also marks them and updates the lists)
import path from 'node:path';
import { ROAD } from './lib/prop-kit/road.mjs';
import { writeProp } from './lib/prop-kit/kit.mjs';

const dir = process.env.OUT || path.resolve(import.meta.dirname, '../public/models'), only = process.argv.slice(2);
const MOST = { small: [1000, 500, 150], medium: [2000, 1000, 300], large: [6000, 3000, 900] };
for (const [name, [model, size]] of Object.entries(ROAD)) if (!only.length || only.includes(name)) {
  const n = writeProp(dir, name, model), over = n.some((v, i) => v > MOST[size][i]);
  console.log(`${name} (${size}): detailed ${n[0]}, standard ${n[1]}, far ${n[2]}${over ? '  OVER ' + MOST[size].join(' / ') : ''}`);
}
