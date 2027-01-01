import assert from 'node:assert/strict';
const dimensions={pc:[1280,720,false],mobile:[390,844,true],landscape:[844,390,true]};
export const views = {[process.env.MOVING_DEVICE||'pc']: dimensions[process.env.MOVING_DEVICE||'pc']};
export const pages=['entry','dispatch','records','house','lift','night','receipt','truck','donate','route','print','home','tour','meal','letter','jobs','crane','garden','recycle','lights','mural','market','lift-practice','truck-practice','home-practice','post','parcel','plan','stamps','goals','goal','ongoing','scores'];
export async function run({page,device,side,url,capture}){
  page.setDefaultTimeout(5000);
  const lang=process.env.MOVING_LANG||'ko', en=lang==='en';
  const errors=[];
  page.on('pageerror', e=>{errors.push(e.message);console.log('ERROR',e.message)});
  page.on('console',m=>{if(m.type()==='warning')console.log(m.text().slice(0,160))});
  const d=page.locator('#moving-day');
  const id=k=>'[data-move-id="'+k+'"]';
  const act=k=>'[data-action="'+k+'"]';
  const click=async s=>d.locator(s).first().click();
  const press=k=>click(id(k));
  const snap=async name=>{
    const entry=side==='before'||name==='entry';
    const view=entry?page.locator('#q-body'):d;
    const bounds=await view.evaluate(n=>{
      const b=n.querySelector('.md-sheet')||n;
      b.scrollTop=0;
      const errors=[];
      for(const node of [b,...b.querySelectorAll('button')]){
        if(node.clientWidth && node.scrollWidth>node.clientWidth+3)errors.push([node.className,node.scrollWidth,node.clientWidth]);
      }
      return errors.slice(0,4);
    });
    assert.deepEqual(bounds,[],name);
    if(!entry&&en)assert.doesNotMatch(await d.innerText(),/[가-힣]/);
    await capture(name+'-'+lang,entry?'#quest-modal':'#moving-day');
    assert.deepEqual(errors,[]);
  };
  await page.goto(url+(en?'?en':''));
  await page.evaluate(()=>localStorage.clear());
  await page.locator('#q-city-section').selectOption('travel');
  await page.waitForTimeout(120);
  if(side==='before'){for(const k of pages)await snap(k);return}
  await snap('entry');
  await page.getByRole('button',{name:en?'Open co-op journal':'조합 수첩 열기'}).click();
  await d.locator(id('records')).waitFor();
  await snap('dispatch');
  await press('records');
  await snap('records');
  await press('goals');
  await snap('goals');
  await press('badge-first');
  await snap('goal');
  await press('back');
  await press('scores');
  await snap('scores');
  await press('ongoing');
  await snap('ongoing');
  await press('back');
  await press('back');
  await press('house0');
  await snap('house');
  await press('lift');
  await click(act('practice'));
  await click(act('pick:1'));
  await snap('lift-practice');
  await click(act('close-practice'));
  await click(act('hint'));
  await snap('lift');
  await click(act('night'));
  await click(act('hint'));
  await snap('night');
  await click(act('day'));
  const auto=async(stop,steps,limit=90)=>{
    await d.evaluate((dialog,{stop,steps,limit})=>{
      function visible(s){
        const b=dialog.querySelector(s);
        return b&&!b.disabled&&b.getClientRects().length?b:null;
      }
      for(let i=0;i<limit&&!visible(stop);i++){
        for(const s of steps){
          const b=visible(s);
          if(!b)throw Error('missing '+s+' '+dialog.innerText.slice(-450));
          b.click();
        }
      }
      if(!visible(stop))throw Error('unreached '+stop+' '+dialog.innerText.slice(-350));
    },{stop,steps,limit});
  };
  await auto(act('finish'),[act('hint'),act('go')]);
  await click(act('finish'));
  await snap('receipt');
  await press('next');
  await click(act('practice'));
  await click('[data-guide=true]');
  await snap('truck-practice');
  await click(act('lesson-exit'));
  await click(act('hint'));
  await snap('truck');
  await click(act('return'));
  await click(act('hint'));
  await snap('donate');
  await click(act('apply'));
  await auto(act('finish'),[act('hint'),act('apply')]);
  await click(act('finish'));
  await press('next');
  await press('hint');
  await snap('route');
  for(let i=0;i<15&&!await d.locator(id('finish')).count();i++){
    await d.locator('.md-pad .md-primary').evaluate(b=>b.click());
    if(!await d.locator(id('finish')).count())await d.locator(id('hint')).evaluate(b=>b.click());
  }
  await press('finish');
  await press('next');
  await press('hint');
  await snap('print');
  await auto(id('finish'),[id('hint'),id('apply')]);
  await press('finish');
  await press('next');
  await click('.md-home-practice-start');
  await click('[data-practice=A1]');
  await click('.md-home-practice-place');
  await click('[data-practice=D1]');
  await snap('home-practice');
  await click('.md-home-practice-back');
  await click('.md-home-hint');
  await snap('home');
  await auto('.md-home-tour-start',['.md-home-hint','.md-home-place']);
  await click('.md-home-tour-start');
  await click('.md-home-tour-tip');
  await snap('tour');
  await click('.md-home-tour-back');
  await click('.md-home-finish');
  await press('next');
  await press('hint');
  await snap('meal');
  await auto(id('finish'),[id('hint'),id('apply')]);
  await press('finish');
  await snap('letter');
  await press('visit');
  await snap('jobs');
  for(const [key,s] of [['crane','[data-crane="plan"]'],['garden','.md-garden-hint'],['recycle',act('hint')],['lights','.md-lights-hint'],['mural','[data-mural=hint]'],['market',act('hint')]]){
    await press(key);
    await click(s);
    await snap(key);
    await press('back');
  }
  await press('letter');
  await snap('parcel');
  await press('handover');
  await press('bag');
  await snap('post');
  await press('itinerary');
  await snap('plan');
  await press('trip-flour');
  await press('stamp-book');
  await click('[data-stamp=hint]');
  await snap('stamps');
  await page.keyboard.press('Escape');
  await d.waitFor({state:'detached'});
}
