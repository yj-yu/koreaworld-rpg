// Every thing in the yard of a temple in every state it can have: built alike twice, small enough for a phone, on the ground, inside its circle.
import assert from 'node:assert/strict';
import { momentOf, partNow, shown, stateOf } from '../public/temples/state.js';
import * as temple from '../public/temples/theme.js';
import { checkSite, outward, testEnv } from './lib/countryside.mjs';

const env = await testEnv({ day: 130, hour: 12, cover: () => 5 });
const data = await temple.load(env);
const places = data.places.all;
for (const p of places) data.places.near(p.x, p.z, 1);
const dayOf = ms => Math.floor((ms + 324e5 - Date.UTC(new Date(ms + 324e5).getUTCFullYear(), 0, 1)) / 864e5);
const at = (text, weather, celsius) => { const ms = Date.parse(text + '+09:00'); return momentOf(ms, dayOf(ms), (ms + 324e5) % 864e5 / 36e5, weather, celsius); };

const LIMIT = { lanterns: [560, 1700], kitchen: [900, 500], jars: [600, 200], burner: [230, 160], shoes: [30, 380], sweep: [10, 190] };
const seen = new Set(); // a leaf on the ground is drawn from both sides: half of its normals look down
for (const t of [at('2026-05-20T12:00'), at('2026-05-20T21:30'), at('2026-10-25T04:10'), at('2026-11-05T09:00'), at('2026-11-06T09:00'), at('2026-11-07T09:00'), at('2026-01-10T07:00', { mode: 'snow' }, -9), at('2026-07-01T10:00')]) {
  for (const id of ['woljeongsa', 'songgwangsa']) {
    const place = places.find(p => p.id === id);
    const part = partNow(place, t)?.id;
    for (const piece of place.pieces) {
      const state = stateOf(piece, t, part);
      if (!shown(piece, state)) continue;
      const kind = `${piece.role}:${state}`;
      seen.add(kind);
      const [far, near] = LIMIT[piece.role] || [230, 230];
      const site = { k: kind, x: 40, z: 30, r: piece.r + 1.2, piece: { ...piece, x: 40, z: 30 }, state };
      const built = checkSite(temple, site, env, { far, near, high: 4, deep: 2.6 });
      for (const g of built.shapes) assert(outward(g) > (piece.role === 'sweep' ? .65 : .95), `${kind}: normals ${outward(g)}`);
      for (const [str] of built.texts) assert(!/undefined|null|NaN/.test(str), `${kind}: ${str}`);
    }
  }
}
for (const kind of ['burner:lit', 'burner:', 'shoes:service', 'shoes:', 'spring:frozen', 'spring:', 'board:winter', 'brooms:winter', 'kitchen:day1', 'kitchen:day2', 'kitchen:day3', 'lanterns:hang', 'lanterns:lit', 'sweep:snow', 'sweep:leaves', 'jars:', 'bench:']) assert(seen.has(kind), `${kind} was not among ${[...seen].join(', ')}`);
assert(!seen.has('kitchen:') && !seen.has('sweep:') && !seen.has('lanterns:away'));

// the list of the shared mesh: nothing away from a temple, a new key when a state changes
globalThis.__game = { weather: { mode: 'clear' } };
const p = places.find(q => q.id === 'magoksa');
assert.equal(temple.sites(data, p.x + 9000, p.z, 210, env).length, 0);
const list = temple.sites(data, p.x, p.z, 210, env);
assert(list.length >= 7 && list.every(s => s.k.startsWith(temple.follows)));
assert.equal(new Set(list.map(s => s.k)).size, list.length);
globalThis.__koopTemples = false;
assert.equal(temple.sites(data, p.x, p.z, 210, env).length, 0, 'the switch of the cost bench');
console.log(`temples shapes: ${seen.size} states [OK]`);
