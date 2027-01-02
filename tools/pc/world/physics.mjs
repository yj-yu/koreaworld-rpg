import { profile,installDetail } from './detail.mjs';
// Local PC session using the production motion modules. Isolated Node
// process, no WebGL, DOM, network, account, rewards or player save.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { leaveHall } from '../../../src/hall.js';
import { createWalking } from '../../../src/walking.js';
import { createWalkCamera } from '../../../public/structs/walk-camera.js';
import { streetSearch } from './street-reach.mjs';
import { createFlightStep,createAutoFly,FLY_MAX } from '../../../src/autofly.js';
import { axes, fmt, getSh, makeGeo, setStreamerShaders, KOREA_WORLD_BOUNDS as WB } from '../../../src/streamer.js';
import { FleetSpecs, FLEET_ORDER, setFleetSpecs } from '../../../src/fleet/specs.js';
import { placeVehicle,stepOut } from '../../../src/fleet/boarding.js';
import { fleetBrake, fleetNight } from '../../../src/fleet/exterior.js';
import { getFleetMeta, loadFleetPack } from '../../../src/fleet/models.js';
import { disposeObject3D } from '../../../src/zero-hitch.js';
import { lifeText } from '../../../src/traffic/street-life.js';
import { seoulHour } from '../../../src/session-time.js';
import { lifeHour,lifeTravel } from '../../../public/npc/daily-life.js';
import { moonFraction, moonPosition, sunPosition } from '../../../src/sun-pos.js';
import makeFleet from '../../../public/app-ext/fleet.js';
import { createFlightFeel } from '../../../public/app-ext/flight-feel.js';
import makeWeather from '../../../public/app-ext/weather.js';
import { WORLD_STATIC } from '../../../scripts/lib/world-static.mjs';
import { driverReferences } from './models.mjs';
import { manifest, locate } from './terrain.mjs';
import { openGround } from './ground.mjs';
import { worldFrame } from './frame.mjs';
import { fleetStorage } from './energy.mjs';

const { Object3D, Group, Mesh, Vector3, Scene, PerspectiveCamera } = THREE;
const config=JSON.parse(readFileSync(new URL('../../../public/data/streamer-shaders.json',import.meta.url)));
const {origin}=manifest, pi=Math.PI;
const {normalTempC,createWeatherSystem}=makeWeather({THREE,SEOUL_ORIGIN:origin});
const gps=(x,z)=>[origin.lat-z/origin.kz, origin.lon+x/origin.kx];

function fleetAdapter(pack,context) {
  // The fleet manager queries optional menu elements once at setup.
  // No HTML, hidden browser or rendering context is constructed.
  const FleetModels={create(id) {
    const model=pack.models[id], body=model.c.find(p=>p.n==='body');
    const node=new Group(), mesh=new Mesh(pack.getGeo(body.g));
    node.userData={...model.u};
    mesh.name='body';
    mesh.userData.sharedGeo=true;
    node.add(mesh);
    return node;
  }};
  globalThis.document={ getElementById:()=>null };
  try {
    const {createFleetManager}=makeFleet({ THREE,FleetSpecs,FLEET_ORDER,setFleetSpecs,
      fleetBrake,fleetNight,FleetModels,getFleetMeta,disposeObject3D,getSh,axes,fmt,makeGeo,lifeText });
    return createFleetManager(context);
  } finally {
    delete globalThis.document;
  }
}

