// The old office retains its mapped U and stone lettering. Swap out just the
// porte cochere, attaching the forecourt and risers in the same local frame.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { BESPOKE_DIR } from './bespoke-sites.mjs';
import { bakeEntryLight, glass } from './entry-light.mjs';
import { markHeritageGlb } from './heritage-watermark.mjs';
import { finishSite, rect } from './modern-kit.mjs';

const root = resolve(import.meta.dirname, '../..');
function porch() {
  const dir = mkdtempSync(join(tmpdir(), 'chungnam-office-'));
  const file = join(dir, 'porch.json');
  try {
    const source = join(root, 'scripts/blender/gen_hero_daejeon_old_chungnam_office.py');
    execFileSync('blender', ['-b', '--factory-startup', '--disable-autoexec', '-t', '1',
      '--python-exit-code', '1', '-P', source, '--', file], { stdio: 'inherit' });
    return JSON.parse(readFileSync(file, 'utf8'));
  } finally {
    if (existsSync(file)) unlinkSync(file);
    rmdirSync(dir);
  }
}

const { abs, cos, sin, exp, max } = Math;
const pool = (x, r) => exp(-x*x/(r*r));
const band = (v, a, b, r) => pool(max(a-v, 0, v-b), r);

// Give light to the lobby and lanterns, leave the brick readable in shadow.
// The two channels are shared by the close and distant model in one draw.
function lights(x, y, z, r, g, b) {
  const u = abs(x);
  const lobby = band(x,-3.69,3.69,.6)*band(z,20.72,26.93,1)*band(y,.3,4.58,.31);
  const door = band(z,20.85,21.07,.06)*lobby;
  const lantern = pool(u-4.72,.84)*pool(y-3.93,1.23)*pool(z-28.56,.69);
  const soffit = lobby*pool(y-4.48,.45);
  let warm = lobby*.018 + door*.038 + soffit*.061 + lantern*.21;
  let cool = .007*lobby;
  if (y>3.56 && y<4.57 && r>.85 && g>.57 && b<.77) warm += .55;
  if (y>3.47 && y<4.27 && z>20.873 && r>.2 && g>b*1.35) warm += .35*door;
  if (glass(r,g,b) || (g>r && b>g && y>1.1 && b<.37)) {
    const centre = pool(x,1.15);
    warm += door*(.015 + (.091 + centre*.115)*pool(y-3.3,1.06));
    warm += (.006+.069*pool(sin(x*.461+z*.042),.36))*pool(y-7.5,5.8);
    cool += .018+.034*pool(y-12.2,3.6)+.013*cos(.55*x+z*.14);
  }
  warm += .045*band(x,-4.78,4.78,.42)*band(z,28.08,28.6,.25)*pool(y-5.85,.87);
  warm += .065*band(y,.1,.92,.7)*pool(x,4.2)*pool(z-23,5.4);
  return [warm, cool];
}

export async function finishOffice(b, d, site) {
  const { parts, floors, walls } = porch();
  parts.forEach(([rows, indices], i) => {
    (i ? d : b).pushIndexedMesh(0, rows.map(r => r.slice(0, 3)), rows.map(r => r.slice(3, 6)),
      rows.map(r => r.slice(6)), indices);
  });
  const c = cos(site.ry), s = sin(site.ry), n = x => +x.toFixed(7);
  const rotate = ([x, z]) => [n(x*c + z*s), n(z*c - x*s)];
  site.coll.push(...walls);
  site.viewColl = site.coll.map((_, i) => i);
  site.walkSlope = true;
  site.plat = floors.map(([l, r, a, f, h, dx, dz, u, v, step]) => {
    const [X, Z] = rotate([u, v]);
    const slope = [h, n(dz*c-dx*s), -Z, n(dz*s+dx*c), -X];
    if (step) slope.push(step);
    return { pts: rect(l, r, a, f).map(rotate), h, slope };
  });
  b.flat = 'all';
  const entry = await finishSite(b, site, { d, finish(doc, id) {
    bakeEntryLight(doc, id + '_panel', lights);
    const node = doc.getRoot().listNodes().find(n => n.getName() === id + '_panel');
    // Preserve the old transition distance on both device tiers.
    node.setExtras({ ...node.getExtras(), detailWithin: 363 });
  } });
  // The central paving fits inside the existing 63 m radial bound.
  entry.meta.r = entry.hero.exclusionRadius;
  entry.meta.groundOffset = [...rotate([0, 10]), 0];
  entry.meta.viewWalls = [[-5.62,5.62,20.7,28.63,4.29,6.85]];
  // Protect only the entrance to the central aisle, not the parking bays.
  entry.moreTrees = [[36.326988, 127.4213728, 3.5, '대전 근현대사전시관 보행로']];
  writeFileSync(join(BESPOKE_DIR, site.id + '.json'), JSON.stringify(entry, null, 1)+'\n');
  markHeritageGlb(site.id, join(root, 'public', entry.meta.glb));
}
