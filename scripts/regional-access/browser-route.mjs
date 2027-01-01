import assert from 'node:assert/strict';

export const gangwon = '/journey/regional-pass/access/packs/q42056.json';
const clinic = 'rel-q42056-c81e9f94611f';
const rural = 'rel-q42056-cbabcff23a99';

export async function preview(ui,id=clinic) {
  const {open,btn,tr,search,dialog,access} = ui;
  await open();
  await btn(tr('마을 우편 배달','Village mail')).tap();
  await search.fill(tr('강릉시','Gangneung'));
  await btn(tr(/^강원 - 강릉시/,/^Gangwon - Gangneung-si/)).tap();
  await dialog.locator('[data-mail]').first().waitFor();
  const route = dialog.locator('[data-mail="' + id + '"]');
  const next = btn(tr('다음 ›','Next ›'));
  if (!(await route.count())) await next.tap();
  await route.tap();
  await access.waitFor();
}

export async function active(ui) {
  const {net,page,btn,tr,dialog,open,closed,saved,access,select,layout,pack} = ui;
  const dest = ()=>page.evaluate(()=>passTest.G.map.dest);
  // A player's previous marker should survive both the optional detour and
  // the full journey. Use a sentinel distinct from the pickup and the town.
  const previous = {x:500,z:600,label:'Home'};
  await page.evaluate(value=>{passTest.G.map.dest=value;},previous);
  await btn(tr('지도에 표시하고 출발','Start on map')).tap();
  await closed();
  await page.evaluate(()=>passTest.visit());
  const target = await dest();
  const checkpoint = await saved();
  assert.deepEqual(checkpoint.passTrip,{category:'relay',id:clinic,index:1});
  await open();
  // A failed optional lookup must keep the active stop and its map pointer.
  net.once(gangwon,()=>({status:503,body:'offline'}));
  await access.tap();
  const retry = btn(tr('다시 시도','Retry'));
  await retry.waitFor();
  assert.deepEqual(await dest(),target);
  assert.deepEqual(await saved(),checkpoint);
  await retry.tap();
  await select.waitFor();
  assert.equal(await select.inputValue(),'1');
  const picker = await select.elementHandle();
  await select.focus();
  const byStop = new Map();
  const requests = net.requests.length;
  for (const value of ['1','0','2','-1','2','0','-1','1']) {
    await select.selectOption(value);
    assert.ok(await picker.evaluate(el=>el.isConnected && document.activeElement===el));
    const list = await dialog.locator('[data-facility]').allTextContents();
    if (byStop.has(value)) assert.deepEqual(list,byStop.get(value));
    else byStop.set(value,list);
    await layout();
  }
  assert.equal(net.requests.length,requests,'no additional requests to revisit a stop');
  await layout();
  await dialog.locator('[data-facility="info"]').first().tap();
  const details = await dialog.innerText();
  await picker.evaluate(el=>{
    el.value='-1';
    el.dispatchEvent(new Event('change',{bubbles:true}));
  });
  assert.equal(await dialog.innerText(),details,'detached selector cannot replace the details');
  await picker.dispose();
  await btn(tr('시설 위치 표시','Mark facility')).tap();
  await closed();
  const marked = await dest();
  assert.notDeepEqual(marked,target);
  // Compare against source coordinates, not the rounded distance on the card.
  const matches = pack.rows.some(([district,kind,name,lat,lon])=>
    district==='q42056' && kind==='info' && name===marked.label &&
    Math.abs(marked.x-(lon-126.978)*88237.38)<0.01 &&
    Math.abs(marked.z-(37.5665-lat)*110950)<0.01);
  assert.ok(matches,'map pointer must be a real facility in the selected district');
  assert.deepEqual(await saved(),checkpoint);
  await open();
  await btn(/^(다음 목적지 표시|Show next stop)/).tap();
  await closed();
  assert.deepEqual(await dest(),target);
  assert.deepEqual(await saved(),checkpoint);
  await page.evaluate(()=>passTest.visit());
  await page.evaluate(()=>passTest.visit());
  assert.equal((await saved()).passTrip,undefined);
  assert.deepEqual((await saved()).passMail,[clinic]);
  assert.deepEqual(await dest(),previous);
}

export async function empty(ui) {
  const {access,dialog,cards,tr,back,close,saved,select,net} = ui;
  await preview(ui,rural);
  const before = await saved();
  const gate = net.pause(gangwon);
  try {
    await Promise.all([
      ui.page.waitForRequest(req=>new URL(req.url()).pathname===gangwon),
      access.tap(),
    ]);
    await gate.started;
    await back.tap();
    await access.waitFor();
  } finally {
    gate.release();
  }
  await access.tap();
  await select.waitFor();
  await select.selectOption('-1');
  await dialog.getByText(tr('주변에 등록된 시설이 없어요','No listed facilities nearby')).waitFor();
  assert.equal(await cards.count(),0);
  await back.tap();
  await access.waitFor();
  await close();
  assert.deepEqual(await saved(),before);
}
