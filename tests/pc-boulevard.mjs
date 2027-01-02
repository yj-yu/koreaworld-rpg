// --country exercises the original near worker and 17 inspection sites.
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {NodeIO,getBounds} from '@gltf-transform/core';
import {ChunkCollider,decodeSurfaceTile,sampleTri} from '../src/streamer.js';
import {createPropBlocker} from '../src/props/streetlights.js';
import {CANOPY_R,GRATE_HALF,hash,placeSidewalkProps} from '../src/props/sidewalk-props-placement.js';
import {encodeTerrainTile} from '../src/chunk-format.js';
import {hash as roadSeed} from '../src/street-props.js';
import {parseStreetTrees} from '../src/street-trees.js';
import {make} from '../public/props/regional-trees.js';
import {createSurvey} from '../public/props/regional-trees/around.js';
import {PALMS} from '../public/nature/jeju-places.js';
import {boulevard,regionalBoulevard} from '../tools/pc/world/boulevard.mjs';
import {regionalTrees} from '../tools/pc/world/regional-trees.mjs';
import {tileCanopy} from '../tools/pc/world/canopy.mjs';
import {manifest} from '../tools/pc/world/terrain.mjs';
const source=make({hash:roadSeed});
const species=['models/tree-ginkgo','models/tree-zelkova','models/tree-pine','models/tree-zelkova','models/tree-zelkova'];
const radii=[.38,.56,.51,.56,.56];

