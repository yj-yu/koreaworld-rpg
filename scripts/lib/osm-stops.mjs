// Every bus stop of OpenStreetMap (via Overture, ODbL) as it stood before public/bus replaced the stop tiles of whole
// cities with the stops of real routes. Bakes that find a place by its stop name (a harbour, a terminal, a sight) read
// these, because a place does not move when the stops drawn in the game do.
import fs from 'node:fs';
import zlib from 'node:zlib';

/** [[x, z, name]] in metres from the manifest origin, in the order of the old tiles (by file name, then by row). */
export function osmStops() {
  const file = new URL('../../data/bus/official/osm-stops.tsv.gz', import.meta.url), tiles = new Map();
  for (const line of zlib.gunzipSync(fs.readFileSync(file)).toString('utf8').trimEnd().split('\n')) {
    const f = line.split('\t'), x = +f[0], z = +f[1], key = `bs_${Math.floor(x / 160000)}_${Math.floor(z / 160000)}.json`;
    tiles.has(key) || tiles.set(key, []);
    tiles.get(key).push([x / 10, z / 10, f[4]]);
  }
  return [...tiles.keys()].sort().flatMap(key => tiles.get(key));
}
