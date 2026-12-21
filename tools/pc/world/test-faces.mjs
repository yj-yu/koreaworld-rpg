import { strict as assert } from 'node:assert';
import { mkdtempSync,readFileSync,writeFileSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { worldFrame } from './frame.mjs';
import { encodeFrame } from './protocol.mjs';
import { gaitBlock,withLayers,frameWriter } from './layers.mjs';
import { faceBlock,augment } from './faces.mjs';
import { fitFeatures } from './face-fit.mjs';
import { citizenRigs } from './models.mjs';

const dir=mkdtempSync(join(tmpdir(),'koop-expression-'));
const save=(key,bytes)=>writeFileSync(join(dir,key),bytes);
try {
  const active=[];
  let before=0,after=0,samples=0;
  for await (const {body,index:i,prim} of citizenRigs()) {
    const base=prim.getAttribute('POSITION').getCount(),g=augment(prim,false);
    const first=fitFeatures(g,base,false);
    const head=g.attributes.position.array.slice(0,3*base);
    fitFeatures(g,base);
    const last=fitFeatures(g,base,false);
    assert.deepEqual(g.attributes.position.array.subarray(0,3*base),head);
    for (const part of ['eyes','cheeks','mouth','glasses','mask']) {
      const stat=last.counts[part];
      assert.ok(stat.samples>0 && stat.min>.0005,body.id+' '+part);
      before+=first.counts[part].leaks;
      after+=stat.leaks;
      samples+=stat.samples;
    }
    g.dispose();
    active.push({
      arch:body.id,x:i,y:20,z:0,yaw:0,hdY:i%2?.48:-.4,hs:.98,wf:.9+i*.02,spd:.5,
      p:.25+i/32,idlePhase:.25+i/32,gaitMode:[1,2,0,-1,-2,-3][i%6],
      c:0x4885cc,lk:[i===8?-0xcd8663:0xda916e,i%3?0x130e0c:-0x30180c,i%2?0x15203a:-0x10283a],
      npc:{uuid:'private-walker-'+i},index:i
    });
  }
  assert.equal(after,0);
  console.log('[PASS] Facial triangle contacts', {before,after,samples});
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
  const link=frameWriter(dir,21);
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
  const cpp=fileURLToPath(new URL('../../../apps/unreal/BuildTools/faces.cpp',import.meta.url));
  const bin=join(dir,'expression');
  const flagsCpp=process.argv.includes('--sanitize')
    ? ['-O1','-fsanitize=address,undefined','-fno-omit-frame-pointer','-fno-sanitize-recover=all']
    : ['-O3'];
  execFileSync(process.env.CXX||'c++',['-std=c++17','-Wall','-Wextra','-Werror',...flagsCpp,cpp,'-o',bin],{stdio:'inherit'});
  execFileSync(bin,[dir],{stdio:'inherit'});
  const data=readFileSync(join(dir,'Vertices.bin'));
  assert.ok(data.length>300000);
  if (process.argv.includes('--webgl')) {
    const {compareFaces}=await import('./test-face-webgl.mjs');
    await compareFaces(game,frame,extra,data);
  }
} finally {rmSync(dir,{force:true,recursive:true});}
