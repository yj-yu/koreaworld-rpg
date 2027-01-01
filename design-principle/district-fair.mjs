export async function calendar(page,url) {
  await page.goto(new URL('/journey/culture-calendar.js',url).href);
  await page.setContent('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body>');
  await page.evaluate(async () => {
    const {openCultureCalendar} = await import('/journey/culture-calendar.js');
    await openCultureCalendar({cities:[],position:{x:0,z:0},mark(){},travel(){}});
  });
  const filters = page.locator('#culture-calendar select');
  await filters.first().selectOption('대전');
  await filters.nth(1).selectOption('대전 유성구');
  await page.evaluate(() => document.fonts.ready);
}
const venues = {
  stage:['cast','rain','cues','lights'].map(s=>'[data-scene="'+s+'"]'),
  kitchen:['menu','stove','rush','crates','report'].map(s=>'.fk-'+s),
  parade:[1,2,3].map(i=>'.lp-night [data-act="'+i+'"]'),
  backstage:['story','props','blocking','deduction','ending'].map(s=>'.fair-mystery[data-scene="'+s+'"]'),
  garden:['beds','water','harvest','baskets','report'].map(s=>'.fg-'+s),
  craft:[1,2,3].map(i=>'.clay-shop [data-act="'+i+'"]'),
  crew:['[data-duty="0"]'],
};
const controls = {
  stage:['[data-stage-act=next]','[data-stage-act=apply]','[data-stage-act=hint]'],
  kitchen:['[data-fk=finish]','[data-fk=next]','[data-fk-suggest]','[data-fk=hint]'],
  parade:['[data-parade=next]','[data-parade=take]','[data-parade=hint]'],
  backstage:['[data-theatre-act=next]','[data-theatre-act=apply]','[data-theatre-act=hint]','[data-theatre-act=perspective-0]','[data-theatre-act=ending-0]'],
  garden:['[data-fg=finish]','[data-fg=next]','[data-fg-suggest]','[data-fg=hint]'],
  craft:['[data-craft=next]','[data-craft=take]','[data-craft=hint]'],
  crew:['[data-crew=finish]','[data-crew=apply]','[data-crew=hint]'],
};
const scenes=['studio','road','route','map',...Object.entries(venues).flatMap(([key,steps])=>steps.map((_,i)=>key+'-'+(i+1))),'stamp','poster','vessel','album'];

// Follow only controls available to a player. Every hint uses the same
// scoring and turn logic as a tap. Do not seed the save or set scores.
export async function play(page,capture,level=1,extras=false) {
  const id='#district-fair';
  const view=page.locator(id);
  const act=key=>view.locator('[data-fair="'+key+'"]').click({timeout:4000});
  const enter=()=>page.locator('#open-district-fair').click();
  const shot=async name=>{
    await view.evaluate(async node=>{
      node.scrollTop=0;
      await document.fonts.ready;
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      if (node.scrollWidth>node.clientWidth+1) throw Error('Festival overflow: '+node.scrollWidth+' / '+node.clientWidth);
    });
    await capture(name,id);
  };
  await enter();
  await act('level'+level);
  await shot('studio');
  await act('road');
  await shot('road');
  for (let i=0;i<3+level;i++) {
    await view.locator('[data-road=hint]').click();
    await view.locator('[data-road=stop][aria-pressed=true]').click();
  }
  await shot('route');
  await view.locator('[data-road=exit]').click();
  await act('start');
  await shot('map');
  async function visit(key) {
    await act(key);
    for (const [i,selector] of venues[key].entries()) {
      await view.locator(selector).first().waitFor({timeout:4000});
      await shot(key+'-'+(i+1));
      await view.evaluate((node,[selector,controls])=>{
        let turns=0;
        while (node.querySelector(selector)) {
          if (selector.includes('clay-shop') && selector.includes('"3"') && node.querySelector('[data-craft="next"]')) break;
          const button=controls.map(css=>node.querySelector(css+':not(:disabled)')).find(Boolean);
          if (!button || ++turns>140) throw Error('Stuck on '+selector+' / '+node.innerText.slice(-300));
          button.click();
        }
      },[selector,controls[key]]);
      if (key==='craft' && i===2) {
        await shot('vessel');
        await view.locator('[data-craft=next]').click();
      }
    }
  }
  for (const key of ['stage','kitchen','parade']) {
    await visit(key);
    if (key==='stage') await shot('stamp');
    await act('next');
    await view.locator('.md-header button').click();
    await enter();
    await act('continue');
    if (!await view.locator('[data-fair="'+key+'"]').isDisabled()) throw Error('Lost venue');
  }
  await visit('crew');
  await shot('poster');
  const mark=await view.locator('progress').getAttribute('value');
  if (Number(mark)<4) throw Error('Missing result');
  if (extras) {
    for (const key of ['backstage','garden','craft']) {
      await visit(key);
      await act('return');
      if (mark!==await view.locator('progress').getAttribute('value')) throw Error('Workshop changed rating');
    }
  }
  await act('album');
  await shot('album');
  await act('poster');
  if (mark!==await view.locator('progress').getAttribute('value')) throw Error('Poster score changed');
}
export async function run({page,url,capture,side}) {
  await calendar(page,url);
  await capture('calendar','#culture-calendar');
  if (side==='after') return play(page,capture,1,true);
  for (const name of scenes) await capture(name,'#culture-calendar');
}
