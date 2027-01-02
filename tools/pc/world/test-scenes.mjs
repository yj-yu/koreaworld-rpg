// The local sender and the portable Unreal decoder consume the same SCN1.
// No game assets, GPU, editor, network service or user save for this fixture.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import * as T from 'three';
import { installScenes } from './scene-source.mjs';
import { matchBlock } from './match-source.mjs';
import { sceneBlock, sceneFiles, unpackScenes } from './scenes.mjs';
import { worldFrame } from './frame.mjs';
import { capabilities, frameWriter } from './layers.mjs';
import { encodeFrame } from './protocol.mjs';
import { compile } from '../../../scripts/lib/cxx.mjs';

const root=mkdtempSync(join(tmpdir(),'koop-scene-'));
const read=id=>readFileSync(join(root,'Scene_'+id+'.ksb'));
const linked=async (fn,values)=>fn(values);
const slot=(doc,i)=>Array.from({length:16},(_,j)=>doc[j<4?'readUInt32LE':'readFloatLE'](16+64*i+4*j));
const original=()=>true;

// The fare hall shares one detached sheet across its signs, lockers and
// vending machines. A similar name or an attached player canvas cannot opt in.
async function hallPrints(game) {
  const scene=new T.Scene(),sender=globalThis.__koopScenes;
  game.st.metro={view:{scene}};
  const width=1024,height=560,pixels=new Uint8ClampedArray(4*width*height);
  pixels.set([49,75,133,255]);
  pixels.set([22,18,12,255],pixels.length-4);
  let reads=0;
  const canvas={width,height,tagName:'CANVAS',isConnected:false,
    getContext:()=>({getImageData:(x,y,w,h)=>{
      assert.deepEqual([x,y,w,h],[0,0,width,height]);
      reads++;
      return {data:pixels};
    }})};
  function face(image,name='metro-hall-prints') {
    const material=new T.MeshBasicMaterial({map:new T.CanvasTexture(image),toneMapped:false});
    const mesh=new T.Mesh(new T.PlaneGeometry(2,1),material);
    mesh.name=name;
    scene.add(mesh);
    return mesh;
  }
  const denied={...canvas,getContext:()=>assert.fail('Sampled an unrelated canvas')};
  face(denied,'metro-hall-prints-extra');
  face({...denied,isConnected:true});
  face({...denied,width:height,height:width});
  face(denied).geometry.deleteAttribute('uv');
  face(denied).material.toneMapped=true;
  const valid=face(canvas);
  const {rows}=sender.sample(0,0);
  assert.equal(rows.length,1);
  assert.equal(rows[0][3],3);
  const files=new Map();
  for (let i=0;i<2 && files.size<2;i++) {
    for (const {id,bytes} of await unpackScenes(await sender.drain([]))) files.set(id,bytes);
  }
  const sheet=files.get(rows[0][2]);
  assert.equal(sheet.toString('ascii',0,4),'KSG1');
  assert.deepEqual(sheet.subarray(16),Buffer.from(pixels));
  assert.equal(sender.sample(0,0).pending,false);
  assert.equal(reads,1);
  valid.material.map.needsUpdate=true;
  assert.equal(sender.sample(0,0).pending,true);
  // Same byte count, different canvas. Reject after queuing as well.
  canvas.width=height;canvas.height=width;
  assert.equal(await sender.drain([]),undefined);
  assert.equal(sender.sample(0,0).rows.length,0);
  assert.equal(reads,1);
}

