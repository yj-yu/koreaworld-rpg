// node tests/pc-site-lamps.mjs --sanitize
// Add --pack <Unreal/Visits> or repeated --region <file.kwr> for a source comparison.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {parseArgs} from 'node:util';
import {fileURLToPath} from 'node:url';
import {Document} from '@gltf-transform/core';
import {BoxGeometry,Ray,Vector3} from 'three';
import {run as runSteps} from '../src/street-props.js';
import {make as seaWalls} from '../public/props/sea-walls.js';
import {make as promenade} from '../public/props/promenades.js';
import {encodeMesh} from '../tools/pc/ue-mesh.mjs';
import {solidSite} from '../tools/pc/world/site-geometry.mjs';
import {siteFinish} from '../tools/pc/world/site-surfaces.mjs';
import {laneLampTag} from '../tools/pc/world/lane-lamps.mjs';

const {values:{sanitize,pack,region=[]}}=parseArgs({options:{
  sanitize:{type:'boolean'},pack:{type:'string'},region:{type:'string',multiple:true}
}});
const temp=mkdtempSync(join(tmpdir(),'koop-site-lamps-')),reader=join(temp,'check');
const source=p=>fileURLToPath(new URL(p,import.meta.url));
const word=x=>{const b=Buffer.alloc(4);b.writeUInt32LE(x);return b;};
const positions=values=>Buffer.from(new Float32Array(values).buffer);
const indices=values=>Buffer.from(new Uint32Array(values).buffer);
const mesh=(pts,idx)=>Buffer.concat([Buffer.from('KWM1'),word(pts.length/14),word(idx.length),word(14),
  positions(pts),indices(idx)]);
const packet=parts=>Buffer.concat([Buffer.from('KWR1'),word(0),word(0),word(parts.length),
  ...parts.flatMap(([k,m])=>[word(k),word(m.length),m])]);

function read(path,tile,repeats=1) {
  const lines=execFileSync(reader,[path,...tile,repeats].map(String)).toString().trim().split('\n');
  const [us,selectUs,active,count]=lines.shift().split(' ').map(Number);
  assert.equal(lines.length,count);
  assert.ok(active<=36 && active<=count);
  const lamps=lines.map(line=>{
    const [n,e,y,type,gain,k,cd,radius,inner,outer]=line.split(' ').map(Number);
    assert.ok([n,e,y,type,gain,k,cd,radius,inner,outer].every(Number.isFinite));
    assert.ok(type>=4 && type<=13 && gain===1 && k<=1 && k>=.18);
    assert.ok(inner>=0 && outer>inner && outer<=65 && cd>0 && cd<100 && radius<=1200);
    return {n,e,y,type,gain,k,cd,radius,inner,outer};
  });
  return {us,selectUs,active,lamps};
}

