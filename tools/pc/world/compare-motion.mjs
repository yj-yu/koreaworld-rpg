// Manual cross-runtime check. Replay the same fixed steps in a fresh web
// profile and an isolated, renderer-free JS game process. No saved records.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { playGame,localOnly } from './session.mjs';
import { openPhysics } from './physics.mjs';
import { worldFrame } from './frame.mjs';
import { encodeFrame } from './protocol.mjs';

const {url,close}=await playGame({pack:process.env.KOOP_TEST_PACK,built:process.argv.includes('--built')});
let browser,play;
try {
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH || undefined,
    args:['--use-gl=angle','--use-angle=swiftshader-webgl','--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:960,height:600},timezoneId:'Asia/Seoul',locale:'ko-KR', reducedMotion:'reduce'});
  page.setDefaultTimeout(120000);
  const issues=[],external=[];
  await localOnly(page,url,external);
  page.on('pageerror',e=>issues.push(e.message));
  await page.addInitScript(()=>localStorage.setItem('seoulworld.ui.v1',JSON.stringify({guide:1})));
  await page.goto(url+'?lang=ko',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__game && document.querySelector('#start').style.display==='block');
  await page.evaluate(()=>{
    window.__game.env.setQuality('low');
    window.__game.renderer.setPixelRatio(.25);
  });
  await page.click('#start');
  await page.waitForFunction(()=>window.__game.worldFrames>1 && getComputedStyle(document.querySelector('#loading')).display==='none');
  if (await page.locator('#uc-skip').isVisible()) await page.click('#uc-skip');
  const start=await page.evaluate(async ()=>{
    window.__loopHook=()=>{};
    const g=window.__game;
    await Promise.all([g.ensureFleet(),g.ensureWeather()]);
    g.keys.clear();
    // Weather can attach after the first world frame. Take its first
    // reading at the spawn height before recording the replay.
    g.tick(1,1/60);
    // The page's temperature follows the real clock and can step by 0.1
    // degrees during the replay. Hold the first reading on both sides.
    const live=g.weather?.liveData,airC=live?.tempC;
    if (live) Object.defineProperty(live,'tempC',{get:()=>airC,set(){},enumerable:true});
    const {pos,yaw,camYaw,camPitch,mode}=g.st;
    return {x:pos.x,y:pos.y,z:pos.z,yaw,camYaw,camPitch,mode,weather:g.weather?.mode||'clear',
      airC:g.weather?.liveData?.tempC,
      wind:{speed:g.weather?.liveData?.windSpeedMs,from:g.weather?.liveData?.windDirDeg}};
  });
  assert.equal(start.mode,'walk');
  assert.ok(Number.isFinite(start.airC),'Expected the shared KMA temperature');
  console.log('First pose',start);
  // The page asks for reduced motion, so the suit must not shake here either.
  globalThis.matchMedia=()=>({matches:true});
  play=await openPhysics({...start,utcMs:Date.parse('2026-12-15T03:30:00Z')});
  play.st.camYaw=start.camYaw;
  play.st.camPitch=start.camPitch;
  const errors={};
  let serial=0,kneel=0;
  const compare=async name=>{
    const a=await page.evaluate(worldFrame), b=play.frame();
    assert.deepEqual(a.tile,b.tile);
    assert.equal(a.player.mode,b.player.mode);
    assert.equal(a.player.vehicle,b.player.vehicle);
    assert.equal(!!a.player.rig,!!b.player.rig);
    const [x,y,z]=a.player.position.map((v,i)=>v-b.player.position[i]);
    const angular=field=>Math.abs(Math.sin(((a.player[field]||0)-(b.player[field]||0))*.5))*2;
    const rot=field=>Math.abs((a.player.rig?.[field]||0)-(b.player.rig?.[field]||0));
    const delta={metres:Math.hypot(x,y,z),yaw:angular('yaw'),pitch:angular('pitch'),roll:angular('roll'),
      spin:rot('spin'),steer:rot('steer'),brake:rot('brake')};
    if (play.st.mode==='drive') {
      const [fuel,temp]=await page.evaluate(()=>[window.__game.st.car.fuel,window.__game.weather.liveData.tempC]);
      assert.equal(temp,start.airC,'Replay changed weather during the drive');
      assert.ok(Number.isFinite(fuel));
      delta.litres=Math.abs(fuel-play.st.car.fuel);
    }
    if (play.st.mode==='fly') {
      const web=await page.evaluate(()=>window.__game.st.flyVel.toArray());
      delta.flightMetresPerSecond=Math.hypot(...web.map((v,i)=>v-play.st.flyVel.getComponent(i)));
      // Body, arms and legs, once the suit has been posed.
      assert.equal(!!a.pose,!!b.pose);
      if (a.pose) {
        delta.suitPose=Math.max(...a.pose.map((v,i)=>Math.abs(v-b.pose[i])));
        kneel=Math.max(kneel,a.flight[5]);
        // The chase camera lags, leans, rises and widens as in the browser.
        const lens=[a,b].map(({tile,camera:c})=>[c.position[0]-1000*tile[0],c.position[1],c.position[2]-1000*tile[1],...c.quaternion,c.verticalFov]);
        delta.flightCamera=Math.max(...lens[0].map((v,i)=>Math.abs(v-lens[1][i])));
      }
    }
    for (const [key,value] of Object.entries(delta)) errors[key]=Math.max(errors[key]||0,value);
    if (Math.max(...Object.values(delta))>1e-6) console.log('Difference',name,delta);
    else console.log('Matched',name);
    encodeFrame(b,1,++serial);
  };
  const move=async(count,...keys)=>{
    play.keys.clear();
    for(const k of keys) play.keys.add(k);
    await page.evaluate(([keys,count])=>{
      const g=window.__game;
      g.keys.clear();
      for (const k of keys) g.keys.add(k);
      g.tick(count,1/60);
    },[keys,count]);
    await play.step(count);
    await compare([play.st.mode,count,...keys].join(' '));
  };
  await compare('spawn');
  await move(12,'KeyW');
  await move(12,'KeyD','ShiftLeft');
  await move(1,'Space');
  await move(48,'KeyW');
  await move(4);
  play.keys.clear();
  // A fresh character can now start with a scooter. Select the same
  // sedan explicitly on both sides for the original handling replay.
  const initial=await page.evaluate(()=>{
    const g=window.__game,first=g.fleet.currentId;
    g.keys.clear();g.fleet.selectVehicle('sedan_c',true);g.toggleCar(true);
    return first;
  });
  assert.ok(play.drive('sedan_c'));
  await move(1,'KeyW');
  await move(11,'KeyW');
  await move(8,'KeyA','Space');
  await move(12,'KeyS');
  await move(8);
  await page.evaluate(()=>window.__game.setMode('walk'));
  play.park();
  await move(4,'KeyD');
  play.keys.clear();
  await page.evaluate(()=>{window.__game.keys.clear();window.__game.setMode('fly');});
  play.suit();
  await compare('takeoff');
  await move(12,'Space');
  await move(24,'KeyW','Space','ShiftLeft');
  await move(18,'KeyA');
  await move(42);
  await move(36,'ControlLeft');
  // Dive into the ground: down on one knee, then up and walking.
  await page.evaluate(()=>{window.__game.st.camPitch=1.3;});
  play.st.camPitch=1.3;
  for (let i=0;i<60 && play.st.mode==='fly' && !kneel;i++) await move(6,'KeyW','ShiftLeft','ControlLeft');
  assert.ok(kneel>.5,'Expected a landing on one knee');
  await move(75);
  assert.equal(play.st.mode,'walk');
  await page.evaluate(()=>window.__game.setMode('fly'));
  play.suit(true);
  await move(12,'Space');
  await page.evaluate(()=>window.__game.setMode('walk'));
  play.suit(false);
  await move(4);
  if (initial!=='sedan_c') {
    await page.evaluate(id=>{
      const g=window.__game;
      g.keys.clear();g.fleet.selectVehicle(id,true);g.toggleCar(true);
    },initial);
    assert.ok(play.drive(initial));
    await move(12,'KeyW');
    await move(8,'KeyA','Space');
    await move(12,'KeyS');
    await page.evaluate(()=>window.__game.setMode('walk'));
    play.park();
    await move(4);
  }
  assert.deepEqual(issues,[]);
  assert.deepEqual(external,[]);
  console.log('Maximum difference',errors);
  assert.ok(Object.hasOwn(errors,'flightMetresPerSecond') && Object.hasOwn(errors,'suitPose') && Object.hasOwn(errors,'flightCamera'));
  assert.ok(Math.max(...Object.values(errors))<.0001);
  assert.ok(errors.litres<1e-10,'Different fuel use at the same temperature');
  console.log('[PASS] Web and Node movement',serial);
} finally {
  play?.close();
  await browser?.close();
  await close();
}
