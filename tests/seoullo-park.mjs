// A continuous public footpath over the station. Exercise the shipped
// triangles, platforms, occupied volumes, and both streamed road tiles.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { DoubleSide, Raycaster, Scene, Vector3 } from 'three';
import { decodeTerrainOverview, ROOF_PALETTE } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider } from '../src/streamer.js';
import { heightAt } from '../scripts/bake-props.mjs';
import '../scripts/lib/world-static.mjs';
import { landmarkMeshes, localLandmarkFiles } from './helpers/landmark-meshes.mjs';
import { checkStairs } from './helpers/seoullo-stairs.mjs';

const read = file => readFileSync('public/' + file);
const bytes = file => Uint8Array.from(read(file)).buffer;
const manifest = JSON.parse(read('chunks/manifest.json'));
const coll = new ChunkCollider();
let result;
globalThis.self = { postMessage: m => { result = m; } };
globalThis.postMessage = self.postMessage;
await import('../src/chunk-worker.js');
const send = data => self.onmessage({ data });
await send({ type:'init', grid:manifest.grid, overview:decodeTerrainOverview(bytes(manifest.terrain.overview)),
  hanBridges:[], roofPalette:ROOF_PALETTE, tables:WORKER_TABLES, structs:bytes('data/road-structures.bin'),
  sm:pathToFileURL('public/structs/road-structs.js').href });
for (const tx of [-2,-1]) {
  const key = tx+',2', side = tx === -2 ? -2 : 0;
  const tile = (x,z) => bytes('chunks/height_'+x+'_'+z+'.bin');
  await send({ type:'build', id:tx+3, key, lod:'near', buffer:bytes('chunks/c_'+tx+'_2.bin'),
    demBuf:tile(-1,1), extraDemBufs:[tile(side,1),tile(-1,0),tile(side,0)] });
  assert.equal(result.type, 'built', result.message);
  coll.setChunk(key, result.coll, result.bounds);
  coll.setRoad(key, result.road, result.roadSegs);
}
const restore = localLandmarkFiles();
const { createLandmarkManager } = await import('../src/landmarks/index.js');
const lm = createLandmarkManager({ scene:new Scene(), coll, heightAt, nearScale:() => .6 });
for (const e of lm.entries) e.retryAt = Infinity;
lm.update({ x:-545, z:1100 });
restore();
checkStairs(lm, coll);

