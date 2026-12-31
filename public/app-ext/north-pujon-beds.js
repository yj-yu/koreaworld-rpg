import {line,side} from './north-pujon-track.js';
import {loam,cabbage,leaf,row} from './north-pujon-paint.js';

const {cos,sin}=Math;
const blank=0xffffff;
const start=13.137,d=2.531,swath=9;
function point(s,i,v,r=0){
  return line(v)+s*(4.482+i*.931+r);
}
export function* beds(k,g){
  for(const s of side){
    for(let i=0;i<20;i++){
      for(let j=0;j<swath;j++){
        if(s>0&&i<7&&j>=2&&j<=4)continue;
        const p=(t,a)=>{
          const v=start+(j+t)*d,u=point(s,i,v,a);
          return [u,g(u,v)+(a===0?.136:.036),v];
        };
        for(const a of [-.466,.466])
          k.face(p(1,0),p(1,a),p(0,a),p(0,0),i%3?0xd9bd96:0xe2d1ba,loam);
        const gap=s>0&&i<7;
        if(j===0||j===8||gap&&(j===1||j===5)){
          const t=j===0||j===5?0:1;
          const v=t+(t?1:-1)*(.169+.069*sin(i*43.971));
          const end=[point(s,i,start+v*d),0,start+v*d];
          end[1]=g(end[0],end[2])-.043;
          k.face(p(t,-.466),p(t,0),end,null,0xc6a777,loam);
          k.face(p(t,0),p(t,.466),end,null,0xdab787,loam);
        }
      }
      if(i%4===3)yield;
    }
  }
}

// Crinkled outer leaves fall away from the upright heart. Bury the
// lower edges in the high side of the bed on the steeper rows.
function head(k,u,h,v,r,t){
  const p=(a,b,y)=>[u+r*a,h+r*y,v+r*b];
  k.face(p(-1,1,.22),p(1,1,.22),p(1,-1,.22),p(-1,-1,.22),blank,cabbage);
  for(let i=0;i<7;i++){
    const a=t+i*2.4,c=cos(a),s=sin(a);
    const tip=i>3?.311:.941,y=i>3?1.136:.683;
    const q=(l,x,b)=>p(l*c-x*s,l*s+x*c,b);
    const f=i>3?0xffffc8:0x91ba87;
    const A=q(.123,-.244,-.01),B=q(.123,.244,-.01);
    const C=q(tip+.07,.526,y-.095),D=q(tip-.071,-.526,y);
    k.face(A,B,C,D,f,leaf,.713);
  }
}

export function* heads(k,g,mature){
  for(const s of side)for(let i=0;i<20;i++){
    for(let j=0;j<swath;j++){
      if(s>0&&i<7&&j>=2&&j<=4)continue;
      if(i<3){
        for(let a=0;a<3;a++){
          const t=a*1.76+i*4.327+j*1.649+s;
          if(mature&&(a+j)%3===0||!mature&&(a+j)%3!==0)continue;
          const v=start+(j+.161+a/3)*d+.042*cos(t*13);
          const u=point(s,i,v,.046*sin(t*17));
          head(k,u,g(u,v)+.119,v,.39+.039*cos(t*1.18),t);
        }
        continue;
      }
      const p=(t,r,h)=>{
        const v=start+d*(j+t),u=point(s,i,v,r);
        return [u,g(u,v)+h,v];
      };
      if(!mature){
        k.face(p(1,-.465,.21),p(1,.465,.21),p(0,.465,.21),p(0,-.465,.21),0xd3f599,row,.92);
      }else{
        k.face(p(1,-.401,.063),p(0,-.401,.063),p(0,.009,.547),p(1,.009,.547),0xd4edac,row,.52);
        k.face(p(1,.393,.05),p(0,.393,.05),p(0,.006,.546),p(1,.006,.546),0xdeeca5,row,.51);
      }
    }
    if(i<3||i%4===3)yield;
  }
}
