// Run with the same-source Vite servers at the two revisions.
export async function run({page,device,side,url,capture}){
  const after=side==='after';
  page.setDefaultTimeout(160000);
  await page.addInitScript(()=>{
    localStorage.setItem('seoulworld.ui.v1',JSON.stringify({guide:1}));
    localStorage.setItem('seoulworld.quests.v1',JSON.stringify({xp:100,won:50000}));
  });
  await page.goto(url+'/?lang=ko&touch='+Number(device==='mobile')+'&lowspec=1',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__game&&document.querySelector('#start').style.display==='block');
  await page.evaluate(()=>__game.renderer.setPixelRatio(.4));
  await page.click('#start');
  await page.waitForFunction(()=>__game.worldFrames>2&&getComputedStyle(document.querySelector('#loading')).display==='none');
  if(await page.locator('#uc-skip').isVisible())await page.click('#uc-skip');
  await page.evaluate(async()=>{
    const g=__game;
    window.q=await g.ensureQuests();
    window.phone=await g.phone();
    phone.go('job');
  });
  await page.waitForSelector('#ph .card button');
  await page.waitForTimeout(600);
  await capture('phone','#ph');
  await page.evaluate(()=>{phone.close();q.toggle(true);});
  await page.click('[data-qtab=jobs]');
  await page.locator('.job-list button').filter({hasText:after?'프로야구 선수':'어부'}).first().click();
  await capture('jobs','#quest-modal');
  if(after){
    await page.evaluate(async()=>{
      const random=Math.random;
      try{Math.random=()=>.63;await q.startExam('baseball');}finally{Math.random=random;}
    });
  }
  await capture('tryout','#quest-modal');
  if(after)await page.evaluate(async()=>{
    q.toggle(false);
    q.state.career.baseball=1;
    await q.startJob('baseball');
  });
  if(after)await page.selectOption('.q-club select >> nth=0','0');
  await capture('contract','#quest-modal');
  if(after)await page.click('.q-contract button:first-child');
  else await page.evaluate(()=>q.toggle(false));
  await capture('duty','#quest-hud',{allowMissing:!after});
  await page.evaluate(async()=>{
    const {Match}=await import('/grounds/kbo/session.js'),{panel}=await import('/grounds/kbo/panel.js');
    const m=window.m=new Match({id:'jamsil-baseball',walls:[]},0,0);
    m.start(1,0,0);
    m.career=()=>__game.st.duty?.job;
    const ui=window.ui=panel(m,{speed:()=>1,now:()=>0,center(){},close(){},cycle(){}});
    ui.show(true);ui.toggle(true);m.tick(0);ui.step();
  });
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('.kb-strip')).position==='absolute');
  await page.click('.kb-lineup');
  await capture('lineup','#kbo-view');
  await page.click('[data-role="11"]');
  await page.evaluate(()=>{
    m.s.strikes=2;
    m.bat=1;
    m.throw(13,100);
    m.tick(m.t+300);
    m.tick(m.t+Math.ceil(1000*m.result.duration)+1);
    ui.step();
  });
  await capture('pay','#kbo-view');
  await page.evaluate(()=>{ui.toggle(false);ui.dispose();if(q.showDuty)q.showDuty();else q.toggle(true);});
  await capture('stats','#quest-modal');
  await page.evaluate(async after=>{
    const g=__game,o=g.manifest.origin;
    q.toggle(false);
    if(after)g.st.duty.job.sign(2,1);
    g.setClockH(14.2);
    await g.safeTeleport((126.8670877-o.lon)*o.kx,(o.lat-37.4991965)*o.kz,'고척스카이돔',37.4991965,126.8670877);
  },after);
  await page.waitForFunction(()=>document.querySelector('#bus-bar[data-fold="1"]:not([hidden])')?.offsetWidth>0);
  await page.waitForTimeout(800);
  if(after)await page.waitForFunction(()=>{
    const button=document.querySelector('[data-qact=park]'),r=button.getBoundingClientRect();
    return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===button;
  });
  await capture('gate','#bus-bar,#quest-hud[style*="block"],#gov-chip.on',{allowMissing:true});

}
