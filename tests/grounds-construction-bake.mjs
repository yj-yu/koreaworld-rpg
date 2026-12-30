// The bake of the building sites answers the committed tiles: every row, and nothing else (node scripts/bake-grounds-construction.mjs writes them).
// It makes many small things for each of two thousand sites, so it runs in a process with more room for them: half the time goes by without
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../scripts/bake-grounds-construction.mjs', import.meta.url));
const said = execFileSync(process.execPath, ['--max-semi-space-size=64', script, '--check'], { encoding: 'utf8' });
const [, kept] = said.match(/(\d+) sites kept/);
const left = [...said.split('kinds:')[0].matchAll(/(?:'([^']+)'|(\w+)): (\d+)/g)].filter(m => m[2] !== 'mapped').reduce((s, m) => s + +m[3], 0);
const [, mapped] = said.match(/mapped: (\d+)/);
assert.equal(+kept + left, +mapped, 'every site of the map is kept or counted as left out');
assert(+kept > 1900, said);
console.log(`[PASS] ${kept} building sites of ${mapped} as committed`);
