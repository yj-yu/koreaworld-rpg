import {barrow,track} from './north-mart-cart.js';
import {frame,portrait} from './north-kimchaek-kit.js';
import {rod} from './north-moorings.js';
import {rings,arm} from './north-arm-poses.js';
import {stand} from './north-mart-exchange.js';
import {coats,dress,profile,satchel,otherHand,skin} from './north-mart-coats.js';
import {stalls,runs} from './north-mart-cabinet.js';

function shopper(p,i,buyer,close=false){
  const style=i%coats.length;
  const color=coats[style];
  dress(p,style,close);
  if(close)portrait(frame(p,[0,1.542,.044],buyer?9:-11,buyer ? .037 : .197),skin,i%3);
  else profile(p,i);
  if(buyer)satchel(p,-1);
  for(const s of [-1,1]){
    const bag=buyer&&s<0;
    const a=[s*.161,1.263,.026],b=[s*.221,1.019,.051];
    const c=bag?[-.291,.826,.12]:[s*.157,.987+.061*(i%4),.322];
    if(close){arm(p,a,c,s,color,skin);continue;}
    rod(p,a,b,.075,color);rod(p,b,c,.059,color);
    p.box(...c,.083,.089,.111,skin);
  }
}

// The two nearest figures are separate from the people in the
// other aisles. Their right arms and heads move in the same draw.
export function* crowd(k,catcher,ground){
  const hoods=[];
  const add=(p,angle,i)=>{
    const [u,h,v]=p;
    catcher(u,v,.543,.507,h,1.734,angle);
    const q=frame(k,p,angle);
    if(i%3!==2)hoods.push([q,i]);
    return q;
  };
  for(const s of [1,-1]){
    const i=s>0?0:1,p=add(stand(s),s*90,i);
    dress(p,i,true);
    otherHand(p,i);
    yield;
  }
  for(const [a,u]of stalls.entries())for(const [j,v]of runs.entries()){
    const n=a+j*6;
    if(n===2)continue;
    const s=a%2?-1:1;
    const seller=add([u+s*.646,.018,v+.48*(n%3-1)],s*90,n);
    shopper(seller,n+3,false);
    yield;
    if((n*7)%11<6){
      const p=add([u-s*.714,.018,v-.279+.321*(n%4)],-90*s,n+5);
      shopper(p,n+5,true);
      yield;
    }
  }
  // Wait beside the cart, entirely inside the apron. The shoppers
  // leave room for the player at both ends of the landing.
  const u=barrow+1.268;
  const seller=add([u,.031+ground(u,track),track],66,0);
  shopper(seller,4,false,true);
  seller.box(0,1.007,.335,.313,.229,.177,0xe1cb9c);
  seller.box(0,1.007,.335,.042,.232,.186,0xc28a5b);
  yield;
  for(const [a,b,r,i]of [[2.934,1.63,-112,1],[4.132,1.867,64,3]]){
    const customer=add([a,.016,b],r,i);
    shopper(customer,i,true,true);
    yield;
  }
  return hoods;
}

export function* winter(hoods){
  for(const [p,i]of hoods){
    const c=[0xb6a089,0x553e39,0x858078,0x70453a][i%4];
    rings(p,[[0,1.255,-.069,.149,.111],[0,1.311,-.077,.198,.141,c],
      [0,1.382,-.067,.213,.162,c],[0,1.412,-.016,.123,.111,c]],8);
    yield;
  }
}
