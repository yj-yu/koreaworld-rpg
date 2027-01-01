import assert from 'node:assert/strict';

export const profiles={
  pc:[1280,720,false],
  mobile:[390,844,true],
  landscape:[844,390,true]
};
const device=process.env.LIGHT_DEVICE;
export const views=device?{[device]:profiles[device]}:profiles;
const halls=['mirror','shadow','color','camera','water','sun','waves','motion'];
const choices=[
  [2,7,5],[3,5,5],[4,7,5],[3,2,4],
  [3,4,5],[2,4,6],[6,7,6],[5,3,7]
];
const parts=['terrace','canal','screen','finale'];
const allGroups={
  lobby:['directory','home','ticket','notes'],
  ...Object.fromEntries(halls.map(name=>[name,[name,...[0,1,2].map(n=>name+n),name+'-studio']])),
  night:['programme',...parts],
  record:['exposure','complete','return']
};
const filter=process.env.LIGHT_VIEWS?.split(',');
export const groups=Object.fromEntries(Object.entries(allGroups).filter(([name])=>!filter||filter.includes(name)));
const dialog='#kw-light';
const back='.lw-head button:first-child';
const lobby='.lw-grid';
const room='.lw-benches';
const frame='.lw-screen';
const actions='.lw-actions button';
const cells='.lw-levels button';
const ready='.lw-screen > :is(div,section,article,p,h3)';

async function fits(page,name,en) {
  const result=await page.locator('.lw-body').evaluate(el=>({
    width:el.clientWidth,
    scroll:el.scrollWidth,
    korean:/[가-힣]/.test(el.innerText),
    text:el.innerText.slice(0,100)
  }));
  assert.ok(result.scroll<=result.width+1,name+' '+JSON.stringify(result));
  if(en) assert.ok(!result.korean,name+' '+result.text);
}

export async function run({page,side,url,capture}) {
  page.setDefaultTimeout(45000);
  const en=process.env.LIGHT_LANGUAGE==='en';
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',e=>{if(e.type()==='error') errors.push(e.text().slice(0,180))});
  await page.goto(url+(en?'?en':''));
  await page.selectOption('#q-city-section','play');
  await page.waitForSelector('#quest-modal button');
  await page.evaluate(()=>document.fonts.ready);
  if(side==='before') {
    // No workshop exists here. Its launch point is the pre-change baseline.
    for(const name of Object.values(groups).flat()) await capture(name,'#quest-modal');
    return;
  }
  async function snap(name) {
    await page.waitForSelector(ready);
    await fits(page,name,en);
    await capture(name,dialog);
  }
  const entry=page.getByText(en?'Visit the light workshop':'빛 작업실 입장',{exact:true}).first();
  await entry.waitFor();
  if(groups.lobby) await capture('directory','#quest-modal');
  await entry.click();
  await page.waitForSelector(lobby);
  if(groups.lobby) {
    await snap('home');
    await page.locator(actions).nth(1).click();
    await page.locator('.lw-path button').first().click();
    await page.waitForSelector('#lw-code');
    await snap('ticket');
    await page.click(back);
    await page.locator(actions).nth(2).click();
    await snap('notes');
    await page.click(back);
  }
  for(const [i,name] of halls.entries()) {
    if(!groups[name]) continue;
    const card=page.locator('.lw-grid article').nth(i);
    await card.locator('button').first().click();
    await snap(name);
    for(const [mode,level] of choices[i].entries()) {
      await page.locator(cells).nth(8*mode+level).click();
      await snap(name+mode);
      await page.click(back);
      await page.waitForSelector(room);
    }
    await page.locator(actions).first().click();
    await snap(name+'-studio');
    await page.click(back);
    await page.click(back);
    await page.waitForSelector(lobby);
  }
  if(groups.night) {
    await page.locator(actions).last().click();
    await page.waitForSelector('.opening');
    await snap('programme');
    for(const [part,name] of parts.entries()) {
      await page.locator('.lw-part button').nth(part*4+1).click();
      await snap(name);
      await page.click(back);
      await page.waitForSelector('.opening');
    }
    await page.click(back);
  }
  if(groups.record) {
    await page.locator('.lw-grid article').nth(3).locator('button').first().click();
    await page.locator(cells).first().click();
    await page.locator('.photo-lab select').first().selectOption('12');
    await snap('exposure');
    await page.locator('.photo-lab .primary').click();
    await page.waitForSelector('.lw-win button');
    await snap('complete');
    await page.keyboard.press('Escape');
    await page.waitForSelector(dialog,{state:'detached'});
    await entry.click();
    await page.waitForSelector(lobby);
    await snap('return');
  }
  await page.keyboard.press('Escape');
  await page.waitForSelector(dialog,{state:'detached'});
  assert.ok(await page.locator('#quest-modal').isVisible());
  assert.deepEqual(errors,[]);
}
