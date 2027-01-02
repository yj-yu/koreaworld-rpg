// Exercise the packed footprints and the actual near worker with terrain.
// A north storefront is a visual detail, never a business in the KR economy.
import assert from 'node:assert/strict';
import { counters } from '../../public/app-ext/north-shops.js';
import { decodeChunk, encodeChunk, ROOF_PALETTE } from '../../src/chunk-format.js';
import { WORKER_TABLES } from '../../src/worker-tables.js';

const homes=new URL('../../public/app-ext/north-homes.js',import.meta.url).href;
const shops=new URL('../../public/app-ext/north-fronts.js',import.meta.url).href;
const pohang=new URL('../../public/app-ext/north-pohang.js',import.meta.url).href;
const jangchon=new URL('../../public/app-ext/north-jangchon.js',import.meta.url).href;
const samjiyon=new URL('../../public/app-ext/north-samjiyon.js',import.meta.url).href;
const ryongrim=new URL('../../public/app-ext/north-ryongrim-block.js',import.meta.url).href;
const kangbukBlock=new URL('../../public/app-ext/north-kangbuk-block.js',import.meta.url).href;
const suyang=new URL('../../public/app-ext/north-suyang-row.js',import.meta.url).href;
const haeju=new URL('../../public/app-ext/north-haeju-hotel.js',import.meta.url).href;
const jangja=new URL('../../public/app-ext/north-jangja-mooring.js',import.meta.url).href;
const onjong=new URL('../../public/app-ext/north-onjong-gables.js',import.meta.url).href;
const insamHall=new URL('../../public/app-ext/north-insam-hall.js',import.meta.url).href;
const chilboHall=new URL('../../public/app-ext/north-chilbo-hall.js',import.meta.url).href;
const jogangBlock=new URL('../../public/app-ext/north-jogang-flats.js',import.meta.url).href;
const kowonBlock=new URL('../../public/app-ext/north-kowon-block.js',import.meta.url).href;
const namphoRow=new URL('../../public/app-ext/north-nampho-flats.js',import.meta.url).href;
const unhungBlock=new URL('../../public/app-ext/north-unhung-block.js',import.meta.url).href;
const myongsasimniBlock=new URL('../../public/app-ext/north-myongsasimni-block.js',import.meta.url).href;
const songgokBlock=new URL('../../public/app-ext/north-songgok-block.js',import.meta.url).href;
const sabongBlock=new URL('../../public/app-ext/north-sabong-block.js',import.meta.url).href;
const munakBlock=new URL('../../public/app-ext/north-munak-block.js',import.meta.url).href;
const tongchonBlock=new URL('../../public/app-ext/north-tongchon-block.js',import.meta.url).href;
const raksanBlock=new URL('../../public/app-ext/north-raksan-block.js',import.meta.url).href;
const riverWalls=new URL('../../public/app-ext/north-riverpark-block.js',import.meta.url).href;
const songoBlock=new URL('../../public/app-ext/north-songo-block.js',import.meta.url).href;
const jongjuBlock=new URL('../../public/app-ext/north-jongju-block.js',import.meta.url).href;
const restaurantBlock=new URL('../../public/app-ext/north-changgwang-block.js',import.meta.url).href;
const phungdokBlock=new URL('../../public/app-ext/north-phungdok-block.js',import.meta.url).href;
const pegaeSummit=new URL('../../public/app-ext/north-pegae-summit.js',import.meta.url).href;
const pegaeBlock=new URL('../../public/app-ext/north-pegae-block.js',import.meta.url).href;
const taechonBlock=new URL('../../public/app-ext/north-taechon-block.js',import.meta.url).href;
const sasumBlock=new URL('../../public/app-ext/north-sasum-block.js',import.meta.url).href;
const changsonggakBlock=new URL('../../public/app-ext/north-changsonggak-block.js',import.meta.url).href;
const kumyaBlock=new URL('../../public/app-ext/north-kumya-block.js',import.meta.url).href;
const sunchonWalls=new URL('../../public/app-ext/north-sunchon-block.js',import.meta.url).href;
const martWalls=new URL('../../public/app-ext/north-mart-block.js',import.meta.url).href;
const chonsamWalls=new URL('../../public/app-ext/north-chonsam-block.js',import.meta.url).href;
const seafront=new Set(['497,-937','497,-936','498,-936']);
export function facade(atlas,tx,tz) {
  if((tx===236 || tx===237) && tz===-940)return samjiyon;
  if(tx===-69 && tz===-755)return jangja;
  if(tx===-28 && tz===-364)return onjong;
  if(tx===-72 && tz===-95)return insamHall;
  if(tx===483 && (tz===-770||tz===-769))return chilboHall;
  if((tx===-69||tx===-68)&&tz===-49)return jogangBlock;
  if(tx===47 && tz===-416)return kowonBlock;
  if((tx===-293||tx===-292)&&tz===-257)return namphoRow;
  if((tx===-200||tx===-199)&&tz===-398)return unhungBlock;
  if(tx===89&&tz===-352)return myongsasimniBlock;
  if(tx===-355&&tz===-189)return songgokBlock;
  if(tx===487&&tz===-931)return sabongBlock;
  if(tx===-118&&tz===-809)return munakBlock;
  if(tx===161&&tz===-308)return tongchonBlock;
  if(tx===566&&tz===-1012)return raksanBlock;
  if(tx===-456&&tz===-565)return riverWalls;
  if(tx===-257&&(tz===-176||tz===-177))return songoBlock;
  if(tx===-313&&tz===-471)return jongjuBlock;
  if(tx===-219&&tz===-321)return restaurantBlock;
  if(tx===-191&&tz===-400)return phungdokBlock;
  if(tx===232&&tz===-941)return pegaeSummit;
  if(tx===234&&tz===-941)return pegaeBlock;
  if(tx===-262&&tz===-522)return taechonBlock;
  if(tx===-107&&tz===-490)return sasumBlock;
  if(tx===-312&&(tz===-640||tz===-641))return changsonggakBlock;
  if(tx===42&&tz===-440)return kumyaBlock;
  if(tx===-180&&(tz===-416||tz===-417))return sunchonWalls;
  if(tx===588&&tz===-1040)return martWalls;
  if(tz===-334&&(tx===89||tx===90))return chonsamWalls;
  if(atlas.fronts.some(([x,z])=>x===tx && z===tz))return shops;
  if(tx===-58 && tz===-661)return ryongrim;
  if((tx===-102&&tz===-111)||(tx===-101&&(tz===-112||tz===-111)))return kangbukBlock;
  if(tx===-225 && tz===-107)return suyang;
  if(tx===-225 && tz===-106)return haeju;
  if(tx===-201 && tz===-316)return jangchon;
  return seafront.has(tx+','+tz)?pohang:homes;
}

// Draw the hotel from its own packed record on the local terrain.
// Adjacent cells must keep their previous wall selection.
async function verifyRyongrim(w,atlas,render){
  const pin=w.north.places.find(p=>p.name==='룡림읍 장자강 살림집 (위치 추정)');
  assert.equal(pin?.en,'Jangja River flats in Ryongrim (estimated location)');
  const [x,z,yaw]=w.north.view(pin.name,pin.x,pin.z);
  assert.ok(Math.hypot(x+28942.897,z+330037.973)<.08);
  assert.ok(Math.hypot(x-pin.x,z-pin.z)<.08);
  assert.ok(Math.cos(Math.atan2(-28919.920-x,z+330039.653)+yaw)>.9999);
  const tx=-58,tz=-661,route=w.north.walls(tx,tz);
  assert.equal(route,ryongrim);
  for(const [i,j]of [[1,0],[-1,0],[0,1],[0,-1]]){
    const other=w.north.walls(tx+i,tz+j);
    assert.equal(other,facade(atlas,tx+i,tz+j));
    assert.notEqual(other,ryongrim);
  }
  const {buildings}=decodeChunk((await w.buildChunk(tx,tz)).raw);
  const dem=await w.buildTerrain(tx>>1,tz>>1);
  const run=(list,mod=route,lod='near')=>render(encodeChunk(tx,tz,list,[]),dem,mod,lod);
  const first=[[-28963.9,-330009.69],[-28933.9,-330030.59],[-28902.7,-330054.09],[-28891,-330020.91]];
  const found=first.map(([x,z])=>buildings.find(({pts:p})=>Math.hypot(x-p[0],z-p[1])<.037));
  assert.ok(found.every(b=>b&&b.hEst));
  const cost=({wall,det})=>{
    const data=[wall,det].filter(Boolean).flatMap(g=>[g.pos,g.norm,g.col,g.uv,g.detail,g.idx]);
    assert.ok(data.every(a=>a.every(Number.isFinite)));
    return [data.reduce((b,a)=>b+a.byteLength,0),(wall.idx.length+(det?.idx.length||0))/3];
  };
  const a=await run(found),b=await run(found,route,'mid');
  assert.deepEqual(a.wall,b.wall);
  assert.ok(!b.coll&&!b.det);
  const houses=a.coll.filter(c=>c.win);
  assert.equal(houses.length,4);
  for(const [i,item]of found.entries()){
    const row=houses[i];
    assert.ok(row.win>42&&row.top>513&&row.top<524);
    assert.ok(row.pts.length===item.pts.length&&row.pts.every((v,j)=>v===item.pts[j]));
    const pts=item.pts.slice();
    pts[4]+=.32;
    for(const house of [{...item,pts},{...item,hEst:0},{...item,h:12},{...item,flags:item.flags^8}]){
      const next=await run([house]),standard=await run([house],homes);
      assert.deepEqual(next.wall,standard.wall);
      assert.deepEqual(next.det,standard.det);
      assert.deepEqual(next.coll,standard.coll);
    }
  }
  const peaks=a.coll.filter(c=>c.ridge&&!c.win),hoods=a.coll.filter(c=>!c.ridge);
  assert.equal(peaks.length,7);
  assert.ok(peaks.every(c=>c.rt>c.top-2.4&&c.ridge[5]>3.5));
  assert.equal(hoods.length,4);
  assert.ok(hoods.every(c=>c.rt&&Math.abs(c.top-c.rt-.164)<.001));
  const [size,tris]=cost(a),[old,count]=cost(await run(found,homes));
  const [net,n]=cost(await run(buildings)),[prior,m]=cost(await run(buildings,homes));
  assert.equal(net-prior,size-old);
  assert.equal(n-m,tris-count);
  assert.ok(tris-count>0&&tris-count<17400&&size-old>0&&size-old<1890000);
  console.log('Ryongrim Jangja bank',tris-count,'triangles',size-old,'bytes, seven cross gables and four canopies');
}

