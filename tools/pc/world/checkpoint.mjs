// One disposable Playwright context and one loopback origin. Keep browser
// cookies, preferences and logins out of both the player and the body.
import { FLIGHT,slotKeys } from './progress.mjs';
import { journalPrefixes } from './travel-records.mjs';
import { ACTIVE } from '../life-state.mjs';
import { localOnly } from './session.mjs';
import { saveGauges } from './energy.mjs';
import { SCULPT } from './appearance.mjs';

export async function launchLocal(browser,url,slot,options={}) {
  if (!/^http:\/\/127\.0\.0\.1:\d+\/$/.test(url)) throw Error('Expected loopback');
  const start=slot?.rows;
  const storageState=start && {cookies:[],origins:[{origin:new URL(url).origin,
    localStorage:Object.entries(start).filter(([key])=>key!==SCULPT).map(([name,value])=>({name,value}))}]};
  const context=await browser.newContext({...options,viewport:options.viewport??null,
    serviceWorkers:'block',storageState});
  await localOnly(context,url);
  const page=await context.newPage();
  // A failed body flush can leave half of a wallet or a receipt updated.
  // Require positive confirmation even if the user closed the original tab.
  const seal='koop.checkpoint.'+crypto.randomUUID();
  if (slot) await page.addInitScript(({origin,seal,key,owner,flight})=>{
    if (location.origin!==origin || window!==window.top || location.pathname!=='/') return;
    localStorage.removeItem(seal);
    localStorage.removeItem(seal+'.car');
    // Only resume the validated handoff at the exact saved citizen and fix.
    // Other spawn choices, including choosing another person, opt out.
    let started;
    function resume() {
      const g=window.__game,bs=window.__bootSpawn;
      if (!g?.worldFrames) return requestAnimationFrame(resume);
      if (!bs?.cont || window.__spawnPick || bs.u!==flight.u || bs.lat!==flight.lat ||
          bs.lon!==flight.lon || g.st.mode!=='walk' || g.keys?.size) return;
      const o=g.manifest.origin, x=(bs.lon-o.lon)*o.kx, z=(o.lat-bs.lat)*o.kz;
      // The game's outfit timeout can start drawing before the current
      // citizen is attached. Do not lose the flight on this loading frame
      // or teleport someone who has started walking in the meantime.
      if (Math.hypot(g.st.pos.x-x,g.st.pos.z-z)>.35) return;
      const id=g.npc?.life?.n?.uuid;
      started??=performance.now();
      if (!id && performance.now()-started<120000) return requestAnimationFrame(resume);
      if (id!==flight.u) return;
      g.setMode('fly',true);
      const st=g.st;
      st.pos.set(x,Math.max(flight.alt,g.surfaceAt(x,z,flight.alt,1.2)+1),z);
      st.onGround=false;
      st.yaw=flight.yaw;
      st.camYaw=flight.camYaw;
      st.camPitch=flight.camPitch;
    }
    if (flight) requestAnimationFrame(resume);
    function checkpoint() {
      // A window close can destroy a busy WebGL process before pagehide.
      // Flush before teardown, then again on a normal navigation. A failed
      // first write must never be hidden by a later listener.
      if (localStorage.getItem(seal)==='blocked') return;
      localStorage.setItem(seal,'blocked');
      const saved=dispatchEvent(new CustomEvent('koop:body-save',{cancelable:true}));
      const g=window.__game;
      if (saved && g?.worldFrames) {
        const st=g.st, u=g.npc?.life?.n?.uuid;
        const {_fid,_bid,fuel,batt}=st.car??{};
        localStorage.setItem(seal+'.car',JSON.stringify({_fid,_bid,fuel,batt}));
        if (st.mode==='fly' && u && u===localStorage.getItem(owner)) {
          const o=g.manifest.origin, p=st.pos;
          const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
          localStorage.setItem(key,JSON.stringify({v:1,u,lat:+(o.lat-p.z/o.kz).toFixed(6),
            lon:+(o.lon+p.x/o.kx).toFixed(6),alt:p.y,
            yaw:angle(st.yaw),camYaw:angle(st.camYaw),camPitch:st.camPitch}));
        } else localStorage.removeItem(key);
      }
      if (saved) localStorage.setItem(seal,'ok');
    }
    addEventListener('beforeunload',checkpoint,{capture:true});
    addEventListener('pagehide',checkpoint,{capture:true});
  },{origin:new URL(url).origin,seal,key:FLIGHT,owner:ACTIVE,flight:start[FLIGHT]&&JSON.parse(start[FLIGHT])});
  const blank=url+'__slot_'+crypto.randomUUID();
  // Navigating here runs the game's normal pagehide handlers. If the user
  // has already closed the tab, read the same context from an inert page.
  if (slot) await context.route(blank,r=>r.fulfill({status:200,contentType:'text/html',
      headers:{'Content-Security-Policy':"default-src 'none'"},body:'<!doctype html>'}));
  // Avoid sampling mid-swap or between the wallet and a receipt. Only
  // persist a complete pagehide snapshot after a normal shutdown.
  async function finish() {
    if (!slot) return;
    try {
      const reader=page.isClosed() ? await context.newPage() : page;
      await reader.goto(blank,{waitUntil:'domcontentloaded',timeout:15000});
      // A close notification can beat the old renderer's pagehide task.
      // Do not treat a missing signal as a successful flush.
      await reader.waitForFunction(key=>localStorage.getItem(key)!==null,seal,
        {polling:50,timeout:8000}).catch(error=>{
          if (error.name!=='TimeoutError') throw error;
          throw Error('No body snapshot received, local slot unchanged');
        });
      const {rows,car}=await reader.evaluate(({origin,keys,seal,journals})=>{
        if (location.origin!==origin) throw Error('Wrong game origin');
        if (localStorage.getItem(seal)!=='ok') throw Error('Incomplete body snapshot, local slot unchanged');
        // Only the four game journals can have a citizen suffix. They may
        // outlive a body evicted from the bounded roster. Read no other
        // values from this disposable origin. The slot checks each suffix.
        for (let i=0;i<localStorage.length;i++) {
          const key=localStorage.key(i);
          if (key && journals.some(prefix=>key.startsWith(prefix))) keys.push(key);
        }
        const rows=Object.fromEntries(keys.map(key=>[key,localStorage.getItem(key)]).filter(([,v])=>v!==null));
        return {rows,car:JSON.parse(localStorage.getItem(seal+'.car'))};
      },{origin:new URL(url).origin,keys:slotKeys,seal,journals:journalPrefixes});
      saveGauges(rows,car);
      if (start[SCULPT]!==undefined) rows[SCULPT]=start[SCULPT];
      if (Object.keys(rows).length) await slot.save(rows);
    } catch (error) {
      if (error.message==='KO-OP life: no body state') return;
      throw error;
    }
  }
  return {page,finish,start:slot ? url+'?spawn=life' : url};
}
