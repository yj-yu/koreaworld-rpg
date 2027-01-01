// COEX east entrance, 56 terrain nodes away from the street and its foundations.
// Same processed tile as Samseong exit 6, with separate controls and walk tests.
// Each row gives x, starting z and two decimetre sequences spaced 10 m apart.
import assert from 'node:assert/strict';
import { readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { plazaTiles } from './fit-artium-plaza.mjs';

const rows = [
  [7250,6050,[256],[255]],
  [7260,6050,[255,254,253],[250,246,245]],
  [7270,6040,[251,252,252,251],[250,240,232,228]],
  [7280,6040,[247,249,249,250,250],[242,234,224,214,204]],
  [7280,6110,[249,248,247],[226,235,243]],
  [7290,6040,[245,248,249,249,250,250,250,250,248,247],[236,229,220,210,200,197,197,202,211,220]],
  [7300,6040,[198,239,249,250,250,250,250,250,248,232],[196,218,215,206,197,197,197,197,197,197]],
  [7310,6060,[193,225,250,250,250,250,248,232],[190,195,194,197,198,197,197,197]],
  [7320,6080,[193,215,240,250,247,231],[188,190,194,196,198,198]],
  [7330,6100,[192,207,239,230],[186,189,192,195]],
  [7340,6120,[190,201],[185,194]],
];

export const eastTiles = input => plazaTiles(input, rows);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = name => fileURLToPath(new URL('../public/' + name,import.meta.url));
  const tile = file('chunks/height_7_6.bin'), path = file('data/landmarks-meta.json');
  const terrain = readFileSync(tile), {after} = eastTiles(terrain);
  const src = readFileSync(path,'utf8'), data = JSON.parse(src);
  // The survey contains signed zeroes. Do not reformat unrelated entries.
  const encode = () => JSON.stringify(data, (_,v)=>Object.is(v,-0)?'__minus_zero__':v)
    .replaceAll('"__minus_zero__"','-0');
  assert.ok(encode()===src);
  const site = data.meta.find(m=>m.id==='coex');
  if (process.argv.includes('--terrain')) {
    if (!terrain.equals(after)) {
      assert.ok(process.argv.includes('--write'),'Use --write to prepare the terrain for Blender.');
      assert.equal(realpathSync(tile),tile,'Use a private copy.');
      writeFileSync(tile,after);
    }
    console.log('COEX east terrain is ready.');
    process.exit(0);
  }
  const f = process.argv.slice(2).find(a=>a!=='--write');
  const {surfaces:floor,trees}=f ? JSON.parse(readFileSync(f,'utf8')) :
    {surfaces:site.plat,trees:site.treePts};
  assert.equal(floor?.length,23,'Pass the matching walking surfaces from station_coex.py.');
  assert.equal(trees?.length,10);
  // A horizontal normal from Blender can encode -0. Canonicalize these
  // freshly computed plane coefficients without touching survey records.
  for (const planes of new Set([site.plat, floor])) {
    for (const surface of planes || []) if (surface.slope) {
      surface.slope = surface.slope.map(n => n === 0 ? 0 : n);
    }
  }
  for (const {pts,slope,d} of floor) {
    if (d===.18) {
      assert.ok(pts.length===4 && pts.every(([x,z]) => x>55 && x<125 && z>-120 && z<7));
      continue;
    }
    assert.ok(pts.length===3 || pts.length===4);
    assert.equal(slope.length,4);
    for (const [x,z] of pts) {
      const y = slope[0]+slope[1]*(z+slope[2])+slope[3]*x;
      assert.ok(x>55 && x<103 && z>-78 && z<-29 && y>-6.6 && y<-4.7,'outside east forecourt');
    }
  }
  if (site.plat) assert.deepEqual(site.plat,floor,'Review the changed walkways first.');
  if (site.treePts) assert.deepEqual(site.treePts,trees,'Review the tree positions first.');
  site.trees = 'zelk';
  site.treePts = trees;
  site.walkSlope = true;
  site.plat = floor;
  const next = encode();
  if (terrain.equals(after) && src===next) console.log('COEX east terrain and walkways are current.');
  else if (process.argv.includes('--write')) {
    for (const p of [tile,path]) assert.equal(realpathSync(p),p,'Use a private copy.');
    if (!terrain.equals(after)) writeFileSync(tile,after);
    if (src!==next) writeFileSync(path,next);
    console.log('Fitted the east entrance with both ramps and the steps.');
  } else console.log('Preview only. Add --write to fit the entrance.');
}
