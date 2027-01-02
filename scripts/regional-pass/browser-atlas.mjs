import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {mobile,publicAssets} from './browser-harness.mjs';

const require = createRequire(import.meta.url);
const {chromium} = require(process.env.PLAYWRIGHT_PACKAGE || 'playwright');
const read = publicAssets(resolve('public'));
const prefix = '/data/regional-pass/';
const index = prefix+'atlas.json';
const packs = ui=>ui.net.requests.filter(p=>p.startsWith(prefix));

async function directory(ui) {
  const {dialog,btn,tr,open,layout,net} = ui;
  await open();
  assert.equal(packs(ui).length,0);
  const stamps = btn(tr('지역별 도장','Regional stamps'));
  net.once(index,()=>({status:503,body:'offline'}));
  await stamps.tap();
  await btn(tr('다시 시도','Retry')).tap();
  const search = dialog.getByRole('searchbox');
  await search.waitFor();
  await layout();
  assert.deepEqual(packs(ui),[index,index]);
  const areas = dialog.locator('[data-area]');
  assert.equal(await areas.count(),6);
  await btn(tr('다음','Next')).tap();
  await btn(tr('이전','Previous')).tap();
  await search.fill('Goseong');
  assert.equal(await areas.count(),2);
  await search.fill('강원 고성');
  assert.equal(await areas.count(),1);
  await search.fill('never matches');
  assert.equal(await areas.count(),0);
  await btn(tr('검색 조건 초기화','Clear filters')).tap();
  assert.equal(await areas.count(),6);
  const province = dialog.getByLabel(tr('시도','Province'),{exact:true});
  await province.selectOption('강원');
  const type = dialog.getByLabel(tr('도장 필터','Stamp filter'),{exact:true});
  await type.selectOption('multi');
  await search.fill('Pyeongchang');
  assert.equal(await areas.count(),1);
  await btn(tr('가까운 출발점','Nearest start')).tap();
  await areas.first().tap();
  await layout();
  assert.deepEqual(packs(ui),[index,index]);
  const choices = dialog.locator('[data-choice]');
  assert.equal(await choices.count(),6);
  await btn(tr('다음','Next')).tap();
  assert.ok(await choices.count()>0);
  assert.ok(await choices.count()<=6);
  await btn(tr('이전','Previous')).tap();
  const bus = dialog.locator('[data-choice^="transit-extra-"]').first();
  const expectedId = await bus.getAttribute('data-choice');
  const routeFile = prefix+'transit-bus.json';
  net.once(routeFile,()=>({status:503,body:'offline'}));
  await bus.tap();
  await btn(/Retry|다시 시도/).waitFor();
  await bus.tap();
  await btn(tr('지도에 표시하고 출발','Start on map')).waitFor();
  await layout();
  assert.deepEqual(packs(ui),[index,index,routeFile,routeFile]);
  await btn(/☆/).tap();
  await btn(/^‹ /).tap();
  assert.match(await bus.innerText(),/★/);
  await bus.tap();
  await btn(tr('지도에 표시하고 출발','Start on map')).tap();
  await ui.closed();
  assert.equal((await ui.saved()).passTrip.id,expectedId);
  assert.equal(packs(ui).length,4);
  return expectedId;
}

async function checkpointRecovery(ui) {
  const {dialog,btn,tr,open,net,close} = ui;
  await open();
  await btn(tr('지역별 도장','Regional stamps')).tap();
  const search = dialog.getByRole('searchbox');
  await search.fill('Pyeongchang');
  await dialog.locator('[data-area]').tap();
  const bus = dialog.locator('[data-choice^="transit-extra-"]').first();
  const busId = await bus.getAttribute('data-choice');
  await bus.tap();
  await btn(/☆|★/).waitFor();
  await btn(/^‹ /).tap();
  await btn(/^‹ /).tap();
  const failed = prefix+'heritage-tourism.json';
  net.once(failed,()=>({status:503,body:'offline'}));
  const before = packs(ui).length;
  await btn(tr('경유지나 여행 이름으로 찾기','Find by checkpoint or journey')).tap();
  await btn(tr('다시 시도','Retry')).tap();
  await dialog.locator('[data-choice]').first().waitFor();
  assert.equal(await search.inputValue(),'Pyeongchang');
  const requests = packs(ui).slice(before);
  assert.equal(requests.filter(file=>file===failed).length,2);
  assert.equal(requests.filter(file=>file.endsWith('transit-bus.json')).length,0);
  assert.equal(requests.length,5,'three loaded packs, one failed pack and its retry');
  assert.equal(await dialog.locator('[data-choice="'+busId+'"]').count(),1);
  await close();
}