const almost=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`);
const root=new URL('../public/',import.meta.url);
const streetSurvey=()=>createSurvey({read:async file=>{
  const data=readFileSync(new URL('data/regional-street-trees/'+file,root));
  return file.endsWith('.json')?JSON.parse(data):Uint8Array.from(data).buffer;
}});
const plate=await new NodeIO().readBinary(readFileSync(new URL('models/seoul-tree-grate.glb',root)));
const {min,max}=getBounds(plate.getRoot().listScenes()[0]);
almost(max[0],.72);
almost(min[2],-.72);
almost(max[1],.042);
assert.ok(min[1]<0);

// A 90 metre avenue with only one rendered walk. The source also estimates
// the far side. A thin gap at x=13.3 misses the nine discrete foot probes.
function street({gap=false,under=false,bike=false,grade=0,pad=0,paint=1}={}) {
  const coll=new ChunkCollider();
  const points=[[10,10],[100,10]];
  const roads=[{c:2,w:10,pts:points,sidewalkRuns:[points],sidewalkSide:1}];
  const pos=[],idx=[],detail=[],uv=[];
  function surface(a,b,z0,z1,y,tag) {
    const k=detail.length;
    for (const [x,z] of [[a,z0],[a,z1],[b,z0],[b,z1]]) {
      pos.push(x,y+(z-z0)*grade,z);
      uv.push(z-z0+pad,x);
      detail.push(tag);
    }
    idx.push(k,k+2,k+1,k+1,k+2,k+3);
  }
  surface(10,100,5,under?17:15,0.295,240);
  if (gap) {
    surface(10,13.27,15,18,.445,paint);
    surface(13.32,100,15,18,.445,paint);
  } else surface(10,100,15,18,.445,paint);
  coll.setRoad('0,0',{pos:Float32Array.from(pos),idx:Uint32Array.from(idx),norm:Float32Array.from(pos,(_,i)=>+(i%3===1)),
    detail:Float32Array.from(detail),uv:Float32Array.from(uv),tracks:bike?[12,16.2,14,16.2,.5]:null},roads);
  return {tx:0,tz:0,roads,coll,coverAt:()=>0,heightAt:()=>0,inside:(x,z)=>x>=0&&z>=0&&x<1000&&z<1000,
    blocked:()=>false,trees:[],avoid:[]};
}
const flat=street(),expected=placeSidewalkProps({...flat,cx:500,cz:500,R:720,isBlocked:flat.blocked});
const plain=boulevard(flat);
const actual=expected.trees.filter(p=>p.z>10);
assert.ok(actual.length>5 && actual.length<expected.trees.length);
assert.equal(plain.trees.length,actual.length);
assert.equal(plain.trees.length,plain.grates.length);
for (const [i,p] of actual.entries()) {
  const t=plain.trees[i],g=plain.grates[i];
  assert.equal(t.asset,'models/tree-ginkgo');
  assert.equal(g.asset,'models/seoul-tree-grate');
  almost(t.location[0],-100*p.z);
  almost(t.location[1],100*p.x);
  almost(t.location[2]/100,.445);
  almost(t.yaw,-p.yaw*180/Math.PI);
  almost(t.scale[2],p.h);
  almost(t.scale[0]*.38,CANOPY_R);
  almost(g.scale[0]*max[0],GRATE_HALF);
  almost(g.scale[1]*max[2],GRATE_HALF);
  almost(g.location[2]/100+max[1],.445+.023);
  assert.deepEqual(t.location.slice(0,2),g.location.slice(0,2));
  assert.equal(t.yaw,g.yaw);
}
for (const args of [{under:true},{paint:2},{grade:.08},{pad:1}]) assert.deepEqual(boulevard(street(args)),{trees:[],grates:[]});
for (const args of [{gap:true},{bike:true}]) {
  const list=boulevard(street(args));
  for (const kind of ['trees','grates']) {
    assert.equal(list[kind].length,plain[kind].length-1);
    for (const [i,t] of list[kind].entries()) {
      const e=plain[kind][i+1];
      for (const [j,v] of t.location.entries()) almost(v,e.location[j]);
      assert.deepEqual(t.scale,e.scale);
      assert.equal(t.yaw,e.yaw);
    }
  }
}
const avoid=[{x:13,z:16.2,r:5.5},{x:31,z:16.2,r:.6},{x:49,z:16.2,r:1.1}];
const trees=[{asset:'models/tree-zelkova',location:[-1620,6700,0],scale:[8,8,10]}];
const initial=structuredClone({trees,avoid});
const selected=boulevard({...flat,trees,avoid,blocked:(x,z)=>x>74 && x<79,coverAt:x=>x>91?3:0});
assert.ok(selected.trees.length>0 && selected.trees.length<plain.trees.length);
for (const {location:[n,e]} of selected.trees) {
  for (const {x,z,r} of [...avoid,{x:67,z:16.2,r:8*.56}]) assert.ok(Math.hypot(x-e/100,z+n/100)>r+CANOPY_R);
  assert.ok(e<9100 && (e<7400 || e>7900));
}
assert.deepEqual({trees,avoid},initial);
assert.deepEqual(boulevard(flat),plain);
console.log('[PASS] Source heights, one-sided walks, grade, tiny gaps, lane, cycle tracks, tactile strip, obstacles and return');

async function regional() {
  const args={...street(),manifest:{chunks:{}}};
  const loaded=new Set();
  let sea=0,water=0;
  const korea={regions:[{sido:'경기',x:0,z:0}],macroCoverAt:()=>sea};
  args.region={korea,ground:async(tx,tz)=>{
    const key=tx+','+tz;
    assert(!loaded.has(key),'duplicate fine tile');
    loaded.add(key);
    return encodeTerrainTile({tx,tz,heights:new Float32Array(105*105),
      cover:new Uint8Array(105*105).fill(water)});
  }};
  args.coverAt=(x,z)=>{assert(args.inside(x,z));return 0;};
  const saved=structuredClone(actual);
  args.coll.byChunk.set('0,0',new Array(25));
  assert.deepEqual(await regionalTrees(actual,args),[]);
  args.coll.byChunk.get('0,0').push({});
  const baseline=await regionalTrees(actual,args);
  assert.equal(baseline.length,actual.length);
  assert(baseline.every(t=>t.k===1));
  assert.equal(loaded.size,0);
  korea.onPlazas=()=>true;
  assert.deepEqual(await regionalTrees(actual,args),[]);
  korea.onPlazas=()=>false;
  sea=3;
  assert.deepEqual(await regionalTrees(actual,args),baseline);
  assert(loaded.size>0);
  loaded.clear();water=3;
  const coastal=await regionalTrees(actual,args);
  const ref=source.speciesOf(args.roads[0],{...korea,coverAt:(x,z)=>args.inside(x,z)?0:3});
  assert.equal(ref.coast,true);
  assert.equal(ref.k,2);
  assert.equal(coastal.length,baseline.length);
  for(const [i,p] of coastal.entries()) {
    assert.equal(p.k,ref.k);
    almost(p.h,baseline[i].h-1.3);
    assert.equal(p.x,baseline[i].x);assert.equal(p.z,baseline[i].z);
  }
  sea=0;
  assert.deepEqual(await regionalTrees(actual,args),baseline);
  assert.deepEqual(actual,saved);
  for(const [x,z] of PALMS) {
    const key=Math.floor(x/500)+','+Math.floor(z/500);
    args.coll.byChunk.set(key,new Array(26));
    assert.deepEqual(await regionalTrees([{x,z,c:2}],{...args,inside:()=>true,coverAt:()=>0,
      tx:Math.floor(x/1000),tz:Math.floor(z/1000)}),[]);
  }
  const grid=parseStreetTrees(Uint8Array.from(readFileSync(new URL('data/seoul-street-trees.bin',root))).buffer);
  const tested=new Set();
  for(const key of Object.keys(manifest.chunks)) {
    if(tested.size===6) break;
    const [a,b]=key.split(',').map(Number);
    for(let x=a*500;x<(a+1)*500;x+=50) for(let z=b*500;z<(b+1)*500;z+=50) {
      const rc=grid.at(x,z);
      if(tested.has(rc)) continue;
      tested.add(rc);
      const tagged=await regionalTrees([{x,z,c:2}],{...args,manifest,inside:()=>true,coverAt:()=>0,
        tx:Math.floor(x/1000),tz:Math.floor(z/1000)});
      if(!rc) assert.deepEqual(tagged,[]);
      else {
        assert.equal(tagged.length,1);assert.equal(tagged[0].k,rc-1);
        almost(tagged[0].h,[0,8.8,8.8,7.5,10.5,5.8][rc]+2.2*hash(x,z));
      }
    }
  }
  assert.equal(tested.size,6);
  // Six surveyed squares in the Daegu area. Check a measured bare street
  // even in a dense block, and the very same species in soil and on paving.
  const survey=streetSurvey(),codes=new Set();
  try {
    for(const [x,z] of [[134862,185387],[137662,181512],[135112,185362],
      [136137,185412],[137162,187712],[134887,185412]]) {
      survey.follow(x,z);
      await new Promise(resolve=>setImmediate(resolve));
      const code=survey.at(x,z),tx=Math.floor(x/1000),tz=Math.floor(z/1000);
      codes.add(code);
      const key=Math.floor(x/500)+','+Math.floor(z/500);
      for(const urban of [false,true]) {
        args.coll.byChunk.set(key,new Array(urban?26:0));
        const tagged=await regionalTrees([{x,z,c:2,k:1,e:1}],
          {...args,tx,tz,manifest,roads:[],inside:()=>true,coverAt:()=>0});
        if(code===0 || code<0 && !urban) assert.deepEqual(tagged,[]);
        else {
          assert.equal(tagged.length,1);
          assert.equal(tagged[0].k,code<0?1:code-1);
          assert.equal(!!tagged[0].e,code<0);
          assert.equal(!!tagged[0].soil,!urban);
        }
      }
    }
    if(existsSync(new URL('data/regional-street-trees/index.json',root)) &&
      existsSync(new URL('data/regional-street-trees/8_11.bin',root)))
      assert.deepEqual(codes,new Set([0,1,2,3,4,5]));
  } finally {survey.dispose();}
  assert.equal(tileCanopy(Date.UTC(2026,0,10),manifest.origin,190,40),'bare');
  assert.equal(tileCanopy(Date.UTC(2026,6,10),manifest.origin,190,40),'summer');
  console.log('[PASS] Seoul source cells, rural density, plazas, Jeju palms, coastal terrain and season');
}
await regional();

if (process.argv.includes('--country')) {
  const {openMap}=await import('../tools/pc/world/terrain.mjs');
  const {localWorker}=await import('../tools/pc/world/local-worker.mjs');
  const {roadLighting}=await import('../tools/pc/world/lamps.mjs');
  const {fitStreetTrees}=await import('../tools/pc/world/tree-clearance.mjs');
  const {places}=await import('../tools/pc/world/visits.mjs');
  const {treeClear}=await import('../tools/pc/world/groundcover.mjs');
  const map=await openMap(),send=await localWorker(manifest);
  const survey=streetSurvey();
  const grid=parseStreetTrees(Uint8Array.from(readFileSync(new URL('data/seoul-street-trees.bin',root))).buffer);
  const costs=[],adjusted=[],counts=[0,0,0,0,0],seen=new Set();
  const point=(x,z)=>Math.round(x*10000)+','+Math.round(z*10000);
  let total=0,active=0,pairs=0,coast=0;
  try {
    const cases=places.concat({key:'daegu-east',site:{tile:[141,190]}});
    for (const {key,site:{tile:[tx,tz]}} of cases) {
      await map.prepare(tx,tz);
      const ground=await map.ground(tx,tz),light=roadLighting(manifest,map,tx,tz,ground);
      const {heights,n,x0,z0,cell,cover}=decodeSurfaceTile(ground),ox=tx*1000,oz=tz*1000;
      const inside=(x,z)=>x>=ox && x<ox+1000 && z>=oz && z<oz+1000;
      const heightAt=(x,z)=>sampleTri(heights,n,n,x0,z0,cell,x,z,cover);
      const coverAt=(x,z)=>inside(x,z)?cover[Math.round((z-z0)/cell)*n+Math.round((x-x0)/cell)]:3;
      const coll=new ChunkCollider(),roads=[],trees=[],avoid=[];
      const blocked=createPropBlocker({manifest,streamer:{hasTerrainAt:inside,korea:map.korea},coll});
      // Include the wider deciduous envelope for both kinds of original
      // stands. A test must not create more room by omitting a nearby tree.
      function existing(m) {
        for (let i=0;i<(m?.length??0);i+=16) {
          const w=Math.hypot(m[i],m[i+2]);
          trees.push({asset:'models/tree-zelkova',scale:[w,w,m[i+5]],
            location:[(oz-m[i+14])*100,(m[i+12]-ox)*100,m[i+13]*100]});
        }
      }
      for (const [,m] of await map.dress(await map.mesh(tx,tz))) existing(m);
      for (let i=2*tx;i<2*tx+2;i++) for (let j=2*tz;j<2*tz+2;j++) {
        const chunk=await send({id:1,...await map.cell(i,j,'near')},'built');
        coll.setChunk(chunk.key,chunk.coll,chunk.bounds);
        coll.setRoad(chunk.key,chunk.road,chunk.roadSegs);
        roads.push(...(chunk.roadSegs||[]));
        light.include(chunk.key,chunk);
        map.clearTrees(chunk);
        fitStreetTrees(chunk);
        existing(chunk.trees0Mats);
        existing(chunk.trees1Mats);
      }
      for (const {location:[n,e]} of light.finish().instances) avoid.push({x:ox+e/100,z:oz-n/100,r:.6});
      for (let i=Math.floor((ox-10)/16000);i<=Math.floor((ox+1010)/16000);i++)
        for (let j=Math.floor((oz-10)/16000);j<=Math.floor((oz+1010)/16000);j++) {
          const path=new URL('korea/bs_'+i+'_'+j+'.json',root);
          if (!existsSync(path)) continue;
          for (const [u,v] of JSON.parse(readFileSync(path))) {
            const x=u/10,z=v/10;
            if (x>=ox-10 && x<=ox+1010 && z>=oz-10 && z<=oz+1010) avoid.push({x,z,r:5.5});
          }
        }
      const args={tx,tz,coll,roads,blocked,inside,coverAt,heightAt,trees,avoid};
      const start=performance.now(),result=boulevard(args),ms=performance.now()-start;
      if(key!=='daegu-east') costs.push(ms);
      const occupied=avoid.concat(trees.map(({location:[n,e],scale:[s]})=>({x:ox+e/100,z:oz-n/100,r:s*.56})));
      const start2=performance.now();
      const planted=await regionalBoulevard({...args,manifest,region:map});
      const time=performance.now()-start2;
      adjusted.push(time);
      survey.follow(ox+500,oz+500);
      await new Promise(resolve=>setImmediate(resolve));
      // Independent replay using the entire terrain ring and the original
      // regional wrapper, including the full campus pass.
      const grids=new Map();
      if(planted.trees.length) for(let a=tx-1;a<=tx+1;a++) for(let b=tz-1;b<=tz+1;b++)
        grids.set(a+','+b,decodeSurfaceTile(await map.ground(a,b)));
      const originalCover=(x,z)=>{
        const g=grids.get(Math.floor(x/1000)+','+Math.floor(z/1000));
        if(!g) return map.korea.macroCoverAt(x,z);
        return g.cover[Math.round((z-g.z0)/g.cell)*g.n+Math.round((x-g.x0)/g.cell)];
      };
      const input={cx:ox+500,cz:oz+500,R:1000*Math.SQRT1_2+10,roads,heightAt,coverAt,avoid:occupied,
        isBlocked:(x,z)=>!inside(x,z) || blocked(x,z),
        treeClear:treeClear.filter(([x,z,r])=>Math.abs(x-ox-500)<720+r && Math.abs(z-oz-500)<720+r)};
      const raw=placeSidewalkProps(input).trees;
      const realTrees={at(x,z) {
        const page=Math.floor(x/500)+','+Math.floor(z/500);
        return manifest.chunks[page] ? grid.at(x,z) : coll.byChunk.get(page)?.length>25?-1:0;
      }};
      const reference=source.wrap(({realTrees})=>raw.flatMap(p=>{
        const {x,z}=p;
        const rc=realTrees.at(x,z);
        if(!rc || !inside(x,z) || map.korea.onPlazas?.(x,z) || [1,3].includes(coverAt(x,z))) return [];
        const k=rc<0?(p.k??0):rc-1;
        return [{...p,k,e:rc<0?1:0,h:[8.8,8.8,7.5,10.5,5.8][k]+2.2*hash(x,z)}];
      }),{manifest,survey,regions:map.korea.regions,macroCoverAt:map.korea.macroCoverAt});
      const sourceRows=reference({...input,realTrees,coverAt:originalCover,blds:[...coll.byChunk.values()].flat()});
      const expected=new Map(sourceRows.filter(p=>!p.campus).map(p=>[point(p.x,p.z),p]));
      if(planted.trees.length) coast+=source.remap.last.coast;
      const iron=new Map(planted.grates.map(g=>[point(ox+g.location[1]/100,oz-g.location[0]/100),g]));
      assert.equal(iron.size,planted.grates.length);
      for(const t of planted.trees) {
        const [n,e,h]=t.location,x=ox+e/100,z=oz-n/100;
        const id=point(x,z),p=expected.get(id);
        assert(p,'tree not on source road '+id);
        assert(!seen.has(id),'duplicate across tiles '+id);seen.add(id);
        assert.equal(t.asset,species[p.k]);
        almost(t.scale[2],p.h);almost(t.scale[0]*radii[p.k],CANOPY_R);
        almost(t.yaw,-p.yaw*180/Math.PI);almost(h,100*coll.sidewalkAt(x,z));
        const grate=iron.get(id);
        if(p.soil) assert.equal(grate,undefined);
        else {
          assert.equal(grate.yaw,t.yaw);
          assert.deepEqual(grate.location.slice(0,2),[n,e]);
          iron.delete(id);
        }
        assert(inside(x,z) && !blocked(x,z,CANOPY_R) && !coll.inTrafficLane(x,z,h/100,true));
        for(const b of occupied) assert((b.x-x)**2+(b.z-z)**2>=(b.r+CANOPY_R)**2-1e-8);
        counts[p.k]++;
      }
      assert.equal(iron.size,0);
      pairs+=planted.trees.length;
      assert.equal(result.trees.length,result.grates.length);
      for (const [i,t] of result.trees.entries()) {
        const [n,e,h]=t.location,x=ox+e/100,z=oz-n/100,y=h/100;
        almost(y,coll.sidewalkAt(x,z));
        almost(t.scale[2],7+3*hash(x,z));
        assert.ok(inside(x,z) && !blocked(x,z,CANOPY_R) && coverAt(x,z)!==3);
        assert.ok(!coll.inTrafficLane(x,z,y,true) && !coll.onTrack(x,z,.85));
        for (const a of occupied) if ((a.x-x)**2+(a.z-z)**2<(a.r+CANOPY_R)**2-1e-8)
          assert.fail(JSON.stringify({key,x,z,conflict:a}));
        occupied.push({x,z,r:CANOPY_R});
        const g=result.grates[i],angle=g.yaw*Math.PI/180;
        assert.deepEqual(g.location.slice(0,2),[n,e]);
        for (const u of [-.6,.6]) for (const v of [-.6,.6]) {
          const X=x+u*Math.cos(angle)-v*Math.sin(angle),Z=z+v*Math.cos(angle)+u*Math.sin(angle);
          const walk=coll.sidewalkAt(X,Z);
          assert.ok(Math.abs(walk-y)<=.04 && walk<g.location[2]/100+max[1]);
          assert.ok(!coll.inTrafficLane(X,Z,walk,true) && !blocked(X,Z));
        }
      }
      // Busan's sloped centre can legitimately have no level plates.
      if (key==='busan' && !result.trees.length) {
        const source=placeSidewalkProps({roads,cx:ox+500,cz:oz+500,R:718,isBlocked:blocked,heightAt,coverAt,avoid});
        assert.equal(source.trees.length,0);
      }
      total+=result.trees.length;
      if (result.trees.length) active++;
      console.log(key,{pairs:result.trees.length,regional:planted.trees.length,ms:Math.round(ms),regionalMs:Math.round(time)});
    }
  } finally {survey.dispose();map.restore();}
  assert.equal(costs.length,17);
  assert.ok(active>5 && total>100);
  assert(counts.slice(0,3).every(n=>n>0) && coast>0);
  console.log('[PASS] Full source remap, 17 regions and one neighbour',
    {pairs,counts,coast,medianMs:Math.round(adjusted.sort((a,b)=>a-b)[8]),maxMs:Math.round(adjusted.at(-1))});
  console.log('[PASS] 17 reference centres, potential pairs before baked tile exclusion',
    {active,total,medianMs:Math.round(costs.sort((a,b)=>a-b)[8]),maxMs:Math.round(costs.at(-1))});
}
