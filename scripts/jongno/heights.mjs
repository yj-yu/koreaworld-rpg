#!/usr/bin/env node
// Buildings round Nakwon Arcade that stand too low in the city tiles get the storeys of the building register: data/jongno/heights.json.
// Usage: node scripts/jongno/heights.mjs [--check], then the same steps as after scripts/raise-school-blocks.mjs
import { raiseRows } from '../lib/raise-rows.mjs';
const check = process.argv.includes('--check'), left = raiseRows({ file: 'data/jongno/heights.json', tag: 'jongno-heights', check });
if (check) process.exitCode = left ? 1 : 0;
