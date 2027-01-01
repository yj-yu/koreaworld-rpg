// Caves and a mine outside Seoul that one can walk into (data/caves/caves.json: facts, sources, what is estimated). This entry holds only where their gates are.
// The table and the modules are fetched when the player comes near a gate, on the clock of the street layer; the cave itself (room.js) exists only during a visit.
import { createSites, readTable } from '../walkin/sites.js';
import { PLACES } from './places.js';

export function createCaves({ THREE }, scene) {
  let table = null;
  const facts = () => (table ||= readTable('data/caves/caves.json').catch(e => { table = null; throw e; }));
  return createSites(scene, {
    tag: 'caves', places: PLACES,
    async load(id) {
      const [m, rows] = await Promise.all([import('./site.js'), facts()]);
      return () => m.createSite({ THREE, scene }, rows.find(r => r.id === id));
    },
  });
}
