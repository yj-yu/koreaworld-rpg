import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateBytes} from 'gltf-validator';
import {inspectGlb} from '../public/contribute/asset-checks.mjs';
import {PNG} from 'pngjs';
import {heroLandmarkExclusion, inHeroLandmarkExclusion} from '../src/districts.js';
import {terracePads} from '../src/korea-stream.js';
import {checkApproach, checkBlock} from './lib/landmark-block.mjs';

const ids = [];
let pixels = 0;
function dataStart(file, json, image) {
  const v = json.bufferViews[json.images[image].bufferView];
  return 28 + file.readUInt32LE(12) + (v.byteOffset || 0);
}
function countPixels(file, json) {
  assert.equal(json.images.length, 2);
  for (const [i, image] of json.images.entries()) {
    assert.equal(image.mimeType, 'image/png');
    const pos = dataStart(file, json, i);
    pixels += file.readUInt32BE(pos + 16) * file.readUInt32BE(pos + 20);
  }
}
function readImage(file, json, index) {
  const src = json.textures[index].source;
  const start = dataStart(file, json, src);
  return PNG.sync.read(file.subarray(start, start + json.bufferViews[json.images[src].bufferView].byteLength));
}

const read = path => JSON.parse(readFileSync('public/data/'+path+'.json'));
const catalog = read('landmarks-meta'), world = read('world-static');
for (const [n,h] of [[1,273],[2,293],[3,205],[101,301],[102,282],[103,265],[4,150]]) {
  const id=n===4?'busan-park-hyatt':'busan-'+(n<100?'ipark-':'zenith-')+n;
  ids.push(id);
  const hero=world.heroLandmarks.filter(e=>e.id===id);
  assert.equal(hero.length,1,id);
  assert.equal(hero[0].h,h);
  const meta=catalog.meta.find(e=>e.id===id);
  assert.ok(meta.far && meta.coll[0].pts.length>=20);
  assert.equal(meta.coll[0].h,h);
  if(n===4){
    assert.equal(hero[0].exclusionPoly.length,13);
    assert.ok(Math.abs(hero[0].lat-35.1565611)<.0001&&Math.abs(hero[0].lon-129.1419028)<.00015);
    assert.equal(meta.coll.length,3);
    for(const [left,right,back,front,h] of meta.coll.slice(1)){
      assert.ok(right-left<.41&&front-back<.41&&h===5);
    }
  }
  const cap=catalog.farShapes[id].at(-1);
  assert.equal(cap[2]+cap[8],h,'near and distant roof heights');
  assert.equal(catalog.skyline.walls[id].length,2);
  const file=readFileSync('public/'+meta.glb);
  const result=await validateBytes(file);
  assert.equal(result.issues.numErrors+result.issues.numWarnings,0,id);
  const stats=inspectGlb(file);
  assert.ok(Math.abs(stats.max[1]-h)<.5 && stats.min[1]<-5,id);
  assert.equal(stats.drawCalls,3);
  assert.ok(stats.tris<3600 && file.length<440000,id);
  const json=JSON.parse(file.toString('utf8',20,20+file.readUInt32LE(12)));
  countPixels(file, json);
  const lit=json.materials.filter(m=>m.emissiveTexture);
  assert.equal(lit.length,2);
  assert.equal(lit[0].emissiveTexture.index,lit[1].emissiveTexture.index);
  const {data,width,height}=readImage(file, json, lit[0].emissiveTexture.index);
  assert.equal(width,512);
  let on=0;
  for(let y=30;y<height;y+=6)for(let x=2;x<width;x+=8)if(data[(y*width+x)*4]>60)on++;
  if(n===4){
    assert.equal(height,256);
    const lights=f=>Array.from({length:64},(_,x)=>data[((height-1-f*6-2)*width+x*8+2)*4]).filter(v=>v>60).length;
    assert.equal(lights(29),64);
    assert.equal(lights(30),64);
    assert.ok(lights(21)<32);
  }
  assert.ok(on>250 && on<1800,id+' night occupancy');
}
console.log('[PASS] Marine City tower heights, footprints, distant skyline and window maps');

