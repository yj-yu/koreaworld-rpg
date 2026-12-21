// Original panels in a disposable game. The desktop presents them from
// the same page. This test exercises the web commands, not a native renderer.
import assert from 'node:assert/strict';
import { ACTIVE,QUEST,PHONE } from '../life-state.mjs';
import { SPEND } from '../../../public/lib/spend-log.js';
import { purchase } from './purchase.mjs';
import { taxiTrip } from './work-trip.mjs';
import { metroTrip } from './metro-trip.mjs';

export async function checkServices(page,probe) {
  const work=await page.evaluate(taxiTrip,{quest:QUEST});
  assert.equal(work.completed,1);
  console.log('Taxi cancellation, pickup and single fare',work);
  await probe?.end('jobs');

  // A fresh wallet can be short of the fare. Earn it through the job above.
  const ride=await page.evaluate(metroTrip,{quest:QUEST});
  console.log('Metro',ride);
  assert.ok(ride?.distance>200 && ride.error<60);
  await probe?.end('metro');

  const receipt=await page.evaluate(purchase,{quest:QUEST});
  assert.ok(receipt.month.n>0 && receipt.receipt[3]===receipt.amount);
  console.log('Store cancellation, duplicate confirm and single charge',receipt.amount);
  await probe?.end('purchase');

  const show=css=>page.locator(css).waitFor({state:'visible',timeout:30000});
  const close=css=>page.locator(css).waitFor({state:'hidden',timeout:30000});
  const press=async css=>{
    await show(css);
    await page.locator(css).click({timeout:30000});
  };
  await page.evaluate(async()=>{(await window.__game.phone()).go('pay');});
  const wallet='#ph.on [data-page=pay] .balance';
  await show(wallet);
  const gift=await page.evaluate(async()=> (await (await fetch('data/phone.json')).json()).fare.gift);
  const balance=receipt.balance+gift;
  const checkBalance=async()=>{
    await page.waitForFunction(({wallet,value,key})=>{
      const status=window.__game.quests.stats();
      return status.won===value && JSON.parse(localStorage.getItem(key)).won===value &&
        document.querySelector(wallet)?.textContent.includes(value.toLocaleString());
    },{wallet,value:balance,key:QUEST},{timeout:30000});
    await page.evaluate(async()=>{(await window.__game.phone()).close();});
    await close('#ph:is(.on,.pending,.stowing)');
  };
  await checkBalance();
  assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).gift,PHONE),1);
  await page.evaluate(async()=>{(await window.__game.phone()).go('pay');});
  await checkBalance();
  console.log('Wallet includes one activation credit after two opens',gift);
  await probe?.end('phone');

  await press('#menu-btn');
  await press('#ui-menu.open [data-t="places"]');
  await show('#ui-menu.open [data-p="places"]:not([hidden])');
  await press('#ui-menu.open .ui-x');
  await close('#ui-menu.open');
  await probe?.end('places');
  await press('#mini');
  await show('#bigmap[open] #bigc');
  assert.ok(await page.locator('#map-fast').isChecked());
  await press('label:has(#map-details)');
  assert.ok(await page.locator('#map-details').isChecked());
  await probe?.end('map');
  const field=page.locator('#map-inp');
  await field.fill('서울역');
  const result=page.locator('#map-chips button').filter({hasText:'서울역'}).first();
  await result.click({timeout:30000});
  await show('#ui-place[open] #up-route');
  await press('#up-close');
  await close('#ui-place[open]');
  assert.ok(await page.locator('#map-details').isChecked());
  await press('#bigmap .map-x');
  await close('#bigmap[open]');
  console.log('Places, Seoul Station search and return to map');
  await probe?.end('search');
}

// Paused time is intentional. Changing a resident in a menu has to update
// the local view before the next walk, drive or flight input.
export async function checkResidents(page,probe) {
  const result=await page.evaluate(async({active,keys,phone})=>{
    const g=window.__game,npc=await g.ensureNpc();
    await npc.readyPromise;
    const people=npc.citizens.filter(n=>n.age>=20 && n.anchors?.home && n.plan?.length &&
      n.uuid!==npc.life?.n?.uuid && !n.uuid.includes(':fam:'));
    const first=people[0],second=people.find(n=>n.sex!==first?.sex)??people[1];
    if (!first || !second) throw Error('No resident pair');
    const original=npc.life?.n??null;
    const account=()=>({
      won:g.quests.stats().won,credit:JSON.parse(localStorage.getItem(phone))?.gift,
      receipts:localStorage.getItem(keys.key),month:localStorage.getItem(keys.monthKey)
    });
    const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
    const start=account(),body=g.residentBody;
    if (!start.receipts || !start.month || !start.credit) throw Error('Missing prior payment');
    let switches=0,changes=0;
    const onSwitch=()=>{switches++;};
    addEventListener('koop:body',onSwitch);
    async function choose(n,other) {
      const before=body.version();
      const previous=g.avatar.wornGeneration;
      // The latest selection wins even when two calls are waiting for
      // the same deferred drawer and body modules.
      if (other) await Promise.all([npc.liveAs(other,true),npc.liveAs(n,true)]);
      else await npc.liveAs(n,true);
      const end=performance.now()+30000;
      while (!g.avatar.ready || g.avatar.wornGeneration===previous) {
        if (performance.now()>end) throw Error('Wardrobe timed out');
        await new Promise(requestAnimationFrame);
      }
      const next=body.read(body.version());
      if (body.read(before)!==null || next.owner!==(n?.uuid??'me') ||
          !next.base || !equal(next.base,g.avatar.profile) ||
          (npc.life?.n?.uuid??null)!==(n?.uuid??null) ||
          localStorage.getItem(active)!==(n?.uuid??null)) throw Error('Mixed body and wardrobe');
      changes++;
      return account();
    }
    try {
      const a=await choose(first,second);
      if (a.credit!==start.credit || a.receipts || a.month) throw Error('Receipt followed the wrong citizen');
      const b=await choose(second);
      if (b.credit!==start.credit || b.receipts || b.month) throw Error('Second citizen inherited a receipt');
      const again=await choose(first);
      if (!equal(a,again)) throw Error('First wallet changed after switching');
      const restored=await choose(original);
      if (!equal(start,restored)) throw Error('Prior wallet or statement changed');
      return {switches,changes};
    } finally {removeEventListener('koop:body',onSwitch);}
  },{active:ACTIVE,keys:SPEND,phone:PHONE});
  assert.deepEqual(result,{switches:4,changes:4});
  console.log('Two residents, latest selection, four wardrobe and wallet transitions',result);
  await probe?.end('residents');
}