async function verifyKangbuk(w,atlas,render){
  const pin=w.north.places.find(p=>p.name==='금천군 강북리 붉은지붕길 (위치 추정)');
  assert.equal(pin?.en,'Red roofs in Kangbuk-ri, Kumchon (estimated location)');
  const [x,z,yaw]=w.north.view(pin.name,pin.x,pin.z);
  assert.ok(Math.hypot(x+50510.089,z+55398.719)<.08);
  assert.ok(Math.hypot(x-pin.x,z-pin.z)<.08);
  assert.ok(Math.cos(Math.atan2(-50506.873-x,z+55406.591)+yaw)>.9999);
  const ids=new Set();
  for(const [tx,tz,n]of [[-102,-111,4],[-101,-112,12],[-101,-111,8]]){
    const walls=w.north.walls(tx,tz);
    assert.equal(walls,kangbukBlock);
    assert.equal(facade(atlas,tx,tz),walls);
    const {buildings}=decodeChunk((await w.buildChunk(tx,tz)).raw);
    const dem=await w.buildTerrain(tx>>1,tz>>1);
    const run=(list,mod=walls,lod='near')=>render(encodeChunk(tx,tz,list,[]),dem,mod,lod);
    const a=await run(buildings),b=await run(buildings,walls,'mid');
    assert.deepEqual(a.wall,b.wall);
    assert.ok(!b.coll&&!b.det);
    const houses=a.coll.filter(c=>c.kangbuk);
    assert.equal(houses.length,n);
    for(const {kangbuk:[x,y,z,c,s,id]}of houses){
      assert.ok(Number.isFinite(x+y+z)&&Math.abs(c*c+s*s-1)<1e-6);
      assert.ok(id>=0&&id<24);
      ids.add(id);
    }
    const row=houses[0].pts;
    const house=buildings.find(({pts:p})=>p[0]===row[0]&&p[1]===row[1]);
    assert.ok(house?.hEst);
    const pts=house.pts.slice();
    pts[4]+=.27;
    for(const changed of [{...house,pts},{...house,hEst:0}]){
      const next=await run([changed]),plain=await run([changed],homes);
      assert.deepEqual(next.wall,plain.wall);
      assert.deepEqual(next.det,plain.det);
      assert.deepEqual(next.coll,plain.coll);
    }
  }
  assert.equal(ids.size,24);
  assert.notEqual(w.north.walls(-102,-112),kangbukBlock);
}

async function verifySuyang(w,atlas,render){
  const cost=({wall,det})=>{
    const data=[wall,det].filter(Boolean).flatMap(g=>[g.pos,g.norm,g.col,g.uv,g.detail,g.idx]);
    assert.ok(data.every(a=>a.every(Number.isFinite)));
    return [data.reduce((b,a)=>b+a.byteLength,0),(wall.idx.length+(det?.idx.length||0))/3];
  };
  const tx=-225,tz=-107,route=w.north.walls(tx,tz);
  assert.equal(route,suyang);
  for(const [i,k] of [[0,1],[0,-1],[1,0],[-1,0]]){
    const other=w.north.walls(tx+i,tz+k);
    assert.equal(other,facade(atlas,tx+i,tz+k));
    assert.notEqual(other,route);
  }
  const {buildings}=decodeChunk((await w.buildChunk(tx,tz)).raw);
  const dem=await w.buildTerrain(tx>>1,tz>>1);
  const found=buildings.filter(({pts:p})=>Math.hypot(p[0]+112192.5,p[1]+53055.898)<.01);
  assert.equal(found.length,1);
  const run=(list,mod=route,lod='near')=>render(encodeChunk(tx,tz,list,[]),dem,mod,lod);
  const a=await run(found),b=await run(found,route,'mid');
  assert.deepEqual(a.wall,b.wall);
  assert.ok(!b.coll&&!b.det);
  const [row,...trim]=a.coll;
  assert.equal(row.win,84);
  assert.ok(row.pts.every((v,i)=>v===found[0].pts[i]));
  assert.ok(trim.every(t=>!t.win&&t.pts.every(Number.isFinite)));
  const ground=trim.filter(t=>t.bx==null);
  assert.equal(ground.length,3);
  const poles=ground.filter(t=>t.top>row.top-3&&t.top<row.top-1);
  assert.equal(ground.filter(t=>t.top>row.top-.3).length,1); // downpipe
  assert.equal(poles.length,2);
  for(const t of poles)assert.equal(t.rt,undefined);
  const signs=trim.filter(t=>t.rt>row.top-7.1&&t.rt<row.top-6.9&&t.top>row.top-1.15);
  assert.equal(signs.length,1);
  const [size,n]=cost(a),[old,m]=cost(await run(found,homes));
  const [net,total]=cost(await run(buildings)),[prior,was]=cost(await run(buildings,homes));
  assert.equal(total-was,n-m);
  assert.equal(net-prior,size-old);
  for(const item of found){
    const pts=item.pts.slice();
    pts[6]+=1.11;
    for(const house of [{...item,pts},{...item,hEst:0},{...item,h:item.h+2},{...item,flags:item.flags^8}]){
      const next=await run([house]),standard=await run([house],homes);
      assert.deepEqual(next.wall,standard.wall);
      assert.deepEqual(next.det,standard.det);
      assert.deepEqual(next.coll,standard.coll);
    }
  }
  const tris=n-m,bytes=size-old;
  assert.ok(tris>0&&tris<16500&&bytes>0&&bytes<1800000);
  console.log('Haeju barber',tris,bytes,'84 panes, two grounded poles and overhead sign');
}

async function verifyHotel(w,atlas,build,tx,tz,url,x,z,height,windows){
  assert.equal(w.north.walls(tx,tz),url);
  for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const walls=w.north.walls(tx+i,tz+j);
    assert.equal(walls,facade(atlas,tx+i,tz+j));
    assert.notEqual(walls,url);
  }
  const {buildings}=decodeChunk((await w.buildChunk(tx,tz)).raw);
  const match=buildings.filter(({pts})=>Math.hypot(pts[0]-x,pts[1]-z)<.17);
  assert.equal(match.length,1);
  const [hotel]=match;
  assert.ok(hotel.hEst && hotel.h===height && hotel.k===3);
  const dem=await w.buildTerrain(tx>>1,tz>>1);
  const raw=encodeChunk(tx,tz,match,[]);
  const near=await build(raw,dem,url,'near');
  const mid=await build(raw,dem,url,'mid');
  assert.deepEqual(near.wall,mid.wall);
  assert.equal(near.coll.length,1);
  assert.equal(near.coll[0].win,windows);
  assert.equal(near.wall.detail.filter(n=>n===7020).length,windows*4);
  assert.ok(!mid.coll&&!mid.det);
  console.log('Hotel windows',tx,tz,windows);
}