const targets = [
  ['busan-marine-city-xi', 162, 191060, 267105, 46],
  ['busan-hanwha-haeundae', 130, 191216, 267617, 29],
  ['busan-ipark-office', 46.5, 191044, 267361],
  ['busan-ipark-retail', 29.5, 191019, 267460],
];
const {origin} = JSON.parse(readFileSync('public/chunks/manifest.json'));
const toX = lon => (lon - origin.lon) * origin.kx, toZ = lat => (origin.lat - lat) * origin.kz;
for (const [id, height, x, z, top] of targets) {
  ids.push(id);
  const rows = world.heroLandmarks.filter(e => e.id === id);
  assert.equal(rows.length, 1, id);
  const [hero] = rows;
  assert.equal(hero.h, height);
  assert.ok(Math.hypot(toX(hero.lon) - x, toZ(hero.lat) - z) < .09);
  const ex = heroLandmarkExclusion(hero, toX, toZ);
  for (const [, , u, v] of targets) assert.equal(inHeroLandmarkExclusion(ex, u, v), u === x, id);
  assert.ok(hero.preserveRelief && hero.groundsByOutline, id + ' would smear the surrounding streets');
  const m = catalog.meta.find(e => e.id === id);
  assert.equal(m.coll.length, 1);
  assert.equal(m.coll[0].h, height);
  if (top != null) {
    assert.equal(catalog.farShapes[id].length, catalog.skyline.walls[id].length);
    assert.equal(Math.max(...catalog.farShapes[id].map(t => t[2] + t[5])), height);
  }
  const file = readFileSync('public/' + m.glb), stats = inspectGlb(file);
  const {issues} = await validateBytes(file);
  assert.equal(issues.numWarnings + issues.numErrors, 0, id);
  assert.ok(Math.abs(stats.max[1] - height) < .02 && stats.min[1] < -5, id);
  assert.ok(stats.tris < 6500 && file.length < 420000, id);
  const json = JSON.parse(file.toString('utf8', 20, 20 + file.readUInt32LE(12)));
  countPixels(file, json);
  const mask = readImage(file, json, json.materials.find(m => m.emissiveTexture).emissiveTexture.index);
  const lit = f => Array.from({length:64}, (_, i) => {
    const x = i * mask.width / 64 + 1, y = mask.height - 1 - f * 6 - 2;
    return mask.data[(y * mask.width + x) * 4] > 60;
  }).filter(Boolean).length;
  assert.ok(lit(0) > 0 && lit(0) < 48, id);
  if (top != null) {
    assert.equal(lit(top), 64, id + ' sky lounge');
    if (height === 162) assert.equal(lit(17), 0, '20th storey, mechanical');
  }
}

// Seven original models needed 3,670,016 texels. Include both atlases
// of every new neighbour and the two plaza entrances in the same limit.
assert.ok(pixels <= 3276800, 'day and night texels ' + pixels);

const pads = read('korea-atlas').cfg.pads;
const peak = (68 + 2) * 105 + (19 + 2);
for (const [h, wet, offline, target] of [[47,0,0,3.5], [2.6,0,0,2.6], [47,3,0,47], [47,0,1,47]]) {
  const field = new Float32Array(105 * 105).fill(2.6), cover = new Uint8Array(field.length);
  field[peak] = h;
  cover[peak] = wet;
  terracePads(191, 267, field, cover, new Uint8Array(field.length).fill(offline), pads);
  assert.ok(Math.abs(field[peak] - target) < .005, 'Hanwha promenade');
  assert.equal(cover[peak], wet);
  assert.ok(Math.abs(field[peak - 12] - 2.6) < .005);
}

await checkBlock('busan-park-hyatt', ids, { close: 44000, standard: 21600, bytes: 2100000, trees: 0 });

