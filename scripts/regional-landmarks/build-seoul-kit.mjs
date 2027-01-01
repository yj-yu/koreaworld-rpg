#!/usr/bin/env node
// Places outside Seoul drawn with the kit of the Seoul landmarks (scripts/lib/seoul-icons).
// Writes the model, its manifest and its file in ./bespoke. Heights and plans come from the drawing itself.
//   node scripts/regional-landmarks/build-seoul-kit.mjs [id ...] && node scripts/regional-landmarks/register-bespoke.mjs
import fs from 'node:fs';
import path from 'node:path';
import { validateBytes } from 'gltf-validator';
import { BESPOKE_DIR } from '../lib/bespoke-sites.mjs';
import { xzToLatLon } from '../lib/heritage-park-kit.mjs';

const ROOT = path.resolve(import.meta.dirname, '../..'), fix = (v, k = 2) => +v.toFixed(k);
const PLACES = {
  'daegu-history': { enGu: 'Jung-gu, Daegu', notes: 'Former Daegu branch of the Industrial Bank of 1932. Plan from OpenStreetMap way 417152502, heights and openings by eye from one photograph of the two street fronts. The east and north walls, the relief patterns, the light well and the lit rooms are estimates.' },
  'gunsan-chosen-bank': { enGu: 'Gunsan, Jeonbuk', notes: 'Former Bank of Chosen of 1922, today the Gunsan Modern Architecture Museum. Plan from OpenStreetMap way 842713151, heights counted on open photographs to about 0.3 m. The sides, the back and the depth of the portal are estimates.' },
  'gunsan-18bank': { enGu: 'Gunsan, Jeonbuk', notes: 'Former Eighteenth Bank of 1907, today the Gunsan Modern Art Museum. Plan from OpenStreetMap way 649561093, heights counted on open photographs to about 0.3 m. The sides, the back and the two small rear houses are estimates.' },
  'cheongnamdae': { enGu: 'Cheongju, Chungbuk', notes: 'Main building of Cheongnamdae, a lakeside villa of 1983. Plan from OpenStreetMap way 968080608, the lawn front measured by eye on three open photographs to about 0.3 m, heights to about 5 %. The east end, the rear upper walls, the windows of the west and north sides and the lit rooms are estimates. The site is levelled as the photographs show it.' },
  'bonte-museum': { enGu: 'Seogwipo, Jeju', notes: 'Two galleries of exposed concrete beside a long water court, 2012. Plans from OpenStreetMap ways 645842838, 645842840 and 645842843. The open frame, eave, columns, tiled wall, walkway and water were measured from three open photographs of the water court to about 10 percent. All other fronts, the wedge building behind, the garden wall, the roofs and the lit rooms are estimates.' },
};
const wanted = process.argv.slice(2);
for (const [id, { enGu, notes }] of Object.entries(PLACES)) {
  if (wanted.length && !wanted.includes(id)) continue;
  const { place, build } = await import(`../lib/seoul-icons/${id}.mjs`), site = place(), { name, english, gu, x, z, h } = site;
  const { asset, coll, far } = await build(site), glb = `models/heroes/${id}.glb`;
  const { issues } = await validateBytes(new Uint8Array(asset.buffer));
  if (issues.numErrors + issues.numWarnings) throw new Error(JSON.stringify(issues.messages.slice(0, 4)));
  fs.writeFileSync(path.join(ROOT, 'public', glb), asset.buffer);
  const outline = site.outline.map(([a, b]) => [fix(a - x), fix(b - z)]), reach = Math.ceil(Math.max(...outline.map(p => Math.hypot(...p))));
  const [lat, lon] = xzToLatLon(x, z).map(v => fix(v, 7));
  const trees = site.clear.map(([a, b, r], i) => [...xzToLatLon(a, b).map(v => fix(v, 7)), r, `실제 건물 ${name}${i ? ' ' + (i + 1) : ''}`]);
  fs.writeFileSync(path.join(BESPOKE_DIR, id + '.json'), JSON.stringify({
    hero: { id, name, gu, lat, lon, h, exclusionRadius: reach, exclusionOutline: outline, kr: 1, est: 1 },
    demY: site.ground,
    meta: { id, r: site.r, far: true, near: site.near, pre: 120, ev: 350, approxFacade: true, approxDims: true, emissiveNight: 1.05, walkableRoof: true, glb, ry: 0,
      // steps below the ground at the middle of the house carry nobody
      coll: coll.filter(c => c.h > .02).map(c => ({ ...c, h: fix(c.h), pts: c.pts.map(p => p.map(v => fix(v))) })), yOff: 0 },
    farShapes: far.map(([a, b, c, w, H, d, ry, color]) => ['b', ...[a, b, c, w, H, d, ry].map(v => fix(v, 5)), color]),
    treeClear: trees[0],
    ...(trees.length > 1 && { moreTrees: trees.slice(1) }),
    ...(site.pads && { pads: site.pads }),
    ...(site.lawn && { lawn: site.lawn.map(p => p.map(v => fix(v, 1))) }),
    i18n: { [name]: english, [gu]: enGu },
  }, null, 1) + '\n');
  fs.writeFileSync(path.join(ROOT, 'contributions/assets', id + '.json'), JSON.stringify({ id, kind: 'landmark', name: `${english} (${name})`, files: [glb], license: 'CC-BY-SA-4.0',
    attribution: 'KO-OP (yj-yu/koreaworld-rpg)', author: 'yj-yu', ownWork: true, noBrands: true, aiAssisted: true, origin: [lon, lat], notes: notes + ' All textures are drawn in code.' }, null, 2) + '\n');
  console.log(id, { tris: asset.tris, low: asset.low, bytes: asset.buffer.length, lat, lon, h, demY: site.ground });
}
