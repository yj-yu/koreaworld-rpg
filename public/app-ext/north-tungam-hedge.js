// A curved crown with a narrow woody base. Vary the clipped tops
// gradually with distance, otherwise neighbouring rows merge at dusk.
import {plots,level,bend} from './north-tungam-rows.js';
import {seed} from './north-tungam-paint.js';
import {tea,tuft} from './north-tungam-shoot.js';

const {sin,ceil,min,max,hypot,atan2,PI}=Math;
const tones=[0xe5edd4,0xe0e5c2,0xfff2c3,0xebf4cf,0xf0f5dc];
export const crown=(x,i)=>1.01+.071*sin(.433*x-i*.766)+.048*sin(1.295*x+i*1.39);
export const row=(x,i)=>level(i)+bend(x,i);
const profile=[[-.37,.092],[-.69,.656],[-.444,.93],[.23,1],[.641,.806],[.49,.112]];

function ridge(k,read,i,a,b,r,shade){
  const count=ceil((b-a)/(i<5?2.44:i<14?3.14:4.32));
  let last;
  const short=i<16?1:0;
  for(let t=-short;t<=count+short;t++){
    const cap=t<=0||t>=count,round=cap&&(t<0||t>count);
    const x=t<0?a-.407:t>count?b+.407:a+(b-a)*t/count;
    const z=row(x,i),y=read(x,z);
    const h=crown(x,i)*(round?.726:cap?.936:1);
    const p=profile.map(([d,v])=>[
      x,y+v*h+(r()-.5)*.086,z+d*(round?.49:.879+r()*.238)
    ]);
    if(t===-short||t===count+short){
      const atlas=[4,8,108,78];
      k.face(p[0],p[1],p[4],p[5],0xbbc2ae,atlas,.34);
      k.face(p[1],p[2],p[3],p[4],shade,atlas,.81);
    }
    if(t!==-short){
      for(let j=0;j<5;j++){
        const dark=j===0||j===4;
        const c=dark?0x999e75:shade;
        if(j<3)k.face(last[j],p[j],p[j+1],last[j+1],c,tea,dark?.26:.91);
        else k.face(p[j+1],last[j+1],last[j],p[j],c,tea,dark?.29:.89);
      }
      const d=round||t===0?.407:(b-a)/count,offset=.277*sin(i+1.326*t);
      const end=(v,high)=>{
        const u=x-d*v,l=row(u,i);
        const height=(round||t===0?.803:1)*crown(u,i);
        return [u,read(u,l)+height*(high?1.201:.612),l+offset+(high?.092:0)];
      };
      k.face(end(1,0),end(0,0),end(0,1),end(1,1),shade,tuft,.72);
    }
    last=p;
  }
}

export function* fields(k,read,block){
  const r=seed(34115);
  for(const [i,a,b]of plots()){
    ridge(k,read,i,a,b,r,tones[Math.floor(r()*tones.length)]);
    const n=ceil((b-a)/13);
    for(let j=0;j<n;j++){
      const u=a+j*(b-a)/n,v=u+(b-a)/n;
      const m=row(u,i),p=row(v,i);
      const y=read(u,m),z=read(v,p),c=read((u+v)/2,row((u+v)/2,i));
      const lo=min(y,c,z),hi=max(y,c,z);
      block((u+v)*.5,lo,(m+p)*.5,hypot(p-m,v-u),1.08,hi-lo+1.017,
        atan2(p-m,v-u)*180/PI);
    }
    yield;
  }
}