// Keep the separate seafront finish on its three actual cells. Compare
// both LODs and the ordinary worker on the same terrain and coordinates.
async function verifyPohang(w,build) {
  const found=[];
  let cost=0;
  for(const key of seafront){
    const [tx,tz]=key.split(',').map(Number);
    assert.equal(w.north.walls(tx,tz),pohang);
    const {buildings}=decodeChunk((await w.buildChunk(tx,tz)).raw);
    const demBuf=await w.buildTerrain(tx>>1,tz>>1);
    const target=buildings.filter(b=>b.k===1 && b.h>=28 && b.h<=41);
    const buffer=encodeChunk(tx,tz,target,[]);
    const near=await build(buffer,demBuf,pohang,'near');
    const mid=await build(buffer,demBuf,pohang,'mid');
    const plain=await build(buffer,demBuf,homes,'near');
    assert.deepEqual(near.wall,mid.wall);
    assert(!mid.det && !mid.coll);
    const records=o=>o.coll.map(({pts,k,top})=>({pts,k,top}));
    assert.deepEqual(records(near),records(plain));
    for(const mesh of [near.wall,near.det]){
      for(const a of [mesh.norm,mesh.uv,mesh.pos,mesh.col])assert(a.every(Number.isFinite));
      assert(mesh.idx.every(i=>i*3<mesh.pos.length));
    }
    for(const b of target){
      if(b.pts.length<8)continue;
      const one=await build(encodeChunk(tx,tz,[b],[]),demBuf,pohang,'near');
      if(!one.wall?.detail.includes(7010))continue;
      assert(b.hEst);
      assert.equal(one.coll.length,1);
      found.push(b.h);
      cost+=(one.wall.idx.length+one.det.idx.length)/3;
      const roof=one.coll[0].top;
      let high=0;
      for(let i=1;i<one.det.pos.length;i+=3)high=Math.max(high,one.det.pos[i]-roof);
      if(b.h===40.5)assert(high>3.55 && high<3.87,'two screens on the leading roofs');
    }
  }
  assert.deepEqual(found.sort((a,b)=>a-b),
    [28,31.5,31.5,31.5,31.5,31.5,34.5,34.5,34.5,34.5,37.5,37.5,37.5,40.5,40.5]);
  assert(cost<19000,'seafront geometry budget');
  assert.equal(w.north.walls(496,-936),homes);
  const coast=decodeChunk((await w.buildChunk(497,-935)).raw).buildings;
  const strip=coast.find(b=>b.pts.some((x,i)=>!(i%2) &&
    Math.abs(x-248655.312)<.15 && Math.abs(b.pts[i+1]+466974.182)<.15));
  assert.ok(strip && strip.h===10 && strip.k===0 && strip.pts.length===8,
    'keep the west strip at the estimated height of its low neighbours');
  console.log('Pohang Plaza',found.length,'residential volumes',cost,'near triangles');
}

// One half-kilometre cell in Jangchon. Keep the low outbuildings
// separate, including the final swapped pair of map identifiers.
async function verifyNamphoRow(w,atlas,render){
  const cost=({wall,det})=>{
    const data=[wall,det].filter(Boolean).flatMap(g=>[g.pos,g.norm,g.col,g.uv,g.detail,g.idx]);
    assert.ok(data.every(a=>a.every(Number.isFinite)));
    return [data.reduce((b,a)=>b+a.byteLength,0),(wall.idx.length+(det?.idx.length||0))/3];
  };
  let bytes=0,tris=0;
  for(const tx of [-293,-292]){
    const tz=-257,route=w.north.walls(tx,tz);
    assert.equal(route,namphoRow);
    for(const [u,v]of [[0,0],[0,-1],[0,1],[tx===-293?-1:1,0]]){
      assert.equal(w.north.walls(tx+u,tz+v),facade(atlas,tx+u,tz+v));
      if(u||v)assert.notEqual(w.north.walls(tx+u,tz+v),route);
    }
    const old=tx===-293,first=old?[[-146056.203,-128467.898]]:[[-145918.703,-128001.898]];
    const {buildings}=decodeChunk((await w.buildChunk(tx,tz)).raw);
    const dem=await w.buildTerrain(tx>>1,tz>>1);
    const found=buildings.filter(({pts:[x,z]})=>first.some(([a,b])=>Math.hypot(a-x,b-z)<.01));
    assert.equal(found.length,first.length);
    const renderList=(list,mod=route,lod='near')=>render(encodeChunk(tx,tz,list,[]),dem,mod,lod);
    const a=await renderList(found),b=await renderList(found,route,'mid');
    assert.deepEqual(a.wall,b.wall);
    assert.ok(!b.coll&&!b.det);
    assert.equal(a.coll.length,old?9:19);
    const body=a.coll[0];
    assert.equal(body.win,old?74:106);
    assert.ok(body.pts.every((v,j)=>v===found[0].pts[j]));
    assert.ok(body.top>13&&body.top<15);
    if(old)assert.equal(body.ridge[4],1.028);
    else assert.ok(!body.ridge);
    for(const part of a.coll.slice(1)){
      assert.ok(part.pts.every(Number.isFinite)&&part.win===0&&part.top>part.rt);
      assert.equal(part.x0,Math.min(...part.pts.filter((_,i)=>i%2===0)));
      assert.equal(part.z1,Math.max(...part.pts.filter((_,i)=>i%2===1)));
    }
    const [size,n]=cost(a),[priorSize,m]=cost(await renderList(found,homes));
    const [net,total]=cost(await renderList(buildings)),[prior,was]=cost(await renderList(buildings,homes));
    assert.equal(total-was,n-m);
    assert.equal(net-prior,size-priorSize);
    bytes+=size-priorSize;
    tris+=n-m;
    for(const item of found){
      const pts=item.pts.slice();
      pts[6]+=1.11;
      for(const house of [{...item,pts},{...item,hEst:1},{...item,h:10},{...item,flags:item.flags^8}]){
        const next=await renderList([house]),standard=await renderList([house],homes);
        assert.deepEqual(next.wall,standard.wall);
        assert.deepEqual(next.det,standard.det);
        assert.deepEqual(next.coll,standard.coll);
      }
    }
  }
  assert.ok(tris>0&&tris<11200&&bytes>0&&bytes<1220000);
  console.log('Nampho dwellings',tris,'triangles and',bytes,'bytes added');
}

