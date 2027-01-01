import {grilles,rough,skirt,wood} from './north-sunchon-ink.js';
import {entrance} from './north-sunchon-rows.js';

function grille(k,x,h,z,a,b,w,rise,i){
  const p=(u,y,v)=>[x+a*u-b*v,h+y,z+b*u+a*v];
  const l=-w*.5-.111,r=-l;
  k.face(p(l,-.105,.109),p(r,-.105,.109),p(r,rise+.107,.109),
    p(l,rise+.107,.109),i%3?0xe7dfc9:0x727c72,grilles[+(i%5>2)]);
  k.face(p(l,-.098,.21),p(r,-.098,.21),p(r,-.098,-.023),p(l,-.098,-.023),0xb8ac96);
  k.face(p(l,-.182,.21),p(r,-.182,.21),p(r,-.098,.21),p(l,-.098,.21),0xcbbda4);
}

function door(k,x,z,i){
  const sand=i%3?0xb2a78e:0xa69c8c;
  k.front(x,1.683,z+.145,.881,.615,0x566d73);
  k.front(x,1.612,z+.169,.063,.801,0xc4b99f);
  k.front(x,1.342,z+.182,.887,.053,0xe9dbc6);
  k.front(x,.691,z+.126,.963,.923,0x918376,wood);
  k.front(x-.392,1.16,z+.165,.082,.162,0xb38e65);
  k.face([x-.776,2.192,z+.629],[x+.776,2.192,z+.629],
    [x+.776,2.337,z-.09],[x-.776,2.337,z-.09],0x786e5e);
  k.front(x,2.135,z+.626,1.553,.116,0x67594a);
  k.box(x,-.395,z+.291,1.418,.757,.604,sand,rough);
}

export function joinery(k,form,i){
  const {w,d,n,h,win,step}=form;
  for(const s of [-1,1]){
    for(let j=0;j<win;j++){
      const x=step*(j-(win-1)/2),v=s*d*.5;
      const front=entrance(j,win);
      if(front&&s===1)door(k,x,v,j+i);
      else if(!front||n===1)grille(k,x,.793,v,s,0,1.471,1.243,j+i);
      if(n===2)grille(k,x,3.629,v,s,0,1.471,1.243,j+i+2);
      k.front(x,.167,v+s*.036,s*step,.321,0xad9f8b,skirt);
    }
    const side=d>6?2:d>4?1:0,x=s*w*.5;
    for(let f=0;f<n;f++)for(let j=0;j<side;j++){
      const v=(j-(side-1)*.5)*d*.446;
      grille(k,x,.847+2.836*f,v,0,-s,1.496,1.265,f+i%2);
    }
    const p=(z,y)=>[x+s*.037,y,-s*z];
    const l=d*.5;
    k.face(p(-l,0),p(l,0),p(l,.423),p(-l,.423),0xbeb8aa,skirt);
    if(n===2)k.face(p(-l,2.632),p(l,2.632),p(l,2.779),p(-l,2.779),0xe1ddd0,rough);
    k.face(p(-l,h-.392),p(l,h-.392),p(l,h-.229),p(-l,h-.229),0xd5cdb6);
  }
}