// Fitted cube kit, including the original source pole below the head.
function lamp(type,x,z,yaw=0,h=0) {
  const items=[];
  const add=(d,y,s,tag=0)=>items.push({x:x+Math.sin(yaw)*d,z:z+Math.cos(yaw)*d,y:y+h,yaw,s,tag,col:[.82,.77,.6]});
  if(type==='park'){
    add(-.55,2.1,[.14,4.2,.14]);add(-.25,4.15,[.06,.06,.6]);add(0,4.05,[.36,.16,.36],8);
  } else if(type==='yard') {
    add(-1.15,3.25,[.16,6.5,.16]);add(-.55,6.45,[.08,.08,1.2]);add(0,6.37,[.42,.16,.28],9);
  } else if(type==='cap') {
    add(0,3,[.12,6,.12]);add(0,6.08,[.42,.16,.28],9);
  } else {
    add(0,2.8,[.14,5.6,.14]);add(0,5.7,[.5,.25,.5],1.4);
  }
  return items;
}
function model(rows) {
  const doc=new Document(),buffer=doc.createBuffer();
  const attr=(t,a)=>doc.createAccessor().setBuffer(buffer).setType(t).setArray(a);
  const solid=solidSite('lamps',rows,new BoxGeometry(),0,0,(_,it)=>
    [it.y-it.s[1]/2< -1?1:0,it.lh||it.fh?9:it.tag??0]);
  const {pos,norm,idx,col,uv,siteTags}=siteFinish(solid.part,Date.UTC(2026,8,12,5));
  const prim=doc.createPrimitive().setAttribute('POSITION',attr('VEC3',pos))
    .setAttribute('NORMAL',attr('VEC3',norm)).setAttribute('COLOR_0',attr('VEC3',col))
    .setAttribute('TEXCOORD_0',attr('VEC2',uv)).setAttribute('TEXCOORD_1',attr('VEC2',siteTags))
    .setIndices(attr('SCALAR',idx));
  return encodeMesh(doc.createNode(),prim);
}
function floor(slope=0,offset=0) {
  const pts=[],idx=[];
  for(let j=0;j<=100;j++)for(let i=0;i<=100;i++) {
    const e=i*1000+offset;
    const h=typeof slope==='function'?100*slope(e*.01,j*10):(e-50000)*slope;
    pts.push(-j*1000,e,h,0,0,1,0,0,0,0,1,1,1,1);
    if(i===100 || j===100) continue;
    const a=j*101+i,b=a+1,c=a+101,d=c+1;
    if((i+j)%2) idx.push(a,c,b,b,c,d);
    else idx.push(a,c,d,a,d,b);
  }
  return mesh(pts,idx);
}
function wall(gap,y=0) {
  const pts=[];
  for(const [z,t] of [[490,0],[510,0],[510,10],[490,10]])
    pts.push(-100*z,50000+gap,y+t*100,0,1,0,0,0,0,0,1,1,1,1);
  return mesh(pts,[0,1,2,0,2,3]);
}
function basic() {
  const path=join(temp,'scene.kwr'),base=floor(),unit=model(lamp('park',500,500));
  function run(mesh,terrain=base,extras=[]) {
    writeFileSync(path,packet([[7,mesh],...extras,...(terrain?[[0,terrain]]:[])]));
    return read(path,[0,0]).lamps;
  }
  const set=run(model([...lamp('yard',407,101,-1.34),...lamp('park',603,611,.45),
    ...lamp('cap',213,214,1.15),...lamp('plaza',888,500)]));
  assert.deepEqual(set.map(l=>l.type),[5,4,6]);
  // Source dimensions from public/props/{downtown,open}-lamps.js.
  // Two identical housings on paths and garden walks have different pools.
  for(const [name,id,h,w,arm] of [['town',9,4.5,.12,.6],['plaza',10,6.5,.16,1.2],
      ['path',11,4.2,.12,.8],['vil',12,3,.10,.50],['park',13,4.2,.12,.8]]) {
    const town=id===9,th=town?.07:.08;
    const rows=[[0,h/2,[w,h,w]],[arm/2,h-.05,[th,th,arm]],
      [arm,h-(town?.18:.2),town?[.34,.14,.26]:[.42,.16,.28]]].map(([d,y,s],i)=>
        ({x:500,y,z:500+d,yaw:0,s,col:[.8,.8,.8],tag:i===2?laneLampTag[name]:0}));
    const [lit]=run(model(rows));
    assert.equal(lit.type,id);
    assert.ok(Math.abs(lit.y-(h*100-(town?28:31)))<.01);
    assert.equal(run(model(rows),base,[[3,wall(90)]]).length,0);
    rows[2].tag=9;
    assert.equal(run(model(rows)).length,0);
    rows[2].tag=laneLampTag[name]+1/4096;
    assert.equal(run(model(rows)).length,0);
    rows[2].tag=laneLampTag[name];
    rows[1].s[2]+=.02;
    assert.equal(run(model(rows)).length,0);
  }
  for(const [j,src] of [[0,[407,101,626]],[1,[603,611,394]],[2,[213,214,597]]]) {
    const {n,e,y,k,cd,radius}=set[j];
    assert(Math.abs(e-src[0]*100)<.02 && Math.abs(n+src[1]*100)<.02 && Math.abs(y-src[2])<.02);
    assert.equal(k,1);
    const lux=cd*(100/y)**2*(1-(y/radius)**4)**2;
    assert(lux>1.35 && lux<1.8);
  }
  // Source poolAt permits only the first radius that meets all eight heights.
  for(const [slope,k] of [[0,1],[.065,.8],[.085,.6],[.11,.45],[.15,0]]) {
    const [v]=run(unit,floor(slope));
    assert(Math.abs((v?.k??0)-k)<.0001);
  }
  const edge=model(lamp('yard',998,550));
  assert.equal(run(edge).length,0);
  assert.equal(run(edge,base,[[0,floor(0,100000)]])[0].k,1);
  for(const kind of [3,4,5]) {
    assert.equal(run(unit,base,[[kind,wall(80)]]).length,0);
    const [near]=run(unit,base,[[kind,wall(365)]]);
    assert(near.k<.6 && near.radius*Math.sin(near.outer*Math.PI/180)<351);
    assert.equal(run(unit,base,[[kind,wall(80,500)]])[0].k,1);
    assert.equal(run(unit,base,[[kind,wall(80,-1100)]])[0].k,1);
  }
  assert.equal(run(unit,null).length,0);
  // sea-walls has the very same 9 glow on a 28 x 42 cm enclosure.
  const coast=lamp('yard',500,500);
  coast.at(-1).s=[.28,.16,.42];
  assert.equal(run(model(coast)).length,0);
  // The browser placement is 2.06 m above sea level, over a 0.55 m
  // terrain sample. Only the stone deck supports the light on this slope.
  const coastal={tx:0,tz:0,bAt:()=>[],rd:()=>false,H:(_,z)=>Math.min(2,Math.max(0,(z-200)*.2)),
    cover:(_,z)=>z<=200?3:0};
  const api=seaWalls({run:runSteps}),shore=api.place(coastal),heads=shore.filter(it=>it.lh);
  const coastFloor=floor(coastal.H),lamps=run(model(shore),coastFloor);
  assert(heads.length>10 && lamps.length===heads.length);
  for(const [i,v] of lamps.entries()) {
    const {x,y,z}=heads[i];
    assert.equal(v.type,7);
    assert.ok(Math.hypot(v.n+100*z,v.e-100*x,v.y-100*y+11)<.025);
    assert.ok(v.radius*Math.sin(v.outer*Math.PI/180)<191);
  }
  assert.equal(run(model(shore.filter(it=>it.y-it.s[1]/2> -1)),coastFloor).length,0);
  const deckNarrow=shore.map(it=>it.y-it.s[1]/2< -1?{...it,s:[1.5,it.s[1],it.s[2]]}:it);
  assert.equal(run(model(deckNarrow),coastFloor).length,0);
  assert.equal(api.place({...coastal,quays:[[0,201,500,201,120]]}).length,0);
  const pathSample={k:'lamp',x:500,z:500,tx:1,tz:0,nx:0,nz:1};
  const samples=new Map([['0,0',[pathSample,{...pathSample,k:'flood',x:480}]]]);
  const walk=promenade({run:runSteps}).place({...coastal,H:()=>0,samples});
  assert.equal(walk.filter(it=>it.fh).length,1);
  const pathLights=run(model(walk));
  assert.equal(pathLights.length,1);
  assert.equal(pathLights[0].type,8);
  assert(Math.abs(pathLights[0].n+50095)<.01 && pathLights[0].y===435);
  // At a steep kerb the head can be 1.15 m from the post. A 40 cm
  // discrepancy at the head is the last admissible height, on either side.
  for(const sign of [-1,1]) {
    assert.equal(run(model(lamp('yard',500,500,.5,.39*sign))).length,1);
    assert.equal(run(model(lamp('yard',500,500,.5,.41*sign))).length,0);
  }
  assert.equal(run(model(lamp('park',500,500,.2,1))).length,0);
  assert.equal(run(model(lamp('yard',500,500).slice(1))).length,0);
  for(const [i,column,x] of [[69,8,31],[56,9,7],[2,2,-2100],[53,0,17],[38,9,1]]) {
    const bad=Buffer.from(unit);
    bad.writeFloatLE(x,16+56*i+column*4);
    assert.equal(run(bad).length,0);
  }
  const bad=Buffer.from(unit);
  bad.writeUInt32LE(0,bad.length-4);
  assert.equal(run(bad).length,0);
  const stale=Buffer.from(base);
  stale.writeFloatLE(2,16+56*5100);
  assert.equal(run(unit,stale).length,0);
}

