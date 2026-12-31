// Dongtan Metapolis and Time Terrace. Sources and estimate boundaries
// in audit/regional-landmarks/dongtan.md.
import { exportLeveled } from './lib/leveled-kit.mjs';
import { registerTower } from './lib/songdo-office.mjs';
import { registerFiles } from './watermark-assets.mjs';
import { blocks } from './lib/dongtan/metapolis-plans.mjs';
import { glass } from './lib/dongtan/glass.mjs';
import { tower } from './lib/dongtan/metapolis-towers.mjs';
import { terrace } from './lib/dongtan/shopfronts.mjs';
import { paving } from './lib/dongtan/paving.mjs';
import { link } from './lib/dongtan/time-terrace.mjs';

const files = [];
for (const block of blocks) {
  const { key, x, z, dem, plan, towers } = block;
  const deck = 20, label = key.toUpperCase();
  const id = 'dongtan-metapolis-' + key, top = Math.max(...towers.map(t => t.top));
  const coll = [{ pts: plan, h: deck }, ...towers.map(t => ({ pts: t.shape, h: t.top }))];
  const L = glass('metapolis', z);
  const far = towers.flatMap((t, i) => tower(L, t, i, deck));
  terrace(L, block);
  if (key === 'ab') link(L, coll);
  const plat = paving(L, key);
  const stats = await exportLeveled({ ...L, everyDevice: true, fineMargin: 95 }, id, { finish: L.finish });
  files.push('public/models/heroes/' + id + '.glb');
  console.log(id, stats.full, stats.standard, stats.drawCalls, stats.bytes);
  registerTower({
    id, name: '동탄 메타폴리스 ' + label + '동', title: 'Dongtan Metapolis ' + label,
    gu: '경기 화성시', dem, treeRadius: 64, x, z, top, plan, coll, plat, far, walls: [2, 10, 2, 10],
    radius: 124, meshRadius: key === 'ab' ? 176 : 124, groundsByOutline: true,
    groundOffset: key === 'ab' ? [17, 88] : [34, -53],
    notes: 'Original model and lighting by scripts/gen-dongtan-metapolis.mjs. ' +
      'Footprints, footbridge alignment and plaza fountain position from OpenStreetMap contributors (ODbL). ' +
      'Heights and floors from https://ko.wikipedia.org/wiki/메타폴리스 and CVU. ' +
      'Estimated facade, bridge section, roofs and lights.',
  });
}
registerFiles(files);
