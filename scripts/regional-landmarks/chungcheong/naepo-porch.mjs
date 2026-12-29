// The existing Naepo roof shells and original Hangul share one draw
// with the Blender terrace, mullions, canopies and entrance paving.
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
  const dir = mkdtempSync(join(tmpdir(), 'naepo-'));
  const file = join(dir, 'porch.json');
  try {
    const source = join(root, 'scripts/blender/gen_hero_civic_chungnam_office.py');
    execFileSync('blender', ['-b', '--factory-startup', '--disable-autoexec', '-t', '1',
      '--python-exit-code', '1', '-P', source, '--', file], { stdio: 'inherit' });
    return JSON.parse(readFileSync(file, 'utf8'));
  } finally {
    if (existsSync(file)) unlinkSync(file);
    rmdirSync(dir);
  }
}

const { exp, hypot, sin, min, max, abs, round } = Math;
const glow = (d,r) => exp(-d*d/(r*r));
const strip = (u,a,b,r) => glow(max(a-u,0,u-b),r);

// The shared 10 m grid node west of the fold is level with the two entrances
// in the detailed scene. The coarse region rises about 5.3% to the west.
// Stay relative to the node under either surface and stop before the road.
function entrancePads() {
  const x0 = -26880, z0 = 100620;
  const overview = [[x0-20,z0,0]], detail = [[x0,z0,0]];
  for (let x=-90; x<=130; x+=10) for (let z=-100; z<=120; z+=10) {
    const west = min(0,max(-43,(76.4*x+27.3*z)/hypot(76.4,27.3)));
    const east = max(0,min(41,(50*x+51*z)/hypot(50,51)));
    const apart = min(hypot(x-west*.9417-1.68,z-west*.3365+4.71),
                      hypot(x-east*.7-3.57,z-east*.714+3.5));
    const original = -.053*(x+20)-.0126*z;
    // A shallower run-out on the SE door axis before the longer slope.
    const toe = 21.2-min(4.2,max(0,.11*(z-20)));
    const limit = original>0 ? .099*max(0,apart-17)
      : max(0,.072*(apart-17),.117*(apart-toe));
    if ((limit >= abs(original) && apart > 17) || (x === -20 && !z)) continue;
    const rise = round(10*max(-limit,min(limit,original)));
    overview.push([x+x0,z+z0,rise]);
    // On detailed terrain undo only the taper which is specific to the
    // coarse gradient. The hinge and west anchor have the same level.
    if (rise) {
      const drop = max(.034*(x-62),.03*(z-53),0);
      detail.push([x+x0,z+z0,-round(drop*10)]);
    }
  }
  return [{nodes: overview}, {nodes: detail, needsDem: true}];
}

function lights(x,y,z,r,g,b) {
  const a = x+29.3, b0 = z+.4;
  const east = .842*a+.539*b0>0;
  const c = east ? 50/hypot(50,51) : 76.4/hypot(76.4,27.3);
  const s = east ? 51/hypot(50,51) : 27.3/hypot(76.4,27.3);
  const u = a*c+b0*s, v = a*s-b0*c, k = abs(u)-36;
  const hall = strip(u,-81,71,1)*strip(v,-.11,5.47,.3);
  const lobby = strip(k,-6.64,6.64,.69)*strip(y,.1,4.51,.55)*hall*strip(v,.11,.37,.046);
  const hood = glow(y-4.5,.19)*hall;
  let warm = .004*lobby+.034*hood;
  let cool = .032*hall*glow(y-27.3,1.72);
  if (glass(r,g,b) || (b>1.29*r && g>1.22*r && r<.36)) {
    const win = glow(sin(.28*u+.043*y),.49)*strip(y,3.7,24,1.6);
    warm += (.021+.132*glow(y-2.85,.48))*lobby+.048*win+.002*hall;
    warm += .013*glow(y-4.52,.82)*hall;
    if (v < .08 && y < 4.35) cool *= .23;
    cool += .009 + .017*hall+.013*glow(y-14,9.5);
  }
  if (r>.87 && g>.69 && b>.32 && b<.69 && y<5) warm += .52;
  if (v<=.1 && y<4.3 && hall>.2) warm *= .06;
  if (r>.78 && g>.78 && b>.72 && y>15 && y<19 && v>.19 && v<.83 && !east) warm += .16;
  warm += hall*(.036*glow(k,3.18)*glow(y,.28)*glow(v-1.4,3.3) + .064*glow(y-5.03,.2));
  cool += .037*hall*glow(y-6.31,.13);
  return [warm, cool];
}

export async function finishNaepo(b, d, site) {
  const { parts, floors, walls } = porch();
  parts.forEach(([rows, indices], i) => {
    (i ? d : b).pushIndexedMesh(0, rows.map(r => r.slice(0, 3)), rows.map(r => r.slice(3, 6)),
      rows.map(r => r.slice(6)), indices);
  });
  site.coll.push(...walls);
  site.viewColl = site.coll.map((_,i) => i);
  // The apron is planar even as offline terrain is exchanged underneath it.
  site.walkSlope = true;
  site.plat = floors.map(p => ({ ...p, slope: [p.h,0,0] }));
  site.pads = entrancePads();
  b.flat = 'all';
  const entry = await finishSite(b, site, { d, finish(doc, id) {
    bakeEntryLight(doc, id + '_panel', lights);
    const node = doc.getRoot().listNodes().find(n => n.getName() === id + '_panel');
    node.setExtras({ ...node.getExtras(), detailWithin: 588 });
  } });
  // Clip yard props after placement to preserve the neighbours' layout.
  // The footprint did not change, so no new building needs reinstating.
  entry.hero.yardFootprints = [];
  entry.meta.groundOffset = [-29.36507,-.555,0];
  writeFileSync(join(BESPOKE_DIR, site.id + '.json'), JSON.stringify(entry, null, 1)+'\n');
  markHeritageGlb(site.id, join(root, 'public', entry.meta.glb));
}
