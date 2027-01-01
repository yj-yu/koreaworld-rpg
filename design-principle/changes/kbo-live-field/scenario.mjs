export async function run({page,url,capture}){
  await page.goto(url+'/grounds/kbo/park.css');
  await page.setContent('<meta name="viewport" content="width=device-width,initial-scale=1"><body></body>');
  await page.evaluate(async()=>{
    if(navigator.maxTouchPoints)document.body.classList.add('mb-touch');
    const {Match}=await import('/grounds/kbo/session.js'),{panel}=await import('/grounds/kbo/panel.js');
    const m=window.m=new Match({id:'jamsil-baseball',walls:[]},0,0);
    m.start(1,0,0);m.s.on=[2,0,0];m.s.next=[1,0];
    const ui=window.ui=panel(m,{speed:()=>1,now:()=>0,center(){},close(){},cycle(){}});
    ui.show(true);ui.toggle(true);m.choose(11);m.tick(0);ui.step();
  });
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('.kb-strip')).position==='absolute');
  const snap=name=>capture(name,'#kbo-view');
  await snap('pickoff');
  await page.click('.kb-lineup');await snap('lineup');await page.click('.kb-line button');
  await page.click('.kb-book');await snap('stats');await page.click('.kb-line button');
  await page.evaluate(()=>{
    window.contact=role=>{m.begin(7500);m.choose(role);m.pitch=13;m.bat=24;m.seed=4*1234567;m.tick(m.t+100);ui.step();};
    contact(2);
  });
  await snap('running');
  await page.evaluate(()=>{contact(11);ui.step()});await snap('field');
  await page.evaluate(()=>{m.catchBall?.();m.tick(m.t+640);ui.step()});await snap('throw');
  await page.evaluate(()=>{m.choose(2);m.begin(13300);m.seed=5*194541;m.attempt=1;m.pitch=13;m.bat=1;m.tick(m.t+2220);ui.step()});
  await snap('review');
}