// metro-tunnel.sweep uses consecutive quads for both tracks between two
// stations. Long runs (e.g. Seongnam to Guseong) exceed one KWM1 draw.
async function longTrack(game,count) {
  const position=new T.BufferAttribute(new Float32Array(count*3),3);
  const index=new Uint32Array(count*1.5);
  for (let i=0;i<count;i+=4) {
    for (let j=0;j<4;++j) position.setXYZ(i+j,.3287+(i+(j>1?4:0))/32,0,j===1||j===2?1:0);
    index.set([i,i+1,i+2,i+2,i+3,i],i*1.5);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',position);
  geo.setAttribute('section',position);
  geo.setIndex(new T.BufferAttribute(index,1));
  const rail=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide}));
  rail.name='metro-track';
  const scene=new T.Scene();
  scene.add(rail);
  game.st.metro={view:{scene}};
  game.camera.position.set(count/32,0,0);
  const sender=globalThis.__koopScenes;
  const {rows}=sender.sample(0,0);
  assert.equal(rows.length,Math.ceil(count/30720),'Missing track segment');
  const meshes=new Map();
  // The camera starts at the far end. Every batch must respect the limit,
  // including the first one, and a completed transfer must stay cached.
  for (let round=0;round<rows.length && meshes.size<rows.length;round++) {
    const parts=await unpackScenes(await sender.drain([]));
    if (!round) assert.equal(parts[0].id,rows.at(-1)[1]);
    assert.ok(parts.reduce((sum,p)=>sum+p.bytes.length,0)<=2097152);
    for (const part of parts) meshes.set(part.id,part.bytes);
  }
  assert.equal(meshes.size,rows.length);
  assert.equal(sender.sample(0,0).pending,false);
  let first=0;
  for (const row of rows) {
    const bytes=meshes.get(row[1]),n=bytes.readUInt32LE(4),start=16+n*56;
    assert.equal(row[3],4);
    assert.equal(n,Math.min(count-first,30720));
    assert.equal(bytes.readUInt32LE(8),n*3);
    assert.deepEqual(Array.from({length:6},(_,i)=>bytes.readUInt32LE(start+4*i)),[0,1,2,0,2,1]);
    assert.equal(bytes.readUInt32LE(bytes.length-8),n-4);
    // Reconstruct the shared edge from the local KWM1 and the float32 pose.
    for (const j of [0,n-1]) {
      const cm=Math.fround(row[5])+bytes.readFloatLE(16+j*56+4);
      assert.ok(Math.abs(cm-100*position.getX(first+j))<.1,'Track seam drifted by 1 mm');
    }
    first+=n;
  }
  assert.equal(first,count);
}

// Both printed sheets are local, detached canvases. Landing in the
// hall a second time must not queue the same pixels again.
async function printedBoards(game) {
  const scene=new T.Scene(),sender=globalThis.__koopScenes;
  game.st.metro={view:{scene}};
  let reads=0;
  function panel(name,width,height,opts={}) {
    const canvas={tagName:'CANVAS',width,height,isConnected:false,
      getContext() {
        assert.ok(!opts.reject);
        reads++;
        return {getImageData(x,y,w,h) {
          assert.deepEqual([x,y,w,h],[0,0,width,height]);
          const data=new Uint8ClampedArray(w*h*4);
          data.set([10,20,30,255],data.length-4);
          return {data};
        }};
      },...opts};
    const map=new T.CanvasTexture(canvas);
    const material=name==='metro-station-fascia'?
      new T.MeshStandardMaterial({map,emissiveMap:map}):new T.MeshBasicMaterial({map,toneMapped:false});
    const mesh=new T.Mesh(new T.PlaneGeometry(2,.4),material);
    mesh.name=name;
    scene.add(mesh);
    return mesh;
  }
  panel('metro-hall-prints',1024,560);
  panel('metro-station-fascia',896,128);
  panel('metro-hall-prints',1024,560,{isConnected:true,reject:true});
  panel('metro-hall-prints',1024,559,{reject:true});
  panel('metro-hall-prints-copy',1024,560,{reject:true});
  panel('metro-station-fascia',896,128,{tagName:'IMG',reject:true});
  panel('metro-station-fascia',897,128,{reject:true});
  panel('metro-hall-prints',1024,560,{reject:true}).material.toneMapped=true;
  const unlit=panel('metro-station-fascia',896,128,{reject:true});
  unlit.material.emissiveMap=null;
  Object.defineProperty(unlit.material.map,'image',{get(){assert.fail('woke an unrelated sheet');}});
  const {rows}=sender.sample(0,0);
  assert.equal(rows.length,2,'missing concourse prints or station name');
  assert.equal(reads,0);
  const sheets=new Map();
  for (let i=0;i<4;i++) {
    const next=await sender.drain([]);
    if (!next) break;
    for (const p of await unpackScenes(next)) sheets.set(p.id,p.bytes);
  }
  assert.equal(reads,2);
  for (const [i,w,h] of [[0,1024,560],[1,896,128]]) {
    assert.equal(rows[i][3],3);
    const b=sheets.get(rows[i][2]);
    assert.equal(b.length,16+4*w*h);
    assert.equal(b.readUInt32LE(4),w);
    assert.equal(b.readUInt32LE(8),h);
    assert.deepEqual([...b.subarray(-4)],[10,20,30,255]);
  }
  assert.equal(sender.sample(0,0).pending,false);
  assert.equal(await sender.drain([]),undefined);
  assert.equal(reads,2);
}

