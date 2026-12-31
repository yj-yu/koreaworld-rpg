import { lane } from './port-lane.js';
import { holdFloor } from './floor.js';

// Street photograph references and game cameras in design-principle/changes/haeridan.
// Wall centres follow the game footprint. Tenant offsets, dimensions and lighting are estimates.
const white = 0xfffcf1, ink = 0x25232a, oak = 0xb8804f;
const red = 0xd92128, green = 0x00a888;
function letters(p, text, x, y, z, w, h, color = '#211f22', face = 9) {
  p.sign(text,x,y,z,w,h,'',color,{kind:'letters',face,age:3});
}
function windowPane(p, cell, x, w, y, h, n, rim = ink) {
  p.box(x,y,.33,w,h,.1,rim,{cell,lit:.31});
  for (let i=0;i<=n;i++) p.box(x-w/2+i*w/n,y,.419,.054,h,.073,rim);
  for (const v of [y,y+h-.055]) p.box(x,v,.42,w,.055,.07,rim);
}
function shade(p,x,w,y,c,d) {
  const l=x-w/2, r=x+w/2;
  p.face([l,y,d],[r,y,d],[r,y+.32,.4],[l,y+.32,.4],c);
  p.box(x,y-.15,d,w,.16,.035,c);
  for(const a of [l+.09,r-.09]) p.box(a,y-.02,(d+.4)/2,.026,.025,d-.4,ink);
}
function bench(p,x,w) {
  p.box(x,.4,.67,w,.06,.36,oak);
  for(const a of [-1,1]) p.box(x+a*(w/2-.1),0,.67,.035,.4,.34,white);
  p.solid(x,.67,w,.36,.46);
}
function studio(p) {
  // Mortar courses and alternating perpends across the painted brickwork.
  p.box(0,-.22,.125,4.44,4.48,.36,0xf3eee5);
  for(let i=0;i<43;i++){
    const y=i*.1;
    p.face([-2.21,y,.31],[2.21,y,.31],[2.21,y+.008,.31],[-2.21,y+.008,.31],0x938f85);
    for(let j=0;j<14;j++){
      const x=-2.15+.31*j+(i%2)*.155;
      if(Math.abs(x) < 1.42 && y>.51 && y<2.83) continue;
      p.face([x,y,.31],[x+.008,y,.31],[x+.008,y+.1,.31],[x,y+.1,.31],0xb3ada2);
    }
  }
  const slate=0x404153;
  windowPane(p,'studio',0,2.92,.52,2.32,3,slate);
  for(let i=-1;i<=1;i++) p.box(i*.973,.59,.4,.91,.48,.04,slate);
  for(let i=0;i<26;i++) p.box(-.975,1.12+i*.064,.397,.9,.017,.02,0x86848a);
  p.box(1.86,1.75,.36,.35,.35,.08,ink);
  letters(p,'해리단사진관',.58,3.37,.42,1.48,.26);
  letters(p,'STUDIO',1.86,1.94,.42,.29,.08,'#ffffff');
}
function sports(p) {
  p.box(0,-.22,.125,2.93,4.48,.36,green);
  windowPane(p,'sports',0,1.95,1.33,1.25,3);
  windowPane(p,'upstairs',0,2.02,3.86,.61,1);
  for(const [s,y,w,h] of [['HAEUNDAE',3.6,1.23,.12],['50 / 50',3.19,1.47,.43],['SPORTS CLUB',2.78,1.54,.13],['FIFTY',.75,.93,.2],['FIFTY',.36,.93,.2]])
    letters(p,s,0,y,.43,w,h,'#ffffff');
  for(const x of [-1.28,-.61,1.28]) p.box(x,.12,.34,.029,.91,.034,white);
  for(const y of [.11,.53,1.02]) p.box(0,y,.34,2.56,.03,.034,white);
  // The two matching sports posters have a dark centre and pale border.
  for(const x of [-.64,.64]){
    p.box(x,1.57,.405,.39,.51,.025,white);
    p.box(x,1.65,.425,.33,.39,.014,ink);
    letters(p,'50',x,1.85,.45,.26,.19,'#e9cf76');
  }
  p.box(0,1.43,.411,.56,.41,.025,0xd4c1fb);
  letters(p,'SPORTS',0,1.61,.45,.46,.08,'#4c2e77');
  p.next(1.18,.83,Math.PI/2).sign('50 / 50',0,3.5,0,.81,.75,'#db271a','#ffffff',{kind:'arm'});
}
function raw(p) {
  p.box(0,-.22,.125,4.93,4.48,.36,white);
  windowPane(p,'coffee',-1.49,1.02,.86,1.57,1);
  windowPane(p,'door',-.29,.94,.09,2.34,1);
  windowPane(p,'roaster',1.28,1.67,.86,1.57,1);
  p.box(-.29,.53,.43,.91,.073,.049,ink);
  shade(p,0,4.88,2.62,white,1.03);
  for(let i=0;i<14;i++){
    const x=(i-6.5)*4.88/14;
    p.face([x-.173,2.48,1.034],[x-.072,2.426,1.034],[x+.072,2.426,1.034],[x+.173,2.48,1.034],white);
  }
  letters(p,'RAW & SWEET',0,2.57,1.065,1.52,.15,'#282932',4);
  p.box(0,2.92,.46,4.93,1.34,.6,white);
  p.sign('RAW AND SWEET',-1.64,3.91,.79,1.1,.18,'#262831','#ffffff');
  bench(p,-1.57,1.45);
  bench(p,1.37,1.79);
}
const cream=0xffe5bb;
function duplit(p) {
  p.box(0,-.41,.12,12.99,4.49,.36,cream);
  for(const x of [-5.6,-1.05,4.46]) windowPane(p,'entry',x,1.18,.04,2.46,1,0x7b4123);
  for(const x of [-3.39,1.66]) {
    windowPane(p,'terrace',x,2.87,.96,1.45,2,0x673429);
    p.box(x,.91,.41,2.93,.09,.17,oak);
  }
  shade(p,0,13,2.71,cream,1.29);
  p.box(0,3.09,.24,13,.97,.33,0xffcfcc);
  for(const y of [3.14,3.97]) p.box(0,y,.42,13,.019,.025,red);
  for(const x of [-4.71,1.87]){
    letters(p,'DUPLIT',x,3.55,.46,3.06,.57,'#cb1023',4);
    letters(p,'NICE TO MEET U IN DUPLIT',x+3.2,3.56,.46,2.93,.23,'#b81827',4);
    letters(p,'NICE TO MEET U IN DUPLIT',x+1,2.64,1.32,3.55,.13,'#bb1929');
  }
}
function patio(p) {
  p.box(0,-.36,.12,4.51,4.45,.36,cream);
  windowPane(p,'terrace',0,2.81,.96,1.46,2,0x7b4123);
  p.box(0,3.09,.23,4.52,.97,.35,0xffcfcc);
  letters(p,'DUPLIT',0,3.54,.48,3.45,.65,'#cc1324',4);
  shade(p,0,4.51,2.71,cream,.99);
  // The signpost and life rings sit against the short side, off the road.
  p.box(0,-.12,1.18,.058,2.55,.058,oak);
  for (const [i,label] of ['DUPLIT','Coffee','Dessert','Brunch'].entries())
    p.sign(label,i%2?.1:-.1,2.11-i*.32,1.25,1.02,.22,'#d9331b','#fff7db',{face:4});
  for (const [x,r] of [[-.82,.26],[.15,.31],[1.05,.4]]) {
    const rim=(i,k,z)=>[x+k*Math.cos(i*Math.PI/12),r+k*Math.sin(i*Math.PI/12),z];
    for (let i=0;i<24;i++){
      const c=i%6<2?red:white;
      p.face(rim(i,r,1.62),rim(i+1,r,1.62),rim(i+1,.65*r,1.62),rim(i,.65*r,1.62),c);
      p.face(rim(i,r,1.5),rim(i+1,r,1.5),rim(i+1,r,1.62),rim(i,r,1.62),c);
    }
  }
  for(const x of [-1.04,1.04]){
    p.box(x,-.29,1.24,.036,2.48,.036,white);
    p.box(x,.71,1.24,.75,.044,.55,red);
    p.solid(x,1.24,.75,.55,.76);
    for(let i=0;i<12;i++){
      const point=(j,r,y)=>[x+r*Math.cos(j*Math.PI/6),y,1.24+r*Math.sin(j*Math.PI/6)];
      const c=i%2?white:0xff3858;
      p.face(point(i+1,.9,1.97),point(i,.9,1.97),point(i,.04,2.26),point(i+1,.04,2.26),c);
      p.face(point(i+1,.9,1.84),point(i,.9,1.84),point(i,.9,1.97),point(i+1,.9,1.97),c);
    }
  }
}
// Each panel reserves only its measured stretch of wall. Do not remove
// signs around the rest of a shared building or across the alley.
const rad = Math.PI/180;
function hotdog(p) {
  p.box(0,-.24,.1,5.04,6.91,.35,0xac5b4b);
  for(let i=0;i<41;i++) p.box(0,3.34+i*.08,.28,5.02,.009,.01,0xd2947c);
  windowPane(p,'upstairs',-1.61,1.02,3.78,1.43,1);
  windowPane(p,'upstairs',.89,1.89,3.78,1.43,2);
  p.sign('뷰티인 해리단',0,5.97,.39,4.91,.89,'#f2acba','#952036',{face:3});
  p.box(-1.54,-.1,.17,1.94,3.44,.39,white);
  windowPane(p,'counter',-1.53,1.72,1.13,1.17,2,0x684423);
  p.box(-1.52,1.06,.57,1.91,.085,.47,oak);
  p.sign('송정동 핫도그',-1.54,2.95,.49,1.94,.77,'#fffbed','#391e14',{face:3});
  shade(p,-1.53,1.94,2.36,0xaf7b50,1);
  p.sign('HOT DOG',-1.52,.65,.41,1.64,.69,'#bd1724','#ffffff');
  windowPane(p,'office',.93,2.94,.04,2.51,3);
  p.sign('스타★부동산',.97,2.95,.45,3.05,.76,'#f7af28','#1553af');
  shade(p,.97,3.05,2.25,0xd52040,1.12);
  p.sign('스타 부동산',.97,2.18,1.154,1.62,.14,'#d52040','#ffffff');
  for(let i=0;i<3;i++){
    for(let j=0;j<3;j++){
      const x=.67+j*.51,y=.68+i*.37;
      p.box(x,y,.49,.48,.29,.022,0xffdd76);
      for(let line=0;line<4;line++) p.box(x,y+.045+line*.061,.51,line===3?.21:.37,.014,.009,line===3?red:ink);
    }
    p.box(1.17,.61+i*.37,.52,1.63,.034,.045,red);
  }
  p.box(2.22,.1,.49,.43,2,.08,white);
  for(const [i,s] of Array.from('스타부동산').entries())
    letters(p,s,2.22,1.88-i*.35,.55,.33,.31,i<2?'#cd2326':'#1951aa');
}
function side(p) {
  p.box(0,-.2,.145,3.45,3.6,.34,white);
  windowPane(p,'counter',.44,1.07,1.12,1.12,2);
  p.box(.44,1.07,.55,1.17,.07,.45,oak);
  p.box(0,2.39,.47,3.45,.1,.42,0x583722);
  letters(p,'COFFEE',.43,.88,.43,.76,.17);
  letters(p,'HOT DOG',.43,.52,.43,.76,.17);
  letters(p,'송정동 핫도그',0,2.94,.42,1.76,.28,'#251e18',3);
}
function row(p) {
  raw(p.next(-3.685,0));
  studio(p.next(1,0));
  sports(p.next(4.685,0));
}
// The rear of Deep Flow looks across the alley at Taiga and Bada Sand.
// Camera and photo references in design-principle/changes/haeri-east.
const navy=0x142858, wood=0x663818, cobalt=0x184b99;
function cloth(p,x,w,y,depth) {
  const n=2*Math.round(w/.35);
  for(let i=0;i<n;i++){
    const a=x-w/2+w*i/n, b=a+w/n, color=i%2?white:0xc57046;
    p.face([a,y,depth],[b,y,depth],[b,y+.49,.34],[a,y+.49,.34],color);
    p.face([a,y-.13,depth],[b,y-.13,depth],[b,y,depth],[a,y,depth],color);
  }
}
function cafeSet(p,x,z,c){
  const t=p.next(x,z);
  t.box(0,0,0,.05,.7,.05,ink);
  t.box(0,.7,0,.65,.045,.57,c);
  for(const side of [-1,1]){
    const a=side*.59;
    t.box(a,.43,0,.37,.04,.4,c);
    t.box(a+side*.17,.68,0,.03,.16,.39,c);
    for(const d of [-.16,.16]){
      t.box(a+side*.17,0,d,.027,.8,.027,c);
      t.box(a-side*.17,0,d,.027,.44,.027,c);
    }
  }
  t.solid(0,0,1.55,.54,.84);
}
function plant(p,x,z){
  const t=p.next(x,z);
  t.box(0,0,0,.36,.4,.36,0xa85935);
  for(let j=-3;j<=3;j++){
    const u=j*.087, y=1.12-Math.abs(u)*1.46;
    t.face([-.025,.38,0],[.025,.38,0],[u+.06,y,.06],[u,y+.22,.02],j%2?0x547629:0x286930);
  }
}
function deep(p) {
  p.box(0,-.32,.1,13.5,7.18,.37,0x965743,{cell:'sand-brick'});
  p.box(0,3.66,.23,13.5,3.1,.18,cobalt);
  // Blue tiled eaves over the open balcony and the photo studio.
  for(const y of [6.32,6.82]) p.box(0,y,.54,13.62,.13,.94,navy);
  for(let i=0;i<61;i++){
    const x=(i-30)*.22;
    p.box(x,6.43,.53,.207,.39,.84,i%2?0x346da6:0x275a96);
    p.box(x,6.36,.98,.136,.13,.21,0x4782bf);
  }
  for(const x of [-4.94,-1.42,4.51]){
    windowPane(p,'upstairs',x,2.71,3.63,2.1,2,oak);
    for(const a of [-1.39,1.39]) p.box(x+a,3.64,.6,.064,2.38,.72,oak);
    p.box(x,5.95,.61,2.85,.067,.7,oak);
  }
  p.box(0,3.41,.64,13.64,.26,1.04,white);
  for(let i=0;i<=34;i++) p.box((i-17)*.393,3.66,1.08,.029,.78,.035,white);
  p.box(0,4.41,1.08,13.42,.044,.046,white);
  windowPane(p,'pony-window',-3.6,4.96,.28,2.38,2,wood);
  p.sign('PONYFILM',-5.04,2.98,.46,2.06,.54,'#e2b479','#45251a',{face:4});
  p.sign('PONYFILM',-4.33,7.25,.52,3.05,.53,'#161923','#ffffff',{face:4});
  for(let i=0;i<3;i++){
    const x=-4+i*1.06;
    p.box(x,.13,.68,.048,1.29,.063,wood);
    p.sign('PONY',x,1.1,.75,.85,.9,['#eca593','#84c7a5','#f3c954'][i],'#49251e',{face:4});
  }
  p.box(-3.48,-.1,.71,4.53,.53,.66,0xc3b6a5);
  windowPane(p,'deep-display',1.06,3.06,.43,2.03,2,wood);
  windowPane(p,'entry',3.17,1.04,.08,2.51,1,wood);
  windowPane(p,'roaster',5.1,2.56,.22,2.24,2,wood);
  cloth(p,2.99,7.43,2.62,1.58);
  p.box(3,3.09,.8,7.46,.58,.86,white);
  letters(p,'DEEP FLOW',1.91,3.4,1.27,3.79,.41,'#00713b');
  p.sign('ROASTERY',5.67,3.4,1.27,1.38,.23,'#fbd774','#312219');
  cafeSet(p,5.23,.95,0x107047);
  plant(p,-.53,.76);
  plant(p,1.54,.71);
}
function rear(p){
  p.box(0,-.23,.12,6.78,4.31,.34,white);
  windowPane(p,'coffee',-1.77,2.55,.82,1.65,2,wood);
  windowPane(p,'entry',.32,1.35,.09,2.41,1,wood);
  windowPane(p,'counter',2.11,2.03,.81,1.66,1,wood);
  cloth(p,0,6.73,2.58,1.36);
  cafeSet(p,-1.64,.81,0xffca18);
  plant(p,1.47,.72);
  plant(p,2.83,.69);
  // Door swung out towards the alley, with a brass pull and a recessed mat.
  const door=p.next(.98,.46,-1.36);
  for(const x of [0,.94]) door.box(x,.08,0,.06,2.35,.06,wood);
  for(const y of [.08,.72,2.37]) door.box(.47,y,0,.94,.06,.06,wood);
  door.box(.47,.1,0,.9,.6,.04,wood);
  door.box(.82,.84,.06,.037,.59,.04,0xd3ae76);
  p.box(.3,.02,.85,1.28,.04,.92,0x486630);
  p.box(2.71,.78,.48,.37,1.79,.19,white);
  [...'딥플로우'].forEach((ch,i)=>letters(p,ch,2.71,2.25-i*.38,.59,.26,.26,'#167453',3));
  for(const [x,y,c] of [[-1.28,.79,0x643e21],[-.85,.79,0xb73d42],[1.28,.75,0xe8b471],[1.7,.75,0xad5235]]){
    p.box(x,y-.31,.49,.395,.59,.03,white);
    p.box(x,y-.16,.52,.2,.24,.02,c);
    p.box(x,y+.15,.52,.24,.025,.02,wood);
  }
}
function taiga(p) {
  p.box(0,-.4,.1,10.24,6.4,.35,0xb7b3ad,{cell:'taiga-stone'});
  windowPane(p,'tempura',.14,8.66,.1,3.02,3,ink);
  for(const x of [-4.61,4.79]) p.box(x,-.3,.47,.69,3.59,.44,0xd1ccc5,{cell:'taiga-stone'});
  p.box(0,3.12,.5,10.23,.36,.75,0x423731);
  p.box(-2.63,3.6,1.03,4.66,.35,1.58,white);
  letters(p,'TAIGA TEMPURA',-2.6,3.78,1.84,2.96,.22,'#725636',4);
  for(let i=0;i<3;i++){
    const x=-3.66+i*.81;
    p.box(x,1.97,.57,.785,1.14,.026,0xffae11);
    p.box(x,1.83,.57,.785,.14,.026,white);
  }
  letters(p,'TAIGA',2.08,1.23,.48,1.58,.34,'#331d17',4);
  letters(p,'Tempura',2.08,.9,.48,1.87,.26,'#331d17',4);
  p.box(3.31,-.14,.73,.82,1.68,.38,0x433537);
  p.sign('TAIGA',3.31,1.34,.95,.68,.24,'#ffffff','#942315');
  p.box(-4.6,1.82,.71,.28,.21,.045,0x264f94);
}
function bada(p) {
  p.box(0,-.35,.11,15.49,7.37,.38,0xb56540,{cell:'sand-brick'});
  windowPane(p,'upstairs',-2.81,7.3,4.47,1.98,3,navy);
  windowPane(p,'sand-window',-2.81,7.3,.35,2.83,4,navy);
  p.box(-2.8,3.14,.45,7.42,.13,.27,navy);
  p.box(-2.8,.06,.62,7.42,.32,.59,red);
  p.box(-2.8,-.22,.96,7.42,.41,.41,red);
  for(let i=0;i<27;i++) for(const [y,z] of [[.08,.923],[-.09,1.17]])
    p.box(-6.41+i*.279,y,z,.009,.28,.012,0xe8a89f);
  for(let i=0;i<3;i++) p.box(-3.85,.38+.19*i,.51,.83,.17,.21,0xfc4915);
  p.box(-.91,1.29,.52,.03,.48,.13,white);
  for(const x of [-3.14,-2.72]){
    const c=x< -3?0xff5c1a:0x2459c3,z=x< -3?.43:.48;
    p.face([x-.47,3.85,z],[x,3.39,z],[x+.47,3.85,z],[x,4.31,z],c);
  }
  p.next(.83,1.07,Math.PI/2).sign('BUSAN BADA SAND',0,3.67,0,1.22,1.43,'#162f70','#ffffff',{kind:'arm',face:4});
  p.box(3.08,-.27,.34,4.12,3.66,.4,white);
  p.box(3.08,3.37,.36,4.24,.096,.53,0xe9dfce);
  letters(p,'BUSAN BADA SAND',3.14,1.37,.58,2.64,.25,'#182b61',4);
  for(let i=0;i<10;i++) p.box(5.29+i*.246,-.15,.35,.248,.33+i*.276,.73,0xdacfbf);
  for(let i=0;i<13;i++) p.box(5.23+i*.199,-.14,.758,.026,1.56,.028,ink);
  p.box(6.41,1.4,.758,2.43,.04,.042,ink);
  // Three tethered balloons beside the tile steps.
  for(const [x,y,c] of [[.81,2.04,0xff5614],[1.48,2.09,0x2361ac],[1.21,2.51,0xe0281b]]){
    p.face([1.3,.19,.98],[1.316,.19,.98],[x+.016,y,.98],[x,y,.98],white);
    for(let j=0;j<12;j++){
      const ring=(a,r,z)=>[x+.263*r*Math.cos(a*Math.PI/6),y+.31*r*Math.sin(a*Math.PI/6),z];
      p.face(ring(j,1,.99),ring(j+1,1,.99),ring(j+1,.03,1.23),ring(j,.03,1.23),c);
    }
  }
  p.box(1.32,0,.96,1.17,.21,.49,0x1955bf);
  p.box(1.32,.21,.96,1.06,.09,.47,0xe45016);
}