async function follow(ui,id) {
  const {open,btn,tr,layout,dialog,page,saved,close} = ui;
  await open();
  const sheet = btn(tr('남은 여정 보기','Remaining journey'));
  await sheet.tap();
  const refresh = btn(tr('위치 새로고침','Update position'));
  await refresh.waitFor();
  await layout();
  const current = dialog.locator('li[aria-current="step"]');
  const first = await current.innerText();
  const original = await saved();
  await page.evaluate(()=>{
    const {G} = passTest;
    G.st.pos = {x:G.map.dest.x,z:G.map.dest.z};
  });
  await refresh.tap();
  await dialog.getByText(/Within reach|도착 반경 안/).waitFor();
  assert.deepEqual((await saved()).passTrip,original.passTrip);
  await page.evaluate(()=>passTest.visit());
  await refresh.tap();
  assert.notEqual(await current.innerText(),first);
  assert.equal((await saved()).passTrip.index,1);
  await close();
  await page.evaluate(()=>{
    for (let i=0;i<6 && passTest.saved().passTrip;i++) passTest.visit();
  });
  assert.ok((await saved()).passStamps.includes(id));
  await open();
  await btn(tr('지역별 도장','Regional stamps')).tap();
  const type = dialog.getByLabel(tr('도장 필터','Stamp filter'),{exact:true});
  await type.selectOption('started');
  const match = dialog.locator('[data-area]');
  assert.equal(await match.count(),1);
  assert.equal(await match.getAttribute('data-area'),'강원 평창군');
  await type.selectOption('saved');
  await match.tap();
  await layout();
  await close();
}

async function linked(ui) {
  const {btn,tr,dialog,saved,layout} = ui;
  await ui.open();
  await ui.section('delivery');
  await ui.load.tap();
  await dialog.getByRole('status').filter({hasText:await ui.deliveryCount()}).waitFor();
  await ui.search.fill('전남');
  await ui.cards.first().tap();
  await btn(tr('연결 코스 추천','Plan onward')).tap();
  const days = dialog.getByLabel(tr('계획 일수','Days'),{exact:true});
  await days.selectOption('31');
  await dialog.getByLabel(tr('코스 간 거리','Max gap'),{exact:true}).selectOption('60');
  await dialog.getByLabel(tr('코스 수','Routes'),{exact:true}).selectOption('2');
  await layout();
  await btn(tr('일정 저장','Save plan')).tap();
  const remove = btn(tr('목록에서 삭제','Remove'));
  assert.equal(await remove.count(),2);
  const plan = (await saved()).passPlan;
  assert.equal(plan.category,'delivery');
  assert.equal(plan.ids.length,2);
  assert.deepEqual(Object.keys(plan).sort(),['category','ids']);
  await ui.close();
  await ui.open();
  await btn(/Saved plan|저장한 일정/).tap();
  await remove.first().tap();
  assert.deepEqual((await saved()).passPlan.ids,plan.ids.slice(1));
  await remove.first().tap();
  assert.equal((await saved()).passPlan,undefined);
  await ui.close();
}

async function chooseWhileLoading(ui) {
  const {btn,tr,dialog,net} = ui;
  const file = prefix+'transit-bus.json';
  const count = net.count(file);
  await ui.open();
  await btn(tr('지역별 도장','Regional stamps')).tap();
  await dialog.getByRole('searchbox').fill('평ㅊ');
  await dialog.locator('[data-area]').tap();
  const buses = dialog.locator('[data-choice^="transit-extra-"]');
  const abandoned = net.pause(file);
  try {
    await buses.first().tap();
    await abandoned.started;
    const failed = ui.page.waitForEvent('requestfailed',r=>new URL(r.url()).pathname===file);
    await btn(/^‹ /).tap();
    await failed;
  } finally {
    abandoned.release();
  }
  await dialog.locator('[data-area]').tap();
  const gate = net.pause(file);
  const selected = await buses.nth(1).getAttribute('data-choice');
  try {
    await buses.first().tap();
    await gate.started;
    await buses.nth(1).tap();
  } finally {
    gate.release();
  }
  await btn(tr('연결 코스 추천','Plan onward')).tap();
  await dialog.locator('select').first().waitFor();
  assert.equal(net.count(file),count+2,'one cancelled, one shared by both routes and planning');
  await btn(/^1\. /).tap();
  await btn(tr('지도에 표시하고 출발','Start on map')).tap();
  await ui.closed();
  assert.equal((await ui.saved()).passTrip.id,selected,'the most recent choice wins');
}

const browser = await chromium.launch({headless:true});
try {
  for (const [language,width] of [['ko',320],['en',390]]) {
    const ui = await mobile(browser,read,language,width);
    try {
      const id = await directory(ui);
      await checkpointRecovery(ui);
      await follow(ui,id);
      await linked(ui);
      await chooseWhileLoading(ui);
      ui.net.verify();
      console.log(language,width,'directory, offline retry, directions, linked market plans passed');
    } catch (error) {
      console.error(await ui.dialog.allInnerTexts(),ui.net.errors,ui.net.requests.slice(-4));
      throw error;
    } finally {
      await ui.context.close();
    }
  }
} finally {
  await browser.close();
}
