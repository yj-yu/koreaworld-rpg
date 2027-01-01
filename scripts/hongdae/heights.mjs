#!/usr/bin/env node
// Hongdae shops that stand one storey high in the city tiles get the storeys seen in road view: data/hongdae/heights.json.
// Usage: node scripts/hongdae/heights.mjs [--check]
import { raiseRows } from '../lib/raise-rows.mjs';
const check = process.argv.includes('--check'), left = raiseRows({ file: 'data/hongdae/heights.json', tag: 'hongdae-heights', check });
if (check) process.exitCode = left ? 1 : 0;
