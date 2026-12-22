// Street details that belong to one well-known Seoul area, loaded by wall-parts.js. Each one sleeps until the
//   player is near.
import { createRedRoad } from './red-road.js';
import { AREAS, createSignStreet } from './myeongdong-street.js';

export function createAreaStreets(deps, scene) {
  const parts = [createRedRoad(deps, scene), ...AREAS.map(area => createSignStreet(deps, scene, area))];
  return { dispose() { for (const p of parts) p.dispose(); } };
}
