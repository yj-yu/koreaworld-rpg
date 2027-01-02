// Headless PC checks. --all visits every source position in the isolated
// physics worker. --paint also exercises the original canvas in Chromium.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inflateRawSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {ChunkCollider} from '../src/streamer.js';
import {seatCells} from '../public/app-ext/north-world.js';
import {readModel} from '../tools/pc/gltf.mjs';
import {encodeMesh} from '../tools/pc/ue-mesh.mjs';
import {surfaceCoordinates,encodeTexture} from '../tools/pc/ue-textures.mjs';
import {openGround} from '../tools/pc/world/ground.mjs';
import {hasParkSites} from '../tools/pc/world/park-fixtures.mjs';
import {benchAsset,stoneAsset} from '../tools/pc/world/park-seats.mjs';
import {northSeatArt} from '../tools/pc/world/north-seat-art.mjs';
import {northSeatAssets,northSeatContacts,northSeatModels,hasNorthSeats,northSeats}
  from '../tools/pc/world/north-seats.mjs';

const all=process.argv.includes('--all'),paint=process.argv.includes('--paint');
const rows=JSON.parse(inflateRawSync(readFileSync(new URL('../public/north/park-seats.bin',import.meta.url))));
const tile=([x,z])=>Math.floor(x/100000)+','+Math.floor(z/100000);
const tiles=Object.groupBy(rows,tile);
const close=(a,b,tolerance=1e-7)=>assert.ok(Math.abs(a-b)<=tolerance,a+' differs from '+b);
assert.deepEqual([0,1].map(i=>rows.filter(r=>r[4]===i).length),[160,29]);
assert.deepEqual(new Set(rows.map(([x,z])=>Math.floor(x/50000)*65536+Math.floor(z/50000))),seatCells);
assert.equal(Object.keys(tiles).length,21);
assert.equal(hasNorthSeats(0,0),false);
assert.deepEqual(await northSeats(0,0),[]);

// A late module load must not reattach a collider after departure.
const collider=new ChunkCollider(),providers=[],interact={register:p=>providers.push(p)};
const seats=northSeatContacts(collider,interact);
const [x0,z0]=rows[0].map(v=>v/100);
const late=seats.move(x0,z0);
seats.move(0,0);
await late;
assert.equal(collider.extra.length,0);
assert.equal(providers.length,0);
const before=globalThis.__game,pos={};
try {
  globalThis.__game={st:{pos}};
  for(const [key,owned] of Object.entries(tiles)) {
    const [tx,tz]=key.split(',').map(Number);
    assert.ok(hasNorthSeats(tx,tz));
    assert.ok(!hasParkSites(tx,tz),'Review overlap with southern park props');
    const instances=await northSeats(tx,tz);
    assert.equal(instances.length,owned.length);
    for(const [i,[u,v,h,angle,kind]] of owned.entries()) {
      const p=instances[i],x=u/100,z=v/100,y=h/100,t=angle*Math.PI/18000;
      assert.equal(p.asset,northSeatAssets[kind]);
      assert.deepEqual(p.location,[tz*100000-v,u-tx*100000,h]);
      assert.deepEqual(p.scale,[1,1,1]);
      assert.equal(p.yaw,angle/100);
      const fade=.84+Math.abs((u*19+v*31)%17)*.01;
      assert.deepEqual(p.fixtureTint,[fade,fade,kind?fade:fade*.98].map(v=>Math.fround(v)*255));
      await seats.move(x,z);
      await seats.move(x,z);
      assert.equal(providers.length,1);
      assert.equal(collider.extra.length,rows.filter(r=>(r[0]-u)**2+(r[1]-v)**2<=22000**2).length);
      const hit=collider.push({x,z},.35,y+.5)?.b;
      assert.ok(hit);
      close(hit.low,y-.14);
      close(hit.top,y+(kind?.902:.62));
      const front={x:x-.72*Math.sin(t),z:z+.72*Math.cos(t)};
      assert.ok(!collider.push({...front},.35,y+.5));
      pos.y=y;
      const near=[];
      providers[0].near(front.x,front.z,near);
      if(kind) {
        assert.ok(!near.some(p=>Math.hypot(p.x-x,p.z-z)<.04));
        continue;
      }
      const [seat]=near;
      assert.equal(seat?.kind,'seat');
      close(seat.seatHeight,.45);
      close(seat.x,x-.035*Math.sin(t));
      close(seat.z,z+.035*Math.cos(t));
      close(seat.y,y);
      close(seat.yaw,-t);
      const stand={x:seat.x,z:seat.z};
      assert.ok(collider.push(stand,.35,y+.5));
      assert.ok(!collider.push(stand,.35,y+.5));
    }
    seats.move(0,0);
    assert.equal(collider.extra.length,0);
    assert.deepEqual(await northSeats(tx,tz,instances),[]);
  }
  const [sample]=await northSeats(-110,-160);
  for(const asset of [benchAsset,stoneAsset]) {
    const other={...sample,asset};
    assert.equal((await northSeats(-110,-160,[other])).length,52);
    other.location=sample.location.slice();
    other.location[2]+=300;
    assert.equal((await northSeats(-110,-160,[other])).length,53);
  }
  const pending=seats.move(x0,z0);
  seats.close();
  await pending;
  const stale=[];
  providers[0].near(x0,z0,stale);
  assert.deepEqual(stale,[]);
  assert.equal(collider.extra.length,0);
}finally{
  seats.close();
  if(before===undefined)delete globalThis.__game;
  else globalThis.__game=before;
}

