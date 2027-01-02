import { regionPlan,travelDirection,withScenery } from './scenery.mjs';
import { profile,attachDetail } from './detail.mjs';
import { mindChannel } from './mind-channel.mjs';
import { dresser } from './dresser.mjs';
import { enableCloseups,closeups } from './nearby.mjs';
import { facialEdits } from './appearance.mjs';
// Optional second viewport for a local copy of the shipped game. Normal
// browsing and the live site never run this module or the native input path.
import { randomInt } from 'node:crypto';
import { mkdtempSync, mkdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchUnreal,sessionRoot,unrealClient,viewBudget } from './unreal-client.mjs';
import { companion,installCompanion,readyForView } from './companion.mjs';
import { parseArgs } from 'node:util';
import { setTimeout as delay } from 'node:timers/promises';
import { playGame } from './session.mjs';
import { launchLocal } from './checkpoint.mjs';
import { openPlaySlot } from './exchange.mjs';
import { worldFrame } from './frame.mjs';
import { liveRegions, bundle } from './region.mjs';
import { installRooms, readRoom, roomParts } from './rooms.mjs';
import { installStopLetters } from './stop-letters.mjs';
import { installStreet } from './street-source.mjs';
import { installShops,shopBudget } from './shop-layout.mjs';
import { installWindbreaks,seasons } from './windbreak-source.mjs';
import { installStars } from './stars.mjs';
import { installMoon } from './moon.mjs';
import { installRainbow } from './rainbow.mjs';
import { installSkyline } from './windows.mjs';
import { installParked } from './parked.mjs';
import { installScenes } from './scene-source.mjs';
import { installMatch } from './match-source.mjs';
import { installRoster } from './roster-source.mjs';
import { rosterFiles } from './match-roster.mjs';
import { installYards } from './yard-live.mjs';
import { sceneFiles } from './scenes.mjs';
import { installActivities } from './activity-source.mjs';
import { activityFiles } from './activities.mjs';
import { cycleRiders } from './riders.mjs';
import { installTransport } from './transport-source.mjs';
import { transportFiles,liveryBlock } from './transport.mjs';
import { validTile } from './terrain.mjs';
import { frameWriter } from './layers.mjs';
import { inputState, publish, publishFrame, readInput } from './protocol.mjs';
import { meadowFiles } from './meadow.mjs';

