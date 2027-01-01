import assert from 'node:assert/strict';

function controls({btn,tr,dialog}) {
  const rows = dialog.locator('[data-mail]');
  return {
    rows,
    ids:()=>rows.evaluateAll(nodes=>nodes.map(b=>b.dataset.mail)),
    start:btn(tr('지도에 표시하고 출발','Start on map')),
    gangneung:btn(tr(/^강원 - 강릉시/,/^Gangwon - Gangneung-si/)),
    query:tr('ㄱㄹㅅ','GaNgNeUnG'),
    toggle:btn(tr('미완주만 보기','Unfinished only')),
  };
}

export async function browse(ui,path) {
  const {search,dialog,net,btn,tr,layout,page,saved} = ui;
  const {gangneung,query,rows,ids,start} = controls(ui);
  await search.fill('no-such-district');
  await dialog.getByText(tr('일치하는 시군이 없어요','No matching districts')).waitFor();
  await search.fill(query);
  await gangneung.waitFor();
  assert.equal(await rows.count(),0,'late Jeju response replaced search results');
  assert.equal(net.count(path),1);
  net.once(path,()=>({status:503,body:'offline'}));
  await gangneung.tap();
  const retry = btn(tr('다시 시도','Retry'));
  await retry.waitFor();
  await layout();
  assert.equal((await saved()).passTrip,undefined);
  await retry.tap();
  await rows.first().waitFor();
  assert.equal(net.count(path),3);
  assert.ok((await ids()).every(id=>id.startsWith('rel-q42056-')));
  await layout();
  await btn(tr('도 전체 보기','Show province')).tap();
  await rows.first().waitFor();
  const order = dialog.getByRole('combobox');
  assert.equal(await order.inputValue(),'near');
  await order.selectOption('short');
  const distances = (await rows.allInnerTexts()).map(s=>Number(s.match(/([\d.]+) km$/)[1]));
  assert.deepEqual(distances,[...distances].sort((a,b)=>a-b));
  await order.selectOption('daily');
  assert.match(await dialog.innerText(),/2027-01-31/);
  const first = await ids();
  assert.equal(first.length,6);
  await btn(tr('다음 ›','Next ›')).tap();
  assert.equal(new Set([...first,...await ids()]).size,12);
  await btn(tr('‹ 이전','‹ Previous')).tap();
  assert.deepEqual(await ids(),first);
  await layout();
  await btn(tr('‹ 마을 우편 배달','‹ Village mail')).tap();
  await search.fill(query);
  await gangneung.tap();
  await rows.first().waitFor();
  const id = (await ids())[0];
  await rows.first().tap();
  const stops = await dialog.locator('li').count();
  assert.ok(stops>=2);
  await layout();
  await start.tap();
  await ui.closed();
  const trip = {id,category:'relay',index:0};
  assert.deepEqual((await saved()).passTrip,trip);
  await page.evaluate(()=>passTest.visit(1000));
  assert.deepEqual((await saved()).passTrip,trip);
  await page.evaluate(()=>passTest.visit());
  assert.deepEqual((await saved()).passTrip,{...trip,index:1});
  return {id,stops};
}

export async function resume(ui,{id,stops},path) {
  const {page,net,boot,saved,open,btn,closed} = ui;
  const target = await page.evaluate(()=>passTest.G.map.dest);
  assert.ok(target);
  const count = net.count(path);
  await page.reload();
  await boot();
  await open();
  const next = btn(/^(다음 목적지 표시|Show next stop)/);
  await next.waitFor();
  assert.equal(net.count(path),count+1);
  assert.deepEqual(await page.evaluate(()=>passTest.G.map.dest),target);
  await next.tap();
  await closed();
  for (let i=1;i<stops;i++) {
    assert.deepEqual((await saved()).passTrip,{id,category:'relay',index:i});
    await page.evaluate(()=>passTest.visit());
  }
  const state = await saved();
  assert.equal(state.passTrip,undefined);
  assert.deepEqual(state.passMail,[id]);
  assert.ok(!state.passStamps?.includes(id));
}