// Carry the exact vertex and index streams through the production GLB
// decoder and UE encoder. CanvasTexture's flip is applied exactly once.
async function models(paint) {
  const original=await northSeatModels();
  let bytes=0,sheet;
  try {
    const output=await northSeatArt(async(id,tier,entry,category,buffer)=>{
      assert.equal(entry.sha256,createHash('sha256').update(buffer).digest('hex'));
      assert.equal(tier,'base');
      assert.equal(category,'prop');
      const index=northSeatAssets.indexOf(id);
      const geometry=original[index].geometry;
      geometry.computeBoundingBox();
      close(geometry.boundingBox.max.y,index?.902:.45);
      const doc=await readModel(buffer,id),[node]=doc.getRoot().listNodes();
      const [prim]=node.getMesh().listPrimitives(),mat=prim.getMaterial(),coords=surfaceCoordinates(prim);
      assert.equal(!!mat.getBaseColorTexture(),paint,'Set CHROME_PATH for --paint');
      if(paint) {
        const png=mat.getBaseColorTexture().getImage();
        const texture=await encodeTexture(png,0,33071,33071);
        if(sheet)assert.deepEqual(texture,sheet);
        else sheet=texture;
      }
      const mesh=encodeMesh(node,prim,paint,coords);
      bytes+=mesh.length;
      const {position,color,uv}=geometry.attributes;
      assert.equal(mesh.readUInt32LE(4),position.count);
      assert.equal(mesh.readUInt32LE(8),geometry.index.count);
      assert.equal(geometry.index.count/3,index?492:132);
      for(let i=0;i<position.count;i++) {
        const read=k=>mesh.readFloatLE(16+(i*14+k)*4);
        close(read(0),-position.getZ(i)*100,1e-5);
        close(read(1),position.getX(i)*100,1e-5);
        close(read(2),position.getY(i)*100,1e-5);
        close(read(6),paint?uv.getX(i):0);
        close(read(7),paint?1-uv.getY(i):0);
        for(let k=0;k<3;k++)close(read(10+k),color.array[i*3+k]/255);
      }
      for(let i=0;i<geometry.index.count;i++)
        assert.equal(mesh.readUInt32LE(16+(position.count*14+i)*4),geometry.index.array[i]);
      return {parts:[{}]};
    },{paint});
    assert.deepEqual(output.map(m=>m.id),northSeatAssets);
    assert.ok(output.every(m=>m.variants[0].parts[0].fixtureTint));
    return {bytes,texture:sheet?.length??0};
  }finally{for(const {geometry} of original)geometry.dispose();}
}
const base=await models(false),painted=paint?await models(true):undefined;

// Compare the ground probes used by scripts/north/park-seats.mjs on
// the loaded PC terrain, never deriving a collider from the render mesh.
const selected=all?rows:['-110,-160','118,-470','293,-520'].map(k=>tiles[k][0]);
const ground=await openGround();
let drift=0;
try {
  for(const [u,v,h,angle,kind] of [...selected,selected[0]]) {
    const x=u/100,z=v/100,t=angle*Math.PI/18000,c=Math.cos(t),s=Math.sin(t);
    await ground.load(x,z);
    const y=ground.surfaceAt(x,z),half=kind?.28:.912,depth=kind?.28:.32;
    const gap=Math.abs(y-h/100);
    drift=Math.max(drift,gap);
    assert.ok(gap<=.005001);
    const hit=ground.collider.push({x,z},.35,y+.5)?.b;
    assert.ok(hit);
    close(hit.top,h/100+(kind?.902:.62));
    const floor=[];
    for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++) {
      const a=x+(c*i*half-s*j*depth)/2,b=z+(s*i*half+c*j*depth)/2;
      const level=ground.surfaceAt(a,b);
      assert.ok(Math.abs(level-ground.heightAt(a,b))<=.065);
      assert.notEqual(ground.coverAt(a,b),3);
      assert.ok(!ground.collider.inTrafficLane(a,b,level));
      assert.ok(!ground.collider.push({x:a,z:b},.18,level+1.1));
      floor.push(level);
    }
    assert.ok(Math.max(...floor)-Math.min(...floor)<=.111);
    for(const sign of [-1,1]) {
      const a=x-sign*s*1.02,b=z+sign*c*1.02;
      assert.ok(Math.abs(ground.surfaceAt(a,b)-y)<=.28);
      assert.ok(!ground.collider.push({x:a,z:b},.32,y+.8));
    }
  }
}finally{ground.close();}
console.log('Northern parks', {tiles:Object.keys(tiles).length,placements:rows.length,
  ground:selected.length,maxGapMM:drift*1000,base,painted});
