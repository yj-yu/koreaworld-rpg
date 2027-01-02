// Street details that belong to one well-known area, loaded by wall-parts.js. Each one sleeps until the
//   player is near.
import { createRaceways } from '../raceways/list.js';
import { createRedRoad } from './red-road.js';
import { createSharosu } from './sharosu-gil.js';
import { createJeonju } from './jeonju-streets.js';
import { createSnuNorth } from './snu-north.js';
import { createJongnoStreet } from './jongno-street.js';
import { createJongnoSites } from './jongno-sites.js';
import { createCoast } from '../coast/index.js';
import { createCaves } from '../caves/index.js';
import { createMuseums } from '../museums/index.js';
import { createSkywalks } from '../skywalks/index.js';
import { createVisit } from '../visit/index.js';
import { AREAS, createSignStreet } from './myeongdong-street.js';

import { followNearby } from '../lib/nearby.js';

function cnu(scene) {
  let plant, loading, clear, x, z;
  const leave = followNearby(scene, { period: 1, scan(P, below) {
    if (below || P.x < 31160 || P.x > 33260 || P.z < 130960 || P.z > 134090) {
      clear?.();
      clear = null;
      return false;
    }
    if (!plant) {
      loading ??= import('./cnu-avenues.js').then(m => { plant = m.avenue; }).catch(() => { loading = null; });
      return true;
    }
    const g = globalThis.__game;
    if (g?.streamer && (!clear || Math.hypot(x - P.x, z - P.z) > 55)) {
      clear?.();
      x = P.x; z = P.z;
      clear = plant(g, x, z);
    }
    return true;
  } });
  return { dispose() { leave(); clear?.(); } };
}

export function createAreaStreets(deps, scene) {
  const parts = [createRaceways(deps, scene), cnu(scene), createRedRoad(deps, scene), createSharosu(deps, scene), createJeonju(deps, scene), createSnuNorth(deps, scene), createJongnoStreet(deps, scene), createJongnoSites(deps, scene), createVisit(deps, scene), createCoast(deps, scene), createSkywalks(deps, scene), createMuseums(deps, scene), createCaves(deps, scene), ...AREAS.map(area => createSignStreet(deps, scene, area))];
  return { dispose() { for (const p of parts) p.dispose(); } };
}
