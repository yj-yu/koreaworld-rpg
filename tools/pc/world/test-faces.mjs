import { strict as assert } from 'node:assert';
import { mkdtempSync,readFileSync,writeFileSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { worldFrame } from './frame.mjs';
import { encodeFrame } from './protocol.mjs';
import { gaitBlock,withLayers,frameWriter } from './layers.mjs';
import { faceBlock } from './faces.mjs';
import { citizenRigs } from './models.mjs';
import { labHex,packLin,SHOW_L } from '../../../public/avatar/look.js';
import { skinTone } from '../../../public/people/faces.js';
import { tuckWaist,fitWaist } from './waist.mjs';
import { coverWrists,fitCuffs,measureRoom } from './arm-room.mjs';
import { compile } from '../../../scripts/lib/cxx.mjs';

// A waistband clips a simplified sweater. The matching sleeve, head, feet
// and the hem itself must stay exactly where they were in the original.
{
  const position=Float32Array.of(-.1,.9,.1,.1,.9,.1,0,1,.1, 0,.93,.11,-.08,.92,.08,.08,.92,-.1,
    -.13,.93,.08,.13,.94,.09,0,.91,.1, 0,.12,.02,0,1.73,.03);
  const mesh={position,classes:[3,3,3,4,4,4,3,3,3,4,1],pair:[0,0,0,0,0,0,8*257,8*257,8*257,16*257,5*257],
    index:[0,1,2,3,4,5,6,7,8]};
  const before=position.slice();
  assert.ok(tuckWaist(mesh));
  assert.ok(position[11]<.1 && before[11]-position[11]<.025);
  for (let i=0;i<position.length;i++) if (i<9 || i>=18 || i%3===1) assert.equal(position[i],before[i]);
  assert.ok(!tuckWaist(mesh),'do not tighten a second time');
  const h={slots:[{map:'joggers-f-c'},{map:'hoodie-f-c'}],kinds:{cloth:{slot:[0,0,0,1,1,1]}},bones:[{name:'Hips'}]};
  const legs={name:'cloth',position:before.slice(9,18),index:[0,1,2],own:[0,1,2]};
  const top={...legs,position:before.slice(0,9),own:[3,4,5],joints:new Uint8Array(24)};
  assert.ok(fitWaist(h,[legs,top]));
  assert.deepEqual(legs.position,position.slice(9,18));
  assert.deepEqual(top.position,before.slice(0,9));
  h.slots[0].map='skirt-f-c';
  legs.position=before.slice(9,18);
  assert.ok(!fitWaist(h,[legs,top]));
  assert.deepEqual(legs.position,before.slice(9,18));
}

// Keep the exposed palm as authored, restore only the missing cuff, and
// leave gloves and unknown source layouts alone.
{
  const h={leg:.9,bones:['L','R'].flatMap((s,i)=>['Wrist','LowerArm'].map((j,k)=>({name:j+'.'+s,bindP:[i?1:-1,k*.3,0]})))};
  const source=[0,1,2,2,1,3,4,5,6],p=Float32Array.of(-1,0,0,-1,0,.02,-1,.02,0,-1,.02,.02,0,0,0,0,.02,0,0,0,.02);
  const m={a:{position:[p.slice()],normal:[Float32Array.from(p,(_,i)=>i%3===2?1:0)]},index:[0,1,2]};
  coverWrists({...h,gloved:true},m,source);
  coverWrists(h,m,[2,1,0,...source.slice(3)]);
  assert.deepEqual(m.index,[0,1,2]);
  coverWrists(h,m,source);
  assert.deepEqual([...m.index],source.slice(0,6));
  assert.ok(m.a.position[0][11]<p[11]);
  for (let i=0;i<p.length;i++) if (i!==11) assert.equal(m.a.position[0][i],p[i]);
}

// The shirt edge under a knit top should sit inside the opening without
// changing the exposed hem, a narrower fold, or the outer sleeve.
{
  const h={bones:[{name:'Wrist.R',bindP:[0,0,0]},{name:'LowerArm.R',bindP:[0,.25,0]}],
    kinds:{cloth:{slot:[0,0,0,0,1]}},slots:[{map:'shirt-m-c'},{map:'sweater-v-m-c'}]};
  const shirt={name:'cloth',position:Float32Array.of(.044,.04,0, .044,-.01,0, .01,.04,0, .05,.12,0),
    own:[0,1,2,3],joints:new Uint8Array(16).fill(1)};
  const outer={name:'cloth',position:Float32Array.from({length:24},(_,i)=>[.04,.03,0][i%3]),
    own:Array.from({length:8},(_,i)=>4+i),joints:new Uint8Array(48).fill(1)};
  const before=shirt.position.slice(),outside=outer.position.slice();
  fitCuffs(h,[shirt]);
  assert.deepEqual(shirt.position,before);
  fitCuffs(h,[shirt,outer]);
  assert.ok(shirt.position[0]<.04 && shirt.position[0]>.036);
  assert.deepEqual(shirt.position.slice(1),before.slice(1));
  assert.deepEqual(outer.position,outside);
}

// A wrist already clear of the hip needs a little extra space in a
// winter coat. Short sleeves and isolated trim should keep the same pose.
{
  const names=['Hips','Shoulder.L','UpperArm.L','LowerArm.L','Wrist.L'];
  const bones=names.map((name,i)=>({name,parent:names[i-1],bindP:[i?.24:0,[1,1.4,1.35,1.1,.85][i],0]}));
  const matrices=bones.flatMap(({bindP:[x,y,z]})=>[1,0,0,x,0,1,0,y,0,0,1,z]);
  const actor={names,play(){},world:()=>matrices};
  function coat(radius,count=12) {
    const cloth={position:[.18,1,0],joints:[0,0,0,0]};
    for (let i=0;i<count;i++) {
      cloth.position.push(.24,.89+i*.002,radius);
      cloth.joints.push(3,0,0,0);
    }
    return measureRoom(actor,{bones,leg:1,kinds:{cloth}},{T:2});
  }
  assert.deepEqual(coat(.03),[]);
  assert.deepEqual(coat(.08,1),[]);
  const [[joint,q]]=coat(.08);
  assert.equal(joint,'UpperArm.L');
  assert.ok(q[2]>0 && q[2]<.1);
}

// Each of the two cuffs and the neckline must have continuous skin from
// one joint to the next, even if a full-resolution garment covered it.
function seam({pair,share,index},joint) {
  const bridge=joint*256+joint-1,links=new Map();
  for (let i=0;i<index.length;i+=3) {
    const triangle=index.subarray(i,i+3);
    if (!triangle.every(v=>pair[v]===bridge)) continue;
    for (const v of triangle) {
      if (!links.has(v)) links.set(v,new Set());
      for (const w of triangle) links.get(v).add(w);
    }
  }
  const from=new Set([...links.keys()].filter(v=>share[v]<.1));
  for (const v of from) for (const w of links.get(v)) from.add(w);
  return [...from].some(v=>share[v]>.9);
}

const dir=mkdtempSync(join(tmpdir(),'koop-expression-'));
const save=(key,bytes)=>writeFileSync(join(dir,key),bytes);
try {
  const active=[];
  for await (const {body,index:i,person} of citizenRigs()) {
    assert.equal(tuckWaist(person),false,body.id+' has a stable waistband');
    for (const [i,pair] of person.pair.entries()) {
      if (person.position[i*3+1]>.025) continue;
      const a=pair>>8,b=pair&255;
      if (a===16 && b===15 || a===19 && b===18) assert.equal(person.share[i],1,body.id+' sole');
      if (a===15 && b===16 || a===18 && b===19) assert.equal(person.share[i],0,body.id+' sole');
    }
    for (const joint of [5,9,13]) assert.ok(seam(person,joint),body.id+' has a continuous joint '+joint);
    active.push({
      arch:body.id,x:i,y:20,z:0,yaw:0,hdY:i%2?.48:-.4,hs:.98,wf:.9+i*.02,spd:.5,
      p:.25+i/32,idlePhase:.25+i/32,gaitMode:[1,2,0,-1,-2,-3][i%6],
      c:0x4885cc,lk:[i===8?-0xcd8663:0xda916e,i%3?0x130e0c:-0x30180c,i%2?0x15203a:-0x10283a],
      npc:{uuid:'private-walker-'+i},index:i
    });
  }
  const game={
    manifest:{origin:{lat:37,lon:127,kx:88000,kz:111000}},worldFrames:60,keys:new Set(),
    st:{mode:'walk',pos:{x:9,y:2,z:0},yaw:.9},
    camera:{position:{x:9,y:3,z:2},quaternion:{x:0,y:0,z:0,w:1},aspect:16/9,fov:61},
    npc:{active,crowd:[active[3]],visualPose:a=>[a.gaitMode+.38*(a.index%2?.82:.34),
      a.index+(a.index%2?.34:.15),3.2,[10,7,0][a.index%3]]},
    env:{sun:{h:12,alt:30,az:180}}
  };
  const frame=worldFrame(game);
  const ack=Buffer.alloc(12);
  ack.write('KXA1');ack.writeUInt32LE(21,4);
  const base=encodeFrame(frame,21,11);
  const link=frameWriter(dir,21,undefined,true);
  await link.prepare();
  assert.equal(frame.faces.length,active.length);
  assert.equal(frame.actors.length,active.length);
  assert.ok(!JSON.stringify(frame).includes('private-walker'));
  const reverse=worldFrame({...game,npc:{...game.npc,active:[...active].reverse()}});
  for (const [i,a] of frame.actors.entries()) {
    const j=reverse.actors.findIndex(r=>r[0]===a[0]);
    assert.equal(j,active.length-i-1);
    assert.deepEqual(reverse.faces[j].slice(1),frame.faces[i].slice(1));
  }
  const extra=faceBlock(frame),gait=gaitBlock(frame);
  assert.equal(extra.length,active.length*44);
  assert.equal(extra.readUInt32LE(40),83);
  assert.equal(faceBlock({...frame,faces:[]}),undefined);
  for (const [k,bad] of [[0,1],[1,NaN],[2,2],[3,-2],[4,-1],[5,0],[6,2**24],[7,'0'],[8,-1],[9,2.5],[10,12]]) {
    const copy=structuredClone(frame);
    copy.faces[0][k]=bad;
    assert.throws(()=>faceBlock(copy));
  }
  for (const bits of [8,1,9]) {
    ack.writeUInt32LE(bits,8);
    save('Features.kxl',ack);
    const writer=frameWriter(dir,21);
    await writer.prepare();
    const b=writer.write(frame,11);
    assert.deepEqual(writer.write({...frame,gestures:[[0,1,1,.55,.7,.14,.2]]},11),b,
      'legacy face readers receive no extra motion');
    assert.deepEqual(b,bits===8?base:withLayers(base,{GAI1:gait,FAC1:bits===9?extra:undefined}));
    if (bits===9) assert.deepEqual(writer.write({...frame,faces:[]},11),withLayers(base,{GAI1:gait}));
  }
  // Reversed block order and an odd-sized unknown block force unaligned reads.
  const wrap=(F=extra,G=gait)=>withLayers(base,{ODD1:Buffer.alloc(3),FAC1:F,GAI1:G});
  const full=wrap();
  save('Expression.kxl',full);
  const wrong=Buffer.from(extra);
  wrong.writeUInt32LE(1,0);
  save('WrongActor.kxl',wrap(wrong));
  save('WrongSize.kxl',wrap(extra.subarray(1)));
  save('MissingGait.kxl',wrap(extra,null));
  const flags=Buffer.from(extra);
  flags.writeUInt32LE(96,40);
  save('BadFlags.kxl',wrap(flags));
  const repeated=Buffer.from(full);
  repeated.write('FAC1',16+base.length);
  save('Repeated.kxl',repeated);
  // Compare the native relative colour transfer with the source range
  // from avatar/look.js and the lightness correction in people/wardrobe.
  const tone=(l,a,b)=>skinTone((l+SHOW_L)*.82,a,b);
  const reference=tone(62.7,11.6,17.8),samples=[];
  for(let l=54;l<=72;l++) for(let a=6;a<=16;a++) for(let b=13;b<=23;b++) {
    const entry=Buffer.alloc(16);
    entry.writeUInt32LE(packLin(labHex(l+SHOW_L,a,b)));
    tone(l,a,b).forEach((value,i)=>entry.writeFloatLE(value/reference[i],4+4*i));
    samples.push(entry);
  }
  save('Tones.bin',Buffer.concat(samples));
  const cpp=fileURLToPath(new URL('../../../apps/unreal/BuildTools/faces.cpp',import.meta.url));
  const bin=join(dir,'expression');
  const flagsCpp=process.argv.includes('--sanitize')
    ? ['-O1','-fsanitize=address,undefined','-fno-omit-frame-pointer','-fno-sanitize-recover=all']
    : ['-O3'];
  compile(['-std=c++17','-Wall','-Wextra','-Werror',...flagsCpp,cpp,'-o',bin],{stdio:'inherit'});
  execFileSync(bin,[dir],{stdio:'inherit'});
  assert.ok(readFileSync(join(dir,'Vertices.bin')).length>300000);
} finally {rmSync(dir,{force:true,recursive:true});}
