import {rod} from './north-moorings.js';
import {glass} from './north-pyongsong-paint.js';
import {signs} from './north-pyongsong-cards.js';

const iron=0x171b1e,steel=0x979e99;
export function* screen(q,{i,sill,top,rake}){
  const f=(x,y,d=.024)=>[x,y,d-(y-sill)/(top-sill)*rake];
  function pane(x,y,w,h,d,c,art){
    const p=(a,b)=>f(x+w*a*.5,y+h*b*.5,d);
    q.face(p(-1,-1),p(1,-1),p(1,1),p(-1,1),c,art);
  }
  const h=top-sill;
  pane(0,top-h/2,2.142,h-.069,.018,[0xd5e4ef,0xffffff,0xe8fbff][i],glass);
  if(i!==0)rod(q,f(0,sill,.032),f(0,top,.032),.038,iron);
  for(const s of [-1,1]){
    rod(q,f(s*1.095,sill),f(s*1.077,top),.044,i===0?steel:iron);
    const end=i===1?.744:i===0?.168:.51;
    const root=f(s*.346,sill-.047,.071);
    const nut=f(s*.603,sill+(i===0?.147:.239),.079);
    rod(q,root,nut,.017,iron);
    rod(q,f(s*.31,sill-.043,.065),f(s*.562,sill+(i===0?.128:.215),.074),.011,steel);
    rod(q,f(s*.325,sill+.114,.093),f(s*.947,sill+end,.095),.021,iron);
    yield;
  }
  pane(i===0?-.238:.54,top-.242,i===0?.914:.644,.282,.041,0xffffff,signs[i]);
  if(i===0){
    pane(.696,top-.682,.35,.443,.048,0xe6decb);
    for(let k=0;k<6;k++)
      pane(.65,top-.596-.033*k,.21-(k%3)*.043,.01,.051,0x767377);
  }
  for(const s of [-1,1]){
    const a=f(s*1.16,top-.161,.11);
    rod(q,f(s*1.152,top-.19,-.141),a,.036,iron);
    rod(q,a,[s*1.461,top-.141,.238],.032,iron);
    rod(q,[s*1.461,top-.14,.238],[s*1.462,top-.472,.275],.024,steel);
    q.box(s*1.462,top-.554,.272,.196,.416,.091,iron);
    q.box(s*1.462,top-.554,.222,.165,.375,.024,0x819399);
    q.box(s*1.462,top-.554,.318,.171,.384,.02,i===1?0xc65544:steel);
    yield;
  }
}
