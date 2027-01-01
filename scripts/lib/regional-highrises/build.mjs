import fs from 'node:fs';
import { exportLeveled, ringArea } from '../leveled-kit.mjs';
import { registerTower } from '../songdo-office.mjs';
import { windows } from './windows.mjs';
import { ilsanTower } from './ilsan.mjs';
import { ochangTower } from './ochang.mjs';

// The first survey used a letter for each tower. Rename the existing
// clearance circle and dictionary entry once, without adding a second
// circle or changing the landmark ID.
export function labels({ name, title, oldName }) {
  if (!oldName) return;
  const treeFile = 'public/data/landmark-tree-clear.json', english = 'public/i18n/en.json';
  const json = path => fs.readFileSync(path, 'utf8');
  const quoted = JSON.stringify;
  const source = json(treeFile);
  const label = n => quoted('지방 랜드마크 ' + n);
  if (source.includes(label(oldName))) fs.writeFileSync(treeFile, source.replace(label(oldName), label(name)));
  const translation = json(english), prior = JSON.parse(translation)[oldName];
  if (prior) {
    const target = quoted(oldName) + ': ' + quoted(prior);
    if (!translation.includes(target)) throw Error('Cannot replace ' + oldName);
    fs.writeFileSync(english, translation.replace(target, quoted(name) + ': ' + quoted(title)));
  }
}

export async function buildTower(site, source) {
  const { id, form, top, entry } = site;
  const path = site.plan || source;
  const plan = ringArea(path) < 0 ? [...path].reverse() : path;
  const L = windows(site);
  const build = { ilsan: ilsanTower, ochang: ochangTower }[form];
  const far = build(L, { ...site, plan });
  const { full, standard, drawCalls, bytes } = await exportLeveled(
    { ...L, everyDevice: true, fineMargin: 85 }, id, { finish: L.finish });
  console.log(id, full, standard, drawCalls, bytes);
  labels(site);
  const radius = Math.ceil(Math.max(...plan.map(pt => Math.hypot(...pt)))) + 5;
  const front = plan[entry], back = plan[(entry + 1) % plan.length];
  const groundOffset = front.map((v, j) => +((v + back[j]) / 2).toFixed(2));
  registerTower({
    ...site, plan, radius, far, walls: [2, 10, 0],
    coll: [{ pts: plan, h: top - 10 }], treeRadius: 12, groundOffset,
    // Keep the old tower correction. Adding a new circle would change
    // neighbouring slopes, removing an old one restores radar spikes.
    preserveRelief: !site.oldName, groundsByOutline: true,
    notes: 'Original model and night lighting from scripts/gen-regional-highrises.mjs. ' +
      'Plan based on OpenStreetMap contributors (ODbL). Estimated entrance, facade, roof details and lights. ' +
      'Survey and height sources in audit/regional-landmarks/ilsan-ochang.md.',
  });
  return 'public/models/heroes/' + id + '.glb';
}
