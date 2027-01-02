// Drive the game's actual weather with a private, deterministic forecast.
// No website, live location or external forecast service is used.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync,rmSync,writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FogExp2 } from 'three';
import * as THREE from '../../../src/three-ns.js';
import { createWeatherSystem } from '../../../src/weather.js';
import { installRainbow,rainbowBlock } from './rainbow.mjs';
import { worldFrame } from './frame.mjs';
import { riverBlock } from './han-state.mjs';
import { poolCatalogue,poolSeason } from './pool-catalogue.mjs';
import { poolFull } from '../../../public/hanriver/pool-season.js';
import { waveK } from '../../../src/tree-wind.js';
import { encodeFrame } from './protocol.mjs';
import { frameWriter,skyBlock,pavementBlock,withLayers,capabilities,capabilitiesExt,extensionShift,sessionFeatures,crowdTables } from './layers.mjs';
import { checkStars } from './test-stars.mjs';
import { checkMoon } from './test-moon.mjs';
import { pavement } from '../../../public/winter/pavement.js';
import { compile } from '../../../scripts/lib/cxx.mjs';

globalThis.document={createElement:()=>({getContext:()=>({
  createRadialGradient:()=>({addColorStop(){}}),fillRect(){}
})})};
const dir=mkdtempSync(join(tmpdir(),'koop-air-'));
const origin={lat:37.5665,lon:126.978,kx:88200,kz:111000};
const point=new THREE.Vector3(-.25,20,999.75);
const scene=new THREE.Scene();
const pbr=[];
const weather=createWeatherSystem({scene,origin,autoFetch:false,
  streamer:{setWeatherPbr:(...args)=>pbr.push(args)}});
const game={worldFrames:10,manifest:{origin},weather,
  st:{pos:point,mode:'walk',yaw:1,walkPhase:0},
  camera:{position:point.clone().add(new THREE.Vector3(0,2,3)),
    quaternion:new THREE.Quaternion(),fov:60,aspect:16/9},
  env:{tod:'noon',sun:{h:13,alt:34,az:180}}};
