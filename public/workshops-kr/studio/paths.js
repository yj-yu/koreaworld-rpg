// These are puzzle boards, not maps of the real yards. Each has one solution.
// Keeping that route also lets us offer hints without searching on a phone.
export const yards = [
  { name: '순창고추장민속마을', title: '작은 장독마당', size: 3, route: [0, 3, 4, 1, 2, 5, 8, 7] },
  { name: '순창 고추장익는 마을', title: '굽은 돌담길', size: 4, route: [0, 4, 5, 1, 2, 3, 7, 6, 10, 11, 15, 14, 13, 12] },
  { name: '세종전통장류박물관', title: '두 갈래 장독길', size: 5, route: [0, 5, 10, 15, 20, 21, 22, 17, 12, 11, 6, 1, 2, 3, 4, 9, 8, 13, 14, 19, 24, 23] },
];

export const yardFor = place => place.crafts.includes('jang') && yards.find(y => y.name === place.name);
export const walked = (kept, yard) => kept[yard.name]?.yard === 1;

export function canStep({ size, route }, path, cell) {
  if (!route.includes(cell) || path.includes(cell)) return false;
  if (cell === route.at(-1) && path.length !== route.length - 1) return false;
  const last = path.at(-1);
  return Math.abs(cell % size - last % size) + Math.abs(Math.floor(cell / size) - Math.floor(last / size)) === 1;
}

export function hintFor(yard, path) {
  if (!path.every((n, i) => yard.route[i] === n)) return -1;
  return yard.route[path.length];
}

export function finishWalk(kept, yard, path) {
  if (path.length !== yard.route.length || !yard.route.every((n, i) => path[i] === n) || walked(kept, yard)) return false;
  (kept[yard.name] ||= {}).yard = 1;
  return true;
}