// Independent reference. Cast a ray through each actual triangulated cell
// before probing the 8 source directions. Measure the full horizontal
// extent of each cone against nearby wall edges in a separate spatial grid.
function reference(raw) {
  const grounds=[],lights=[],walls=new Map();
  const cell=v=>Math.floor(v/2000);
  const code=(x,z)=>x*1000+z;
  for(let p=16;p<raw.length;p+=8+raw.readUInt32LE(p+4)) {
    const kind=raw.readUInt32LE(p),n=raw.readUInt32LE(p+12),count=raw.readUInt32LE(p+16);
    if(![0,3,4,5,7].includes(kind)) continue;
    const pts=new Float32Array(raw.buffer,raw.byteOffset+p+24,14*n);
    const idx=new Uint32Array(raw.buffer,pts.byteOffset+pts.byteLength,count);
    const vec=i=>new Vector3().fromArray(pts,i*14);
    if(kind===0 && n===10201) grounds.push({n:pts[0],e:pts[1],idx,vec});
    if(kind===7 && n%24===0 && n*1.5===count) {
      let apron;
      for(let i=0;i<n;i+=24) {
        if(pts[i*14+8]===33 && Math.abs(vec(i+6).z+150)<.05) {
          const a=vec(i),b=vec(i+1),c=vec(i+5);
          apron={a,b,c,top:a.z};
        }
        const tag=pts[i*14+9];
        if(pts[i*14+8]!==32 || ![8,9,...Object.values(laneLampTag)].includes(tag)) continue;
        const a=vec(i),b=vec(i+1);
        const dims=[a.distanceTo(vec(i+5)),a.distanceTo(vec(i+2)),a.distanceTo(b)].map(Math.round).join();
        const type=tag>9?8+(tag-9)*1024:tag===8?4:dims==='28,16,42'?7:dims==='40,14,26'?8:dims==='42,16,28'?
          (Math.abs(vec(i-24).distanceTo(vec(i-22))-600)<.1?6:5):0;
        if(!type)continue;
        const {x:n,y:e,z:h}=a.clone().lerp(vec(i+6),.5);
        const yaw=tag===8?0:Math.atan2(a.y-b.y,b.x-a.x);
        lights.push({n,e,h,yaw,type,apron:type===7?apron:null});
      }
    }
    if(kind<3 || kind>5) continue;
    for(let i=0;i<count;i+=3){
      const a=vec(idx[i]),b=vec(idx[i+1]),c=vec(idx[i+2]);
      const lo=Math.min(a.z,b.z,c.z),hi=Math.max(a.z,b.z,c.z);
      if(hi-lo<30) continue;
      const face={a,b,c,lo,hi};
      const endX=cell(Math.max(a.x,b.x,c.x)),endZ=cell(Math.max(a.y,b.y,c.y));
      for(let x=cell(Math.min(a.x,b.x,c.x));x<=endX;x++)for(let z=cell(Math.min(a.y,b.y,c.y));z<=endZ;z++) {
        const k=code(x,z);
        if(!walls.has(k))walls.set(k,[]);
        walls.get(k).push(face);
      }
    }
  }
  const down=new Vector3(0,0,-1),hit=new Vector3();
  function ground(n,e) {
    const g=grounds.find(v=>n<=v.n && n>v.n-100000 && e>=v.e && e<v.e+100000);
    if(!g)return NaN;
    const offset=6*(100*Math.floor((g.n-n)/1000)+Math.floor((e-g.e)/1000));
    const ray=new Ray(new Vector3(n,e,500000),down);
    for(let j=offset;j<offset+6;j+=3)
      if(ray.intersectTriangle(...Array.from(g.idx.slice(j,j+3),g.vec),false,hit))return hit.z;
    return NaN;
  }
  const valid=[];
  for(const l of lights) {
    const {n,e,h,yaw,type,apron}=l,y=apron?.top??ground(n,e);
    assert.ok(Number.isFinite(y));
    if(Math.abs(h-y-({4:405,5:637,6:608,7:485,8:445,9:432,10:630,11:400,12:280,13:400})[type])>40)continue;
    let gap=Infinity,scale;
    if(type===7) {
      const {a,b,c}=apron;
      const delta=new Vector3(n,e,y).sub(a);
      const clearance=end=>{
        const axis=end.clone().sub(a),t=delta.dot(axis.normalize());
        return Math.min(t,end.distanceTo(a)-t);
      };
      const side=clearance(c),front=clearance(b);
      gap=Math.min(side,front);
      scale=[1,.75,.5].find(k=>side>=400*k && front>=300*k);
    } else scale=(type>=12?[1,.8,.6,.45,.3]:[1,.8,.6,.45]).find(k=>{
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4,path=type===8||type===11,rx=type===4?600:path?800:type===9?450:type>=12?1100:900;
        const rz=path?600:type>=12?900:rx;
        const u=Math.cos(a)*rx*k,v=Math.sin(a)*rz*k;
        if(!(Math.abs(ground(n+u*Math.sin(yaw)-v*Math.cos(yaw),e+u*Math.cos(yaw)+v*Math.sin(yaw))-y)<=35))
          return false;
      }
      return true;
    });
    if(!scale)continue;
    function edge(a,b) {
      const x=b.x-a.x,z=b.y-a.y;
      const t=Math.min(1,Math.max(0,(x*(n-a.x)+z*(e-a.y))/(x*x+z*z||1)));
      gap=Math.min(gap,Math.hypot(n-a.x-t*x,e-a.y-t*z));
    }
    for(let x=cell(n)-1;x<=cell(n)+1;x++)for(let z=cell(e)-1;z<=cell(e)+1;z++)
      for(const {a,b,c,lo,hi} of walls.get(code(x,z))??[]) {
        if(lo>h-(type===8||type===9?0:1) || hi<y+30) continue;
        edge(a,b);edge(b,c);edge(c,a);
      }
    const radius=({4:760,5:1200,6:1150,7:660,8:830,9:665,10:1180,11:825,12:810,13:950})[type];
    const outer=type===7?39:type===9?56:type===8 || type>=11?65:63;
    const k=Math.min(scale,Math.asin(Math.min(1,(gap-15)/radius))*180/Math.PI/outer);
    if(gap>=105 && k>=.18)valid.push({...l,k,gap});
  }
  return {valid,candidates:lights.length};
}
function audit() {
  const places=pack?JSON.parse(readFileSync(join(pack,'Index.json'))).places:[];
  for(const path of region) {
    const name=/(-?\d+)_(-?\d+)\.kwr$/.exec(path);
    assert(name,'expected a KWR tile coordinate');
    places.push({path,key:name[0],tile:name.slice(1).map(Number)});
  }
  let heads=0,available=0,max=0,select=0;
  for(const entry of places) {
    const path=entry.path??join(pack,'Regions',entry.tile.join('_')+'.kwr'),raw=readFileSync(path);
    if(!entry.path) assert.equal(createHash('sha256').update(raw).digest('hex'),entry.geometry);
    const {valid,candidates}=reference(raw),{us,selectUs,active,lamps}=read(path,entry.tile,sanitize?1:5);
    assert.equal(lamps.length,valid.length,entry.key);
    for(const [i,l] of lamps.entries()) {
      const v=valid[i];
      assert(Math.hypot(l.n-v.n,l.e-v.e,l.y-v.h+(v.type===8||v.type===9?10:11))<.04 && l.type===v.type,entry.key+' location '+i);
      assert(Math.abs(l.k-v.k)<.0002,entry.key+' beam '+i);
      assert(l.radius*Math.sin(l.outer*Math.PI/180)<v.gap-14.9,entry.key+' wall '+i);
    }
    heads+=lamps.length;available+=candidates;
    max=Math.max(max,us);select=Math.max(select,selectUs);
    console.log(entry.key,lamps.length,'of',candidates,'heads,',active,'near first source,',
      (us*.001).toFixed(3),'ms read,',selectUs.toFixed(2),'us selection');
  }
  assert(available>=heads && (!pack || heads>0));
  console.log(places.length,'tiles,',heads,'of',available,'heads, peak',(max*.001).toFixed(3),'ms,',select.toFixed(2),'us');
}

try {
  execFileSync(process.env.CXX||'c++',['-std=c++17','-O2','-Wall','-Wextra','-Wshadow','-Werror',
    '-I',source('../apps/unreal/Source/KOOPWorld/Public'),
    ...sanitize?['-fsanitize=address,undefined','-fno-omit-frame-pointer','-fno-sanitize-recover=all']:[],
    source('pc-site-lamps.cpp'),'-o',reader]);
  execFileSync(reader);
  basic();
  if(pack || region.length)audit();
  console.log('[PASS] fitted park, yard, lane and open lamps, slope, wall, light budget and retirement');
} finally {
  rmSync(temp,{recursive:true,force:true});
}
