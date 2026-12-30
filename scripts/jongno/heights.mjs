#!/usr/bin/env node
// Buildings round Nakwon Arcade that stand too low in the city tiles get the storeys of the building register: data/jongno/heights.json (--district=myeongdong: data/myeongdong/heights.json).
// Usage: node scripts/jongno/heights.mjs [--district=NAME] [--check], then the same steps as after scripts/raise-school-blocks.mjs
import { raiseRows } from '../lib/raise-rows.mjs';
const district = process.argv.find(a => a.startsWith('--district='))?.slice(11) || 'jongno';
const check = process.argv.includes('--check'), left = raiseRows({ file: `data/${district}/heights.json`, tag: `${district}-heights`, check });
if (check) process.exitCode = left ? 1 : 0;
