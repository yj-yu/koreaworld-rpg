import {cases} from './north-taechon-cases.js';
import {row} from './north-taechon-row.js';
import {sign} from './north-taechon-paint.js';

const alabaster=0xece6d3,stone=0xb8b6aa,zinc=0x8c9696,brass=0xceaa61;
export function* entries(k,ground,treads){
  for(const [i,[x,z,turn,w,,y,n]] of row.entries()){
    const r=turn*Math.PI/180,c=Math.cos(r),s=Math.sin(r),bay=w/n;
    for(const side of [-1,1]){
      const offset=(n-3)*.5*bay*side,u=x+c*offset,v=z+s*offset;
      const high=y+.428,depth=1.62,tx=u-s*depth,tz=v+c*depth;
      const low=ground(tx,tz),count=Math.max(2,Math.ceil((high-low+.041)/.191));
      const run=1.043/(count-1),rise=(high-low)/count;
      k.place(u,y,v,turn);
      for(let j=0;j<count;j++){
        const h=.428-j*rise,a=j===0?-.011:depth-(count-j)*run;
        const b=depth-(count-1-j)*run;
        k.box(0,h-.1845,(a+b)/2,2.464,.369,b-a,stone);
        k.box(0,h-.017,b-.023,2.513,.047,.089,alabaster);
      }
      treads.push([u,v,c,s,high,depth,count,run,rise]);
      for(const t of [-1,1]){
        k.box(t*.079,1.287,.049,.031,.313,.043,brass);
        for(const h of [1.163,1.404])k.box(t*.079,h,-.012,.027,.023,.126,zinc);
        k.box(t*1.064,1.34,.004,.082,1.889,.122,alabaster);
      }
      const art=sign[2*i+(side>0?1:0)];
      k.box(0,2.783,.473,2.916,.558,.138,zinc);
      k.front(0,2.783,.549,2.874,.537,0xffffff,art);
      for(const t of [-1,1]){
        k.box(t*1.108,2.725,.213,.049,.074,.647,zinc);
      }
    }
    yield* cases(k,n,i,bay,[x,z,turn,y]);
    yield;
  }
}

export function landing(treads,x,z){
  for(const [u,v,c,s,h,depth,n,run,rise]of treads){
    if(Math.abs(u-x)>2.2||Math.abs(v-z)>2.2)continue;
    const d=(z-v)*c-(x-u)*s;
    if(d>=0&&d<=depth&&Math.abs((x-u)*c+(z-v)*s)<=1.24){
      return h-Math.max(0,n-1-Math.floor((depth-d)/run))*rise;
    }
  }
}
