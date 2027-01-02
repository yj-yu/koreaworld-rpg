// Fast protocol and boundary checks. Add --input <survey folder> --atlas
// <Unreal pack> to check local samples against the meshes they will use.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { Ray,Vector3 } from 'three';
import { anchorFrame,streetSight,surveyLayers,surveyLive } from '../tools/pc/world/survey-live.mjs';
import { actorSize,encodeFrame,frameSize } from '../tools/pc/world/protocol.mjs';
import { capabilities } from '../tools/pc/world/layers.mjs';
import { sceneBlock } from '../tools/pc/world/scenes.mjs';
import { places } from '../tools/pc/world/visits.mjs';
import { createWeatherSystem } from '../src/weather.js';
import { Scene } from 'three';
import { manifest } from '../tools/pc/world/terrain.mjs';

const eye={x:0,z:0},focus={x:0,z:6};
const open=streetSight({hits:()=>false},eye,focus);
const wall=side=>streetSight({hits:p=>p.x*side>1},eye,focus);
assert.ok(open>wall(-1));
assert.equal(wall(-1),wall(1));
assert.ok(wall(1)>streetSight({hits:p=>Math.abs(p.x)>1},eye,focus));
assert.equal(streetSight({hits:()=>false},eye,eye),-Infinity);

const original={schema:1,world:'seoulworld-rpg',units:'m',axes:['east','up','south'],tile:[7,-2],frame:1,
  player:{mode:'walk',position:[12,3,995],model:'kr-youth-m_16',yaw:0},
  camera:{position:[10,6,995],quaternion:[0,0,0,1],aspect:16/9,verticalFov:65},
  sky:{windowRates:[0,.1,.3,.4],tod:'noon',hour:14},
  actors:[[1,'traffic','sedan',15,3,990,0,2,1],[2,'citizen','kr-office-m_16',14,3,987,0,1,1]],
  fixtures:[[1,-98200,2100,300,1,0,1]]};
const shifted=anchorFrame(original,[6,-1]);
assert.equal(anchorFrame(original,[7,-2]),original);
assert.throws(()=>anchorFrame(original,[7,-4]),/Outside/);
assert.deepEqual(shifted.player.position,[1012,3,-5]);
assert.deepEqual(shifted.camera.position,[1010,6,-5]);
assert.deepEqual(shifted.actors.map(a=>a.slice(3,6)),[[1015,3,-10],[1014,3,-13]]);
assert.deepEqual(shifted.fixtures,[[1,1800,102100,300,1,0,1]]);
assert.deepEqual(original.fixtures,[[1,-98200,2100,300,1,0,1]]);
const base=encodeFrame(shifted,39,1),ack=Buffer.alloc(12);
assert.equal(surveyLayers(base,shifted),base);
await assert.rejects(surveyLive({place:'busan,unknown'}),/Invalid inspection selection/);
await assert.rejects(surveyLive({atlas:'.',output:'Visits'}),/dedicated local/);
ack.write('KXA1');ack.writeUInt32LE(capabilities.street,8);
assert.equal(surveyLayers(base,shifted,ack),base);
ack.writeUInt32LE(39,4);
assert.equal(surveyLayers(base,shifted,ack.subarray(0,11)),base);
const packet=surveyLayers(base,shifted,ack);
assert.equal(packet.toString('ascii',0,4),'KXL1');
assert.deepEqual(packet.subarray(16,16+base.length),base);
assert.equal(packet.readUInt32LE(8),1);
assert.equal(packet.toString('ascii',16+base.length,20+base.length),'STR1');
const labels=sceneBlock({flags:1,sky:0,key:0,rows:[[3,1,2,3,-35,30,210,0,0,0,1,1,1,1,1,.5]]});
assert.deepEqual(surveyLayers(base,{...shifted,labels},ack),packet);
ack.writeUInt32LE(capabilities.scene,8);
assert.equal(surveyLayers(base,{...shifted,labels},ack),base);
ack.writeUInt32LE(capabilities.street | capabilities.scene,8);
assert.equal(surveyLayers(base,{...shifted,fixtures:[],labels},ack),base);
const marked=surveyLayers(base,{...shifted,labels},ack);
assert.equal(marked.readUInt32LE(8),2);
assert.equal(marked.toString('ascii',packet.length,packet.length+4),'SGN1');
assert.deepEqual(marked.subarray(packet.length+8),labels);
ack.writeUInt32LE(capabilities.windows,8);
assert.equal(surveyLayers(base,shifted,ack).toString('ascii',16+base.length,20+base.length),'WIN1');
console.log('[PASS] Street, legacy and lighting readers, tile origin and unchanged game positions');

