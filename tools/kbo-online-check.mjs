// Manual two-browser check. Use the actual online module and intercept
// WebSockets locally so this never enters a public room or sends chat.
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import { chromium } from 'playwright';
import { openSource } from './pc/world/source.mjs';
import { frame } from '../src/landmarks/ballpark-entry.js';
import site from '../src/landmarks/parks/jamsil.js';

const server = await openSource();
const peers = new Map(), errors = [];
const players = () => [...peers.values()].map(c => c.player);
let browser, timer;

async function start(id, mobile) {
  const page = await browser.newPage({
    viewport: mobile ? {width:390,height:844} : {width:1152,height:720},
    isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1,
    locale: 'ko-KR', timezoneId: 'Asia/Seoul',
  });
  page.setDefaultTimeout(300000);
  page.on('pageerror', error => errors.push(error.message));
  await page.routeWebSocket(/.*/, ws => {
    const u = new URL(ws.url());
    if (!u.searchParams.has('room') || u.searchParams.has('chat')) return;
    assert.ok(u.searchParams.get('room').endsWith('-kbotest'));
    const player = {id, name:'Test'+id, x:0, y:0, z:0, yaw:0, speed:0, look:[]};
    peers.set(id, {ws, player});
    ws.onMessage(data => {
      const msg = JSON.parse(data);
      if (msg.t === 'look') player.look = msg.look;
      if (msg.t === 'pose') Object.assign(player, msg);
    });
    ws.onClose(() => peers.delete(id));
    ws.send(JSON.stringify({t:'welcome', id, token:id+'token', players:players(), claims:[]}));
  });
  await page.addInitScript(() => {
    window.UNIV_SERVER = 'ws://127.0.0.1:32823/ws';
    localStorage.setItem('seoulworld.ui.v1', '{"guide":1}');
    localStorage.setItem('seoulworld-rpg.online.v1', '{"seen":1}');
  });
  await page.goto(server.url+'?lang=ko&touch='+Number(mobile)+'&lowspec=1', {waitUntil:'domcontentloaded'});
  await page.waitForFunction(() => window.__game && document.querySelector('#start').style.display === 'block');
  await page.evaluate(() => __game.renderer.setPixelRatio(.35));
  await page.click('#start');
  await page.waitForFunction(() => __game.worldFrames > 2 && getComputedStyle(document.querySelector('#loading')).display === 'none');
  if (await page.locator('#uc-skip').isVisible()) await page.click('#uc-skip');
  await page.evaluate(async ({site,pos}) => {
    const g = __game, O = g.manifest.origin;
    const x = (site.lon-O.lon)*O.kx + pos[0], z = (O.lat-site.lat)*O.kz + pos[1];
    g.setClockH(14.2);
    await g.shot(O.lat-z/O.kz, O.lon+x/O.kx, site.bearing, 1.68, 6, 65, 0);
    g.endShot();
    await g.teleport(x,z);
  }, {site, pos:frame(site).map(0,52+site.stop-4)});
  await page.evaluate(async id => {
    const q = await __game.ensureQuests();
    q.state.career.baseball = 1;
    await q.startJob('baseball');
    __game.st.duty.job.sign(id === 'a' ? 0 : 2, id === 'a' ? 0 : 1);
    q.toggle(false);
  }, id);
  await page.click('.kb-open');
  await page.waitForSelector('.kb-lineup');
  await page.evaluate(() => {
    window.game = [...__game.visit.live.values()].find(x => x.it?.match).it.match;
  });
  return page;
}

function play(page, pitching) {
  return page.evaluate(pitching => {
    window.plays = [];
    function input() {
      if (!game.online || window.stopInput) return;
      if (pitching && game.role === game.pitcher && !game.pitch && !game.command &&
          game.time < -2.6 && game.owners.has(game.batter)) {
        document.querySelector('.kb-types button:nth-child(2)').click();
        document.querySelector('.kb-go').click();
      }
      if (!pitching && game.role === game.batter && game.pitch && !game.command && game.time >= -.11 && game.time < .1)
        document.querySelector('.kb-go').click();
      if (game.result && game.time > 0 && plays.at(-1)?.[0] !== game.t)
        plays.push([game.t, game.pitch, game.bat, game.result.kind, game.result.s]);
      requestAnimationFrame(input);
    }
    input();
  }, pitching);
}

