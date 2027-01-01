// Station forecourt, two officetels and four residential towers.
// See audit/regional-landmarks/dongtan.md for the survey and estimates.
import { exportLeveled } from './lib/leveled-kit.mjs';
import { registerTower } from './lib/songdo-office.mjs';
import { registerFiles } from './watermark-assets.mjs';
import { stationSites } from './lib/dongtan/station-plans.mjs';
import { glass } from './lib/dongtan/glass.mjs';
import { shaft, volumes } from './lib/dongtan/station-towers.mjs';
import { arcade, departmentStore } from './lib/dongtan/station-shops.mjs';

const files = [];
for (const site of stationSites) {
  const { id, name, title, kind, x, z, radius, dem, groundOffset, towers, plan } = site;
  const mall = kind === 'station', coll = [];
  const L = glass(kind, z);
  if (mall) departmentStore(L, site, coll);
  else arcade(L, site, coll);
  for (const [i, part] of towers.entries())
    coll.push({ pts: shaft(L, part, site, i), h: part.top });
  const { shapes, types } = volumes(site);
  const stats = await exportLeveled({ ...L, everyDevice: true, fineMargin: 84 }, id, { finish: L.finish });
  files.push('public/models/heroes/' + id + '.glb');
  console.log(id, stats.full, stats.standard, stats.drawCalls, stats.bytes);
  registerTower({
    id, name, title, assetName: mall ? 'Department store and officetels at Dongtan Station' :
      'Four residential towers and shopping arcade at Dongtan Station',
    gu: '경기 화성시', x, z, top: Math.max(...towers.map(t => t.top)), dem, radius, groundOffset,
    // Keep the open south portal and interior paths as real gaps in
    // collision, even though the generic tower shells occupy the court.
    plan: mall ? plan : plan.slice(0, 18), coll, far: shapes, walls: types,
    treeRadius: mall ? 62 : 21, treeOffset: mall ? [0, -7] : [2, -56],
    preserveRelief: true, groundsByOutline: true,
    notes: 'Original model and lighting by scripts/gen-dongtan-station.mjs. ' +
      'Footprints from OpenStreetMap contributors (ODbL), see scripts/lib/dongtan/station-plans.mjs. ' +
      (mall ? 'Estimated heights from floor counts. Exterior reference https://blog.lotte.co.kr/40439. ' :
        'Roof heights from https://ko.wikipedia.org/wiki/동탄역_롯데캐슬 differ from mapped heights. ') +
      'Estimated podium, facades and lighting. No advertising or signage.',
  });
}
registerFiles(files);
