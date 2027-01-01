// Road markings of the NGII HD road map as the marks builder needs them: rings of B3 arrows, B2 lines and A2 lane links,
// in game metres, read tile by tile from survey-3d. Heights are metres of the source, good only for differences.
import { surveyReader } from '../regional-decks/survey-links.mjs';

// [x, z, height] of a delta coded path, or nothing where a height is missing.
export function decodePath(path) {
  const P = [];
  let x = 0, z = 0, y = 0;
  for (let i = 0; i < path.length; i += 3) {
    if (path[i + 2] === null) return;
    x += path[i]; z += path[i + 1]; y += path[i + 2];
    P.push([x / 100, z / 100, y / 100]);
  }
  return P;
}

// Calls visit[layer](properties by name, shape) for the wanted layers. Objects that the source marks as faulty are left out;
// an object without an id is not.
export function scan(reader, visit, { tiles = Object.keys(reader.index.tiles), wanted = {} } = {}) {
  const layers = Object.keys(visit), fields = layers.map(l => reader.index.layers[l].fields);
  let faulty = 0;
  for (const id of tiles) {
    const { counts } = reader.index.tiles[id];
    if (!layers.some(l => counts[l])) continue;
    for (const line of reader.tile(id).split('\n')) {
      const k = layers.indexOf(line.slice(2, 4));
      if (k < 0 || wanted[layers[k]] && !wanted[layers[k]].test(line)) continue;
      const [, , , flags, values, shape] = JSON.parse(line);
      if (flags & 7) { faulty++; continue; }
      visit[layers[k]](name => values[fields[k].indexOf(name)], shape);
    }
  }
  return faulty;
}

export { surveyReader };
