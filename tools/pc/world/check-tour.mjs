// Manual only. Exercise the game's own location changes, arrival surfaces,
// scheduled actors and local renderer link, including its legacy path.
// The prompt is handled only inside the disposable source-check browser.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { mkdtempSync,readFileSync,rmSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { connect } from './link.mjs';
import { capabilities,withLayers } from './layers.mjs';
import { encodeFrame,publish } from './protocol.mjs';
import { windowBlock } from './windows.mjs';
import { districtSheets } from './district-paint.mjs';
import { SPEND } from '../../../public/lib/spend-log.js';
import { PHONE,QUEST } from '../life-state.mjs';

const scenes=['station','outdoorRink','skatePark','electronicsHall','mansuFountainPark','okryugwan',
  'hamhungCorner','hamhungRail','pohangPlaza','hyesanStation','janggunPeak','walkway','songgyungwan','sinuiju'];
const home={key:'seoul',name:'서울 시청',lat:37.5665,lon:126.978};

const figures=new Map([
  ['electronicsHall','KP exhibition kiosk'],
  ['mansuFountainPark','KP park photograph'],
  ['hamhungRail','KP Hamhung travellers'],
  ['pohangPlaza','KP plaza cyclists']
]);

// The provider streams these props after the first terrain frame. Check
// their visible roots, never assume that download equals appearance.
async function figure(page,name,visible=true) {
  await page.waitForFunction(({name,visible})=>{
    const g=window.__game;
    g.streamer.update(g.st.pos,null,true,g.camera);
    g.tick(2,1/60);
    return g.scene.children.some(o=>o.name===name && o.visible)===visible;
  },{name,visible},{polling:180,timeout:20000});
}

function route(all) {
  const raw=readFileSync(new URL('../../../public/north/atlas.bin',import.meta.url));
  const {sites}=JSON.parse(inflateRawSync(raw,{maxOutputLength:16*1048576}));
  const byKey=new Map(sites.map(p=>[p.key,p]));
  const stops=scenes.map(k=>byKey.get(k));
  assert.ok(stops.every(Boolean),'A location needs a new arrival check');
  if (all) {
    // One destination per distinct paint module, including new districts.
    const groups=districtSheets(sites),seen=new Set();
    for (const g of groups) if (g.sites.some(k=>scenes.includes(k))) seen.add(g.source.finish);
    const rest=[];
    for (const {source:{finish},sites:ids} of groups) {
      if (finish && !seen.has(finish)) { seen.add(finish);rest.push(ids.map(k=>byKey.get(k))); }
    }
    while (rest.length) {
      let nearest=Infinity,index,next;
      const last=stops.at(-1);
      rest.forEach((group,i)=>{
        for (const p of group) {
          const d=Math.hypot((p.lon-last.lon)*.78,p.lat-last.lat);
          if (d<nearest) { nearest=d;index=i;next=p; }
        }
      });
      stops.push(next);
      rest.splice(index,1);
    }
  }
  return [...stops,home].map(({name,key,lat,lon})=>({name,key,lat,lon}));
}

async function arrive({name,lat,lon}) {
  const g=window.__game,o=g.manifest.origin;
  const x=(lon-o.lon)*o.kx,z=(o.lat-lat)*o.kz;
  const before=g.quests.stats().won;
  if (await g.safeTeleport(x,z,name,lat,lon)===false) return false;
  g.env.applyTod(0);g.tick(8,1/60);
  const n=g.streamer.korea?.north,p=g.st.pos;
  return {north:!!n,x:p.x,h:p.y,z:p.z,d:Math.hypot(p.x-x,p.z-z),delta:g.quests.stats().won-before};
}

