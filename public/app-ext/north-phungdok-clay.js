import {source} from './north-kimchaek-kit.js';

// The wheel tracks follow the fall of the ground. Use the same
// diagonal as the two triangles of each road patch when walking.
const lanes=[
  [[-89,-16.48],[-73,-15.12],[-51,-13.092],[-28,-11.352],[-5,-10.077],
    [8,-9.982],[24,-9.836],[30,-9.623],[44,-7.382],[62,-6.93],[81,-7.485]],
  [[-89,-40.891],[-67,-39.652],[-35,-36.716],[-2,-34.556],[15,-34.71],
    [31,-30.382],[52,-28.405],[69,-29.821],[87,-33.311]],
  [[-89,-66.053],[-66,-65.584],[-32,-62.993],[10,-61.751],[30,-62.291],
    [53,-65.531],[68,-64.829],[82,-60.641],[106,-58.447]]
];
function centre(path,x){
  let i=1;
  while(i+1<path.length&&path[i][0]<x)i++;
  const [u,v]=path[i-1],[a,b]=path[i];
  return v+(x-u)*(b-v)/(a-u);
}
function side(k,a,b){
  const lo=([x,h,z])=>[x,h-.274,z];
  k.face(lo(a),lo(b),b,a,0x988461);
}
function* stripe(k,left,right,read,add,path,r){
  const main=!path,length=right-left,n=Math.ceil(length/1.96);
  const along=t=>main?26:centre(path,t);
  let prev;
  for(let j=0;j<=n;j++){
    const t=left+length*j/n,mid=along(t);
    const w=main?3.06:path===lanes[0]&&t>32?1.21:2.12;
    const line=[];
    for(const a of [-1,-.51,.51,1]){
      const v=mid+a*w;
      const x=main?v:t,z=main?t:v;
      const up=.063+(Math.abs(a)<1?.012:0);
      // Lift the mouth over the short raised verge of the existing road.
      const ramp=main?Math.min(1,Math.max(0,(t+7.22)/2.715)):0;
      const y=read(x,z)+up+(.266-up)*ramp;
      line.push([x,y,z]);
    }
    if(!prev)for(let i=0;i<3;i++)side(k,line[i],line[i+1]);
    if(prev){
      for(let i=0;i<3;i++){
        const a=prev[i],b=line[i],c=line[i+1],d=prev[i+1];
        const tone=main?(i===1?0xe5ddd0:0xe1d6c5):
          i===1?0xc5b797:0xe2d4b5;
        const tex=main?[5+r()*24,134+r()*14,53,52]:[3+r()*27,132+r()*14,54,49];
        k.face(a,b,c,d,tone,tex);
        if(j===n)side(k,b,c);
        const l=main?2:0,f=2-l;
        const len=b[l]-a[l],span=d[f]-a[f],end=c[f]-b[f];
        const level=(h,x,z)=>{
          const u=((main?z:x)-a[l])/len;
          const v=(main?x:z)-a[f]-(b[f]-a[f])*u;
          if(v<0||v>span+(end-span)*u)return;
          if(v<end*u)return a[1]*(1-u)+b[1]*u+(c[1]-b[1])*v/end;
          return c[1]*u+a[1]*(1-u)+(d[1]-a[1])*(v-end*u)/span;
        };
        add(Math.min(a[0],b[0]),Math.max(d[0],c[0]),Math.min(a[2],b[2]),Math.max(d[2],c[2]),level);
      }
      side(k,prev[0],line[0]);side(k,line[3],prev[3]);
    }
    prev=line;if(j%8===2)yield;
  }
}
export function* streets(k,read,add){
  k.place(0,0,0,0);
  const r=source(8516);
  yield* stripe(k,-102,-3.79,read,add,null,r);
  for(const line of lanes){
    yield* stripe(k,line[0][0],22.94,read,add,line,r);
    yield* stripe(k,29.06,line.at(-1)[0],read,add,line,r);
  }
}

// A footpath fans out from the bottom step to the inner road edge.
export function path(k,x,z,w,i,read){
  const width=i===0&&x>32?1.21:2.12;
  const v=centre(lanes[i],x)-width+.109;
  const n=Math.max(1,Math.ceil((v-z)/1.165));
  let p;
  for(let j=0;j<=n;j++){
    const t=j/n;
    const section=sign=>{
      const a=x+sign*w*(.915+.246*t);
      const b=z+(centre(lanes[i],a)-width+.097-z)*t;
      return [a,read(a,b)+.036,b];
    };
    const l=section(-1),r=section(1);
    if(p)k.face(p[0],p[1],r,l,0xe1d1b9,[4,137,59,45]);
    p=[l,r];
  }
}
