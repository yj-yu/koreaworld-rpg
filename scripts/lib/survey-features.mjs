// Any layer of the NGII HD road map (survey-3d of the data-hdmap branch) as plain features in game metres.
// Streams one tile at a time. Callers name the layers they want and may refuse a feature by its box before it is parsed.
import { surveyReader } from './regional-decks/survey-links.mjs';

const BOX = /^\["(\w+)",\d+,\[(-?\d+),(-?\d+),(-?\d+),(-?\d+)\]/;
export { surveyReader };

// One path of the source: first point absolute, then steps, in centimetres. Heights are dropped: their datum is unverified.
export function flatPath(path) {
  const P = []; let x = 0, z = 0;
  for (let i = 0; i < path.length; i += 3) { x += path[i]; z += path[i + 1]; P.push([x / 100, z / 100]); }
  return P;
}

// layers: { A2: box => bool, ... }, box in metres [x0, z0, x1, z1]. Yields { layer, wfs, box, p: named fields, parts }.
// parts: a point layer has one part of one point, a line one part per path, a polygon its outer ring first, then its holes.
export function* surveyFeatures(reader, layers) {
  const names = Object.fromEntries(Object.keys(layers).map(k => [k, reader.index.layers[k].fields]));
  for (const [id, meta] of Object.entries(reader.index.tiles)) {
    if (!Object.keys(layers).some(k => meta.counts[k])) continue;
    for (const line of reader.tile(id).split('\n')) {
      const m = BOX.exec(line.slice(0, 90));
      if (!m || !layers[m[1]]) continue;
      const box = [m[2] / 100, m[3] / 100, m[4] / 100, m[5] / 100];
      if (!layers[m[1]](box)) continue;
      const [layer, wfs, , , fields, shape] = JSON.parse(line), p = {};
      names[layer].forEach((n, i) => { p[n] = fields[i]; });
      const rings = !Array.isArray(shape[0]) ? [shape] : Array.isArray(shape[0][0]) ? shape.flat() : shape;
      yield { layer, wfs, box, p, parts: rings.map(flatPath) };
    }
  }
}
