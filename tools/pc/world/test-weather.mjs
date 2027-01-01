// Drive the game's actual weather with a private, deterministic forecast.
// No website, live location or external forecast service is used.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync,rmSync,writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from '../../../src/three-ns.js';
import { createWeatherSystem } from '../../../src/weather.js';
import { worldFrame } from './frame.mjs';
import { encodeFrame } from './protocol.mjs';
import { frameWriter,skyBlock,withLayers,capabilities } from './layers.mjs';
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
  const driver=frameWriter(dir,session);
  await driver.prepare();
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
  await forecast(1,1);await check('Snow','snow');
  game.env.tod='noon';
  await forecast(5,4);await check('Blizzard','snow');
  await forecast(0);await check('Clear','clear');
  weather.setWeather('wind',true);await check('Wind','wind');
  weather.setWeather('clear',true);await check('Frost','clear',false);
  assert.ok(rates.Drizzle[0]<rates.Rain[0] && rates.Rain[0]<rates.Storm[0]);
  assert.ok(rates.Storm[1]>rates.Drizzle[1] && rates.Snow[1]<rates.Blizzard[1]);
  console.log('Source density and light',rates);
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
    support.writeUInt32LE(all & ~missing,4*i);
  }
  writeFileSync(join(dir,'Support.bin'),support);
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
