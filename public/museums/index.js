// National museums outside Seoul that one can walk into (data/museums/museums.json: halls, pieces, sizes, sources, what is estimated). This entry holds only where
// their doors are. A museum's own file and the modules are fetched when the player comes near its door; the halls (room.js) exist only during a visit.
import { PLACES as houses } from '../lithouses/places.js';
import { createSites, readTable } from '../walkin/sites.js';
import { PLACES } from './places.js';

export const createMuseums = ({ THREE }, scene) => createSites(scene, {
  tag: 'museums', places: [...PLACES, ...houses.map(([id, ...at]) => ['lit-' + id, ...at]), ['seoul', 175, 4720, 185]],
  async load(id) {
    if (id.startsWith('lit-')) {
      const [m, house] = await Promise.all([import('../lithouses/site.js'), readTable(`data/lithouses/${id.slice(4)}.json`)]);
      return () => m.createHouse({ THREE, scene }, house);
    }
    const [m, museum] = await Promise.all([import('./site.js'), id === 'seoul' ? import('./seoul.js').then(m => m.seoul) : readTable(`data/museums/${id}.json`)]);
    return () => m.createSite({ THREE, scene }, museum);
  },
});