// Nearest first. A jump discards any queued work for the old destination.
// Cache completed map tiles only for the lifetime of this private session.
export function regionQueue(folder, build, radius = 1, {workers=1,lead=0}={}) {
  if (!Number.isSafeInteger(radius) || radius < 0 || radius > 1000) throw Error('Invalid region radius');
  if (!Number.isInteger(workers) || workers<1 || workers>4 || !Number.isFinite(lead) || lead<0 || lead>1000)
    throw Error('Invalid region budget');
  const lanes=Array.from({length:radius ? workers : 1},()=>build===undefined ? liveRegions() : {build});
  const direction=travelDirection(),busy=new Set();
  let desired = [], stopped = false, running, centre, priority;
  const ready = new Map();
  function update(frame) {
    if (stopped) return;
    const [tx,tz] = frame.tile, [x,,z] = frame.player.position;
    const bearing=lead ? direction(frame) : undefined;
    const key = tx+'_'+tz, cell = Math.floor(x/125)+','+Math.floor(z/125)+','+bearing;
    // No sort per rendered frame. Only reprioritise a pending queue when
    // approaching a different edge of the current tile.
    if (centre === key && (!running || cell === priority)) return running;
    centre = key;
    priority = cell;
    desired = [];
    const east=x+(bearing===undefined ? 0 : lead*Math.cos(bearing));
    const south=z+(bearing===undefined ? 0 : lead*Math.sin(bearing));
    for (let i = -radius; i <= radius; ++i) for (let j = -radius; j <= radius; ++j) {
      const a = tx+i, b = tz+j, id = a+'_'+b;
      if (!validTile(a,b)) continue;
      const d = Math.hypot(500+i*1000-east,500+j*1000-south);
      desired.push({ a,b,id,d: i || j ? d : -1,utc:frame.sky?.utcMs });
    }
    desired.sort((a,b) => a.d-b.d);
    for (const { id } of desired) if (ready.has(id)) ready.set(id,Date.now());
    if (!running) running = drain().finally(() => { running = null; });
    return running;
  }
  async function drain() {
    const active=new Map();
    let fault;
    // Re-read desired after every completion. A jump drops pending work
    // and assigns the new centre to the first available worker.
    for (;;) {
      for (const lane of lanes) {
        if (stopped || fault) break;
        if (active.has(lane)) continue;
        const next=desired.find(e=>!ready.has(e.id) && !busy.has(e.id));
        if (!next) break;
        busy.add(next.id);
        active.set(lane,generate(lane,next).catch(e=>{fault??=e;}).finally(()=>{
          active.delete(lane);
          busy.delete(next.id);
        }));
      }
      if (!active.size) break;
      await Promise.race(active.values());
    }
    if (fault) throw fault;
  }
  async function generate(lane,{a,b,id,utc}) {
    await lane.build(a,b,folder,utc);
    ready.set(id,Date.now());
    // Drop only exact files created in this session. A return visit
    // regenerates them from the same source, with no movement boundary.
    const budget = Math.max(18, 2*desired.length);
    if (ready.size > budget) {
      const oldest = [...ready].filter(([k]) => !desired.some(e => e.id === k)).sort((x,y) => x[1]-y[1])[0];
      if (oldest) {
        for (const ext of ['.json','.kwr','.ksg']) rmSync(join(folder, oldest[0]+ext), { force: true });
        ready.delete(oldest[0]);
      }
    }
  }
  return { update, ready, async stop() {
    stopped=true;
    try { await running; } finally { await Promise.all(lanes.map(lane=>lane.stop?.())); }
  } };
}

// Look up the current resident inside the game window. Only the render
// archetype and height ratio leave this process, even after a switch.
export async function installBody() {
  const base=document.baseURI;
  const [look,pack]=await Promise.all([
    import(new URL('npc/core.js',base).href),
    fetch(new URL('models/citizens/manifest.json',base)).then(r=>r.json())
  ]);
  const heights=Object.fromEntries(pack.archetypes.map(a=>[a.id,a.heightM]));
  const g=window.__game;
  // The frame carries only a local sequence. A separate read can fetch the
  // look and its owner if both still belong to the same game frame.
  let current,owner,generation,revision=0;
  function version() {
    const who=g.npc?.life?.n?.uuid??'me',avatar=g.avatar;
    const worn=avatar && avatar.ready!==false ? avatar.wornGeneration??-1 : 0;
    if (who!==owner || current!==avatar || generation!==worn) {
      current=avatar;owner=who;generation=worn;revision++;
    }
    return revision;
  }
  // The player's realistic body, as public/people/player.js dresses it: a
  // citizen keeps the clothes seen in the street until the player changes
  // them. Without these modules the saved wardrobe decides (dress-worker.mjs).
  let people=null,wearer,first;
  try {
    const [{lookFrom},{air}]=await Promise.all(['wardrobe','stage'].map(n=>import(new URL('people/'+n+'.js',base).href)));
    people={lookFrom,air};
  } catch { console.warn('Realistic people unavailable'); }
  function person(profile) {
    if (!people || !profile) return;
    const n=g.npc?.life?.n,key=JSON.stringify(profile),who=n ? n.streetId||n.uuid : '';
    if (who!==wearer) { wearer=who;first=key; }
    if (!n) return people.lookFrom(profile,{});
    const a=g.npc.crowd?.find?.(x=>x.npc?.uuid===who),arch=a?.arch||look.pickCitizenArchetype(n);
    return people.lookFrom(profile,{id:who,age:+n.age||undefined,
      ...(key===first && {...people.air(),job:arch?.split('-')[1]})});
  }
  g.residentBody={look,heights,version,read(stamp) {
    if (stamp!==version()) return null;
    const profile=generation?current.profile:null;
    return {owner,base:profile,look:person(profile),legacy:generation===-1};
  }};
}

