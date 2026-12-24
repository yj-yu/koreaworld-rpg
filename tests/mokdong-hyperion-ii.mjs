// Three addresses in one draw must keep three independent entrances, even
// on the east side where every lift reports 40 floors.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {Raycaster,Scene,Vector3} from 'three';
import '../scripts/lib/world-static.mjs';
import {localLandmarkFiles} from './helpers/landmark-meshes.mjs';
import {clearDoors} from './helpers/clear-doors.mjs';
import {decodeChunk,decodeHLOD,decodeTerrainOverview,ROOF_PALETTE} from '../src/chunk-format.js';
import {ChunkCollider,pointInPoly} from '../src/streamer.js';
import {loadWorkerData} from '../src/worker-init-data.js';
import {planChunkSigns} from '../src/signs.js';
import {heightAt} from '../scripts/bake-props.mjs';
import {intersects} from '../scripts/lib/rail-obstacles.mjs';
import {roofStop} from '../public/interact/city-interact.js';

const sites=[
  // number, lot, pin, floors, height over local ground, door normal, roof stop
  [201,128,-9550,4745,36,123,-.23839,.97117,-9538.471,4749.208],
  [203,107,-9535,4676,32,109.7,.34424,.93888,-9532.907,4682.687],
  [205,106,-9516,4616,31,113.9,-.18807,.98216,-9510.455,4618.013],
  [202,345,-9470,4759,40,134.6,.34243,.93954,-9469.037,4763.811],
  [204,343,-9458,4691,40,134.6,.35114,.93632,-9456.608,4696.112],
  [206,342,-9448,4630,40,144.5,-.16652,.98604,-9448.632,4630.071],
].map(([number,index,x,z,floors,h,dx,dz,u,v])=>({
  number,index,x,z,floors,h,dir:new Vector3(dx,0,dz).normalize(),
  roof:new Vector3(u,heightAt(x,z)+h,v),name:'목동 현대 하이페리온2 '+number+'동',
  tile:number%2?'-20_9':'-19_9',id:'mokdong-hyperion-ii-'+(number%2?'west':'east'),
}));
const entrances={
  201:[-9551.506,4735.332],202:[-9474.903,4746.51],
  203:[-9538.957,4666.912],204:[-9462.674,4678.919],
  205:[-9517.381,4598.204],206:[-9431.485,4613.995],
};
const read=f=>readFileSync('public/'+f);
const raw=f=>Uint8Array.from(read('chunks/'+f+'.bin')).buffer;
const map=JSON.parse(read('chunks/manifest.json'));
const catalog=JSON.parse(read('data/landmarks-meta.json'));
const meta=catalog.meta.filter(m=>sites.some(e=>e.id===m.id));
const close=(a,b,d=.005)=>assert.ok(Math.abs(a-b)<d,a+' vs '+b);
const coll=new ChunkCollider();
let neighbour;
assert.equal(meta.length,2);

