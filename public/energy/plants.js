// Real power plants at runtime: fetches public/data/energy/power-plants.json the first time something asks (the place search when
// it is first opened), keeps one copy and lets go of it on release(). Nothing here runs at boot and nothing is drawn.
// Figures are plant sizes of the Global Power Plant Database v1.3.0 (2021, CC BY 4.0), see plants-core.js.
import { placeRows } from './plants-core.js';

let pending = null;

// The table, or a rejected promise that may be asked again
export function loadPlants() {
  return pending ||= fetch(new URL('../data/energy/power-plants.json', import.meta.url))
    .then(r => { if (!r.ok) throw new Error('power-plants.json ' + r.status); return r.json(); })
    .catch(e => { pending = null; throw e; });
}

export function releasePlants() { pending = null; }

// Rows for src/search: [name, detail, kind, x, z] with en set, so the name is found by its Latin spelling without the dictionary.
// toXZ(lat, lon) is the search's own projection.
export async function plantSearchRows(toXZ) {
  const doc = await loadPlants();
  return placeRows(doc).map(p => Object.assign([p.name, p.detail, p.kind, ...toXZ(p.lat, p.lon)], { en: p.name.toLowerCase().replace(/[^a-z0-9]/g, '') }));
}
