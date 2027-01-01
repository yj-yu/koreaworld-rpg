// Installs Jukrim-dong Cathedral in Chuncheon. The drawing is in scripts/lib/seoul-icons/juklim-cathedral.mjs, which
// uses the stone kit of the Seoul landmarks. The place lies outside the city tiles, so it joins the regional tables.
//   node scripts/regional-landmarks/gangwon/juklim-cathedral.mjs && node scripts/regional-landmarks/register-bespoke.mjs
import fs from 'node:fs';
import path from 'node:path';
import { validateBytes } from 'gltf-validator';
import { latLonToXZ, xzToLatLon } from '../../lib/heritage-park-kit.mjs';
import { survey } from '../../lib/modern-kit.mjs';
import { BESPOKE_DIR } from '../../lib/bespoke-sites.mjs';
import { levelGround } from '../../lib/level-ground.mjs';
import { ANCHOR, AXIS, FRONT, build, plan } from '../../lib/seoul-icons/juklim-cathedral.mjs';

const ROOT = path.resolve(import.meta.dirname, '../../..'), id = 'juklim-cathedral', fix = (v, k = 2) => +v.toFixed(k);
const [X, Z] = latLonToXZ(...ANCHOR), x = X + FRONT[0] - .795 * AXIS, z = Z + FRONT[1] + .6066 * AXIS;
const P = plan({ x, z }), LEVEL = 98.4;
// The photographs show the church on level ground, the elevation data climbs 8 m along it. Set MVT_DIR where the live map tiles are
// not reachable (korea-ground.mjs).
const { at: H, pads } = await levelGround([[-13, -41], [13, -41], [13, 9], [-13, 9]].map(p => P(...p)), 34, [], { level: LEVEL, edge: 5 });
const axis = H(x, z), floor = axis + .17, low = H(...P(0, 7.7));
const site = { id, x, z, base: fix(floor - axis), drop: fix(floor - low) };
// The walk from the steps to the south-west end of the lawn, on that ground.
site.walk = Array.from({ length: 21 }, (_, i) => { const v = 8 + i * 2.5; return [v, ...[-1.8, 1.8].map(u => H(...P(u, v)) - axis - site.base + .07)]; });
const { asset, coll, far } = await build(site);
const { issues } = await validateBytes(new Uint8Array(asset.buffer));
if (issues.numErrors + issues.numWarnings) throw new Error(JSON.stringify(issues.messages.slice(0, 4)));
const glb = `models/heroes/${id}.glb`, name = '죽림동 주교좌성당', en = 'Jukrim-dong Cathedral', gu = '강원 춘천시';
fs.writeFileSync(path.join(ROOT, 'public', glb), asset.buffer);

// The plan of the church, and the lawn before it: the map draws the lawn as a building of 960 m2, two photographs show grass there.
const outline = [[-12.6, -34], [-4, -40.6], [4, -40.6], [12.6, -34], [12.6, -27.5], [9.6, -27.5], [9.6, 12], [3, 12], [3, 37], [-3, 37], [-3, 12], [-9.6, 12], [-9.6, -27.5], [-12.6, -27.5]];
const [lat, lon] = xzToLatLon(x, z), [tlat, tlon] = xzToLatLon(...P(0, -17)), h = fix(site.base + 27.4);
const entry = {
  hero: { id, name, gu, lat: fix(lat, 6), lon: fix(lon, 6), h, exclusionRadius: 44, exclusionOutline: outline.map(([u, v]) => { const [a, b] = P(u, v); return [fix(a - x), fix(b - z)]; }), kr: 1, est: 1 },
  demY: fix(axis),
  meta: { id, r: 44, far: true, near: 900, pre: 300, ev: 600, approxFacade: true, approxDims: true, emissiveNight: 1.1, glb, ry: 0, coll, yOff: 0 },
  farShapes: far,
  treeClear: [fix(tlat, 6), fix(tlon, 6), 26, `실제 건물 ${name}`],
  moreTrees: [14, 22, 30, 38, 46, 54].map((v, i) => [...xzToLatLon(...P(0, v)).map(a => fix(a, 6)), 5, `실제 건물 ${name} ${i + 2}`]),
  pads,
  lawn: [[-17, 11], [17, 11], [17, 58], [-17, 58]].map(p => P(...p).map(v => fix(v, 1))),
  i18n: { [name]: en, [gu]: 'Chuncheon, Gangwon' },
};
fs.writeFileSync(path.join(BESPOKE_DIR, id + '.json'), JSON.stringify(entry, null, 1) + '\n');
fs.writeFileSync(path.join(ROOT, 'contributions/assets', id + '.json'), JSON.stringify({ id, kind: 'landmark', name: `${en} (${name})`, files: [glb], license: 'CC-BY-SA-4.0',
  attribution: 'KO-OP (yj-yu/koreaworld-rpg)', author: 'yj-yu', ownWork: true, noBrands: true, aiAssisted: true, origin: [fix(lon, 6), fix(lat, 6)],
  notes: 'Granite cathedral of 1956 with a square front tower. Plan from the regional map, heights and openings measured on open photographs of 2020, all textures drawn in code. The level ground is an estimate from the photographs.' }, null, 2) + '\n');
const S = survey(...ANCHOR, 0, 70), inside = ([a, b]) => { const Q = outline.map(([u, v]) => P(u, v)), px = X + a, pz = Z + b; let c = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) if ((Q[i][1] > pz) !== (Q[j][1] > pz) && px < (Q[j][0] - Q[i][0]) * (pz - Q[i][1]) / (Q[j][1] - Q[i][1]) + Q[i][0]) c = !c; return c; };
console.log(id, { tris: asset.tris, low: asset.low, bytes: asset.buffer.length, base: site.base, drop: site.drop, h, demY: entry.demY, lat: entry.hero.lat, lon: entry.hero.lon });
console.log('hides', S.buildings.filter(o => inside(o.at)).map(o => o.area + ' m2 at ' + o.lat + ',' + o.lon).join('; '), '| cut', S.buildings.filter(o => !inside(o.at) && o.P.some(inside)).map(o => o.area).join() || 'none');
