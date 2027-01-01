import { page } from './busan-paint.mjs';

// Paint a different display for each opening. The street reflected in the
// glass follows the reference views. Contents behind the glass are estimates.
const { tile, rect, path, gradient, random, pick, save } = page('haeridan-glass');
const gold=['#e0b266','#bd753a','#f3d18b','#603c25'];
function glass(key,x,y,w,h,display,light=1) {
  tile(key,x,y,w,h,()=>{
    rect(0,0,w,h,gradient(key,['#262425','#514436','#272525','#484342']));
    for(let i=0;i<11;i++) rect(i*w/10,0,3,h,'#16181a',.38);
    for(let i=0;i<4;i++) rect(0,14+i*12,w,5,'#161518',.49);
    display(w,h);
    rect(0,0,w,h,gradient(key+'sky',['#a0c7e6','#515a61','#f8f5e9','#43403c']),.19*light);
    for(let i=0;i<4;i++){
      const a=i*w*.34-13;
      rect(a,h*.28,w*.31,h*.41,'#c8cbd1',.17*light);
      for(let j=0;j<3;j++) rect(a+w*.04,h*(.31+j*.09),w*.23,h*.065,'#313539',.41*light);
    }
    for(let i=0;i<120;i++){
      const a=random()*w,b=random()*h*.28;
      rect(a,b,4+random()*15,3+random()*9,pick(['#90a466','#58743b','#222a20']),.2*light);
    }
    for(let i=0;i<4;i++)path('M'+random()*w+' 0h'+random()*45+'l-60 '+h+'h-16Z','#d5eaff',.056*light);
    rect(0,0,5,h,'#090b11',.58);
    rect(0,0,w,6,'#090b11',.47);
  });
}
function blinds(x,w,h) {
  rect(x,0,w,h,'#413e37');
  for(let i=0;i<h;i+=7){
    rect(x,i,w,3,'#15181a');
    rect(x,i+4,w,1,'#ad9e8a');
  }
}
function shelf(x,y,w) {
  rect(x,y,w,6,'#b07c46');
  rect(x,y+6,w,6,'#352520');
  for(let i=x+3;i<x+w-10;i+=11){
    const h=11+random()*30;
    rect(i,y-h,9,h,pick(gold));
    rect(i+1,y-h+3,7,h*.36,'#fff3d2',.78);
    rect(i+3,y-h-3,4,4,'#e4d3bc');
  }
}
function car(x,y,s){
  path('M'+x+' '+y+'l'+[22*s,-31*s,86*s,0,31*s,31*s,34*s,6*s,0,19*s,-192*s,0,0,-21*s]+'Z','#e9eced',.78);
  rect(x+27*s,y-28*s,78*s,23*s,'#31343d',.92);
  for(const a of [23,126]) path('M'+(x+a*s)+' '+(y+35*s)+'a'+(14*s)+' '+(14*s)+' 0 1 1 1 0Z','#20232b');
}
glass('studio',0,0,395,328,(w,h)=>{
  blinds(3,119,213); blinds(270,125,215);
  rect(142,0,99,118,'#181712');
  rect(159,110,66,70,'#b6a28c');
  for(let i=0;i<14;i++)rect(168+random()*46,110+random()*41,9,12,pick(gold));
  car(57,205,1.12);
  rect(287,148,52,68,'#ede5d5');
  for(let j=0;j<12;j++)rect(291,154+j*5,39,2,'#484848');
});
glass('sports',395,0,314,209,()=>{
  for(let i=0;i<12;i++) rect(i*24,25,13,158,pick(['#ceae88','#6d6050','#483331','#20242e']));
  rect(0,24,314,8,'#1d1811');
  rect(124,85,66,65,'#87769b');
  rect(0,171,314,10,'#d5b382');
});
glass('office',709,0,315,328,()=>{blinds(104,211,328);rect(0,212,104,116,'#43545a');});
glass('coffee',0,328,205,305,()=>{
  shelf(0,188,205);shelf(4,111,190);
  rect(0,213,205,92,'#bfb8a6');
  for(let i=0;i<24;i++)rect(i*9,216,2,95,'#665343');
  rect(91,0,2,42,'#121110');
  path('M57 51Q90 27 125 51Z','#ffdfa6');
  rect(65,51,51,4,'#fff0c7');
});
glass('door',205,328,155,305,()=>{
  car(2,156,.91);
  rect(0,193,155,5,'#c2996d');
  rect(0,224,155,81,'#b1ada2');
  rect(22,253,97,39,'#62594f');
});
glass('roaster',360,328,306,305,()=>{
  shelf(0,222,306); shelf(78,122,208);
  car(-53,177,1.15);
  for(let i=0;i<6;i++)rect(212+i*14,242,12,42,pick(gold));
});
glass('counter',666,328,358,301,()=>{
  rect(45,122,266,167,'#bcb2a6');rect(51,128,254,155,'#483631');
  for(let j=0;j<3;j++)shelf(57,175+51*j,245);
  rect(0,262,358,40,'#783626');
},.52);
glass('terrace',0,633,496,327,()=>{
  for(let i=0;i<4;i++)shelf(10+i*124,239,110);
  for(let x=70;x<496;x+=180){
    rect(x,0,2,73,'#1e1a13');
    path('M'+(x-36)+' 88q36 -42 72 0Z','#f8e9bf');
    rect(x-29,88,55,5,'#fff5ce');
  }
  rect(0,249,496,76,'#885029');
},.52);
glass('entry',496,633,237,327,()=>{rect(31,59,173,268,'#332423');shelf(53,174,129);rect(38,213,155,114,'#805531');},.61);
glass('upstairs',733,633,291,327,()=>{blinds(0,291,173);rect(0,195,291,132,'#4b635f');});
await save();
