#!/usr/bin/env node
// Buildings round Sinchon Station that stand too low in the city tiles get the height seen in road view: data/sinchon/heights.json.
// Usage: node scripts/sinchon/heights.mjs [--check]
import { raiseRows } from '../lib/raise-rows.mjs';
const check = process.argv.includes('--check'), left = raiseRows({ file: 'data/sinchon/heights.json', tag: 'sinchon-heights', check });
if (check) process.exitCode = left ? 1 : 0;
