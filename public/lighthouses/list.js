// The lighthouses of stations.js as places of public/visit: [id, latitude, longitude, metres at which it wakes, loader]
import { GROUPS } from './stations.js';

const WAKE = 1500; // a white tower on a headland is seen from far along the shore
export const LIGHTHOUSES = GROUPS.map(group => ['light-' + group[0].id, group[0].lat, group[0].lon, WAKE, () => import('./visit.js').then(m => m.open(group))]);