// Let the PC spend its own CPU and memory budget. A change in graphics
// alone must still leave navigation, population and decisions unchanged.
export function linkBudgets(target,quality,threads,memory) {
  const simulation=profile(quality,threads,memory);
  const art=target?.graphics==='cinematic' && simulation.level ? profile('ultra') : simulation;
  return {simulation,art,view:target && viewBudget(target,art)};
}

// Run in the local game window. Recheck both the input target and
// the active hall after the trip across the process boundary.
export function pressHall() {
  const g=globalThis.__game;
  if (!g || g.st?.mode!=='walk' || g.modalOpen || g.ui?.isOpen || g.map?.bigOpen ||
      document.activeElement?.matches('input,textarea,select,[contenteditable]') ||
      document.body.classList.contains('ui-modal')) return;
  const panel=document.getElementById('royal-hall');
  const visit=panel?.hallVisit;
  if (panel?.hidden || visit?.id!=='seokjojeon' || !(visit.inside || visit.button)) return;
  const button=panel.querySelector('button');
  if (button && !button.hidden) button.click();
}

export function connect(page, folder, queue, budget, records,model,art=budget,paired=false) {
  const session = randomInt(1,0xffffffff);
  const changeView=paired && companion(page,folder,session);
  const layers=frameWriter(folder,session,undefined,['full','ultra'].includes(art?.name));
  const meadow=meadowFiles(folder,page);
  let rides,requestedTransport=false,activity,requestedActivities=false,wardrobe,riders;
  let scenes,roster,requestedScenes=false,requestedStreet=false,requestedYards=false,requestedShops=false,encodeStreet,encodeRow;
  let requestedWindbreaks=false;
  const minds=mindChannel(budget,page,model);
  const outfits=art && dresser(folder,session,art.name);
  let residents,tried=false;
  const edits=facialEdits(records);
  let inspectAt=0,inspected=-1,published=0;
  const input = join(folder, 'Keys.kwi'), output = join(folder, 'Latest.kwf');
  const receive = inputState(session, async (code,down) => {
    // Dispatch only to the game's event target. Never control the OS or
    // browser shortcuts, type into forms, or inject commands into other sites.
    await page.evaluate(([code,down]) => {
      const g = window.__game;
      if (!g || down && (g.modalOpen || g.ui?.isOpen || g.map?.bigOpen ||
          document.activeElement?.matches('input,textarea,select,[contenteditable]') ||
          document.body.classList.contains('ui-modal'))) return;
      window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code,
        key: code.startsWith('Key') ? code.slice(3).toLowerCase() : code.replace('Left',''),
        shiftKey: g.keys.has('ShiftLeft'), ctrlKey: g.keys.has('ControlLeft'), cancelable: true }));
    }, [code,down]);
  }, async (dx,dy) => {
    await page.evaluate(([x,y]) => {
      const g=window.__game,canvas=g?.renderer.domElement;
      if (!canvas || g.modalOpen || g.ui?.isOpen || g.map?.bigOpen || document.pointerLockElement ||
          document.activeElement?.matches('input,textarea,select,[contenteditable]') ||
          document.body.classList.contains('ui-modal')) return;
      // Exercise the same camera drag, sensitivity and invert-Y settings.
      canvas.dispatchEvent(new MouseEvent('mousedown',{ buttons: 1 }));
      window.dispatchEvent(new MouseEvent('mousemove',{ buttons: 1, clientX: x, clientY: y }));
      window.dispatchEvent(new MouseEvent('mouseup'));
    }, [dx,dy]);
  },undefined,{
    enabled:()=>layers.passage,
    apply(ready,press) {
      if (ready && press) return page.evaluate(pressHall);
    }
  });
  let requestedRainbow=false,requestedMoon=false,requestedStars=false;
  let serial = 0, past = -1, fault, pending, indoor = 0, installed = false, requestedSkyline = false;
  async function tick(force = false) {
    if (fault) throw fault;
    const bytes=readInput(input);
    if (installed && layers.stars && !requestedStars) {
      requestedStars=true;
      await page.evaluate(installStars).catch(error=>
        console.warn('밤하늘 별 생략 / Skipping stars',error.message));
    }
    if (installed && layers.moon && !requestedMoon) {
      requestedMoon=true;
      await page.evaluate(installMoon).catch(error=>
        console.warn('달 표면 생략 / Skipping lunar surface',error.message));
    }
    if (installed && layers.rainbow && !requestedRainbow) {
      requestedRainbow=true;
      await page.evaluate(installRainbow).catch(error=>
        console.warn('무지개 생략 / Skipping rainbow',error.message));
    }
    if (installed && layers.skyline && !requestedSkyline) {
      requestedSkyline=true;
      await page.evaluate(installSkyline,layers.tower).catch(error=>
        console.warn('옥상 조명 생략 / Skipping skyline lights',error.message));
    }
    if (installed && layers.shops && !requestedShops) {
      requestedShops=true;
      await page.evaluate(installShops,shopBudget).catch(error=>
        console.warn('상점 배치 생략 / Skipping shop fixtures',error.message));
    }
    if (installed && layers.windbreaks && !requestedWindbreaks) {
      requestedWindbreaks=true;
      await page.evaluate(installWindbreaks,seasons).catch(error=>
        console.warn('방풍림 생략 / Skipping windbreaks',error.message));
    }
    if (installed && layers.street && !requestedStreet) {
      requestedStreet=true;
      try {
        const { streetBlock,onsongBlock,GLYPH_CELL }=await import('./street.mjs');
        if (await page.evaluate(installStreet,{row:layers.onsong,sites:layers.seasons})) {
          encodeRow=onsongBlock;
          encodeStreet=streetBlock;
          if (layers.scene) await page.evaluate(installStopLetters,GLYPH_CELL);
        }
      } catch (error) {
        console.warn('정류장 실시간 배치 생략 / Skipping street layout',error.message);
      }
    }
    if (installed && layers.scene && !requestedScenes) {
      requestedScenes=true;
      if (await page.evaluate(installScenes,layers.hall).catch(()=>false)) scenes=sceneFiles(folder,page);
      if (scenes && layers.match) {
        const found=await page.evaluate(installMatch,{supporters:layers.supporters,badges:layers.badges}).catch(()=>false);
        if (found && layers.roster && await page.evaluate(installRoster,layers.fineRoster).catch(()=>false))
          roster=rosterFiles(folder);
      }
    }
    if (installed && layers.yards && !requestedYards) {
      requestedYards=true;
      await page.evaluate(installYards);
    }
    let frame = await page.evaluate(worldFrame);
    if (frame?.sky?.stars && layers.stars)
      layers.stars.request(frame.sky.stars,id=>page.evaluate(key=>globalThis.__koopStarTable?.(key),id));
    if (changeView) await changeView(frame);
    if (frame?.fixtures) {
      try {
        if (encodeStreet) frame.street=encodeStreet(frame.fixtures.rows??frame.fixtures);
        if (layers.seasons) frame.seasons=frame.fixtures.seasons;
        if (layers.onsong && encodeRow && frame.fixtures.heads) frame.onsong=encodeRow(frame.fixtures);
      }
      catch (error) {
        console.warn('정류장 실시간 배치 중지 / Street layout disabled',error.message);
        encodeStreet=null;
        await page.evaluate(()=>{delete globalThis.__koopStreet;delete globalThis.__koopStopLetters;}).catch(()=>{});
      }
      delete frame.fixtures;
    }
    if (scenes && frame) {
      try {
        if (frame.secondary?.hall) {
          scenes.frame(undefined,frame.match);
          frame.hall=frame.secondary.hall;
        } else if (frame.street && frame.boards) frame.labels=scenes.frame(frame.boards,frame.match);
        else frame.scene=scenes.frame(frame.secondary,frame.match);
      }
      catch (error) {
        console.warn('장면 연결 중지 / Secondary scene disabled',error.message);
        await scenes.close();
        scenes=null;
      }
      delete frame.secondary;
      delete frame.boards;
    }
    if (roster && frame) {
      try {
        frame.roster=roster.sample(frame.match);
        frame.fineRoster=roster.precision;
      }
      catch (error) {
        console.warn('선수 연결 중지 / Roster disabled',error.message);
        await roster.close().catch(()=>{});
        roster=null;
        await page.evaluate(()=>{delete globalThis.__koopRoster;}).catch(()=>{});
      }
      if (frame.match) delete frame.match.cast;
    }
    if (activity && frame) {
      try {
        riders?.ask(frame.activity?.asked);
        frame.activities=activity(frame.player.inside?undefined:frame.activity);
        riders?.sweep();
      }
      catch (error) {
        console.warn('거리 인물 연결 중지 / Activity layer disabled',error.message);
        activity=null;
        await page.evaluate(()=>{delete globalThis.__koopActivities;globalThis.__koopRiders?.clear();}).catch(()=>{});
      }
      delete frame.activity;
    }
    if (installed && !requestedActivities && layers.activities) {
      requestedActivities=true;
      let settings=art?.name;
      if (settings==='full' || settings==='ultra') try {
        const { skatingWardrobe }=await import('./skate-wardrobe.mjs');
        const { courseSettings }=await import('./skate-bindings.mjs');
        settings=courseSettings(art.name);
        wardrobe=skatingWardrobe(folder,art.name);
      } catch (error) {
        console.warn('경기장 기본 의상 사용 / Original skate fittings',error.message);
      }
      if (layers.seasons && encodeStreet) try {
        const { practiceLayout }=await import('./practice-kart.mjs');
        settings={...(typeof settings==='string'?{level:settings}:settings),practice:practiceLayout()};
      } catch (error) {
        console.warn('온성 연습 차량 생략 / Skipping practice kart',error.message);
      }
      if (await page.evaluate(installActivities,settings).catch(()=>false)) {
        riders=cycleRiders(folder,(key,model)=>
          page.evaluate(([key,model])=>globalThis.__koopRiderReady?.(key,model),[key,model]).catch(()=>{}));
        activity=activityFiles(folder,wardrobe,riders);
      }
    }
    if (rides && frame && !frame.player.inside && !frame.scene && !frame.hall) {
      try {
        frame.transport=rides(frame.rides);
        if (layers.paint) frame.paint=liveryBlock(frame.rides);
      }
      catch (error) {
        console.warn('교통 모델 연결 중지 / Transport layer disabled',error.message);
        rides=null;
        await page.evaluate(()=>{delete globalThis.__koopTransport;}).catch(()=>{});
      }
      delete frame.rides;
    }
    if (installed && !requestedTransport && layers.transport) {
      requestedTransport=true;
      if (await page.evaluate(installTransport,art?.name).catch(()=>false)) rides=transportFiles(folder);
    }
    if (frame && !installed) {
      await page.evaluate(installParked);
      await page.evaluate(installRooms);
      await page.evaluate(installBody);
      frame = await page.evaluate(worldFrame);
      installed = true;
    }
    if (installed && !tried && layers.canFit) {
      tried=true;
      const setup=closeups(folder,session,art?.name,undefined,layers.stance?'stance':layers.social);
      if (setup && await page.evaluate(enableCloseups,{stance:layers.stance,bags:layers.bags,screen:layers.screen}).catch(()=>false)) residents=setup;
    }
    const nearby=frame && residents && await residents.advance(frame,performance.now(),
      token=>page.evaluate(t=>window.__game.residentBody.street.read(t),token),!outfits.busy,layers);
    const entering = !!frame?.player.inside;
    // A body or wardrobe change can finish while the world clock is paused.
    const walking=outfits && frame?.player.mode==='walk';
    const changed=walking && frame.wardrobe!==inspected;
    const finished=walking && published!==outfits.ready;
    const newSample = force || frame && (changed || finished || nearby || frame.frame !== past || entering !== !!indoor);
    let ready = !!frame;
    if (newSample && entering) {
      const data = await page.evaluate(readRoom,[...frame.tile,indoor,layers.partitions,layers.servings]);
      if (data) {
        if (data.mesh) {
          const bytes = bundle(...frame.tile,await roomParts(data));
          publish(join(folder,'Room_'+data.room.serial+'.kwr'),bytes);
          // Keep one prior generation for a slower reader. The session
          // directory is private and is discarded at disconnect.
          if (data.room.serial > 2)
            rmSync(join(folder,'Room_'+(data.room.serial-2)+'.kwr'),{ force:true });
        }
        if (data.trays) {
          const stamp = data.room.serving;
          if (!Number.isInteger(stamp) || stamp<1 || stamp>0xffffffff) throw Error('Invalid tray revision');
          const bytes = bundle(...frame.tile,await roomParts(data.trays,true));
          publish(join(folder,'Trays_'+stamp+'.kwr'),bytes);
          if (stamp>2) rmSync(join(folder,'Trays_'+(stamp-2)+'.kwr'),{force:true});
        }
        indoor = data.room.serial;
        frame.room = data.room;
        frame.actors = [];
      } else ready = false;
    } else if (!entering) indoor = 0;
    // Release movement even when a modal has paused the simulation. The
    // primary client owns home and shop interactions and modal decisions.
    await receive(bytes, performance.now(), ready && !frame.controlsBlocked && (!entering || !!indoor));
    if (!ready || !newSample) return null;
    minds?.advance();
    past = frame.frame;
    if (outfits && frame.player.mode==='walk') {
      if (changed || force || performance.now()>=inspectAt) {
        const fitted=await page.evaluate(stamp=>window.__game.residentBody.read(stamp),frame.wardrobe);
        inspected=fitted?frame.wardrobe:-1;
        // Earlier packs cannot notify us when the same person gets dressed.
        inspectAt=fitted?.legacy?performance.now()+250:Infinity;
        outfits.follow(fitted?.base??null,fitted?.base?edits[fitted.owner]:undefined,fitted?.look);
      }
      outfits.apply(frame);
      published=frame.player.outfit??0;
    } else inspectAt=0;
    if (layers.meadow) frame.meadow=await meadow.frame(frame);
    await publishFrame(output, layers.write(frame,++serial,residents?.motion));
    const work = !frame.player.inside && queue.update(frame);
    if (work && work !== pending) {
      pending = work;
      work.catch(e => { fault = e; });
    }
    return frame;
  }
  return { tick, session, layers, outfits, minds, get residents(){return residents;}, release: async () => {
    meadow.dispose();
    try { await receive(null,Infinity); }
    finally { await Promise.all([layers.close(),outfits?.close(),minds?.close(),residents?.close(),wardrobe?.close(),riders?.close(),scenes?.close(),roster?.close()]); }
  }};
}