const {values:{input,atlas}}=parseArgs({options:{input:{type:'string'},atlas:{type:'string',default:'out/pc-ue/Unreal'}}});
const bytes=file=>readFileSync(file);
const digest=data=>createHash('sha256').update(data).digest('hex');
const checked=(file,expected)=>{
  const data=bytes(file);
  assert.equal(digest(data),expected);
  return data;
};
const vec=(buf,i)=>new Vector3(buf.readFloatLE(i),buf.readFloatLE(i+4),buf.readFloatLE(i+8));
const native=([x,y,z])=>new Vector3(-100*z,100*x,100*y);
const close=(a,b)=>assert.ok(a.distanceTo(b)<.05,'Wrong axes or frame origin');

// Test the actual packed triangles in Unreal centimetres. A line segment
// between a chase camera and the walker must not pass through a facade.
function obstructed(mesh,eye,target) {
  assert.equal(mesh.toString('ascii',0,4),'KWM1');
  const n=mesh.readUInt32LE(4),count=mesh.readUInt32LE(8),width=mesh.readUInt32LE(12);
  assert.equal(mesh.length,16+4*(width*n+count));
  const points=new Float32Array(mesh.buffer,mesh.byteOffset+16,width*n);
  const indices=new Uint32Array(mesh.buffer,mesh.byteOffset+16+4*width*n,count);
  const a=new Vector3(),b=new Vector3(),c=new Vector3(),hit=new Vector3();
  const min=eye.clone().min(target),max=eye.clone().max(target);
  const ray=new Ray(eye,target.clone().sub(eye).normalize());
  for (let i=0;i<count;i+=3) {
    a.fromArray(points,width*indices[i]);
    b.fromArray(points,width*indices[i+1]);
    c.fromArray(points,width*indices[i+2]);
    if (Math.min(a.x,b.x,c.x)>max.x || Math.max(a.x,b.x,c.x)<min.x ||
        Math.min(a.y,b.y,c.y)>max.y || Math.max(a.y,b.y,c.y)<min.y ||
        Math.min(a.z,b.z,c.z)>max.z || Math.max(a.z,b.z,c.z)<min.z) continue;
    if (ray.intersectTriangle(a,b,c,false,hit) && hit.distanceTo(eye)<target.distanceTo(eye)) return true;
  }
  return false;
}