const forecast=async (mm,cm=0,code=cm?73:mm?61:0)=>{
  const current={rain:cm?0:mm,precipitation:mm,snowfall:cm,weather_code:code,temperature_2m:cm?-2:8,
    wind_speed_10m:6,wind_direction_10m:305};
  await weather.syncLiveWeather(async url=>({ok:true,json:async()=>({
    current:/air-quality/.test(url)?{pm2_5:10,pm10:9}:current
  })}),[37.5,127]);
};
const emitter=()=>weather.root.children.find(m=>m.visible && m.name==='precip-'+weather.mode);
const rates={};
try {
  const session=901;
  let serial=1;
  // All weather clients share the same immutable cast for this session.
  const cast=await crowdTables(session);
  const driver=frameWriter(dir,session);
  await driver.prepare(cast);
  const ack=Buffer.alloc(12);
  ack.write('KXA1');ack.writeUInt32LE(session,4);ack.writeUInt32LE(capabilities.atmosphere,8);
  writeFileSync(join(dir,'Features.kxl'),ack);
  async function check(name,mode,native=true) {
    assert.equal(weather.mode,mode);
    // the browser loads its rain and snow (precip.js) with the first drop, then lets a shower fade in
    for (let i=0;i<30;i++) {
      weather.update(.2,point,game.env.tod);
      await new Promise(go=>setTimeout(go,i || emitter() ? 0 : 200));
    }
    const frame=worldFrame(game),a=frame.atmosphere,m=emitter();
    if (native) {
      assert.equal(!!m,mode==='rain' || mode==='snow','what falls in the browser falls on the PC');
      assert.ok(Math.abs(a.density-(m?m.geometry.drawRange.count/m.geometry.index.count:0))<1e-3);
      assert.ok(m ? a.opacity>.5 && a.opacity<=.85 : a.opacity===0);
      if (m) {
        const wind=weather.getWindVector(point.x,point.y+15,point.z,{});
        assert.deepEqual([a.north,a.east],[-wind.z,wind.x]);
      }
      assert.deepEqual(pbr.at(-1).slice(0,3),[a.film,Math.max(frame.sky.snow,a.frost),weather.wet],'the ground of both versions');
    } else {
      frame.sky.wet=frame.sky.snow=0;
      Object.assign(a,{film:.71,frost:.89,falling:0});
    }
    const payload=skyBlock(frame);
    assert.equal(payload.length,40);
    const base=encodeFrame(frame,session,serial);
    const old={...frame};delete old.atmosphere;
    assert.deepEqual(driver.write(old,serial),base);
    const bytes=driver.write(frame,serial++);
    assert.deepEqual(bytes,withLayers(base,{ATM1:payload}));
    assert.equal(bytes.length-base.length,64);
    writeFileSync(join(dir,name+'.kwf'),base);
    writeFileSync(join(dir,name+'.kxl'),bytes);
    rates[name]=[a.density,a.opacity].map(v=>+v.toFixed(4));
    assert.equal(skyBlock({...frame,player:{...frame.player,inside:true}}),undefined);
    for (const [key,value] of [['density',NaN],['film',1.01],['north',257],['frost',-.01]])
      assert.equal(skyBlock({...frame,atmosphere:{...a,[key]:value}}),undefined);
  }
  await forecast(.2);await check('Drizzle','rain');
  await forecast(3);await check('Rain','rain');
  game.env.tod='night';
  await forecast(20);await check('Storm','rain');
  // The original weather code sets the extinction length. A real rain
  // sample reaches the new viewer without changing the older payload.
  const fogView=frameWriter(dir,session);
  await fogView.prepare(cast);
  const extra=Buffer.from(ack);
  extra.write('KXB1');extra.writeUInt32LE(4096,8);
  writeFileSync(join(dir,'Features2.kxl'),extra);
  scene.fog=new THREE.Fog(0x789aba,310,5600);
  weather.update(.2,point,game.env.tod);
  const rainView=worldFrame({...game,scene});
  assert.ok(scene.fog.near<0);
  assert.deepEqual(rainView.atmosphere.visibility,[scene.fog.near,scene.fog.far,...scene.fog.color.toArray()]);
  const storm=fogView.write(rainView,serial);
  assert.equal(storm.length,driver.write(rainView,serial).length+20);
  assert.equal(storm.readFloatLE(storm.length-20),Math.fround(scene.fog.near));
  writeFileSync(join(dir,'RainAir.kxl'),storm);
  scene.fog=null;
  await forecast(1,1);await check('Snow','snow');
  game.env.tod='noon';
  await forecast(5,4);await check('Blizzard','snow');
  await forecast(0);await check('Clear','clear');
  weather.setWeather('wind',true);await check('Wind','wind');
  weather.setWeather('clear',true);await check('Frost','clear',false);
  assert.ok(rates.Drizzle[0]<rates.Rain[0] && rates.Rain[0]<rates.Storm[0]);
  assert.ok(rates.Storm[1]>rates.Drizzle[1] && rates.Snow[1]<rates.Blizzard[1]);
  console.log('Source density and light',rates);
  // Exercise the browser's real generator. A half-loaded update must
  // not smear a new centre across a previous set of complete rows.
  const site={...game,streamer:{frostGrid:new Float32Array(68)},surfaceAt:()=>point.y};
  const field=pavement({g:site,p:point,cover:1,at(x,y,z){
    const i=(x+7)/2+8*(z-993)/2;
    return {snow:(i%32)/31,wet:((i*5+3)%32)/31,ice:i>=32};
  }});
  field.update(.01);
  assert.equal(worldFrame(site).atmosphere.pavement,undefined);
  field.update(.5);
  const cold=worldFrame(site),air=skyBlock(cold);
  assert.deepEqual(cold.atmosphere.pavement.centre,[1000,20,1000]);
  const base=encodeFrame(cold,session,serial);
  assert.deepEqual(driver.write(cold,serial),withLayers(base,{ATM1:air}),'legacy weather');
  // Only a renderer asking for HAN1 gets the 20 byte state. A replay
  // uses the game date even when the machine running this test is in winter.
  const water=frameWriter(dir,session);
  await water.prepare(cast);
  ack.writeUInt32LE((capabilities.river|capabilities.atmosphere)>>>0,8);
  writeFileSync(join(dir,'Features.kxl'),ack);
  const time=Date.parse('2026-09-12T21:30:00+09:00');
  const sky={...cold.sky,weather:'clear',utcMs:time,hour:21.5,wet:.2,cloud:.45,
    river:{wave:null,speed:8,live:true,shade:.3,snow:0}};
  const show={...cold,sky},waterRow=riverBlock(show);
  assert.equal(waterRow.length,20);
  assert.equal(waterRow.readFloatLE(0),Math.fround(waveK({liveOn:true,liveData:{windSpeedMs:8}})));
  const jet=opts=>riverBlock({...cold,sky:{...sky,...opts}})?.readUInt32LE(16);
  assert.equal(jet({}),1);
  for (const change of [{hour:21.49},{hour:21.84},{weather:'snow'},{weather:'rain'},
    {utcMs:Date.parse('2026-10-02T21:30:00+09:00')},{utcMs:Date.parse('2026-03-14T12:00:00+09:00'),hour:12}])
    assert.equal(jet(change),0);
  assert.equal(jet({utcMs:Date.parse('2026-03-15T12:00:00+09:00'),hour:12}),1);
  assert.equal(jet({hour:null,tod:'night'}),1);
  assert.equal(jet({hour:null,tod:'day'}),0);
  assert.equal(jet({river:{wave:Infinity}}),undefined);
  assert.equal(riverBlock({...show,player:{...show.player,inside:true}}),undefined);
  const paired=worldFrame({...site,hanRiver:{group:{getObjectByName:name=>name==='han-water' &&
    {material:{uniforms:{uWave:{value:1.25}}}}}}});
  assert.equal(riverBlock(paired).readFloatLE(0),1.25);
  const delivery=water.write(show,serial);
  assert.deepEqual(delivery,withLayers(encodeFrame(show,session,serial),{ATM1:air,HAN1:waterRow}));
  writeFileSync(join(dir,'River.kxl'),delivery);
  {
    const plan=poolCatalogue(),test=poolSeason(plan);
    const {ids,revision}=plan;
    assert.equal(ids.length,17);
    assert.equal(poolCatalogue({pools:[...plan.pools].reverse()}).revision,revision);
    assert.throws(()=>poolCatalogue({pools:[plan.pools[0],plan.pools[0]]}));
    const basin=frameWriter(dir,session);
    await basin.prepare(cast);
    const want=Buffer.from(extra);
    want.writeUInt32LE(32768,8);
    writeFileSync(join(dir,'Features2.kxl'),want);
    const opens=Date.parse('2026-06-19T00:00:00+09:00');
    for (const [date,count] of [[opens-1,0],[opens,14],[Date.parse('2026-08-31T00:00:00+09:00'),0],
      [Date.parse('2028-07-01T00:00:00+09:00'),17],[opens,14]]) {
      const visit={...show,sky:{...sky,utcMs:date}};
      const row=riverBlock(visit,0,test);
      assert.equal(row.length,28);
      assert.deepEqual(row.subarray(0,20),riverBlock(visit));
      const mask=row.readUInt32LE(24);
      assert.equal(row.readUInt32LE(20),revision);
      assert.equal(mask.toString(2).replaceAll('0','').length,count);
      for (const [i,id] of ids.entries()) assert.equal(!!(mask&(1<<i)),poolFull(id,date,null));
      const packet=basin.write(visit,serial);
      assert.deepEqual(packet,withLayers(encodeFrame(visit,session,serial),{ATM1:air,HAN2:row}));
      if (date===opens) writeFileSync(join(dir,'Pools.kxl'),packet);
    }
    const linked=filled=>worldFrame({...site,hanWater:{pools:{filled}}});
    assert.equal(riverBlock(linked([ids[1]]),0,test).readUInt32LE(24),2);
    assert.equal(riverBlock(linked([]),opens,test).readUInt32LE(24),0);
    for (const invalid of [[ids[1],ids[1]],['unknown']])
      assert.equal(riverBlock(linked(invalid),opens,test).length,20);
    assert.deepEqual(water.write(show,serial),delivery,'No unnegotiated upgrade');
    writeFileSync(join(dir,'Features2.kxl'),extra);
  }
  const masks=Object.values(capabilities);
  assert.equal(new Set(masks).size,masks.length);
  assert.ok(masks.every(bit=>bit>0 && !(bit&(bit-1))));
  assert.equal(capabilities.bags,1<<21);
  assert.equal(capabilities.screen,1<<22);
  assert.equal(sessionFeatures(1<<23),1<<23,'An unknown isolated bit cannot opt in to spectators');
  const common=(1<<21)-1;
  for (let i=0;i<4;i++) {
    const pair=i<<21;
    const main=common|pair;
    assert.equal(sessionFeatures(main),main);
    for (let j=0;j<2;j++) {
      const preview=main|(1<<23)|(j<<24);
      const expected=common|capabilities.viewer|(j?capabilities.yards:0)|
        (i&1?capabilities.pavement:0)|(i&2?capabilities.hall:0);
      assert.equal(sessionFeatures(preview),expected);
      assert.equal(sessionFeatures(preview)&(capabilities.bags|capabilities.screen),0);
      const current=expected|pair;
      assert.equal(sessionFeatures(current),current);
    }
  }
  // The shared bag flag cannot upgrade weather to ATM2 by accident.
  const luggage=frameWriter(dir,session);
  await luggage.prepare(cast);
  ack.writeUInt32LE(capabilities.atmosphere|capabilities.bags|capabilities.screen,8);
  writeFileSync(join(dir,'Features.kxl'),ack);
  assert.deepEqual(luggage.write(cold,serial),withLayers(base,{ATM1:air}));
  assert.ok(!luggage.hall && !luggage.yards);
  const cinematic=frameWriter(dir,session);
  await cinematic.prepare(cast);
  ack.writeUInt32LE(capabilities.atmosphere|capabilities.pavement,8);
  writeFileSync(join(dir,'Features.kxl'),ack);
  const ground=pavementBlock(cold,air);
  assert.equal(ground.length,180);
  assert.deepEqual(ground.subarray(0,40),air);
  assert.deepEqual(cinematic.write(cold,serial),withLayers(base,{ATM2:ground}));
  writeFileSync(join(dir,'Ground.kxl'),cinematic.write(cold,serial));
  writeFileSync(join(dir,'Duplicate.kxl'),withLayers(base,{ATM1:air,ATM2:ground}));
  const sample=cold.atmosphere.pavement;
  for (const invalid of [{centre:[0,20,0]},{centre:[NaN,0,0]},{cells:sample.cells.slice(1)},
    ...[-1,.5,2048,NaN].map(v=>({cells:[v,...sample.cells.slice(1)]}))]) {
    const frame={...cold,atmosphere:{...cold.atmosphere,pavement:{...sample,...invalid}}};
    assert.deepEqual(cinematic.write(frame,serial),withLayers(base,{ATM1:air}));
  }
  // A teleport cannot transplant ice to another street.
  point.set(1500,20,1500);
  assert.equal(worldFrame(site).atmosphere.pavement,undefined);
  point.set(.25,20,1000.25);
  const rebased=worldFrame(site);
  // Math.round on the negative side of the tile seam can yield -0.
  assert.deepEqual(rebased.atmosphere.pavement.centre.map(v=>v+0),[0,20,0]);
  writeFileSync(join(dir,'Rebased.kxl'),cinematic.write(rebased,++serial));
  assert.equal(worldFrame({...site,home:{active:true}}).atmosphere.pavement,undefined);
  field.dispose();
  const gone=worldFrame(site);
  assert.equal(gone.atmosphere.pavement,undefined);
  assert.deepEqual(cinematic.write(gone,serial),withLayers(encodeFrame(gone,session,serial),{ATM1:skyBlock(gone)}));
  // A shower clears at low solar elevation. Only the game chooses
  // the fade. Compare an opted-in viewer with the legacy driver.
  const emptySky=globalThis.fetch;
  const location=new THREE.Vector3(-.5,20,999.5),eye=location.clone().add(new THREE.Vector3(0,2,3));
  const sun=new THREE.DirectionalLight(),dawn=new THREE.Scene();
  dawn.add(sun,sun.target);
  const sunAt=degrees=>sun.position.set(-Math.cos(degrees*Math.PI/180),Math.sin(degrees*Math.PI/180),0);
  sunAt(20);
  const skyView={...game,st:{...game.st,pos:location},camera:{...game.camera,position:eye}};
  globalThis.fetch=async url=>({ok:true,json:async()=>/air-quality|marine/.test(url)?{}:{
    current:{rain:0,snowfall:0,weather_code:0,temperature_2m:15,cloud_cover:10,wind_speed_10m:0,wind_direction_10m:0},
    hourly:{time:[new Date(Date.now()-18*60*1000).toISOString().slice(0,16)],rain:[2]}}});
  const wetSky=createWeatherSystem({scene:dawn,origin,autoFetch:true,streamer:{setWeatherPbr(){}}});
  try {
    await wetSky.syncLiveWeather(globalThis.fetch,[origin.lat,origin.lon]);
    skyView.weather=wetSky;
    const advance=()=>{for (let i=0;i<36;i++) wetSky.update(.5,location,'noon');};
    advance();
    assert.ok(wetSky.rainbow);
    assert.equal(worldFrame(skyView).atmosphere.rainbow,undefined);
    installRainbow();
    const arc=worldFrame(skyView),values=arc.atmosphere.rainbow;
    const view=frameWriter(dir,session);
    await view.prepare(cast);
    const opt=Buffer.from(ack);
    opt.write('KXB1');opt.writeUInt32LE(512,8);
    writeFileSync(join(dir,'Features2.kxl'),opt);
    const packet=view.write(arc,serial),plain=encodeFrame(arc,session,serial);
    const active=rainbowBlock(values),cloud=skyBlock(arc);
    const stale=frameWriter(dir,session);
    await stale.prepare(cast);
    opt.writeUInt32LE(session+1,4);
    writeFileSync(join(dir,'Features2.kxl'),opt);
    assert.deepEqual(stale.write(arc,serial),driver.write(arc,serial));
    assert.ok(!stale.rainbow);
    assert.ok(view.rainbow && !driver.rainbow && active?.length===52);
    assert.deepEqual(packet,withLayers(plain,{ATM1:cloud,RBW1:active}));
    assert.deepEqual(driver.write(arc,serial),withLayers(plain,{ATM1:cloud}));
    writeFileSync(join(dir,'Arc.kxl'),packet);
    const iced={...cold,atmosphere:{...cold.atmosphere,rainbow:values}};
    assert.deepEqual(view.write(iced,serial),withLayers(encodeFrame(iced,session,serial),{ATM2:ground,RBW1:active}));
    writeFileSync(join(dir,'ArcFirst.kxl'),withLayers(plain,{RBW1:active,ATM1:cloud}));
    writeFileSync(join(dir,'NoAir.kxl'),withLayers(plain,{RBW1:active}));
    const horizon=frameWriter(dir,session);
    await horizon.prepare(cast);
    opt.writeUInt32LE(session,4);
    opt.writeUInt32LE(4096|512,8);
    writeFileSync(join(dir,'Features2.kxl'),opt);
    dawn.fog=new THREE.Fog(0x789aba,310,5600);
    const sky={...skyView,scene:dawn};
    const seen=worldFrame(sky);
    const visible=seen.atmosphere.visibility;
    assert.deepEqual(visible,[310,5600,...dawn.fog.color.toArray()]);
    assert.deepEqual(view.write(seen,serial),packet,'an earlier renderer keeps its exact byte stream');
    const tail=Buffer.alloc(20);
    visible.forEach((v,i)=>tail.writeFloatLE(v,4*i));
    const atlas=horizon.write(seen,serial);
    assert.deepEqual(atlas,withLayers(plain,{ATM3:Buffer.concat([cloud,tail]),RBW1:active}));
    writeFileSync(join(dir,'Horizon.kxl'),atlas);
    const sheet={...iced,atmosphere:{...iced.atmosphere,visibility:visible}};
    const onIce=horizon.write(sheet,serial);
    assert.deepEqual(onIce,withLayers(encodeFrame(iced,session,serial),
      {ATM4:Buffer.concat([ground,tail]),RBW1:active}));
    writeFileSync(join(dir,'HorizonIce.kxl'),onIce);
    writeFileSync(join(dir,'DoubleAir.kxl'),withLayers(plain,{ATM1:cloud,ATM3:Buffer.concat([cloud,tail])}));
    for (const bad of [null,Array(5),[1,2,3],visible.with(0,Infinity),visible.with(0,5600),visible.with(2,NaN),
      visible.with(2,-1),visible.with(3,4.5),visible.with(4,null)])
      assert.deepEqual(horizon.write({...seen,atmosphere:{...seen.atmosphere,visibility:bad}},serial),packet);
    assert.equal(worldFrame({...sky,home:{active:true}}).atmosphere.visibility,undefined);
    dawn.fog=new FogExp2(0x789aba,.004);
    assert.equal(worldFrame(sky).atmosphere.visibility,undefined);
    dawn.fog=null;
    assert.deepEqual(horizon.write(worldFrame(sky),serial),packet);
    const mesh=dawn.getObjectByName('weather-rainbow');
    const shader=mesh.material.fragmentShader;
    mesh.material.fragmentShader='unrecognised';
    assert.equal(worldFrame(skyView).atmosphere.rainbow,undefined);
    mesh.material.fragmentShader=shader;
    assert.deepEqual(worldFrame(skyView).atmosphere.rainbow,values);
    assert.equal(values[11],mesh.material.uniforms.uA.value);
    assert.equal(values[12],mesh.position.y-mesh.material.uniforms.uY.value);
    assert.deepEqual(values.slice(0,3),[eye.z-mesh.position.z,mesh.position.x-eye.x,mesh.position.y-eye.y]);
    for (const [at,bad] of [[0,Infinity],[5,-1],[7,1],[9,NaN],[10,2],[11,0],[12,5000]])
      assert.equal(rainbowBlock(values.with(at,bad)),undefined);
    assert.equal(worldFrame({...skyView,home:{active:true}}).atmosphere.rainbow,undefined);
    location.addScalar(1);eye.addScalar(1);
    wetSky.update(0,location,'noon');
    assert.deepEqual(rainbowBlock(worldFrame(skyView).atmosphere.rainbow),active);
    wetSky.root.visible=false;
    assert.equal(worldFrame(skyView).atmosphere.rainbow,undefined);
    wetSky.root.visible=true;
    sunAt(64);
    wetSky.update(.5,location,'noon');
    assert.ok(worldFrame(skyView).atmosphere.rainbow[11]<values[11]);
    advance();
    const dry=worldFrame(skyView);
    assert.equal(dry.atmosphere.rainbow,undefined);
    assert.deepEqual(view.write(dry,serial),driver.write(dry,serial));
  } finally {
    delete globalThis.__koopRainbow;
    wetSky.dispose();
    globalThis.fetch=emptySky;
  }
  await checkMoon(dir,session,game,cast);
  await checkStars(dir,session,game,cast);
  // Compare all rig configurations against the current sender. Adding
  // scenery must leave the weather-only negotiation above unchanged.
  const all=Object.values(capabilities).reduce((n,bit)=>n|bit,0);
  const rig=capabilities.gait,faces=capabilities.faces|capabilities.near|capabilities.social|capabilities.stance;
  const support=Buffer.alloc(256*4);
  for (let i=0;i<256;i++) {
    const hasRig=(i&2)!==0,hasFaces=hasRig && (i&1)!==0;
    const hasHandset=hasFaces && (i&4)!==0;
    const hasFlyer=hasFaces && (i&8)!==0;
    const hasSkewer=hasFaces && (i&16)!==0;
    const hasUmbrella=hasFaces && (i&32)!==0;
    const hasCups=hasFaces && (i&64)!==0;
    const hasBags=hasFaces && (i&128)!==0;
    const missing=(hasRig?0:rig)|(hasFaces?0:faces)|(hasHandset?0:capabilities.handsets|capabilities.screen)|
      (hasFlyer?0:capabilities.flyers)|(hasSkewer?0:capabilities.skewers)|(hasUmbrella?0:capabilities.umbrellas)|
      (hasCups?0:capabilities.cups)|(hasBags?0:capabilities.bags);
    support.writeUInt32LE((all & ~missing)>>>0,4*i);
  }
  writeFileSync(join(dir,'Support.bin'),support);
  const ext=Buffer.alloc(16*4);
  for (let i=0;i<16;i++) {
    const {sky,turbines,meadow,vehicleTint,walks,compact}=capabilitiesExt;
    const optional=(i&2) && (i&4) ? walks : 0;
    const clothes=(i&3)===3 && (i&8) ? compact : 0;
    ext.writeUInt32LE((sky|turbines|meadow|vehicleTint|optional|clothes)<<extensionShift,i*4);
  }
  writeFileSync(join(dir,'Support2.bin'),ext);
  const cpp=fileURLToPath(new URL('../../../apps/unreal/BuildTools/weather.cpp',import.meta.url));
  const flags=process.argv.includes('--sanitize') ?
    ['-O1','-fsanitize=address,undefined','-fno-sanitize-recover=all','-fno-omit-frame-pointer']:['-O3'];
  const tool=join(dir,process.platform==='win32'?'weather.exe':'weather');
  compile(['-std=c++17','-Wall','-Wextra','-Werror',...flags,cpp,'-o',tool],{stdio:'inherit'});
  execFileSync(tool,[dir],{stdio:'inherit'});
} finally {
  weather.dispose();
  rmSync(dir,{recursive:true,force:true});
}
