// 부산역 KTX 역사. 대전역은 regional-landmarks/chungcheong/big-buildings.mjs에서 만듭니다.
// This hero keeps its existing Meshopt loader, named materials and quantized
// panel frame. The placement and collision data remain in the shared tables.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt, weld } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import { markHeritageGlb } from './lib/heritage-watermark.mjs';

const id = 'busan-station-ktx';
const deck = 7.12;
// Centre, first riser, head of the stair, edge of the vestibule.
const stairs = [[-20, -89.6, -80.35, -79], [48, -89.3, -81.1, -80]];

// Two flights with a deeper middle tread. x follows the local +X axis.
// Convert once at bake time because the platform sampler takes map offsets.
function plazaSteps(site) {
  const c = Math.cos(site.ry), s = Math.sin(site.ry);
  const round = x => +x.toFixed(7);
  const rotate = (x, z) => [round(c*x+s*z), round(c*z-s*x)];
  const half = 4, rise = deck / 32;
  const footprints = [], platforms = [];
  // Keep the train bed and the two plaza exits clear. Keep the stone
  // planters solid on both sides, all the way to the side of the hall.
  for (const [left,right,lo,hi,height] of site.coll) {
    const stair = stairs.find(([z]) => lo < z+half && hi > z-half && left < -79);
    if (!stair) { footprints.push([left,right,lo,hi,height]); continue; }
    const [z,,,door] = stair;
    if (lo < z-half) footprints.push([left,right,lo,z-half,height]);
    if (right > door) footprints.push([door,right,z-half,z+half,height]);
    if (hi > z+half) footprints.push([left,right,z+half,hi,height]);
  }
  for (const [z,heel,top,door] of stairs) {
    const run = (top-heel-.45)/32, start = heel-run/2, mid = start+run*16;
    const add = (a,b,slope) => {
      const u=z-half, v=z+half;
      platforms.push({pts:[rotate(a,u),rotate(b,u),rotate(b,v),rotate(a,v)], slope});
    };
    // Pass through the centres of the Blender treads. Stepping down
    // .2225 m at once puts a walking avatar in free fall on each riser.
    // A continuous surface with a flat landing keeps the feet planted.
    const flight = (a,y) => [y,round(-s*rise/run),0,round(c*rise/run),round(-a/c)];
    // Extend the same plane just below the plaza at the low corner.
    // The terrain wins until it meets the ramp, avoiding a vertical lip.
    add(start-.3,mid,flight(start,0));
    add(mid,mid+.45,[deck/2,0,0]);
    add(mid+.45,top-run/2,flight(mid+.45,deck/2));
    add(top-run/2,door,[deck,0,0]);
  }
  site.coll = footprints;
  site.plat = platforms;
  site.walkSlope = true;
  // Seat the station on the plaza just before the north flight. The track
  // centre is ~0.84 m lower in the 10 m terrain, burying 3-4 risers.
  site.groundOffset = rotate(stairs[0][1]-.56,stairs[0][0]);
}

const table = join(import.meta.dirname, '../public/data/landmarks-meta.json');
const rawTable = readFileSync(table, 'utf8');
const entries = JSON.parse(rawTable).meta.filter(e => e.id === id);
if (entries.length !== 1) throw Error('Review Busan station placement');
const [entry] = entries, old = JSON.stringify(entry);
if (!rawTable.includes(old)) throw Error('Review landmark table format');
plazaSteps(entry);
if (entry.coll.length !== 15 || entry.plat.length !== 8) throw Error('Review Busan stair openings');

const script = join(import.meta.dirname, 'blender/gen_hero_busan_station_ktx.py');
const file = join(import.meta.dirname, '..', 'public/models/heroes', id + '.glb');
const tmp = mkdtempSync(join(tmpdir(), id + '-'));
try {
  const raw = join(tmp, 'raw.glb');
  execFileSync('blender', ['-b', '--factory-startup', '--disable-autoexec', '-t', '1',
    '--python-exit-code', '1', '-P', script, '--', raw, JSON.stringify({deck, stairs})], { stdio: 'inherit' });

  await MeshoptEncoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
  const doc = await io.read(raw);
  await doc.transform(weld(), meshopt({
    encoder: MeshoptEncoder, level: 'medium', quantizeNormal: 8
  }));
  const packed = await io.writeBinary(doc);
  writeFileSync(file, packed);
  const bytes = markHeritageGlb(id, file);
  if (old !== JSON.stringify(entry)) writeFileSync(table, rawTable.replace(old, JSON.stringify(entry)));
  const triangles = doc.getRoot().listMeshes().flatMap(m => m.listPrimitives())
    .reduce((sum, p) => sum + p.getIndices().getCount() / 3, 0);
  console.log(id, triangles, 'triangles,', bytes, 'bytes');
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