async function verifyTaechon(w,atlas,render){
  const tx=-262,tz=-522,route=w.north.walls(tx,tz);
  assert.equal(route,taechonBlock);
  for(const [i,j]of [[0,-1],[-1,0],[1,0],[0,1]]){
    assert.equal(w.north.walls(tx+i,tz+j),facade(atlas,tx+i,tz+j));
    assert.notEqual(w.north.walls(tx+i,tz+j),route);
  }
  const {buildings}=decodeChunk((await w.buildChunk(tx,tz)).raw);
  const dem=await w.buildTerrain(tx>>1,tz>>1);
  const first=[[-130816.60,-260844.91],[-130804.2,-260802.20],[-130760.9,-260842.41],[-130778,-260894.20]];
  const found=buildings.filter(({pts:[x,z]})=>first.some(([a,b])=>Math.hypot(a-x,b-z)<.04));
  assert.equal(found.length,4);
  const raw=encodeChunk(tx,tz,found,[]);
  const a=await render(raw,dem,route,'near'),b=await render(raw,dem,route,'mid');
  const prev=await render(raw,dem,homes,'near');
  assert.deepEqual(a.wall,b.wall);
  assert.ok(!b.coll&&!b.det);
  assert.equal(a.coll.length,4);
  for(const [j,p] of a.coll.entries()){
    assert.deepEqual([...p.pts],[...found[j].pts]);
    assert.ok(p.pts.every(Number.isFinite)&&p.top>49&&p.top<51);
  }
  const cost=({wall,det})=>{
    const data=[wall,det].filter(Boolean).flatMap(g=>[g.pos,g.norm,g.col,g.uv,g.detail,g.idx]);
    assert.ok(data.every(a=>a.every(Number.isFinite)));
    return [data.reduce((b,a)=>b+a.byteLength,0),(wall.idx.length+(det?.idx.length||0))/3];
  };
  const [size,tris]=cost(a),[old,count]=cost(prev);
  assert.ok(size>old&&size-old<=370000&&tris>count&&tris-count<=3420);
  const tile=encodeChunk(tx,tz,buildings,[]);
  const street=await render(tile,dem,route,'near'),was=await render(tile,dem,homes,'near');
  const [net,n]=cost(street),[prior,m]=cost(was);
  assert.equal(net-prior,size-old);
  assert.equal(n-m,tris-count);
  for(const item of found){
    const pts=item.pts.slice();
    pts[6]+=.25;
    for(const house of [{...item,flags:item.flags^8},{...item,pts}]){
      const raw=encodeChunk(tx,tz,[house],[]);
      const next=await render(raw,dem,route,'near');
      const standard=await render(raw,dem,homes,'near');
      assert.deepEqual(next.wall,standard.wall);
      assert.deepEqual(next.det,standard.det);
      assert.deepEqual(next.coll,standard.coll);
    }
  }
  console.log('Taechon avenue blocks',tris-count,'triangles and',size-old,'bytes added');
}
async function verifySchool(w,atlas,render){
  const tx=-107,tz=-490,route=w.north.walls(tx,tz);
  assert.equal(route,sasumBlock);
  for(const [i,j]of [[0,-1],[-1,0],[1,0],[0,1]]){
    assert.equal(w.north.walls(tx+i,tz+j),facade(atlas,tx+i,tz+j));
    assert.notEqual(w.north.walls(tx+i,tz+j),route);
  }
  const {buildings}=decodeChunk((await w.buildChunk(tx,tz)).raw);
  const dem=await w.buildTerrain(tx>>1,tz>>1);
  const first=[[-53281.2,-244819.2],[-53345.4,-244821.09]];
  const found=buildings.filter(({pts:[x,z]})=>first.some(([a,b])=>Math.hypot(a-x,b-z)<.04));
  assert.equal(found.length,2);
  const raw=encodeChunk(tx,tz,found,[]);
  const a=await render(raw,dem,route,'near'),b=await render(raw,dem,route,'mid');
  const prev=await render(raw,dem,homes,'near');
  assert.deepEqual(a.wall,b.wall);
  assert.ok(!b.coll&&!b.det);
  assert.equal(a.coll.length,4);
  for(const p of a.coll){
    assert.ok(p.pts.every(Number.isFinite)&&p.top>254&&p.top<262);
  }
  const cost=({wall,det})=>{
    const data=[wall,det].filter(Boolean).flatMap(g=>[g.pos,g.norm,g.col,g.uv,g.detail,g.idx]);
    assert.ok(data.every(a=>a.every(Number.isFinite)));
    return [data.reduce((b,a)=>b+a.byteLength,0),(wall.idx.length+(det?.idx.length||0))/3];
  };
  const [size,tris]=cost(a),[old,count]=cost(prev);
  assert.ok(size>old&&size-old<136000&&tris>count&&tris-count<1190);
  const tile=encodeChunk(tx,tz,buildings,[]);
  const street=await render(tile,dem,route,'near'),was=await render(tile,dem,homes,'near');
  const [net,n]=cost(street),[prior,m]=cost(was);
  assert.equal(net-prior,size-old);
  assert.equal(n-m,tris-count);
  for(const item of found){
    const pts=item.pts.slice();
    pts[6]+=.25;
    for(const house of [{...item,flags:item.flags^8},{...item,pts}]){
      const raw=encodeChunk(tx,tz,[house],[]);
      const next=await render(raw,dem,route,'near');
      const standard=await render(raw,dem,homes,'near');
      assert.deepEqual(next.wall,standard.wall);
      assert.deepEqual(next.det,standard.det);
      assert.deepEqual(next.coll,standard.coll);
    }
  }
  console.log('Sasumgol school and courtyard house',tris-count,'triangles and',size-old,'bytes added');
}
async function verifyRestaurant(w,atlas,render,tz){
  const tx=-312,route=w.north.walls(tx,tz);
  assert.equal(route,changsonggakBlock);
  for(const [i,j]of [[0,-1],[-1,0],[1,0],[0,1]]){
    assert.equal(w.north.walls(tx+i,tz+j),facade(atlas,tx+i,tz+j));
    if(i||tz+j< -641||tz+j> -640)assert.notEqual(w.north.walls(tx+i,tz+j),route);
  }
  const {buildings}=decodeChunk((await w.buildChunk(tx,tz)).raw);
  const dem=await w.buildTerrain(tx>>1,tz>>1);
  const first=tz===-640?[[-155534.7,-319972.41]]:[[-155552.7,-320015.91],[-155523.09,-320021.09]];
  const found=buildings.filter(({pts:[x,z]})=>first.some(([a,b])=>Math.hypot(a-x,b-z)<.04));
  assert.equal(found.length,first.length);
  const raw=encodeChunk(tx,tz,found,[]);
  const a=await render(raw,dem,route,'near'),b=await render(raw,dem,route,'mid');
  const prev=await render(raw,dem,homes,'near');
  assert.deepEqual(a.wall,b.wall);
  assert.ok(!b.coll&&!b.det);
  assert.equal(a.coll.length,tz===-640?3:2);
  for(const p of a.coll){
    assert.ok(p.pts.every(Number.isFinite)&&p.top>218&&p.top<227);
  }
  const cost=({wall,det})=>{
    const data=[wall,det].filter(Boolean).flatMap(g=>[g.pos,g.norm,g.col,g.uv,g.detail,g.idx]);
    assert.ok(data.every(a=>a.every(Number.isFinite)));
    return [data.reduce((b,a)=>b+a.byteLength,0),(wall.idx.length+(det?.idx.length||0))/3];
  };
  const [size,tris]=cost(a),[old,count]=cost(prev);
  assert.ok(size>old&&size-old<143000&&tris>count&&tris-count<1190);
  const tile=encodeChunk(tx,tz,buildings,[]);
  const street=await render(tile,dem,route,'near'),was=await render(tile,dem,homes,'near');
  const [net,n]=cost(street),[prior,m]=cost(was);
  assert.equal(net-prior,size-old);
  assert.equal(n-m,tris-count);
  for(const item of found){
    const pts=item.pts.slice();
    pts[6]+=.25;
    for(const house of [{...item,flags:item.flags^8},{...item,pts}]){
      const raw=encodeChunk(tx,tz,[house],[]);
      const next=await render(raw,dem,route,'near');
      const standard=await render(raw,dem,homes,'near');
      assert.deepEqual(next.wall,standard.wall);
      assert.deepEqual(next.det,standard.det);
      assert.deepEqual(next.coll,standard.coll);
    }
  }
  console.log('Changsonggak lane',tz,tris-count,'triangles and',size-old,'bytes added');
}
async function verifyJogang(w,atlas,render){
  const cost=({wall,det})=>{
    const data=[wall,det].filter(Boolean).flatMap(g=>[g.pos,g.norm,g.col,g.uv,g.detail,g.idx]);
    assert.ok(data.every(a=>a.every(Number.isFinite)));
    return [data.reduce((b,a)=>b+a.byteLength,0),(wall.idx.length+(det?.idx.length||0))/3];
  };
  let bytes=0,tris=0;
  for(const tx of [-69,-68]){
    const tz=-49,route=w.north.walls(tx,tz);
    assert.equal(route,jogangBlock);
    for(const [u,v]of [[0,0],[0,-1],[0,1],[tx===-69?-1:1,0]]){
      assert.equal(w.north.walls(tx+u,tz+v),facade(atlas,tx+u,tz+v));
      if(u||v)assert.notEqual(w.north.walls(tx+u,tz+v),route);
    }
    const first=tx===-69?[[-34053.3,-24400.1],[-34032.2,-24385.1]]:[[-34008.9,-24369.3]];
    const {buildings}=decodeChunk((await w.buildChunk(tx,tz)).raw);
    const dem=await w.buildTerrain(tx>>1,tz>>1);
    const found=buildings.filter(({pts:[x,z]})=>first.some(([a,b])=>Math.hypot(a-x,b-z)<.01));
    assert.equal(found.length,first.length);
    const renderList=(list,mod=route,lod='near')=>render(encodeChunk(tx,tz,list,[]),dem,mod,lod);
    const a=await renderList(found),b=await renderList(found,route,'mid');
    assert.deepEqual(a.wall,b.wall);
    assert.ok(!b.coll&&!b.det);
    assert.equal(a.coll.length,2*first.length);
    for(let i=0;i<a.coll.length;i+=2){
      const body=a.coll[i],porch=a.coll[i+1];
      assert.equal(body.win,44);
      assert.equal(porch.win,0);
      assert.equal(body.top,porch.top);
      assert.ok(body.top>21&&body.top<28);
      assert.equal(body.ridge[4],2.44);
      assert.equal(porch.ridge[5],4.27);
      assert.ok(found.some(b=>b.pts.every((v,j)=>v===body.pts[j])));
      assert.ok(porch.pts.every(Number.isFinite));
    }
    const [size,n]=cost(a),[old,m]=cost(await renderList(found,homes));
    const [net,total]=cost(await renderList(buildings)),[prior,was]=cost(await renderList(buildings,homes));
    assert.equal(total-was,n-m);
    assert.equal(net-prior,size-old);
    bytes+=size-old;
    tris+=n-m;
    for(const item of found){
      const pts=item.pts.slice();
      pts[6]+=1.11;
      for(const house of [{...item,pts},{...item,hEst:0},{...item,flags:item.flags^8}]){
        const next=await renderList([house]),standard=await renderList([house],homes);
        assert.deepEqual(next.wall,standard.wall);
        assert.deepEqual(next.det,standard.det);
        assert.deepEqual(next.coll,standard.coll);
      }
    }
  }
  assert.ok(tris>0&&tris<15400&&bytes>0&&bytes<1700000);
  console.log('Jogang-ri row',tris,'triangles and',bytes,'bytes added');
}

