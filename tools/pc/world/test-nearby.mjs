// Exercise the live wardrobe using two street profiles and three actual
// camera handoffs. No cooked region or game save is needed for this test.
import { strict as assert } from 'node:assert';
import { mkdtempSync,readFileSync,writeFileSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { lookFor } from '../../../public/npc/citizen-avatar.js';
import { enableCloseups,closeups } from './nearby.mjs';
import { worldFrame } from './frame.mjs';
import { encodeFrame } from './protocol.mjs';
import { capabilities,gaitBlock,withLayers,frameWriter,nearBlock } from './layers.mjs';
import { faceBlock } from './faces.mjs';
import { cues,installConversations } from './conversations.mjs';
import { holdsPhone } from './handset.mjs';
import { gestureBlock } from './social-motion.mjs';
import { attachDetail,profile } from './detail.mjs';
import { compile } from '../../../scripts/lib/cxx.mjs';

const person=(arch,seed,x)=>({
  ...lookFor({sex:'남자',age:26},arch,seed,1.71),
  x,y:12,z:0,arch,npc:{uuid:'private-'+seed},carry:null,
  yaw:.58,hs:1,hdY:-.2,p:.225,gaitMode:1,fadeMode:0,fadePhase:.625,fadeWeight:.375
});
const first=person('kr-office-f',816,1),second=person('kr-worker',601,2);
Object.assign(second,{p:15.875/16,gaitMode:2,fadeWeight:0});
const game={
  manifest:{origin:{lat:37,lon:127,kx:88000,kz:111000}},worldFrames:53,keys:new Set(),
  st:{mode:'walk',pos:{x:1,y:12,z:2},yaw:1},
  camera:{position:{x:0,y:13.5,z:0},quaternion:{x:0,y:0,z:0,w:1},aspect:16/9,fov:61},
  npc:{active:[first,second],crowd:[first]},env:{sun:{h:10,alt:33,az:123}},residentBody:{}
};
const dir=mkdtempSync(join(tmpdir(),'koop-near-')),session=873;
const save=(name,bytes)=>writeFileSync(join(dir,name),bytes);
const channel=closeups(dir,session,'ultra',undefined,'stance');
try {
  assert.equal(closeups(dir,session,'shared'),undefined);
  assert.equal(closeups(dir,session,'mini'),undefined);
  assert.equal(worldFrame(game).candidates,undefined);
  globalThis.window={__game:game};
  globalThis.document={baseURI:new URL('../../../public/',import.meta.url).href};
  try { await enableCloseups(); } finally { delete globalThis.window;delete globalThis.document; }
  const read=token=>game.residentBody.street.read(token);
  const get=()=>worldFrame(game);
  {
    // Only a selected bag may enter the regular fitting budget. The
    // stance bit remains independent, and old clients still skip bags.
    const old=game.residentBody.street;
    const setup=async bags=>{
      globalThis.window={__game:game};
      globalThis.document={baseURI:new URL('../../../public/',import.meta.url).href};
      try { await enableCloseups({bags,stance:false}); }
      finally { delete globalThis.window;delete globalThis.document; }
    };
    try {
      installConversations({budget:{level:2},cues});
      first.carry=lookFor({sex:'여자',age:31},first.arch,1,1.71).carry;
      assert.ok(first.carry?.w);
      await setup(false);
      assert.deepEqual(get().bags,[[0,2]]);
      assert.deepEqual(get().candidates.map(c=>c[0]),[1]);
      await setup(true);
      const f=get();
      assert.deepEqual(f.bags,[[0,2]]);
      const row=f.candidates.find(c=>c[0]===0);
      assert.ok(row,'a selected handbag lost its wardrobe');
      const token=row[1];
      assert.deepEqual(read(token).base,first.avatar);
      first.sbg=1;
      assert.equal(get().candidates.length,1);
      assert.equal(read(token),undefined);
      delete first.sbg;
      assert.equal(get().candidates.find(c=>c[0]===0)[1],token);
      first.kdT=2;
      assert.equal(get().candidates.length,1);
      first.kdT=0;
      first.carry={h:.95};
      assert.deepEqual(get().candidates.map(c=>c[0]),[1]);
    } finally {
      delete first.sbg;first.kdT=0;first.carry=null;
      delete globalThis.__koopConversations;
      game.residentBody.street=old;
    }
  }
  const initial=get();
  assert.equal(initial.candidates.length,2);
  assert.ok(!JSON.stringify(initial).includes('private-'));
  assert.ok(!JSON.stringify(initial).includes(first.avatar.top));
  const avatarBefore=JSON.stringify(first.avatar);
  const token=initial.candidates[0][1];
  assert.deepEqual(read(token).base,first.avatar);
  first.avatar.colors.top='#4455aa';
  assert.equal(read(token),undefined);
  first.avatar=JSON.parse(avatarBefore);
  const pending=get().candidates[0][1];
  game.st.mode='fly';
  assert.equal(get().candidates,undefined);
  assert.equal(read(pending),undefined);
  game.st.mode='walk';
  game.home={active:true};
  assert.equal(get().candidates,undefined);
  game.home.active=false;
  const retry=closeups(dir,session,'full',()=>({follow(){},ready:6,async close(){}}));
  let calls=0;
  try {
    for (const t of [10,210,320,411]) {
      const frame=get();
      await retry.advance(frame,t,async k=>++calls===1?undefined:read(k));
      assert.equal(frame.near?.length,t===411?1:undefined);
    }
    assert.equal(calls,2);
  } finally { await retry.close(); }
  const testMode=(key,value)=>{
    const old=first[key];
    first[key]=value;
    assert.equal(get().candidates.length,1,key);
    first[key]=old;
  };
  for (const [k,v] of [['sit',true],['wv',1],['carry',{}],['gaitMode',-2],['fadeMode',-1],['kdT',2]]) testMode(k,v);
  // A ready fitting may stay through the fall, the lift and the
  // recovery. A missing pose or a different citizen must release it.
  {
    const old=game.residentBody.street;
    const next=closeups(dir,session,'full',()=>({
      follow(){},set(){},ready:7,async close(){}
    }),'stance');
    let reads=0;
    const sample=async(t,name,index=0)=>{
      const f=get();
      if (name) f.gestures=[[index,cues[name][0],1,1,1,0,0]];
      await next.advance(f,t,async token=>{reads++;return read(token);});
      return f.near?.[0];
    };
    const held=game.npc.active;
    const who=first.npc;
    const oldCrowd=game.npc.crowd;
    try {
      globalThis.window={__game:game};
      globalThis.document={baseURI:new URL('../../../public/',import.meta.url).href};
      try { await enableCloseups(true); } finally { delete globalThis.window;delete globalThis.document; }
      game.npc.active=[first];game.npc.crowd=[];
      first.kdT=4;
      await sample(0,'knocked_down');
      assert.equal(await sample(300,'knocked_down'),undefined);
      first.kdT=0;
      await sample(320);
      const resident=await sample(550);
      assert.ok(resident);
      first.kdT=3;
      for (const name of ['knocked_down','on_stretcher','tumble'])
        assert.deepEqual(await sample(600,name),resident);
      assert.equal(reads,1);
      assert.equal(await sample(650,'knocked_down',1),undefined);
      first.kdT=0;
      await sample(700);
      assert.ok(await sample(950));
      first.kdT=2;
      first.npc={...who,uuid:'different-owner'};
      assert.equal(await sample(1000,'knocked_down'),undefined);
      assert.equal(await sample(1300,'knocked_down'),undefined);
      assert.equal(reads,2);
    } finally {
      delete first.kdT;
      first.npc=who;game.npc.active=held;game.npc.crowd=oldCrowd;
      game.residentBody.street=old;
      await next.close();
    }
  }
  game.npc.crowd=[first,{...first}];
  assert.equal(get().candidates.length,2);
  game.npc.crowd=[first];
  const link=frameWriter(dir,session,()=>Date.now(),true);
  await link.prepare();
  const ack=Buffer.alloc(12);
  ack.write('KXA1');ack.writeUInt32LE(session,4);
  ack.writeUInt32LE(25|capabilities.social|capabilities.handsets|capabilities.stance|capabilities.flyers|capabilities.skewers|capabilities.umbrellas|capabilities.cups|capabilities.bags|capabilities.screen,8);
  save('Features.kxl',ack);
  assert.equal(link.canFit,false);
  assert.ok(!link.write(get(),1).includes('NAR1'));
  assert.equal(link.canFit,true);
  const advance=async(now,allow=true)=>{
    const frame=get();
    await channel.advance(frame,now,read,allow);
    assert.equal(frame.candidates,undefined);
    return frame;
  };
  for (const t of [0,99,199,205]) assert.equal((await advance(t,t<200)).near,undefined);
  assert.equal((await advance(220)).near,undefined);
  await channel.idle();
  const one=await advance(260);
  assert.deepEqual(one.near,[[0,0,1,initial.actors[0][0]]]);
  await channel.idle();
  const both=await advance(305);
  assert.equal(both.near.length,2);
  // Rebuild an arm-only wardrobe from the same fitted vertices. Keep
  // the original bind positions, weight totals and expression curves.
  const file=readFileSync(join(dir,'Close0','Hands.kwh'));
  assert.equal(file.toString('ascii',0,4),'KWH2');
  const head=Buffer.from(file.subarray(0,36)),arms=[];
  const end=36+36*file.readUInt32LE(24);
  for (let i=36;i<end;i+=36) {
    const row=Buffer.from(file.subarray(i,i+36));
    for (let k=28;k<32;k++) if (row[k]>=46) row[k]=row[k+4]=0;
    if (row.readUInt32LE(32)) arms.push(row);
  }
  assert.ok(arms.length>0 && arms.length<file.readUInt32LE(24));
  head.write('KWH1');head.writeUInt32LE(arms.length,24);
  save('Close0/Legacy.kwh',Buffer.concat([head,...arms,file.subarray(end)]));
  assert.equal(JSON.stringify(first.avatar),avatarBefore);
  const base=encodeFrame(both,session,3);
  const GAI1=gaitBlock(both),FAC1=faceBlock(both),NAR1=nearBlock(both);
  const good=link.write(both,3);
  assert.deepEqual(good,withLayers(base,{GAI1,FAC1,NAR1}));
  assert.equal(NAR1.length,32);
  assert.ok(!good.includes('private-'));
  save('Near.kxl',good);
  assert.ok(link.social);
  const gestures=[[0,cues.talk_hand[0],1,.64,.91,.3,.22]];
  const social={...both,gestures};
  const acting=link.write(social,3,channel.motion);
  const offset=acting.indexOf('GST1');
  assert.ok(offset>0 && !acting.includes('private-') && !acting.includes('talk_hand'));
  const GST1=acting.subarray(offset+8);
  assert.equal(GST1.length,24+24*(8+46));
  assert.deepEqual(acting,withLayers(base,{GAI1,FAC1,NAR1,GST1}));
  const fallback=link.write(social,3);
  assert.equal(fallback.length,good.length+8+24+24*8,'render the crowd while fitting');
  assert.equal(channel.motion(0,0),undefined);
  assert.equal(channel.motion(1,3),undefined);
  save('Gestures.kxl',withLayers(base,{ODD1:Buffer.alloc(1),GST1,NAR1,FAC1,GAI1}));
  save('Crowd.kxl',fallback);
  // Starting another action must not accumulate elbow or finger rotation.
  for (const [name,[code,seconds]] of Object.entries(cues)) for (const side of [-1,1]) {
    const f={...both,gestures:[[0,code,side,seconds*.48,.97,.18,.12]]};
    if (name==='umbrella' || name==='cup') {
      assert.throws(()=>gestureBlock(f),/Invalid gesture/);
      continue;
    }
    if (name==='snack') {
      assert.deepEqual(link.write(f,3,channel.motion),good,'no skewer while walking');
      continue;
    }
    if (name==='touch') {
      assert.throws(()=>gestureBlock(f),/Invalid gesture/);
      const hand=f.gestures[0];
      hand.push(-.12,.8,4);
      assert.throws(()=>gestureBlock(f),/Invalid gesture/);
      hand[9]=.4;
      const raised=link.write(f,3,channel.motion);
      hand[8]=.67;
      assert.ok(!raised.equals(link.write(f,3,channel.motion)),'follow the local point on the window');
    }
    if (name==='tumble' || name==='bumped') {
      assert.throws(()=>gestureBlock(f),/Invalid gesture/);
      const action=f.gestures[0];
      if (name==='tumble') {
        action[4]=1;
        action.push(.93,3,.71,.1,.62,.45);
      } else action.push(.6,.8,.5,1);
    }
    if (name==='pick_up') f.gestures[0].push(0,.006,.4,1);
    const bytes=link.write(f,3,channel.motion);
    if (name==='flyer') {
      assert.ok(bytes.includes('GST4') && !bytes.includes('GST2'));
      assert.equal(bytes.length,acting.length+56);
      assert.equal(gestureBlock(f),undefined,'a client without the paper mesh keeps the base pose');
      assert.throws(()=>gestureBlock({...f,gestures:[[0,code,side,1.1,1,0,0]]}),/Invalid gesture/);
      continue;
    }
    if (['pick_up','bow','bow_deep','lean_knees','reassure',
         'knocked_down','on_stretcher','by_fallen','cover_head','calm_down','tumble','bumped'].includes(name)) {
      assert.ok(bytes.includes('GST3'));
      assert.equal(bytes.length,acting.length+26*24+48+(name==='pick_up'?56:0));
      assert.equal(gestureBlock(f),undefined,'requires a client with stance support');
      continue;
    }
    assert.equal(bytes.length,acting.length+(holdsPhone(name)?56:0));
    if (holdsPhone(name)) {
      assert.ok(bytes.includes('GST2') && !bytes.includes('private-'));
      assert.equal(gestureBlock(f),undefined,'no pantomime on an older client');
    }
  }
  assert.deepEqual(link.write(social,3,channel.motion),acting);
  // Use different bodies and widths. A high five uses one hand each.
  const pair=[first,second].map((a,i)=>({...a,arch:i?'kr-youth-m':'kr-office-f',
    wf:i?1.18:1.08,x:1+i*1.1,yaw:i?-Math.PI/2:Math.PI/2,gaitMode:0,fadeWeight:0}));
  const friends=worldFrame({...game,npc:{active:pair}});
  function greet(t,w) {
    const gestures=pair.map((_,i)=>[i,cues.high_five[0],i?1:-1,t,w,0,0,1-i]);
    return link.write({...friends,gestures},4);
  }
  save('Greeting.kxl',greet(.58,1));
  save('Return.kxl',greet(1.22,.15));
  save('Released.kxl',link.write(friends,5));
  const together=pair.map((_,i)=>[i,cues.take[0],i?1:-1,.95,1,0,0,1-i]);
  const clasp=link.write({...friends,gestures:together},4);
  assert.ok(clasp.includes('GST1') && !clasp.includes('GST2'),'no device in a two-handed greeting');
  save('Clasp.kxl',clasp);
  const away=structuredClone(friends);
  away.actors[0][6]+=Math.PI;
  const small=together.map(([i,,side,t,w])=>[i,cues.wave_small[0],side,t,w,0,0]);
  assert.deepEqual(link.write({...away,gestures:together},4),link.write({...away,gestures:small},4),
    'both release when one turns away');
  const separated=structuredClone(friends);
  separated.actors[1][4]+=.3;
  assert.deepEqual(link.write({...separated,gestures:together},4),link.write({...separated,gestures:small},4),
    'do not reach across a step');
  assert.throws(()=>gestureBlock({...friends,gestures:[together[0]]}),/Unpaired handoff/);
  // The first sample of the shared reach must still be the raised wave,
  // even for fitted fingers. At contact only the new solution remains.
  const greeting={...friends,near:both.near.map(([i,slot,rev])=>[i,slot,rev,friends.actors[i][0]])};
  const close=structuredClone(greeting);
  close.actors[1][3]=close.actors[0][3]+.4;
  close.gestures=together.map(([i,,side,t,w])=>[i,cues.hug[0],side,t,w,0,0,1-i]);
  assert.throws(()=>gestureBlock({...close,gestures:[close.gestures[0]]}),/Unpaired greeting/);
  const hug=link.write(close,4,channel.motion);
  save('Embrace.kxl',link.write({...close,near:undefined},4));
  assert.equal(hug.length,link.write(greeting,4).length+8+2*1320);
  assert.ok(!hug.equals(link.write({...close,gestures:small},4,channel.motion)));
  assert.deepEqual(link.write({...greeting,gestures:close.gestures},4,channel.motion),
    link.write({...greeting,gestures:small},4,channel.motion),'stay apart at conversation distance');
  close.actors[1][6]+=Math.PI;
  assert.deepEqual(link.write(close,4,channel.motion),link.write({...close,gestures:small},4,channel.motion));
  close.actors[1][6]-=Math.PI;
  assert.deepEqual(link.write(close,4,channel.motion),hug,'reach the same spots after turning back');
  // Follow both hands over a full stride, changing heading and the
  // follower's height. The original game writes the grip in metres.
  function walk(child,k,lag=.12) {
    const yaw=k*Math.PI/8,c=Math.cos(yaw),s=Math.sin(yaw);
    const following=lag>.4;
    const points=pair.map((p,i)=>({...p,arch:following?(i?'kr-child-boy':'kr-office-m'):i && child?'kr-child-girl':p.arch,
      hs:following?(i?1.048:.974):1,wf:following && i?1:p.wf,
      x:1+i*(.42*c-lag*s),z:1-i*(.42*s+lag*c),yaw,gaitMode:1,p:(k+.4+i*7)/16}));
    const f=worldFrame({...game,npc:{active:points}});
    const x=.21+.1*points[0].hs-.08*points[1].hs,z=.06-lag/2;
    f.gestures=points.map((_,i)=>[i,cues.reach[0],i?1:-1,0,1,0,0,1-i,1+x*c+z*s,12.72,1-x*s+z*c]);
    return f;
  }
  for (const child of [false,true]) for (let k=0;k<16;k++)
    save((child?'HoldingChild':'Holding')+k+'.kxl',link.write(walk(child,k),4));
  for (let k=0;k<16;k++) save('Following'+k+'.kxl',link.write(walk(true,k,.55),4));
  // A tall adult, a short child half a stride behind and 5 cm lower.
  // Include the full nod. On the street rig it rotates both arms.
  for (let k=0;k<16;k++) {
    const f=walk(true,k,.54);
    f.actors[0][8]=1.045;
    f.actors[1][8]=.95;
    f.actors[1][4]-=.05;
    f.faces[0][2]=.5+.184/.44;
    f.faces[1][2]=.064/.14;
    save('Looking'+k+'.kxl',link.write(f,4));
  }
  const walking=walk(false,3);
  walking.near=both.near.map(([i,slot,rev])=>[i,slot,rev,walking.actors[i][0]]);
  const held=link.write(walking,4,channel.motion);
  assert.equal(held.length,link.write({...walking,gestures:undefined},4).length+8+2*1320);
  assert.ok(held.includes('GST1') && !held.includes('GST2'));
  const speaking=structuredClone(walking);
  speaking.gestures[0][3]=.8;
  const speakingHands=link.write(speaking,4,channel.motion);
  const bodyAt=held.indexOf('GST1')+8+24;
  const arm=(bytes,i)=>bytes.subarray(bodyAt+96*i,bodyAt+96*(i+1));
  assert.deepEqual(arm(speakingHands,0),arm(held,0),'keep the handhold steady');
  assert.notDeepEqual(arm(speakingHands,1),arm(held,1),'only the outside arm gestures');
  assert.throws(()=>gestureBlock({...walking,gestures:walking.gestures.slice(0,1)}),/Unpaired walking hands/);
  const broken=structuredClone(walking);
  broken.gestures[0][10]+=.5;
  assert.throws(()=>gestureBlock(broken),/Unpaired walking hands/);
  broken.gestures[1][10]+=.5;
  assert.deepEqual(link.write(broken,4,channel.motion),link.write({...broken,gestures:undefined},4),
    'release both hands if only one can reach');
  assert.deepEqual(link.write(walking,4,channel.motion),held,'same step after a release');
  // One of the two helpers may be out of view. The other hand follows
  // the supported person's walk samples, even as the helper stands still.
  const steady=structuredClone(greeting);
  steady.actors[0][3]=steady.actors[1][3]+.5;
  steady.actors[0][5]=steady.actors[1][5]-.06;
  steady.actors[0][6]=steady.actors[1][6]=0;
  steady.actors[1][2]='kr-youth-m_0';
  steady.gestures=[[0,cues.reach[0],1,.84,1,0,0,1]];
  const depths=channel.motion(1,1).back;
  assert.equal(depths.length,64);
  assert.ok(depths.every(Number.isFinite));
  const steadyGesture=()=>{
    const packet=link.write(steady,4,channel.motion);
    const at=packet.indexOf('GST1');
    return at<0?null:packet.subarray(at+8);
  };
  const supporting=steadyGesture();
  assert.equal(supporting?.length,1320);
  steady.actors[1][2]='kr-youth-m_8';
  assert.ok(!supporting.equals(steadyGesture()),'the supported shoulder moves with its own stride');
  steady.actors[1][2]='kr-youth-m_0';
  assert.deepEqual(steadyGesture(),supporting);
  steady.actors[1][6]=Math.PI*.5;
  assert.equal(steadyGesture(),null,'let go when turning the corner');
  steady.actors[1][6]=0;
  steady.actors[0][3]-=1;
  assert.equal(steadyGesture(),null,'never reach across the body');
  steady.gestures[0][7]=0;
  assert.throws(()=>gestureBlock(steady),/Missing walking partner/);
  const render=f=>link.write({...greeting,gestures:pair.map((_,i)=>[i,...f(i,i?1:-1)])},4,channel.motion);
  const waving=render((i,side)=>[cues.wave[0],side,1.1,.96,0,0]);
  const transition=w=>render((i,side)=>[cues.high_five[0],side,.52*w,w,0,0,1-i,1.1,.96]);
  const contact=render((i,side)=>[cues.high_five[0],side,.52,1,0,0,1-i]);
  assert.equal(waving.length,link.write(greeting,4).length+8+2*1320);
  assert.deepEqual(transition(0),waving);
  assert.deepEqual(transition(1),contact);
  const clasping=w=>render((i,side)=>[cues.take[0],side,.52*w,w,0,0,1-i,1.1,.96]);
  assert.deepEqual(clasping(0),waving);
  assert.deepEqual(clasping(1),render((i,side)=>[cues.take[0],side,.52,1,0,0,1-i]));
  const halfway=transition(.5);
  assert.equal(halfway.length,waving.length);
  assert.ok(!halfway.equals(waving) && !halfway.equals(contact));
  assert.deepEqual(link.write(social,3,channel.motion),acting,'no transition leaks to the next wardrobe');
  const photo=link.write({...both,gestures:[[0,cues.photo[0],1,.83,1,0,0]]},3,channel.motion);
  save('Picture.kxl',photo);
  const GST2=photo.subarray(photo.indexOf('GST2')+8);
  assert.equal(GST2.length,1320+56);
  const drink=(kind,u,talk=false)=>({...both,gestures:[[0,cues.cup[0],-1,u,1,.3,.22,kind,
    talk?cues.talk_hand[0]:0,talk?.64:0,talk?.91:0]]});
  // A tiny first step can fall below the arm solver's weight threshold.
  // It must not discard all the gestures for this frame.
  const tiny=drink(4,.001);
  assert.ok(link.write(tiny,3,channel.motion).includes('GST7'));
  const idleDrink=drink(5,0);
  idleDrink.gestures[0][5]=idleDrink.gestures[0][6]=0;
  assert.equal(gestureBlock(idleDrink),undefined,'no empty grip on older clients');
  const order=link.write(drink(4,0,true),3,channel.motion);
  assert.ok(order.includes('GST7'),'keep the iced cup while answering');
  const GST7=order.subarray(order.indexOf('GST7')+8);
  assert.equal(GST7.length,1320+56);
  assert.equal(GST7.readUInt32LE(12),257);
  const hot=link.write(drink(5,1),3,channel.motion);
  const cold=link.write(drink(4,1),3,channel.motion);
  assert.equal(hot.readUInt32LE(hot.indexOf('GST7')+20),129);
  assert.ok(!hot.subarray(-56).equals(cold.subarray(-56)));
  save('Order.kxl',order);
  // The receiver moves from the ear to the display on one wrist.
  // The other hand need not drop its cup or start a second gesture.
  const twin=(name,mix=1,change=false,kind=4)=>{
    const f=drink(kind,0);
    f.gestures[0].splice(8,3,cues[name][0],.7,mix);
    if (change) f.gestures[0].push(-1,.7,1);
    return f;
  };
  const dial=(name,mix=1,change=false,side=1)=>({...both,
    gestures:[[0,cues[name][0],side,.7,mix,.3,.22,...(change?[-1,.7,1]:[])]]});
  const encodeDevice=f=>link.write(f,3,channel.motion);
  const withBoth=encodeDevice(twin('call'));
  const twoGrips=withBoth.subarray(withBoth.indexOf('GST7')+8);
  assert.equal(twoGrips.length,1320+112);
  assert.equal(twoGrips.readUInt32LE(12),259);
  assert.equal(gestureBlock(twin('call')),undefined,'no device on a client without hand props');
  const cupOnly=encodeDevice(drink(4,0)),dialOnly=encodeDevice(dial('call'));
  assert.ok(dialOnly.includes('GST2'));
  assert.deepEqual(twoGrips.subarray(-112,-84),cupOnly.subarray(-56,-28));
  assert.deepEqual(twoGrips.subarray(-56,-28),cupOnly.subarray(-28));
  assert.deepEqual(twoGrips.subarray(-84,-56),dialOnly.subarray(-56,-28));
  assert.deepEqual(twoGrips.subarray(-28),dialOnly.subarray(-28));
  // The earpiece sits 6 cm above the grip and 4.5 mm out from
  // the screen. Reconstruct its depth and the screen normal from
  // the packet, in the same coordinates as the turning face.
  for (const side of [-1,1]) {
    const earAt=(angle,posture=0)=>{
      const f=dial('call',1,false,side);
      f.faces=f.faces.map((r,i)=>i?r:[r[0],angle,posture,...r.slice(3)]);
      const record=encodeDevice(f);
      return [56,28].map(n=>{
        const [depth,,,z,nx,ny,w]=Array.from({length:7},(_,i)=>record.readFloatLE(record.length-n+4*i));
        const front=1-2*(nx*nx+ny*ny);
        return {tip:-depth-12*(ny*z+w*nx)+.45*front,front};
      });
    };
    const near=earAt(side*.53),far=earAt(-side*.53),level=earAt(0),nodding=earAt(0,.82);
    for (let j=0;j<2;j++) {
      const travel=near[j].tip-far[j].tip;
      assert.ok(travel>7 && travel<11.5,'keep the earpiece beside the turning ear');
      assert.ok(far[j].front-near[j].front>.86,'face the cheek throughout the turn');
    }
    // The instanced crowd leans around the waist. The close outfit
    // nods around its neck. Only the former moves the ear far ahead.
    assert.ok(nodding[0].tip-level[0].tip>2);
    assert.ok(Math.abs(nodding[1].tip-level[1].tip)<1.5);
  }
  save('DrinkCall.kxl',withBoth);
  save('DrinkRead.kxl',link.write(twin('phone',1,false,5),3));
  for (const [a,b] of [['phone','call'],['call','phone']]) {
    for (const issue of [twin,dial]) {
      const previous=encodeDevice(issue(a)),current=encodeDevice(issue(b));
      assert.deepEqual(encodeDevice(issue(b,0,true)),previous);
      assert.deepEqual(encodeDevice(issue(b,1,true)),current);
      let last=previous;
      for (let i=1;i<=12;i++) {
        const next=encodeDevice(issue(b,i/12,true));
        assert.equal(next.length,previous.length);
        for (const at of issue===twin?[-84,-28]:[-56,-28]) {
          const delta=Array.from({length:3},(_,j)=>next.readFloatLE(next.length+at+j*4)-last.readFloatLE(last.length+at+j*4));
          assert.ok(Math.hypot(...delta)<8,'continuous handset path');
        }
        if (issue===twin) {
          assert.deepEqual(next.subarray(-112,-84),cupOnly.subarray(-56,-28));
          assert.deepEqual(next.subarray(-56,-28),cupOnly.subarray(-28));
        }
        last=next;
      }
    }
  }
  for (const [field,value] of [[3,.5],[8,cues.give[0]],[11,2],[12,4],[13,.25]]) {
    const f=twin('phone',.5,true);
    f.gestures[0][field]=value;
    assert.throws(()=>gestureBlock(f),/Invalid gesture/);
  }
  assert.deepEqual(encodeDevice(twin('call')),withBoth);
  const smallDrink=link.write(drink(4,0),3);
  assert.equal(smallDrink.length,fallback.length+28);
  save('IcedBase.kxl',smallDrink);
  for (const [p,v] of [[2,1],[3,1.1],[4,.6],[7,3],[8,cues.photo[0]],[9,-1],[10,NaN]]) {
    const f=drink(5,0,true);
    f.gestures[0][p]=v;
    assert.throws(()=>gestureBlock(f),/Invalid gesture/);
  }
  save('Sip.kxl',hot);
  save('Straw.kxl',cold);
  assert.deepEqual(link.write(social,3,channel.motion),acting);
  const cover=(phase=0,mix=-1,side=1)=>({...both,
    gestures:[[0,cues.umbrella[0],side,phase,1,0,0,-side*.22,1.24,.34,.06,.08,mix,0,0xff8040]]});
  // One slot per owner. The fitted outfit carries its own pair of
  // matrices after the crowd pair. No extra space on a legacy link.
  const caseOf=(frame,kind=1)=>({...frame,bags:[[0,kind]]});
  const alone=caseOf({...both,gestures:[[0,0,1,0,0,0,0]]});
  assert.equal(gestureBlock(alone),undefined);
  const bagsOnly=f=>gestureBlock(f,new Map(),new Map(),null,null,null,null,null,null,null,{});
  assert.equal(bagsOnly(caseOf(dial('call',.31,true,-1))).length,24,'keep the face without the rig');
  assert.equal(bagsOnly(caseOf(cover(0,-1,-1))),undefined);
  for (const badGrip of [caseOf(cover()),caseOf(dial('phone')),caseOf(drink(5,0,true)),
    caseOf(twin('call')),caseOf(alone,5),caseOf(alone,0),caseOf(alone,1.5),
    {...alone,bags:[[0,1],[0,2]]},{...alone,bags:[[1,3]]}])
    assert.throws(()=>bagsOnly(badGrip),/bag/i);
  const packedBag=(f,flag,n,file)=>{
    const packet=link.write(f,3,channel.motion),at=packet.indexOf('GST8');
    assert.ok(at>0);
    const bag=packet.subarray(at+8);
    assert.equal(bag.length,n);
    assert.equal(bag.readUInt32LE(12),flag);
    save(file+'.kxl',packet);
    return bag;
  };
  // A planned pause alone does not make a standing handset legal.
  // Exercise the actual four rows, both directions of the gait blend,
  // a fitted revision and a second grip on the other arm.
  const screenPose=(row,from,weight)=>{
    const f=structuredClone(dial('phone',.65,false,-1));
    f.actors[0][2]=f.actors[0][2].replace(/_\d+$/,'_'+row);
    f.gait[0]=[0,.375,from,.3125,weight];
    return f;
  };
  const screenFrame=screenPose(22,1,.25);
  const screenPacket=(name,f,mask=4099)=>{
    const packet=encodeDevice(f),at=packet.indexOf('GST9');
    assert.ok(at>0,name);
    const b=packet.subarray(at+8);
    assert.equal(b.readUInt32LE(12),mask);
    assert.equal(b.length,1320+(mask===4099?56:112));
    save(name+'.kxl',packet);
    return b;
  };
  assert.ok(link.screen);
  const GST9=screenPacket('PhoneUp',screenFrame);
  screenPacket('PhoneHeld',caseOf(screenPose(21,0,0)),4611);
  screenPacket('PhoneDown',screenPose(7,-1,.65));
  // The same breathing pose on either side of the standing loop must
  // not make the bag swing as if this person were mid-stride.
  for (const kind of [1,3]) {
    const first=caseOf(screenPose(20,0,0),kind),last=caseOf(screenPose(23,0,0),kind);
    last.gait[0][1]=1-first.gait[0][1];
    const a=encodeDevice(first),b=encodeDevice(last);
    assert.ok(a.includes('GST9') && b.includes('GST9'));
    for (const offset of [84,28]) for (let i=0;i<28;i+=4)
      assert.ok(Math.abs(a.readFloatLE(a.length-offset+i)-b.readFloatLE(b.length-offset+i))<1e-5,
        'standing bag holds the same position and orientation');
  }
  for (const row of [20,21,22,23]) {
    const f=screenPose(row,0,0);
    assert.ok(encodeDevice(f).includes('GST9'));
    // No standing arm block for old handset readers.
    assert.equal(gestureBlock(f,new Map(),new Map(),null,{}),undefined);
  }
  for (const [row,from,w] of [[24,0,0],[28,-1,.4],[32,-1,.4],[21,2,.2],[20,-2,.4]])
    assert.ok(!encodeDevice(screenPose(row,from,w)).includes('GST9'));
  const GST8=packedBag(alone,513,1320+56,'Briefcase');
  for (const cue of ['wave','wave_small','talk_hand','point','thumb_up']) {
    const talk={...both,gestures:[[0,cues[cue][0],-1,.57,.92,0,0]]};
    const base=link.write(talk,3,channel.motion),at=base.indexOf('GST1');
    assert.ok(at>0);
    const frame=caseOf(talk);
    const next=link.write(frame,3,channel.motion),to=next.indexOf('GST8');
    assert.ok(to>0);
    const g=next.subarray(to+8);
    assert.equal(g.readUInt32LE(12),513,'no phone in a free hand');
    assert.equal(g.length,GST8.length);
    assert.deepEqual(g.subarray(24,120),base.subarray(at+32,at+128),'unchanged left arm');
    assert.deepEqual(g.subarray(120,216),GST8.subarray(120,216),'fixed grip');
    assert.deepEqual(g.subarray(-28),GST8.subarray(-28),'fitted right bag');
    frame.gestures[0][2]=1;
    assert.throws(()=>bagsOnly(frame),/bag/i);
  }
  packedBag(caseOf({...alone,near:undefined},2),1025,216+28,'BagBase');
  packedBag(caseOf(drink(4,.52),3),1536+257,1320+112,'ToteSip');
  packedBag(caseOf(drink(5,0),2),1024+129,1320+112,'BagCup');
  packedBag(caseOf(cover(0,-1,-1),4),2048+33,1320+112+8,'BagRain');
  // The bag must not jump or blink when the envelope crosses the last
  // visible frame of cloth. The idle right wrist is always the same.
  for (const [phase,w] of [[.73,1],[1.24,1],[1.25,1],[1.36,.48],[1.83,.25]]) {
    const f=caseOf(cover(phase,-1,-1));
    f.gestures[0][4]=w;
    const packet=link.write(f,3,channel.motion),at=packet.indexOf('GST8');
    assert.ok(at>0);
    const block=packet.subarray(at+8),shown=phase<.15+1.1*.995;
    assert.equal(block.readUInt32LE(12),shown?545:513);
    assert.equal(block.length,GST8.length+(shown?64:0));
    assert.deepEqual(block.subarray(120,216),GST8.subarray(120,216),'right arm');
    const end=block.length-(shown?8:0);
    assert.deepEqual(block.subarray(end-28,end),GST8.subarray(-28),'right bag');
  }
  const bagCall=packedBag(caseOf(dial('call',.7,true,-1)),515,1320+112,'BagCall');
  assert.deepEqual(link.write(social,3,channel.motion),acting);
  // The elbow used to flip when a bent shoulder came close to the
  // shaft. Two adjacent 30 Hz samples of the game's walk and fold.
  function senior(scale,width,side,pose) {
    const [n,x,y,z,t,tilt,pitch]=pose;
    const f=structuredClone(cover(t,-1,side)),row=Math.floor(n);
    f.actors[0][2]='kr-senior-m_'+row;
    f.actors[0][8]=scale;
    f.faces[0][5]=width;
    f.gait[0]=[0,n-row,0,0,0];
    f.gestures[0].splice(7,7,x,y,z,tilt,pitch,-1,t?1:0);
    const frame=link.write(f,3),tag=frame.indexOf('GST6');
    assert.ok(tag>=0);
    return frame.subarray(tag+32,tag+32+8*24);
  }
  for (const [scale,width,side,a,b] of [
    [1,1.18,-1,[12.26667,.198,1.26696,.33654,0,0,0],[12.8,.19841,1.25882,.34017,0,0,0]],
    [1.08,1.08,1,[2.13333,-.21983,1.26108,.3163,.96133,.68822,1.12978],
      [2.66667,-.22014,1.24522,.30643,.99467,.67596,1.26585]]
  ]) {
    const prev=senior(scale,width,side,a),next=senior(scale,width,side,b);
    for (let i=0;i<8*24;i+=2)
      assert.ok(Math.abs(prev.readInt16LE(i)-next.readInt16LE(i))<.5*4096,'steady arm transform');
  }
  const under=link.write(cover(),3,channel.motion),share=link.write(cover(0,1,-1),3,channel.motion);
  const folded=link.write(cover(.7),3,channel.motion);
  assert.equal(gestureBlock(cover()),undefined,'keep the original walk if the canopy was not loaded');
  assert.ok(under.includes('GST6') && !under.includes('private-'));
  const GST6=under.subarray(under.indexOf('GST6')+8);
  assert.equal(GST6.length,1320+56+8);
  assert.equal(GST6.readUInt32LE(12),33);
  assert.equal(GST6.readFloatLE(GST6.length-8),1);
  assert.deepEqual([...GST6.subarray(-4)],[255,55,13,0]);
  for (const [at,value] of [[3,2.2],[4,0],[7,2],[8,0],[9,Infinity],[10,-.9],[11,2.3],[12,1.5],[13,2],[14,0x1000000]]) {
    const f=cover();
    f.gestures[0][at]=value;
    assert.throws(()=>gestureBlock(f),/Invalid gesture/);
  }
  const dash=cover();
  dash.actors=structuredClone(dash.actors);
  dash.actors[0][2]=first.arch+'_36';
  assert.ok(link.write(dash,3,channel.motion).includes('GST6'));
  // No cloth in a closed hand. Raise the arm before the opening
  // even during a jog, and lower it after folding in either wardrobe.
  for (const fit of [true,false]) {
    const stretch=w=>{
      const f=cover(1.83);
      f.gestures[0][4]=w;
      f.actors=dash.actors;
      const bytes=link.write(f,3,fit?channel.motion:undefined);
      const marker=bytes.indexOf('GST6');
      assert.ok(marker>=0);
      const block=bytes.subarray(marker+8);
      assert.equal(block.length,fit?1320:216);
      assert.equal(block.readUInt32LE(12),65);
      if (w===.5) save(fit?'Lift.kxl':'Reach.kxl',bytes);
      let max=0;
      for(let i=24;i<block.length;i+=2) max=Math.max(max,Math.abs(block.readInt16LE(i)));
      return max;
    };
    assert.ok(stretch(.002)<32 && stretch(.5)>400,'arm starts at the original stride');
  }
  save('Rain.kxl',under);
  save('Shade.kxl',share);
  save('Folded.kxl',folded);
  save('Dash.kxl',link.write(dash,3,channel.motion));
  const plain=link.write(cover(),3);
  assert.equal(plain.length,good.length+8+24+24*8+28+8);
  save('Shower.kxl',plain);
  assert.deepEqual(link.write(both,3),good);
  const stationary=structuredClone(both);
  stationary.actors[0][2]=first.arch+'_16';
  stationary.gait[0]=[0,0,0,0,0];
  // Use the body's real revision. When a fall has no fitted legs,
  // the close-up must give way to the standard crowd instead.
  for (const [key,name,...target] of [
    ['CoatFloor','knocked_down'],['CoatCarry','on_stretcher'],['BraceFloor','tumble',1,1],
    ['KneesFront','tumble',1,1,1,0,.62,.46],['KneesBack','tumble',1,0,1,0,.62,.46]
  ]) {
    const action=[0,cues[name][0],1,1,1,0,0,...target];
    const data=link.write({...stationary,gestures:[action]},3,channel.motion);
    assert.ok(data.includes('GST3'));
    save(key+'.kxl',data);
  }
  const atRest=link.write(stationary,3,channel.motion);
  const bend=(name,side=1,t=1,w=1,other=1)=>{
    const hand=[0,cues[name][0],side,t,w,0,0];
    if (name==='pick_up') hand.push(0,.006,.4,other);
    return link.write({...stationary,gestures:[hand]},3,channel.motion);
  };
  const kneel=bend('pick_up',1,.7);
  const snack=(t,w=1,side=1)=>({...stationary,gestures:[[0,cues.snack[0],side,t,w,0,.4]]});
  const eating=link.write(snack(1.65),3,channel.motion),waiting=link.write(snack(.3),3,channel.motion);
  assert.equal(gestureBlock(snack(1.65)),undefined,'no bite if the mesh is missing');
  assert.throws(()=>gestureBlock(snack(cues.snack[1])),/Invalid gesture/);
  assert.deepEqual(link.write(snack(1.65,0),3,channel.motion),atRest,'no grip with no gesture');
  assert.ok(eating.includes('GST5') && !eating.includes('private-'));
  const GST5=eating.subarray(eating.indexOf('GST5')+8);
  assert.equal(GST5.readUInt32LE(12),17);
  assert.equal(GST5.length,1320+56);
  assert.equal(link.write(snack(1.65),3).length,atRest.length+8+216+28);
  save('Bite.kxl',eating);save('Hold.kxl',waiting);
  assert.deepEqual(link.write(snack(4.55),3,channel.motion),waiting,'lower it before the next bite');
  const paper=bend('flyer'),rest=bend('flyer',1,0);
  const GST4=paper.subarray(paper.indexOf('GST4')+8);
  assert.equal(GST4.readUInt32LE(12),9);
  assert.equal(GST4.length,1320+56);
  save('Flyer.kxl',paper);save('Wait.kxl',rest);
  // The paper follows the hand, even if the passer comes first in
  // the frame or only one of the two outfits is ready.
  for (const side of [-1,1]) {
    const people=pair.map((a,i)=>({...a,x:1+i*.81,z:i*.62*side,yaw:i?-Math.PI/2:Math.PI/2-side*.25,
      gaitMode:i,fadeWeight:0}));
    for (const seller of [0,1]) {
      const active=seller?[...people].reverse():people;
      const f=worldFrame({...game,npc:{active}});
      const sell=[seller,cues.flyer[0],1,1,1,0,0],take=[1-seller,cues.take[0],side,.53,.8,0,0,seller];
      f.gestures=seller?[take,sell]:[sell,take];
      assert.equal(gestureBlock(f),undefined,'skip both arms without the flyer mesh');
      assert.throws(()=>gestureBlock({...f,gestures:[take]}),/Unpaired handoff/);
      if (!seller && side===1) {
        const extra=structuredClone(f);
        extra.actors.push([extra.actors[1][0]+1,...extra.actors[1].slice(1)]);
        extra.faces.push([2,...extra.faces[1].slice(1)]);
        extra.gait.push([2,...extra.gait[1].slice(1)]);
        extra.gestures.push([2,...take.slice(1)]);
        assert.deepEqual(link.write(extra,5),link.write({...extra,gestures:undefined},5),
          'two answers to the same sheet keep the original poses');
      }
      const base=link.write({...f,gestures:undefined},5),crowd=link.write(f,5);
      assert.equal(crowd.length,base.length+8+2*216+28,'both actors, one sheet');
      assert.ok(crowd.includes('GST4') && !crowd.includes('GST2'));
      if (!seller) save(side<0?'TakeLeft.kxl':'TakeRight.kxl',crowd);
      const near=both.near.map(([i,slot,rev])=>[i,seller?1-slot:slot,rev,f.actors[i][0]]);
      for (const ready of [near.slice(0,1),near.slice(1),near]) {
        const dress={...f,near:ready};
        const packet=link.write(dress,5,channel.motion);
        const posed=ready.some(([i])=>i===seller);
        assert.equal(packet.length,link.write({...dress,gestures:undefined},5).length+8+2*216+
          46*24*ready.length+(posed?56:28));
        assert.ok(packet.includes('GST4'));
      }
      assert.deepEqual(link.write(f,5),crowd,'no pose leak between outfits or replies');
    }
  }
  // One offer takes .48 seconds. Sample the sheet at about 30 Hz.
  // The fingertip anchor must follow both arms without a spin or a jump.
  // The last two transforms are the fitted and ordinary hands. Check
  // both at 30 Hz, including the return to rest between bites.
  function continuous(label,count,sample) {
    let previous=sample(0);
    for (let i=1;i<=count;i++) {
      const next=sample(i);
      for (const offset of [28,56]) {
        const data=b=>Array.from({length:7},(_,n)=>b.readFloatLE(b.length-offset+4*n));
        const a=data(previous),b=data(next);
        const distance=Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
        const alignment=Math.abs(a.slice(3).reduce((sum,v,j)=>sum+v*b[j+3],0));
        assert.ok(distance<3.4 && alignment>Math.cos(4*Math.PI/180),'continuous '+label+' grip');
      }
      previous=next;
    }
  }
  for (const side of [-1,1]) {
    continuous('flyer',15,i=>{
      const x=i/15;
      return bend('flyer',side,x*x*(3-2*x));
    });
    continuous('skewer',138,i=>link.write(snack(i%138/30,1,side),3,channel.motion));
    // Sample the approach to the shared grip and its return to the
    // original hand, then close the canopy. Skip the trailing cloth style.
    const ease=u=>(u=Math.max(0,Math.min(1,u)),u*u*(3-2*u));
    continuous('shared umbrella',80,i=>{
      const t=Math.min(i,80-i)/40,k=ease(t),x=side*(.66*k-.21);
      const f=cover(0,t?k:-1,x>0?-1:1),g=f.gestures[0];
      g[7]=x;g[8]+=.04*k;g[9]+=.4*k*(1-k)-.16*ease((t-.3)/.7);
      g[10]=g[11]=0;g[13]=t?-side:0;
      return link.write(f,3,channel.motion).subarray(0,-8);
    });
    continuous('folding umbrella',50,i=>{
      const t=i*1.24/50,d=ease((t-.55)*1.23),f=cover(t,-1,side),g=f.gestures[0];
      g[7]=-side*(.21+.036*d);g[8]-=.25*d;g[9]-=.124*d;
      g[10]=side*(.79*ease(t*2.9)-.2*d);g[11]=2.22*d;g[13]=1;
      return link.write(f,3,channel.motion).subarray(0,-8);
    });
  }
  const desk=structuredClone(stationary);
  desk.actors[1][2]=second.arch+'_16';
  desk.gait[1]=[1,0,0,0,0];
  desk.gestures=[[0,cues.flyer[0],1,1,1,0,0],[1,cues.pick_up[0],1,.7,1,0,0,0,.006,.4,1]];
  const mixed=link.write(desk,3,channel.motion);
  assert.ok(mixed.includes('GST4'));
  save('Mixed.kxl',mixed);
  const drinks=structuredClone(desk);
  drinks.gestures=[drink(5,0).gestures[0],cover().gestures[0]];
  drinks.gestures[1][0]=1;
  const takeaway=link.write(drinks,3,channel.motion);
  assert.ok(takeaway.includes('GST7') && !takeaway.includes('GST6'));
  save('Takeaway.kxl',takeaway);
  const street=structuredClone(desk);
  street.gestures[1]=[1,cues.snack[0],1,1.4,1,0,.2];
  save('Street.kxl',link.write(street,3,channel.motion));
  assert.deepEqual(link.write(desk,3,channel.motion),mixed,'no grip left over from eating');
  const GST3=kneel.subarray(kneel.indexOf('GST3')+8);
  assert.equal(GST3.length,1320+26*24+48+56);
  assert.equal(GST3.readUInt32LE(12),7);
  for (const side of [-1,1]) {
    const arm=side===1?'Right':'Left';
    const low=bend('pick_up',side,.7);
    save(arm+'Pickup.kxl',low);
    const down=bend('pick_up',side,.35,.5);
    save(arm+'Lower.kxl',down);
    assert.deepEqual(down.subarray(-56),low.subarray(-56),'stay on the pavement until the grasp');
    const up=bend('pick_up',side,1.8,.5);
    assert.ok(up.readFloatLE(up.length-20)>low.readFloatLE(low.length-20)+15);
    const busy=bend('pick_up',side,.7,1,0);
    save(arm+'Busy.kxl',busy);
    assert.ok(!low.equals(busy),'free hand supports the knee');
  }
  save('SmallBow.kxl',bend('bow'));
  save('DeepBow.kxl',bend('bow_deep'));
  save('RestKnees.kxl',bend('lean_knees'));
  // A prone citizen stays in the crowd, with no near wardrobe.
  // The three phases and the stretcher use the existing GST3 record.
  const patient={...stationary,near:undefined,faces:stationary.faces.map(f=>f.slice())};
  patient.faces[0][1]=patient.faces[0][2]=patient.faces[0][3]=0;
  const onGround=(name,t)=>({...patient,gestures:[[0,cues[name][0],1,t,1,0,0]]});
  assert.throws(()=>gestureBlock(onGround('knocked_down',2.1)),/Invalid gesture/);
  const falling=structuredClone(onGround('knocked_down',.25));
  falling.gait[0]=[0,0,2,.37,.65];
  assert.ok(link.write(falling,3).includes('GST3'),'a fall interrupts the previous run');
  falling.actors[0][2]=first.arch+'_36';
  assert.ok(link.write(falling,3).includes('GST3'));
  for (const [stage,t] of [['Fall',.5],['Down',1],['Sitting',1.4],['Upright',1.82],['Stretcher',1]]) {
    const f=onGround(stage==='Stretcher'?'on_stretcher':'knocked_down',t);
    const body=link.write(f,3),k=body.indexOf('GST3');
    assert.ok(k>0 && body.length-k===8+24+20*24);
    assert.equal(body.readUInt32LE(k+20),5);
    save(stage+'.kxl',body);
  }
  {
    // Grip coordinates are private to the solver, not actor indices or
    // new fields in the native layer. Try a second grip and the first again.
    const grip=onGround('tumble',2.9),hand=grip.gestures[0];
    hand.push(1,1);
    const rest=link.write(grip,3);
    hand.push(1,-.28,.62,.36);
    const help=link.write(grip,3);
    assert.equal(help.length,rest.length);
    assert.ok(help.includes('GST3') && !help.equals(rest));
    hand[10]=.28;
    assert.ok(!link.write(grip,3).equals(help));
    hand[10]=-.28;
    assert.deepEqual(link.write(grip,3),help);
    for (const [i,value] of [[7,-.1],[8,4],[9,0],[10,.56],[11,2],[12,NaN]]) {
      const bad=structuredClone(grip);
      bad.gestures[0][i]=value;
      assert.throws(()=>gestureBlock(bad),/Invalid gesture/);
    }
    const push=onGround('bumped',.18);
    push.gestures[0].push(.6,.8,.7,2);
    assert.ok(link.write(push,3).includes('GST3'));
    for (const [i,value] of [[3,1.41],[7,-1.1],[8,1.1],[9,-1],[10,3]]) {
      const bad=structuredClone(push);
      bad.gestures[0][i]=value;
      assert.throws(()=>gestureBlock(bad),/Invalid gesture/);
    }
  }
  save('Helper.kxl',bend('by_fallen'));
  for (const [name,last] of [['by_fallen',91],['calm_down',41]]) {
    const early=bend(name,1,7.2),late=bend(name,1,8.3);
    assert.ok(early.includes('GST3') && late.includes('GST3'));
    assert.notDeepEqual(early,late);
    assert.throws(()=>gestureBlock(onGround(name,last+.1)),/Invalid gesture/);
  }
  // A loaded helper uses the same stance block. The extra number is
  // local to the pose solver, never a second actor index or a prop.
  const laden=(side,free)=>{
    const f=onGround('by_fallen',1);
    f.gestures[0][2]=side;
    f.gestures[0].push(free);
    const b=link.write(f,3),at=b.indexOf('GST3');
    assert.ok(at>0 && b.length-at===8+24+20*24);
    return b.subarray(at+8+24);
  };
  const still=laden(1,0),leftOnly=laden(-1,1),rightOnly=laden(1,1);
  assert.notDeepEqual(leftOnly,still);
  assert.notDeepEqual(rightOnly,still);
  assert.notDeepEqual(leftOnly,rightOnly);
  for (const spare of [-1,.5,2]) {
    const f=onGround('by_fallen',1);
    f.gestures[0].push(spare);
    assert.throws(()=>gestureBlock(f),/Invalid gesture/);
  }
  save('Duck.kxl',bend('cover_head'));
  save('Separate.kxl',bend('calm_down'));
  save('ChildLower.kxl',bend('reassure',1,.25,.5));
  save('ChildKneel.kxl',bend('reassure',1,1.2));
  save('ChildRise.kxl',bend('reassure',-1,3,.5));
  assert.deepEqual(link.write(stationary,3,channel.motion),atRest,'leave the original idle untouched');
  const chase=structuredClone(stationary);
  chase.actors[0][2]=first.arch+'_33';
  chase.gait[0]=[0,.3,1,.12,.4];
  chase.gestures=[[0,0,1,0,0,0,0,-1,1]];
  const jogging=link.write(chase,3,channel.motion);
  assert.ok(jogging.includes('GST2'),'keep the recovered handset through a jog');
  save('CatchOwner.kxl',jogging);
  assert.throws(()=>gestureBlock({...stationary,gestures:[[0,cues.pick_up[0],1,.5,1,0,0,0,0,4,1]]}),/Invalid gesture/);
  const lower=[0,0,1,0,0,0,0,-1,1];
  const signal=[0,cues.thumb_up[0],-1,.62,.95,.12,0,-1,1];
  const show=g=>link.write({...both,gestures:[g]},3,channel.motion);
  const idle=show(lower),thumb=show(signal);
  assert.equal(idle.length,photo.length);
  assert.ok(!thumb.equals(idle),'the other hand should still move');
  assert.deepEqual(idle.subarray(-56),thumb.subarray(-56),'the free hand cannot move the phone');
  assert.equal(gestureBlock({...both,gestures:[signal]}),undefined);
  assert.throws(()=>gestureBlock({...both,gestures:[[...signal.slice(0,8),2]]}),/Invalid gesture/);
  assert.throws(()=>gestureBlock({...both,gestures:[[0,cues.thumb_up[0],1,.2,1,0,0,-1,1]]}),/Invalid gesture/);
  assert.deepEqual(show(lower),idle,'return to a relaxed grip');
  // Lower the screen while pointing. The free arm must move without
  // shifting the phone in either the crowd or the fitted hand.
  for (const side of [-1,1]) {
    const route=t=>show([0,cues.map_point[0],side,t,1,0,0]);
    const read=route(.4),point=route(1.55),lowered=route(2.6);
    assert.equal(read.length,photo.length);
    assert.deepEqual(point.subarray(-56),lowered.subarray(-56));
    assert.ok(!point.equals(lowered));
    assert.deepEqual(read,route(4.7));
    assert.ok(!read.subarray(-56).equals(lowered.subarray(-56)));
    // Pass the local screen normal through the packet axes. Two
    // eye points at 1.63 m must see its front, including the fitted rig.
    for (const n of [56,28]) {
      const [depth,x,y,qz,u,v,w]=Array.from({length:7},(_,i)=>read.readFloatLE(read.length-n+4*i));
      const nx=-2*(u*qz+v*w),ny=2*(u*w-v*qz),nz=1-2*(u*u+v*v);
      assert.ok(-side*x>10 && -side*x<41 && depth<-22);
      for (const d of [0,72]) {
        const dx=-side*d*Math.cos(.08)-x,dy=163-y,dz=d*Math.sin(.08)+depth;
        assert.ok(nx*dx+ny*dy+nz*dz>.5*Math.hypot(dx,dy,dz),'both friends see the map');
      }
    }
  }
  // With a bag, keep the lens pointed ahead and place the device
  // at just one palm. Both palms flank the usual two-handed grip.
  for (const bad of [-1,0,.5,2])
    assert.throws(()=>gestureBlock({...both,gestures:[[0,cues.photo[0],1,1.6,1,0,0,bad]]}),/Invalid gesture/);
  for (const side of [-1,1]) {
    const one=show([0,cues.photo[0],side,1.6,1,0,0,1]);
    const two=show([0,cues.photo[0],side,1.6,1,0,0]);
    assert.ok(one.includes('GST2'));
    assert.equal(one.length,two.length);
    for (const n of [56,28]) {
      const x=one.readFloatLE(one.length-n+4),mid=two.readFloatLE(two.length-n+4);
      assert.ok(side*(mid-x)>2 && side*(mid-x)<6,'the camera stays in the free hand');
      assert.deepEqual(one.subarray(one.length-n+12,one.length-n+28),two.subarray(two.length-n+12,two.length-n+28));
    }
  }
  // Read the screen normal in the same local coordinates as the two
  // faces, in centimetres. Test both hands and both wardrobe rigs.
  for (const side of [-1,1]) {
    const shot=show([0,cues.selfie[0],side,1.6,1,0,0]);
    for (const n of [56,28]) {
      const [depth,x,,qz,nx,ny,w]=Array.from({length:7},(_,i)=>shot.readFloatLE(shot.length-n+4*i));
      const yaw=Math.atan2(-2*(nx*qz+ny*w),2*(nx*nx+ny*ny)-1);
      assert.ok(depth<-35 && -side*x>12 && -side*x<42,'hold the phone out between the friends');
      for (const face of [0,-side*54])
        assert.ok(Math.abs(yaw-Math.atan2(face-x,-depth))<Math.PI/4,'both friends face the screen');
    }
  }
  const selfie=[0,cues.selfie[0],-1,4,.96,0,0];
  const review=w=>show([0,cues.text[0],-1,w*.5,w,0,0,-1,selfie[3],selfie[4]]);
  assert.deepEqual(review(0),show(selfie),'keep the raised hand when looking at a selfie');
  assert.deepEqual(review(1),show([0,cues.text[0],-1,.5,1,0,0]));
  // Opposing wrist rotations used to flip the phone more than 100
  // degrees in one step. Inspect both payloads at the actual grip.
  for (const sample of [review,w=>show([0,cues.photo[0],1,.6,w,0,0])]) {
    let before;
    for (let i=1;i<=16;i++) {
      const frame=sample(i/16);
      assert.equal(frame.length,photo.length);
      const poses=[56,28].map(n=>Array.from({length:7},(_,k)=>frame.readFloatLE(frame.length-n+4*k)));
      if (before) for (const [j,p] of poses.entries()) {
        const a=before[j];
        const dot=Math.abs(p.slice(3).reduce((sum,x,k)=>sum+x*a[3+k],0));
        assert.ok(dot>Math.cos(Math.PI/8),'avoid a sudden turn when raising the screen');
        assert.ok(Math.hypot(p[0]-a[0],p[1]-a[1],p[2]-a[2])<14,'stay near the moving hand');
      }
      before=poses;
    }
  }
  assert.deepEqual(show(lower),idle,'no stale fingers after looking at a picture');
  const pass=t=>pair.map((_,i)=>[i,i?cues.take[0]:cues.give[0],1,t,1,0,0,1-i]);
  const hands=worldFrame({...game,npc:{active:pair.map((a,i)=>({...a,x:1+i*.95}))}});
  for (let left=0;left<4;left++) for (const [file,t] of [['Offer',.65],['Receive',.68]]) {
    const gestures=pass(t);
    for (const g of gestures) if (left & 1<<g[0]) g[2]=-1;
    const exchange={...hands,gestures};
    const frame=link.write(exchange,5);
    assert.equal(frame.length,link.write(hands,5).length+8+2*216+28,'exactly one phone');
    assert.equal(gestureBlock(exchange),undefined);
    save(left+file+'.kxl',frame);
  }
  const turned=structuredClone(hands);
  turned.actors[1][6]+=Math.PI;
  assert.deepEqual(link.write({...turned,gestures:pass(.65)},5),link.write(turned,5));
  console.log('[PASS] Gesture packet, both hands, garment revision and unchanged walking fallback');
  let n=0;
  const bad=blocks=>save('Bad'+(n++)+'.kxl',withLayers(base,blocks));
  for (const [at,v] of [[0,1],[4,4],[8,0],[12,52],[16,0],[20,0],[24,0],[28,9999]]) {
    const b=Buffer.from(NAR1);
    b.writeUInt32LE(v,at);
    bad({GAI1,FAC1,NAR1:b});
  }
  bad({NAR1,GAI1});bad({NAR1,FAC1});
  bad({GAI1,FAC1,NAR1:NAR1.subarray(1)});
  bad({GAI1,FAC1,NAR1:Buffer.alloc(80)});
  assert.equal(n,12);
  for (const [offset,v] of [[0,1],[4,0],[4,999],[8,7],[12,2],[16,0x7fc00000],[20,0x40000000],[24,0x7fff]]) {
    const b=Buffer.from(GST1);b.writeUInt32LE(v,offset);
    bad({GAI1,FAC1,NAR1,GST1:b});
  }
  bad({GAI1,FAC1,NAR1,GST1:GST1.subarray(0,-1)});
  bad({GAI1,FAC1,NAR1,GST1:Buffer.concat([GST1,GST1])});
  bad({GAI1,GST1});
  bad({GAI1,FAC1,GST1});
  assert.equal(n,24);
  bad({GAI1,FAC1,NAR1,GST1:GST2});
  bad({GAI1,FAC1,NAR1,GST2:GST1});
  bad({GAI1,FAC1,NAR1,GST1,GST2});
  bad({GAI1,FAC1,NAR1,GST2:GST2.subarray(0,-1)});
  for (const offset of [1320,1320+12,1320+28,1320+40]) {
    const b=Buffer.from(GST2);b.writeFloatLE(NaN,offset);
    bad({GAI1,FAC1,NAR1,GST2:b});
  }
  assert.equal(n,32);
  bad({GAI1,FAC1,NAR1,GST3:GST1});
  bad({GAI1,FAC1,NAR1,GST2:GST3});
  bad({GAI1,FAC1,NAR1,GST3:GST3.subarray(0,-1)});
  bad({GAI1,FAC1,NAR1,GST1,GST3});
  for (const offset of [1320,1320+12*24,1320+26*24,1320+26*24+36]) {
    const b=Buffer.from(GST3);
    if (offset<1320+26*24) b.writeUInt16LE(0x7fff,offset);else b.writeFloatLE(NaN,offset);
    bad({GAI1,FAC1,NAR1,GST3:b});
  }
  bad({GAI1,FAC1,NAR1,GST2:GST4});
  bad({GAI1,FAC1,NAR1,GST3:GST4});
  bad({GAI1,FAC1,NAR1,GST4:GST2});
  bad({GAI1,FAC1,NAR1,GST4:GST4.subarray(0,-1)});
  bad({GAI1,FAC1,NAR1,GST1,GST4});
  for (const flag of [8,11,13]) {
    const b=Buffer.from(GST4);b.writeUInt32LE(flag,12);
    bad({GAI1,FAC1,NAR1,GST4:b});
  }
  assert.equal(n,48);
  bad({GAI1,FAC1,NAR1,GST5}); // valid attachment, but still walking
  const stillFrame=encodeFrame(stationary,session,3),idleGait=gaitBlock(stationary);
  const badSnack=layers=>save('Bad'+(n++)+'.kxl',withLayers(stillFrame,{GAI1:idleGait,FAC1,NAR1,...layers}));
  badSnack({GST4:GST5});
  badSnack({GST5:GST4});
  badSnack({GST5:GST5.subarray(0,-1)});
  badSnack({GST4,GST5});
  for (const flag of [16,19,21,25]) {
    const b=Buffer.from(GST5);b.writeUInt32LE(flag,12);
    badSnack({GST5:b});
  }
  for (const offset of [1320,1332,1348,1360]) {
    const b=Buffer.from(GST5);b.writeFloatLE(NaN,offset);
    badSnack({GST5:b});
  }
  assert.equal(n,61);
  bad({GAI1,FAC1,NAR1,GST7:twoGrips.subarray(0,-28)});
  for (const at of [56,84,112]) {
    const b=Buffer.from(twoGrips);
    b.writeFloatLE(NaN,b.length-at);
    bad({GAI1,FAC1,NAR1,GST7:b});
  }
  {
    const b=Buffer.from(twoGrips);
    b.writeFloatLE(0,b.length-4);
    b.writeFloatLE(0,b.length-8);
    b.writeFloatLE(0,b.length-12);
    b.writeFloatLE(0,b.length-16);
    bad({GAI1,FAC1,NAR1,GST7:b});
  }
  bad({GAI1,FAC1,NAR1,GST6:GST7});
  bad({GAI1,FAC1,NAR1,GST7:GST6});
  bad({GAI1,FAC1,NAR1,GST7:GST7.subarray(0,-1)});
  bad({GAI1,FAC1,NAR1,GST7,GST6});
  for (const flag of [128,256,131,133,161,385,513]) {
    const b=Buffer.from(GST7);b.writeUInt32LE(flag,12);
    bad({GAI1,FAC1,NAR1,GST7:b});
  }
  for (const k of [28,56]) {
    const b=Buffer.from(GST7);b.writeFloatLE(NaN,b.length-k);
    bad({GAI1,FAC1,NAR1,GST7:b});
  }
  bad({GAI1,FAC1,NAR1,GST5:GST6});
  bad({GAI1,FAC1,NAR1,GST6:GST4});
  bad({GAI1,FAC1,NAR1,GST6:GST6.subarray(0,-1)});
  bad({GAI1,FAC1,NAR1,GST1,GST6});
  for (const flag of [32,35,37,41,49]) {
    const b=Buffer.from(GST6);b.writeUInt32LE(flag,12);
    bad({GAI1,FAC1,NAR1,GST6:b});
  }
  for (const span of [NaN,0,1.21]) {
    const b=Buffer.from(GST6);b.writeFloatLE(span,b.length-8);
    bad({GAI1,FAC1,NAR1,GST6:b});
  }
  const reserved=Buffer.from(GST6);reserved[reserved.length-1]=255;
  bad({GAI1,FAC1,NAR1,GST6:reserved});
  bad({GAI1,FAC1,NAR1,GST7:GST8});
  bad({GAI1,FAC1,NAR1,GST8:GST7});
  bad({GAI1,FAC1,NAR1,GST7,GST8});
  bad({GAI1,FAC1,NAR1,GST8:bagCall.subarray(0,-28)});
  for (const flag of [512,513+4,513+8,513+16,513+64,513+130,513+258,2561]) {
    const b=Buffer.from(GST8);b.writeUInt32LE(flag,12);
    bad({GAI1,FAC1,NAR1,GST8:b});
  }
  for (const bytes of [28,84]) {
    const b=Buffer.from(bagCall);b.writeFloatLE(NaN,b.length-bytes);
    bad({GAI1,FAC1,NAR1,GST8:b});
  }
  // A marker must match a standing phone in this pose or in the
  // previous pose of an active fade. Other props cannot borrow it.
  bad({GAI1,FAC1,NAR1,GST9});
  bad({GAI1,FAC1,NAR1,GST8:GST9});
  bad({GAI1,FAC1,NAR1,GST9:GST8});
  bad({GAI1,FAC1,NAR1,GST9,GST8});
  const fromScreen=gaitBlock(screenPose(7,-1,.65));
  for (const flag of [3,4097,4101,4105,4113,4129,4225,8195,0x80001003]) {
    const b=Buffer.from(GST9);
    b.writeUInt32LE(flag,12);
    bad({GAI1:fromScreen,FAC1,NAR1,GST9:b});
  }
  bad({GAI1:fromScreen,FAC1,NAR1,GST9:GST9.subarray(0,-1)});
  assert.equal(n,120);
  assert.throws(()=>nearBlock({...both,near:[both.near[0],both.near[0]]}));
  assert.throws(()=>nearBlock({...both,near:[[0,0,1,99]]}));
  assert.throws(()=>nearBlock({...both,player:{...both.player,inside:true}}));
  const cpp=fileURLToPath(new URL('../../../apps/unreal/BuildTools/nearby.cpp',import.meta.url));
  const bin=join(dir,'closeup');
  const flags=process.argv.includes('--sanitize')
    ? ['-O1','-fsanitize=address,undefined','-fno-omit-frame-pointer','-fno-sanitize-recover=all']:['-O3'];
  compile(['-std=c++17','-Wall','-Wextra','-Werror',...flags,cpp,'-o',bin],{stdio:'inherit'});
  execFileSync(bin,[dir],{stdio:'inherit'});
  // Slot keys follow temporary IDs, never the order of the active array.
  game.npc.active.reverse();
  const reordered=await advance(350);
  assert.deepEqual(reordered.near.map(row=>row.slice(0,2)),[[0,1],[1,0]]);
  second.x=15;
  assert.equal((await advance(400)).near.length,2);
  second.x=19;
  assert.equal((await advance(450)).near.length,1);
  second.x=15;
  assert.equal((await advance(500)).near.length,1);
  first.avatar.colors.top='#82a093';
  assert.equal((await advance(550)).near,undefined);
  const old=readFileSync(join(dir,'Close0','Outfit.kwo')).readUInt32LE(8);
  assert.equal((await advance(800)).near,undefined);
  first.x=31;
  assert.equal((await advance(805)).near,undefined);
  await channel.idle();
  assert.equal(readFileSync(join(dir,'Close0','Outfit.kwo')).readUInt32LE(8),old);
  game.npc.active=[first];game.npc.crowd=[];
  first.x=1;
  await advance(900);
  await advance(1150);
  await channel.idle();
  assert.ok((await advance(1400)).near[0][2]>old);
  game.home={active:true};
  assert.equal((await advance(1500)).near,undefined);
  console.log('[PASS] Kept slots through reordering, retired stale clothes, released on indoor transition');
} finally {
  await channel.close();
  rmSync(dir,{force:true,recursive:true});
}

// Capture from the original game. Only the inspection camera moves to a
// nearby walker. The walker, clothes, weather, and schedule are untouched.
async function gameVisit() {
  const [{chromium},{localOnly},{openSource},{connect}]=await Promise.all([
    import('playwright'),import('./session.mjs'),import('./source.mjs'),import('./link.mjs')
  ]);
  const {url,close}=await openSource();
  let browser,stream;
  const folder=mkdtempSync(join(tmpdir(),'koop-near-game-'));
  try {
    browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,
      args:['--use-gl=angle','--use-angle=swiftshader-webgl','--enable-unsafe-swiftshader']});
    const page=await browser.newPage({viewport:{width:960,height:600},locale:'ko-KR',
      timezoneId:'Asia/Seoul',reducedMotion:'reduce'});
    const outside=[],errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.setDefaultTimeout(120000);
    await localOnly(page,url,outside);
    await attachDetail(page,url,profile('full'));
    await page.addInitScript(()=>localStorage.setItem('seoulworld.ui.v1',JSON.stringify({guide:1})));
    await page.goto(url+'?lang=ko',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__game && document.querySelector('#start').style.display==='block');
    await page.evaluate(()=>{
      const g=window.__game;
      g.env.setQuality('low');
      g.renderer.setPixelRatio(.25);
    });
    await page.click('#start');
    await page.waitForFunction(()=>window.__game.worldFrames>1 && getComputedStyle(document.querySelector('#loading')).display==='none');
    if (await page.locator('#uc-skip').isVisible()) await page.click('#uc-skip');
    await page.evaluate(async()=>{
      window.__loopHook=()=>{};
      const npc=await window.__game.ensureNpc();
      await npc.readyPromise;
    });
    stream=connect(page,folder,{update(){}},profile('full'));
    await stream.layers.prepare();
    const ack=Buffer.alloc(12);
    ack.write('KXA1');ack.writeUInt32LE(stream.session,4);ack.writeUInt32LE(25|capabilities.social,8);
    writeFileSync(join(folder,'Features.kxl'),ack);
    await stream.tick(true);
    await stream.tick(true);
    assert.ok(stream.residents);
    let last=0,oldID;
    for (const [name,lat,lon] of [['Seoul',37.5665,126.978],['Busan',35.1578,129.0592]]) {
      await page.evaluate(async([name,lat,lon])=>{
        const g=window.__game,o=g.manifest.origin;
        await g.safeTeleport((lon-o.lon)*o.kx,(o.lat-lat)*o.kz,name,lat,lon);
        g.env.applyTod(0);
      },[name,lat,lon]);
      let id;
      for (let j=0;j<30 && !id;j++) {
        await page.evaluate(()=>window.__game.tick(10,1/60));
        await page.evaluate(worldFrame);
        id=await page.evaluate(()=>{
          const g=window.__game,n=g.npc;
          for (const a of [...n.active,...n.crowd]) {
            if (!n.visualPose(a)) continue;
            const eye={x:a.x,y:a.y+1.5,z:a.z};
            g.residentBody.street.begin();
            const choices=[];
            g.residentBody.street.consider(a,0,eye,choices);
            if (!choices.length) continue;
            g.camera.position.set(eye.x,eye.y,eye.z);
            return window.__koopLocalActors.ids.get(a);
          }
        });
        if (!id) await page.waitForTimeout(160);
      }
      assert.ok(id && id!==oldID,'Expected a new walker in '+name);
      const changed=await stream.tick(true);
      assert.ok(!changed.near);
      await stream.outfits.idle();
      await page.waitForTimeout(220);
      await stream.tick();
      await stream.residents.idle();
      const fitted=await stream.tick();
      assert.equal(fitted.near.length,1);
      const [index,slot,revision,actor]=fitted.near[0];
      assert.equal(slot,0);
      assert.equal(fitted.actors[index][0],id);
      assert.equal(actor,id);
      assert.ok(revision>last);
      last=revision;oldID=id;
      const view=readFileSync(join(folder,'Latest.kwf'));
      assert.ok(view.includes('NAR1') && view.includes('GAI1') && view.includes('FAC1'));
      for(const file of ['Outfit.kwo','Palette.kwp','Expression.kwe','Hands.kwh','Neck.knk']) {
        const raw=readFileSync(join(folder,'Close0',file));
        assert.equal(raw.readUInt32LE(4),stream.session);
        assert.equal(raw.readUInt32LE(8),revision);
        if (file==='Outfit.kwo') console.log('[PASS] live',name,{walkers:fitted.faces.length,
          body:raw.readUInt32LE(12),head:raw.readUInt32LE(20),revision});
      }
    }
    assert.deepEqual(errors,[]);
    assert.deepEqual(outside,[]);
  } finally {
    await stream?.release();
    await browser?.close();
    await close();
    rmSync(folder,{recursive:true,force:true});
  }
}
if (process.argv.includes('--game')) await gameVisit();
