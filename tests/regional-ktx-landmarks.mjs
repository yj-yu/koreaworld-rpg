import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { validateBytes } from 'gltf-validator';

const bytes = path => readFileSync('public/' + path);
const meta = JSON.parse(bytes('data/landmarks-meta.json')).meta;
const worldStatic = JSON.parse(bytes('data/world-static.json'));
const en = JSON.parse(bytes('i18n/en.json'));

async function checkRegional({ id, name, enName, gu, h, maxTris, maxBytes, parts = 1, calls = 2 }) {
  const heroes = worldStatic.heroLandmarks.filter(e => e.id === id);
  assert.equal(heroes.length, 1, `${id}: expected single heroLandmarks entry`);
  const [hero] = heroes;
  assert.equal(hero.name, name);
  assert.equal(hero.gu, gu);
  assert.equal(en[name], enName);
  assert.ok(en[gu], `${id}: missing English translation for ${gu}`);
  assert.equal(hero.kr, 1, `${id}: expected kr=1`);
  assert.equal(hero.est, 1, `${id}: expected est=1`);
  assert.ok(Math.abs(hero.h - h) < 0.5, `${id}: height mismatch`);
  assert.ok(typeof worldStatic.landmarkDemY[id] === 'number', `${id}: missing landmarkDemY`);

  const entries = meta.filter(e => e.id === id);
  assert.equal(entries.length, 1, `${id}: expected single landmarks-meta entry`);
  const [asset] = entries;
  assert.ok(asset.approxFacade && asset.approxDims && !asset.far && asset.coll.length === parts);

  const glb = bytes(asset.glb);
  const report = await validateBytes(glb);
  assert.equal(report.issues.numErrors, 0, `${id}: gltf-validator errors`);
  assert.equal(report.issues.numWarnings, 0, `${id}: gltf-validator warnings`);

  const model = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
  const draws = model.meshes.flatMap(m => m.primitives);
  const triangles = draws.reduce((sum, p) => sum + model.accessors[p.indices].count / 3, 0);
  assert.equal(draws.length, calls, `${id}: draw calls`);
  assert.ok(triangles <= maxTris && glb.length <= maxBytes, `${id}: budget exceeded (${triangles} tris, ${glb.length} bytes)`);
  assert.equal(model.materials.filter(m => m.emissiveFactor?.some(v => v > 0)).length, 1, `${id}: expected 1 emissive material`);
  return { id, triangles, bytes: glb.length };
}

const busan = await checkRegional({
  id: 'busan-station-ktx', name: '부산역 KTX 역사', enName: 'Busan Station KTX',
  gu: '부산 동구', h: 28, parts: 10, maxTris: 2500, maxBytes: 35000
});
const daejeon = await checkRegional({
  id: 'daejeon-korail-towers', name: '대전역 철도기관사옥', enName: 'Daejeon Station Twin Towers (Korail HQ)',
  gu: '대전 동구', h: 150, maxTris: 2500, maxBytes: 35000, parts: 3
});
const hall = await checkRegional({
  id: 'daejeon-station-ktx', name: '대전역 KTX 역사', enName: 'Daejeon KTX Station',
  gu: '대전 동구', h: 15.16, maxTris: 15000, maxBytes: 550000, parts: 50, calls: 3
});
const rail = meta.find(e=>e.id===hall.id);
const registry = JSON.parse(readFileSync('data/asset-watermark-registry.json'));
for (const {id} of [hall,daejeon,busan]) {
  const {glb} = meta.find(e=>e.id===id);
  const record = registry.assets.find(a=>a.path===glb);
  assert.ok(record?.mode === 'layer1+layer2' && record.matchedBits, id + ' geometry credit');
  assert.equal(createHash('sha256').update(bytes(glb)).digest('hex'), record.sha256);
}
const office = worldStatic.heroLandmarks.find(e=>e.id===daejeon.id);
const row = JSON.parse(bytes('props-ext/station-halls.json')).s.find(r=>r[12]===254986473);
assert.equal(row[14],hall.id);
assert.equal(rail.ry,Math.PI/8);
assert.equal(meta.find(e=>e.id===daejeon.id).ry,rail.ry);
const {lat,lon,kx,kz} = JSON.parse(bytes('chunks/manifest.json')).origin;
// Approximate polygon centroids in OSM ways 470130745 and 470130746.
// Check both tower centres. The former north tower stood on the garden.
const offices = meta.find(e=>e.id===daejeon.id);
const pins = [[36.3320469,127.4359049],[36.3309208,127.4365517]];
const ox=(office.lon-lon)*kx, oz=(lat-office.lat)*kz;
for(const [i,[la,lo]] of pins.entries()){
  const [l,r,a,b] = offices.coll[i], u=(l+r)/2, v=(a+b)/2;
  const x=ox+u*Math.cos(rail.ry)+v*Math.sin(rail.ry);
  const z=oz-u*Math.sin(rail.ry)+v*Math.cos(rail.ry);
  assert.ok(Math.hypot(x-(lo-lon)*kx,z-(lat-la)*kz)<9, 'tower centre outside headquarters');
}
assert.ok(Math.abs(worldStatic.landmarkDemY[daejeon.id]-56.72)<.1, 'office terrain height');
// Project the actual decimetre rail tile into the rotated station frame.
const cs = Math.cos(rail.ry), sn = Math.sin(rail.ry);
const local = (x,z) => [(x-row[1])*cs-(z-row[2])*sn, (x-row[1])*sn+(z-row[2])*cs];
const clear = (x,z,r) => !rail.coll.some(([l,h,a,b]) =>
  Math.hypot(Math.max(l-x,0,x-h), Math.max(a-z,0,z-b)) < r);
