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
for(const key of ['hongneung-hongsalmun','hongneung-neungchim','ikneung-hongsalmun','ikneung-neungchim','myeongneung-hongsalmun','myeongneung-twins','myeongneung-inwon','gyeongneung-deokjong','gyeongneung-sohye','gyeongneung-hongsalmun']){
  const hong=key.startsWith('hongneung');
  const gate=key.endsWith('hongsalmun'),twins=key.endsWith('twins'),myeong=key.startsWith('myeongneung');
  const id='goyang-'+key,prince=key.endsWith('deokjong'),gyeong=key.startsWith('gyeongneung');
  const entry=world.heroLandmarks.find(o=>o.id===id),meta=catalog.meta.find(o=>o.id===id);
  if(hong&&!gate){
    const x=(entry.lon-origin.lon)*origin.kx,z=(origin.lat-entry.lat)*origin.kz;
    assert.ok(Math.hypot(x+7429.8,z+7348.6)<.02);
    assert.equal(meta.ry,-2.065);
    assert.equal(world.landmarkDemY[id],58.49);
    assert.ok(read('data/landmark-tree-clear').circles.some(([lat,lon,r])=>lat===entry.lat&&lon===entry.lon&&r>=17));
  }else if(gyeong&&!gate){
    const u=(entry.lon-origin.lon)*origin.kx,v=(origin.lat-entry.lat)*origin.kz;
    assert.ok(Math.hypot(u+(prince?7336.4:7490.41),v+(prince?7019.75:7055.33))<.02);
    assert.equal(meta.ry,prince?-.785:-.17);
    assert.equal(world.landmarkDemY[id],prince?48.27:47.54);
    assert.ok(read('data/landmark-tree-clear').circles.some(([lat,lon,r])=>lat===entry.lat&&lon===entry.lon&&r>=17));
  }else if(myeong&&!gate){
    const x=(entry.lon-origin.lon)*origin.kx,z=(origin.lat-entry.lat)*origin.kz;
    assert.ok(Math.hypot(x+(twins?6816.16:6771),z+(twins?6474.565:6542.89))<.02);
    assert.equal(world.landmarkDemY[id],twins?45.98:50.6);
    assert.equal(meta.ry,twins?-1.344:-1.73);
    assert.ok(entry.exclusionRadius>=10);
    assert.ok(read('data/landmark-tree-clear').circles.some(([lat,lon,r])=>lat===entry.lat&&lon===entry.lon&&r>=17));
  }else{
    const hall=gate?world.heroLandmarks.find(o=>o.id===id.replace('-hongsalmun','')):shrine;
    const dx=(entry.lon-hall.lon)*origin.kx,dz=(hall.lat-entry.lat)*origin.kz;
    if(gate)assert.equal(meta.ry,catalog.meta.find(o=>o.id===hall.id).ry);
    assert.ok(Math.abs(dx*cos(meta.ry)-dz*sin(meta.ry))<.03);
    assert.ok(Math.abs(dx*sin(meta.ry)+dz*cos(meta.ry)-(hong?66.887:gyeong?91.265:gate?59:-64))<.03);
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
  if(hong&&!gate){
    for(const v of [0,5.78,9.52]){
      assert.ok(solid(4.42,v)&&Number.isFinite(top(4.42,v)));
      assert.ok(!solid(-4.42,v)&&top(-4.42,v)===undefined);
    }
    assert.ok(Math.abs(top(4.42,0)+heightAt(x,z)-heightAt(point(4.42,0).x,point(4.42,0).z)-2.27)<.03);
    for(const v of [7.14,11.24]){
      const p=point(-3,v);
      assert.ok(!solid(-3,v)&&Math.abs(top(-3,v)+heightAt(x,z)-heightAt(p.x,p.z)-.041)<.03);
    }
    for(const side of [-1,1]){
      assert.ok(solid(side*8.43,5.56));
      for(const v of [8.4,12.8]){
        assert.ok(solid(side*8.2,v)&&solid(side*10.05,v));
        assert.ok(top(side*8.2,v)>top(side*10.05,v)+.48);
      }
    }
  }else if(gyeong&&!gate){
    assert.ok(solid(0,0)&&Math.abs(top(0,0)-(prince?3.42:2.91))<.02);
    for(const v of [6.68,10.48])assert.ok(solid(0,v)&&Number.isFinite(top(0,v)));
    const post=point(5.26*cos(Math.PI/12),5.26*sin(Math.PI/12));
    const cap=top(5.26*cos(Math.PI/12),5.26*sin(Math.PI/12));
    assert.equal(cap>heightAt(post.x,post.z)-heightAt(x,z)+1,!prince);
    for(const side of [-1,1]){
      const civil=prince?10.8:10;
      assert.ok(solid(side*5.03,civil)&&solid(side*6.88,civil));
      assert.ok(top(side*5.03,civil)>top(side*6.88,civil)+.6);
      for(const [u,v] of [[5.75,7.28],[5.03,14],[6.88,14]]){
        assert.equal(solid(side*u,v),!prince);
        assert.equal(Number.isFinite(top(side*u,v)),!prince);
      }
      assert.ok(!solid(side*2.1,11));
    }
  }else if(myeong&&!gate){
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
    if(hong){
      const p=point(4.32,-3.32),h=heightAt(p.x,p.z);
      assert.ok(Math.abs(lm.platformAt(p.x,p.z,h,1,true)-h-.087)<.001);
      assert.ok(Number.isFinite(top(4.32,-3.32))&&top(5.53,-2.12)===undefined);
    }
    const shift=hong?7.887:gyeong?32.265:0;
    if(hong||myeong||gyeong){
      const u=gyeong?13.71:13.36;
      const p=point(u,-54.6-shift),h=heightAt(p.x,p.z);
      assert.ok(Math.abs(lm.platformAt(p.x,p.z,h,1.2,true)-h-.084)<.002);
      assert.ok(Math.abs(heightAt(x,z)+top(u,-54.6-shift)-h-.084)<.03);
    }else assert.ok(top(14.84,-53.1)>4);
    // Check both courses and both legs of the return against the actual stones.
    for(const [u,base] of [[-.36,-39.1],[.615,-42.8],[7.36,-42.8],[14.78,-43.87],[14.78,-54.51]]){
      const v=base-shift,p=point(u,v),y=lm.platformAt(p.x,p.z,heightAt(p.x,p.z),1.2,true);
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
  const tiles=['-7_-7','-7_-8','-8_-8','-8_-7'].map(i=>decodeTerrainTile(readFileSync('public/chunks/height_'+i+'.bin'),1));
  const heightAt=(x,z)=>{
    const t=tiles[x< -7000?(z< -7000?2:3):z< -7000?1:0];
    return sampleTri(t.heights,t.n,t.n,t.x0,t.z0,t.cell,x,z,t.cover);
  };
  const restore=localLandmarkFiles();
  try{
    globalThis.fetch=async()=>Response.json({...catalog,meta:catalog.meta.filter(m=>m.id.startsWith('goyang-hongneung-')||m.id.startsWith(shrine.id+'-')||m.id.startsWith('goyang-myeongneung-')||m.id.startsWith('goyang-gyeongneung-'))});
    const {createLandmarkManager}=await import('../src/landmarks/index.js');
    const coll=new ChunkCollider();
    const lm=createLandmarkManager({scene:new Scene(),origin,heightAt,coll});
    return {lm,coll,heightAt};
  }finally{restore();}
}