function inspect(row,site,models) {
  const {place,period,file,tile}=row;
  assert.equal(file,place+'-'+period+'.kwf');
  assert.deepEqual(site.tile,tile);
  assert.equal(site.site,row.site);
  assert.equal(site.frames[period].utc,row.utc);
  assert.equal(site.frames[period].hash,row.reference);
  const reference=checked(join(atlas,'Visits',file),row.reference);
  const data=checked(join(input,file),row.hash);
  assert.equal(data.toString('ascii',0,4),'KWF4');
  assert.deepEqual([data.readInt32LE(12),data.readInt32LE(16)],tile);
  assert.equal(data.readUInt32LE(20),1);
  assert.equal(data.readUInt32LE(24),row.cars+row.people);
  assert.equal(data.length,frameSize+(row.cars+row.people)*actorSize);
  assert.equal(data.readFloatLE(100),reference.readFloatLE(100));
  assert.equal(data.readUInt32LE(120),reference.readUInt32LE(120));
  assert.ok(Math.abs(reference.readFloatLE(92)-data.readFloatLE(92))<.1);
  const eye=vec(data,48),ahead=vec(data,60),up=vec(data,72),player=vec(data,32);
  close(eye,native(row.camera.position));
  close(player,native(row.player));
  // The camera is only a view. Wind comes from the citizen's position
  // in the full map, including the neighbour side of a tile boundary.
  const air=createWeatherSystem({scene:new Scene(),origin:manifest.origin,autoFetch:false});
  const wind=air.getWindVector(tile[0]*1000+row.player[0],row.player[1],tile[1]*1000+row.player[2],{});
  air.dispose();
  assert.ok(vec(data,180).distanceTo(new Vector3(-wind.z,wind.x,wind.y))<.0001);
  const target=player.clone();target.z+=146;
  close(eye.clone().addScaledVector(ahead,100*row.distance),target);
  assert.ok(Math.abs(ahead.dot(up))<.00001 && row.distance>=2.5);
  let cars=0,people=0;
  for (let offset=frameSize;offset<data.length;offset+=actorSize) {
    const type=data.readUInt32LE(offset+4);
    assert.ok(type===1 || type===2);
    if (type===2) cars++;else people++;
  }
  assert.deepEqual([cars,people],[row.cars,row.people]);
  if (row.cast) {
    assert.equal(data.readUInt32LE(216),1);
    assert.equal(row.motions,people);
    for(const [name,magic] of [['Citizens.kgc','KGC1'],['Faces.kgf','KGF1'],['Outfit.kwo','KWO1'],
        ['Palette.kwp','KWP1'],['Expression.kwe','KWE1'],...(row.walks?[['Walks.kgw','KGW1']]:[])]) {
      const hash=row.cast[name];
      assert.match(hash,/^[0-9a-f]{64}$/);
      const file=checked(join(input,'layers',hash+'-'+name),hash);
      assert.equal(file.toString('ascii',0,4),magic);
      assert.equal(file.readUInt32LE(4),1);
    }
  }
  if (row.layers) {
    assert.equal(row.layers,'layers/'+file);
    const full=checked(join(input,row.layers),row.layerHash);
    assert.equal(full.toString('ascii',0,4),'KXL1');
    assert.deepEqual(full.subarray(16,16+data.length),data);
    let p=16+data.length;
    const tags=[],needed=new Map();
    while (p<full.length) {
      const tag=full.toString('ascii',p,p+4),size=full.readUInt32LE(p+4);
      tags.push(tag);
      if (tag==='MEA1') {
        assert.equal(size,16);
        assert.match(row.meadow,/^[a-f0-9]{64}$/);
        const patch=checked(join(input,'layers',row.meadow+'.kme'),row.meadow);
        assert.deepEqual(patch.subarray(0,16),full.subarray(p+8,p+24));
        const count=patch.readUInt32LE(8);
        assert.ok(count>0 && count<=6912 && count%12===0);
        assert.equal(patch.length,16+20*count);
      }
      if (tag==='VTC1') {
        assert.equal(size%8,0);
        let last=-1;
        for(let i=0;i<size;i+=8) {
          const slot=full.readUInt32LE(p+8+i);
          assert.ok(slot>last && slot<data.readUInt32LE(24));
          assert.ok(full.readUInt32LE(p+12+i)<0xffffff);
          last=slot;
        }
      }
      if (tag==='GAI1') assert.equal(size,20*row.motions);
      if (tag==='WLK1') {
        assert.equal(size,8*row.walks);
        let last=-1;
        for (let offset=p+8;offset<p+8+size;offset+=8) {
          const index=full.readUInt32LE(offset),clip=full[offset+4],previous=full[offset+5];
          assert.ok(index>last && clip>0 && clip<=24 && previous<=24 && previous!==clip);
          assert.equal(!!previous,!!full.readUInt16LE(offset+6));
          const at=frameSize+actorSize*index;
          assert.equal(data.readUInt32LE(at+4),1);
          assert.match(data.toString('ascii',at+32,at+64).split('\0')[0],/^kr-[a-z-]+_(?:[0-9]|1[0-5])$/);
          last=index;
        }
      }
      if (tag==='FAC1') assert.equal(size,44*row.motions);
      if (tag==='NAR1') {
        const slots=new Map((row.closeups??[]).map(x=>[x.slot,x]));
        assert.ok(!tags.slice(0,-1).includes(tag) && (size===16 || size===32));
        assert.equal(size,16*slots.size);
        let last=-1;
        for(let i=0;i<size;i+=16) {
          const [actor,slot,version,id]=[8,12,16,20].map(k=>full.readUInt32LE(p+i+k));
          assert.ok(actor>last && actor<data.readUInt32LE(24) && slot<2);
          const offset=frameSize+actorSize*actor,entry=slots.get(slot);
          assert.equal(data.readUInt32LE(offset),id);
          assert.equal(data.readUInt32LE(offset+4),1);
          assert.equal(entry.actor,actor);
          assert.equal(version,1);
          for(const [name,kind] of [['Outfit.kwo','KWO1'],['Palette.kwp','KWP1'],['Expression.kwe','KWE1']]) {
            const hash=entry.files[name];
            assert.match(hash,/^[0-9a-f]{64}$/);
            const bytes=checked(join(input,'layers',hash+'-'+name),hash);
            if (kind==='KWO1' && bytes.toString('ascii',0,4)==='KWC1') {
              const [b,bi,h,hi,n]=[12,16,20,24,28].map(k=>bytes.readUInt32LE(k));
              const offset=32+4*(b+bi+h+hi)+24*h,joints=bytes.readUInt32LE(offset);
              assert.ok(n===48 && b>0 && b<=48000 && h<=950000 && joints>0 && joints<=256);
              assert.equal(bytes.length,offset+4+b*32+48*(48+48*joints));
              assert.ok(bytes.length<offset+48*(48+b*24));
            } else assert.equal(bytes.toString('ascii',0,4),kind);
            assert.equal(bytes.readUInt32LE(4),1);
            assert.equal(bytes.readUInt32LE(8),version);
          }
          slots.delete(slot);
          last=actor;
        }
        assert.equal(slots.size,0);
      }
      if (tag==='STR1') assert.equal(size,16+28*row.shelters);
      if (tag==='SGN1') {
        const count=full.readUInt32LE(p+12);
        assert.ok(count>0 && count<=48 && size===16+count*64 && row.shelters);
        assert.equal(full.readUInt32LE(p+8),1);
        for (let i=0;i<count;i++) {
          const cursor=p+24+i*64;
          assert.equal(full.readUInt32LE(cursor+12),3);
          for (const [offset,kind] of [[4,'KWM1'],[8,'KSG1']]) {
            const id=full.readUInt32LE(cursor+offset);
            assert.ok(id && !needed.has(id));
            needed.set(id,kind);
          }
        }
      }
      p+=size+8;
    }
    assert.equal(p,full.length);
    assert.equal(tags.includes('STR1'),row.shelters>0);
    assert.equal(tags.includes('MEA1'),!!row.meadow);
    assert.equal(tags.includes('NAR1'),!!row.closeups?.length);
    assert.equal(tags.includes('WLK1'),!!row.walks);
    if(row.cast) for (const tag of ['GAI1','FAC1']) assert.equal(tags.includes(tag),row.motions>0);
    assert.ok(tags.includes('WIN1'));
    for (const {id,hash} of row.boards??[]) {
      assert.ok(needed.has(id));
      const asset=checked(join(input,'layers','Scene_'+id+'.ksb'),hash);
      const tag=asset.toString('latin1',0,4);
      assert.equal(tag,needed.get(id));
      needed.delete(id);
      const a=asset.readUInt32LE(4),b=asset.readUInt32LE(8),stride=asset.readUInt32LE(12);
      if (tag==='KWM1') {
        assert.ok(a && !(a%4) && a<=80000 && b===1.5*a && stride===14 && asset.length===16+56*a+4*b);
        for (let i=0;i<b;i++) assert.equal(asset.readUInt32LE(16+56*a+4*i),
          4*Math.floor(i/6)+[0,1,2,0,2,3][i%6]);
      } else {
        assert.ok(a%64===0 && b%64===0 && a*b<=2097152 && stride===4 && asset.length===16+4*a*b);
        assert.ok(asset.subarray(16).some((v,j)=>j%4===3 && v>0),'Empty stop lettering');
      }
    }
    assert.equal(needed.size,0);
  }
  const stem=join(atlas,'Visits','Regions',tile.join('_'));
  const region=checked(stem+'.kwr',site.geometry);
  let at=16;
  for (let k=0;k<region.readUInt32LE(12);k++) {
    const length=region.readUInt32LE(at+4);
    if (obstructed(region.subarray(at+8,at+8+length),eye,target)) return file+' region '+region.readUInt32LE(at);
    at+=length+8;
  }
  assert.equal(at,region.length);
  // Nearby landmark meshes are separate instances, outside the KWR.
  const rows=JSON.parse(checked(stem+'.json',site.layout)).layout.instances;
  for (const item of rows) {
    if (!item.id) continue;
    const centre=new Vector3(...item.location);
    const group=models.get(item.asset);
    const local=p=>p.clone().sub(centre).applyAxisAngle(new Vector3(0,0,1),-item.yaw*Math.PI/180)
      .divide(new Vector3(...item.scale));
    const a=local(eye),b=local(target);
    for (const part of group.parts) {
      assert.match(part.name,/^[a-zA-Z0-9_]+$/);
      const mesh=checked(join(atlas,'Meshes',part.name+'.kwm'),part.hash);
      if (obstructed(mesh,a,b)) return file+' '+item.id;
    }
  }
}

