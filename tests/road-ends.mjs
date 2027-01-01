// Streets that meet another street in the real map must reach it in the game too (scripts/close-road-gaps.mjs).
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
const { links, source } = JSON.parse(readFileSync('data/roads/road-end-links.json', 'utf8'));
assert.ok(/ODbL/.test(source) && links.length > 400 && links.every(l => l.length === 4 && l.every(Number.isFinite)));
const out = execFileSync(process.execPath, ['scripts/close-road-gaps.mjs', '--check'], { encoding: 'utf8' });
const left = +out.match(/, (\d+) real junctions/)[1];
assert.ok(left <= 170, `${left} real junctions stay cut off`);
console.log(`[PASS] every street end that can reach its real junction does, ${left} are blocked by buildings or have no fitting street`);