const geometry = [];
for (const id of ['seoullo-7017','mallidong-plaza']) {
  const e = lm.get(id);
  assert.ok(e?.plat && e.footprints.length, id+' must stream both deck and guardrails');
  const parts = await landmarkMeshes(e);
  assert.ok(parts.length <= 4 && parts.some(m => m.material.emissiveMap));
  for (const m of parts) {
    if (m.material.transparent || m.material.alphaTest) continue;
    m.matrixWorld.setPosition(new Vector3(e.x,e.y,e.z).add(new Vector3().setFromMatrixPosition(m.matrixWorld)));
    m.material.side=DoubleSide;
    geometry.push(m);
  }
}
// Reference stations independent of the packed platforms. Check both sides
// of the path, including the seam, the two east towers and the roof circuit.
const routes = {
  "Seoullo": [
    [-214.4,51.72,1038.8],[-223.0,51.96,1042.8],[-233.6,52.56,1047.6],[-246.4,53.5,1053.6],
    [-261.2,54.68,1060.7],[-275.1,55.76,1067.3],[-280.1,55.94,1069.9],[-295.2,55.94,1076.7],
    [-305.7,55.88,1081.9],[-316.7,55.7,1087.2],[-332.2,55.19,1094.5],[-347.6,54.59,1101.5],
    [-354.2,54.27,1103.7],[-361.0,54.0,1105.1],[-377.0,53.44,1106.4],[-395.0,52.74,1107.9],
    [-409.2,52.14,1108.7],[-416.1,51.88,1108.1],[-434.5,51.1,1104.8],[-463.5,49.75,1100.4],
    [-499.5,48.15,1094.9],[-524.8,47.29,1091.0],[-541.1,46.97,1090.4],[-558.9,46.77,1090.0],
    [-572.6,46.69,1089.5],[-602.7,46.58,1087.8],[-634.4,46.48,1087.8],[-659.7,46.39,1086.9],
    [-673.5,46.34,1086.9],[-687.6,46.29,1087.0],[-701.8,46.22,1086.3],[-716.3,46.14,1085.7],
    [-729.8,46.14,1086.2],[-743.0,45.87,1086.7],[-761.8,45.16,1087.6],[-771.0,44.77,1089.5],
    [-777.2,44.48,1091.9],[-782.9,44.18,1095.0],[-789.0,43.86,1098.4],[-793.2,43.55,1102.6],
    [-798.4,43.2,1107.1],[-803.5,42.84,1112.3],[-808.0,42.46,1117.9],[-812.9,42.04,1124.5],
    [-819.5,41.42,1134.3],[-835.1,39.99,1159.4],[-851.2,38.55,1185.3],[-868.3,37.34,1210.9],
    [-884.6,36.58,1235.4],[-891.3,36.5,1245.4],[-895.92,36.48,1252.07],[-901.9,36.02,1260.7],
  ],
  "North": [
    [-716.3,46.14,1085.7],[-718.5,46.14,1082.6],[-732.1,46.14,1080.5],[-747.3,45.21,1076.9],
    [-761.9,44.11,1072.8],[-765.3,43.84,1071.4],[-768.2,43.56,1069.5],[-771.0,43.26,1066.9],
    [-775.7,42.66,1060.9],[-788.6,41.17,1046.9],[-799.8,39.84,1034.8],[-803.7,39.39,1030.4],
    [-807.7,39.09,1025.3],
  ],
  "South": [
    [-716.3,46.14,1085.7],[-718.5,46.14,1089.0],[-731.7,46.14,1092.0],[-741.8,45.62,1095.8],
    [-753.6,44.8,1100.3],[-758.4,44.45,1102.2],[-764.8,43.99,1104.6],[-769.9,43.6,1107.1],
    [-774.8,43.22,1110.6],[-778.8,42.85,1114.5],[-784.2,42.36,1120.9],[-788.3,41.9,1127.1],
    [-790.8,41.54,1132.4],[-792.5,41.15,1138.1],[-793.3,40.87,1143.5],[-793.7,40.5,1150.2],
    [-793.9,39.99,1161.4],[-793.5,39.76,1167.1],[-792.7,39.55,1174.4],[-791.8,39.38,1186.8],
  ],
  "Lookout": [
    [-775.7,42.66,1060.9],[-778.5,42.24,1055.5],[-785.5,41.25,1045.1],[-785.8,41.13,1042.5],
    [-785.3,41.09,1038.8],[-783.8,41.09,1032.1],
  ],
  "South passage": [
    [-278.695,55.913,1072.799],[-268.87,55.91,1095.57],
  ],
  "Square passage": [
    [-314.421,55.673,1091.985],[-308.14,55.62,1104.05],
  ],
  "South landing": [
    [-752.662,44.773,1102.714],[-752.93,44.77,1128.85],
  ],
  "Roof": [
    [-752.93,44.77,1128.85],[-752.93,44.77,1165.65],[-727.42,44.77,1165.65],[-727.42,44.77,1133.26],
    [-752.93,44.77,1133.26],
  ],
};
const sky = ['seoullo-7017','mallidong-plaza'].map(id => lm.get(id));
const guards = new Set(sky.flatMap(e => e.footprints));
const down = new Raycaster(new Vector3(), new Vector3(0,-1,0), 0,1.65);
const up = new Raycaster(new Vector3(), new Vector3(0,1,0), 0,30);
const sample = (eye,x,y,z) => {
  eye.ray.origin.set(x,y,z);
  return eye.intersectObjects(geometry,false)[0]?.point.y;
};
let tests=0, rays=0, lanes=0, underside=0, caps=0, distance=0, clearance=Infinity, error=0;
for (const [name,route] of Object.entries(routes)) {
  const main = name==='Seoullo';
  const hasRail = name==='North' || name==='Lookout';
  for (const side of main ? [0,-.65,.65] : [0,-.4,.4]) {
    let previous;
    for (let i=1;i<route.length;i++) {
      const [x1,y1,z1]=route[i-1], [x2,y2,z2]=route[i];
      const a=x2-x1, b=z2-z1, d=Math.hypot(a,b), n=Math.ceil(d/.19);
      if (main && !side) distance+=d;
      for (let j=0;j<n;j++) {
        const t=(j+.5)/n;
        const x=x1+a*t-side*b/d, z=z1+b*t+side*a/d, y=y1+(y2-y1)*t;
        const tag=name+' '+i+' at '+x.toFixed(2)+', '+z.toFixed(2);
        const g=heightAt(x,z), f=lm.platformAt(x,z,y,1.2);
        const floor=Math.max(g,coll.roadAt(x,z,g+2,g)), step=Math.max(f,floor);
        assert.ok(Number.isFinite(f) && Math.abs(step-y)<.12, 'missing or buried deck '+tag);
        assert.ok(previous===undefined || Math.abs(step-previous)<.15, 'step at '+tag);
        previous=step;
        const contact=coll.push({x,z},.35,y+.5);
        if (hasRail && i===route.length-1 && d*(1-t)<.4) {
          assert.ok(guards.has(contact?.b), 'unguarded end '+tag);
          caps++;
        } else assert.ok(!contact, 'blocked walk '+tag);
        tests++;
        assert.ok(!(lm.platformAt(x,z,g,.6,true)>g+.55), 'ground snap '+tag);
        if (coll.inTrafficLane(x,z,floor)) {
          lanes++;
          assert.ok(y-floor>=5.5, 'deck too low '+tag);
          assert.ok(!(lm.platformAt(x,z,floor,2.8)>floor+.01), 'vehicle snap '+tag);
          const car=coll.push({x,z},1.02,floor+1.18);
          assert.ok(!guards.has(car?.b), 'blocked underpass '+tag);
          if (j%16===0 || j===n-1) {
            const beam=sample(up,x,floor+.18,z);
            assert.ok(beam-floor>4.6 && beam<y-.14,'underside clearance '+tag);
            clearance=Math.min(clearance,beam-floor);
            underside++;
          }
        }
        if (j%36===0 || j===n-1) {
          const offset=Math.abs(sample(down,x,y+.45,z)-f);
          assert.ok(offset<.058, 'mesh not at foot height '+tag);
          error=Math.max(error,offset);
          rays++;
        }
      }
    }
  }
}
assert.ok(distance>790 && tests>19900 && rays>920 && lanes>3700 && underside>300 && caps===12);
for (const z of [1085.1,1085.7,1086.3]) {
  for (const x of [-716.301,-716.3,-716.299]) {
    assert.ok(Math.abs(lm.platformAt(x,z,46,.5)-46.14)<.01,'gap on a chunk or landmark boundary');
  }
}
// A turn onto the west roof and the two glazed east thresholds. No one
// should fall down a slit, walk through a door, or step off the city edge.
for (const [x,y,z,dx,dz] of [
  [-268.87,55.91,1095.57,.396,.918],[-308.14,55.62,1104.05,.462,.887],
  [-752.93,44.77,1128.85,0,1],
]) {
  const roof=x<-700;
  for (let i=-25;i<=(roof ? 50 : 25);i++) {
    const k=i/100;
    assert.ok(Math.abs(lm.platformAt(x+k*dx,z+k*dz,y,.5)-y)<.01,'gap before threshold '+x);
  }
  const contact=coll.push({x:x+.24*dx,z:z+.24*dz},.34,y+.5);
  assert.equal(!!contact,!roof,'check door and rooftop '+x);
}
for (const [x,z] of [[-754.62,1152],[-723.37,1152],[-744,1172.49],[-740,1128.95]]) {
  assert.ok(guards.has(coll.push({x,z},.35,45)?.b),'unguarded roof '+[x,z]);
}
console.log('Seoullo',distance.toFixed(1),'m main walk,',tests,'samples,',rays,'deck rays,',
  (error*100).toFixed(1),'cm max offset,',lanes,'lane samples,',underside,'underside rays,',
  clearance.toFixed(2),'m minimum sampled clearance');
