// Use the public rolling stock, shared game clock and actual trolley
// service. Only the optional paint canvas is stubbed in this Node test.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readInput } from '../editor-input.mjs';
import { readFileSync,writeFileSync,existsSync,rmSync,mkdtempSync,mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateRawSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import * as T from 'three';
import { loadStations } from '../../../public/props-ext/small-stations/data.js';
import { createTrains } from '../../../public/props-ext/trains.js';
import { trolleyRoute,trolleybus } from '../../../public/app-ext/north-trolley.js';
import { decoder } from '../../../public/app-ext/pyongyang.js';
import { worldFrame } from './frame.mjs';
import { encodeFrame } from './protocol.mjs';
import { withLayers,frameWriter,capabilities } from './layers.mjs';
import { installTransport } from './transport-source.mjs';
import { transportBlock,transportFiles,liveryBlock } from './transport.mjs';
import { paintSheets,stageLiveries,transportInputs } from './transport-paint.mjs';
import { stageTransport } from './transport-art.mjs';
import { actorReference,checkArt } from './art.mjs';
import { compile } from '../../../scripts/lib/cxx.mjs';

const dir=mkdtempSync(join(tmpdir(),'koop-mov-'));
const save=(name,data)=>writeFileSync(join(dir,name),data);
const source=name=>new URL('../../../public/north/'+name+'.bin',import.meta.url);
const load=name=>Uint8Array.from(inflateRawSync(readFileSync(source(name)))).buffer;
const service='hamhung-trolley';
const data=JSON.parse(new TextDecoder().decode(load(service)));
const route=trolleyRoute(data),stop=data.stops[0]*.1;
const {x,y,z}=route.pose(stop);
const scene=new T.Scene();
const game={scene,THREE:T,manifest:{origin:{lat:37,lon:127,kx:88000,kz:111000}},
  clockH:()=>12,worldFrames:1,keys:new Set(),st:{mode:'walk',pos:{x,y,z},yaw:1},
  camera:{position:{x,y:y+1.7,z},quaternion:{x:0,y:0,z:0,w:1},aspect:16/9,fov:61},
  env:{sun:{h:12,alt:47,az:123}}};
const folder=transportFiles(dir);
const ox=1000*Math.floor(x/1000),oz=1000*Math.floor(z/1000);
const ref=new T.Vector3(1.25,.3,-.45);
const rotate=new T.Quaternion(),scale=new T.Vector3(),part=new T.Matrix4();
let comparisons=0,worst=0;
function match(mesh,i,rows) {
  if (mesh.isInstancedMesh) {
    mesh.getMatrixAt(i,part);
    part.premultiply(mesh.matrixWorld);
  } else part.copy(mesh.matrixWorld);
  const v=ref.clone().applyMatrix4(part);
  const exact=new T.Vector3(-(v.z-oz),v.x-ox,v.y);
  const nearest=Math.min(...rows.map(row=>{
    const pose=row.slice(2,15).map(Math.fround);
    const point=new T.Vector3(-ref.z,ref.x,ref.y);
    return point.multiply(scale.fromArray(pose,7))
      .applyQuaternion(rotate.fromArray(pose,3).normalize())
      .add(new T.Vector3().fromArray(pose).multiplyScalar(.01))
      .distanceTo(exact);
  }));
  assert.ok(nearest<.00025,mesh.name+' drift '+nearest);
  worst=Math.max(worst,nearest);
  comparisons++;
}
const ack=Buffer.alloc(12);
ack.write('KXA1');ack.writeUInt32LE(987,4);ack.writeUInt32LE(capabilities.transport,8);
try {
  // The vehicle painters also run without a district atlas. Pull a new
  // renderer helper through two levels, preserving its public path.
  for (const folder of ['app-ext','drivers','props-ext']) mkdirSync(join(dir,'public',folder),{recursive:true});
  for (const entry of ['north-transit','north-trains','north-trolley']) save('public/app-ext/'+entry+'.js','export {}');
  save('public/app-ext/pyongyang.js',"import '../drivers/visible.js'");
  save('public/drivers/visible.js',"export {draw} from '../props-ext/submit.js'");
  save('public/props-ext/submit.js','export const draw=true');
  save('public/drivers/extra.js','export const unused=true');
  const deps=transportInputs(dir);
  assert.ok(deps.includes('public/drivers/visible.js') && deps.includes('public/props-ext/submit.js'));
  assert.ok(!deps.includes('public/drivers/extra.js'));
  save('public/drivers/visible.js','export const get=name=>import(name)');
  assert.throws(()=>transportInputs(dir),/Unresolved transport source/);
  // Export the models before installing the browser fixtures used by live trains.
  assert.equal(typeof document,'undefined');
  const staged=new Map();
  const catalogue=stageTransport((part,bytes)=>staged.set(part.sourceNode,bytes));
  assert.equal(typeof document,'undefined');
  globalThis.__game=game;
  globalThis.document={baseURI:new URL('../../../public/',import.meta.url).href,createElement:()=>({getContext:()=>new Proxy({},{get:(o,k)=>o[k]??(()=>{})})})};
  assert.equal(installTransport('shared'),false);
  assert.equal(worldFrame(game).rides,undefined);
  const bus=trolleybus({T,scene,data,cars:load(service+'-cars'),decode:decoder});
  bus.rebuild(x,z);
  bus.frame(0,game.st.pos,12);
  // The departure board shares its station list with the platforms. Node
  // does not serve file URLs, so read the same catalogue from the checkout.
  const stations=await loadStations(async url=>JSON.parse(readFileSync(url,'utf8')));
  assert.ok(stations.length,'regional stations');
  const trains=createTrains({THREE:T,scene});
  const rail=trains.mesh;
  const {iKind,aPart}=rail.geometry.attributes;
  const variants=[...new Set(aPart.array)];
  assert.ok(variants.length>2);
  rail.count=variants.length;
  for (const [i,kind] of variants.entries()) {
    iKind.setX(i,kind);
    rail.setMatrixAt(i,new T.Matrix4().makeRotationY(.7).setPosition(x+8,y,z+i*20));
    rail.setColorAt(i,new T.Color(.7,.8,.9));
  }
  const unrelated=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial());
  unrelated.name='private interior';
  unrelated.position.set(x,y,z);
  scene.add(unrelated);
  assert.ok(installTransport('ultra'));
  const frame=worldFrame(game);
  const {models,rows}=frame.rides;
  assert.equal(catalogue.length,staged.size);
  const keys=new Set(catalogue.map(group=>group.transport));
  assert.equal(keys.size,catalogue.length);
  let fitted=0;
  for (const group of catalogue) {
    const mesh=staged.get(group.id);
    const live=models.some(([,str])=>Buffer.from(str,'base64').equals(mesh));
    if (live) fitted++;
    assert.equal(group.transport,createHash('sha1').update(mesh).digest('hex'));
    const glb=await actorReference(group.id,mesh);
    const base=group.variants[0];
    const rule={baseSha256:base.sourceHash,license:base.license,credit:base.credit};
    await checkArt(rule,mesh,glb);
    await assert.rejects(checkArt({...rule,baseSha256:'changed'},mesh,glb));
  }
  assert.ok(fitted>=variants.length+3);
  assert.ok(rows.length<80 && rows.length>17);
  const railcars=rows.filter(row=>row[1]===1);
  assert.equal(railcars.length,variants.length);
  let cars=0;
  for (const [id] of railcars) {
    const raw=Buffer.from(models.find(pair=>pair[0]===id)[1],'base64');
    const n=raw.readUInt32LE(4);
    assert.ok(n<aPart.count && n>60);
    cars+=n;
  }
  assert.equal(cars,aPart.count);
  for (let i=0;i<variants.length;i++) match(rail,i,railcars);
  const body=scene.getObjectByName('KP trolleybus');
  const doors=scene.getObjectByName('KP trolley doors');
  const wires=scene.getObjectByName('KP trolley contact wires');
  assert.ok(wires.count>500 && doors.count>=6);
  const mobility=folder(frame.rides);
  const paint=liveryBlock(frame.rides);
  assert.ok(paint && paint.length===rows.length*20);
  const bindings=frame.rides.liveries.filter(p=>p[1]!==1);
  assert.ok(bindings.length>=10 && bindings.every(p=>p[1]===bindings[0][1]));
  assert.throws(()=>liveryBlock({rows,liveries:[bindings[0],bindings[0]]}));
  assert.throws(()=>liveryBlock({rows,liveries:[[bindings[0][0],1,NaN,.1,.1]]}));
  assert.throws(()=>liveryBlock({rows,liveries:[[railcars[0].at(-1),1,.1,.1,.2]]}));
  assert.throws(()=>liveryBlock({rows,liveries:[[railcars[0].at(-1),2,.1,.1,.1]]}));
  const shader={uniforms:{},vertexShader:'#include <common>',fragmentShader:'#include <emissivemap_fragment>'};
  rail.material.onBeforeCompile(shader);
  const light=shader.uniforms.uNight;
  assert.equal(light,rail.material.userData.railLight);
  assert.ok(shader.fragmentShader.includes('uNight * '+light.gain+';'));
  for (const [tod,v] of [['day',0],['sunset',.5],['night',1],['day',0]]) {
    game.env.tod=tod;
    trains.tick(.016);
    rail.count=variants.length;
    assert.equal(light.value,v);
    const rides=worldFrame(game).rides;
    const values=rides.liveries.filter(p=>p[1]===1);
    assert.equal(values.length,variants.length);
    assert.ok(values.every(p=>p.slice(2).every(x=>x===light.gain*v)));
    assert.equal(rides.models.length,0);
  }
  const base=encodeFrame(frame,987,1);
  const writer=frameWriter(dir,987,()=>500);
  frame.transport=mobility;
  frame.paint=paint;
  assert.deepEqual(writer.write(frame,1),base);
  save('Features.kxl',ack);
  await writer.prepare();
  const packet=writer.write(frame,1);
  assert.ok(writer.transport);
  assert.deepEqual(packet,withLayers(base,{MOV1:mobility}));
  const coloured=frameWriter(dir,987,()=>500);
  ack.writeUInt32LE(capabilities.transport|capabilities.paint,8);
  save('Features.kxl',ack);
  await coloured.prepare();
  const rich=coloured.write(frame,1);
  assert.ok(coloured.paint);
  assert.deepEqual(rich,withLayers(base,{MOV1:mobility,MPT1:paint}));
  save('painted.kwf',rich);
  save('reverse.kwf',withLayers(base,{MPT1:paint,MOV1:mobility}));
  save('orphan.kwf',withLayers(base,{MPT1:paint}));
  save('truncated.kwf',withLayers(base,{MOV1:mobility,MPT1:paint.subarray(20)}));
  save('riding.kwf',packet);
  save('shared.kwf',base);
  const indoor={...frame,player:{...frame.player,inside:true},room:{serial:1,ambient:.4,lights:[]}};
  const room=encodeFrame(indoor,987,3);
  assert.deepEqual(writer.write(indoor,3),room);
  save('inside.kwf',withLayers(room,{MOV1:mobility}));
  const cpp=fileURLToPath(new URL('../../../apps/unreal/BuildTools/transport.cpp',import.meta.url));
  const bin=join(dir,'transport');
  const flags=process.argv.includes('--sanitize')
    ? ['-O1','-fsanitize=address,undefined','-fno-omit-frame-pointer','-fno-sanitize-recover=all']:['-O3'];
  compile(['-std=c++17','-Wall','-Wextra','-Werror',...flags,cpp,'-o',bin],{stdio:'inherit'});
  execFileSync(bin,[dir],{stdio:'inherit'});
  const first=doors.instanceMatrix.array.slice(0,16);
  const rel=new T.Matrix4();
  const poses=new Set();
  let slot,changed=false;
  for (let i=0;i<160;i++) {
    bus.frame(i*150,game.st.pos,12);
    game.worldFrames++;
    const {rides}=worldFrame(game);
    assert.ok(rides && !rides.models.length);
    folder(rides);
    const active=rides.rows.filter(r=>r[1]===3);
    const doorRows=active.filter(r=>r[0]===active.find(q=>q.at(-1)===slot)?.[0]);
    if (slot) assert.ok(doorRows.length);
    for (const child of body.children) {
      if (!child.visible || child===wires) continue;
      for (let j=0;j<(child.count??1);j++) match(child,j,active);
    }
    doors.getMatrixAt(0,part);
    const car=body.children.find(c=>c.visible && !c.isInstancedMesh);
    rel.copy(car.matrixWorld).invert().multiply(part);
    poses.add(rel.elements[0].toFixed(3));
    if (!slot) {
      const expected=new T.Vector3().setFromMatrixPosition(part);
      slot=active.find(row=>Math.hypot(row[2]/100+expected.z-oz,row[3]/100-expected.x+ox,
        row[4]/100-expected.y)<.001)?.at(-1);
      assert.ok(slot);
    }
    if (!first.every((n,k)=>n===doors.instanceMatrix.array[k])) changed=true;
  }
  assert.ok(changed && poses.size>3);
  const old=join(dir,'Transport_'+railcars[0][0]+'.kwm');
  assert.ok(existsSync(old));
  rail.visible=false;
  body.visible=false;
  for (let i=0;i<3;i++) {
    const {rides}=worldFrame(game);
    assert.equal(rides,undefined);
    folder(rides);
  }
  assert.ok(!existsSync(old));
  body.visible=true;
  const again=worldFrame(game).rides;
  assert.ok(again.models.length);
  folder(again);
  assert.throws(()=>folder(again));
  assert.throws(()=>folder({rows:[railcars[0]],models:[]}));
  assert.throws(()=>transportBlock([rows[0],rows[0]]));
  assert.throws(()=>transportBlock([rows[0].map((v,i)=>i===6?NaN:v)]));
  assert.throws(()=>transportBlock([rows[0].map((v,i)=>i===9?0:v)]));
  assert.throws(()=>transportBlock(Array(769).fill(rows[0])));
  // A city colour update has no effect on identifiers or pivots. It does
  // need a fresh immutable geometry with the new linear vertex colour.
  const door=again.rows.find(r=>r.at(-1)===slot);
  const colour=doors.material.color,version=doors.material.version;
  colour.multiplyScalar(.5);
  const painted=worldFrame(game).rides;
  assert.equal(doors.material.version,version);
  const fresh=painted.rows.find(r=>r.at(-1)===slot);
  assert.deepEqual(fresh.slice(1),door.slice(1));
  assert.notEqual(fresh[0],door[0]);
  const pixels=(set,row)=>Buffer.from(set.models.find(m=>m[0]===row[0])[1],'base64');
  const before=pixels(again,door),after=pixels(painted,fresh);
  let positive=0;
  for (let i=0;i<before.readUInt32LE(4);i++) for (let channel=0;channel<3;channel++) {
    const index=16+56*i+40+4*channel,shade=before.readFloatLE(index);
    assert.equal(after.readFloatLE(index),shade*.5);
    positive+=Number(shade>0);
  }
  assert.ok(positive>0);
  assert.equal(worldFrame(game).rides.models.length,0);
  bus.frame(24000,game.st.pos,0);
  const night=worldFrame(game).rides;
  assert.ok(night.liveries.every(p=>p[2]>bindings[0][2] && p[1]===bindings[0][1]));
  if (process.argv.includes('--paint')) {
    const sheets=await paintSheets();
    assert.ok(sheets.length>=8);
    const catalogue=await stageLiveries(dir,sheets);
    assert.ok(catalogue.some(m=>m.id===bindings[0][1] && m.kind===3));
    await assert.rejects(stageLiveries(dir,[sheets[0],sheets[0]]));
    const sharp=(await import('sharp')).default;
    const names=new Set();
    for (const [i,style] of catalogue.entries()) for (const slot of ['albedo','glow']) {
      const img=style.maps[slot];
      names.add(img.name);
      const raw=readInput(join(dir,'Textures',img.name+'.kwt'));
      assert.equal(createHash('sha256').update(raw).digest('hex'),img.hash);
      assert.equal(raw.readUInt32LE(4),512);
      assert.equal(raw.readUInt32LE(8),512);
      assert.equal(raw.readUInt32LE(12),0);
      const ref=await sharp(Buffer.from(sheets[i][slot],'base64')).ensureAlpha().raw().toBuffer();
      for (let y=0;y<512;y++) for (let x=0;x<512;x++) {
        const a=4*(512*y+x),b=24+4*(512*(511-y)+x);
        assert.ok(raw[b]===ref[a+2] && raw[b+1]===ref[a+1] && raw[b+2]===ref[a] && raw[b+3]===ref[a+3]);
      }
    }
    console.log('[PASS] Source services, shared KWT1 maps, flipped pixels',sheets.length,names.size,sheets.length*2*512*512);
  }
  const retained=rows.length-(body.children.filter(c=>c.visible && c!==wires)
    .reduce((n,c)=>n+(c.count??1),0)+variants.length);
  console.log('[PASS] Transport source', {city:data.city,comparisons,worstMM:worst*1000,
    doorAngles:poses.size,carTypes:variants.length,wireInstances:wires.count,wireGroups:retained,
    references:catalogue.length,liveMatches:fitted});
  bus.dispose();
  trains.dispose();
} finally {
  delete globalThis.__game;
  delete globalThis.__koopTransport;
  delete globalThis.document;
  rmSync(dir,{recursive:true,force:true});
}