export async function replay(ui,{id,stops}) {
  const {page,net,boot,saved,open,btn,tr,search,dialog} = ui;
  const {gangneung,query,rows,ids,toggle,start} = controls(ui);
  await page.reload();
  const before = net.requests.length;
  await boot();
  assert.ok(!net.requests.slice(before).some(p=>p.includes('/regional-pass/')));
  await open();
  await btn(tr('마을 우편 배달','Village mail')).tap();
  await search.fill(query);
  await gangneung.tap();
  await rows.first().waitFor();
  async function allPages() {
    const all = await ids();
    const next = btn(tr('다음 ›','Next ›'));
    while (await next.count()) {
      await next.tap();
      const pageIds = await ids();
      assert.ok(pageIds.length && pageIds.every(key=>!all.includes(key)));
      all.push(...pageIds);
    }
    return all;
  }
  const available = await allPages();
  assert.equal(available.at(-1),id);
  const completed = dialog.locator('[data-mail="'+id+'"]');
  assert.match(await completed.innerText(),/^✓/);
  await toggle.tap();
  assert.deepEqual(await allPages(),available.slice(0,-1));
  await dialog.locator('button[aria-pressed=true]').tap();
  assert.deepEqual(await allPages(),available);
  await completed.tap();
  await start.tap();
  await ui.closed();
  for (let i=0;i<stops;i++) await page.evaluate(()=>passTest.visit());
  assert.deepEqual((await saved()).passMail,[id]);
  assert.equal((await saved()).passTrip,undefined);
}

// Exercise real links for every province. A successful response for an
// adjacent region must not silently render the wrong district on screen.
export async function provinces(ui,regions,pack) {
  const {page,open,net,btn,tr,dialog,layout,closed,saved,boot} = ui;
  const {rows,ids,start} = controls(ui);
  const previous = (await saved()).passMail;
  await open();
  await btn(tr('마을 우편 배달','Village mail')).tap();
  // Jeju has hyphenated district IDs and needs an end-to-end restore check.
  const mainland = regions.filter(r=>r.id!=='jj');
  const jeju = regions.find(r=>r.id==='jj');
  for (const region of [...mainland,jeju]) {
    const before = net.requests.length;
    await btn(tr(region.name,region.en)+' - '+region.count+' ›').tap();
    await rows.first().waitFor();
    await layout();
    assert.deepEqual(net.requests.slice(before).filter(p=>p.startsWith(pack)),[pack+region.id+'.json']);
    const visible = await ids();
    assert.equal(visible.length,Math.min(region.count,6));
    assert.ok(visible.every(id=>region.districts.some(d=>id.startsWith('rel-'+d.id+'-'))));
    if (region!==jeju) await btn(tr('‹ 마을 우편 배달','‹ Village mail')).tap();
  }
  await rows.first().tap();
  const stops = await dialog.locator('li').count();
  await start.tap();
  await closed();
  await page.evaluate(()=>passTest.visit());
  const trip = (await saved()).passTrip;
  assert.match(trip.id,/^rel-jj-(jeju|seogwipo)-/);
  assert.equal(trip.index,1);
  const target = await page.evaluate(()=>passTest.G.map.dest);
  net.once(pack+'jj.json',()=>({contentType:'application/json',body:'[]'}));
  await page.reload();
  await boot();
  await open();
  const retry = btn(tr('다시 시도','Retry'));
  await retry.waitFor();
  assert.deepEqual((await saved()).passTrip,trip);
  assert.ok(!await page.evaluate(()=>passTest.G.map.dest));
  await retry.tap();
  const next = btn(/^(다음 목적지 표시|Show next stop)/);
  await next.waitFor();
  assert.deepEqual(await page.evaluate(()=>passTest.G.map.dest),target);
  await next.tap();
  await closed();
  for (let i=1;i<stops;i++) await page.evaluate(()=>passTest.visit());
  assert.deepEqual((await saved()).passMail,[...previous,trip.id]);
  assert.equal((await saved()).passTrip,undefined);
}
