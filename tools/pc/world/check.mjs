// Run the packaged client, including its own loader, worker and chunk decoders.
// A disposable browser origin keeps these checks away from player records.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright';
import { worldFrame } from './frame.mjs';
import { faceBlock } from './faces.mjs';
import { windowBlock } from './windows.mjs';
import { encodeFrame, publish } from './protocol.mjs';
import { connect } from './link.mjs';
import { checkServices,checkResidents } from './check-services.mjs';
import { indoorVisit } from './indoor.mjs';
import { openGame, localOnly } from './session.mjs';
import { replayAll, compareShifts } from './replay.mjs';
import { collection } from '../../../public/avatar/collection.js';
import { SCULPT } from './appearance.mjs';
import { observe,report } from '../coverage.mjs';
import { traceSession } from '../source-trace.mjs';
import { profile,attachDetail } from './detail.mjs';
import { mindChannel } from './mind-channel.mjs';

const { values: { pack, capture, source,trace,profile:quality } } = parseArgs({ options: {
  trace: { type:'boolean' },
  pack: { type: 'string' }, capture: { type: 'string' }, source: { type: 'boolean' },profile:{type:'string'}
} });
const budget=profile(quality??'shared');
if (trace && !source) throw Error('Use --trace with --source');
if (source && pack) throw Error('Choose the current source or a game pack');
const { url, close } = source ? await (await import('./source.mjs')).openSource() : await openGame(pack);
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined,
    args: ['--use-gl=angle', '--use-angle=swiftshader-webgl', '--enable-unsafe-swiftshader'] });
  replayAll();
  await compareShifts(browser, url);
  const page = await browser.newPage({ viewport: capture ? { width: 1440, height: 900 } : { width: 960, height: 600 },
    timezoneId: 'Asia/Seoul', locale: 'ko-KR', reducedMotion: 'reduce' });
  const loaded=source?observe(page,url):null;
  const probe=trace?await traceSession(page,url):null;
  page.setDefaultTimeout(120000);
  const errors = [], external = [], missed = new Set();
  page.on('pageerror', e => { console.warn('page error', e.message); errors.push(e.message); });
  page.on('console', m => {
    if (m.type() === 'error' && !m.text().includes('Content Security Policy')) console.warn(m.text().slice(0, 140));
  });
  page.on('response', response => {
    if (response.status() >= 400) missed.add(new URL(response.url()).pathname);
  });
  await localOnly(page, url, external);
  if (budget.level) await attachDetail(page,url,budget);
  await page.addInitScript(() => {
    localStorage.setItem('seoulworld.ui.v1',JSON.stringify({ guide:1 }));
  });
  await page.goto(url + '?lang=ko', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__game && document.querySelector('#start').style.display === 'block');
  await page.evaluate(() => {
    window.__game.env.setQuality('low');
    window.__game.renderer.setPixelRatio(0.25);
  });
  await page.click('#start');
  await page.waitForFunction(() => window.__game.worldFrames > 1 && getComputedStyle(document.querySelector('#loading')).display === 'none');
  if (await page.locator('#uc-skip').isVisible()) await page.click('#uc-skip');
  // After actual rendered world frames, exercise the public fixed-step
  // simulation hook. All inputs go through the browser's keyboard handler.
  await page.evaluate(() => { window.__loopHook = () => {}; });
  await probe?.end('startup');
  const state = () => page.evaluate(() => {
    const g = window.__game, p = g.st.mode === 'drive' ? g.st.car.pos : g.st.pos;
    return { mode: g.st.mode, x: p.x, z: p.z, h: p.y, frames: g.worldFrames };
  });
  const forward = async mode => {
    const before = await state();
    assert.equal(before.mode, mode);
    await page.keyboard.down('w');
    try {
      await page.evaluate(() => {
        const g = window.__game;
        if (!g.keys.has('KeyW')) throw Error('game did not receive W');
        g.tick(12, 1/60);
      });
    } finally {
      await page.keyboard.up('w');
    }
    const after = await state();
    assert.ok([after.x, after.z, after.h].every(Number.isFinite));
    assert.ok(Math.hypot(before.x-after.x, before.z-after.z) > 0, 'no motion in ' + mode);
    const frame = await page.evaluate(worldFrame);
    assert.equal(frame.player.mode, mode);
    assert.equal(frame.player.position[0]+1000*frame.tile[0], after.x);
    assert.equal(frame.player.position[2]+1000*frame.tile[1], after.z);
    if (mode === 'drive') {
      assert.ok(frame.player.rig && Math.abs(frame.player.rig.spin) > .0001,'sample the driven wheels');
      const packet = encodeFrame(frame,1,2);
      assert.equal(packet.readUInt32LE(204),1);
      if (capture) {
        mkdirSync(capture,{ recursive:true });
        writeFileSync(join(capture,'Drive.kwf'),packet);
      }
      console.log('Driven wheels',frame.player.rig);
    }
    console.log('Input', mode, after.x, after.z, after.h, frame.player.vehicle);
  };
  console.log('Started', await state());
  // Send the same restricted records as the native controller. Never read
  // or write a real player's saves, keyboard, desktop or personal browser.
  const temp = mkdtempSync(join(tmpdir(),'KO-OP-test-'));
  const seen = [];
  const stream = connect(page,temp,{ update: f => { seen.push(f.tile); } },{name:'full'},
    {[SCULPT]:JSON.stringify({me:{jaw:.2,tilt:-.1}})});
  try {
    const prev = await stream.tick();
    assert.deepEqual(seen,[prev.tile]);
    const packet = readFileSync(join(temp,'Latest.kwf'));
    assert.deepEqual(packet,encodeFrame(prev,stream.session,1));
    const record = Buffer.alloc(24);
    record.write('KWI2');
    record.writeUInt32LE(stream.session,4);
    const send = async (seq,mask,dx) => {
      record.writeUInt32LE(seq,8);
      record.writeUInt32LE(mask,12);
      record.writeInt32LE(dx,16);
      publish(join(temp,'Keys.kwi'),record);
      await stream.tick();
      return page.evaluate(() => {
        const g = window.__game;
        return [g.keys.has('KeyW'),g.st.camYaw];
      });
    };
    const initial = await page.evaluate(() => window.__game.st.camYaw);
    const [down,yaw] = await send(1,1,40);
    assert.ok(down && yaw < initial);
    await page.evaluate(() => window.__game.tick(5,1/60));
    const moved = await state();
    assert.notEqual(prev.player.position[0] + prev.tile[0]*1000,moved.x);
    const [up] = await send(2,0,0);
    assert.ok(!up);
    await page.evaluate(() => {
      const input = document.body.appendChild(document.createElement('input'));
      input.id = 'local-link-focus';
      input.focus();
    });
    const [guard,angle] = await send(3,1,40);
    assert.ok(!guard && Math.abs(initial-angle) < .00001);
    await page.evaluate(() => document.querySelector('#local-link-focus').remove());
    await send(4,0,40);
    assert.ok((await send(5,1,40))[0]);
    // The menu owns the delayed body class. Open it for real and check
    // that the link releases a held key, even with a repeated input packet.
    await page.evaluate(async()=>{
      const ui=await window.__game.ensureUi();
      window.__releasedW=false;
      window.addEventListener('keyup',function release(e) {
        if (e.code==='KeyW') {
          window.__releasedW=true;
          window.removeEventListener('keyup',release,true);
        }
      },true);
      ui.open();
    });
    assert.ok((await page.evaluate(worldFrame)).controlsBlocked);
    assert.ok(!(await send(5,1,40))[0], 'modal should release an already held key');
    assert.ok(await page.evaluate(()=>window.__releasedW),'link should emit keyup even if the menu cleared the keys');
    await page.evaluate(()=>{delete window.__releasedW; window.__game.ui.close();});
    await page.waitForFunction(()=>!document.body.classList.contains('ui-modal'));
    let previous=0,stamp;
    for (const {label,...look} of collection.slice(0,2)) {
      const base=await page.evaluate(async profile=>{
        const avatar=await window.__game.ensureAvatar();
        if (!await avatar.apply(profile,false)) throw Error('Cannot wear outfit');
        return window.__game.avatar?.profile;
      },look);
      assert.equal(base?.top,look.top);
      assert.equal(base?.hair,look.hair);
      // Neither an in-game step nor a forced poll should be needed when a
      // wardrobe change or its PC geometry finishes in a paused menu.
      const changing=await stream.tick(!source);
      assert.ok(changing && !changing.player.outfit,'previous look remained visible');
      if (source && stamp!==undefined) {
        assert.notEqual(changing.wardrobe,stamp);
        assert.ok(await page.evaluate(old=>window.__game.residentBody.read(old)===null,stamp));
      }
      stamp=changing.wardrobe;
      await stream.outfits.idle();
      const current=await stream.tick(!source);
      assert.equal(current.frame,changing.frame);
      const outfit=readFileSync(join(temp,'Outfit.kwo'));
      assert.ok(stream.outfits.summary?.face);
      assert.equal(current.player.outfit,stream.outfits.ready);
      assert.ok(current.player.outfit>previous);
      previous=current.player.outfit;
      assert.equal(outfit.readUInt32LE(4),stream.session);
      assert.equal(outfit.readUInt32LE(8),previous);
      assert.equal(readFileSync(join(temp,'Latest.kwf')).readUInt32LE(216),previous);
      console.log('Fitted from live wardrobe',look.top,stream.outfits.summary);
    }
    assert.ok((await send(6,1,40))[0]);
    await stream.release();
    assert.ok(!await page.evaluate(() => window.__game.keys.has('KeyW')));
    console.log('Local second view, camera, movement, typing guard and key release passed');
  } finally {
    await stream.release().catch(() => {});
    rmSync(temp,{ recursive: true, force: true });
  }
  await probe?.end('appearance');
  await forward('walk');
  await probe?.end('walk');
  await page.evaluate(async () => {
    const g = window.__game;
    await g.ensureFleet();
    g.toggleCar(true);
  });
  await forward('drive');
  await page.evaluate(() => {
    const g = window.__game;
    g.keys.add('KeyA');
    g.keys.add('Space');
    try { g.tick(8,1/60); }
    finally { g.keys.delete('KeyA'); g.keys.delete('Space'); }
  });
  const turn = await page.evaluate(worldFrame);
  assert.ok(Math.abs(turn.player.rig.steer) > .02);
  assert.equal(turn.player.rig.brake,1);
  if (capture) writeFileSync(join(capture,'Steer.kwf'),encodeFrame(turn,1,3));
  console.log('Turning with brake',turn.player.rig);
  await probe?.end('drive');
  await page.evaluate(() => window.__game.setMode('fly'));
  await forward('fly');
  await page.evaluate(() => window.__game.setMode('walk'));
  await probe?.end('flight');
  console.log('Loading city systems');
  const systems = await page.evaluate(async () => {
    const g = window.__game;
    await Promise.all([g.ensureTraffic(), g.ensureWeather(), g.ensureSubway(), g.ensureQuests(), g.ensureNpc(), g.economy(), g.ensureInteract()]);
    const economy = await g.econ.korea();
    const previous = g.weather.mode;
    g.weather.setWeather('rain', true, true);
    const rain = g.weather.mode === 'rain' && g.weather.wet > 0;
    g.weather.setWeather(previous, true, true);
    return { stations: g.subway.stations.length, traffic: g.traffic.agents.length, rain,
      quests: typeof g.quests.startJob, doors: typeof g.interact.use, people: typeof g.npc.resolveCitizen,
      regions: economy.B.gus.length, week: economy.now().week };
  });
  console.log('Systems', systems);
  if (budget.level) {
    const minds=mindChannel(budget,page);
    try {
      for(let i=0;i<16;i++) {
        await page.evaluate(()=>globalThis.__game.tick(10,1/60));
        minds.advance(2000*i);
        await minds.settled();
        if (minds.stats?.thoughts) break;
        await page.waitForTimeout(100);
      }
      const seen=await page.evaluate(()=>{
        const layer=globalThis.__koopDetail,sim=globalThis.__seoulsim;
        const onBoard=[...layer.minds].filter(([id,m])=>sim?.minds?.get(id)===m);
        return {shown:layer.minds.size,shared:onBoard.length,
          en:onBoard.every(([id,m])=>layer.recall(id,'What are you thinking?',true)===m.en),
          ko:onBoard.every(([id,m])=>layer.recall(id,'무슨 생각 해요?',false)?.includes(m.line))};
      });
      console.log('PC resident memory',budget.name,seen,minds.stats);
      assert.ok(seen.shown && seen.shared && seen.en && seen.ko);
    } finally {await minds.close();}
  }
  assert.ok(systems.stations && systems.traffic && systems.rain && systems.regions === 17 && Number.isFinite(systems.week));
  for (const name of ['quests','doors','people']) assert.equal(systems[name], 'function');
  await probe?.end('citizens');
  const roomDir = mkdtempSync(join(tmpdir(),'KO-OP-interior-'));
  const local = connect(page,roomDir,{ update:() => {} });
  let interior, first;
  if (capture) mkdirSync(capture,{ recursive:true });
  try {
    await page.exposeFunction('__koopCheckRoom',async id => {
      assert.ok(['Home','Lights','Shop'].includes(id));
      const f = await local.tick(true);
      assert.ok(f?.player.inside && f.room && f.actors.length === 0);
      const mesh = readFileSync(join(roomDir,'Room_'+f.room.serial+'.kwr'));
      assert.equal(mesh.toString('latin1',0,4),'KWR1');
      assert.equal(mesh.readUInt32LE(16),7);
      assert.equal(mesh.length,mesh.readUInt32LE(20)+24);
      if (id === 'Home') first = f.room;
      if (id === 'Lights') {
        assert.equal(first.serial,f.room.serial);
        assert.notEqual(first.ambient,f.room.ambient);
      }
      if (id === 'Shop') assert.notEqual(first.serial,f.room.serial);
      console.log('Interior',id,mesh.readUInt32LE(32)/3,'faces',f.room.lights.length,'point lights',f.room.ambient);
      if (capture) {
        writeFileSync(join(capture,id+'.kwr'),mesh);
        writeFileSync(join(capture,id+'.kwf'),readFileSync(join(roomDir,'Latest.kwf')));
      }
    });
    interior = await page.evaluate(indoorVisit);
    assert.equal((await local.tick(true)).player.inside,false);
  } finally {
    await local.release().catch(() => {});
    rmSync(roomDir,{ recursive:true, force:true });
  }
  const indoor = interior;
  console.log('Indoor play',indoor);
  await probe?.end('interiors');
  assert.ok(indoor.outside && indoor.finite && indoor.after > indoor.before && indoor.home.toggled &&
    indoor.home.restored && indoor.home.spots > 0 && indoor.home.meshes > 0);
  await page.evaluate(() => {
    const g = window.__game;
    g.env.pinTod('night');
    g.tick(2);
  });
  const midnight = await page.evaluate(worldFrame);
  function compareWindows(frame) {
    if (!source && frame.sky.windowRates===undefined) return; // earlier game pack
    const rates=windowBlock(frame);
    assert.deepEqual(Array.from({length:4},(_,i)=>rates.readFloatLE(i*4)),
      frame.sky.windowRates.map(Math.fround),'lost live facade lighting');
  }
  compareWindows(midnight);
  const dark = encodeFrame(midnight,1,2);
  console.log('Night',midnight.sky);
  assert.ok(midnight.sky.night && dark.readFloatLE(92) < 0 && Number.isFinite(midnight.sky.moonAltitude));
  await page.evaluate(() => { window.__game.env.pinTod(''); });
  await probe?.end('night');
  if (capture) mkdirSync(capture, { recursive: true });
  const walkers={projected:0,wardrobe:0,posture:0,turned:0};
  for (const [slug, name, lat, lon] of [['Busan','부산 서면', 35.1578, 129.0592],
    ['Jeju','제주 관덕정', 33.5134, 126.5216], ['Seoul','서울 시청', 37.5665, 126.978]]) {
    console.log('Travel to', name);
    const [x, z] = await page.evaluate(async ([name, lat, lon]) => {
      const g = window.__game, o = g.manifest.origin;
      const x = (lon-o.lon)*o.kx, z = (o.lat-lat)*o.kz;
      if (await g.safeTeleport(x, z, name, lat, lon) === false) throw Error('travel refused');
      g.env.applyTod(0);
      g.tick(10,1/60);
      return [x,z];
    }, [name, lat, lon]);
    const after = await state();
    console.log(name, after);
    assert.ok(Number.isFinite(after.h) && Math.hypot(x-after.x,z-after.z) < 80);
    if (slug === 'Busan') {
      // Seoul ride destinations and regional entrance stamps are distinct
      // gameplay systems. Use the real Busan collector and its saved state.
      const stamp = await page.evaluate(async () => {
        const [{ METRO_DATA }, { createMetroCollector }] = await Promise.all([
          import('/journey/metro-data.js'), import('/journey/metro-core.js')]);
        const saved = {}, route = createMetroCollector(METRO_DATA, saved);
        const pos = window.__game.st.pos, next = route.next(pos.x,pos.z);
        const found = route.step(next.x,next.z);
        const restored = createMetroCollector(METRO_DATA, JSON.parse(JSON.stringify(saved)));
        return { station: found?.station.id, lines: found?.lines.map(l => l.line.id),
          distance: Math.hypot(next.x-pos.x,next.z-pos.z), got: restored.progress().got,
          duplicate: !!restored.step(next.x,next.z) };
      });
      console.log('Regional metro', stamp);
      assert.equal(stamp.station, 'busan/서면');
      assert.ok(stamp.distance < 120 && stamp.got === 1 && !stamp.duplicate);
      assert.deepEqual(stamp.lines, ['busan-1','busan-2']);
    }
    if (slug === 'Seoul') {
      const dist = await page.evaluate(() => {
        const { subway, st } = window.__game;
        return subway.getNearestStation(st.pos.x, st.pos.z, 1300)?.dist;
      });
      assert.ok(Number.isFinite(dist) && dist < 1300, 'no local metro stop for ' + name);
    }
    if (capture) {
      await page.evaluate(async () => {
        const g = window.__game;
        g.renderer.setPixelRatio(1);
        await g.settleScene(10000);
        g.tick(3);
        g.zeroHitch.renderFrame();
      });
      await page.screenshot({ path: join(capture, slug + '.png'), timeout: 120000 });
    }
    // Sidewalks are streamed after the road tiles. A teleport can already
    // have moving cars while there is no pavement for a single resident.
    if (slug==='Seoul' && source && budget.level) {
      await page.waitForFunction(() => {
        const g=window.__game,npc=g.npc;
        g.tick(10,1/60);
        return [...npc.active,...npc.crowd].some(a=>npc.visualPose(a) && a.lk?.length===3);
      },undefined,{polling:180,timeout:60000});
    }
    const frame = await page.evaluate(worldFrame);
    console.log('Native projection', frame.tile, frame.player.mode, frame.actors.length);
    compareWindows(frame);
    assert.equal(frame.gait.length,frame.faces.length);
    if (frame.faces.length) {
      const visible=faceBlock(frame);
      assert.equal(visible.length,44*frame.gait.length);
      for (let i=0;i<frame.faces.length;i++) {
        const k=visible.readUInt32LE(44*i);
        assert.equal(frame.actors[k][1],'citizen');
        assert.equal(k,frame.gait[i][0]);
        walkers.projected++;
        if (visible.readUInt32LE(44*i+24)) walkers.wardrobe++;
        if (visible.readFloatLE(44*i+8)) walkers.posture++;
        if (Math.abs(visible.readFloatLE(44*i+4))>.01) walkers.turned++;
      }
    }
    assert.ok(Math.abs(frame.lat-lat)<.001 && Math.abs(frame.lon-lon)<.001);
    const packet = encodeFrame(frame,1,1);
    if (capture) {
      writeFileSync(join(capture, slug + '.json'), JSON.stringify(frame) + '\n');
      writeFileSync(join(capture, slug + '.kwf'), packet);
    }
    await probe?.end(slug.toLowerCase());
  }
  console.log('Nearby wardrobe and expression samples',walkers);
  if (source && budget.level) assert.ok(walkers.projected>0 && walkers.posture>0 && walkers.wardrobe>0);
  const ride = await page.evaluate(async () => {
    const g=window.__game;
    const [cities,q]=await Promise.all([g.loadCities(),g.ensureQuests()]);
    const { subway, st } = g;
    const station = subway.stations.find(s => /서울역/.test(s.name));
    const origin = st.pos.clone();
    const stop = station && subway.rideTo(station);
    // The city tick also stamps the railway station. Settle that real
    // reward here, before checking the taxi, receipt and activation gift.
    if(stop) {
      const stamped=Boolean(cities.rail.saved['서울역']),before=q.stats().won;
      cities.checkRail(st.pos.x,st.pos.z);
      await g.ensureQuests();
      const credit=stamped?0:cities.guideFacts().reward.rail[1];
      if(!cities.rail.saved['서울역'] || q.stats().won-before!==credit)
        throw Error('Rail stamp and wallet disagree at Seoul Station');
      cities.checkRail(st.pos.x,st.pos.z);
      await g.ensureQuests();
      if(q.stats().won-before!==credit)throw Error('Repeated railway reward');
    }
    return stop && { name: stop.name, distance: origin.distanceTo(st.pos),
      error: Math.hypot(stop.spawnX - st.pos.x, stop.spawnZ - st.pos.z) };
  });
  console.log('Metro', ride);
  assert.ok(ride?.distance > 200 && ride.error < 60);
  await probe?.end('metro');
  await checkServices(page,probe);
  if (source) await checkResidents(page,probe);
  await probe?.close();
  console.log({ errors, missed: [...missed].slice(0,20), external });
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
  assert.deepEqual([...missed], []);
  if (loaded) report(process.cwd(),loaded,probe?.activity,probe?.samples);
} finally {
  try { await browser?.close(); } finally { await close(); }
}
