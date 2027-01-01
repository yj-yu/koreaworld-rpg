import {rod} from './north-moorings.js';
import {high,lip,stairs,half,side,deck,bridges,end} from './north-jangja-berth.js';
import {quay,turn,edge,lower} from './north-jangja-stone.js';
import {white} from './north-jangja-paint.js';

const zinc=0xc2c4bc,dark=0x405653,plinth=0x7c746c,post=0xc3bba8;
function rail(k,block,x,y,z,u,v,pale=true){
  const w=Math.hypot(u-x,v-z);
  const steps=Math.max(1,Math.round(w/(pale?2.715:2.083)));
  const at=(i,h)=>[x+(u-x)*i/steps,y+h,z+(v-z)*i/steps];
  const enamel=pale?dark:zinc;
  const theta=Math.atan2(v-z,u-x)*180/Math.PI;
  block((x+u)/2,y-.139,(z+v)/2,w+.112,.212,1.26,theta);
  for(let i=0;i<=steps;i++){
    const [a,h,b]=at(i,0);
    if(pale&&i%2===0){
      k.box(a,h+.509,b,.27,1.037,.27,post);
      k.box(a,h+1.044,b,.353,.112,.353,plinth);
      k.box(a,h+1.142,b,.303,.097,.303,post);
    }else k.box(a,h+.52,b,.079,1.057,.081,enamel);
    if(i===steps)break;
    if(pale){
      for(const d of [.24,.5,.76]){
        const [a,h,b]=at(i+d,.54);
        k.box(a,h,b,.039,.782,.039,dark);
      }
      const p=at(i+.24,.62),r=at(i+.76,.62);
      for(const h of [.377,.86]){
        const q=at(i+.5,h);
        rod(k,p,q,.029,dark);rod(k,q,r,.029,dark);
      }
    }
  }
  for(const dy of (pale?[.163,.928,1.039]:[.52,1.034]))
    rod(k,at(0,dy),at(steps,dy),dy===1.039?.047:.029,enamel);
}

export function* fences(k,block){
  const v=lip-.209;
  const spans=[[-49.444,stairs[0]-half],[stairs[0]+half,stairs[1]-half],[stairs[1]+half,49.444]];
  for(const [a,b] of spans){
    rail(k,block,a,high,v,b,v);yield;
  }
  for(const s of side){
    const x=s*49.444;
    rail(k,block,x,high,v,x,turn-.131);
    rail(k,block,x,high,turn-.131,s*(edge-.14),turn-.131);yield;
  }
  // The riprap behind this curb is not a walkable continuation
  // of the landing. Leave just the two flights open on this side.
  for(const [a,b]of spans){
    const l=Math.max(a,lower[0]),r=Math.min(b,lower[1]);
    const x=(l+r)*.5;
    k.box(x,deck+.164,end+.035,r-l,.389,.269,plinth);
    k.box(x,deck+.376,end+.048,r-l,.096,.319,post);
    block(x,deck-.937,end+.035,r-l,.287,1.426);
  }
  for(const [a,b]of [[lower[0]+.16,bridges[0]-1.261],
    [bridges[0]+1.261,bridges[1]-1.261],[bridges[1]+1.261,lower[1]-.16]]){
    rail(k,block,a,deck,quay-.156,b,quay-.156,false);yield;
  }
  for(const x of [lower[0]+.16,lower[1]-.16])rail(k,block,x,deck,end,x,quay-.156,false);
}

export function lamps(k,block,x,v,y,s){
  const p=0x344146;
  k.barrel(x,v,[[y,.27,plinth],[y+.43,.27,plinth],
    [y+.54,.195,p],[y+.957,.157,p],[y+1.01,.105,p],[y+4.161,.072,p]],8);
  rod(k,[x,y+4.08,v],[x,y+4.362,v+.634*s],.058,p);
  const z=v+.62*s;
  k.box(x,y+4.303,z,.481,.145,.707,p);
  k.box(x,y+4.177,z,.38,.146,.59,0xfffff4,white);
  block(x,y-.179,v,.54,.54,4.59);
}