async function verifyKumya(w,atlas,render){
  const tx=42,tz=-440,route=w.north.walls(tx,tz);
  assert.equal(route,kumyaBlock);
  for(const [i,j]of [[0,-1],[-1,0],[1,0],[0,1]]){
    assert.equal(w.north.walls(tx+i,tz+j),facade(atlas,tx+i,tz+j));
    assert.notEqual(w.north.walls(tx+i,tz+j),route);
  }
  const {buildings}=decodeChunk((await w.buildChunk(tx,tz)).raw);
  const dem=await w.buildTerrain(tx>>1,tz>>1);
  const first=[[21043.4,-219920.7],[21044,-219934.8],[21178.1,-219895.2],[21176.2,-219919.3],[21149.7,-219927.5],[21179.3,-219938.8],[21154.6,-219945.41]];
  const found=buildings.filter(({pts:[x,z]})=>first.some(([a,b])=>Math.hypot(a-x,b-z)<.04));
  assert.equal(found.length,first.length);
  const raw=encodeChunk(tx,tz,found,[]);
  const a=await render(raw,dem,route,'near'),b=await render(raw,dem,route,'mid');
  const prev=await render(raw,dem,homes,'near');
  assert.deepEqual(a.wall,b.wall);
  assert.ok(!b.coll&&!b.det);
  assert.equal(a.coll.length,54);
  for(const p of a.coll){
    assert.ok(p.pts.every(Number.isFinite)&&p.top>17&&p.top<42);
  }
  const cost=({wall,det})=>{
    const data=[wall,det].filter(Boolean).flatMap(g=>[g.pos,g.norm,g.col,g.uv,g.detail,g.idx]);
    assert.ok(data.every(a=>a.every(Number.isFinite)));
    return [data.reduce((b,a)=>b+a.byteLength,0),(wall.idx.length+(det?.idx.length||0))/3];
  };
  const [size,tris]=cost(a),[old,count]=cost(prev);
  assert.ok(size>old&&size-old<409000&&tris>count&&tris-count<3810);
  const tile=encodeChunk(tx,tz,buildings,[]);
  const street=await render(tile,dem,route,'near'),was=await render(tile,dem,homes,'near');
  const [net,n]=cost(street),[prior,m]=cost(was);
  assert.equal(net-prior,size-old);
  assert.equal(n-m,tris-count);
  for(const item of found){
    const pts=item.pts.slice();
    pts[6]+=1.06;
    for(const house of [{...item,flags:item.flags^8},{...item,pts}]){
      const raw=encodeChunk(tx,tz,[house],[]);
      const next=await render(raw,dem,route,'near');
      const standard=await render(raw,dem,homes,'near');
      assert.deepEqual(next.wall,standard.wall);
      assert.deepEqual(next.det,standard.det);
      assert.deepEqual(next.coll,standard.coll);
    }
  }
  console.log('Kumya houses',tz,tris-count,'triangles and',size-old,'bytes added');
}
async function verifyRyonpho(w,atlas,render,tz){
  const tx=-180,route=w.north.walls(tx,tz);
  assert.equal(route,sunchonWalls);
  for(const [i,j]of [[0,-1],[-1,0],[1,0],[0,1]]){
    assert.equal(w.north.walls(tx+i,tz+j),facade(atlas,tx+i,tz+j));
    if(i||tz+j< -417||tz+j> -416)assert.notEqual(w.north.walls(tx+i,tz+j),route);
  }
  const {buildings}=decodeChunk((await w.buildChunk(tx,tz)).raw);
  const dem=await w.buildTerrain(tx>>1,tz>>1);
  const first=tz===-416?
    [[-89523.1,-207957.7],[-89548.9,-207956.41],[-89525.2,-207987.5],[-89550.7,-207972.59],[-89551.5,-207986.8],[-89546.1,-207941.2],[-89519.2,-207944.5],[-89589.8,-207998.8],[-89523.7,-207973.5],[-89611.8,-207938.5],[-89542.7,-207929.59],[-89606.7,-207980],[-89538.7,-208001.7],[-89613.4,-207950.8],[-89599.8,-207951.3],[-89622.2,-207965]]:
    [[-89524.8,-208004.3],[-89526.1,-208018.59],[-89525.3,-208031.5],[-89619.1,-208010.7],[-89590.6,-208013.09],[-89590.7,-208028.8],[-89593.3,-208044.09],[-89593.8,-208057.09],[-89556.2,-208062.09],[-89527.9,-208062.59],[-89527.3,-208048],[-89555.8,-208049.41],[-89554.4,-208027.91],[-89595.8,-208072.2]];
  const found=buildings.filter(({pts:[x,z]})=>first.some(([a,b])=>Math.hypot(a-x,b-z)<.04));
  assert.equal(found.length,first.length);
  const raw=encodeChunk(tx,tz,found,[]);
  const a=await render(raw,dem,route,'near'),b=await render(raw,dem,route,'mid');
  const prev=await render(raw,dem,homes,'near');
  assert.deepEqual(a.wall,b.wall);
  assert.ok(!b.coll&&!b.det);
  assert.equal(a.coll.length,first.length);
  for(const p of a.coll){
    assert.ok(p.pts.every(Number.isFinite)&&p.top>44&&p.top<57);
  }
  const cost=({wall,det})=>{
    const data=[wall,det].filter(Boolean).flatMap(g=>[g.pos,g.norm,g.col,g.uv,g.detail,g.idx]);
    assert.ok(data.every(a=>a.every(Number.isFinite)));
    return [data.reduce((b,a)=>b+a.byteLength,0),(wall.idx.length+(det?.idx.length||0))/3];
  };
  const [size,tris]=cost(a),[old,count]=cost(prev);
  assert.ok(size>old&&size-old<(tz===-417?120000:90000)&&tris>count&&tris-count<(tz===-417?1100:840));
  const tile=encodeChunk(tx,tz,buildings,[]);
  const street=await render(tile,dem,route,'near'),was=await render(tile,dem,homes,'near');
  const [net,n]=cost(street),[prior,m]=cost(was);
  assert.equal(net-prior,size-old);
  assert.equal(n-m,tris-count);
  for(const item of found){
    const pts=item.pts.slice();
    pts[6]+=1.11;
    for(const house of [{...item,flags:item.flags^8},{...item,pts}]){
      const raw=encodeChunk(tx,tz,[house],[]);
      const next=await render(raw,dem,route,'near');
      const standard=await render(raw,dem,homes,'near');
      assert.deepEqual(next.wall,standard.wall);
      assert.deepEqual(next.det,standard.det);
      assert.deepEqual(next.coll,standard.coll);
    }
  }
  console.log('Sunchon houses',tz,tris-count,'triangles and',size-old,'bytes added');
}
async function verifyRajin(w,atlas,render){
  const tx=588,tz=-1040,route=w.north.walls(tx,tz);
  assert.equal(route,martWalls);
  for(const [i,j]of [[0,-1],[-1,0],[1,0],[0,1]]){
    assert.equal(w.north.walls(tx+i,tz+j),facade(atlas,tx+i,tz+j));
    assert.notEqual(w.north.walls(tx+i,tz+j),route);
  }
  const {buildings}=decodeChunk((await w.buildChunk(tx,tz)).raw);
  const dem=await w.buildTerrain(tx>>1,tz>>1);
  const found=buildings.filter(({pts:[x,z]})=>Math.hypot(x-294366.6875,z+519847.90625)<.035);
  assert.equal(found.length,1);
  const raw=encodeChunk(tx,tz,found,[]);
  const a=await render(raw,dem,route,'near'),b=await render(raw,dem,route,'mid');
  const prev=await render(raw,dem,homes,'near');
  assert.deepEqual(a.wall,b.wall);
  assert.ok(!b.coll&&!b.det);
  assert.equal(a.coll.length,32);
  for(const p of a.coll){
    assert.ok(p.pts.every(Number.isFinite)&&p.top>21&&p.top<35);
  }
  const cost=({wall,det})=>{
    const data=[wall,det].filter(Boolean).flatMap(g=>[g.pos,g.norm,g.col,g.uv,g.detail,g.idx]);
    assert.ok(data.every(a=>a.every(Number.isFinite)));
    return [data.reduce((b,a)=>b+a.byteLength,0),(wall.idx.length+(det?.idx.length||0))/3];
  };
  const [size,tris]=cost(a),[old,count]=cost(prev);
  assert.ok(size>old&&size-old<540000&&tris>count&&tris-count<5000);
  const tile=encodeChunk(tx,tz,buildings,[]);
  const street=await render(tile,dem,route,'near'),was=await render(tile,dem,homes,'near');
  const [net,n]=cost(street),[prior,m]=cost(was);
  assert.equal(net-prior,size-old);
  assert.equal(n-m,tris-count);
  for(const item of found){
    const pts=item.pts.slice();
    pts[6]+=1.11;
    for(const model of [{...item,flags:item.flags^8},{...item,pts}]){
      const raw=encodeChunk(tx,tz,[model],[]);
      const next=await render(raw,dem,route,'near');
      const standard=await render(raw,dem,homes,'near');
      assert.deepEqual(next.wall,standard.wall);
      assert.deepEqual(next.det,standard.det);
      assert.deepEqual(next.coll,standard.coll);
    }
  }
  console.log('Rajin Market',tx,tris-count,'triangles and',size-old,'bytes added');
}
async function verifyChonsam(w,atlas,render,tx){
  const tz=-334,route=w.north.walls(tx,tz);
  assert.equal(route,chonsamWalls);
  for(const [i,j]of [[0,-1],[-1,0],[1,0],[0,1]]){
    assert.equal(w.north.walls(tx+i,tz+j),facade(atlas,tx+i,tz+j));
    if(j||tx+i<89||tx+i>90)assert.notEqual(w.north.walls(tx+i,tz+j),route);
  }
  const {buildings}=decodeChunk((await w.buildChunk(tx,tz)).raw);
  const dem=await w.buildTerrain(tx>>1,tz>>1);
  const first=tx===89?
    [[44968.1,-166613.5],[44976.7,-166596.41],[44985.3,-166580.09]]:
    [[44993.6,-166563.7],[45000.3,-166545.5],[45010,-166528.5],[45020.1,-166509.2]];
  const found=buildings.filter(({pts:[x,z]})=>first.some(([a,b])=>Math.hypot(a-x,b-z)<.04));
  assert.equal(found.length,first.length);
  const raw=encodeChunk(tx,tz,found,[]);
  const a=await render(raw,dem,route,'near'),b=await render(raw,dem,route,'mid');
  const prev=await render(raw,dem,homes,'near');
  assert.deepEqual(a.wall,b.wall);
  assert.ok(!b.coll&&!b.det);
  assert.equal(a.coll.length,first.length*2);
  for(const p of a.coll){
    assert.ok(p.pts.every(Number.isFinite)&&p.top>11&&p.top<15);
  }
  const cost=({wall,det})=>{
    const data=[wall,det].filter(Boolean).flatMap(g=>[g.pos,g.norm,g.col,g.uv,g.detail,g.idx]);
    assert.ok(data.every(a=>a.every(Number.isFinite)));
    return [data.reduce((b,a)=>b+a.byteLength,0),(wall.idx.length+(det?.idx.length||0))/3];
  };
  const [size,tris]=cost(a),[old,count]=cost(prev);
  assert.ok(size>old&&size-old<41000&&tris>count&&tris-count<418);
  const tile=encodeChunk(tx,tz,buildings,[]);
  const street=await render(tile,dem,route,'near'),was=await render(tile,dem,homes,'near');
  const [net,n]=cost(street),[prior,m]=cost(was);
  assert.equal(net-prior,size-old);
  assert.equal(n-m,tris-count);
  for(const item of found){
    const pts=item.pts.slice();
    pts[6]+=1.11;
    for(const house of [{...item,flags:item.flags^8},{...item,pts}]){
      const raw=encodeChunk(tx,tz,[house],[]);
      const next=await render(raw,dem,route,'near');
      const standard=await render(raw,dem,homes,'near');
      assert.deepEqual(next.wall,standard.wall);
      assert.deepEqual(next.det,standard.det);
      assert.deepEqual(next.coll,standard.coll);
    }
  }
  console.log('Chonsam houses',tx,tris-count,'triangles and',size-old,'bytes added');
}
async function verifyJangchon(w,atlas,build){
  const tx=-201,tz=-316;
  assert.equal(w.north.walls(tx,tz),jangchon);
  for(const [x,z] of [[-201,-315],[-202,-316],[-200,-316],[-201,-317]]){
    assert.equal(w.north.walls(x,z),facade(atlas,x,z));
    assert.notEqual(w.north.walls(x,z),jangchon);
  }
  const {buildings}=decodeChunk((await w.buildChunk(tx,tz)).raw);
  const dem=await w.buildTerrain(tx>>1,tz>>1);
  const target=buildings.filter(({pts:[x,z],k,h})=>k===2 && x> -100220 && x< -100098 &&
    z> -157694 && z< -157498 && [3.5,5,8.5,11.5].includes(h));
  assert.deepEqual([3.5,5,8.5,11.5].map(h=>target.filter(b=>b.h===h).length),[30,30,11,3]);
  for(const b of target){
    assert(b.hEst);
    assert.equal(b.flags,64+4*(b.h>5?6:11));
  }
  const raw=encodeChunk(tx,tz,target,[]);
  const near=await build(raw,dem,jangchon,'near'),mid=await build(raw,dem,jangchon,'mid');
  const plain=await build(raw,dem,homes,'near');
  const records=r=>r.coll.map(({pts,k,top})=>({pts,k,top}));
  assert.deepEqual(records(near),records(plain));
  assert(near.coll.every(c=>c.ridge && !c.ridge[7] && c.win));
  assert.deepEqual(near.wall,mid.wall);
  assert(!mid.det && !mid.coll);
  let tris=0,bytes=0;
  for(const mesh of [near.wall,near.det]){
    for(const a of [mesh.pos,mesh.norm,mesh.col,mesh.uv,mesh.detail,mesh.idx]){
      assert(a.every(Number.isFinite));
      bytes+=a.byteLength;
    }
    assert(mesh.idx.every(i=>i*3<mesh.pos.length));
    tris+=mesh.idx.length/3;
  }
  assert(tris<26500 && bytes<2700000,'farm lane geometry budget');
  const panes=near.wall.detail.filter(v=>v===7020);
  assert.equal(panes.length,near.coll.reduce((sum,c)=>sum+4*c.win,0));
  // At arm's length the shader opens the flat facade. The lining should
  // remain in front of the plaster even on these remote float32 tiles.
  const {detail,pos,norm,uv}=near.wall;
  for(let i=0;i<detail.length;i++)if(detail[i]===7020){
    assert.equal(detail[i-4],5000,'inner pane behind the opening');
    const j=i*3;
    const offset=(pos[j]-pos[j-12])*norm[j]+(pos[j+2]-pos[j-10])*norm[j+2];
    assert(offset>.012 && offset<.055,'lining clear of the glass');
    const block=Math.floor(uv[i*2+1]/512),row=Math.floor(uv[i*2+1])-block*512-16;
    assert(block%2===1 && row>=0 && row<=2,'residential night lighting');
  }
  for(const h of [3.5,5,8.5,11.5]){
    const b=target.find(b=>b.h===h);
    const one=await build(encodeChunk(tx,tz,[b],[]),dem,jangchon,'near');
    const {pos}=one.det;
    let peak=-Infinity;
    for(let i=1;i<pos.length;i+=3)peak=Math.max(peak,pos[i]-one.coll[0].top);
    assert(h===3.5 ? peak<.12 : peak>1.32 && peak<1.42,'tank above ridge only on dwellings');
    const remapped=encodeChunk(tx,tz,[{...b,flags:4*3}],[]);
    const normal=await build(remapped,dem,homes,'near');
    assert.deepEqual((await build(remapped,dem,jangchon,'near')).wall,normal.wall);
  }
  const pin=atlas.places.find(a=>a[0]==='장천리 농장마을');
  assert.equal(pin[1],'Jangchon-ri Farm Village');
  const [x,z]=w.north.view(pin[0],-100140.91,-157610.52);
  assert(Math.hypot(x+100129.2,z+157600.3)<.08,'arrival beside the blue roofs');
  console.log('Jangchon',near.coll.length,'buildings',tris,'near triangles',bytes,'bytes');
}

