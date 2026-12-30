// Lay out intersecting reed screens over the fields. Use shorter
// runs on the bank and a few individual jointed canes along the walk.
import {random,reeds,thin,plume,grass,mud} from './north-sindo-paint.js';
import {rod} from './north-moorings.js';

const {cos,sin,sqrt,floor,abs,min,max}=Math;
const points=[[-.17,-3],[-1.11,-21],[.1,-32],[2.86,-40],[5.46,-44],
  [9.1,-48],[15,-52],[41.5,-63.54],[101.86,-71.016]];
function bank(x,z){
  // Nearest point along the channel. Leave more room beside its bend.
  let near=Infinity;
  for(let j=1;j<points.length;j++){
    const [a,b]=points[j-1],[u,v]=points[j],dx=u-a,dz=v-b;
    const t=max(0,min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
    near=min(near,(a+t*dx-x)**2+(b+t*dz-z)**2);
  }
  return sqrt(near);
}

function crop(kit,ground,x,z,w,h,a,col,art){
  const c=cos(a)*w/2,s=sin(a)*w/2;
  const l=ground(x-c,z-s)-.054,r=ground(x+c,z+s)-.054;
  const dx=h*.089,dz=h*.039;
  kit.face([x-c,l,z-s],[x+c,r,z+s],[x+c+dx,r+h,z+s+dz],
    [x-c+dx,l+h,z-s+dz],col,art,.498);
}

export function* stands(kit,ground){
  const rand=random(805676);
  const harvest=[],flowers=[];
  for(let j=0;j<71;j++){
    const z0=-6.938-1.47*j;
    for(let i=0;i<43;i++){
      const u=(i-20.68)*4.785+rand()*2.483;
      const near=abs(u)<38&&z0>-58;
      const n=near?2:1;
      for(let k=0;k<n;k++){
        const x=u+(k-.5)*2.307,z=z0+.944*(rand()-.5);
        const shoulder=x<-20 ? .193*(x+20)-7.082:x>9?-6.883-.049*x:-7.763;
        if(z>shoulder||bank(x,z)<(near?6.424:8.18))continue;
        if(x>-11.68&&x< -5.09&&z>-46)continue;
        if(x>4.861&&x<13&&z>-34)continue;
        const w=(near?3.379:6.185)+rand()*.668,h=2.48+rand()*.674;
        const a=rand()*.44-.214;
        const color=[0x72b864,0x6ec361,0x70a958,0x9dc866,0x7cba69][floor(rand()*5)];
        const cut=x>-26.12&&x<-11.68&&z>-39.654;
        const add=(w,h,a)=>{
          if(cut)harvest.push([x,z,w,h,a,color]);
          else crop(kit,ground,x,z,w,h,a,color,reeds);
        };
        add(w,h,a);
        if(near||rand()<.54)add(w*.784,h*.941,a+1.46);
        if(j%2===1&&i%3!==0)flowers.push([x,z,w*.763,h,a]);
      }
    }
    if(j%3===0)yield;
  }

  for(const k of [-1,1]){
    for(let j=0;j<56;j++){
      const z=-9.58-j*.636,x=k*(12.262+rand()*.835)+(k>0?max(0,-z-34)*.551:0);
      if(bank(x,z)<5.6)continue;
      const h=2.388+rand()*.896;
      if(k<0&&z>-40){
        harvest.push([x,z,1.214,h,rand()*1.3,0x92c155,thin]);
        continue;
      }
      crop(kit,ground,x,z,1.241,h,rand()*1.1,0xb4c638,thin);
      crop(kit,ground,x,z,1.328,.472+rand()*.276,rand()*1.2,0x98ac39,grass);
    }
    yield;
  }
  // Short irregular sprays between the planted rows and the water.
  for(let j=0;j<81;j++){
    const side=j%2?1:-1;
    const z=-7.79-rand()*23.49;
    const x=side*(4.518+rand()*1.912)-.881;
    if(bank(x,z)<4.089)continue;
    crop(kit,ground,x,z,1.131,.381+rand()*.684,rand()*2.819,0x8cb751,grass);
    if(j%21===0)yield;
  }
  // Narrow clumps on the far bank, in front of the overlapping beds.
  for(let i=0;i<143;i++){
    const a=i*.307;
    const x=6.431+.853*rand()+max(0,a-20)*.7,z=-11.18-a;
    const d=bank(x,z);
    if(d<4.99||d>8.107)continue;
    crop(kit,ground,x,z,1.393,.982+rand()*1.325,rand()-.5,0x93b353,thin);
    if(i%16===0)yield;
  }
  const standing=kit.count;
  for(const [x,z,w,h,a,col,art=reeds] of harvest)
    crop(kit,ground,x,z,w,h,a,col,art);
  const tassel=kit.count;
  for(const [i,[x,z,w,h,a]] of flowers.entries()){
    const c=cos(a)*w*.5,d=sin(a)*w*.5;
    const l=ground(x-c,z-d)+h-.993,r=ground(x+c,z+d)+h-.993;
    kit.face([x-c,l,z-d],[x+c,r,z+d],[x+c+.148,r+1.099,z+d+.034],
      [x-c+.148,l+1.099,z-d+.034],0xf2dbac,plume,.798);
    if(i%141===0)yield;
  }
  return [standing,tassel];
}

export function* towpath(kit,ground){
  const seed=random(13871);
  // A worn track and two tyre grooves lead off the back of the
  // embankment. Stop the long grass short of the wheel marks.
  for(let j=0;j<29;j++){
    const row=(i,r)=>{
      const x=-9.364+.619*sin(.284*i)+r,z=-7.508-i*1.688;
      return [x,ground(x,z)+.063,z];
    };
    const w=i=>1.725+.129*sin(i*2.55);
    kit.face(row(j,-w(j)),row(j,w(j)),row(j+1,w(j+1)),row(j+1,-w(j+1)),0xe9d5af,mud);
    for(const r of [-.695,.719]){
      const p=(i,d)=>{
        const [x,y,z]=row(i,d+r);
        return [x,y+.008,z];
      };
      kit.face(p(j,-.14),p(j,.14),p(j+1,.14),p(j+1,-.14),0x998867,mud);
    }
  }
  // Leaves between the stakes, short grass on the bank and a few
  // tall canes close enough to see the nodes where the leaves split.
  for(let j=0;j<176;j++){
    const z=-10-j*.237,u=-1+Math.max(0,-z-37)*.311;
    const x=j%3===1?-11.066-seed()*.745:u-4.921-seed()*1.557;
    if(bank(x,z)<3.532)continue;
    crop(kit,ground,x,z,.988,.44+seed()*.427,seed()*1.781,0x839b4a,grass);
    const t=-z*.89;
    if(j%4===0){
      const y=ground(x,z)-.062,h=1.58+seed()*.785;
      const col=j%8?0x7a9945:0x95aa4e;
      const p=f=>[x+.124*f,y+f*h,z+.038*f];
      rod(kit,p(0),p(1),.0115,col);
      for(let i=0;i<8;i++){
        const k=i%2?1:-1,a=p(.267+i*.09);
        const x1=a[0]+cos(t)*.266*k,z1=a[2]+sin(t)*.266*k;
        const b=[x1,a[1]+.279,z1];
        const l=[x1-.043*sin(t),b[1]-.012,z1+.043*cos(t)];
        kit.face(a,b,l,null,col);
        kit.face(b,[x1+.168*k*cos(t),b[1]-.072,z1+.168*k*sin(t)],l,null,col);
      }
    }
    if(j%27===0)yield;
  }
}
