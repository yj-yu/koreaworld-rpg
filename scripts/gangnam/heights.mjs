#!/usr/bin/env node
// Buildings round Gangnam Station that stand too low in the city tiles get the storeys seen in road view: data/gangnam/heights.json.
// Usage: node scripts/gangnam/heights.mjs [--check]
import { raiseRows } from '../lib/raise-rows.mjs';
const check = process.argv.includes('--check'), left = raiseRows({ file: 'data/gangnam/heights.json', tag: 'gangnam-heights', check });
if (check) process.exitCode = left ? 1 : 0;
