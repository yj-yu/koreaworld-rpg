// Regenerate independently of the contact sheet. Names are stable across sheets with different tile orders.
// Compile footprints separately so opening an unrelated model never loads them.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { studioBuildings } from './bodies.mjs';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { deflateRawSync, inflateRawSync } from 'node:zlib';
import '../lib/world-static.mjs';
import { districtName, districtPaint } from '../../public/app-ext/north-world.js';
import { localLandmarkFiles } from '../../tests/helpers/landmark-meshes.mjs';

const root = new URL('../../public/', import.meta.url);
const json = file => JSON.parse(readFileSync(new URL(file, root)));
const translations = { ...json('i18n/en.json'), ...json('../scripts/project-atlas/labels.json') };
const catalogue = {};
const checking = process.argv.includes('--check');
function publish(name, bytes) {
  const file = new URL('project/' + name, root);
  // Different zlib releases can encode the same mesh differently.
  // Keep the published bytes across platforms if the mesh is unchanged.
  if (name.endsWith('.bin') && existsSync(file)) {
    if (inflateRawSync(readFileSync(file)).equals(inflateRawSync(bytes))) return;
  }
  if (checking) assert(readFileSync(file).equals(bytes),name);
  else writeFileSync(file, bytes);
}

const restore = localLandmarkFiles();
try {
  const { LandmarkAssembler, heroRegionFor, SEOUL_TOP15_META: models } = await import('../../src/landmarks/index.js');
  const count = new Map();
  for (const { name } of models) count.set(name, (count.get(name) || 0) + 1);
  if (!checking) mkdirSync(new URL('project/geometry/', root), { recursive: true });
  const plans = studioBuildings();
  const source = Buffer.from(JSON.stringify(plans));
  const stamp = createHash('sha256').update(source).digest('hex').slice(0,12);
  publish('geometry/buildings.bin', deflateRawSync(source, {level:9}));
  for (const { id, glb, name, gu } of models) {
    const label = translations[name];
    const district = count.get(name) > 1;
    assert(label && (!district || translations[gu]), id);
    const entry = catalogue[id] = district ? [name + ' (' + gu + ')', label + ' (' + translations[gu] + ')'] : [name, label];
    if (glb) {
      const file = glb.match(/^models\/heroes\/([\w-]+)\.glb$/)?.[1];
      assert(file, glb);
      if (plans[id]) entry.push(plans[id].file || file, stamp);
      else if (file !== id) entry.push(file);
    } else {
      entry.push(null);
      const assembler = new LandmarkAssembler();
      (await heroRegionFor(id)())[id](assembler);
      const meshes = [];
      for (const [bucket, builder] of Object.entries(assembler.b)) {
        const geometry = builder.toGeometry();
        if (geometry) meshes.push([bucket, geometry.toJSON().data]);
      }
      assert(meshes.length, id);
      publish('geometry/' + id + '.bin', deflateRawSync(JSON.stringify(meshes)));
    }
  }
  for (const col of [0, 1]) assert.equal(new Set(Object.values(catalogue).map(entry => entry[col])).size, models.length);
  // Keep the three published links. Prefix the other place keys since
  // both catalogues contain e.g. "assembly". Never index fictional sites.
  const north = JSON.parse(inflateRawSync(readFileSync(new URL('north/atlas.bin', root))));
  const districts = new Map();
  const paint = districtPaint();
  for (const site of north.sites) {
    const name = districtName(site);
    if (!districts.has(name)) districts.set(name, { name, pack:site.pack, sites:[] });
    districts.get(name).sites.push(site);
  }
  for (const district of districts.values()) {
    const { panel, station, finish } = paint(district);
    const pack = district.pack || (district.name === '평양' ? 'models' : 'cities');
    for (const { key, name, en } of district.sites) {
      if (name.includes('(가상)')) continue;
      const id = ['ryugyong','namdae','puyong'].includes(key) ? key : 'kp-' + key;
      assert(!Object.hasOwn(catalogue, id) && name && en, id);
      // Only the district, finish provider and artwork are needed to
      // resolve this mesh. Keep terrain, paths and model data in the game.
      const source = { key, pack };
      if (finish) source.finish = finish;
      if (station) source.station = station;
      if (panel) source.panel = true;
      catalogue[id] = [name, en, source];
    }
  }
  publish('models.json', Buffer.from(JSON.stringify(catalogue) + '\n'));
  console.log('Project model catalogue', Object.keys(catalogue).length, 'sites');
} finally { restore(); }
