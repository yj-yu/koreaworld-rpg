// The road bake offsets stops from the centreline. In a few narrow blocks
// the nominal kerb falls inside a building. Move only the affected direction
// along the same edge, leaving the timetable, terminal pin and route intact.
// [name, x and z in dm, heading in hundredths, signed shift in metres].
// Matching the input as well as the name distinguishes the two Heungdeok
// stop records. A different road snap needs another terrain check.
export const corrections = [
  ['수원역', 18161, 333483, 36, 93, -15],
  ['평택', 96981, 639176, 60, 80, 15],
  ['임실', 269393, 2164739, -57, -82, 22],
  ['전북강진', 161212, 2259834, 84, -54, -4],
  ['흥덕', -245565, 2271855, -61, -80, -34],
  ['흥덕', -246065, 2271870, 51, -86, 30],
  ['수산', 1525323, 2431841, -96, 29, 12],
  ['남창', -308901, 3507665, 5, -100, -14],
  ['산정', -403777, 3546381, 60, -80, 15]
];

export function shiftPoint([, x, z, dx, dz, metres]) {
  const scale = metres * 10 / Math.hypot(dx, dz);
  return [Math.round(x + dx * scale), Math.round(z + dz * scale)];
}

export const tileKey = (x, z) => Math.floor(x / 80000) + '_' + Math.floor(z / 80000);

// Run after the directions and tile memberships have been assigned. A full
// rebake and the small incremental update share this same checked operation.
export function placeKerbs(names, tiles) {
  const changes = [];
  for (const rule of corrections) {
    const [name, x, z, dx, dz] = rule;
    const [a, b] = shiftPoint(rule), key = tileKey(x, z);
    if (key !== tileKey(a, b)) throw Error(name + ': crosses a tile boundary');
    const matches = tiles.get(key)?.s.filter(([u, v, tx, tz, id]) =>
      id !== undefined && names[id]?.[0] === name && tx === dx && tz === dz &&
      ((u === x && v === z) || (u === a && v === b)));
    if (matches?.length !== 1) throw Error(name + ': recheck the road snap at ' + [x, z]);
    const [stop] = matches;
    const [, px, pz] = names[stop[4]];
    if (Math.hypot(Math.round(a / 10) - px, Math.round(b / 10) - pz) > 50)
      throw Error(name + ': beyond the coach guide radius');
    if (stop[0] !== a || stop[1] !== b) changes.push({ key, stop, a, b });
  }
  for (const { stop, a, b } of changes) {
    stop[0] = a;
    stop[1] = b;
  }
  return new Set(changes.map(c => c.key));
}
