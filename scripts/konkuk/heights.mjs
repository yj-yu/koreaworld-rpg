#!/usr/bin/env node
// Buildings round Konkuk Univ. Station that stand one storey high in the city tiles get the storeys seen in road view: data/konkuk/heights.json.
// Usage: node scripts/konkuk/heights.mjs [--check]
import { raiseRows } from '../lib/raise-rows.mjs';
const check = process.argv.includes('--check'), left = raiseRows({ file: 'data/konkuk/heights.json', tag: 'konkuk-heights', check });
if (check) process.exitCode = left ? 1 : 0;
