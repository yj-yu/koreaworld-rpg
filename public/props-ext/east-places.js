// The beaches of the east coast and what only they have. Same rows as busan-places.js, which loads them, each file part is fetched near its beach.
const from = id => () => import('./east-beaches.js').then(m => ({ site: m[id] }));
// [name, longitude, latitude, metres at which its file is fetched, loader]
export const PLACES = [
  ['sokcho beach', 128.6040, 38.1906, 1100, 'sokcho'],
  ['naksan beach', 128.6335, 38.1181, 1000, 'naksan'],
  ['jukdo beach', 128.7598, 37.9744, 950, 'jukdo'],
  ['maengbang beach', 129.2341, 37.3895, 1000, 'maengbang'],
  ['anmok beach', 128.9476, 37.7736, 1000, 'anmok'],
  ['gyeongpo beach', 128.9088, 37.8063, 1100, 'gyeongpo'],
].map(([name, lon, lat, r, id]) => [name, lon, lat, r, from(id)]);
