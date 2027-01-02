// Exercise the traffic manager's own colours. No second palette or random
// paint selection lives in the renderer.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync,readFileSync,rmSync,writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Color } from 'three';
import { worldFrame } from './frame.mjs';
import { encodeFrame } from './protocol.mjs';
import { capabilities,capabilitiesExt,extensionShift,crowdTables,frameWriter,withLayers } from './layers.mjs';
import { vehicleColour,vehicleTintBlock } from './vehicle-tint.mjs';

const meta=JSON.parse(readFileSync(new URL('../../../public/data/traffic-meta.json',import.meta.url)));
const palette=new Set([...meta.carPalette,...meta.agentSpec.flatMap(a=>Array.isArray(a[6])?a[6]:[])]);
for (const value of palette)
  assert.equal(vehicleColour(...Float32Array.from(new Color(value).toArray())),value);
for (const value of [NaN,Infinity,-1,1.1,1.7,2,258])
  assert.equal(vehicleColour(value,0,0),undefined);

// Match the game's byte-packed liveries, including the highest band byte,
// independent blue pattern bits and quantised dark body paint.
const packed=(rgb,band,pattern)=>rgb.map((v,j)=>2+v+band[j]/256+(j===2?256*pattern:0));
for (const pattern of [0,1,6,16,48,64]) for (let n=0;n<256;n++) {
  const rgb=[n,255-n,n^117];
  const colour=vehicleColour(...Float32Array.from(packed(rgb,[255,73,0],pattern)));
  const restored=new Color(colour).toArray();
  rgb.forEach((v,i)=>assert.ok(Math.abs(restored[i]-v/255)<.0045));
}

const dir=mkdtempSync(join(tmpdir(),'koop-tint-')),files=[];
const white=0xffffff;
function sample(frame,expected,legacy=false) {
  const path=join(dir,String(files.length));
  files.push(path);
  const base=encodeFrame(frame,521,files.length);
  const bytes=legacy?base:withLayers(base,{ODD1:Buffer.alloc(3),VTC1:vehicleTintBlock(frame)});
  const reference=Buffer.alloc(expected.length*4);
  expected.forEach((colour,i)=>reference.writeUInt32LE(colour,i*4));
  writeFileSync(path+'.kwf',bytes);
  writeFileSync(path+'.rgb',reference);
}

function testGame() {
  const colours=[0x113149,white,0,0xa3a5bd,0x456abc,0x1122ee];
  const im={pk0:5,count:6,sigA:[1,4,0,0,0,24],
    instanceColor:{array:new Float32Array(colours.flatMap(c=>new Color(c).toArray()))},
    instanceMatrix:{array:new Float32Array(6*16)}};
  im.instanceMatrix.array.set([1,0,0,0,0,1,0,0,0,0,1,0,4,0,0,1],5*16);
  const agent=slot=>({slot,im,active:true,kind:'sedan',motion:[0,0,0,0,slot,0,0,0,0,0]});
  const agents=[agent(3),agent(1),agent(0),agent(2)], car={...agent(5),parked:true};
  const game={manifest:{origin:{lat:37,lon:127,kx:88000,kz:111000}},worldFrames:60,
    st:{mode:'walk',pos:{x:9,y:2,z:0},yaw:.9},
    camera:{position:{x:9,y:3,z:2},quaternion:{x:0,y:0,z:0,w:1},aspect:16/9,fov:61},
    traffic:{agents:[...agents,agents[2]],parked:[car]},npc:{active:[{x:0,y:0,z:0,yaw:0}]}};
  const frame=worldFrame(game);
  assert.equal(frame.actors.length,6);
  assert.equal(frame.actors[4].at(-1),24);
  assert.equal(vehicleTintBlock(frame).length,4*8);
  sample(frame,[colours[3],white,colours[0],0,colours[5],white]);
  sample(frame,frame.actors.map(()=>white),true);
  const base=encodeFrame(frame,521,1);
  const paint=im.instanceColor;
  delete im.instanceColor;
  const noPaint=worldFrame(game);
  assert.equal(vehicleTintBlock(noPaint),undefined);
  assert.deepEqual(encodeFrame(noPaint,521,1),base);
  im.instanceColor=paint;
  game.traffic.agents=agents.reverse();
  im.instanceColor.array.set([1,1,1],5*3);
  const back=worldFrame(game);
  sample(back,[0,colours[0],white,colours[3],white,white]);
  assert.equal(back.actors[4][0],frame.actors[4][0]);
  assert.equal(vehicleTintBlock({...frame,player:{inside:true}}),undefined);
  for (const [k,value] of [[0,3],[0,1.5],[0,5],[1,0],[2,NaN],[3,Infinity]]) {
    const malformed=structuredClone(frame);
    malformed.vehicleTints[0][k]=value;
    assert.throws(()=>vehicleTintBlock(malformed));
  }
  return frame;
}

async function city(place) {
  const {openPhysics}=await import('./physics.mjs'),{origin}=await import('./player.mjs');
  const play=await openPhysics({...origin({place}),utcMs:Date.parse('2026-12-16T18:00:00+09:00'),
    city:true,quality:'ultra'});
  try {
    for (let i=0;i<8;i++) await play.step(30);
    const frame=play.frame(), {agents,parked}=play.residents.traffic;
    const byId=new Map([...agents,...parked].map(a=>[globalThis.__koopLocalActors.ids.get(a),a]));
    const models=new Set(),palette=new Set();
    const expected=frame.actors.map(([id,type,kind])=>{
      if (type!=='traffic') return white;
      const a=byId.get(id);
      assert.equal(a.kind,kind);
      models.add(kind);
      const c=a.im.getColorAt(a.slot,new Color());
      if (c.r>1.5) c.setRGB(Math.floor(c.r-2)/255,Math.floor(c.g-2)/255,Math.floor((c.b-2)%256)/255);
      const hex=c.getHex();
      palette.add(hex);
      return hex;
    });
    assert.ok(models.size>=3 && palette.size>=4);
    sample(frame,expected);
    console.log('[PASS]',place,models.size,'traffic models,',palette.size,'source colours');
  } finally {await play.close();}
}

