// Street citizens share one object layout (public/npc/npc.js Citizen): every field a behaviour writes is listed there, so the
// objects stay in the engine's fast mode (a field first added later, or a delete, turns that object into a slow hash table).
// This checks the source: each field written as a.x = / ag.x = in the walking modules is in Citizen, and no actor field is deleted.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../public/npc/' + f, import.meta.url), 'utf8');
const npc = read('npc.js');
const body = npc.match(/function Citizen\(\) \{([\s\S]*?)\n\}/)?.[1];
assert.ok(body, 'Citizen() in npc.js');
// Meeting state has a null sentinel even before the first encounter.
const listed = new Set([...body.matchAll(/this\.([\w$]+) = (?:undefined|null);/g)].map(m => m[1]));
assert.ok(listed.size > 200, `Citizen lists ${listed.size} fields`);
assert.match(npc, /Object\.assign\(new Citizen\(\), \{ arch, hs0,/, 'mkA builds on Citizen');
const missing = [];
for (const f of ['npc.js', 'walking.js', 'npc-ui.js', 'regional-crowd.js', 'walk-style.js', 'notice-player.js', 'street-scenes.js']) {
  let s; try { s = read(f); } catch { continue; }
  for (const m of s.matchAll(/\b(?:a|ag)\.([A-Za-z_$][\w$]*)\s*(?:=(?!=)|\|\|=|\?\?=|&&=|\+=|-=|\+\+)/g)) if (!listed.has(m[1])) missing.push(`${f}: ${m[1]}`);
  assert.ok(!/\bdelete (?:a|ag|companion)\.\w/.test(s), `${f}: set a citizen's field to undefined instead of deleting it`);
}
assert.deepEqual([...new Set(missing)], [], 'add these fields to Citizen() in public/npc/npc.js');
console.log(`[PASS] ${listed.size} citizen fields up front, none deleted`);
