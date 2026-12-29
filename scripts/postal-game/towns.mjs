import { readFileSync } from 'node:fs';
import { createPlaces } from '../../public/countryside/town/places.js';
import { layout, stateOf } from '../../public/countryside/town/plan.js';

// Enumerate the same planned pairs as the game. Local slope, foreground
// collisions and the streaming budget can still hide either piece at runtime.
export function towns() {
  const file = new URL('../../public/data/country/towns.json',import.meta.url);
  const all = [];
  for (const row of JSON.parse(readFileSync(file)).towns) {
    const [,x,z] = row;
    for (const place of createPlaces([row]).near(x,z,600)) {
      if (place.role !== 'notice') continue;
      const state = stateOf(place,{ day:144, hour:10, weekday:2, holiday:false, wind:1 });
      if (!state.lockers) continue;
      const pieces = layout(place,state);
      if (pieces.some(item => item.shape === 'mapBoard') && pieces.some(item => item.shape === 'lockers')) {
        all.push([place.sido, place.county, place.town]);
      }
    }
  }
  return all;
}

if (process.argv.includes('--dump')) {
  process.stdout.write(JSON.stringify(towns()));
}
