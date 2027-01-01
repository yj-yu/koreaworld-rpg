// node scripts/journey/walk-packs.mjs [--check]
// Preserve catalogue indices so changing the download size never changes a walk.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { pathToFileURL } from 'node:url';
import { provinces } from '../../public/journey/heritage-directory-core.js';
import { treeProvinces } from '../../public/journey/tree-directory-core.js';
import { regionalPhotoRows } from '../../public/journey/photo-data.js';
import { readWalkSite, SCENE_BASE, signature } from '../../public/journey/district-walk-sites.js';

export function provincePacks(code, photos) {
  function read(sources) {
    const url = sources.find(([p]) => p === code)[2];
    const data = JSON.parse(readFileSync(url));
    if (data.v !== 1 || data.province !== code) throw Error('Unexpected source ' + url);
    return data.rows;
  }
  return { trees: read(treeProvinces), heritage: read(provinces), photos };
}

function localRows(province, walks, photos) {
  const packs = provincePacks(province, photos);
  const sources = [packs.trees, packs.heritage, photos];
  const selected = new Map();
  for (const [city, expected, ...refs] of walks) {
    if (!city.startsWith(province + ' ')) continue;
    const sites = refs.map(ref => {
      const site = readWalkSite(city, ref, packs);
      if (!site) throw Error('Invalid walk reference ' + city + ' ' + ref);
      const kind = ref % 3, index = Math.floor(ref / 3);
      // Supplemental scenes already live in the walk module.
      if (kind !== 2 || index < SCENE_BASE) selected.set(ref, sources[kind][index]);
      return site;
    });
    if (signature(sites) !== expected) throw Error('Rebake district walk for ' + city);
  }
  return [...selected].sort(([a], [b]) => a - b);
}

export function writeWalkPacks(walks, check = false) {
  const dir = new URL('../../public/data/walk-local/', import.meta.url);
  const photos = regionalPhotoRows();
  if (!check) mkdirSync(dir, { recursive: true });
  for (const [province, , source] of provinces) {
    const rows = localRows(province, walks, photos);
    const file = new URL(basename(source.pathname), dir);
    const data = JSON.stringify({ v: 1, province, rows }) + '\n';
    if (check) {
      if (readFileSync(file, 'utf8').replace(/\r\n/g, '\n') !== data) throw Error('Rebake ' + file);
    } else writeFileSync(file, data);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { walkRows } = await import('../../public/journey/district-walk-data.js');
  writeWalkPacks(walkRows(), process.argv.includes('--check'));
}
