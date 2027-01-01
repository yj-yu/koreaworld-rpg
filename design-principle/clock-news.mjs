// Reproduce the two narrow mouse layouts in checkClockAndNews. Both
// captures use the same citizen and a populated news control.
import { prepareCitizen } from './indoor-entry.mjs';

export const views = { ko: [1280,729,false], en: [1280,729,false] };

export async function run({page,device,url,side,capture}){
  await page.addInitScript(()=>Object.defineProperty(navigator,'webdriver',{get:()=>false}));
  await page.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,body:'',contentType:'text/css'}));
  await prepareCitizen(page);
  const target=new URL(url);
  target.searchParams.set('lang',device);
  await page.goto(target.href,{waitUntil:'domcontentloaded'});
  // Isolate the DOM controls like the repository's HUD layout check. The
  // 3D canvas is hidden by the visual review tool on all six captures.
  await page.waitForFunction(()=>window.__game && document.getElementById('start')?.style.display==='block',null,{timeout:120000});
  await page.evaluate(()=>{
    const {renderer}=window.__game;
    renderer.render=(_,camera)=>camera.updateMatrixWorld();
    renderer.compileAsync=async()=>{};
    renderer.compile=()=>new Set();
  });
  await page.locator('#start').click({timeout:100000});
  await page.locator('#koop-me.on button.y').click({timeout:120000});
  await page.locator('#koop-me.on').waitFor({state:'hidden'});
  await page.waitForFunction(()=>window.__game?.worldFrames>=4,null,{timeout:90000});
  await page.evaluate(()=>{
    document.querySelector('#uc-skip')?.click();
    window.__game.st.fpsCap=15;
  });
  await page.locator('#hud-time #nw-pill').waitFor({state:'attached'});
  await page.locator('#life-pill .explore-name').waitFor({state:'visible'});
  const width=device==='ko'?661:320;
  await page.setViewportSize({width,height:729});
  // Use one installed font on both sides. The runner's wide digits make
  // the four-pixel overlap visible irrespective of the OS default.
  await page.addStyleTag({content:'html body #hud-time *, html body #life-pill * {font-family:"DejaVu Sans",system-ui!important}'});
  await page.evaluate(()=>{
    const news=document.getElementById('nw-pill'),clock=document.getElementById('ui-clock');
    const count=document.querySelector('#topbar .citizen-count');
    const meters=document.querySelector('#life-pill .life-meters');
    function match(){
      const mood=meters.querySelector('.lp-m');
      if(mood.textContent!=='😆')mood.textContent='😆';
      for(const bar of meters.querySelectorAll('i')){
        bar.style.setProperty('--v','80%');
        bar.style.setProperty('--c','#22c55e');
      }
      if(count.textContent!=='18')count.textContent='18';
      if(news.hidden)news.hidden=false;
      if(news.textContent!=='📰9')news.innerHTML='📰<b>9</b>';
      if(clock.textContent!=='☀️ 11:11')clock.innerHTML='<i>☀️ </i>11:11';
    }
    match();
    const observer=new MutationObserver(match);
    for(const el of [news,clock,count,meters])observer.observe(el,{childList:true,attributes:true});
  });
  await page.evaluate(()=>document.fonts.ready);
  const gaps=await page.evaluate(()=>{
    const rect=id=>document.getElementById(id).getBoundingClientRect();
    return [rect('topbar').left-rect('ui-clock').right,rect('life-pill').left-rect('nw-pill').right];
  });
  console.log(side,device,width,'horizontal gaps',gaps);
  if(side==='after'&&gaps[device==='ko'?0:1]<2)throw Error('HUD buttons still touch');
  await capture('clock-news','#topbar,#hud-time,#life-pill,#mini');
}