// Revisit the Hyatt canopy, seven tower fronts, the seawall and the
// openings under the slanted plaza buildings. Identical profiles for
// the elevation-only and vector map approaches appear only once.
for (const [name, box, from, to, ...profiles] of [
  ['busan-park-hyatt', [190900, 267380, 4, 5], [-18.31, 30.73], [-4.88, 20.97],
    [2.6, Array(20).fill(26)],
    [2.6, [26,26,26,26,26,26,26,26,26,26,26,26,26,28,29,26,26,27,29,26]]],
  ['busan-ipark-1', [190980, 267280, 3, 6], [-7, -39.08], [-3.35, -22.89],
    [2.6, Array(18).fill(26)]],
  ['busan-ipark-2', [190910, 267410, 6, 5], [-33.24, -23.73], [-21.14, -12.39],
    [2.6, Array(30).fill(26)],
    [2.6, [28,29,26,26,26,26,27,29,26,26,26,26,26,27,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26]]],
  ['busan-ipark-3', [190950, 267520, 5, 6], [-26.37, 33.28], [-13.77, 22.49],
    [2.6, Array(30).fill(26)]],
  ['busan-zenith-102', [191160, 267290, 5, 4], [-31.98, -8.47], [-16.2, -11.8],
    [2.9, [28,28,28,28,28,28,28,28,28,28,29,29,33,29,28,29,31,28,31,29]]],
  ['busan-zenith-101', [191260, 267330, 6, 4], [-36.94, -7.37], [-21.24, -12.77],
    [2.6, [26,26,26,26,26,27,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26]]],
  ['busan-zenith-103', [191190, 267420, 6, 3], [-36.02, -10.15], [-21.14, -17.47],
    [2.6, [29,29,26,26,26,26,28,27,26,26,26,26,28,26,26,26,26,26]]],
  ['busan-marine-city-xi', [191050, 267100, 6, 3], [30, 4], [12.95, 6.48],
    [5.0007, [51,51,51,50,50,50,52,49,50,51,50,50,48,48,48,51,50,50]],
    [5.0007, [51,51,51,50,50,50,52,49,50,51,50,50,47,48,48,51,50,50]]],
  ['busan-hanwha-haeundae', [191190, 267610, 4, 7], [-21.8, 50.7], [-18.45, 30.98],
    [2.6, [26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,31,31,31,31,32,32,32,32,34,34,34,34]],
    [2.6, [26,26,26,26,27,26,26,26,26,26,26,26,26,26,26,26,26,31,31,31,32,32,32,32,34,34,34,34]]],
  ['busan-ipark-office', [191010, 267350, 6, 8], [-27, 57], [7, 57],
    [3.0503, [26,26,28,29,31,30,26,30,31,31,30,30,26,30,30,30,30,30,26,26,32,32,32,32,26,26,28,29,30,30,26,26,28,29,30,30,26,26,28,29,30,30,26,26,28,29,30,30]]],
  ['busan-ipark-retail', [191010, 267450, 5, 5], [22, 22.8], [0.76, 16.3],
    [2.6, [26,26,28,29,30,26,26,28,29,30,26,26,28,29,30,26,26,27,29,30,26,26,26,27,27]]],
  ['busan-hanwha-haeundae', [191170, 267610, 8, 7], [-40, 48], [23, 48],
    [2.6, [26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,31,31,31,31,31,31,26,26,32,32,32,32,32,32,32,26,34,34,34,34,34,34,34,34]],
    [2.6, [26,26,26,26,26,26,26,26,29,28,27,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,31,31,31,26,26,32,32,32,32,32,32,32,26,34,34,34,34,34,34,34,31]]],
  ['busan-hanwha-haeundae', [191180, 267600, 5, 3], [-30, -7], [-19, -2],
    [2.6, Array(15).fill(26)],
    [2.6, [26,26,26,26,26,26,26,26,26,26,28,27,26,26,26]]],
]) {
  for (const [ground] of profiles) {
    assert.ok(Math.abs(world.landmarkDemY[name] - ground) < .01, name + ' shifts as the terrain arrives');
  }
  await checkApproach(name, box, from, to, profiles);
}
console.log('[PASS] Marine City approaches on both terrain profiles, including the seafront');