// A street arrival can be outside the detail radius. Approach on one of
// the original walk links near a visible rider. Preserve the renderer LOD
// policy and let the game's walk controller and collisions move the player.
async function approach(key) {
  const g=window.__game,T=g.THREE,p=g.st.pos;
  const site=g.streamer.korea.north.sites.find(s=>s.key===key);
  const group=g.scene.getObjectByName(key==='outdoorRink'?'KP ice skaters':'KP inline skaters');
  if (!group?.visible || !group.children[0]?.count) return;
  const spheres=group.children[0],m=new T.Matrix4();
  let best=Infinity,link;
  // Both walk data and the skating batch are in the local landmark frame.
  for(const [x,z,u,v] of site.walks) {
    const length=Math.hypot(x-u,z-v);
    if (length<7) continue;
    const dx=(u-x)/length,dz=(v-z)/length;
    for (let i=0;i<spheres.count;i++) {
      spheres.getMatrixAt(i,m);
      const [a,b]=[m.elements[12],m.elements[14]];
      const t=Math.max(4,Math.min(length-2,(a-x)*dx+(b-z)*dz));
      const d=Math.hypot(a-x-t*dx,b-z-t*dz);
      if (d<best) { best=d;link=[x+(t-3)*dx,z+(t-3)*dz,dx,dz]; }
    }
  }
  if (!link) throw Error('No skating approach');
  const [u,v,dx,dz]=link,angle=site.angle*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
  const x=site.x+c*u-s*v,z=site.z+s*u+c*v;
  if (await g.teleport(x,z)===false) throw Error('Arrival failed');
  const x0=p.x,z0=p.z;
  g.st.camYaw=Math.atan2(c*dx-s*dz,s*dx+c*dz)-Math.PI;
  g.keys.add('KeyW');
  try { g.tick(12,1/20); } finally { g.keys.delete('KeyW'); }
  g.tick(2,1/60);
  const movement=Math.hypot(p.x-x0,p.z-z0);
  return {x:p.x,z:p.z,movement};
}

function snapshot(keys) {
  const g=window.__game,p=g.st.pos;
  const {won,visitedDistricts}=g.quests.stats();
  const state={x:p.x,z:p.z,north:!!g.streamer.korea?.north,won,
    owner:g.npc?.life?.n?.uuid??null,body:JSON.stringify(g.avatar.profile),
    receipts:localStorage.getItem(keys.key),month:localStorage.getItem(keys.monthKey)};
  if (keys.phone) state.rewards={visitedDistricts,saved:JSON.parse(localStorage.getItem(keys.quest)).won,
    paid:JSON.parse(localStorage.getItem(keys.phone))?.ach??[]};
  return state;
}

// Opening the wallet in checkServices enables the phone's periodic district
// rewards. The last Seoul journey can have earned one just before departure.
// Verify that deposit on its own, with the player still in the same place.
async function departure(page) {
  const {ach}=JSON.parse(readFileSync(new URL('../../../public/data/phone.json',import.meta.url)));
  const read=()=>page.evaluate(snapshot,{...SPEND,phone:PHONE,quest:QUEST});
  const {rewards,...start}=await read();
  assert.equal(rewards.saved,start.won,'Saved balance before departure');
  assert.equal(new Set(rewards.paid).size,rewards.paid.length,'Each phone award pays once');
  const pending=ach.filter(([id,,,,key,target])=>key==='gu' &&
    rewards.visitedDistricts>=target && !rewards.paid.includes(id));
  if (!pending.length) return start;

  const ids=pending.map(row=>row[0]);
  await page.waitForFunction(({phone,ids})=>{
    const paid=JSON.parse(localStorage.getItem(phone))?.ach;
    return ids.every(id=>paid?.includes(id));
  },{phone:PHONE,ids},{polling:150,timeout:30000});
  const amount=pending.reduce((sum,row)=>sum+row[6],0),won=start.won+amount;
  const {rewards:after,...settled}=await read();
  assert.deepEqual(after,{...rewards,saved:won,paid:[...rewards.paid,...ids]});
  assert.deepEqual(settled,{...start,won});
  console.log('Verified district rewards before departure',ids,amount);
  return settled;
}

function actors(block) {
  let count=0,close=0,bytes=0;
  while (bytes<(block?.length??0)) {
    const id=block.readUInt32LE(bytes),n=block.readUInt32LE(bytes+4);
    count+=n;
    if (id>=0x40000000) close+=n;
    bytes+=16+60*n+48*block.readUInt32LE(bytes+8)+4*block.readUInt32LE(bytes+12);
  }
  assert.equal(bytes,block?.length??0);
  return {count,close};
}