try {
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
    args: ['--enable-unsafe-swiftshader','--disable-background-timer-throttling',
      '--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows'],
  });
  const a = await start('a',false), b = await start('b',true);
  timer = setInterval(() => {
    for (const {ws} of peers.values()) ws.send(JSON.stringify({t:'state',players:players(),claims:[]}));
  }, 130);
  await a.evaluate(() => __game.online.join('kbotest','TesterA'));
  await a.waitForFunction(() => game.online && game.leader);
  await a.evaluate(() => { game.start(2,0,Date.now()); game.begin(Date.now()+11000); });
  await a.click('.kb-lineup');
  await a.click('.kb-contract button');
  await b.evaluate(() => __game.online.join('kbotest','TesterB'));
  await b.waitForFunction(() => game.count === 2 && game.s.clubs.join() === '2,0');
  await b.tap('.kb-lineup');
  await b.tap('.kb-contract button');
  await play(a,true);
  await play(b,false);
  await a.waitForFunction(() => game.count === 2 && game.owners.size === 2);
  await a.waitForFunction(() => plays.some(r => r[1] === 38 && r[2] > 1), null, {timeout:48000});
  const result = await a.evaluate(() => plays.find(r => r[1] === 38 && r[2] > 1));
  await b.waitForFunction(t => plays.some(r => r[0] === t), result[0], {timeout:5000});
  assert.ok((await b.evaluate(() => plays)).some(r => isDeepStrictEqual(r,result)));
  for (const [page, job, other] of [[a,'bf','pa'],[b,'pa','bf']]) {
    await page.waitForFunction(job => __game.quests.state.baseball[job] > 0, job, {timeout:90000});
    const row = await page.evaluate(() => __game.quests.state.baseball);
    assert.ok(row.earned > 0 && row.games === 1 && !row[other]);
  }
  console.log('[PASS] Two contracts, one shared plate appearance, separate career records and pay');
  for(const page of [a,b])await page.evaluate(()=>{window.stopInput=true;});
  await b.evaluate(()=>game.choose(2));
  const setupTime=await a.evaluate(async()=>{
    const {initial,play}=await import('/grounds/kbo/rules.js');
    const now=game.t+game.time*1000;
    game.s={...initial(2,0),next:[1,0],on:[2,0,0]};
    game.begin(now+9700);
    game.choose(11);
    window.findGround=()=>{
      const start=game.t;
      for(let k=0;k<300;k++){
        game.begin(start+k*50);
        const p=play(game.s,game.park,13,24,game.seed);
        if(p.field?.kind==='ground'&&p.field.glove===0&&p.field.pickup<.7&&Math.abs(p.field.point[1])<.85){
          game.pitch=13;game.bat=24;return true;
        }
      }
      return false;
    };
    return game.t;
  });
  // The paid plate appearance can itself put the leadoff hitter on first.
  // Wait for the new pitch clock too, or the replacement is sent for the old pitch.
  await b.waitForFunction(t=>game.t===t&&game.s.on[0]===2&&!game.pitch,setupTime,{timeout:7000});
  await b.tap('.kb-lineup');
  await b.tap('.kb-tabs button:first-child');
  await b.selectOption('.kb-subs select','2');
  await b.tap('.kb-subs button');
  await a.waitForFunction(()=>game.book.roster[0].bench[0]===1,null,{timeout:5000});
  await b.waitForFunction(()=>game.book.roster[0].bench[0]===1,null,{timeout:5000});
  await b.tap('.kb-line button');
  assert.ok(await a.evaluate(()=>findGround()));
  await a.waitForFunction(()=>game.canMove,null,{timeout:30000});
  await a.keyboard.down('Space');
  await a.waitForFunction(()=>game.holding,null,{timeout:2600});
  await a.keyboard.up('Space');
  await b.tap('.kb-run button:last-child',{timeout:2200});
  await a.keyboard.press('1');
  for(const page of [a,b])await page.waitForFunction(()=>game.actions.gloves[0]?.bag===1&&game.actions.runs[1]?.dir===1,null,{timeout:3500});
  const getPlay=page=>page.evaluate(()=>[game.result.s,game.result.kind,game.result.ball(1.3),game.actions.gloves[0],game.book.roster]);
  assert.deepEqual(await getPlay(a),await getPlay(b));
  console.log('[PASS] Remote pinch runner, catch, throw and runner motion on two browsers');
  await a.evaluate(() => __game.online.leave());
  await b.waitForFunction(() => game.leader && game.count === 1, null, {timeout:22000});
  assert.deepEqual(errors,[]);
  console.log('[PASS] Local PC and touch clients, slider, swing, synchronized result and handoff', result[3]);
} finally {
  clearInterval(timer);
  await browser?.close();
  await server.close();
}
