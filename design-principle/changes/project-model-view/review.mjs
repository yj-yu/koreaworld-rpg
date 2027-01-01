// Both project directories must be served at the same subpath.
import assert from 'node:assert/strict';

export const views = {pc:[1440,900,false],mobile:[390,844,true],landscape:[844,390,true]};

export async function run({page, url, capture, side}) {
  const after=side==='after', errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const $=s=>page.locator(s);
  const action=name=>$('[data-model-action="'+name+'"]').click();
  const open=async (anchor,lang,query) => {
    // A same-language hash navigation reuses the document.
    if (after && await $('#model-room').isVisible()) {
      await action('close');
      await $('#model-room').waitFor({state:'hidden'});
    }
    await page.goto(url+'?lang='+lang+'#'+anchor,{waitUntil:'domcontentloaded'});
    await page.evaluate(()=>document.fonts.ready);
    if (query) {
      await $('#find').fill(query);
      await $('#find').blur();
      await $('#tile').waitFor();
      await $('#tile').evaluate(async el=>{
        const image = new Image();
        image.src = el.style.backgroundImage.split('"')[1];
        await image.decode();
      });
    }
    const target = anchor==='north' ? '.north-scenes' : '.atlas';
    await $(target).evaluate(el=>window.scrollBy({top:el.getBoundingClientRect().top-84,behavior:'instant'}));
    if (anchor==='north') {
      await $('.north-scenes img').evaluateAll(list=>Promise.all(list.map(el=>{el.loading='eager';return el.decode();})));
    } else {
      await $('landmark-atlas').evaluate(el=>el.shadowRoot.querySelector('img').decode());
    }
    await page.mouse.move(1,1);
  };
  const ready=async()=>{
    await $('#model-room[aria-busy=false] canvas').waitFor({timeout:40000});
    const [sx,sy] = await $('#model-room').evaluate(el=>[el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight]);
    assert.deepEqual([sx,sy],[0,0]);
  };
  const save=async name=>{
    await page.evaluate(()=>new Promise(f=>requestAnimationFrame(()=>requestAnimationFrame(f))));
    const paper=await page.addStyleTag({content:'html:root,html:root body{background:var(--paper,white)!important}'});
    try {await capture(name,'body');}
    finally {await paper.evaluate(el=>el.remove());}
  };
  await open('landmarks','ko','광화문');
  await save('gate-result');
  if (after) {
    await $('.atlas .model-launch').click();
    await ready();
  }
  await save('gate');
  if (after) await action('night');
  await save('gate-night');
  if (after) {
    await action('choose');
    await $('#model-search').fill('강남');
    await $('#model-choices button').first().waitFor();
  }
  await save('finder');
  await open('landmarks','en','Boutique Monaco');
  await save('tower-result');
  if (after) {
    await $('.atlas .model-launch').click();
    await ready();
    await page.keyboard.press('ArrowLeft');
  }
  await save('tower');
  await open('landmarks','ko','파고다타워');
  await save('pagoda-result');
  if (!after && await $('#site-title').textContent() !== '파고다타워') await $('#find').press('Enter');
  assert.equal(await $('#site-title').textContent(),'파고다타워');
  if (after) {
    await $('.atlas .model-launch').click();
    await ready();
    await action('night');
    for (let i=0;i<7;i++) await page.keyboard.press('ArrowRight');
  }
  await save('pagoda');

  await open('landmarks','ko','아라타워');
  assert.equal(await $('#site-title').textContent(),'아라타워');
  if (after) {
    await $('.atlas .model-launch').click();
    await ready();
    for (let i=0;i<6;i++) await page.keyboard.press('ArrowLeft');
  }
  await save('ara');

  await open('landmarks','ko','독립문');
  if (after) {
    await $('.atlas .model-launch').click();
    await ready();
  }
  await save('independence');
  await open('north','en');
  await save('north');
  for (const [i,name] of ['ryugyong','namdae','puyong'].entries()) {
    if (after) {
      await $('.north-scenes .model-launch').nth(i).click();
      await ready();
      if (!i) await action('night');
    }
    await save(name);
    if (after) {
      await action('close');
      await $('#model-room canvas').waitFor({state:'detached'});
    }
  }
  for (const [name,term] of [['station','평양역'],['wonsan','Wonsan pier']]) {
    if (after) {
      await $('.north-scenes .model-launch').first().click();
      await ready();
      await action('choose');
      await $('#model-search').fill(term);
      await $('#model-choices button').first().waitFor();
      await page.keyboard.press('Enter');
      await ready();
      await page.mouse.move(1,1);
    }
    await save(name);
    if (after) {
      await action('close');
      await $('#model-room canvas').waitFor({state:'detached'});
    }
  }
  await page.goto(url+'?lang=ko#peninsula');
  await $('#kr-types button').last().waitFor();
  await $('#kr-find').fill('류경호텔');
  await $('#kr-find').blur();
  await $('#kr-go').waitFor();
  await $('#kr-go').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  if (after) {
    await $('#kr-view-model').click();
    await ready();
    assert.match(await $('#model-title').textContent(),/류경호텔/);
  }
  await save('map-model');
  if (after) {
    await action('locate');
    await page.waitForFunction(()=>document.activeElement?.id==='kr-go');
    await page.waitForFunction(()=>document.getElementById('kr-grid').value==='100 m 격자');
    assert.equal(new URL(page.url()).searchParams.get('mark'),'Ryugyong Hotel');
  }
  await save('locate');
  await page.goto(url+'tour.html?lang=ko#landmarks',{waitUntil:'domcontentloaded'});
  await page.evaluate(()=>document.fonts.ready);
  await $('#landmarks').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
  await $('landmark-atlas').evaluate(el=>el.shadowRoot.querySelector('img').decode());
  await save('tour');
  assert.deepEqual(errors,[]);
}