// A dedicated evening or night pass is complete on its own. Mixed
// samples still require the full daytime tour and validate every extra.
function tourPeriod(views) {
  const periods=new Set(views.map(r=>r.period));
  assert([...periods].every(t=>['day','evening','night'].includes(t)));
  const period=periods.size===1?views[0].period:'day';
  assert.equal(new Set(views.map(r=>r.place+'-'+r.period)).size,views.length);
  assert.deepEqual(views.filter(r=>r.period===period).map(r=>r.place).sort(),places.map(p=>p.key).sort());
  return period;
}
const nights=places.map(({key})=>({place:key,period:'night'}));
assert.equal(tourPeriod(nights),'night');
assert.throws(()=>tourPeriod(nights.slice(1)));
assert.throws(()=>tourPeriod([...nights,nights[0]]));

if (input) {
  const index=JSON.parse(bytes(join(input,'Index.json')));
  const source=JSON.parse(bytes(join(atlas,'Visits','Index.json')));
  const pack=JSON.parse(checked(join(atlas,'World.json'),source.source));
  const models=new Map(pack.groups.map(g=>[g.id,g.variants.find(v=>v.tier==='base')]));
  assert.equal(index.kind,'pc-street-survey');
  const period=tourPeriod(index.views);
  const blocked=[];
  for (const row of index.views) {
    assert.equal(row.pack,source.source);
    const site=source.places.find(p=>p.key===row.place);
    const hit=inspect(row,site,models);
    if (hit) blocked.push(hit);
  }
  assert.deepEqual(blocked,[]);
  console.log('[PASS] All 17',period,'locations and',index.views.length,'camera segments, poses, clocks, vehicle counts and base packets');
}
