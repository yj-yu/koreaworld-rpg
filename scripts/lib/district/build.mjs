// Build the models of a district and enter them in the game's catalogue. Called by scripts/<district>/build.mjs:
// node scripts/<district>/build.mjs [area ...]     builds the named areas (all without a name)
// node scripts/<district>/build.mjs --catalogue    only rewrites the catalogue from out/*.json
import fs from 'node:fs';
import { toLatLon } from './site.mjs';

/** site: the result of district(). label: what the tree clearings of its lots are called in landmark-tree-clear.json. */
export async function buildDistrict({ dir, ground, gradePads, ownsTile }, { gu = '경기 성남시', label: prefix = '지방 랜드마크 ' } = {}) {
  const args = process.argv.slice(2), names = args.filter(a => !a.startsWith('--'));
  if (!args.includes('--catalogue')) {
    const all = fs.readdirSync(new URL('areas/', dir)).filter(f => f.endsWith('.mjs')).map(f => f.slice(0, -4)).sort();
    for (const n of names.length ? names : all) console.log(n, JSON.stringify(await (await import(new URL(`areas/${n}.mjs`, dir))).default()));
  }

  const read = f => JSON.parse(fs.readFileSync(`public/data/${f}.json`));
  const world = read('world-static'), catalog = read('landmarks-meta'), trees = read('landmark-tree-clear');
  const put = (list, value, same = a => a.id === value.id) => { const i = list.findIndex(same); list[i < 0 ? list.length : i] = value; };
  const english = {};
  for (const f of fs.readdirSync(new URL('out/', dir)).filter(f => f.endsWith('.json')).sort()) {
    const a = JSON.parse(fs.readFileSync(new URL('out/' + f, dir))), [lat, lon] = toLatLon(...a.origin);
    put(catalog.meta, {
      id: a.id, name: a.name, gu, inline: true, lat, lon, h: a.h, r: a.r, kr: 1, far: true, near: 2000, pre: 300, ev: 600, approxDims: true, approxFacade: true, approxPosition: 1, walkableRoof: true,
      emissiveNight: 1, glb: `models/heroes/${a.id}.glb`, ry: 0, coll: a.coll, yOff: 0, ...(a.plat?.length ? { plat: a.plat, walkSlope: true } : {}), ...(a.trees.length ? { trees: 'zelk', treePts: a.trees.map(([x, z, h, kind = 'zelk', y = ground(x, z)]) => [+(x - a.origin[0]).toFixed(1), +(z - a.origin[1]).toFixed(1), h, kind, +y.toFixed(1)]) } : {}),
    });
    catalog.farShapes[a.id] = a.far; catalog.skyline.walls[a.id] = a.finish; world.landmarkDemY[a.id] = a.y;
    english[a.name] = a.title;
    // Each building is a name on the map. Its lot keeps the plain map block, parked cars and street props out of the model.
    for (const { id, name, title, lot, h } of a.buildings) {
      const c = lot.reduce((s, p) => [s[0] + p[0] / lot.length, s[1] + p[1] / lot.length], [0, 0]), r = Math.max(...lot.map(p => Math.hypot(p[0] - c[0], p[1] - c[1])));
      const at = toLatLon(...c), hero = { id, name, gu, lat: at[0], lon: at[1], h: +h.toFixed(1), exclusionRadius: Math.ceil(r), exclusionPoly: lot.map(p => toLatLon(...p)), kr: 1, est: 1, excludeYards: true };
      put(world.heroLandmarks, hero);
      const label = prefix + name;
      put(trees.circles, [...at, Math.ceil(r), label], t => t[3] === label);
      english[name] = title;
    }
  }
  for (const [f, data] of [['world-static', world], ['landmark-tree-clear', trees]]) fs.writeFileSync(`public/data/${f}.json`, JSON.stringify(data, null, 2) + '\n');
  fs.writeFileSync('public/data/landmarks-meta.json', JSON.stringify(catalog, (_, v) => Object.is(v, -0) ? '__NEG_ZERO__' : v).replaceAll('"__NEG_ZERO__"', '-0'));
  const rows = gradePads();
  if (rows.length) { // Earthworks. Rows of the district's own tiles are replaced as a whole.
    const f = 'public/data/korea-atlas.json', atlas = JSON.parse(fs.readFileSync(f));
    atlas.cfg.pads = [...atlas.cfg.pads.filter(p => !ownsTile(p[0], p[1])), ...rows]; fs.writeFileSync(f, JSON.stringify(atlas));
  }
  const file = 'public/i18n/en.json', have = JSON.parse(fs.readFileSync(file)), add = Object.entries(english).filter(([k]) => !have[k]);
  if (add.length) fs.writeFileSync(file, fs.readFileSync(file, 'utf8').trimEnd().slice(0, -1).trimEnd() + add.map(e => `,\n  ${JSON.stringify(e[0])}: ${JSON.stringify(e[1])}`).join('') + '\n}\n');
}