async function street(){
  const fetch=globalThis.fetch,self=globalThis.self,sky=decodeHLOD(raw('hlod'));
  const en=JSON.parse(read('i18n/en.json'));
  try{
    globalThis.fetch=async p=>p.endsWith('.json')?Response.json(JSON.parse(read(p))):new Response(null,{status:404});
    const {tables,bldgColors}=await loadWorkerData(p=>p);
    let chunk;
    globalThis.self={postMessage:m=>{chunk=m;}};
    await import('../src/chunk-worker.js');
    const send=data=>globalThis.self.onmessage({data});
    await send({type:'init',tables,bldgColors,roofPalette:ROOF_PALETTE,overview:decodeTerrainOverview(raw('terrain_overview'))});
    for(const tile of ['-20_9','-19_9']){
      const key=tile.replace('_',','),buffer=raw('c_'+tile);
      const {buildings}=decodeChunk(buffer);
      await send({type:'build',lod:'near',key,buffer,demBuf:raw('height_-10_4'),roofParts:map.roofParts[key]});
      assert.equal(chunk.type,'built',chunk.message);
      if(tile==='-19_9'){
        const p=buildings[344].pts;
        const joint=buildings[343].pts;
        assert.equal(p[22],joint[30]);
        assert.equal(p[23],joint[31]);
        const parts=chunk.coll.filter(c=>c.pts[0]===p[0]&&c.pts[1]===p[1]);
        assert.ok(parts.length);
        const xs=p.filter((_,j)=>j%2===0),zs=p.filter((_,j)=>j%2===1);
        neighbour={p,x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs),
          top:Math.max(...parts.map(c=>c.top))};
      }
      coll.setChunk(key,chunk.coll);
      coll.setRoad(key,chunk.road,chunk.roadSegs,chunk.roadCells);
      const rows=JSON.parse(read('chunks/s_'+tile+'.json'));
      const slots=planChunkSigns(rows,{blds:chunk.coll,shop:chunk.shop,pip:pointInPoly,heightAt});
      // The real shop list stores steps from -1. Fitted lobbies must
      // leave that list while keeping their own street signs.
      let lot=-1;
      const automatic=new Set(tables[21][key].filter(d=>d>0).map(d=>lot+=d));
      const doors=[],pins=[];
      for(const site of sites.filter(s=>s.tile===tile)){
        const {index,name,x,z,h,number}=site,b=buildings[index];
        assert.ok(!automatic.has(index),name+' still in real-shops');
        assert.equal(b.h,6.5);
        assert.equal(b.hEst,1);
        const mean=axis=>b.pts.reduce((sum,v,i)=>sum+(i%2===axis?v:0),0)*2/b.pts.length;
        const a=mean(0),c=mean(1);
        const boxes=sky.filter(t=>Math.hypot(t.cx-a,t.cz-c)<.01);
        assert.equal(boxes.length,1);
        close(boxes[0].h,6.5);
        const records=map.namedBuildings.filter(p=>p[3]===name);
        assert.equal(records.length,1);
        const [pin]=records,[,,,,X,Z]=pin;
        assert.deepEqual(pin.slice(0,3),[x,z,Math.round(h)]);
        assert.equal(en[name],'Mokdong Hyperion II '+number);
        assert.ok(pointInPoly(x,z,b.pts)&&!pointInPoly(X,Z,b.pts));
        assert.deepEqual([X,Z],entrances[number],name+' moved entrance');
        site.porch=new Vector3(X,heightAt(X,Z),Z);
        const found=chunk.coll.filter(d=>d.fittedRoof&&d.porch?.[0]===X&&d.porch[1]===Z);
        assert.equal(found.length,1);
        const [door]=found;
        if(number>=205){
          const labels=slots.filter(([f])=>f[11]===door).map(s=>s[8]);
          const expected=number===205?['파스쿠찌','엘스퀘어 피트니스']:['크리스피크림도넛','목동 엘스퀘어'];
          for(const label of expected)assert.ok(labels.includes(label),name+' missing '+label);
        }
        for(const [f,t,hw,,,,,,label] of slots){
          if(f[11]!==door)continue;
          const d=Math.min(t+hw,Math.max(t-hw,(X-f[0])*f[8]+(Z-f[1])*f[9]));
          assert.ok(Math.hypot(f[0]+f[8]*d-X,f[1]+f[9]*d-Z)>=door.porch[2]-.01,label+' crosses '+name);
        }
        doors.push(door);
        pins.push(pin);
      }
      clearDoors(key,chunk,doors,pins,true);
    }
  }finally{
    globalThis.fetch=fetch;
    if(self===undefined)delete globalThis.self;
    else globalThis.self=self;
  }
}

// 204 and the lower building to its southeast share a vertex. Probe the
// final triangles, including the detail sills below the adjoining roof.
function checkJoint({geometry:g,matrixWorld}){
  const p=g.attributes.position;
  const points=Array.from({length:p.count},(_,i)=>new Vector3().fromBufferAttribute(p,i).applyMatrix4(matrixWorld));
  const idx=g.index.array;
  for(let i=0;i<idx.length;i+=3){
    const tri=[points[idx[i]],points[idx[i+1]],points[idx[i+2]]];
    if(tri.every(q=>q.y>neighbour.top))continue;
    for(let j=0;j<3;j++)
      assert.ok(!intersects(tri[j],tri[(j+1)%3],neighbour,.005),'204 finish reaches parcel 344');
  }
}

