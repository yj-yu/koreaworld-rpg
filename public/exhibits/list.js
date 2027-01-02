// Ships, aircraft and engines that stand outside Seoul to be walked round, as places of public/visit: [id, latitude, longitude, metres at which it wakes, loader].
// Everything about a place is in places.js and is fetched when the player is near.
const open = id => () => import('./site.js').then(m => m.open(id));
export const EXHIBITS = [
  ['exhibit-gunsan', 35.98966, 126.71716, 1100, open('gunsan')],
  ['exhibit-sapgyo', 36.89139, 126.82528, 1100, open('sapgyo')],
  ['exhibit-yeosu', 34.7396, 127.7363, 700, open('yeosu')],
  ['exhibit-namhae', 34.9427, 127.8752, 800, open('namhae')],
  ['exhibit-tongyeong', 34.8437, 128.4248, 800, open('tongyeong')],
  ['exhibit-sacheon', 35.07148, 128.0629, 900, open('sacheon')],
  ['exhibit-uiwang', 37.31415, 126.9507, 600, open('uiwang')],
  ['exhibit-imjingak', 37.88954, 126.74019, 600, open('imjingak')],
  ['exhibit-punggi', 36.87385, 128.52444, 600, open('punggi')],
  ['exhibit-sammu', 33.4917, 126.492, 600, open('sammu')],
];
