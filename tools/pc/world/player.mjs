import { regionPlan,withScenery } from './scenery.mjs';
import { profile } from './detail.mjs';
import { mindChannel } from './mind-channel.mjs';
import { loadPortrait } from './portrait-slot.mjs';
import { dresser } from './dresser.mjs';
import { facialEdits } from './appearance.mjs';
import { collection } from '../../../public/avatar/collection.js';
import { ACTIVE } from '../life-state.mjs';
// Launch an existing UE development bake with the renderer-free game process.
// Full sessions with shops and menus still use link.mjs.
import { existsSync, mkdtempSync, mkdirSync, rmSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { setTimeout as delay } from 'node:timers/promises';
import { control } from './control.mjs';
import { openPhysics } from './physics.mjs';
import { driverReferences } from './models.mjs';
import { regionQueue } from './link.mjs';
import { walks,startWalk } from './palace-walk.mjs';
import { places } from './visits.mjs';
import { landmarks } from './landmarks.mjs';
import { locate } from './terrain.mjs';
import { launchUnreal,sessionRoot,unrealClient,viewBudget } from './unreal-client.mjs';

// The local inspection renderer consumes the same KWF4 frames and KWI2
// controls as Unreal. Never run a second player, city or save writer.
export function previewClient({godot,editor,client,graphics,base},folder=fileURLToPath(new URL('../../../',import.meta.url))) {
  if (!godot) return;
  if (editor!==undefined || client!==undefined || graphics!==undefined)
    throw Error('Choose --godot or Unreal, graphics presets require Unreal');
  const pack=join(folder,'out/pc-ue/Unreal');
  if (!existsSync(join(pack,'World.json')))
    throw Error('Prepare the shared models first: npm run pc:sync -- --target unreal');
  return session=>spawn(process.env.GODOT || 'godot',[
    '--path',join(folder,'tools/pc/native'),'--script',join(folder,'tools/pc/world/play.gd'),
    '--',pack,session,...(base?['base']:[])],{stdio:'inherit',shell:false});
}

export function origin({place,lat,lon}) {
  if (lat!==undefined || lon!==undefined) {
    if (place || !lat || !lon) throw Error('Select a place or both coordinates');
    const {x,z}=locate(Number(lat),Number(lon));
    return {x,z};
  }
  // The fixed release smoke coordinate is independent of saved games.
  if (!place || place==='campus') return {x:-2213.1,z:9467.5};
  const preset=places.find(p=>p.key===place);
  if (preset) return {x:preset.site.x,z:preset.site.z,street:true};
  // Keep the province aliases. A browser landmark ID goes straight to
  // the existing street spawn, without a second list of coordinates.
  const site=landmarks.find(row=>row.id===place);
  if (!site) {
    const visit=startWalk(place);
    if (visit) return visit;
    throw Error('Unknown place');
  }
  return {x:site.x,z:site.z,street:true,faceLandmark:true};
}

// A disconnected atlas camera and an unsaved drive wear the same preset.
export function travelClothes(utcMs,look) {
  const month=new Date(utcMs+9*36e5).getUTCMonth()+1;
  const {label,...outfit}=collection[Number(look??(month>=5 && month<=9?2:0))];
  return outfit;
}

export async function drive(argv=process.argv.slice(2)) {
  const { values }=parseArgs({ args:argv,options:{
    editor:{type:'string'}, client:{type:'string'}, godot:{type:'boolean'}, radius:{type:'string',default:'1'}, list:{type:'boolean'},base:{type:'boolean'},
    vehicle:{type:'string',default:'sedan_c'}, weather:{type:'string',default:'clear'},
    place:{type:'string'}, lat:{type:'string'}, lon:{type:'string'}, at:{type:'string'},
    model:{type:'string'},profile:{type:'string'},graphics:{type:'string'},english:{type:'boolean'},portrait:{type:'string'},look:{type:'string'},empty:{type:'boolean'},slot:{type:'string'},exchange:{type:'string'}
  }});
  const {radius,vehicle,weather,at}=values;
  const refs=await driverReferences();
  if (values.list) {
    console.log('장소 / Places', ['campus',...places.map(p=>p.key)].join(' '));
    console.log('웹 랜드마크 ID도 사용 가능 / Also accepts browser landmark IDs',landmarks.length);
    console.log('궁궐 앞에서 걷기 / Palace walks',walks.join(' '));
    console.log('차량 / Vehicles',Object.keys(refs).join(' '));
    return;
  }
  if (values.portrait && (values.slot || values.profile==='shared'))
    throw Error('Use --portrait for a temporary PC session or pc:appearance for a slot');
  const sculpt=values.portrait?loadPortrait(values.portrait):undefined;
  const preview=previewClient(values);
  const target=preview ? null : unrealClient(values);
  if (!target && !preview) throw Error('Select a baked --editor, a Development --client or --godot');
  if (preview && (values.portrait || values.look!==undefined))
    throw Error('Use Unreal for a custom outfit or portrait');
  if (!/^\d{1,4}$/.test(radius) || Number(radius)>1000 || !Object.hasOwn(refs,vehicle)) throw Error('Bad radius or vehicle');
  if (at!==undefined && !/(?:Z|[+-]\d\d:\d\d)$/.test(at)) throw Error('Use ISO time with a zone offset');
  let trip,save;
  if (values.exchange!==undefined && values.slot===undefined) throw Error('--exchange requires --slot');
  if (values.slot!==undefined) {
    if ([at,values.place,values.lat,values.lon].some(x=>x!==undefined))
      throw Error('Use a saved position and time or an independent starting location');
    const [{openPlaySlot},{openTrip}]=await Promise.all([import('./exchange.mjs'),import('./trip.mjs')]);
    save=await openPlaySlot(values.slot,values.exchange);
    trip=openTrip(save);
    if (save.exchangeOnOpen) console.log('교환 폴더 / Exchange',save.exchangeOnOpen);
  }
  const spawnAt=trip?.start ?? {...origin(values),utcMs:at===undefined?Date.now():Date.parse(at)};
  const budget=profile(values.profile);
  const view=viewBudget(target,budget);
  if (values.look!==undefined && (save || !/^\d+$/.test(values.look) || !collection[Number(values.look)]))
    throw Error('Use a collection number in a temporary session without --slot');
  const plan=regionPlan(budget);
  console.log('PC 정밀도 / Simulation',budget.name,'지역 작업자 상한 / Region workers',plan.workers);
  const args={...spawnAt,weather,city:!values.empty,quality:budget.name};
  const folder=mkdtempSync(join(sessionRoot(target),'KO-OP-Drive-')), regions=join(folder,'Regions');
  let session,client,queue,channel,fault,lastBuild,done=false;
  function stop() { done=true; }
  function fail(error) { fault=error;stop(); }
  function watch(child) {
    client=child;
    client.once('error',fail);
    client.once('exit',(code,signal)=>{
      if (!done && (signal || code!==0)) fail(Error((preview?'Godot':'UE')+' exit '+(signal || code)));
      stop();
    });
  }
  process.once('SIGINT',stop);
  process.once('SIGTERM',stop);
  try {
    mkdirSync(regions);
    // Let the lightweight preview open and read the same model index
    // while the game loads the initial collision cells and traffic.
    if (preview) watch(preview(folder));
    const nearby=regionQueue(regions,undefined,Number(radius),plan);
    queue=preview ? nearby : withScenery(nearby,folder,view);
    session=await openPhysics(args);
    if (fault) throw fault;
    if (done) return;
    if (!values.empty) session.minds=mindChannel(budget,null,values.model);
    channel=control(session,folder,vehicle);
    if (!preview) {
      if (budget.level>0 && !values.empty) await channel.layers.prepare();
      const outfits=session.outfits=dresser(folder,channel.session,budget.name);
      const outfit=travelClothes(spawnAt.utcMs,values.look);
      const rows=save?.rows;
      outfits.set(args.body?.profile??outfit,sculpt??facialEdits(rows)[rows?.[ACTIVE]??'me']);
      if (!values.empty && ['full','ultra'].includes(budget.name)) {
        try {
          const {nativeCloseups}=await import('./native-nearby.mjs');
          session.nearby=nativeCloseups(globalThis.__game,folder,channel.session,budget.name);
        } catch { console.warn('기본 보행자 유지 / Keeping the source walkers'); }
      }
    }
    const frame=session.frame();
    const centre=frame.tile.join('_');
    lastBuild=queue.update(frame);
    lastBuild.catch(fail);
    console.log('도로 불러오는 중 / Loading streets',centre);
    while (!queue.ready.has(centre) && !done) await delay(50);
    if (fault) throw fault;
    if (done) return;
    await channel.tick(performance.now());
    if (!preview) watch(launchUnreal(target,folder,radius,view));
    console.log(trip?'로컬 기록 이어하기 / Local continuation':'임시 주행 검사 / Local movement lab',vehicle,weather);
    console.log('G 스카이 슈트 / Sky suit, Space 상승 / Ascend, Ctrl 하강 / Descend');
    if (walks.includes(values.place) && !values.base && target?.graphics && values.place.startsWith('seokjojeon-'))
      console.log('현관에서 O 문 열기와 해설 / O at the doorway to open or read');
    console.log('WASD 이동 / Move, F 승하차 / Enter or exit, Space 점프 또는 제동 / Jump or brake');
    while (!done) {
      const start=performance.now();
      const packet=await channel.tick(start);
      if (packet) {
        session.minds?.advance(start);
        if (trip && channel.connected) {
          const payment=await trip.update(packet);
          if (payment) console.log('새 발견 / Discovery',payment);
        }
        const building=queue.update(packet);
        if (building && building!==lastBuild) {
          lastBuild=building;
          building.catch(fail);
        }
      }
      await delay(Math.max(1,1000/120-(performance.now()-start)));
    }
    if (fault) throw fault;
    if (trip) await trip.flush();
    if (save?.finishExchange) console.log('교환 폴더 / Exchange',await save.finishExchange());
  } finally {
    process.removeListener('SIGINT',stop);
    process.removeListener('SIGTERM',stop);
    if (client?.exitCode===null && client.signalCode===null) client.kill();
    await channel?.release();
    await Promise.all([session?.outfits?.close(),session?.minds?.close(),session?.nearby?.close()]);
    session?.close();
    await queue?.stop().catch(()=>{});
    rmSync(folder,{recursive:true,force:true,maxRetries:3});
  }
}
if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) await drive();
