import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateBytes} from 'gltf-validator';
import {Raycaster,Vector3} from 'three';
import {inspectGlb} from '../public/contribute/asset-checks.mjs';
import {landmarkMeshes} from './helpers/landmark-meshes.mjs';

const read=name=>JSON.parse(readFileSync('public/'+name+'.json'));
const world=read('data/world-static'),catalog=read('data/landmarks-meta').meta;
const {origin}=read('chunks/manifest');
const shrine=world.heroLandmarks.find(o=>o.id==='goyang-ikneung');
for(const gate of [true,false]){
  const id='goyang-ikneung-'+(gate?'hongsalmun':'neungchim');
  const entry=world.heroLandmarks.find(o=>o.id===id),meta=catalog.find(o=>o.id===id);
  const dx=(entry.lon-shrine.lon)*origin.kx,dz=(shrine.lat-entry.lat)*origin.kz;
  const {sin,cos}=Math;
  assert.ok(Math.abs(dx*cos(meta.ry)-dz*sin(meta.ry))<.03);
  assert.ok(Math.abs(dx*sin(meta.ry)+dz*cos(meta.ry)-(gate?59:-64))<.03);
  assert.ok(read('i18n/en')[entry.name]);
  const bytes=readFileSync('public/'+meta.glb),stats=inspectGlb(bytes);
  const {issues}=await validateBytes(bytes);
  assert.equal(issues.numErrors+issues.numWarnings,0);
  assert.equal(stats.drawCalls,1);
  assert.ok(stats.tris<26000&&bytes.length<1536*1024);
  const meshes=await landmarkMeshes({...meta,ry:0});
  const mat=meshes[0].material;
  assert.ok(mat.emissiveMap&&mat.map&&meta.emissiveNight>0);
  const ray=(p,d)=>new Raycaster(new Vector3(...p),new Vector3(...d)).intersectObjects(meshes)[0];
  const top=(x,z)=>ray([x,10,z],[0,-1,0])?.point.y;
  const solid=(x,z)=>meta.coll.some(([a,b,c,d])=>a<=x&&x<=b&&c<=z&&z<=d);
  if(gate){
    for(const x of [-1.8,-.5,.5,1.8]){
      assert.ok(!solid(x,0));
      for(const h of [.5,1.8,4.9])assert.ok((ray([x,h,2],[0,0,-1])?.distance??Infinity)>4);
      assert.ok(top(x,0)>6.4);
    }
    for(const x of [-2.68,2.68])assert.ok(solid(x,0)&&top(x,0)>7);
    for(const z of [-42.6,-32.1,-21.8,-11.3,-2.5]){
      const difference=top(-.12,z)-top(.41,z);
      assert.ok(difference>0&&difference<.17);
    }
    assert.ok(top(14.84,-53.1)>4);
  }else{
    assert.ok(Math.abs(top(0,0)-3.55)<.02&&solid(0,0));
    for(const s of [-1,1]){
      for(const v of [10,14]){
        assert.ok(solid(s*5.03,v)&&solid(s*6.88,v));
        assert.ok(top(s*5.03,v)>top(s*6.88,v)+.48);
      }
      assert.ok(solid(s*9.92,0)&&!solid(s*3.1,12));
      assert.ok(solid(s*5.75,7.28));
    }
    assert.ok(top(0,11.68)>.13&&solid(0,11.68));
  }
  console.log('PASS',id,stats.tris,'triangles, registration, daylight, night and collision');
}
