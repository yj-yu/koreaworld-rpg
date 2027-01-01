// Optional activities inside the regular campaigns have separate lifetimes.
// Use real input here to cover keyboard activation, a phone viewport and
// returning to a half-completed board after an unrelated practice session.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {chromium} from 'playwright';
import {bookKey} from '../../../public/journey/thirty/book.js';
import {serve} from '../seoul-coop/fixture.mjs';
import {enter,fits,profiles,selectors} from './scenario.mjs';

const root = resolve(process.argv[2] || '.');
const server = await serve(root);
const browser = await chromium.launch();
const errors = [];
const nav = id=>'[data-thirty="'+id+'"]';
const read = page=>page.evaluate(key=>localStorage.getItem(key),bookKey);

async function activate(page,selector) {
  const button = page.locator(selector).first();
  await button.waitFor({state:'visible'});
  assert.ok(await button.isEnabled(),selector);
  await button.focus();
  assert.ok(await button.evaluate(el=>el===document.activeElement));
  await button.press('Enter');
}

async function enterLab(page,game) {
  await activate(page,nav(game));
  const pick = selectors(game);
  await page.waitForSelector(pick('hint'));
  await fits(page,game);
  return id=>activate(page,pick(id));
}

async function leave(page,game) {
  await activate(page,nav('back'));
  const card = page.locator(nav(game));
  await card.waitFor();
  assert.ok(await card.evaluate(el=>el===document.activeElement));
  assert.equal(await page.locator('.ts-activity').count(),0);
}

async function testLesson(page,game,lesson,actions,back) {
  const run = await enterLab(page,game);
  await run('hint');
  await run(game==='transfer'?'apply':'go');
  const original = await read(page);
  const key = '0/'+game+'/0';
  const stored = JSON.parse(original);
  assert.ok(stored.drafts[key]);
  assert.ok(!stored.records[key]);
  await run(lesson);
  await fits(page,lesson);
  for (const action of actions) {
    await run(action);
    assert.equal(await read(page),original);
  }
  await run(back);
  assert.equal(await read(page),original);
  await leave(page,game);
  assert.equal(await read(page),original);
}

async function tutorials(page) {
  await testLesson(page,'transfer','learn',['answer-15','answer-10','answer-20'],'back');
  await testLesson(page,'dispatch','tutorial',[],'leave');
  await testLesson(page,'cabin','practice',[],'leave');
  const state = JSON.parse(await read(page));
  assert.equal(Object.keys(state.drafts).length,3);
  assert.deepEqual(state.records,{});
}

async function signs(page) {
  const run = await enterLab(page,'signs');
  await run('hint');
  await run('apply');
  const original = await read(page);
  const regular = JSON.parse(original).drafts['0/signs/0'];
  assert.ok(regular);
  await run('sandbox');
  await run('verify');
  await fits(page,'verification');
  const pick = selectors('signs');
  for (const id of ['play-now','play-hold']) {
    const test = page.locator(pick(id));
    assert.equal(await test.count(),1);
    assert.ok(await test.isEnabled());
  }
  await run('play-hold');
  await run('hint');
  await run('apply');
  assert.equal(await read(page),original);
  await leave(page,'signs');
  await enterLab(page,'signs');
  const restored = JSON.parse(await read(page)).drafts['0/signs/0'];
  assert.deepEqual(restored,regular);
  await leave(page,'signs');
}

async function diary(page) {
  const person = id=>activate(page,'.ts-people-'+id);
  await activate(page,nav('people'));
  await person('ask');
  await person('hold');
  await person('diary-open');
  const active = async()=>{
    const log = JSON.parse(await read(page));
    const story = log.drafts['0/people'];
    assert.equal(story.hold,true);
    const opened = story.diaries.filter(d=>d.open);
    assert.equal(opened.length,1);
    return opened[0];
  };
  for (let i=0;i<3;i++) {
    await page.locator('.ts-people-diary-goal').nth(i).press('Enter');
    await person('diary-find');
    await person('diary-pin');
    const draft = await active();
    assert.ok(Number.isInteger(draft.pins[i]));
  }
  const prior = await active();
  await leave(page,'people');
  await activate(page,nav('people'));
  await page.waitForSelector('.ts-people-diary-close');
  assert.deepEqual(await active(),prior);
  await fits(page,'reopened diary');
  await person('diary-close');
  await person('finish');
  const final = JSON.parse(await read(page));
  assert.equal(final.drafts['0/people'],undefined);
  assert.equal(final.stories[0].hold,true);
  assert.equal(final.stories[0].seen,8);
}

async function range(page) {
  assert.equal(await page.locator(nav('wait')).getAttribute('aria-pressed'),'true');
  await activate(page,nav('now'));
  const run = await enterLab(page,'timing');
  const slider = page.locator('.tw-range');
  assert.equal(await slider.inputValue(),'17');
  await slider.press('ArrowLeft');
  await run('probe');
  await run('start');
  await slider.press('ArrowRight');
  await slider.press('ArrowRight');
  await run('probe');
  await run('end');
  await run('check');
  await run('edge-start');
  await fits(page,'observed boundary');
  const key = '0/timing/0';
  const draft = JSON.parse(await read(page)).drafts[key];
  assert.equal(draft.checked,true);
  assert.equal(draft.cursor,15);
  assert.equal(draft.total,0);
  await run('finish');
  const log = JSON.parse(await read(page));
  assert.equal(log.records[key].seconds,0);
  assert.equal(log.drafts[key],undefined);
  assert.equal(log.stories[0].hold,true);
}

try {
  const [width,height,touch] = profiles[process.env.THIRTYPHONE || 'landscape'];
  const page = await browser.newPage({
    viewport:{width,height},
    isMobile:touch,
    hasTouch:touch,
    reducedMotion:'reduce'
  });
  page.on('pageerror',error=>errors.push(error.message));
  const entry = await enter(page,server.url,true);
  await entry.click();
  await activate(page,nav('day-0'));
  for (const check of [tutorials,signs,diary,range]) {
    if (process.env.THIRTY_SKIP?.split(',').includes(check.name)) continue;
    await check(page);
    assert.deepEqual(errors,[]);
    console.log('Passed',check.name);
  }
  await page.keyboard.press('Escape');
  await page.waitForSelector('#thirty',{state:'detached'});
  assert.ok(await entry.isVisible());
} finally {
  await browser.close();
  server.close();
}
