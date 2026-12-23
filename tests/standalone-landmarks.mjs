// Sites that left a shared model for one of their own made with another kit than
// scripts/lib/leveled-kit.mjs (`standalone` in the catalogs; `own` is checked by tests/leveled-landmarks.mjs).
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';

const json = path => JSON.parse(readFileSync(path, 'utf8'));
const world = json('public/data/world-static.json').heroLandmarks, { meta } = json('public/data/landmarks-meta.json');
const dir = 'scripts/regional-landmarks/reusable/', seen = new Set();
for (const file of readdirSync(dir).filter(f => f.endsWith('.json'))) {
  const { own = {}, standalone = {}, landmarks } = json(dir + file);
  for (const id in standalone) {
    assert.ok(!seen.has(id) && !(id in own) && !landmarks.some(e => e.hero.id === id), `${id}: listed twice`);
    seen.add(id);
    const heroes = world.filter(e => e.id === id), entries = meta.filter(e => e.id === id);
    assert.equal(heroes.length, 1, `${id}: one world entry`);
    assert.equal(entries.length, 1, `${id}: one model entry`);
    assert.equal(entries[0].glb, `models/heroes/${id}.glb`, `${id}: its own model`);
    assert.ok(existsSync('public/' + entries[0].glb), `${id}: model file`);
  }
}
assert.ok(seen.size > 0);
console.log(`[PASS] ${seen.size} standalone landmarks`);