async function fixture(exe) {
  const station=new T.Scene(),body=new T.Group();
  station.add(body,new T.HemisphereLight(0xffffff,0xaaaaaa,2.85),new T.DirectionalLight(0xffffff,1.17));
  // Negative kilometre cell, rotated parent, non-uniform local scales.
  const ox=-2000,oz=26000;
  body.position.set(ox+900.313,8.583,oz+1.892);
  body.rotation.set(.2,-.4,.04,'YXZ');
  const door=new T.BoxGeometry(.6,2,.05);
  const leaf=new T.InstancedMesh(door,new T.MeshStandardMaterial({color:0xba7540}),2);
  const rot=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),.13);
  leaf.setMatrixAt(0,new T.Matrix4().makeTranslation(-.3,0,0));
  leaf.setMatrixAt(1,new T.Matrix4().compose(new T.Vector3(.3,0,0),rot,new T.Vector3(1,.81,.91)));
  const glass=new T.Mesh(door,new T.MeshStandardMaterial({transparent:true,roughness:.16,opacity:.35}));
  const box=new T.Mesh(door,new T.MeshBasicMaterial({color:new T.Color(1.7,.8,.1)}));
  box.material.side=T.DoubleSide;
  body.add(leaf,glass,box);
  const pixels=new Uint8ClampedArray([1,2,3,255,11,12,13,200]);
  const canvas={tagName:'CANVAS',width:2,height:1,isConnected:false,
    getContext(){return {getImageData(){return {data:pixels}}};}};
  const tex=new T.CanvasTexture(canvas);
  const sign=new T.Mesh(new T.PlaneGeometry(2,.4),new T.MeshBasicMaterial({map:tex}));
  sign.name='metro-sign-track';
  const unrelated=sign.clone();unrelated.name='menu';
  const attached=sign.clone();
  attached.material=new T.MeshBasicMaterial({map:new T.CanvasTexture({...canvas,isConnected:true})});
  const hidden=box.clone();hidden.visible=false;
  hidden.material=new T.MeshStandardMaterial({color:0x94767a});
  hidden.geometry=new T.BoxGeometry(28,.45,5);
  const remote=box.clone();remote.name='mp-peers';
  body.add(sign,unrelated,attached,hidden,remote);
  const st={mode:'walk',pos:body.position.clone(),yaw:.9,metro:{view:{scene:station}}};
  const game=globalThis.__game={THREE:T,worldFrames:4,manifest:{origin:{lat:37,lon:127,kx:88000,kz:111000}},
    keys:new Set(),env:{sun:{h:12,alt:47,az:123}},clockH:()=>12,st,
    camera:new T.PerspectiveCamera(64,1.6,.04,1000),npc:{metroGuests:original}};
  game.camera.position.copy(st.pos);
  const files=sceneFiles(root,{evaluate:linked});
  let vertices=0,worst=0;
  function geometry(doc) {
    for (let i=0;i<2;i++) {
      const [,id,,,x,y,z,qx,qy,qz,qw,sx,sy,sz]=slot(doc,i);
      const raw=read(id),m=new T.Matrix4();
      leaf.getMatrixAt(i,m);
      m.premultiply(leaf.matrixWorld);
      for (let j=0;j<door.attributes.position.count;j++) {
        const at=16+56*j;
        const actual=new T.Vector3(raw.readFloatLE(at),raw.readFloatLE(at+4),raw.readFloatLE(at+8))
          .multiply(new T.Vector3(sx,sy,sz)).applyQuaternion(new T.Quaternion(qx,qy,qz,qw))
          .add(new T.Vector3(x,y,z));
        const p=new T.Vector3().fromBufferAttribute(door.attributes.position,j).applyMatrix4(m);
        const expected=new T.Vector3(oz-p.z,p.x-ox,p.y).multiplyScalar(100);
        worst=Math.max(worst,10*actual.distanceTo(expected));
        vertices++;
      }
    }
    assert.ok(worst<.06);
  }
  try {
    assert.ok(installScenes());
    const source=worldFrame(),initial=source.secondary;
    assert.ok(initial.pending && game.npc.metroGuests!==original);
    const pending=files.frame(initial);
    assert.equal(pending.readUInt32LE(4),0);
    await files.pending;
    const current=worldFrame();
    assert.ok(!current.secondary.pending);
    const block=files.frame(current.secondary);
    assert.equal(block.readUInt32LE(4),5);
    assert.deepEqual([0,1,2,3,4].map(i=>slot(block,i)[3]),[0,0,1,2,3]);
    const id=slot(block,0)[1],notice=slot(block,4)[2];
    assert.equal(slot(block,1)[1],id);
    assert.notEqual(slot(block,2)[1],id);
    assert.equal(read(slot(block,3)[1]).readUInt32LE(8),door.index.count*2);
    assert.deepEqual(read(notice).subarray(16),Buffer.from(pixels));
    assert.ok(Math.abs(slot(block,3)[14]-1.7)<.00001);
    geometry(block);
    const writer=frameWriter(root,126,()=>1000);
    const ack=Buffer.alloc(12);
    ack.write('KXA1');ack.writeUInt32LE(126,4);
    ack.writeUInt32LE(capabilities.scene|capabilities.hall|capabilities.activities|capabilities.transport|capabilities.viewer,8);
    current.scene=block;
    assert.deepEqual(writer.write(current,1),encodeFrame(current,126,1));
    assert.deepEqual(writer.write({...current,scene:null,viewerFlags:14},1),encodeFrame(current,126,1));
    await writer.prepare();
    writeFileSync(join(root,'Features.kxl'),ack);
    // A secondary scene owns the frame. Do not append stale outdoor data.
    current.transport=current.activities=Buffer.of(1);
    const first=writer.write(current,2);
    assert.ok(writer.scene && first.includes('SCN1') && !first.includes('ACT1') && !first.includes('MOV1'));
    writeFileSync(join(root,'Shut.kwf'),first);
    const hall={seats:16601,flags:0,sky:2.6,centre:current.player.position};
    const tour=writer.write({...current,hall},2);
    assert.ok(writer.hall && tour.includes('HLL1') && !tour.includes('SCN1') &&
      !tour.includes('ACT1') && !tour.includes('MOV1'));
    assert.deepEqual(writer.write({...current,hall:{...hall,sky:13}},2),first);
    assert.deepEqual(writer.write({...current,viewerFlags:12},2),first);
    assert.deepEqual(writer.write({...current,hall,viewerFlags:14},2),tour);
    const outside={...current,secondary:null,scene:null};
    const street=writer.write(outside,2);
    const seats=writer.write({...outside,viewerFlags:12},2);
    assert.equal(seats.length,street.length+12);
    assert.ok(seats.includes('VWR1') && seats.includes('ACT1') && seats.includes('MOV1'));
    for (const bad of [0,1,2,6,9,15,16,256,12.1,NaN])
      assert.deepEqual(writer.write({...outside,viewerFlags:bad},2),street);

    // An old build never receives a new tag. Only the joint extension
    // on a walking, outdoor camera may include an entrance transform.
    const entry={eye:true,inside:true,reading:true,opening:true,along:.6,across:.776,intensity:38};
    assert.deepEqual(writer.write({...outside,passage:entry},2),street);
    const portal=frameWriter(root,126,()=>1100);
    portal.allowPassage();
    const extra=Buffer.from(ack);
    extra.write('KXB1');extra.writeUInt32LE(16384,8);
    writeFileSync(join(root,'Features2.kxl'),extra);
    const features=Buffer.from(ack);
    features.writeUInt32LE(capabilities.landmarks,8);
    writeFileSync(join(root,'Features.kxl'),features);
    const through=portal.write({...outside,passage:entry},2);
    assert.ok(portal.passage && through.subarray(-24,-20).toString('latin1')==='PLS1');
    writeFileSync(join(root,'Through.kxl'),through);
    for (const bad of [{eye:false},{prompt:true},{reading:true,inside:false},{button:true},
      {intensity:81},{along:NaN},{across:-.2},{along:0,across:.1}])
      assert.throws(()=>portal.write({...outside,passage:{...entry,...bad}},2),/palace passage/);

    st.metro.ride={seated:true};st.metro.hideSelf=true;
    const guest={arch:'kr-office-m',phase:.37,gaitMode:1,x:st.pos.x,z:st.pos.z,y:3.7,_gy:8,yaw:.2};
    const offstage={...guest,x:guest.x+.2};
    game.npc.metroGuests(.05,[{lk:guest,y:8,private:'never transmit'},
      {lk:offstage,y:-1e4},{lk:offstage,y:NaN}]);
    const before=files.bytes;
    leaf.setMatrixAt(0,new T.Matrix4().makeTranslation(-.93,0,0));
    leaf.setMatrixAt(1,new T.Matrix4().makeTranslation(.93,0,0));
    pixels[0]=55;tex.needsUpdate=true;
    const next=worldFrame(),queued=files.frame(next.secondary);
    assert.equal(slot(queued,4)[2],notice);
    assert.equal(next.actors.length,1);
    assert.equal(next.actors[0][4],guest._gy);
    assert.equal(guest.y,3.7);
    assert.ok(!JSON.stringify(next).includes('never transmit'));
    await files.pending;
    const opened=worldFrame();
    const update=opened.scene=files.frame(opened.secondary);
    assert.equal(update.readUInt32LE(0),6);
    assert.equal(slot(update,0)[1],id);
    assert.notDeepEqual(slot(update,0).slice(4,7),slot(block,0).slice(4,7));
    const change=slot(update,4)[2];
    assert.notEqual(change,notice);
    assert.deepEqual(read(change).subarray(16),Buffer.from(pixels));
    assert.equal(files.bytes-before,16+pixels.length);
    geometry(update);
    writeFileSync(join(root,'Open.kwf'),writer.write(opened,3));

    // The same two people face one another on any platform. The visitor
    // already walking out notices the waiting one first. Keep responses
    // in the optional face rows and out of the shared passenger records.
    const frame={}, board={platform:true,mode:'stand',at:{frame,x:.43,z:5,turn:0},lk:{...guest,hs0:17},y:8};
    const leave={...board,mode:'walk',at:{frame,x:-.43,z:8,turn:Math.PI},lk:{...guest,hs0:53,yaw:.2+Math.PI}};
    const beforeGuest=JSON.stringify([board,leave]), detail=globalThis.__koopDetail;
    const meet=(...list)=>{
      game.npc.metroGuests(.05,list);
      return worldFrame().faces.map(f=>f.slice(1,4));
    };
    const none=[0,0,0];
    try {
      globalThis.__koopDetail={budget:{level:1}};
      assert.deepEqual(meet(leave,board),[none,none]);
      globalThis.__koopDetail.budget.level=2;
      const early=meet(leave,board);
      assert.ok(early[0][0]<0);
      assert.deepEqual(early[1],none);
      leave.at.z=6.33;
      const pair=meet(leave,board);
      assert.ok(pair[0][0]<0 && pair[1][0]<0 && pair[1][1]>.5 && pair[1][2]>0);
      assert.deepEqual(meet(board,leave),pair.reverse());
      assert.deepEqual(meet(leave),[none]);
      for(const other of [{held:true},{scared:true},{platform:false},{mode:'walk'},
        {at:{...board.at,frame:{}}},{at:{...board.at,x:1.58}}])
        assert.deepEqual(meet(leave,{...board,...other}),[none,none]);
      assert.deepEqual(meet(leave,{...board,y:-1e4}),[none]);
      const quiet={...board,lk:{...board.lk,hs0:leave.lk.hs0^16}};
      assert.deepEqual(meet(leave,quiet),[none,none]);
      const smile=meet(leave,{...board,lk:{...board.lk,hs0:leave.lk.hs0^9}});
      assert.ok(smile[1][0]<0 && smile[1][1]===0 && smile[1][2]>0);
      leave.at.z=5;
      assert.deepEqual(meet(leave,board),[none,none]);
      leave.at.z=8;
      assert.equal(JSON.stringify([board,leave]),beforeGuest);
    } finally { globalThis.__koopDetail=detail; }

    body.visible=false;
    st.metro.ride=null;
    st.metro.streetView=true;
    assert.equal(worldFrame().secondary.flags,3);
    assert.equal(worldFrame().secondary.rows.length,0);
    st.metro=null;
    assert.ok(!worldFrame().secondary && game.npc.metroGuests===original);
    assert.equal(files.frame(),undefined);
    st.metro={view:{scene:station}};
    body.visible=true;
    const earlier=files.transfer;
    files.frame(worldFrame().secondary);
    await files.pending;
    const revisit=files.frame(worldFrame().secondary);
    assert.equal(earlier.received,files.transfer.received);
    assert.ok(files.transfer.reused>earlier.reused);
    assert.equal(slot(revisit,0)[1],id);
    assert.equal(slot(revisit,4)[2],change);
    for (const [i,value] of [[0,0],[1,-1],[2,1],[3,6],[4,NaN],[7,Infinity],[11,0],[14,.5],[15,1.01]]) {
      const row=slot(block,0);row[i]=value;
      assert.throws(()=>sceneBlock({...initial,rows:[row]}));
    }
    assert.throws(()=>sceneBlock({...initial,flags:8}));
    assert.throws(()=>sceneBlock({...initial,rows:[slot(block,0),slot(block,0)]}));
    const face=read(notice),bad=Buffer.from(face);
    for (const aliases of [[[1,'missing']],[[0,'bad']],[[2]],['not-an-entry']])
      await assert.rejects(unpackScenes({items:[],data:'',aliases},new Map()),/Invalid scene reference/);
    const saved=new Map([['stored',{size:1024}]]);
    await assert.rejects(unpackScenes({items:[],data:'',aliases:[[4,'stored'],[4,'stored']]},saved));
    await assert.rejects(unpackScenes({items:[[4,32]],data:'1',aliases:[[4,'stored']]},saved));
    bad.writeUInt32LE(4097,4);
    const request={items:[[1,face.length]],data:gzipSync(bad).toString('base64')};
    await assert.rejects(unpackScenes(request));
    request.data=gzipSync(face).toString('base64');
    await assert.rejects(unpackScenes({...request,items:[[1,face.length],[1,face.length]]}));
    await assert.rejects(unpackScenes({...request,items:[[1,face.length-1]]}));
    execFileSync(exe,[root,'Shut','Open'],{stdio:'inherit'});
    console.log('Door vertices, worst error (mm)',vertices,worst);
    const prepaid=files.bytes;
    for(let i=0;i<485;i++) {
      const idle=worldFrame().secondary;
      assert.ok(!idle.pending);
      assert.equal(files.frame(idle).readUInt32LE(4),5);
    }
    // Long stop at a reader. The hidden platform was kept available but
    // no draw was sent and walking onto it needs no second transfer.
    hidden.visible=true;
    const walk=worldFrame().secondary;
    assert.equal(walk.pending,false);
    assert.equal(files.frame(walk).readUInt32LE(4),6);
    assert.ok(files.bytes<=prepaid);
    hidden.geometry.attributes.position.needsUpdate=true;
    const edited=worldFrame().secondary;
    assert.ok(edited.pending);
    assert.equal(files.frame(edited).readUInt32LE(4),5);
    await files.pending;
    assert.equal(files.frame(worldFrame().secondary).readUInt32LE(4),6);
    // Swapping in another detached canvas need not invalidate a texture
    // version. The pending upload must never try reading the replacement.
    tex.needsUpdate=true;
    assert.ok(worldFrame().secondary.pending);
    tex.image={...canvas,getContext(){assert.fail('read a replaced sign');}};
    assert.equal(await globalThis.__koopScenes.drain([]),undefined);
    assert.equal(worldFrame().secondary.rows.length,5);
    tex.image=canvas;
    await printedBoards(game);
    await longTrack(game,30724);
    await longTrack(game,240004);
    await hallPrints(game);
  } finally {
    await files.close();
    assert.equal(files.bytes,0);
    assert.ok(game.npc.metroGuests===original && !globalThis.__koopScenes);
    assert.ok(!readdirSync(root).some(name=>name.endsWith('.ksb')));
    delete globalThis.__game;
  }
}

