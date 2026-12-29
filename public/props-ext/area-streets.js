// Street details that belong to one well-known area, loaded by wall-parts.js. Each one sleeps until the
//   player is near.
import { createRedRoad } from './red-road.js';
import { createSharosu } from './sharosu-gil.js';
import { createJeonju } from './jeonju-streets.js';
import { createSnuNorth } from './snu-north.js';
import { createJongnoStreet } from './jongno-street.js';
import { createJongnoSites } from './jongno-sites.js';
import { createStorefronts } from './storefronts.js';
import { createCoast } from '../coast/index.js';
import { createCaves } from '../caves/index.js';
import { createMuseums } from '../museums/index.js';
import { createSkywalks } from '../skywalks/index.js';
import { createVisit } from '../visit/index.js';
import { AREAS, createSignStreet } from './myeongdong-street.js';

export function createAreaStreets(deps, scene) {
  const parts = [createRedRoad(deps, scene), createSharosu(deps, scene), createJeonju(deps, scene), createSnuNorth(deps, scene), createJongnoStreet(deps, scene), createJongnoSites(deps, scene), createStorefronts(deps, scene), createVisit(deps, scene), createCoast(deps, scene), createSkywalks(deps, scene), createMuseums(deps, scene), createCaves(deps, scene), ...AREAS.map(area => createSignStreet(deps, scene, area))];
  return { dispose() { for (const p of parts) p.dispose(); } };
}
