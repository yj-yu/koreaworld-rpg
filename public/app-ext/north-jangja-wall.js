import {rod} from './north-moorings.js';
import {side,stairs,high,lip,end,deck,half,run,step,drop} from './north-jangja-berth.js';
import {rock,flagstone} from './north-jangja-paint.js';
import {steps,slab} from './north-jangja-stone.js';

const pale=0xd4c7b4,slate=0x6e6761,lead=0x4f534e;
function cheeks(k,x,s,y){
  const u=x+half*s;
  for(let f=0;f<4;f++){
    const a=lip+f*run,h=y-drop*12*f,l=h-12*drop,b=a+12*step;
    for(const [v,w,m,n]of [[a,b,h,l],[b,Math.min(end,a+run),l,l]]){
      if(w-v<.01)continue;
      for(const sign of side){
        const t=u+.148*sign;
        k.face([t,-10.12,v],[t,-10.12,w],[t,n+.213,w],[t,m+.213,v],slate,rock,.76);
      }
      const p=[u,m+.24,v],q=[u,n+.24,w];
      rod(k,p,q,.181,pale);
      rod(k,[u,m+1.075,v],[u,n+1.075,w],.047,lead);
    }
    for(let i=0;i<=4;i++){
      const t=i/4;
      k.box(u,h+(l-h)*t+.735,a+(b-a)*t,.062,.66,.061,lead);
    }
  }
}

export function* climbs(k,block){
  for(const x of stairs){
    for(const s of side){
      cheeks(k,x,s,high);
      block(x+s*half,deck-.23,(lip+end)/2,.37,end-lip+.3,high-deck+1.38);
      yield;
    }
    let i=0;
    const l=x-half,r=x+half;
    for(const [a,b,h,fresh]of steps()){
      const colour=i%3?0xd3caca:0xc3b9ae;
      if(fresh){
        k.front(x,h+drop*.5,a,half*2,drop,0x76716c);
        k.box(x,h+.004,a+.022,half*2,.021,.065,pale);
      }
      slab(k,l,h,a,r-l,b-a,colour,fresh?null:flagstone);
      if(++i%12===0)yield;
    }
  }
}

// The ramp of stone behind the stairs is solid. Keep each seam
// flush with its neighbour all the way to the tide line.
export function* embankment(k){
  for(const [l,r]of [[-49.62,stairs[0]-half],[stairs[0]+half,stairs[1]-half],
    [stairs[1]+half,49.62]]){
    const n=Math.max(1,Math.round((r-l)/4.727));
    for(let j=0;j<6;j++){
      const q=i=>[high-.039+(deck-high+.019)*i/6,lip+(end-lip)*i/6];
      for(let i=0;i<n;i++){
        const a=l+(r-l)*i/n,b=l+(r-l)*(i+1)/n;
        k.face([a,...q(j+1)],[b,...q(j+1)],[b,...q(j)],[a,...q(j)],
          (i+j)%3?0xa89d91:0xa19386,rock,.91);
      }
      if(j>0&&j<6){
        const [h,v]=q(j);
        k.box((l+r)*.5,h+.012,v,r-l,.082,.264,slate);
      }
      if(j%3===2)yield;
    }
    k.front((l+r)*.5,deck-1.218,end+.042,r-l,2.534,slate,rock);
    for(let i=1;i<n;i++){
      const x=l+i*(r-l)/n;
      rod(k,[x,high-.04,lip],[x,deck-.02,end],.074,slate);
    }
  }
}
