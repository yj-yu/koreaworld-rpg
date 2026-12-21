import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateBytes} from 'gltf-validator';
import {Raycaster,Scene,Vector3} from 'three';
import {decodeTerrainTile} from '../src/chunk-decode.js';
import {ChunkCollider,sampleTri} from '../src/streamer.js';
import '../scripts/lib/world-static.mjs';
import {inspectGlb} from '../public/contribute/asset-checks.mjs';
import {landmarkMeshes,localLandmarkFiles} from './helpers/landmark-meshes.mjs';

const read=name=>JSON.parse(readFileSync('public/'+name+'.json'));
const world=read('data/world-static'),catalog=read('data/landmarks-meta');
const {origin}=read('chunks/manifest');
const shrine=world.heroLandmarks.find(o=>o.id==='goyang-ikneung');
const {lm,coll,heightAt}=await groundFixture();
const {sin,cos}=Math;
for(const key of ['ikneung-hongsalmun','ikneung-neungchim','myeongneung-twins','myeongneung-inwon']){
  const gate=key.endsWith('hongsalmun'),twins=key.endsWith('twins'),myeong=key.startsWith('myeongneung');
  const id='goyang-'+key;
  const entry=world.heroLandmarks.find(o=>o.id===id),meta=catalog.meta.find(o=>o.id===id);
  if(myeong){
    const x=(entry.lon-origin.lon)*origin.kx,z=(origin.lat-entry.lat)*origin.kz;
    assert.ok(Math.hypot(x+(twins?6816.16:6771),z+(twins?6474.565:6542.89))<.02);
    assert.equal(world.landmarkDemY[id],twins?45.98:50.6);
    assert.equal(meta.ry,twins?-1.344:-1.73);
    assert.ok(entry.exclusionRadius>=10);
    assert.ok(read('data/landmark-tree-clear').circles.some(([lat,lon,r])=>lat===entry.lat&&lon===entry.lon&&r>=17));
  }else{
    const dx=(entry.lon-shrine.lon)*origin.kx,dz=(shrine.lat-entry.lat)*origin.kz;
    assert.ok(Math.abs(dx*cos(meta.ry)-dz*sin(meta.ry))<.03);
    assert.ok(Math.abs(dx*sin(meta.ry)+dz*cos(meta.ry)-(gate?59:-64))<.03);
  }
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
  const {x,z}=lm.get(id),c=cos(meta.ry),s=sin(meta.ry);
  const point=(u,v)=>({x:x+c*u+s*v,z:z+c*v-s*u});
  const solid=(u,v)=>coll.hits(point(u,v),0);
  if(myeong){
    for(const x of twins?[-4.04,4.04]:[0]){
      assert.ok(solid(x,0)&&top(x,0)>1.92&&top(x,0)<2.5);
      assert.ok(solid(x,5.78)&&Number.isFinite(top(x,5.78)));
    }
    if(twins)assert.ok(!solid(0,5.78)&&top(0,0)==null);
    assert.ok(solid(0,9.52)&&top(0,9.52)>.7);
    for(const s of [-1,1]){
      assert.ok(!solid(s*2,10));
      for(const z of [8.4,12.8]){
        const x=s*(twins?8.2:5.03),horse=s*(twins?10.05:6.88);
        assert.ok(solid(x,z)&&solid(horse,z)&&top(x,z)>top(horse,z)+.48);
      }
    }
  }else if(gate){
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
    // Check both courses and both legs of the return against the actual stones.
    for(const [u,v] of [[-.36,-39.1],[.615,-42.8],[7.36,-42.8],[14.78,-43.87],[14.78,-54.51]]){
      const p=point(u,v),y=lm.platformAt(p.x,p.z,heightAt(p.x,p.z),1.2,true);
      assert.ok(Math.abs(y-heightAt(x,z)-top(u,v))<.03,'path height '+[u,v]);
    }
    assert.equal(lm.platformAt(x+1.5*c,z-1.5*s),-Infinity,'outside the path');
  }else{
    assert.ok(Math.abs(top(0,0)-3.55)<.02&&solid(0,0));
    // The walker radius is .35 m. Keep the centre clear of every .199 m cap.
    for(let i=0;i<12;i++){
      const a=(i+.5)*Math.PI/6,radial=r=>point(r*cos(a),r*sin(a));
      const post=radial(6.51),p=radial(6.8);
      coll.push(p,.35,heightAt(p.x,p.z)+.5);
      const d=Math.hypot(p.x-post.x,p.z-post.z);
      assert.ok(d>.54&&d<.63,'post clearance '+[i,d]);
    }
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
lm.dispose();

async function groundFixture(){
  const tiles=[7,8].map(i=>decodeTerrainTile(readFileSync('public/chunks/height_-7_-'+i+'.bin'),1));
  const heightAt=(x,z)=>{
    const t=tiles[z< -7000?1:0];
    return sampleTri(t.heights,t.n,t.n,t.x0,t.z0,t.cell,x,z,t.cover);
  };
  const restore=localLandmarkFiles();
  try{
    globalThis.fetch=async()=>Response.json({...catalog,meta:catalog.meta.filter(m=>m.id.startsWith(shrine.id+'-')||m.id.startsWith('goyang-myeongneung-'))});
    const {createLandmarkManager}=await import('../src/landmarks/index.js');
    const coll=new ChunkCollider();
    const lm=createLandmarkManager({scene:new Scene(),origin,heightAt,coll});
    return {lm,coll,heightAt};
  }finally{restore();}
}
