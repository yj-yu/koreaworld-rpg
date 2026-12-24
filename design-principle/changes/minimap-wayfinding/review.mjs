// The game is held at its start screen. The live streamer and minimap run
// without the clock, the citizen simulation or the WebGL render loop.
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export const views = { pc: [1280, 720, false], mobile: [390, 844, true], landscape: [844, 390, true] };

export async function run({ page, url, device, side, capture }) {
  const target = new URL(url);
  target.searchParams.set('lang', process.env.RADAR_LANG || 'ko');
  target.searchParams.set('npc', '0');
  await page.goto(target.href, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction(() => window.__game && document.getElementById('start')?.style.display === 'block', null, { timeout: 150000 });
  await page.evaluate(async touch => {
    const g = window.__game;
    await g.ensureAll();
    g.tick(3, 1/60);
    window.previewLife = {};
    const { install } = await import(new URL('npc/goal-pin.js', document.baseURI).href);
    install({ npc: { life: window.previewLife } });
    const { mount } = await import(new URL('ui/exploration.js',document.baseURI).href);
    mount(g, () => g.ensureNpc());
    document.body.classList.toggle('mb-touch', touch);
    document.getElementById('loading').style.display = 'none';
    await document.fonts.ready;
  }, views[device][2]);
  const scenarios = [
    ['venture', -3908.43, 10473.4, 2.22, 'walk'],
    ['gangnam', 4376.57, 7605.62, 0, 'walk'],
    ['yeouido', -4557.814, 4472.949, 0.62, 'walk'],
    ['walking', -4557.814, 4472.949, 0.43, 'walk'],
    ['bearings', -4557.814, 4472.949, 0.4, 'drive'],
    ['flight', -4557.814, 4472.949, 0.25, 'fly'],
  ];
  let prev;
  for (const [name, x, z, angle, mode] of scenarios) {
    if (target.searchParams.get('lang') === 'en' && name !== 'venture') continue;
    if (prev !== x) {
      const settled = await page.evaluate(async ([x,z]) => {
        const g = window.__game;
        g.setMode('walk');
        // Both pictures use the same loaded destination terrain, including its neighbours.
        await g.streamer.ensureInitial(x,z);
        await g.teleport(x,z);
        const ok = await g.settleScene(55000);
        g.tick(2, 1/60);
        return ok;
      }, [x,z]);
      if (!settled) throw Error('Geometry missing at ' + name);
      prev = x;
    }
    const data = await page.evaluate(async ({name,x,z,angle,mode}) => {
      const g = window.__game, m = g.map, life = window.previewLife;
      const walking = name === 'walking';
      const pos = walking ? {x:x-98,z:z+98} : name === 'yeouido' ? {x:x-74*Math.cos(angle),z:z-74*Math.sin(angle)} : {x,z};
      const state = {...g.st, pos, mode, camYaw:angle, yaw:angle+Math.PI, miniUp:false, seat:null};
      // Fixed targets on a common bearing expose icon and caption collisions.
      const north = distance => ({x,z:z-distance});
      const crowded = name === 'bearings';
      m.mission = () => crowded ? north(990) : null;
      m.phoneGoal = name === 'yeouido' ? {x,z} : crowded ? north(1600) : null;
      if (walking) {
        const { plan } = await import(new URL('nav/nav.js', document.baseURI).href);
        const trip = await plan(g,pos.x,pos.z,x,z,{goalR:4,cache:false});
        if (!trip.ok || trip.pts.length < 2) throw Error('Missing pedestrian route');
        m.phoneGoal = {x,z};
        m.walkRoute = () => ({pts:trip.pts, i:1});
        m.moving = goal => goal === m.phoneGoal;
      } else {
        m.walkRoute = () => null;
        m.moving = () => false;
      }
      m.dest = crowded ? north(2600) : null;
      life.pin = crowded ? {...north(3200), via:north(550)} : null;
      // Wait for the off-thread map painter to deliver the new scale.
      const canvas = document.getElementById('minic');
      let png = '', same = 0;
      for (let i=0; i<30 && same<3; i++) {
        m.drawMini(state, g.camera, true);
        await new Promise(resolve => setTimeout(resolve, 120));
        const next = canvas.toDataURL();
        same = next === png ? same + 1 : 0;
        png = next;
      }
      if (same<3) throw Error('Minimap still changing in ' + name);
      return png.split(',')[1];
    }, {name,x,z,angle,mode});
    if (process.env.RADAR_OUTPUT) {
      const out = join(process.env.RADAR_OUTPUT, name);
      await mkdir(out,{recursive:true});
      await writeFile(join(out,device+'-'+side+'.png'), Buffer.from(data,'base64'));
    }
    await capture(name,'#mini');
    if (name === 'yeouido') {
      const radar = page.locator('#mini');
      const {x,y,width,height} = await radar.boundingBox();
      const cx=x+width/2, cy=y+height/2;
      const touch = views[device][2];
      const cd = touch ? await page.context().newCDPSession(page) : null;
      if (cd) {
        await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:cx,y:cy,id:0}]});
      } else {
        await page.mouse.move(cx,cy);
        await page.mouse.down();
      }
      await page.waitForTimeout(600);
      const enlarged = await radar.boundingBox();
      if (side === 'after' && enlarged.width < 205) throw Error('Local map did not enlarge');
      await capture('held','#mini');
      if (cd) await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      else await page.mouse.up();
      if (side === 'after') {
        await page.waitForTimeout(150);
        if (await page.evaluate(() => window.__game.map.bigOpen)) throw Error('Hold opened the travel map');
        if ((await radar.boundingBox()).width !== width) throw Error('Local map stayed enlarged');
        if (cd) {
          await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:cx,y:cy,id:0}]});
          await page.waitForTimeout(420);
          await cd.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
          if ((await radar.boundingBox()).width !== width) throw Error('Cancelled touch stayed enlarged');
          await radar.tap();
        } else await radar.click();
      }
      await page.waitForFunction(() => window.__game.map.bigOpen);
      await page.evaluate(() => window.__game.map.toggleBig());
    }
  }
  // Hold the time, weather and balance constant. Use the phone's home
  // view with a named office, then a census job with no named office.
  await page.clock.setFixedTime(new Date('2026-12-10T03:30:00Z'));
  const english = target.searchParams.get('lang') === 'en';
  await page.evaluate(async () => {
    const g = window.__game, origin = g.manifest.origin;
    const {createPhone} = await import(new URL('phone/phone.js', document.baseURI).href);
    const pin = {label:'Gangnam Teheran-ro offices', x:(127.035002-origin.lon)*origin.kx,
      z:(origin.lat-37.499793)*origin.kz};
    g.clockH = () => 12.5;
    const G = Object.create(g, {npc:{value:{life:{pin}}}, weather:{value:{skyLabel:'Clear'}}});
    const phone = await createPhone({G, THREE:g.THREE, toast:g.toast});
    await g.ensureQuests();
    window.showWorkplace = async () => {
      const {censusWorkplace} = await import(new URL('npc/life-text.js', document.baseURI).href);
      const {detectSeoulDistrictStrict} = await import(new URL('src/districts.js', document.baseURI).href);
      const work = {lat:37.525, lon:126.925, label:'교육 및 훈련 사무원'};
      const person = {occupation:work.label, anchors:{work}, sim:{pop:'census', workplace_id:517}};
      const place = censusWorkplace?.(person,detectSeoulDistrictStrict) || work;
      if (work.label !== person.occupation || place.lat !== work.lat || place.lon !== work.lon)
        throw Error('Changed citizen or workplace');
      pin.label = place.label;
      pin.x = (place.lon-origin.lon)*origin.kx;
      pin.z = (origin.lat-place.lat)*origin.kz;
      phone.toggle(true);
    };
    phone.toggle(true);
  });
  await page.locator('#ph.on .ph-agenda button+button').waitFor();
  await page.evaluate(() => document.fonts.ready);
  async function checkGoal(name,expected) {
    const label = page.locator('#ph .ph-agenda button:first-child b');
    await label.filter({hasText:expected}).waitFor();
    if (await label.innerText() !== expected) throw Error('Unexpected goal');
    if (side === 'after' && await label.evaluate(el => el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1))
      throw Error('Goal does not fit the agenda');
    if (side === 'after') {
      const ok = await page.locator('#ph .ph-agenda button').evaluateAll(buttons => buttons.length === 2 && buttons.every(b => {
        const r = b.getBoundingClientRect();
        return r.width >= 44 && r.height >= 44 &&
          [r.top+2, r.bottom-2].every(y => b.contains(document.elementFromPoint(r.left + r.width/2,y)));
      }));
      if (!ok) throw Error('Goal and balance need separate 44 px targets');
    }
    await capture(name,'#ph');
  }
  if (english) {
    await checkGoal('phone','Gangnam Teheran-ro offices');
    if (device === 'mobile') {
      await page.setViewportSize({width:390,height:664});
      await page.waitForTimeout(250);
      await checkGoal('short','Gangnam Teheran-ro offices');
      await page.setViewportSize({width:390,height:844});
      await page.waitForTimeout(250);
    }
  }
  await page.evaluate(() => window.showWorkplace());
  const current = english ? 'Yeongdeungpo-gu workplace' : '영등포구 근무지';
  const old = english ? 'Education and Hullyeon Samuwon' : '교육 및 훈련 사무원';
  await checkGoal('work',side === 'after' ? current : old);
}