try {
  const exe=join(root,process.platform==='win32'?'scene.exe':'scene');
  const flags=process.argv.includes('--sanitize') ?
    ['-O1','-fsanitize=address,undefined','-fno-sanitize-recover=all','-fno-omit-frame-pointer',
      ...(process.platform==='linux'?['-no-pie']:[])] : ['-O3'];
  const cpp=fileURLToPath(new URL('../../../apps/unreal/BuildTools/scenes.cpp',import.meta.url));
  compile(['-std=c++17','-Wall','-Wextra','-Werror',...flags,cpp,'-o',exe],{stdio:'inherit'});
  await fixture(exe);
  // A malformed optional pose must not interrupt the rest of the game.
  const identity=Buffer.from(new Float32Array([1,0,0,8, 0,1,0,-5, 0,0,1,3]).buffer);
  const pose={resident:7,kind:1,light:.55,rough:.75,centre:[-100,200,15],palette:identity.toString('base64')};
  assert.deepEqual(matchBlock(pose).subarray(32),identity);
  identity.writeFloatLE(.2,4);
  assert.equal(matchBlock({...pose,palette:identity.toString('base64')}),undefined);
  assert.equal(matchBlock({...pose,resident:0}),undefined);
  if (process.argv.includes('--roster')) {
    const { checkRoster }=await import('./test-roster.mjs');
    await checkRoster(root,flags);
  }
  if (process.argv.includes('--match')) {
    const { checkMatches }=await import('./test-match.mjs');
    await checkMatches(root,flags);
  }
  if (process.argv.includes('--ride')) {
    const { ride }=await import('./check-scene-trip.mjs');
    await ride(exe,root);
  }
} finally {
  rmSync(root,{force:true,recursive:true});
}