function checkSite({name,number,porch,dir,roof,floors},mesh,report){
  const side=new Vector3(-dir.z,0,dir.x),down=new Vector3(0,-1,0);
  const across=d=>porch.clone().addScaledVector(side,d);
  function stop(x,z,y){
    const ride=roofStop(coll,x,z,y);
    if(!ride)return false;
    assert.equal(ride.n,floors,name);
    close(ride.x,roof.x);
    close(ride.z,roof.z);
    close(ride.top,roof.y);
    return true;
  }
  assert.ok(stop(porch.x,porch.z,porch.y));
  close(coll.roofAt(roof.x,roof.z,Infinity),roof.y);
  if(!mesh)return;
  const ray=(p,d)=>{
    const [hit]=new Raycaster(p,d).intersectObject(mesh);
    assert.ok(hit,name+' open surface '+p.toArray());
    return hit.point;
  };
  // Compare both ends and the centre of each threshold with the terrain
  // and the streamed paving. The cap stands 57 mm above the sloped skirt.
  const steps=[];
  for(const sign of [-1,1])for(const t of [.095,.54,.985,1.175,1.62,2.065]){
    const p=across(t*sign).addScaledVector(dir,2.065);
    const g=heightAt(p.x,p.z);
    const base=Math.max(g,coll.roadAt(p.x,p.z,g+.5,g));
    const gap=ray(p.clone().setY(g+.24),down).y-base;
    steps.push(Math.round(gap*1000));
    close(gap,.057,.008);
  }
  if(report)console.log(number,'sill above grade in mm',Math.min(...steps),Math.max(...steps));
  // The flush apron follows the local DEM across cell boundaries. It
  // ends before the oblique road at 202 and outside all six thresholds.
  const apron=[],end=number===202?1.43:3.39;
  for(const offset of [-2.093,-1.83,-1.16,-.55,0,.55,1.16,1.83,2.093]){
    for(let j=0;j<=6;j++){
      const d=.47+(end-.51)*j/6;
      const p=across(offset).addScaledVector(dir,2.49-d);
      const g=heightAt(p.x,p.z);
      assert.equal(coll.kindAt(p.x,p.z),0,name+' paving crosses a road or sidewalk');
      const gap=ray(p.clone().setY(g+.18),down).y-g;
      // The packed row uses 210 position units per metre. Apply the
      // same final-buffer tolerance as the adjacent metal threshold.
      close(gap,.019,.008);
      apron.push(Math.round(gap*1000));
      if(d>.78)assert.ok(!coll.push(p,.34,g+.4),name+' paving blocks approach');
    }
  }
  if(report)console.log(number,'apron above grade in mm',Math.min(...apron),Math.max(...apron));
  for(const offset of [-1.5,-.49,.49,1.5]){
    const p=across(offset);
    close(ray(p.clone().setY(p.y+5.07),down).y,porch.y+4.27,.01);
    const pane=ray(p.clone().setY(p.y+1.55),dir);
    close(pane.distanceTo(p.clone().setY(pane.y)),2.1,.01);
    const actor=pane.clone().addScaledVector(dir,-.05);
    assert.ok(coll.push(actor,.35,actor.y));
    close(actor.distanceTo(pane),.36,.02);
    assert.ok(actor.clone().sub(pane).dot(dir)<0);
    for(let i=-12;i<=6;i++){
      const q=p.clone().addScaledVector(dir,i/4);
      const ground=heightAt(q.x,q.z);
      assert.ok(!coll.push(q,.34,ground+.4),name+' approach');
      if(i< -2)continue;
      // The same probes as liftNear, including at a returned player's feet.
      let count=0;
      for(let j=0;j<8;j++){
        const t=j*Math.PI/4;
        if(stop(q.x+1.6*Math.sin(t),q.z+1.6*Math.cos(t),ground))count++;
      }
      assert.ok(count,name+' missing lift');
      assert.ok(Math.hypot(roof.x-q.x,roof.z-q.z)<70,name+' cannot return');
      assert.ok(!coll.push(q,.35,ground),name+' blocked return');
    }
  }
  // The fixed panes and the dark street piers are set farther back
  // than the paired stone columns of the apartment entrances.
  const depth=(s,y)=>{
    const p=across(s).setY(porch.y+y);
    return p.distanceTo(ray(p,dir));
  };
  for(const sign of [-1,1]){
    close(depth(.58*sign,3.1),2.16,.01);
    close(depth(2.68*sign,1.47),number>=205?2.28:1.78,.012);
    close(depth(3.45*sign,1.47),number>=205?1.9:1.78,.012);
  }
  close(ray(roof.clone().setY(roof.y+5),down).y,roof.y,.04);
  if(number>=205){
    // Probe between the posts. The eight main ribs remain on the lower
    // tier, and the additional eight are only visible at close range.
    const full=mesh.geometry.drawRange.count>mesh.userData.standardCount;
    const up=new Vector3(0,1,0);
    for(let i=0;i<16;i++){
      const a=Math.PI/18+i*Math.PI/8;
      const p=roof.clone().add(new Vector3(10.55*Math.cos(a),-2,10.55*Math.sin(a)));
      close(roof.y-ray(p,up).y,full||i%2===0?1.03:.48,.012);
    }
  }
  for(let j=0;j<12;j++){
    const r=number>=205?10.76:4,a=j*Math.PI/6;
    const p=roof.clone().add(new Vector3(r*Math.cos(a),0,r*Math.sin(a)));
    close(ray(p.clone().setY(p.y+5),down).y,roof.y,.04);
    close(coll.roofAt(p.x,p.z,Infinity),roof.y);
    assert.ok(!coll.push(p,.27,p.y+.05));
    assert.ok(coll.push(p,.27,p.y-.08));
    if(number>=205){
      const x=roof.x+12.1*Math.cos(a),z=roof.z+12.1*Math.sin(a);
      assert.ok(coll.roofAt(x,z,Infinity)<roof.y-.5,name+' round rim');
    }
  }
}