let crossings = 0;
for (const [kind,raw] of JSON.parse(bytes('korea/rw_2_8.json')).t) {
  if (kind !== 0) continue;
  let x=0,z=0,prev;
  for (let i=0; i<raw.length; i+=3) {
    x+=raw[i]; z+=raw[i+1];
    const [u,v] = local(x/10,z/10);
    if (prev) {
      const [a,b] = prev;
      if (Math.min(a,u)<96 && Math.max(a,u)>-96 && Math.min(b,v)<88 && Math.max(b,v)>-58) {
        if (Math.min(b,v)<=0 && Math.max(b,v)>0) crossings++;
        // Up to 3.18 m wide cars. A 0.5 m sampling step leaves at least
        // 1.75 m to the closest wall or column between samples.
        const n = Math.max(1, Math.ceil(Math.hypot(u-a,v-b)*2));
        for (let k=0;k<=n;k++) assert.ok(clear(a+(u-a)*k/n,b+(v-b)*k/n,2), 'train clearance');
      }
    }
    prev=[u,v];
  }
}
assert.ok(crossings>=14, 'station tracks were not loaded');
// The 17.3 m road crosses both side wings around local Z 41 to 44 m.
assert.ok(!rail.coll.some(([, ,a,b])=>a<54 && b>30), 'blocked station road');
const exits = JSON.parse(bytes('props-ext/ktx-stations.json')).s.find(r=>r[0]==='대전역')[3];
assert.equal(exits.length,3);
for (const [x,z,yaw] of exits) {
  const theta=yaw*Math.PI/180;
  for(let d=-1;d<=30;d+=.5)
    assert.ok(clear(...local(x-d*Math.sin(theta),z-d*Math.cos(theta)),.7), 'blocked passenger exit');
}
// The facade shader reconstructs metres from the quantized panel coordinates.
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
// Busan's plaza follows the western curve of OSM way 165346389. Check
// both KTX exit walks and the rail segments on both sides of the tile seam.
{
  const entry=meta.find(e=>e.id===busan.id);
  const point=worldStatic.heroLandmarks.find(e=>e.id===busan.id);
  const x0=(point.lon-lon)*kx,z0=(lat-point.lat)*kz;
  const c=Math.cos(entry.ry),s=Math.sin(entry.ry);
  const frame=(x,z)=>[(x-x0)*c-(z-z0)*s,(x-x0)*s+(z-z0)*c];
  const free=(u,v,r)=>entry.coll.every(([l,h,a,b])=>
    Math.hypot(Math.max(l-u,0,u-h),Math.max(a-v,0,v-b))>=r);
  const site=JSON.parse(bytes('props-ext/station-halls.json')).s.find(r=>r[12]===165346389);
  assert.equal(site[14],busan.id);
  for(let i=8;i<=38;i+=2){
    const [u,v]=frame(site[3][i],site[3][i+1]);
    const face=-79+.002*(v-18)**2;
    assert.ok(Math.abs(u-face+8)<4,'Busan plaza frontage '+v);
  }
  const gates=JSON.parse(bytes('props-ext/ktx-stations.json')).s.find(r=>r[0]==='부산역')[3];
  assert.equal(gates.length,2);
  for(const [x,z,theta] of gates){
    const t=theta*Math.PI/180;
    for(let d=-1;d<=30;d+=.5)
      assert.ok(free(...frame(x-d*Math.sin(t),z-d*Math.cos(t)),.7),'Busan passenger exit');
  }
  let lines=0;
  for(const file of ['11_16','11_17'])for(const [kind,raw] of JSON.parse(bytes('korea/rw_'+file+'.json')).t){
    if(kind!==0)continue;
    let x=0,z=0,last;
    for(let i=0;i<raw.length;i+=3){
      x+=raw[i];z+=raw[i+1];
      const [u,v]=frame(x/10,z/10);
      if(last){
        const [a,b]=last;
        if(Math.min(a,u)<88 && Math.max(a,u)>-95 && Math.min(b,v)<120 && Math.max(b,v)>-45){
          if(Math.min(b,v)<=0 && Math.max(b,v)>0)lines++;
          const n=Math.max(1,Math.ceil(Math.hypot(u-a,v-b)*2));
          for(let j=0;j<=n;j++)assert.ok(free(a+(u-a)*j/n,b+(v-b)*j/n,2),'Busan train clearance');
        }
      }
      last=[u,v];
    }
  }
  assert.ok(lines>=10,'Busan track coverage');
  const doc=await io.read('public/'+entry.glb);
  const panel=doc.getRoot().listNodes().find(n=>n.getName()==='BusanStationKtx_panel');
  assert.ok(panel.getScale().every(v=>Math.abs(v-88.3)<.0001));
  const origin=panel.getTranslation();
  assert.ok(origin.every((v,i)=>Math.abs(v-[-1.3,12.03504,36][i])<.001));
  let bridge=0;
  for(const node of doc.getRoot().listNodes()){
    const attr=node.getMesh().listPrimitives()[0].getAttribute('POSITION');
    for(let i=0;i<attr.getCount();i++){
      const [u,y]=attr.getElement(i,[]).map((v,k)=>v*node.getScale()[k]+node.getTranslation()[k]);
      if(u>-20){
        assert.ok(y>=10.98,'Busan deck clearance');
        bridge++;
      }
    }
  }
  assert.ok(bridge>30);
}
// Check the exported hall too. Updating the collider list alone would leave
// the old solid walls in the train path. Only support feet reach the ground
// inside this span, and every foot must match a tested collision rectangle.
const stationDoc = await io.read('public/' + rail.glb);
const frame = stationDoc.getRoot().listNodes().find(n=>n.getName()===hall.id+'_panel');
const vertex = frame.getMesh().listPrimitives()[0].getAttribute('POSITION');
const pillars = rail.coll.filter(([l,r])=>l>-48 && r<78);
const feet = new Set();
assert.ok(frame.getScale().every(v=>Math.abs(v-.004)<1e-8));
for(let i=0;i<vertex.getCount();i++){
  const [x,y,z]=vertex.getElement(i,[]).map(v=>v*.004);
  if(y>0 || x<=-47.96 || x>=77.96) continue;
  const k=pillars.findIndex(([l,r,a,b])=>x>=l-.04 && x<=r+.04 && z>=a-.04 && z<=b+.04);
  assert.ok(k>=0,'station mesh intrudes on the track bed');
  feet.add(k);
}
assert.equal(feet.size,pillars.length,'missing station supports');
const towers = await io.read('public/' + meta.find(e=>e.id===daejeon.id).glb);
const panel = towers.getRoot().listNodes().find(n=>n.getName()==='DaejeonKorailTowers_panel');
const primitive = panel.getMesh().listPrimitives()[0];
assert.equal(primitive.getMaterial().getName(),panel.getName());
const scale = panel.getScale()[0];
assert.ok(panel.getScale().every(v=>Math.abs(v-scale)<.001) && Math.abs(scale-87.08)<.05);
assert.ok(offices.r>=Math.hypot(23.3,scale), 'tower draw radius');
assert.ok(panel.getTranslation().every((v,i)=>Math.abs(v-[-3.6464,72,0][i])<.001));
const positions = primitive.getAttribute('POSITION');
const heights = Array.from({length:positions.getCount()},(_,i)=>72+scale*positions.getElement(i,[])[1]);
assert.ok(heights.some(y=>Math.abs(y-136)<.01) && Math.abs(Math.max(...heights)-150)<.01);
const gwangmyeong = await checkRegional({
  id: 'gwangmyeong-ktx', name: '광명역 KTX 역사', enName: 'Gwangmyeong KTX Station',
  gu: '경기 광명시', h: 34, maxTris: 13000, maxBytes: 1024000, parts: 46, calls: 3
});
const station = meta.find(m => m.id === gwangmyeong.id);
assert.ok(Math.abs(station.ry + .408) < .001, 'station follows track alignment');
const blocked = (x,z) => station.coll.some(([l,r,a,b]) => x >= l && x <= r && z >= a && z <= b);
for (const sign of [-1,1]) {
  assert.ok(blocked(sign*45,0) && blocked(0,sign*151), 'columns and hall');
  for(let z=-150; z<=150; z++) assert.ok(!blocked(sign*43,z), 'clear covered walkway');
}
console.log('[PASS] Regional KTX station landmarks', busan, daejeon, hall, gwangmyeong);
