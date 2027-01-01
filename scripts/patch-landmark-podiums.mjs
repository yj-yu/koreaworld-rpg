// Separate the streamed shopping floors from the narrower upper storeys of
// each landmark. The GLB generators document the evidence for the estimates.
// Keep original indices, shop coordinates, street edges, outline and centroid.
// A fixed 7-column table gets packed for boot, so store pickup polygons only
// in the lazy quest catalogue. All inputs may also be the previous outputs.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { BFLAG_GLASS, decodeChunk, encodeChunk, decodeHLOD, encodeHLOD } from '../src/chunk-format.js';

const read = file => readFileSync(new URL('../public/' + file, import.meta.url));
const json = file => JSON.parse(read(file));
const digest = data => createHash('sha256').update(data).digest();
const manifest = json('chunks/manifest.json');
const catalog = json('data/quests-catalog.json');
const index = json('data/arch-map/index.json');
const bytes = read(manifest.hlod.file);
const blocks = decodeHLOD(new Uint8Array(bytes).buffer);
const pack = () => Buffer.from(encodeHLOD(blocks));
assert.ok(pack().equals(bytes), 'HLOD format changed');
const outputs = {};
const sites = [
  // Seoul Dragon City. The eastern footprint combines the ballrooms and
  // two taller wings. Keep the three hotel pins at their original heights.
  // Podium estimate from https://junglim.com/seoul-dragon-city/
  { key: '-3,7', i: 265, start: [-1283.6, 3874.8], count: 12,
    centre: [-1391.78, 3831.13], old: 140, roof: 32, geometryOnly: true },
  // Hapjeong. The old office height was on the park-side shops. Keep
  // the office name attached to its pin and move it to the 12 m podium at
  // index 148. The new SeAH model has its own upper collision and far mesh.
  // GS E&C site plan and CTBUH tower positions: https://www.skyscrapercenter.com/complex/874
  // Estimated shop height matches the other low wing of the complex.
  { key: '-12,3', i: 147, name: '메세나폴리스 오피스', start: [-5682.3, 1695.4], count: 30,
    centre: [-5707, 1692], pin: [-5699, 1813], old: 164, roof: 17.4, top: 164, glass: true, annex: true },
  // OSM ways 461258168 (102) and 461258169 (103). Compare 101 at index 139.
  // Roof estimates: https://skyscraperpage.com/cities/?buildingID=84545 and 84546.
  { key: '-12,3', i: 149, start: [-5718.1, 1697.8], count: 30,
    centre: [-5712, 1716], old: 92, roof: 137.4, geometryOnly: true },
  { key: '-12,3', i: 140, start: [-5660.9, 1640.1], count: 26,
    centre: [-5652, 1656], old: 112, roof: 102.2, geometryOnly: true },
  // OSM 322662076/7 and 342411422/3: two pairs of Y-shaped apartment
  // towers on the shopping blocks. Podium heights are estimates.
  // Place each building pin on an actual tower instead of above the gap.
  // https://www.haeahn.com/en/project/detail.do?prjctSeq=918
  { key: '-12,3', i: 383, name: '마포 한강 푸르지오', start: [-5858.3, 1808], count: 57,
    centre: [-5801, 1829], pin: [-5784, 1825], old: 122.3, roof: 14.2, top: 122.3, annex: true },
  { key: '-12,3', i: 384, name: '마포 한강 2차 푸르지오', start: [-5882.5, 1660.4], count: 62,
    centre: [-5832, 1712], pin: [-5852, 1737], old: 118.2, roof: 12.6, top: 118.2, annex: true },
  // Hyundai Mokdong (OSM way 254292805) is a seven-storey store, not a
  // fourth Hyperion tower. Estimate 5 m/floor including the roof garden.
  // https://www.ehyundai.com/newPortal/DP/FG/FG000000_V.do?branchCd=B00142000
  // Only the residential complex has a map pin. Leave its position and
  // the store's independent shop and delivery records alone.
  { key: '-19,8', i: 0, name: '현대백화점 목동점', start: [-9027.4, 4410.3], count: 11,
    centre: [-9063.1, 4445.95], old: 220, roof: 35, geometryOnly: true },
  { key: '20,6', i: 96, name: '강변테크노마트', start: [10352.5, 3454.9], count: 61,
    centre: [10375, 3401], pin: [10375, 3477], old: 188.7, roof: 43.5, top: 188.7,
    mass: { w: 113, d: 100, r: 173, g: 171, b: 164 } },
  { key: '-16,13', i: 16, name: '신도림테크노마트', start: [-7709.4, 6528], count: 28,
    centre: [-7753, 6590], old: 180, roof: 56, top: 182 },
  { key: '-16,12', i: 42, name: '디큐브시티 타워동', start: [-7829.7, 6365.9], count: 119,
    centre: [-7790, 6388], old: 190, roof: 40, top: 189 },
  { key: '0,0', i: 19, name: '롯데호텔 및 백화점 본관동', start: [364.8, 180.3], count: 67,
    centre: [307, 132], old: 150.2, roof: 19, top: 138, mass: { w: 120, d: 71 } },
  { key: '0,0', i: 17, name: '롯데호텔 및 백화점 부속건물', start: [357.1, 228.3], count: 6,
    centre: [323, 187], old: 105.5, roof: 56.5, top: 56.5, annex: true },
  { key: '1,-1', i: 329, name: '페럼타워', source: 'FERRUM TOWER', start: [556.6, -41.3], count: 18,
    centre: [525, -72], old: 127.6, roof: 19, top: 128 },
  // The centroid is in the open gap between wings. Put the indoor destination
  // inside the west wing to resolve it to the pedestrian arrival on the north.
  { key: '1,-1', i: 330, name: '미래에셋 센터원', source: '미래에셋 센터원(Mirae Asset CENTER1)',
    start: [587.9, -118.8], count: 14, centre: [630, -86], pin: [620, -86], old: 148, roof: 18, top: 148 },
  { key: '1,-1', i: 332, name: '한화빌딩', start: [716.7, -98.3], count: 12,
    centre: [753, -115], old: 118.4, roof: 118.4, top: 118.4 }
];
const pickupAreas = catalog.pickupAreas ||= {};
for (const key of new Set(sites.map(s => s.key))) {
  const item = manifest.chunks[key], { file, sFile } = item;
  const source = read('chunks/' + file);
  const { tx, tz, roads, buildings } = decodeChunk(source);
  const chunkBytes = () => Buffer.from(encodeChunk(tx, tz, buildings, roads));
  assert.equal(tx + ',' + tz, key);
  assert.ok(chunkBytes().equals(source), 'chunk format changed');
  const sha = digest(source);
  const archive = 'data/arch-inst/' + tx + '_' + tz + '.bin';
  const inst = read(archive);
  assert.equal(index.chunks[file].chunkSha256, sha.toString('hex'));
  assert.ok(inst.subarray(16, 48).equals(sha));
  assert.equal(inst.readUInt16LE(14), buildings.length);
  for (const s of sites.filter(v => v.key === key)) {
    const b = buildings[s.i];
    assert.equal(b.pts.length, s.count * 2);
    assert.ok(Math.hypot(b.pts[0] - s.start[0], b.pts[1] - s.start[1]) < .02);
    assert.ok(Math.abs(b.h - s.old) < .01 || Math.abs(b.h - s.roof) < .01);
    // Lowering a commercial block below 20 m would otherwise switch its
    // material and regenerate the upper signs behind the new shop windows.
    if (s.glass) b.flags |= BFLAG_GLASS;
    b.h = s.roof;
    if (s.old !== s.roof) b.hEst = 1;
    const [x, z] = s.centre;
    const near = blocks.filter(b => Math.hypot(b.cx - x, b.cz - z) < 1);
    assert.equal(near.length, 1);
    Object.assign(near[0], { h: s.roof }, s.mass);
    if (s.geometryOnly) continue;
    const [px, pz] = s.pin || s.centre;
    const matches = manifest.namedBuildings.filter(([u, v, , label]) =>
      (label === s.name || label === s.source) && ((u === x && v === z) || (u === px && v === pz)));
    assert.equal(matches.length, 1, s.name);
    const [pin] = matches;
    pin[3] = s.name;
    if (s.pin) [pin[0], pin[1]] = s.pin;
    pin[2] = Math.round(s.top);
    if (!s.annex) {
      assert.equal(sFile, 's_' + tx + '_' + tz + '.json');
      const areas = (pickupAreas[sFile] || []).filter(([name]) => name !== s.name);
      areas.push([s.name, Array.from(b.pts, v => Math.round(v * 10) / 10)]);
      pickupAreas[sFile] = areas;
    }
  }
  const corrected = chunkBytes(), nextSha = digest(corrected);
  nextSha.copy(inst, 16);
  index.chunks[file].chunkSha256 = nextSha.toString('hex');
  item.maxH = Math.round(Math.max(...buildings.map(b => b.h)));
  outputs['chunks/' + file] = corrected;
  outputs[archive] = inst;
}
// The old rooftop name boards were generated at the single-block heights.
const names = json('data/tower-names.json').filter(row =>
  !(row[7] === '테크노마트' && Math.hypot(row[0] - 10375, row[1] - 3401) < 100) &&
  !(row[7] === '서부금융센터' && Math.hypot(row[0] + 7753, row[1] - 6590) < 100) &&
  !(row[7] === '미래에셋센터원빌딩' && Math.hypot(row[0] - 630, row[1] + 86) < 20) &&
  !(row[7] === '한화빌딩' && Math.hypot(row[0] - 753, row[1] + 115) < 20) &&
  !(row[7] === '아셈타워' && Math.hypot(row[0] - 7217, row[1] - 5942) < 60));
Object.assign(outputs, {
  [manifest.hlod.file]: pack(),
  'chunks/manifest.json': JSON.stringify(manifest),
  'data/quests-catalog.json': JSON.stringify(catalog),
  'data/arch-map/index.json': JSON.stringify(index),
  'data/tower-names.json': JSON.stringify(names) + '\n'
});
for (const [path, data] of Object.entries(outputs)) {
  if (read(path).equals(Buffer.from(data))) continue;
  assert.ok(!process.argv.includes('--check'), 'stale file ' + path);
  writeFileSync(new URL('../public/' + path, import.meta.url), data);
}
console.log('Landmark podiums', sites.length, 'in', Object.keys(pickupAreas).length, 'shopping areas');