export async function checkTour(page,probe,budget,all) {
  const stops=route(all);
  const start=await departure(page);
  const dir=mkdtempSync(join(tmpdir(),'KO-OP-route-'));
  const stream=connect(page,dir,{update(){}},budget);
  let serial=0,visits=0,activity=0,transport=0,close=0;
  const account=()=>page.evaluate(snapshot,SPEND);
  const frameFile=join(dir,'Latest.kwf');
  async function sample() {
    const f=await stream.tick(true),base=encodeFrame(f,stream.session,++serial);
    const expected=serial===1?base:withLayers(base,{WIN1:windowBlock(f,true,true),
      MOV1:f.transport,MPT1:f.paint,ACT1:f.activities});
    assert.ok(readFileSync(frameFile).equals(expected),'Original frame and negotiated layers');
    return f;
  }
  const cross=async accept=>{
    const [result]=await Promise.all([page.evaluate(arrive,stops[0]),
      page.locator('#crossing footer button').nth(Number(accept)).click()]);
    return result;
  };
  const step=()=>page.evaluate(()=>window.__game.tick(2,1/60));
  try {
    await page.evaluate(()=>{
      const g=window.__game;
      g.env.pinTod('noon');g.weather.setWeather('clear',true,true);g.tick(6,1/60);
    });
    await sample();
    await stream.layers.prepare();
    const ack=Buffer.alloc(12);ack.write('KXA1');ack.writeUInt32LE(stream.session,4);
    const {windows,districts,landmarks,transport:rides,paint,activities}=capabilities;
    ack.writeUInt32LE(windows|districts|landmarks|rides|paint|activities,8);
    publish(join(dir,'Features.kxl'),ack);
    await sample();await sample();
    assert.equal(await cross(false),false);
    assert.deepEqual(await account(),start);
    await probe?.end('border');
    for (const site of stops) {
      const {key}=site;
      const pos=visits?await page.evaluate(arrive,site):await cross(true);
      assert.ok(pos && pos.d<80 && Number.isFinite(pos.h),key+' arrival');
      assert.equal(pos.north,key!=='seoul',key);
      assert.equal(pos.delta,0,key+' travel fare');
      const skating=key==='outdoorRink'||key==='skatePark';
      const figureName=figures.get(key);
      if (figureName) await figure(page,figureName);
      const fit=skating && ['full','ultra'].includes(budget.name);
      let until=performance.now()+45000;
      let frame,people,near;
      do {
        await step();
        frame=await sample();
        people=actors(frame.activities);
        if (!skating) break;
        if (!near) {
          near=await page.evaluate(approach,key);
          if (near) {
            assert.ok(near.movement>.2,key+' walk');
            until=performance.now()+45000;
            continue;
          }
        } else if (!budget.level || (fit?people.close:people.count)) break;
        await page.waitForTimeout(100);
      } while (performance.now()<until);
      console.log('Visit',key,pos.d.toFixed(1),frame.actors.length,frame.transport?.length??0,people);
      assert.equal(frame.player.mode,'walk');
      if (skating) assert.ok(near,key+' walk link');
      const at=near||pos;
      assert.ok(Math.hypot(frame.player.position[0]+1000*frame.tile[0]-at.x,
        frame.player.position[2]+1000*frame.tile[1]-at.z)<2,key+' position');
      if (budget.level && figureName) {
        if (key==='pohangPlaza') assert.ok(frame.transport,key+' transport');
        else assert.ok(people.count,key+' figure');
      }
      if (skating && budget.name!=='shared') assert.ok(fit?people.close:people.count,key+' motion');
      if (people.close) close++;
      if (people.count) activity++;
      if (frame.transport) transport++;
      visits++;
      if (skating || figureName) {
        // Follow the original venue hours, including disposal at closing.
        await page.evaluate(()=>{const g=window.__game;g.env.pinTod('night');g.streamer.update(g.st.pos,null,true,g.camera);g.tick(8,1/60);});
        const root=figureName || (key==='outdoorRink'?'KP ice skaters':'KP inline skaters');
        await figure(page,root,false);
        const night=await sample();
        assert.equal(actors(night.activities).close,0);
        await page.evaluate(()=>{const g=window.__game;g.env.pinTod('noon');g.tick(8,1/60);});
      }
      if (key==='station') await probe?.end('pyongyang');
      if (key==='okryugwan') await probe?.end('venues');
      if (key==='sinuiju') await probe?.end('districts');
      if (all && visits===stops.length-1) await probe?.end('heritage');
    }
    const end=await account();
    assert.deepEqual(end,{...start,x:end.x,z:end.z});
    await probe?.end('return');
    console.log('Original route, preserved body and statement',{visits,activity,transport,close,serial});
  } finally {
    try { await stream.release(); } finally { rmSync(dir,{force:true,recursive:true}); }
  }
}