// One tall wing can hide a gap in a shorter wing when their blocks are
// checked as one skyline. Follow the vertical line under each landing.
function checkSkyline(e,{roof,name}){
  const spans=[];
  for(const [,x,y,z,w,h,d,angle] of catalog.farShapes[e.id]){
    const dx=roof.x-e.x-x,dz=roof.z-e.z-z;
    const c=Math.cos(angle),s=Math.sin(angle);
    if(Math.abs(dx*c-dz*s)<=w/2&&Math.abs(dx*s+dz*c)<=d/2)spans.push([y,y+h]);
  }
  let top=0;
  for(const [base,end] of spans.sort((a,b)=>a[0]-b[0])){
    assert.ok(base<=top+.01,name+' gap below landing from '+top+' to '+base);
    top=Math.max(top,end);
  }
  close(e.y+top,roof.y,.015);
}

await street();
const restore=localLandmarkFiles(),local=globalThis.fetch;
globalThis.fetch=async f=>(f.url??f)==='data/landmarks-meta.json'?Response.json({...catalog,meta}):local(f);
let lm,quality=1,total=0;
try{
  const {createLandmarkManager}=await import('../src/landmarks/index.js');
  lm=createLandmarkManager({scene:new Scene(),coll,heightAt,hasTerrainAt:()=>true,origin:map.origin,
    nearScale:()=>quality,mergeParts:()=>true});
  for(const {id} of meta){
    const e=lm.get(id),row=sites.filter(s=>s.id===id);
    assert.ok(e.farMesh);
    assert.equal(catalog.skyline.walls[id].length,catalog.farShapes[id].length);
    close(e.y,heightAt(e.x,e.z));
    for(const site of row){
      checkSite(site);
      checkSkyline(e,site);
    }
    await lm.ensureNear(e);
    lm.update(e);
    e.nearGroup.updateMatrixWorld(true);
    const meshes=[];
    e.nearGroup.traverse(o=>{if(o.isMesh)meshes.push(o);});
    assert.equal(meshes.length,1);
    const [mesh]=meshes,{geometry,material,userData}=mesh;
    if(id.endsWith('-east'))checkJoint(mesh);
    const bytes=read(e.glb);
    assert.ok(bytes.length<440*1024&&gzipSync(bytes).length<194*1024);
    const standard=userData.standardCount/3,full=geometry.index.count/3;
    assert.ok(standard>0&&standard<full&&full<11000);
    total+=full;
    assert.ok(geometry.attributes.uv1&&material.emissiveMap);
    const day=material.emissiveIntensity;
    lm.setTod({id:'night'});
    assert.ok(material.emissiveIntensity>day);
    lm.setTod({id:'noon'});
    close(material.emissiveIntensity,day);
    for(const [scale,d,count] of [[1,419,full],[1,421,standard],[1,1300,0],[.6,751,0],[.6,2,standard],[1,2,full]]){
      quality=scale;
      lm.update({x:e.x+d,z:e.z});
      assert.equal(e.nearGroup.visible,!!count);
      assert.equal(e.farMesh.visible,!count);
      assert.ok(e.nearLoaded);
      if(count)assert.equal(Math.min(geometry.drawRange.count,geometry.index.count)/3,count);
      for(const site of row)checkSite(site,count?mesh:null,d===419);
    }
    console.log(id,'triangles in one draw',standard,full);
  }
  assert.ok(total<20000);
}finally{
  lm?.dispose();
  restore();
}