export const walls = [
  [192355.92,266503.05,-58,5.04,6.68,hotdog],
  [192356.04,266500.01,-148,3.45,3.45,side],
  [192360.38,266430.45,-144.74,12.31,4.35,row],
  [192322.46,266520.05,-155.4,13,4.25,duplit],
  [192329.31,266519.4,114.6,4.52,4.15,patio],
  [192382.42,266474.88,37.26,15.5,7.1,bada],
  [192392.35,266476.05,18.79,10.24,6,taiga],
  [192391.47,266492.36,32.34,13.5,7.1,deep],
  [192390.56,266484.65,-147.66,6.78,4.1,rear],
];
export const site = {
  id:'market-haeridan', x:192350, z:266470, yaw:0, sheets:['haeridan-glass','haeri-east'], hours:[0,24],
  build(p) {
    for(const [x,z,yaw,,,paint] of walls){
      const q=p.next(x-site.x,z-site.z,yaw*rad);
      paint(q);
    }
  },
};
export function create(K) {
  const api=lane(K,site);
  const tests=walls.map(([x,z,yaw,w,h])=>{
    const c=Math.cos(yaw*rad), s=Math.sin(yaw*rad);
    return (a,b,y)=>y<h && Math.abs((a-x)*c-(b-z)*s)<w/2+.08 &&
      Math.abs((a-x)*s+(b-z)*c-.5)<1.22;
  });
  const release=holdFloor(K.scene,(x,z,y=0)=>tests.some(test=>test(x,z,y)));
  return {...api, dispose(){ release(); api.dispose(); }};
}
