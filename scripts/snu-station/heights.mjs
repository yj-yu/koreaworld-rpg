#!/usr/bin/env node
// Buildings north, east and west of Seoul Nat'l Univ. Station that stand too low in the city tiles get the storeys seen in road view: data/snu-station/heights.json.
// Usage: node scripts/snu-station/heights.mjs [--check]
import { raiseRows } from '../lib/raise-rows.mjs';
const check = process.argv.includes('--check'), left = raiseRows({ file: 'data/snu-station/heights.json', tag: 'snu-heights', check });
if (check) process.exitCode = left ? 1 : 0;