// Rebuild the source traffic models in memory. Restrict the probe to
// opaque body paint, then feed every colour to the actual Custom node.
async function bodyPaint() {
  const {cars}=await import('./models.mjs'),{NodeIO}=await import('@gltf-transform/core');
  const art=new Map(),io=new NodeIO(),models=new Set(),painted=new Set(),parts=[];
  await cars(()=>{},art);
  for (const [id,{glb}] of art) {
    if (!id.startsWith('traffic/')) continue;
    const model=id.slice(8),doc=await io.readBinary(glb);
    models.add(model);
    for (const node of doc.getRoot().listNodes()) {
      if (node.getName()!=='Paint') continue;
      assert.equal(node.getExtras().koopWheel,undefined);
      for (const p of node.getMesh().listPrimitives()) {
        const mat=p.getMaterial(),attr=p.getAttribute('COLOR_0');
        assert.equal(mat.getAlphaMode(),'OPAQUE');
        assert.equal(mat.getBaseColorTexture(),null);
        assert.deepEqual(mat.getBaseColorFactor(),[1,1,1,1]);
        assert.deepEqual(mat.getEmissiveFactor(),[0,0,0]);
        assert.equal(attr.getType(),'VEC3');
        const values=attr.getArray();
        assert.ok(values instanceof Float32Array);
        parts.push(Buffer.from(values.buffer,values.byteOffset,values.byteLength));
        painted.add(model);
      }
    }
  }
  assert.deepEqual(models,new Set(meta.agentSpec.map(a=>a[0])));
  for (const key of ['sedan','taxi','suv','truck','blueBus','greenBus']) assert.ok(painted.has(key));
  const paints=Float32Array.from([...palette,0,white].flatMap(c=>new Color(c).toArray()));
  const header=readFileSync(new URL('../../../apps/unreal/Source/KOOPWorldEditor/KoopMaterials.h',
    import.meta.url),'utf8');
  const paint=header.match(/Custom\(TEXT\("Traffic paint"\),\s*TEXT\(((?:\s*"(?:[^"\\]|\\.)*")+?)\s*\),/);
  assert.ok(paint,'Missing the traffic body shader');
  const code=[...paint[1].matchAll(/"(?:[^"\\]|\\.)*"/g)].map(m=>JSON.parse(m[0])).join('');
  writeFileSync(join(dir,'TrafficPaint.inl'),code);
  writeFileSync(join(dir,'TrafficGeometry.bin'),Buffer.concat(parts));
  writeFileSync(join(dir,'TrafficPalette.bin'),Buffer.from(paints.buffer));
  console.log('[PASS]',painted.size,'paint parts in',models.size,'traffic models');
}

try {
  const frame=testGame(),ack=Buffer.alloc(12),base=encodeFrame(frame,521,1);
  ack.write('KXA1');
  assert.equal(capabilitiesExt.vehicleTint,65536);
  // No capability, a previous receiver, and a receiver requesting the
  // separate transport paint block all keep the original KWF4 unchanged.
  const shared=await crowdTables(521);
  for (const [session,flags] of [[521,0],[520,65536],[521,capabilities.paint],[521,65536]]) {
    const channel=frameWriter(dir,521);
    await channel.prepare(shared);
    ack.writeUInt32LE(session,4);
    ack.writeUInt32LE(flags&capabilities.paint,8);
    const more=Buffer.from(ack);
    more.write('KXB1');
    more.writeUInt32LE((flags&capabilitiesExt.vehicleTint)<<extensionShift,8);
    writeFileSync(join(dir,'Features2.kxl'),more);
    writeFileSync(join(dir,'Features.kxl'),ack);
    const expected=session===521 && flags===65536?withLayers(base,{VTC1:vehicleTintBlock(frame)}):base;
    assert.deepEqual(channel.write(frame,1),expected);
  }
  const extra=Object.fromEntries(Array.from({length:12},(_,i)=>['X'+String(i).padStart(3,'0'),Buffer.alloc(1)]));
  extra.VTC1=vehicleTintBlock(frame);
  assert.throws(()=>withLayers(base,extra,capabilities.paint));
  assert.equal(withLayers(base,extra,65536).readUInt32LE(8),13);
  if (process.argv.includes('--city')) for (const key of ['busan','jeju','seoul']) await city(key);
  const cpp=fileURLToPath(new URL('../../../apps/unreal/BuildTools/vehicle-tint.cpp',import.meta.url));
  const bin=join(dir,'vehicle-tint');
  const flags=process.argv.includes('--sanitize')
    ? ['-O1','-fsanitize=address,undefined','-fno-omit-frame-pointer','-fno-sanitize-recover=all']
    : ['-O3'];
  if (process.argv.includes('--art')) {
    await bodyPaint();
    flags.push('-DKOOP_TEST_BODY_PAINT','-I',dir);
  }
  execFileSync(process.env.CXX||'c++',['-std=c++17','-Wall','-Wextra','-Werror',...flags,cpp,'-o',bin],{stdio:'inherit'});
  execFileSync(bin,files,{stdio:'inherit',cwd:dir});
  console.log('[PASS]',palette.size,'original palette entries, 1536 packed liveries, legacy negotiation');
} finally {rmSync(dir,{recursive:true,force:true});}