async function verifyChanggwang(w,render){
  const tx=-219,tz=-321,route=w.north.walls(tx,tz);
  assert.equal(route,restaurantBlock);
  const {buildings}=decodeChunk((await w.buildChunk(tx,tz)).raw);
  const dem=await w.buildTerrain(tx>>1,tz>>1);
  const found=buildings.filter(({pts:[x,z]})=>Math.hypot(x+109513.7,z+160149)<.04||
    Math.hypot(x+109506.6,z+160181.6)<.04);
  assert.equal(found.length,2);
  const raw=encodeChunk(tx,tz,found,[]);
  const a=await render(raw,dem,route,'near'),b=await render(raw,dem,route,'mid');
  const prev=await render(raw,dem,shops,'near');
  assert.deepEqual(a.wall,b.wall);
  assert(!b.coll&&!b.det);
  const base=a.coll.find(p=>p.k===0),block=a.coll.find(p=>p.k===1);
  assert.equal(a.coll.length,7);
  assert.ok(base.pts.length>140&&block.pts.length>94);
  assert.ok(base.win>19&&block.win>1400&&a.coll.filter(c=>c.win).length===2);
  assert.ok(Math.abs(base.top-19.16)<.01&&block.top===67);
  assert.ok(a.coll.filter(p=>p.top>69).length===5);
  const cost=({wall,det})=>{
    const data=[wall,det].flatMap(g=>[g.pos,g.norm,g.col,g.uv,g.detail,g.idx]);
    assert.ok(data.every(a=>a.every(Number.isFinite)));
    return [data.reduce((b,a)=>b+a.byteLength,0),(wall.idx.length+det.idx.length)/3];
  };
  const [size,tris]=cost(a),[old,count]=cost(prev);
  assert.ok(size-old<299000&&tris-count<2800);
  for(const item of found){
    const raw=encodeChunk(tx,tz,[{...item,flags:item.flags^8}],[]);
    const next=await render(raw,dem,route,'near');
    const standard=await render(raw,dem,shops,'near');
    assert.deepEqual(next.wall,standard.wall);
    assert.deepEqual(next.det,standard.det);
    assert.deepEqual(next.coll,standard.coll);
  }
  console.log('Changgwang Street, five cores and two walls',tris-count,'extra triangles',size-old,'extra bytes');
}

