// Compare the new on-board dialogs in isolation, without the animated river.
import {execFileSync} from 'node:child_process';
export async function run({page,side,url,capture}){
 const rev=side==='before'?process.env.UI_BASE:process.env.UI_HEAD;
 if(!/^[0-9a-f]{40}$/.test(rev))throw Error('Set UI_BASE and UI_HEAD to full commit IDs');
 const file='public/hanriver/cruise-ride.js';
 const git=(...args)=>execFileSync('git',args,{encoding:'utf8'});
 const exists=git('ls-tree',rev,'--',file).trim();
 if(side==='after'&&!exists)throw Error('Missing cruise UI');
 await page.route(url,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><meta name="viewport" content="width=device-width, initial-scale=1"><body></body>'}));
 await page.goto(url);
 if(exists){
  const source=git('show',rev+':'+file);
  await page.addScriptTag({content:source.slice(source.indexOf('const fare='),source.indexOf('export function createRide')).replaceAll('export const','const ')});
 }
 for(const [name,area,shop] of [['cabin','cabin',false],['deck','deck',false],['cafe','cabin',true]]){
  if(exists)await page.evaluate(([a,b])=>{
    const menu=seatPicker(a,()=>{},b);
    menu.highlight(b?snacks[0]:seats.find(q=>q.area===a&&!q.occupied));
    const el=document.querySelector('section'), rect=el.getBoundingClientRect();
    if(rect.left<0||rect.right>innerWidth||rect.top<0||rect.bottom>innerHeight||el.scrollWidth>el.clientWidth)throw Error('Dialog overflow');
  },[area,shop]);
  await capture(name,'section',{allowMissing:!exists});
  await page.evaluate(()=>document.querySelector('section')?.remove());
 }
}
