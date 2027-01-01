// Hwangju. Detached blue supers, white numbers, pale landing boards
// and bundles of straw laid across the lids in the August 2014 spread.
import {frame,source} from './north-kimchaek-kit.js';
import {wood,cane} from './north-hwangju-wax.js';

const sides=[-1,1],blue=[0x2368a6,0x246bb3,0x17589b,0x357eb6,0x28589c];
const lap=0x173458,slot=0x162438;
const paint=0xfff1c4;
const strokes=[119,36,93,109,46,107,123,37,127,111];

// Brush the hive index onto the top box. There is no sign texture.
function stencil(k,n){
  const two=n>9;
  for(let m=two?1:0;m>=0;m--){
    const v=strokes[(m?Math.floor(n/10):n)%10];
    const x=two?(m?-.018:.018):0;
    for(let j=0;j<7;j++){
      if(!(v&(1<<j)))continue;
      if(j%3===0)k.front(x,.394-.009*j,.272,.027,.007,paint);
      else k.front(x+(j%3===1?-.011:.011),j<3?.381:.353,.272,.007,.024,paint);
    }
  }
}

// Each layer meets the next under the projecting rim. Leave off
// the hidden top and bottom where the boards touch.
function course(k,y,w,h,d,col){
  const l=y-h*.5,r=y+h*.5;
  const a=w*.5,b=d*.5;
  k.front(0,y,b,w,h,col,wood,.88);
  k.front(0,y,-b,-w,h,col,wood,.88);
  for(const i of sides){
    k.face([i*a,l,i*b],[i*a,l,-i*b],[i*a,r,-i*b],[i*a,r,i*b],col,wood,.81);
  }
}

function lid(k,colour,rolled,seed){
  course(k,.467,.508,.039,.571,colour);
  k.box(0,.492,0,.538,.018,.594,0xc2a578,wood);
  if(!rolled)return;
  const tone=seed>.5?0x99754a:0xb6945e;
  // The mat rests on the boards and curls down around the corners.
  const strip=(u,h)=>[[u,h,.311],[u,h,-.309]];
  let a=strip(-.307,.468);
  for(const [u,h] of [[-.279,.515],[-.229,.54],[.146,.535],[.269,.526],[.297,.474]]){
    const b=strip(u,h);
    k.face(a[0],b[0],b[1],a[1],tone,cane);
    k.face([a[0][0],a[0][1]-.036,.311],[u,h-.036,.311],
      b[0],a[0],tone,wood);
    k.face([u,h-.036,-.309],[a[1][0],a[1][1]-.036,-.309],
      a[1],b[1],tone,wood);
    a=b;
  }
  for(const i of sides){
    const x=i*.15;
    k.face([x-.004,.541,.315],[x+.005,.541,.315],
      [x+.005,.541,-.315],[x-.004,.541,-.315],0x776349);
    k.front(x,.519,.315,.009,.035,0x695533);
  }
}

function hive(k,n,tone,open){
  for(const i of sides){
    k.box(i*.153,.007,0,.085,.165,.441,0x706045,wood);
  }
  k.box(0,.108,.013,.482,.047,.57,0x184875,wood);
  course(k,.209,.462,.181,.534,tone);
  course(k,.295,.474,.028,.544,lap);
  course(k,.376,.468,.154,.537,tone);
  k.box(0,.308,0,.493,.027,.563,blue[(n+1)%5],wood);
  k.front(0,.147,.271,.24,.03,slot);
  k.box(0,.13,.321,.278,.013,.107,n%3?0xd6cb9f:0x669ac1,wood);
  k.front(-.154,.391,.271,.083,.024,lap);
  k.front(.154,.391,.271,.083,.024,lap);
  stencil(k,n);
  if(!open)return;
  k.box(0,.457,0,.474,.011,.546,0x151824);
  for(let i=-5;i<=5;i++)if(i!==1){
    k.box(i*.037,.468,0,.031,.011,.499,0xd3a05d,wood);
  }
  for(const i of sides)k.box(0,.473,i*.257,.482,.023,.019,0xcda25f);
}

// The break in the front row is the working bay, facing the road.
export const bay=2.82;
export function* boxes(k,ground,block){
  const next=source(1781),ports=[];
  let n=0,first,stack;
  for(const row of [0,1]){
    for(let j=-9;j<=9;j++){
      if(!j||row&&Math.abs(j)>6)continue;
      const i=Math.sign(j),work=!row&&j===-1;
      const u=i*(.73+.72*(Math.abs(j)-1)+(Math.abs(j)>5?.44:0));
      const v=(row?-1.38:bay)+.14*next()-.07+(Math.abs(j)>6?.26:0);
      const y=ground(u,v),turn=work?0:4*next()-2;
      const tone=blue[Math.floor(next()*blue.length)];
      k.place(u,y,v,turn);
      hive(k,++n,tone,work);
      if(!row&&j===-2)stack=[u,y+.091,v];
      if(work)first=[u,y,v,tone];
      else lid(k,blue[n%5],n%4!==2,next());
      block(u,v,.27,.33,.56,turn);
      if(!row)ports.push([u,y+.156,v+.34]);
      yield;
    }
  }
  return {first,ports,stack};
}

export function shutters(k,parts,[u,y,v,colour]){
  // Slide the inspection cover over the adjacent hive during visits.
  parts.push(['lid',[u,y,v],k.count]);
  k.place(u,y,v,0);
  lid(k,colour,true,.52);
}

// A cold smoker on the closed box at the keeper's right. The tenth
// hive has a bare lid. Its centre stays clear of the hand grips.
export function smoker(k,parts,[u,h,v]){
  const tin=0xb0aaa0,iron=0x595652,leather=0x9c4827;
  parts.push(['tin',[0,0,0],k.count]);
  k.place(u-.048,h+.345,v-.317,-15);
  k.barrel(0,0,[[0,.063,iron],[.016,.066,tin],[.137,.062,iron],
    [.142,.067,tin],[.16,.067,0x827766],[.21,.019,iron],[.224,.016]],9);
  k.barrel(0,0,[[.223,.012,0x1e1819],[.226,.012]],6);
  k.box(.085,.077,0,.048,.074,.041,iron);
  k.box(.101,.107,0,.008,.187,.127,0x7a4b31,wood);
  frame(k,[.142,.106,0],0,0,-.228).box(0,0,0,.012,.176,.132,0xb67946,wood);
  for(let i=0;i<5;i++){
    const w=.024+i*.007;
    k.box(.106+w*.5,.053+i*.026,0,w,.027,i%2?.103:.112,
      i%2?0x672d1e:leather);
  }
}
