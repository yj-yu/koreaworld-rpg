import {source} from './north-kimchaek-kit.js';
import {paving,limestone} from './north-jongju-stone.js';

const {floor,min,max,abs}=Math;
export const landing=1.365,grade=.109,width=7.893;
const edge=43.618,tread=.411,n=8;
const rise=(landing-grade)/n;
const clip=t=>max(0,min(1,t));

// Height is local to the gym. Use the same diagonal as the paver mesh.
export function* forecourt(k,read){
  const r=source(69255),X=-36,Z=36,w=36,d=12;
  const heights=[];
  for(let j=0;j<=d;j++){
    const row=[];
    for(let i=0;i<=w;i++){
      const x=X+i*2,z=Z+j*2,h=read(x,z)+.077;
      const f=clip(min((z-38)/4,(54-z)/6,(14-abs(x))/4));
      const c=clip(min((x-10)/4,(36-x)/4,(z-40)/4,(58-z)/4));
      row.push([x,h+f*(grade-h)+c*(1-f)*(.002-h),z]);
    }
    heights.push(row);
    if(!j)continue;
    const a=heights[j-1];
    const curb=(p,q)=>{
      const bottom=([x,y,z])=>[x,y-.239,z];
      k.face(bottom(p),bottom(q),q,p,0x989287);
    };
    for(let i=0;i<w;i++){
      const v=i>5&&i<25&&j<8;
      const c=v?(r()>.7?0xc7c0b7:0xcfcabe):0xbcb5a9;
      k.face(row[i],row[i+1],a[i+1],a[i],c,paving,.968);
      if(j===1)curb(a[i+1],a[i]);
      if(j===d)curb(row[i],row[i+1]);
    }
    curb(a[0],row[0]);curb(row[w],a[w]);
    yield;
  }
  return (x,z)=>{
    const u=(x-X)/2,v=(z-Z)/2;
    if(u<0||u>w||v<0||v>d)return;
    const i=min(w-1,floor(u)),j=min(d-1,floor(v));
    const p=u-i,q=v-j,a=heights[j],b=heights[j+1];
    const lo=b[i][1],hi=a[i+1][1];
    return p+q<1?a[i][1]*(1-p-q)+hi*p+lo*q:
      lo*(1-p)+hi*(1-q)+b[i+1][1]*(p+q-1);
  };
}

export function stairs(k,block){
  k.box(0,.574,40.995,2*width,1.478,5.251,0x84817c,limestone);
  k.box(0,1.307,40.994,2*width,.116,5.248,0xccc8be,limestone);
  for(const s of [-1,1]){
    k.box(s*(width+.16),.818,41.001,.341,1.603,5.297,0x9e9c93,limestone);
    block(s*(width+.16),0,41.01,.35,5.33,1.61);
  }
  for(let i=0;i<n;i++){
    const y=landing-rise*i,z=edge+tread*(i+.5);
    k.box(0,y*.5-.099,z,width*2,y+.074,tread,0x868578,limestone);
    k.box(0,y-.038,z,width*2+.014,.076,tread+.038,0xc1bdb1,limestone);
    for(const s of [-1,1]){
      k.box(s*(width+.16),y*.5,z,.321,y+.478,tread+.009,0x98998f);
      block(s*(width+.16),0,z,.312,tread,y+.239);
    }
  }
  return (x,z)=>{
    if(z<38.332||z>=edge+tread*n||abs(x)>width)return;
    return landing-rise*max(0,floor((z-edge)/tread));
  };
}
