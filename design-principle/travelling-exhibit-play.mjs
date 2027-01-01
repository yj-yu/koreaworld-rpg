// Companion to travelling-exhibit.mjs. The page owns every state change.
// Use a fresh browser context per screenshot set to avoid prior openings.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {museumRows, sources} from '../public/journey/museum-directory-core.js';
import {makeSites, seedFor, signature, keyFor} from '../public/journey/exhibit/programme.js';
import {brief, artifacts} from '../public/journey/exhibit/collection.js';
import {trios, inspect} from '../public/journey/exhibit/collection-puzzle.js';
import {manifest} from '../public/journey/exhibit/transit-core.js';
import {chooseHall} from '../public/journey/exhibit/layout-halls.js';
import {hint} from '../public/journey/exhibit/layout-rules.js';
import {planOpening, analyse, visitor} from '../public/journey/exhibit/attendance.js';

const province = '대전';
const key = 'seoulworld-rpg.exhibitions.v1.' + province;
const selector = '#touring-exhibit';
const sample = JSON.parse(readFileSync(sources.find(s => s[0] === province)[2]));
// Same projection as the visual scenario, centred on the Daejeon venue.
const project = (lat,lon) => [(lon-127.35698)*90000,(36.368281-lat)*111000];
const rows = museumRows(sample,province,{x:0,z:0},project,name => name);
const sites = makeSites(rows,sample.rows);

export async function play({page, capture, en=false, level=1}) {
  assert.ok([1,2,3].includes(level));
  const t = (ko,english) => en ? english : ko;
  const view = page.locator(selector);
  const read = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
  const click = name => view.getByRole('button',{name,exact:typeof name === 'string'}).click({timeout:5000});
  async function shot(name) {
    await view.evaluate(async el => {
      el.scrollTop = 0;
      await document.fonts.ready;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    await capture(name,selector);
  }
  async function stage(index) {
    const {active} = await read();
    assert.ok(active);
    assert.equal(active.level,level);
    assert.equal(active.version,signature(sites));
    assert.deepEqual(active.scores,Array(index).fill(3));
    assert.match(await view.locator('section > h2').innerText(),new RegExp('^' + (index+1) + '/4'));
    return {...active,seed:seedFor(active)};
  }
  async function resume() {
    const before = await read();
    assert.ok(before.active.saved);
    await click(t('‹ 기획실','‹ Studio'));
    await click(/^(이어서 기획|Continue) \//);
    assert.deepEqual(await read(),before);
  }
  const directory = page.locator('#museum-directory');
  assert.equal(await directory.locator('.md-bar select').first().inputValue(),province);
  await directory.getByRole('button',{name:/순회 전시 기획단|touring|travelling|traveling/i}).click({timeout:5000});
  await view.locator('.ex-stack').waitFor({timeout:5000});
  await shot('studio');
  await click(t('새 전시 기획','Plan a show'));
  await view.locator('.ex-index .ex-stack > button').first().click();
  const hostName = await view.locator('section > h2').innerText();
  await view.getByLabel(t('전시 주제','Themes'),{exact:true}).selectOption('art');
  await view.getByLabel(t('난이도','Difficulty'),{exact:true}).selectOption(String(level));
  // Scope the deterministic draw to the actual planning click. The game's
  // own handlers still create the draft and derive all four stage seeds.
  const start = view.getByRole('button',{name:t('기획 시작','Start planning')});
  await start.evaluate(button => button.addEventListener('click',() => {
    const random = Math.random;
    Math.random = () => 0.375;
    setTimeout(() => { Math.random = random; },0);
  },{capture:true,once:true}));
  await start.click();
  const collection = await stage(0);
  assert.equal((await read()).active.seed,1610612736);
  assert.equal(collection.theme,'art');
  const puzzle = brief(collection.theme,level,collection.seed);
  const valid = trios(puzzle.cards).filter(group => inspect(puzzle,group.map(c => c.id)).correct);
  assert.equal(valid.length,1);
  const cards = valid[0];
  for (const [i,card] of cards.entries()) {
    await click(new RegExp('^' + card.id + ' '));
    if (!i) await resume();
  }
  await click(t('선정안 검토','Check selection'));
  await shot('collection');
  await click(t('전시품 확정','Confirm exhibits'));

  const transit = await stage(1);
  assert.deepEqual(transit.items,cards.map(c => c.code));
  const host = sites.find(s => s.id === transit.venue);
  const job = manifest({...transit,host,sites});
  for (const [i,id] of job.best.order.entries()) {
    await click(new RegExp('^' + 'HABCDE'[id] + ' /'));
    if (!i) await resume();
    if (i === 1) await shot('transit');
  }
  await click(t('전시품 인계','Hand over exhibits'));

  const layout = await stage(2);
  const room = chooseHall(level,layout.seed);
  const cases = [-1,-1,-1];
  for (let i = 0; i < 3; i++) {
    const {piece,p} = hint(room,cases);
    assert.equal(piece,i);
    const coord = 'ABCDE'[p % room.width] + (1 + Math.floor(p / room.width));
    await click(new RegExp('^' + coord + ' /'));
    cases[piece] = p;
    if (!i) await resume();
  }
  await click(t('동선 확인','Walk route'));
  await click(t('다음 걸음','Next step'));
  await shot('layout');
  await click(/^(개관하기|Open gallery) ★★★/);

  const opening = await stage(3);
  const groups = planOpening(opening.seed,level);
  const {order} = analyse(groups);
  for (const [i,id] of order.entries()) {
    await click(t('다음 팀으로','Guide next') + ' / ' + visitor(groups[id].id,en).name);
    if (!i) await resume();
    if (i === 1) await shot('audience');
  }
  await click(/^(개관 확정|Open the show) \/ ★★★/);
  const final = await read();
  assert.equal(final.active,null);
  const [entry] = final.history;
  assert.equal(keyFor(entry),keyFor(opening));
  assert.deepEqual(entry.scores,[3,3,3,3]);
  const verify = async () => {
    assert.equal(await view.locator('.ex-cover h2').innerText(),hostName);
    assert.deepEqual(await view.locator('.ex-cover li').allTextContents(),artifacts(entry.items,en));
    assert.match(await view.innerText(),/12\/12/);
  };
  await verify();
  await shot('report');
  for (const [name,button] of [['labels',t('분실된 설명표','Lost labels')], ['packing',t('전시품 포장 공방','Packing workshop')]]) {
    await click(button);
    await view.locator('section > div button').first().waitFor();
    await shot(name);
    await click(t('‹ 전시로','‹ Back to show'));
    await verify();
    assert.deepEqual(await read(),final);
  }
  await click(t('전시 도록','Show archive'));
  await view.locator('.ex-index > button').first().click();
  await verify();
  await page.reload({waitUntil:'domcontentloaded'});
  assert.deepEqual(await read(),final);
  return entry;
}
