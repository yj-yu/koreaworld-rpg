import assert from 'node:assert/strict';

export const profiles = {
  pc:[1280,720,false],
  mobile:[390,844,true],
  landscape:[844,390,true]
};
export const views = process.env.THIRTYPHONE ?
  {[process.env.THIRTYPHONE]:profiles[process.env.THIRTYPHONE]} : profiles;

export const groups = {
  log:['directory','home','evening','clocks','voices'],
  people:['people','reply','outcomes','diary','recorded'],
  lists:['compose','preview','share'],
  editor:['design','verification','custom'],
  transfer:['transfer','transfer-plan','transfer-done'],
  dispatch:['dispatch','dispatch-plan','dispatch-done'],
  platform:['platform','platform-plan','platform-done'],
  letters:['letters','letters-plan','letters-done'],
  repair:['repair','repair-plan','repair-done'],
  depot:['depot','depot-plan','depot-done'],
  studio:['studio','studio-plan','studio-done'],
  signs:['signs','signs-plan','signs-done'],
  timing:['timing','timing-plan','timing-done'],
  cabin:['cabin','cabin-plan','cabin-done']
};
const control = key=>'[data-thirty="'+key+'"]';

export async function enter(page,url,en) {
  page.setDefaultTimeout(20000);
  await page.goto(url+(en?'?en':''));
  await page.selectOption('#q-city-section','routes');
  await page.waitForSelector('#quest-modal button');
  await page.evaluate(()=>document.fonts.ready);
  return page.getByText(en?'Open the timetable':'운행 수첩 열기',{exact:true}).first();
}

export function selectors(game) {
  if (['letters','studio'].includes(game)) return id=>'.ts-'+game+'-'+id;
  const key = ['dispatch','platform','depot','cabin','timing'].includes(game) ? game : 'action';
  return id=>'[data-'+key+'="'+id+'"]';
}

export async function fits(page,where) {
  const size = await page.locator('#thirty .ts-page').evaluate(el=>({
    width:el.clientWidth,actual:el.scrollWidth,
    out:[...el.querySelectorAll('button')].filter(b=>b.offsetWidth &&
      b.getBoundingClientRect().right>el.getBoundingClientRect().right+1).map(b=>b.textContent.slice(0,30))
  }));
  assert.ok(size.actual<=size.width+1,where+' '+JSON.stringify(size));
}

export async function lab(page,game,snap=async()=>{}) {
  const select = selectors(game);
  const key = id=>page.locator(select(id)).first();
  const ready = async id=>await key(id).isVisible() && await key(id).isEnabled();
  async function click(id) {
    await key(id).click();
  }
  await page.click(control(game));
  await key('hint').waitFor();
  await snap(game);
  const auto = ['dispatch','depot','cabin'].includes(game);
  for (let i=0;i<70;i++) {
    if (game==='letters' && await ready('check')) {
      await click('check');
      break;
    }
    if (await ready('finish')) break;
    if (!auto || i===0) await click('hint');
    if (i===0) await snap(game+'-plan');
    await click(auto?'go':'apply');
  }
  await key('finish').scrollIntoViewIfNeeded();
  await snap(game+'-done');
  await click('finish');
  await page.waitForSelector(control('next'));
}

export async function run({page,side,url,capture}) {
  const en = process.env.THIRTYLANG==='en';
  const errors = [];
  page.on('pageerror',e=>errors.push(e.message));
  const open = await enter(page,url,en);
  if (side==='before') {
    // The previous revision has no subpages. Compare with their launch point.
    for (const name of Object.values(groups).flat()) await capture(name,'#quest-modal');
    return;
  }
  async function snap(name) {
    await fits(page,name);
    await capture(name,'#thirty');
  }
  await open.waitFor();
  await capture('directory','#quest-modal');
  await open.click();
  await page.waitForSelector(control('continue'));
  await snap('home');
  await page.click(control('day-0'));
  await snap('evening');
  await page.click(control('people'));
  await page.waitForSelector('.ts-people-ask');
  await snap('people');
  await page.click('.ts-people-ask');
  await snap('reply');
  await page.click('.ts-people-hold');
  await page.waitForSelector('.ts-people-finish');
  await snap('outcomes');
  await page.click('.ts-people-diary-open');
  await page.click('.ts-people-diary-find');
  await page.click('.ts-people-diary-pin');
  await page.click('.ts-people-diary-find');
  await snap('diary');
  await page.click('.ts-people-diary-close');
  await page.click('.ts-people-finish');
  await snap('recorded');
  for (const game of Object.keys(groups).slice(4)) {
    if (process.env.THIRTYONLY && !process.env.THIRTYONLY.split(',').includes(game)) continue;
    console.log('Playing',game);
    await lab(page,game,snap);
  }
  await page.click(control('signs'));
  await page.click('[data-action=sandbox]');
  await snap('design');
  await page.click('[data-action=verify]');
  await page.waitForSelector('[data-action=play-hold]');
  await snap('verification');
  await page.click('[data-action=play-hold]');
  await page.waitForSelector('[data-action=hint]');
  await snap('custom');
  await page.click(control('back'));
  await page.click(control('schedule'));
  await snap('compose');
  await page.locator('.ts-hub details summary').first().click();
  await page.click(control('list-preset-0'));
  await snap('preview');
  await page.click(control('list-accept'));
  await page.click(control('list-save'));
  await page.click(control('list-share'));
  await snap('share');
  await page.click(control('back'));
  await page.click(control('report'));
  await snap('clocks');
  await page.click(control('voices'));
  await snap('voices');
  await page.keyboard.press('Escape');
  await page.waitForSelector('#thirty',{state:'detached'});
  assert.ok(await page.locator('#quest-modal').isVisible());
  assert.deepEqual(errors,[]);
}