export async function run(args=process.argv.slice(2)) {
  const { values: { pack, built, editor, client, radius, web, slot, exchange, profile:quality, graphics, base, model, paired, english } } = parseArgs({ args,options: { pack: { type:'string' },
    paired:{type:'boolean'},english:{type:'boolean'},
    model:{type:'string'},base:{type:'boolean'},
    profile:{ type:'string' },graphics:{type:'string'},web:{type:'boolean'},built:{type:'boolean'},slot:{type:'string'},exchange:{type:'string'},
    client:{type:'string'},
    editor: { type:'string' }, radius: { type:'string', default:'1' } } });
  if (web && (quality!==undefined || model!==undefined || graphics!==undefined)) throw Error('The browser uses its original settings');
  const target=unrealClient({editor,client,web,graphics,base,english});
  if (paired) {
    if (!target || pack!==undefined || built) throw Error('Use --paired with the local game and Unreal');
    target.args.push('-KoopCompanion');
  }
  const {simulation:budget,art,view}=linkBudgets(target,web?'shared':quality);
  if (pack!==undefined && slot!==undefined) throw Error('Slots require the local build');
  if (!/^\d{1,4}$/.test(radius) || +radius > 1000) throw Error('Use a radius in kilometres within the atlas');
  const root=sessionRoot(target);
  const save=await openPlaySlot(slot,exchange);
  if (save?.exchangeOnOpen) console.log('교환 폴더 / Exchange',save.exchangeOnOpen);
  const { url,close } = await playGame({pack,built});
  const folder = mkdtempSync(join(root, 'KO-OP-'));
  const regions = join(folder,'Regions');
  mkdirSync(regions);
  let browser, native, stream, done = false, fault,session;
  const plan=regionPlan(budget);
  const queue = withScenery(regionQueue(regions,undefined,Number(radius),plan),folder,view);
  function stop() { done = true; }
  process.once('SIGINT',stop);
  process.once('SIGTERM',stop);
  try {
    const { chromium } = await import('playwright');
    browser = await chromium.launch({ headless: false, executablePath: process.env.CHROME_PATH || undefined,
      args: ['--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows'] });
    session=await launchLocal(browser,url,save);
    const {page}=session;
    if (paired) await page.addInitScript(installCompanion,new URL(url).origin);
    if (!web) {
      await attachDetail(page,url,budget);
      console.log('PC 정밀도 / Simulation',budget.name,'지역 작업자 상한 / Region workers',plan.workers);
      if (target) console.log('언리얼 화면 / Unreal presentation',graphics??art.name);
    }
    page.once('close',stop);
    const startUrl=new URL(session.start);
    await page.goto(startUrl.href, { waitUntil:'domcontentloaded' });
    if (save) console.log('로컬 인물 저장 / Local life slot',slot);
    if (!web) console.log('로컬 임시 세션 / Local temporary session', folder);
    console.log('게임을 시작하세요. / Start the game in the local window.');
    if (!web) stream = connect(page,folder,queue,budget,save?.rows,model,art,paired);
    if (target && art.level>0) await stream.layers.prepare();
    function play() {
      native = launchUnreal(target,folder,radius,view);
      native.once('error',e => { fault = e; stop(); });
      native.once('exit',(code,signal) => {
        if (!done && (signal || code!==0)) fault = Error('Unreal exited ' + (signal||code));
        stop();
      });
    }
    if (target && !paired) play();
    if (paired) console.log('게임 시작 후 언리얼이 열립니다. F8로 화면 전환 / Start the game, then use F8 to switch views.');
    while (!done) {
      const start = performance.now();
      if (!page.url().startsWith(url)) throw Error('Leaving the local game closes the link');
      const frame=await stream?.tick();
      if (paired && !native && !done && readyForView(frame,queue.ready)) play();
      await delay(web?250:Math.max(1, 1000/60 - (performance.now()-start)));
    }
    if (fault) throw fault;
  } catch (e) {
    if (!done || fault) throw e;
  } finally {
    if (native?.exitCode === null) native.kill();
    await stream?.release().catch(() => {});
    let saveError;
    try {
      await session?.finish();
      if (session && !fault && save?.finishExchange)
        console.log('교환 폴더 / Exchange',await save.finishExchange());
    }
    catch (error) { saveError=error; }
    await browser?.close().catch(() => {});
    await close();
    await queue.stop().catch(() => {});
    rmSync(folder, { recursive: true, force: true, maxRetries: 3 });
    if (saveError) throw saveError;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await run();
