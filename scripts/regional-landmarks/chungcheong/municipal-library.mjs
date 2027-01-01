// The library's existing shell, lettering and placement share one batch
// with the Blender glazing, street screen and roof terrace.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { BESPOKE_DIR } from '../../lib/bespoke-sites.mjs';
import { bakeEntryLight, glass } from '../../lib/entry-light.mjs';
import { markHeritageGlb } from '../../lib/heritage-watermark.mjs';
import { finishSite } from '../../lib/modern-kit.mjs';

const root = resolve(import.meta.dirname, '../../..');
function porch() {
  const dir = mkdtempSync(join(tmpdir(), 'yongam-library-'));
  const file = join(dir, 'porch.json');
  try {
    const source = join(root, 'scripts/blender/gen_hero_lib_cheongju_municipal.py');
    execFileSync('blender', ['-b', '--factory-startup', '--disable-autoexec', '-t', '1',
      '--python-exit-code', '1', '-P', source, '--', file], { stdio: 'inherit' });
    return JSON.parse(readFileSync(file, 'utf8'));
  } finally {
    if (existsSync(file)) unlinkSync(file);
    rmdirSync(dir);
  }
}

const { cos, sin, exp, max } = Math;
const pool = (x, r) => exp(-x*x/(r*r));
const band = (v, a, b, r) => pool(max(a-v, 0, v-b), r);

// Bake the circulation and reading areas warmer than the cool corner
// glazing. Keep the name, mullions and outer stone dark between the pools.
function lights(x, y, z, r, g, b) {
  const throat = band(x,-4.93,1.74,.48)*band(z,15.92,20.92,.6);
  const entry = throat*band(y,.35,3.48,.3);
  const glassDoor = entry*band(z,16.064,16.182,.09);
  const canopy = throat*pool(y-3.411,.206);
  const atrium = throat*band(y,3.91,14.16,.38);
  const deck = band(x,1.52,18,.35)*band(z,7.57,24.4,.45)*band(y,9.08,13.37,.2);
  let warm = entry*.025+canopy*.114+deck*.025;
  let cool = atrium*.016;
  if (glass(r,g,b) || (b>r*1.12 && g>r*1.05 && b<.58)) {
    warm += glassDoor*(.024+.19*pool(y-2.78,1.02));
    warm += atrium*.052*pool(y-6.5,3.75);
    warm += .096*pool(sin(x*.69+z*.21+y*.042),.292)*pool(y-6.75,7);
    cool += .021 + .041*atrium+.018*pool(y-8.9,3.6);
  }
  if (r>g*1.13 && g>b*1.13) warm += .35*atrium;
  // Warm pools on the stone grille above the street opening and the terrace.
  warm += .049*band(z,31.5,39.2,1.88)*pool(x+4.79,.165)*pool(y-12.45,1.45);
  warm += deck*.04*pool(y-12.99,.62);
  if (x < -5.8 && z > 27 && y > 1.8 && b > r*1.14 && g > r*1.1) {
    warm += .118*pool(x+12.13,2.08)*pool(y-6.02,2.39);
  }
  if (x>8 && z > 8 && y>1.2 && b>r*1.21) {
    warm += .092*pool(x-11.9,1.52)*pool(y-6.7,2.35);
  }
  if (r>.87 && g>.72 && b>.45 && b<.787) warm += .53;
  warm += .092*pool(x+1.75,2.41)*pool(z-17.5,4.53)*pool(y-.35,.37);
  warm += .032*pool(x+4.88,.6)*pool(z-36,6.2)*pool(y-12.6,1.97);
  warm += .063*pool(x-2.6,3.35)*pool(z-32.94,4.2)*pool(y+.52,1.68);
  warm += .052*pool(x+4.31,2.11)*pool(z-42.42,3.61)*pool(y+1,1.76);
  return [warm, cool];
}

export async function finishLibrary(b, d, site) {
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
  site.plat = floors.map(([plan, h, dx, dz, u, v]) => {
    const pts = plan.map(rotate);
    if (dx == null) return { pts, h };
    const [X, Z] = rotate([u, v]);
    const slope = [h, n(dz*c-dx*s), -Z, n(dz*s+dx*c), -X];
    return { pts, h, slope };
  });
  b.flat = 'all';
  const entry = await finishSite(b, site, { d, finish(doc, id) {
    bakeEntryLight(doc, id + '_panel', lights);
    const node = doc.getRoot().listNodes().find(n => n.getName() === id + '_panel');
    // Preserve the old transition distance on both device tiers.
    node.setExtras({ ...node.getExtras(), detailWithin: 347 });
  } });
  entry.meta.groundOffset = [...rotate([-1.76, 16.05]), 0];
  entry.meta.viewWalls = [[-4.96, 1.6, 16.05, 21.03, 3.405, 3.86], [-5.56, -4.89, 30.66, 39.62, 10.96, 13.94]];
  writeFileSync(join(BESPOKE_DIR, site.id + '.json'), JSON.stringify(entry, null, 1)+'\n');
  markHeritageGlb(site.id, join(root, 'public', entry.meta.glb));
}