async function verifyPhungdok(w,atlas,render){
  const tx=-191,tz=-400,route=w.north.walls(tx,tz);
  assert.equal(route,phungdokBlock);
  for(const [i,j]of [[0,-1],[-1,0],[1,0],[0,1]]){
    assert.equal(w.north.walls(tx+i,tz+j),facade(atlas,tx+i,tz+j));
    assert.notEqual(w.north.walls(tx+i,tz+j),route);
  }
  const {buildings}=decodeChunk((await w.buildChunk(tx,tz)).raw);
  const dem=await w.buildTerrain(tx>>1,tz>>1);
  const first=[[-95041.3,-199635.8],[-95028.5,-199647.6],
    [-95068.4,-199650.9],[-95054.2,-199660.7]];
  const found=buildings.filter(({pts:[x,z]})=>first.some(([a,b])=>Math.hypot(a-x,b-z)<.04));
  assert.equal(found.length,4);
  const raw=encodeChunk(tx,tz,found,[]);
  const a=await render(raw,dem,route,'near'),b=await render(raw,dem,route,'mid');
  const prev=await render(raw,dem,homes,'near');
  assert.deepEqual(a.wall,b.wall);
  assert.ok(!b.coll&&!b.det);
  assert.equal(a.coll.length,4);
  for(const p of a.coll){
    assert.equal(p.k,2);assert.equal(p.pts.length,8);
    assert.ok(p.top>50.48&&p.top<51.61);
    assert.equal(p.proceduralFacade,0);
  }
  const cost=({wall,det})=>{
    const data=[wall,det].filter(Boolean).flatMap(g=>[g.pos,g.norm,g.col,g.uv,g.detail,g.idx]);
    assert.ok(data.every(a=>a.every(Number.isFinite)));
    return [data.reduce((b,a)=>b+a.byteLength,0),(wall.idx.length+(det?.idx.length||0))/3];
  };
  const [size,tris]=cost(a),[old,count]=cost(prev);
  assert.ok(size<old&&tris<count);
  for(const item of found){
    const pts=item.pts.slice();
    pts[6]+=.25;
    for(const house of [{...item,flags:item.flags^8},{...item,pts}]){
      const raw=encodeChunk(tx,tz,[house],[]);
      const next=await render(raw,dem,route,'near');
      const standard=await render(raw,dem,homes,'near');
      assert.deepEqual(next.wall,standard.wall);
      assert.deepEqual(next.det,standard.det);
      assert.deepEqual(next.coll,standard.coll);
    }
  }
  console.log('Phungdok-ri, four shells',count-tris,'triangles and',old-size,'bytes saved');
}
async function verifyUpperSlope(w,atlas,render){
  const tx=232,tz=-941,route=w.north.walls(tx,tz);
  assert.equal(route,pegaeSummit);
  for(const [i,j]of [[0,-1],[-1,0],[1,0],[0,1]]){
    assert.equal(w.north.walls(tx+i,tz+j),facade(atlas,tx+i,tz+j));
    assert.notEqual(w.north.walls(tx+i,tz+j),route);
  }
  const {buildings}=decodeChunk((await w.buildChunk(tx,tz)).raw);
  const dem=await w.buildTerrain(tx>>1,tz>>1);
  const first=[[116485.797,-470153],[116411,-470139.906],[116404.898,-470128.094],
    [116441.797,-470080.906],[116424.797,-470125.5]];
  const found=buildings.filter(({pts:[x,z]})=>first.some(([a,b])=>Math.hypot(a-x,b-z)<.04));
  assert.equal(found.length,5);
  const raw=encodeChunk(tx,tz,found,[]);
  const a=await render(raw,dem,route,'near'),b=await render(raw,dem,route,'mid');
  const prev=await render(raw,dem,homes,'near');
  assert.deepEqual(a.wall,b.wall);
  assert.ok(!b.coll&&!b.det);
  assert.equal(a.coll.length,5);
  for(const p of a.coll){
    assert.ok(p.pts.every(Number.isFinite)&&p.top>1594&&p.top<1631);
  }
  const cost=({wall,det})=>{
    const data=[wall,det].filter(Boolean).flatMap(g=>[g.pos,g.norm,g.col,g.uv,g.detail,g.idx]);
    assert.ok(data.every(a=>a.every(Number.isFinite)));
    return [data.reduce((b,a)=>b+a.byteLength,0),(wall.idx.length+(det?.idx.length||0))/3];
  };
  const [size,tris]=cost(a),[old,count]=cost(prev);
  assert.ok(size>old&&size-old<30000&&tris>count&&tris-count<310);
  const tile=encodeChunk(tx,tz,buildings,[]);
  const street=await render(tile,dem,route,'near'),was=await render(tile,dem,homes,'near');
  const [net,n]=cost(street),[prior,m]=cost(was);
  assert.equal(net-prior,size-old);
  assert.equal(n-m,tris-count);
  for(const item of found){
    const pts=item.pts.slice();
    pts[6]+=.25;
    for(const house of [{...item,flags:item.flags^8},{...item,pts}]){
      const raw=encodeChunk(tx,tz,[house],[]);
      const next=await render(raw,dem,route,'near');
      const standard=await render(raw,dem,homes,'near');
      assert.deepEqual(next.wall,standard.wall);
      assert.deepEqual(next.det,standard.det);
      assert.deepEqual(next.coll,standard.coll);
    }
  }
  console.log('Pegaebong, five upper lodges',tris-count,'triangles and',size-old,'bytes added');
}
async function verifyPegaebong(w,atlas,render){
  const tx=234,tz=-941,route=w.north.walls(tx,tz);
  assert.equal(route,pegaeBlock);
  for(const [i,j]of [[0,-1],[-1,0],[1,0],[0,1]]){
    assert.equal(w.north.walls(tx+i,tz+j),facade(atlas,tx+i,tz+j));
    assert.notEqual(w.north.walls(tx+i,tz+j),route);
  }
  const {buildings}=decodeChunk((await w.buildChunk(tx,tz)).raw);
  const dem=await w.buildTerrain(tx>>1,tz>>1);
  const first=[[117236.703,-470067.188],[117243,-470024.5],[117298.297,-470052.688]];
  const found=buildings.filter(({pts:[x,z]})=>first.some(([a,b])=>Math.hypot(a-x,b-z)<.04));
  assert.equal(found.length,3);
  const raw=encodeChunk(tx,tz,found,[]);
  const a=await render(raw,dem,route,'near'),b=await render(raw,dem,route,'mid');
  const prev=await render(raw,dem,shops,'near');
  assert.deepEqual(a.wall,b.wall);
  assert.ok(!b.coll&&!b.det);
  assert.equal(a.coll.length,9);
  assert.ok(a.coll.some(p=>p.pts.length===24));
  for(const p of a.coll){
    assert.ok(p.pts.every(Number.isFinite)&&p.top>1399&&p.top<1420);
  }
  const cost=({wall,det})=>{
    const data=[wall,det].filter(Boolean).flatMap(g=>[g.pos,g.norm,g.col,g.uv,g.detail,g.idx]);
    assert.ok(data.every(a=>a.every(Number.isFinite)));
    return [data.reduce((b,a)=>b+a.byteLength,0),(wall.idx.length+(det?.idx.length||0))/3];
  };
  const [size,tris]=cost(a),[old,count]=cost(prev);
  assert.ok(size-old<160000&&tris-count<1500);
  const tile=encodeChunk(tx,tz,buildings,[]);
  const street=await render(tile,dem,route,'near'),was=await render(tile,dem,shops,'near');
  const [net,n]=cost(street),[prior,m]=cost(was);
  assert.equal(net-prior,size-old);
  assert.equal(n-m,tris-count);
  for(const item of found){
    const pts=item.pts.slice();
    pts[6]+=.25;
    for(const house of [{...item,flags:item.flags^8},{...item,pts}]){
      const raw=encodeChunk(tx,tz,[house],[]);
      const next=await render(raw,dem,route,'near');
      const standard=await render(raw,dem,shops,'near');
      assert.deepEqual(next.wall,standard.wall);
      assert.deepEqual(next.det,standard.det);
      assert.deepEqual(next.coll,standard.coll);
    }
  }
  console.log('Pegaebong, three shells',tris-count,'triangles and',size-old,'bytes added');
}
export async function verifyCounters(w,atlas,manifest) {
  assert.deepEqual(atlas.fronts,counters.map(([tx,tz])=>[tx,tz]));
  let out,total=0,triangles=0;
  const types=new Set(),failures=[];
  const save=globalThis.self;
  globalThis.self={postMessage(m){out=m;}};
  try {
    await import('../../src/chunk-worker.js?northStores');
    await self.onmessage({data:{type:'init',grid:manifest.grid,tables:WORKER_TABLES,roofPalette:ROOF_PALETTE}});
    const render=async(buffer,demBuf,walls,lod)=>{
      out=null;
      await self.onmessage({data:{type:'build',buffer,demBuf,walls,lod}});
      assert.equal(out?.type,'built',out?.message);
      return out;
    };
    await verifyRyongrim(w,atlas,render);
    await verifyKangbuk(w,atlas,render);
    await verifySuyang(w,atlas,render);
    await verifyHotel(w,atlas,render,-225,-106,haeju,-112141,-52683.4,18,175);
    await verifyPohang(w,render);
    {
      const tx=566,tz=-1012;
      assert.equal(w.north.walls(tx,tz),raksanBlock);
      assert.equal(facade(atlas,tx,tz),raksanBlock);
      const raw=(await w.buildChunk(tx,tz)).raw;
      const {buildings,roads}=decodeChunk(raw);
      const house=buildings.find(b=>b.k===2&&b.flags===84&&b.hEst&&
        b.pts[0]===283209.5&&b.pts[1]===-505715);
      assert.ok(house);
      function point(u,v){
        return roads.some(({pts})=>{
          for(let i=0;i<pts.length;i+=2){
            if(Math.hypot(pts[i]-283210-u,pts[i+1]+505700-v)<.05)return true;
          }
        });
      }
      assert.ok(point(-23.2,-3.3)&&point(24.3,-7.4)&&point(104,-83.7));
      assert.ok(!point(112.5,-82.6));
      const dem=await w.buildTerrain(tx>>1,tz>>1);
      const one=encodeChunk(tx,tz,[house],[]);
      const near=await render(one,dem,raksanBlock,'near');
      const mid=await render(one,dem,raksanBlock,'mid');
      assert.deepEqual(near.wall,mid.wall);
      assert(!mid.det&&!mid.coll);
      assert.equal(near.coll.length,1);
      assert.ok(near.coll[0].win>0&&near.coll[0].proceduralFacade===0);
      // Tiles and joinery are on the shared lane mesh. The single
      // building must not allocate a second set in the near worker.
      assert.ok(!near.det);
      const pack=near.wall;
      assert.ok(pack.pos.every(Number.isFinite)&&pack.norm.every(Number.isFinite));
      assert.ok(pack.idx.length&&pack.idx.every(i=>i*3<pack.pos.length));
    }
    {
      const tx=-456,tz=-565;
      assert.equal(w.north.walls(tx,tz),riverWalls);
      assert.equal(facade(atlas,tx,tz),riverWalls);
      const {buildings}=decodeChunk((await w.buildChunk(tx,tz)).raw);
      const dem=await w.buildTerrain(tx>>1,tz>>1);
      for(const [x,z,windows] of [[-227799.8,-282409.91,55],[-227867,-282371.59,20]]){
        const hall=buildings.find(b=>b.k===2&&b.flags===28&&b.hEst&&
          Math.hypot(b.pts[0]-x,b.pts[1]-z)<.066);
        assert.ok(hall);
        const raw=encodeChunk(tx,tz,[hall],[]);
        const near=await render(raw,dem,riverWalls,'near');
        const mid=await render(raw,dem,riverWalls,'mid');
        assert.deepEqual(near.wall,mid.wall);
        assert(!mid.det&&!mid.coll);
        assert.equal(near.coll.length,1);
        assert.equal(near.coll[0].win,windows);
        assert.equal(near.coll[0].proceduralFacade,0);
        for(const pack of [near.wall,near.det]){
          assert.ok(pack.pos.every(Number.isFinite)&&pack.norm.every(Number.isFinite));
          assert.ok(pack.idx.length&&pack.idx.every(i=>i*3<pack.pos.length));
        }
      }
    }
    await verifyChanggwang(w,render);
    await verifyPhungdok(w,atlas,render);
    await verifyUpperSlope(w,atlas,render);
    await verifyPegaebong(w,atlas,render);
    await verifyNamphoRow(w,atlas,render);
    await verifyTaechon(w,atlas,render);
    await verifySchool(w,atlas,render);
    for(const tz of [-641,-640])await verifyRestaurant(w,atlas,render,tz);
    await verifyJogang(w,atlas,render);
    await verifyKumya(w,atlas,render);
    for(const tz of [-417,-416])await verifyRyonpho(w,atlas,render,tz);
    await verifyRajin(w,atlas,render);
    for(const tx of [89,90])await verifyChonsam(w,atlas,render,tx);
    await verifyJangchon(w,atlas,render);
    for(const [tx,tz,rows] of counters) {
      const walls=w.north.walls(tx,tz);
      assert.equal(walls,facade(atlas,tx,tz));
      const result=await w.buildChunk(tx,tz);
      const {buildings}=decodeChunk(result.raw);
      const demBuf=await w.buildTerrain(tx>>1,tz>>1);
      for(const row of rows){
        const match=buildings.filter(b=>row.slice(0,4).every((v,i)=>v===Math.round(b.pts[i]*10)));
        assert.equal(match.length,1,'Missing or ambiguous facade '+row);
        const b=match[0];
        assert.ok(Math.abs(row[4])*2<=b.pts.length);
        const buffer=encodeChunk(tx,tz,match,[]);
        const build=async(walls,lod='near')=>{
          out=null;
          await self.onmessage({data:{type:'build',buffer,lod,walls,demBuf}});
          assert.equal(out.type,'built',out.message);
          return out;
        };
        const plain=await build(homes),shop=await build(shops),mid=await build(shops,'mid');
        if(walls===tongchonBlock){
          assert.deepEqual(row,[805611,-1539518,805613,-1539478,10,'shop']);
          const east=buildings.find(q=>q.pts.length===8&&Math.abs(q.pts[0]-80580.4)<.04&&
            Math.abs(q.pts[1]+153931.6)<.04);
          assert.ok(east&&east.k===3&&east.hEst&&east.flags===24);
          for(const [house,n,count] of [[b,72,38],[east,108,8]]){
            const one=encodeChunk(tx,tz,[house],[]);
            const near=await render(one,demBuf,walls,'near');
            const far=await render(one,demBuf,walls,'mid');
            assert.deepEqual(near.wall,far.wall);
            assert.ok(!far.det&&!far.coll&&!near.det);
            assert.equal(near.coll.length,1);
            assert.equal(near.coll[0].pts.length,count);
            assert.equal(near.coll[0].win,n);
            assert.equal(near.wall.detail.filter(v=>v===7020).length,n*4);
            for(const a of [near.wall.pos,near.wall.norm])assert.ok(a.every(Number.isFinite));
            // Leave a measured building on the standard frontage path.
            const raw=encodeChunk(tx,tz,[{...house,hEst:false}],[]);
            const a=await render(raw,demBuf,walls,'near'),c=await render(raw,demBuf,shops,'near');
            assert.deepEqual(a.wall,c.wall);assert.deepEqual(a.coll,c.coll);
            assert.deepEqual(a.det,c.det);
          }
        }
        // The moored restaurant replaces this single estimated box.
        // Its doors, rails and treads load with the quay.
        if(walls===jangja){
          assert.deepEqual(row,[-343796,-3774010,-343605,-3773789,4,'meal']);
          assert.ok(b.hEst&&b.k===1&&b.flags===12&&b.h===16);
          const boat=await build(walls),far=await build(walls,'mid');
          assert.deepEqual(boat.wall,far.wall);
          assert.notDeepEqual(boat.wall.idx,shop.wall.idx);
          assert.ok(boat.wall.idx.length>3*350);
          assert.ok(!boat.det&&!far.det&&boat.coll.length===0&&!far.coll);
          assert.equal(boat.shop,null);
          // The visible hull goes below water and above the top deck.
          // Restore the ordinary shop if a measured height arrives.
          const ys=boat.wall.pos.filter((_,i)=>i%3===1);
          assert.ok(Math.min(...ys)<276&&Math.max(...ys)>283);
          const measured=encodeChunk(tx,tz,[{...b,hEst:false}],[]);
          const a=await render(measured,demBuf,walls,'near');
          const c=await render(measured,demBuf,shops,'near');
          assert.deepEqual(a.wall,c.wall);
          assert.deepEqual(a.coll,c.coll);
          assert.deepEqual(a.det,c.det);
        }
        // Keep testing the standard shop over its ordinary wall below.
        // On Chongbong Street the actual worker also draws apartments.
        // Window counts and shop heights can differ from the generic block.
        if(walls===samjiyon){
          const near=await build(walls),far=await build(walls,'mid');
          assert.deepEqual(near.wall,far.wall);
          assert(!far.det && !far.coll);
          assert.equal(near.shop,null);
          assert.ok(near.det.detail.includes(5000),'painted shop on '+row);
          assert.ok(near.det.detail.includes(6000),'shop window on '+row);
          const local=structuredClone(near.coll),ordinary=structuredClone(shop.coll);
          assert.deepEqual(local[0].pts,ordinary[0].pts);
          assert.equal(local[0].top,ordinary[0].top);
          assert.deepEqual(local.frontages?.get(local[0].pts),ordinary.frontages?.get(ordinary[0].pts));
        }
        assert.equal(shop.shop,null);
        // A structured clone must preserve the association to this exact
        // ring even when multiple buildings share an edge or a cell.
        const coll=structuredClone(shop.coll);
        if(b.k===1 || b.k===2){
          assert.equal(coll.frontages?.size,1);
          const [edge,halfWidth]=coll.frontages.get(coll.find(item=>item.k===b.k).pts);
          assert.equal(edge,Math.abs(row[4])-1);
          assert(halfWidth>2 && halfWidth<=5.4);
        } else assert.equal(coll.frontages,undefined);
        const {frontages,...records}=shop.coll;
        assert.deepEqual(records,{...plain.coll});
        assert.deepEqual(shop.wall,plain.wall);
        assert(!mid.det);
        const added=((shop.det?.idx.length||0)-(plain.det?.idx.length||0))/3;
        if(added<=30)failures.push([row,b.h,b.k]);
        for(const f of [shop.det?.pos,shop.det?.norm,shop.det?.col])if(f)assert(f.every(Number.isFinite));
        // Check the actual packed GPU positions, including distant northern
        // cells where sub-centimetre details can collapse in Float32.
        const {pos,idx}=shop.det;
        for(let i=(plain.det?.idx.length||0);i<idx.length;i+=3){
          const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
          const x=pos[b]-pos[a],y=pos[b+1]-pos[a+1],z=pos[b+2]-pos[a+2];
          const u=pos[c]-pos[a],v=pos[c+1]-pos[a+1],w=pos[c+2]-pos[a+2];
          if(x*v===y*u && y*w===z*v && z*u===x*w)failures.push(['flat',row,i]);
        }
        types.add(row[5]);total++;triangles+=added;
      }
    }
  }finally{
    if(save===undefined)delete globalThis.self;
    else globalThis.self=save;
  }
  console.log('KP storefronts',total,'types',types.size,'extra triangles',triangles);
  assert.deepEqual(failures,[]);
  assert.ok(total>160 && types.size>=15);
}
