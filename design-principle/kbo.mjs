// Isolate the in-park overlay on the game's own stylesheet. The main
// camera and moving players are checked separately in the running game.
export const views={pc:[1280,720,false],mobile:[390,664,true],landscape:[844,390,true]};
export async function run({page,url,device,capture}){
  await page.route(url,async route=>{
    const source=await (await route.fetch()).text();
    const styles=source.match(/<style>[\s\S]*?<\/style>/g).join('\n');
    await route.fulfill({contentType:'text/html',body:'<!DOCTYPE html><html lang="ko"><head><meta name="viewport" content="width=device-width,initial-scale=1">'+styles+'</head><body></body></html>'});
  });
  await page.goto(url);
  const ready=await page.evaluate(async touch=>{
    document.body.classList.toggle('mb-touch',touch);
    if(!(await fetch('./grounds/kbo/panel.js')).ok)return false;
    const {Match}=await import('./grounds/kbo/session.js');
    const {panel}=await import('./grounds/kbo/panel.js');
    const match=new Match({id:'jamsil-baseball'},0,1);
    match.start(2,0,0);
    const ui=panel(match,{open:()=>ui.toggle(true),close:()=>ui.toggle(false),speed:()=>1,now:()=>0});
    ui.show(true);
    window.kboView=role=>{
      match.choose(role);
      match.tick(500);
      ui.step();
    };
    await document.fonts.ready;
    return true;
  },device!=='pc');
  for(const [name,role] of [['entry',0],['seat',0],['pitcher',11],['batter',2],['lineup',0],['book',0]]){
    if(ready){
      if(name==='seat')await page.click('.kb-open');
      await page.evaluate(role=>window.kboView(role),role);
      if(name==='lineup')await page.click('.kb-lineup');
      if(name==='book'){
        await page.click('.kb-line button');
        await page.click('.kb-book');
      }
      const collisions=await page.evaluate(()=>{
        const rects=[...document.querySelectorAll('.kb-nav,.kb-play,.kb-strip,.kb-grid,.kb-right,.kb-tags')]
          .map(x=>x.getBoundingClientRect()).filter(r=>r.width);
        return rects.some((r,i)=>rects.slice(i+1).some(s=>Math.min(r.right,s.right)-Math.max(r.left,s.left)>4&&
          Math.min(r.bottom,s.bottom)-Math.max(r.top,s.top)>4));
      });
      if(collisions)throw Error('KBO control overlap on '+device+' '+name);
    }
    await capture(name,'#kbo-view',{allowMissing:!ready});
  }
}