export async function openPhysics({ x,z,yaw=pi,utcMs,weather='clear',street=false,onFoot=false,faceLandmark=false,city=false,flight,body,
  energy=fleetStorage(),airC,wind,quality='shared' }) {
  if (globalThis.__koopDetail || globalThis.__game || globalThis.document)
    throw Error('Use a dedicated Node worker for one simulation');
  if (![x,z,yaw].every(Number.isFinite) || !Number.isSafeInteger(utcMs) ||
      !Number.isFinite(new Date(utcMs).valueOf())) throw Error('Invalid start');
  locate(...gps(x,z));
  if (airC!==undefined && !Number.isFinite(airC)) throw Error('Invalid temperature');
  // Metres per second and the bearing it blows from. Without a reading the browser starts from these values too (weather.js).
  const {speed=3.6,from=285}=wind??{};
  if (![speed,from].every(Number.isFinite) || speed<0) throw Error('Invalid wind');
  setStreamerShaders(config);
  setFleetSpecs(WORLD_STATIC.fleetSpecs);
  const refs=await driverReferences();
  const pack=await loadFleetPack('models/fleet-pack.fmb');
  const ground=await openGround(), { collider:coll,heightAt,surfaceAt }=ground;
  let fleet, residents, detach, atmosphere, closed=false;
  const close=()=>{
    if (closed) return;
    closed=true;
    try { try { residents?.close(); } finally { fleet?.dispose(); } } finally {
      atmosphere?.dispose();
      detach?.();
      ground.close();
      delete globalThis.__game;
      delete globalThis.__koopLocalActors;
      delete globalThis.__koopDetail;
    }
  };
  try {
    installDetail({budget:profile(quality)});
    await ground.load(x,z);
    const pos=new Vector3(x,heightAt(x,z),z);
    // A palace walk starts at the authored path. The closest public
    // street can be across a wall and the pond bed can be metres below.
    if (onFoot) pos.y=surfaceAt(pos.x,pos.z);
    if (street) {
      const road=ground.streamer.nearestRoad(x,z,streetSearch);
      if (road) {
        const offset=road.w*.5+1,heading=Math.atan2(-road.dx,-road.dz);
        pos.set(road.x+Math.cos(heading)*offset,0,road.z-Math.sin(heading)*offset);
        await ground.load(pos.x,pos.z);
        yaw=heading+pi;
      }
      pos.y=surfaceAt(pos.x,pos.z,heightAt(pos.x,pos.z));
      // The same source outlines may put a street arrival outside the
      // footprint. Resolve the walking surface at that final position.
      if (coll.push(pos,.35,pos.y+.5)) {
        await ground.load(pos.x,pos.z);
        pos.y=surfaceAt(pos.x,pos.z,heightAt(pos.x,pos.z));
      }
    }
    const car={pos:pos.clone(), yaw, id:'sedan_c', speed:0,steer:0,pitch:0,roll:0,vy:0};
    detach=energy.attach(car);
    const st={mode:'walk',pos,vy:0,yaw,onGround:true,walkPhase:0,car,camYaw:(street||onFoot) ? yaw-pi : pi*.95,camPitch:onFoot ? .13 : .28,flyVel:new Vector3()};
    // Keep W on the path and allow a little headroom for the upper facade.
    if (faceLandmark && onFoot) st.camPitch=-.1;
    if (faceLandmark && street && Math.hypot(pos.x-x,pos.z-z)>1) {
      st.camYaw=Math.atan2(pos.x-x,pos.z-z);
      st.camPitch=-.08;
    }
    const person=new Object3D(), keys=new Set(), vel=new Vector3();
    for(const limb of ['la','ra','ll','rl']) person.userData[limb]=new Object3D();
    const camera=new PerspectiveCamera(65,16/9,.08,20000);
    let manual=0;
    function look(dx,dy) {
      if(![dx,dy].every(Number.isFinite)) throw Error('Invalid camera motion');
      st.camYaw-=dx*.004;
      st.camPitch=Math.max(st.hallEye?-1.53:-.7,Math.min(1.4,st.camPitch+dy*.004));
      manual=1.2;
    }
    const clampWorld=p=>{
      p.x=Math.min(WB.x1-50,Math.max(WB.x0+50,p.x));
      p.z=Math.min(WB.z1-50,Math.max(WB.z0+50,p.z));
      if (!ground.ready(p.x,p.z)) throw Error('No collision coverage for movement');
    };
    const alerts=[];
    const toast=msg=>{ if (alerts.length>=32) alerts.shift(); alerts.push(String(msg)); };
    const scene=new Scene();
    // Replays keep the recorded thermometer and sky. Evaluate the game's
    // actual terrain and altitude corrected wind for the KWF4 camera.
    atmosphere=createWeatherSystem({scene,origin,autoFetch:false});
    Object.assign(atmosphere.liveData,{windSpeedMs:speed,windDirDeg:from});
    // Only a possessed citizen uses the game day. Keep the ordinary
    // developer clock for unbound sessions and the player's own avatar.
    const life=body?.person && {simClockH:seoulHour(utcMs)};
    let midnight=life && Math.round(utcMs-life.simClockH*36e5);
    const clockH=()=>life?.simClockH??seoulHour(utcMs);
    const game={ manifest,st,keys,camera,worldFrames:1,env:{},residentBody:body,clockH,
      weather:{getWindVector:atmosphere.getWindVector},
      get hour(){return clockH();},get weekday(){return new Date(utcMs+32400000).getUTCDay();} };
    // The browser's own suit pose and flight camera, without its dust or sound.
    const feel=createFlightFeel(THREE);
    let rising=false;
    // The lens and the flight camera of updateCamera in src/main.js. Both follow with time, so they move on the simulation tick.
    function chase(dt) {
      const driving=st.mode==='drive' && !fleet.isAircraft, flying=st.mode==='fly';
      const sprint=st.mode==='walk' && axes(keys)[2] && vel.lengthSq()>9;
      const wide=driving ? fleet.view.fov : sprint ? 69.5
        : flying ? 65+Math.min(1,Math.max(0,(st.flyVel.length()-40)/(FLY_MAX-40)))*17 : 65;
      if (Math.abs(camera.fov-wide)>.02) camera.fov+=(wide-camera.fov)*Math.min(1,dt*(driving?4.5:7));
      else camera.fov=wide;
      if (!flying) return;
      const target=pos.clone(), reach=st.camDist*Math.cos(st.camPitch), c=camera.position;
      target.y+=1.6;
      c.set(target.x+Math.sin(st.camYaw)*reach,target.y+Math.sin(st.camPitch)*st.camDist,target.z+Math.cos(st.camYaw)*reach);
      if (ground.ready(c.x,c.z)) c.y=Math.max(c.y,surfaceAt(c.x,c.z,pos.y,1.5)+.8);
      feel.view(camera,target,st,dt,coll);
      camera.lookAt(target);
      feel.lean(camera,st,dt);
    }
    game.flightFx={feel};
    globalThis.__game=game;
    fleet=fleetAdapter(pack,{scene,st,coll,heightAt,surfaceAt,clampWorld,onToast:toast});
    game.fleet=fleet;
    const walk=createWalking([coll,st,fleet,game.env,keys,vel],
      [heightAt,surfaceAt,clampWorld,()=>person,gps,toast,()=>{}],config.ui);
    // Autopilot probes the route and destination before their detailed cells load.
    const autoFly=createAutoFly(coll,ground.observerHeight);
    const flyStep=createFlightStep(st,vel,coll,heightAt,ground.coverAt,surfaceAt,clampWorld);
    function suit(on=st.mode!=='fly') {
      if (closed) throw Error('Session closed');
      if (st.mode==='drive') park();
      if (autoFly.on) autoFly.stop();
      rising=false;
      if (on && st.mode!=='fly') {
        leaveHall(st);
        st.flyVel.set(0,14,0);
        st.flight.clear=0;
        st.camDist=7.2;
        st.mode='fly';
      } else if (!on && st.mode==='fly') {
        feel.stop();
        st.mode='walk';
        if (st.onGround) st.vy=0;
      }
    }
    if (flight) {
      suit(true);
      st.flyVel.set(0,0,0);
      st.onGround=false;
      pos.y=Math.max(flight.alt,surfaceAt(x,z,flight.alt,1.2)+1);
      st.yaw=flight.yaw;
      st.camYaw=flight.camYaw;
      st.camPitch=flight.camPitch;
    }
    function flyTo(x,z) {
      locate(...gps(x,z));
      suit(true);
      autoFly.start({x,z});
    }
    function condition(mode) {
      if(!['clear','rain','snow','ice'].includes(mode)) throw Error('Invalid road condition');
      Object.assign(game.weather ??= {},{mode:mode==='ice'?'clear':mode,icy:mode==='ice',wet:mode==='rain'?1:0,
        snowCover:mode==='snow'?1:0,cloudO:mode==='clear'||mode==='ice'?0:1});
    }
    condition(weather);
    // The actual fleet reads the thermometer when consuming fuel. A
    // recorded weather sample has priority during a fixed-step replay.
    // Offline play uses the game's local KMA normals, with altitude.
    let nextReading=-Infinity;
    function temperature() {
      if (utcMs<nextReading) return;
      const [lat,lon]=gps(pos.x,pos.z);
      game.weather.liveData={tempC:airC??normalTempC(utcMs,seoulHour(utcMs),lat,1,lon,pos.y),
        windSpeedMs:speed,windDirDeg:from,live:false,source:airC===undefined?'kma-normal':'replay'};
      nextReading=utcMs+10000;
    }
    temperature();
    let parked=false;
    function drive(id) {
      if (closed || !Object.hasOwn(refs,id)) throw Error('Unknown drivable vehicle');
      if (st.mode==='drive') throw Error('Park first');
      if (!parked || car.id!==id || car.pos.distanceTo(pos)>9) {
        placeVehicle(st,ground.streamer.nearestRoad,surfaceAt,coll);
      }
      if (fleet.currentId!==id) fleet.selectVehicle(id,true);
      if (autoFly.on) autoFly.stop();
      parked=false;
      car.speed=0;
      leaveHall(st);
      st.mode='drive';
      pos.copy(car.pos);
      st.yaw=car.yaw+pi;
      return true;
    }
    function park() {
      if (closed || st.mode!=='drive') throw Error('No active car');
      car.speed=car.drift=0;
      parked=true;
      stepOut(st,surfaceAt,coll);
      st.vy=0;
      st.mode='walk';
      st.onGround=true;
    }
    let nextRegion=0,sido,walkCamera,walkSeconds=0;
    function frame({probe=false}={}) {
      if(closed) throw Error('Session closed');
      const [lat,lon]=gps(pos.x,pos.z);
      const sun=sunPosition(utcMs,lat,lon);
      sun.moon={...moonPosition(utcMs,lat,lon),frac:moonFraction(utcMs)};
      game.env.sun=sun;
      game.env.tod=sun.alt<0?'night':sun.alt<12?'sunset':'noon';
      const driving=st.mode==='drive', distance=driving ? 10.8 : 6.4;
      if (st.mode==='fly') chase(0);
      else if (st.hallEye && !driving) {
        // Match the browser's walk camera inside a streamed hall.
        camera.position.copy(pos);
        camera.position.y+=1.6;
        camera.rotation.set(-st.camPitch,st.camYaw,0,'YXZ');
      } else {
        const a=st.camYaw;
        const reach=distance*Math.cos(st.camPitch);
        const target=pos.clone();
        target.y+=driving?1.14:1.46;
        camera.position.copy(target).add(new Vector3(Math.sin(a)*reach,distance*Math.sin(st.camPitch),Math.cos(a)*reach));
        const c=camera.position;
        if (ground.ready(c.x,c.z)) c.y=Math.max(c.y,surfaceAt(c.x,c.z,pos.y,1.5)+.8);
        // A probe fits each alternative independently. Live frames share
        // the original camera spring, advancing only on simulation steps.
        if (!driving && !probe) {
          walkCamera??=createWalkCamera(coll);
          walkCamera(c,target,walkSeconds,game.busStops?.stops);
          walkSeconds=0;
        }
        camera.lookAt(target);
      }
      // NPCs have already stepped against their original camera. A turn
      // or a new chase position affects only this outgoing presentation.
      const streetCrowd=probe?game.streetCrowd:residents?.streetView(camera);
      const snapshot=worldFrame(streetCrowd && streetCrowd!==game.streetCrowd ? {...game,streetCrowd} : game);
      if (snapshot) {
        // Physics supplies a real calendar instant, not a weekday override.
        snapshot.sky.utcMs=utcMs;
        if (st.mode==='walk') {
          const passage=ground.passage;
          if (passage) snapshot.passage={...passage,eye:!!st.hallEye};
        }
        delete snapshot.sky.weekday;
        if (game.worldFrames>=nextRegion) {
          nextRegion=game.worldFrames+120;
          sido=ground.streamer.korea.detectRegion(lat,lon)?.sido;
        }
        snapshot.sky.sido=sido;
      }
      return snapshot;
    }
    frame();
    if (city) residents=await (await import('./city.mjs')).openCity(game,ground,scene,toast);
    function advance(dt=1/60) {
      if(closed || !(dt>0 && dt<=.1)) throw Error('Invalid physics step');
      if (st.mode==='walk') walk.updateWalk(dt);
      else if (rising) {
        if (!(feel.rise(person,st,dt)>0)) suit(false);
      } else if (st.mode==='fly') {
        const input=axes(keys);
        if (autoFly.on && (input[0]||input[1]||input[3])) autoFly.stop();
        const result=flyStep(dt,input,pos.y-heightAt(pos.x,pos.z),autoFly);
        // Also reads the wind for the next step.
        feel.step(dt,st,coll,game.weather.liveData);
        if (result.arrived) suit(false);
        else if (result.land!==null) {
          // A hard landing kneels first, as updateFly in src/main.js.
          const hold=feel.land(st);
          st.coast=result.run>3 && !hold ? {x:st.flyVel.x,z:st.flyVel.z} : null;
          if (hold) {
            rising=true;
            st.flyVel.set(0,0,0);vel.set(0,0,0);
            feel.rise(person,st,0);
          } else suit(false);
        } else feel.pose(person,st,dt);
      }
      temperature();
      fleet.update(dt,keys,vel);
      residents?.advance(dt);
      // Automatic chase alters subsequent on-foot input direction. Advance
      // it on the simulation tick regardless of the native render cadence.
      manual=Math.max(0,manual-dt);
      if (st.mode==='drive' && !manual) {
        // The browser's own chase camera (public/app-ext/drive-view.js) decides where to look and how fast.
        const ground=!fleet.isAircraft,d=(ground?fleet.view.yaw:car.yaw)-st.camYaw;
        st.camYaw+=Math.atan2(Math.sin(d),Math.cos(d))*Math.min(1,dt*(ground?fleet.view.rate:2.5));
        const tilt=ground?Math.min(.1,Math.max(-.08,-(car.pitch||0)*.45)):0;
        st.camPitch+=(.22+tilt-st.camPitch)*Math.min(1,dt*2.2);
      }
      if (![pos.x,pos.y,pos.z,st.yaw,car.fuel??0,car.batt??0,car.speed].every(Number.isFinite))
        throw Error('Non-finite motion');
      chase(dt);
      if (st.mode==='walk') walkSeconds+=dt;
      else { walkCamera=undefined;walkSeconds=0; }
      game.worldFrames++;
      if (life) {
        const previous=life.simClockH;
        const mode=lifeTravel(st,residents?.traffic?.riding,fleet.isAircraft);
        const hour=lifeHour(life,dt,clockH,pos.x,pos.z,mode);
        if (previous-hour>12) midnight+=86400000;
        utcMs=midnight+hour*36e5;
      } else utcMs+=dt*1000;
    }
    async function step(count=1,dt=1/60) {
      if(!Number.isSafeInteger(count)||count<1||count>600) throw Error('Invalid tick count');
      for(let i=0;i<count;i++) {
        advance(dt);
        await ground.load(pos.x,pos.z);
      }
      return frame();
    }
    return {detail:globalThis.__koopDetail,ground,st,keys,vel,drive,park,suit,flyTo,autoFly,look,condition,alerts,step,frame,close,residents};
  } catch(e) { close(); throw e; }
}
