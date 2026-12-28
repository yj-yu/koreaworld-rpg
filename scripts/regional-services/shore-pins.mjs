import { readFileSync, existsSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { xz } from '../lib/korea-cells.mjs';

const root = fileURLToPath(new URL('../../public/', import.meta.url));
const kinds = ['fishery', 'lighthouse', 'waterfall', 'attraction', 'park', 'village',
  'mountain', 'forest', 'restroom', 'monument', 'tree', 'touristinfo', 'heritage',
  'temple', 'museum', 'clinic', 'pharmacy', 'market', 'bookstore', 'library',
  'traditional', 'machinery', 'mill', 'fuel', 'sport', 'civic', 'grocer'];

// A bridge can be an attraction or a monument even where there is no deck
// mesh. Avoid those references as well as stops named in other categories.
const excluded = /대교|육교|현수교|철교|돌다리|다리$|교(?:$|\))|교량|버스|정류장|터널|펌프장|안전센터/;

// The near worker builds regional prisms, not the separate hero models.
// Keep their entire reserved footprints outside the start and test walk.
function landmarkBuffer() {
  const { heroLandmarks } = JSON.parse(readFileSync(join(root, 'data/world-static.json')));
  const circles = heroLandmarks.map(({ lat, lon, exclusionRadius }) =>
    [...xz(lon, lat), 70 + (exclusionRadius || 100)]);
  return (x, z) => circles.some(([a, b, r]) => (x - a) ** 2 + (z - b) ** 2 <= r * r);
}

// The optional 40 m WorldCover screen only limits offline terrain builds.
// It never establishes that a pin is actually wet or a walk start is dry.
function nearWater() {
  const tiles = new Map();
  function water(i, j) {
    const u = Math.floor(i / 400), v = Math.floor(j / 400);
    const path = join(root, 'korea', 'lc_' + u + '_' + v + '.bin');
    if (!tiles.has(path)) {
      const data = existsSync(path) ? inflateRawSync(readFileSync(path)) : null;
      if (data && (data.length < 160008 || data.toString('ascii', 0, 4) !== 'SKLC' ||
          data.readUInt16LE(4) !== 400 || data.readUInt16LE(6) !== 40)) throw Error('Bad cover: ' + path);
      if (tiles.size >= 32) tiles.delete(tiles.keys().next().value);
      tiles.set(path, data);
    }
    return tiles.get(path)?.[8 + (j - 400 * v) * 400 + i - 400 * u] === 13;
  }
  return (x, z) => {
    const i = Math.floor(x / 40), j = Math.floor(z / 40);
    for (let a = i - 1; a <= i + 1; a++) {
      for (let b = j - 1; b <= j + 1; b++) if (water(a, b)) return true;
    }
    return false;
  };
}

export function shorePins(catalog = root) {
  const { terrain } = JSON.parse(readFileSync(join(root, 'chunks/manifest.json')));
  const seoul = new Set(terrain.tiles);
  const { version, nearby, areas } = JSON.parse(readFileSync(join(catalog, 'app-ext/regional-index.json')));
  if (version !== 1) throw Error('Unexpected regional catalog');
  const pins = [], wet = nearWater(), reserved = landmarkBuffer();
  for (const kind of kinds) for (const leaf of nearby[kind]) {
    const hash = leaf.at(-1);
    if (!/^[a-f0-9]{20}$/.test(hash)) throw Error('Invalid page key');
    const text = readFileSync(join(catalog, 'korea/regional-pages', hash + '.json'), 'utf8').replaceAll('\r\n', '\n');
    if (!createHash('sha256').update(text).digest('hex').startsWith(hash)) throw Error('Bad page: ' + hash);
    for (const [name, x, z, type, area] of JSON.parse(text)) {
      if (type !== kind || !Number.isSafeInteger(x) || !Number.isSafeInteger(z)) throw Error('Invalid shore pin');
      if (!area || !areas[area] || excluded.test(name) ||
          seoul.has(Math.floor(x / 1000) + ',' + Math.floor(z / 1000))) continue;
      if (!['fishery', 'lighthouse', 'waterfall'].includes(kind) && !wet(x, z)) continue;
      if (!reserved(x, z)) pins.push([name, x, z, kind, area]);
    }
  }
  // Inserting a walk offset can repack the leaves. The output must not
  // depend on page order or the presence of previously computed offsets.
  pins.sort((a, b) => a[1] - b[1] || a[2] - b[2] ||
    (a[3] < b[3] ? -1 : a[3] > b[3] ? 1 : a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  return { areas, pins };
}
