// At the same table, the only prompt must disclose conversation before any purchase.
import { python } from '../scripts/lib/python.mjs';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
function driver() {
  try { return require.resolve('playwright'); } catch {
    return execFileSync(python, ['-c',
      "import pathlib, playwright; print(pathlib.Path(playwright.__file__).parent / 'driver' / 'package')"
    ], { encoding:'utf8' }).trim();
  }
}
const { chromium } = require(driver());
const chrome = ['/usr/bin/google-chrome','/usr/bin/chromium'].find(existsSync);
const browser = await chromium.launch({ executablePath:process.env.CHROMIUM_PATH || chrome });
try {
  const page = await browser.newPage({ viewport:{width:320,height:568}, isMobile:true, hasTouch:true });
  const errors = [], base = 'http://localhost/';
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', msg => {
    if (msg.type() === 'warning' && /^\[sites?\]/.test(msg.text())) errors.push(msg.text());
  });
  await page.route('**/*', route => {
    const u = new URL(route.request().url());
    if (u.origin !== new URL(base).origin) return route.abort();
    if (u.pathname === '/') return route.fulfill({contentType:'text/html',body:
      '<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body class="mb-touch mb-port"><script src="i18n/i18n.js"></script>'});
    if (/^\/three\.(module|core)\.js$/.test(u.pathname)) return route.fulfill({path:'node_modules/three/build'+u.pathname});
    const file = path.resolve('public', '.' + u.pathname);
    return file.startsWith(path.resolve('public') + path.sep) ? route.fulfill({path:file}) : route.abort();
  });
  await page.goto(base);
  await page.addStyleTag({content:readFileSync('index.html','utf8').match(/<style>([\s\S]*?)<\/style>/)[1]});
  await page.addStyleTag({path:'src/mobile-touch.css'});
  await page.evaluate(async () => {
    const T = await import('/three.module.js'), {createCityInteract} = await import('/interact/city-interact.js');
    const {xz:toXZ} = await import('/visit/places.js');
    const {buildInterior} = await import('/interact/interiors.js');
    const st = {mode:'walk',pos:new T.Vector3(),camYaw:0,camPitch:0,yaw:0};
    const peer = {uuid:'visitor',age:41,displayName:'김금순'}, result = window.result = {opened:[],paid:[]};
    const walk={id:peer.uuid};
    const worker = {life:{n:{uuid:'me',age:28},lastWalk:walk},ready:true,pool:()=>[{uuid:'counter',age:28}],
      takeCompanion(shop,preview,entry) {
        if (!preview) {
          if (entry?.walk!==walk || !(entry.at<=Date.now())) throw Error('Lost the valid door tap during the fade');
          result.entries=(result.entries||0)+1;
        }
        return peer;
      },who:id=>id===peer.uuid && peer,canContact:id=>id===peer.uuid && !window.away,
      openDrawer:id=>result.opened.push(id)};
    const camera = new T.PerspectiveCamera();
    window.__game = {camera,hour:14,weekday:3,life:{state:{},save(){}},manifest:{worldId:'seoul'}};
    const ci = await createCityInteract({THREE:T,toXZ,st,keys:new Set(),camera,scene:new T.Scene(),
      velVec:new T.Vector3(),getPerson:()=>new T.Group(),heightAt:()=>0,env:{tod:'noon'},npc:()=>worker,toast(){},
      toLL:()=>[37.5,127],guAt:()=>'마포구',quests:async()=>({stats:()=>({won:1e5}),addWon:n=>result.paid.push(n)}),
      traffic:()=>({agents:[]}),streamer:{nearestRoad:()=>null},weather:()=>({mode:'clear'})});
    const cafe = {kind:'shop',sk:'cafe',name:'카페돌담콩',x:-156.43,z:184.66,cat:0,icon:'☕'};
    const J = await (await fetch('data/city-interact.json')).json();
    const room = buildInterior(T,'cafe',cafe.name,J.menu.cafe,'cafe',{real:true,low:true,hour:14});
    await ci.run(cafe);
    const [ox,y,oz] = ci.people().o, q = worker.guests.find(g=>g.npc===peer);
    const i = room.seats.findIndex(([x,z])=>Math.hypot(ox+x-q.x,oz+z-q.z)<.1);
    const [x,z,yaw,seatHeight] = room.seats.find((_,j)=>i!==j && room.seatTables[i]===room.seatTables[j]);
    room.dispose();
    await ci.run({kind:'seat',x:ox+x,z:oz+z,yaw,y,seatHeight});
    window.refresh = away => { window.away = away; ci.update(.2); };
  });
  assert.equal(await page.evaluate(()=>result.entries),1);
  const prompt = page.locator('.ci-prompt');
  for (const lang of ['ko','en']) {
    if (lang==='en') await page.evaluate(()=>window.__i18n.enable());
    await page.evaluate(()=>refresh(true));
    assert.equal(await page.locator('.ci-prompt.ci-table').count(),0);
    assert.ok((await prompt.innerText()).includes(lang==='ko'?'자리에서 주문하기':'Order from your seat'));
    for (const [width,height] of [[280,653],[320,568],[568,320],[390,844]]) {
      await page.setViewportSize({width,height});
      await page.evaluate(()=>{
        document.body.classList.toggle('mb-land',innerWidth>innerHeight);
        document.body.classList.toggle('mb-port',innerWidth<=innerHeight);
        refresh(false);
      });
      const label = lang==='ko'?'주문 또는 대화':'Order or chat';
      assert.ok((await prompt.innerText()).includes(label),lang+' '+width+' missing '+label);
      const box = await prompt.evaluate(el=>{
        const b=el.getBoundingClientRect(),r=document.createRange();
        r.selectNodeContents(el.lastChild);
        return {height:b.height,hit:el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)),
          fits:[...r.getClientRects()].every(t=>t.left>=b.left && t.right<=b.right && t.top>=b.top && t.bottom<=b.bottom)};
      });
      assert.ok(box.height>=44 && box.hit && box.fits, JSON.stringify({lang,width,box}));
      await prompt.tap();
      const rows = page.locator('.ci-row');
      assert.match(await rows.first().innerText(),/3,500/);
      const talk = rows.filter({hasText:lang==='ko'?'김금순에게 말 걸기':'Talk to '});
      assert.equal(await talk.count(),1);
      assert.equal(await talk.locator('em').count(),0);
      await talk.tap();
      assert.equal(await page.locator('.ci-panel .ci-card').count(),0);
      assert.deepEqual(await page.evaluate(()=>[result.opened.splice(0),result.paid]),[['visitor'],[]]);
    }
  }
  assert.deepEqual(errors,[]);
  console.log('mobile shop choice: shared table, contact loss, Korean and English touch OK');
} finally { await browser.close(); }
