// The dark base course, cream posts and two brown stair towers
// stay readable beyond the range of the projecting rails and jambs.
import {pane,rail} from './north-eojeok-print.js';
const cream=0xf1eee2,cool=0xd5e0e1,sill=0xd6d1c1;
const brick=0x9a5344,red=0x8b473d,grey=0x575557,shadow=0x393e46;
const sides=[-1,1];
const wings=[-.89,-.718,-.486,-.275,-.097,.097,.275,.486,.718,.89];

function turn(k,h,angle){
  k.place(h.u,0,h.v,h.yaw+angle);
}
export function* walls(k,h){
  const {a,b,n,footing,pitch,eave,index}=h;
  const buff=[0xefefe6,0xd7ac90,0xe2c5a7,0xd9b19a,0xeacbaa,0xd6b198][index];
  const high=n>3,height=eave-footing;
  const lower=footing+pitch;
  h.place(k);
  k.box(0,(eave+footing)/2,0,2*a,height,2*b,buff);
  k.box(0,footing+.5*pitch,0,2*a+.061,pitch+.032,2*b+.061,high?0x845047:brick);
  k.box(0,footing-.106,0,2*a+.475,.31,2*b+.47,cream);
  k.box(0,lower,0,2*a+.269,.188,2*b+.248,cream);
  for(const side of sides){
    turn(k,h,side>0?0:180);
    // The white strips continue past the first storey and meet the fascia.
    for(const x of [-a+.218,a-.218]){
      k.box(x,(eave+footing)/2,b,.482,height,.28,cream);
    }
    for(const sign of sides){
      const x=a*sign*.486;
      k.box(x,(eave+footing)/2,b+.37,4.587,height,.971,high?0xb46b51:red);
      for(const dx of [-2.294,2.294])k.box(x+dx,(eave+footing)/2,b+.46,.254,height,.997,cream);
      k.box(x,footing-.077,b+.422,5.02,.281,1.38,cream);
    }
    for(let j=0;j<n;j++){
      const y=footing+pitch*(j+.517);
      for(let i=0;i<10;i++){
        const f=wings[i],stair=i===2||i===7;
        const x=a*f,z=b+(stair?.905:.087);
        const deck=high&&!stair&&(i===1||i===3||i===6||i===8);
        const w=stair?.995:deck?2.367:1.564;
        const t=stair?1.16:deck?1.924:1.642;
        k.front(x,y,z,w+.218,t+.19,stair?grey:0xa39c93);
        k.front(x,y,z+.035,w,t,0xffffff,pane(i+index+3*j+(side<0?2:0)));
      }
      if(j%2)yield;
    }
    turn(k,h,90*side);
    for(const sign of sides){
      k.box(sign*(b-.244),(footing+eave)/2,a,.464,height,.234,cream);
    }
    k.front(0,.5*(footing+eave),a+.043,3.06,height,index===3?red:0xbb8066);
    for(let j=0;j<n;j++){
      const y=footing+pitch*(j+.531);
      for(const sign of sides)k.front(sign*(b-.314)*.583,y,a+.078,1.911,1.641,0xffffff,pane(2*j+index));
      k.front(0,y,a+.097,1.19,1.36,0xffffff,pane(3+j));
    }
    yield;
  }
}

function gallery(k,x,y,z,colour){
  k.box(x,y-.141,z+.372,2.886,.201,1.066,cream);
  k.front(x,y+.428,z+.93,2.887,.993,colour,rail);
  k.box(x,y+.968,z+.892,2.944,.096,.187,cream);
  for(const sign of sides)k.box(x+sign*1.394,y+.49,z+.4,.111,.99,.951,colour);
}

// A towel draped over the rail, with a stitched double border.
function linen(k,x,y,z,cloth){
  k.box(x,y,z,.755,.043,.242,cloth);
  k.box(x,y-.374,z+.103,.755,.759,.047,cloth);
  for(const t of [.574,.663])k.front(x,y-t,z+.131,.746,.038,0xfff3cb);
}

export function* balconies(k,h){
  const {a,b,footing,pitch,n,index}=h;
  for(const side of sides){
    turn(k,h,side>0?0:180);
    for(let j=0;j<n;j++){
      const y=footing+j*pitch;
      for(const sign of sides){
        if(n>3){
          for(const u of [.275,.718]){
            const x=sign*u*a;
            gallery(k,x,y+.426,b,(j+index)%3?cream:cool);
            if((j*5+sign*side+(u>.5?3:0)+1)%6===0)
              linen(k,x+.611*sign,y+1.477,b+.89,j%2?0x628893:0xb4584f);
            if(j===0)k.box(x,y+.316,b+.465,3.087,.274,1.081,shadow);
          }
        }else{
          for(const u of [.275,.718,.89,.097]){
            const x=sign*a*u;
            k.box(x,y+.648,b+.102,1.966,.102,.382,sill);
          }
        }
      }
      yield;
    }
  }
}
